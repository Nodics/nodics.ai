/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
const crypto = require('crypto');
/** @module customerReview/src/service/defaultCustomerReviewRepositoryService @description Adapts generated review persistence with mandatory tenant filters and internal service identity. @layer service @owner customerReview @override Storage adapters may replace this service without weakening tenant or immutable evidence contracts. */
const lifecycle = require('../../../engagementCore/src/utils/utils');
const policyValues = require('../../../engagementCore/src/utils/engagementPolicyValues');
module.exports = {
    /** Conditionally updates this owner's existing privacy record using the original actor and routed tenant. */
    updatePrivacy: function (change) { return this.service('customerReview').update(change); },
    /** Returns internal generated-service access. */
    internalAccess: function () { return { userGroups: ['serviceAccountUserGroup'] }; },
    /** Resolves a generated review schema service. */
    service: function (type) { let name = 'Default' + type.charAt(0).toUpperCase() + type.slice(1) + 'Service'; if (!SERVICE[name]) throw SERVICE.DefaultCustomerReviewGovernanceService.error('ERR_REVIEW_00001', 'review persistence unavailable'); return SERVICE[name]; },
    /** Adds standard persistence fields. */
    model: function (value) { let now = new Date(); return Object.assign({ active: true, code: crypto.randomUUID(), created: now, updated: now }, value); },
    /** Requires the supplied principal and persistence routing to agree. */
    assertTenant: function (tenant, authData) {
        if (!tenant || (authData?.tenant !== undefined && authData.tenant !== tenant))
            throw SERVICE.DefaultCustomerReviewGovernanceService.error('ERR_REVIEW_00011', 'tenant mismatch');
    },
    /** Saves only a record owned by the routed tenant. */
    save: async function (type, tenant, value, authData) {
        this.assertTenant(tenant, authData);
        if (value.tenant !== tenant) throw SERVICE.DefaultCustomerReviewGovernanceService.error('ERR_REVIEW_00011', 'tenant mismatch');
        const enterpriseCode = lifecycle.recordEnterprise(tenant, authData, value.enterpriseCode);
        const model = this.model({ ...value, enterpriseCode });
        const response = await this.service(type).save({ tenant, authData: authData || this.internalAccess(), model });
        return lifecycle.savedRecord(response, model, 'ERR_REVIEW_00001');
    },
    /** Gets one exact tenant-scoped record. */
    get: async function (type, tenant, code, authData) {
        this.assertTenant(tenant, authData);
        if (typeof code !== 'string' || !code.trim())
            throw SERVICE.DefaultCustomerReviewGovernanceService.error('ERR_REVIEW_00001', 'record code required');
        const criteria = { tenant, code, enterpriseCode: lifecycle.recordEnterprise(tenant, authData) };
        const response = await this.service(type).get({ tenant, authData: authData || this.internalAccess(),
            query: criteria, options: { skipItemCache: true }, searchOptions: { pageSize: 1, pageNumber: 1 } });
        return lifecycle.readRecords(response, criteria, 1, 'ERR_REVIEW_00001')[0];
    },
    /** Reads an acknowledged, counted page through the generated schema owner. */
    readPage: async function (type, tenant, query, pageNumber, pageSize, sort) {
        this.assertTenant(tenant);
        lifecycle.recordEnterprise(tenant, undefined, query.enterpriseCode);
        const response = await this.service(type).get({
            tenant, authData: this.internalAccess(), query: { ...query, tenant },
            options: { skipItemCache: true }, searchOptions: { pageNumber, pageSize, sort },
        });
        const count = response?.count;
        const rows = response?.result;
        const expected = Math.min(pageSize, Math.max(0, count - (pageNumber - 1) * pageSize));
        if (response?.code !== 'SUC_FIND_00000' || !lifecycle.acknowledged(response, 'SUC_FIND_00000') ||
            !Number.isSafeInteger(count) || count < 0 || !Array.isArray(rows) || rows.length !== expected ||
            new Set(rows.map(row => row?.code)).size !== rows.length ||
            rows.some(row => !row || row.tenant !== tenant || typeof row.code !== 'string' || !row.code ||
                !Object.entries(query).every(([key, value]) => {
                    const actual = key === 'authenticity.verified' ? row.authenticity?.verified : row[key];
                    return value === null ? actual === null || actual === undefined : actual === value;
                }))) {
            throw SERVICE.DefaultCustomerReviewGovernanceService.error('ERR_REVIEW_00001', 'inconsistent review evidence page');
        }
        return { rows, count };
    },
    /** Lists one bounded tenant-scoped record set. */
    list: async function (type, tenant, query, authData, limit) {
        this.assertTenant(tenant, authData);
        const criteria = { ...query, tenant, enterpriseCode: lifecycle.recordEnterprise(tenant, authData, query.enterpriseCode) };
        const pageSize = Math.min(policyValues.integer(limit || 25, 25, 'limit'), 100);
        const response = await this.service(type).get({ tenant, authData: authData || this.internalAccess(),
            query: criteria, searchOptions: { pageSize, pageNumber: 1 } });
        return lifecycle.readRecords(response, criteria, pageSize, 'ERR_REVIEW_00001');
    }
};
