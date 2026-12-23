/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
const crypto = require('crypto');
const lifecycle = require('../../../engagementCore/src/utils/utils');
/** @module customerFeedback/src/service/defaultCustomerFeedbackRepositoryService @description Adapts generated feedback persistence with mandatory tenant filters. @layer service @owner customerFeedback @override Storage adapters may replace this service without weakening tenant and ownership boundaries. */
const policyValues = require('../../../engagementCore/src/utils/engagementPolicyValues');
module.exports = {
    /** Returns internal generated-service access. */ internalAccess: function () { return { userGroups: ['serviceAccountUserGroup'] }; },
    /** Resolves a generated feedback service. */ service: function (type) { let name = 'Default' + type.charAt(0).toUpperCase() + type.slice(1) + 'Service'; if (!SERVICE[name]) throw SERVICE.DefaultCustomerFeedbackGovernanceService.error('ERR_FEEDBACK_00001', 'feedback persistence unavailable'); return SERVICE[name]; },
    /** Adds standard model evidence. */ model: function (value) { let now = new Date(); return Object.assign({ active: true, code: crypto.randomUUID(), created: now, updated: now }, value); },
    /** Rejects a missing partition or an identity from another partition before storage access. */
    assertTenant: function (tenant, authData) {
        if (!tenant || (authData?.tenant !== undefined && authData.tenant !== tenant))
            throw SERVICE.DefaultCustomerFeedbackGovernanceService.error('ERR_FEEDBACK_00007', 'tenant mismatch');
    },
    /** Conditionally redacts the admitted Feedback record using the shared Engagement privacy contract. */
    updatePrivacy: function (change) { return this.service('customerFeedback').update(change); },
    /** Performs a bounded owner mutation and returns only the acknowledged updated snapshot. */
    updateFeedback: async function (request, previous, model, extra) {
        this.assertTenant(request.tenant, request.authData);
        const enterpriseCode = lifecycle.enterpriseCode(request);
        if (previous.tenant !== request.tenant || previous.enterpriseCode !== enterpriseCode) throw SERVICE.DefaultCustomerFeedbackGovernanceService.error('ERR_FEEDBACK_00007', 'tenant mismatch');
        const query = Object.assign({}, extra, {
            tenant: request.tenant, enterpriseCode, code: previous.code, status: previous.status,
            revision: previous.revision === undefined ? { $exists: false } : previous.revision,
        });
        const result = await this.service('customerFeedback').update({
            tenant: request.tenant, authData: request.authData, query, model,
            options: { upsert: false, returnModified: true },
        });
        return lifecycle.updatedRecord(result, 'ERR_FEEDBACK_00004', {
            tenant: request.tenant, enterpriseCode, code: previous.code, status: model.$set.status, revision: model.$set.revision,
        });
    },
    /** Saves only the routed Feedback model and confirms the same owner identity. */
    save: async function (type, tenant, value, authData) {
        this.assertTenant(tenant, authData);
        if (value.tenant !== tenant) throw SERVICE.DefaultCustomerFeedbackGovernanceService.error('ERR_FEEDBACK_00007', 'tenant mismatch');
        const enterpriseCode = lifecycle.recordEnterprise(tenant, authData, value.enterpriseCode);
        const model = this.model({ ...value, enterpriseCode });
        const response = await this.service(type).save({ tenant, authData: authData || this.internalAccess(), model });
        return lifecycle.savedRecord(response, model, 'ERR_FEEDBACK_00007');
    },
    /** Gets one exact tenant-scoped record without the item cache. */
    get: async function (type, tenant, code, authData) {
        this.assertTenant(tenant, authData);
        if (typeof code !== 'string' || !code.trim())
            throw SERVICE.DefaultCustomerFeedbackGovernanceService.error('ERR_FEEDBACK_00007', 'record code required');
        const criteria = { tenant, code, enterpriseCode: lifecycle.recordEnterprise(tenant, authData) };
        const response = await this.service(type).get({ tenant, authData: authData || this.internalAccess(), query: criteria,
            options: { skipItemCache: true }, searchOptions: { pageSize: 1, pageNumber: 1 } });
        return lifecycle.readRecords(response, criteria, 1, 'ERR_FEEDBACK_00007')[0];
    },
    /** Releases one fresh advisory result after its exact sources have been rechecked. */
    completeInsight: async function (request, provisional, insight) {
        this.assertTenant(request.tenant, request.authData);
        const enterpriseCode = lifecycle.enterpriseCode(request);
        if (provisional?.enterpriseCode !== enterpriseCode || !provisional?.code || provisional.tenant !== request.tenant || insight.tenant !== request.tenant)
            throw SERVICE.DefaultCustomerFeedbackGovernanceService.error('ERR_FEEDBACK_00007', 'tenant mismatch');
        const result = await this.service('customerFeedbackInsight').update({
            tenant: request.tenant, authData: request.authData,
            query: { tenant: request.tenant, enterpriseCode, code: provisional.code, active: false, status: 'DELETED', deletedAt: { $exists: false } },
            model: { $set: { active: true, status: insight.status, value: insight.value, policyVersion: insight.policyVersion } },
            options: { upsert: false, returnModified: true },
        });
        return lifecycle.updatedRecord(result, 'ERR_FEEDBACK_00001', {
            tenant: request.tenant, enterpriseCode, code: provisional.code, active: true, status: insight.status, policyVersion: insight.policyVersion,
        });
    },
    /** Applies source privacy to all derived rows in this partition, including an in-progress generation. */
    retireInsights: async function (request, feedback, time) {
        this.assertTenant(request.tenant, request.authData);
        const enterpriseCode = lifecycle.enterpriseCode(request);
        if (feedback?.enterpriseCode !== enterpriseCode || !feedback?.code || feedback.tenant !== request.tenant)
            throw SERVICE.DefaultCustomerFeedbackGovernanceService.error('ERR_FEEDBACK_00007', 'tenant mismatch');
        const response = await this.service('customerFeedbackInsight').update({
            tenant: request.tenant, authData: request.authData,
            query: { tenant: request.tenant, enterpriseCode, sourceFeedbackCodes: feedback.code, $or: [
                { status: { $ne: 'DELETED' } }, { status: 'DELETED', active: false, deletedAt: { $exists: false } },
            ] },
            model: { $set: { active: false, status: 'DELETED', deletedAt: time } }, options: { upsert: false },
        });
        const result = response?.result;
        const matched = result?.matchedCount ?? result?.n;
        const modified = result?.modifiedCount ?? result?.nModified;
        if (response?.code !== 'SUC_UPD_00000' || response.error || response.success === false ||
            response.acknowledged === false || (response.errors !== undefined &&
                (!Array.isArray(response.errors) || response.errors.length)) ||
            result?.acknowledged === false || !(result?.acknowledged === true || result?.ok === 1) ||
            !Number.isSafeInteger(matched) || matched < 0 || modified !== matched) {
            throw SERVICE.DefaultCustomerFeedbackGovernanceService.error('ERR_FEEDBACK_00001', 'derived feedback retirement was not confirmed');
        }
        return response;
    },
    /** Lists a bounded tenant-scoped result. */
    list: async function (type, tenant, query, authData, limit) {
        this.assertTenant(tenant, authData);
        const criteria = { ...query, tenant, enterpriseCode: lifecycle.recordEnterprise(tenant, authData, query.enterpriseCode) };
        const pageSize = Math.min(policyValues.integer(limit || 25, 25, 'limit'), 100);
        const response = await this.service(type).get({ tenant, authData: authData || this.internalAccess(),
            query: criteria, searchOptions: { pageSize, pageNumber: 1 } });
        return lifecycle.readRecords(response, criteria, pageSize, 'ERR_FEEDBACK_00007');
    }
};
