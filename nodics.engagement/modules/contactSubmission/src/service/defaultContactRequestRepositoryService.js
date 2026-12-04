/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
const crypto = require('crypto');
const utils = require('../utils/utils');
const policyValues = require('../../../engagementCore/src/utils/engagementPolicyValues');
const lifecycle = require('../../../engagementCore/src/utils/utils');
/** @module contactSubmission/src/service/defaultContactRequestRepositoryService @description Adapts generated contact persistence while forcing tenant criteria. @layer service @owner contactSubmission @override Storage adapters may replace this service without weakening tenant filters. */
module.exports = {
    /** Conditionally updates this owner's existing privacy record using the original actor and routed tenant. */
    updatePrivacy: function (change) { return SERVICE.DefaultContactRequestService.update(change); },
    /** Handles internal access within the module-owned contract. */
    internalAccess: function () { return { userGroups: ['serviceAccountUserGroup'] }; },
    /** Handles persistence model within the module-owned contract. */
    persistenceModel: function (model) { let now = new Date(); let value = Object.assign({ active: true, code: crypto.randomUUID(), created: now, updated: now }, model); ['dueAt', 'submittedAt', 'resolvedAt', 'closedAt'].forEach(key => { if (value[key] && !(value[key] instanceof Date)) value[key] = new Date(value[key]); }); return value; },
    /** Handles create within the module-owned contract. */
    create: function (model) {
        return utils.insertReceipt(SERVICE.DefaultContactRequestService, this.internalAccess(), this.persistenceModel(model));
    },
    /** Requires the routed and authenticated partitions to agree for owner reads and writes. */
    assertTenant: function (request) {
        if (!request.tenant || (request.authData?.tenant !== undefined && request.authData.tenant !== request.tenant))
            throw Object.assign(new Error('contact tenant mismatch'), { code: 'ERR_ENG_API_00002' });
    },
    /** Reads only the requested tenant, approved fields and original page, with matching result evidence. */
    list: async function (request) {
        this.assertTenant(request);
        const input = request.query || {};
        const query = { tenant: request.tenant };
        for (const key of ['code', 'status', 'type', 'reasonCode', 'queueCode', 'teamCode', 'priorityCode', 'ownerId'])
            if (input[key] !== undefined) query[key] = input[key];
        const pageSize = policyValues.integer(input.limit, 25, 'limit');
        const pageNumber = policyValues.integer(input.page, 1, 'page');
        const reply = await SERVICE.DefaultContactRequestService.get({ tenant: request.tenant, authData: request.authData, query,
            searchOptions: { pageSize, pageNumber, sort: { submittedAt: -1 } } });
        return lifecycle.readRecords(reply, query, pageSize, 'ERR_ENG_API_00002', pageNumber);
    },
    /** Gets one exact operator or customer-scoped submission. */
    get: async function (request) {
        this.assertTenant(request);
        if (typeof request.submissionCode !== 'string' || !request.submissionCode.trim()) throw utils.unverified();
        const query = { tenant: request.tenant, code: request.submissionCode };
        if (request.query?.ownerId !== undefined) query.ownerId = request.query.ownerId;
        const reply = await SERVICE.DefaultContactRequestService.get({ tenant: request.tenant, authData: request.authData, query,
            options: { skipItemCache: true }, searchOptions: { pageSize: 1, pageNumber: 1 } });
        return lifecycle.readRecords(reply, query, 1, 'ERR_ENG_API_00002')[0];
    },
    /** Handles find by engagement submission code within the module-owned contract. */
    findByEngagementSubmissionCode: async function (tenant, code) {
        return utils.readReceipt(SERVICE.DefaultContactRequestService, this.internalAccess(), { tenant, engagementSubmissionCode: code });
    },
    /** Commits only the selected transition against the originally read tenant, status and revision. */
    transition: async function (request, previous, next) {
        if (!request.tenant || previous.tenant !== request.tenant || next.tenant !== request.tenant ||
            (request.authData?.tenant !== undefined && request.authData.tenant !== request.tenant))
            throw Object.assign(new Error('contact tenant mismatch'), { code: 'ERR_ENG_API_00002' });
        const changes = { status: next.status, revision: next.revision, updatedAt: next.updatedAt };
        if (next.status === 'RESOLVED') changes.resolvedAt = next.resolvedAt;
        if (next.status === 'CLOSED') changes.closedAt = next.closedAt;
        const response = await SERVICE.DefaultContactRequestService.update({
            tenant: request.tenant, authData: request.authData,
            query: { tenant: request.tenant, code: previous.code, status: previous.status, revision: previous.revision === undefined ? { $exists: false } : previous.revision },
            model: { $set: changes }, options: { upsert: false, returnModified: true },
        });
        return lifecycle.updatedRecord(response, 'ERR_CONTACT_00003', {
            tenant: request.tenant, code: previous.code, status: next.status, revision: next.revision,
        });
    },
    /** Handles save within the module-owned contract. */
    save: async function (request, model) {
        this.assertTenant(request);
        if (model.tenant !== request.tenant) throw utils.unverified();
        const value = this.persistenceModel(model);
        const response = await SERVICE.DefaultContactRequestService.save({ tenant: request.tenant, authData: request.authData, model: value });
        return lifecycle.savedRecord(response, value, 'ERR_ENG_API_00002');
    }
};
