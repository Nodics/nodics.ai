/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
const { isDeepStrictEqual } = require('node:util');
const submissionIndex = require('../schemas/schemas').order.orderLifecycleRequest.indexes.composite;
/**
 * @module order/src/service/defaultOrderLifecycleRepositoryService
 * @description Adapts generated Order lifecycle persistence to bounded tenant operations.
 * @layer service
 * @owner order
 * @override A later active module can extend DefaultOrderLifecycleRepositoryService through the service loader using the same artifact name.
 */
module.exports = {
    /** Unwraps a standard result envelope while preserving raw provider values. */
    unwrap: function (response) { return response && Object.prototype.hasOwnProperty.call(response, 'result') ? response.result : response; },
    /** Requires an affirmative generated-owner envelope before interpreting write or read evidence. */
    confirmedResult: function (response) {
        if (!response || !/^SUC_/.test(response.code || '') || response.error || response.success === false || response.failed === true ||
            response.acknowledged === false || response.errors && (!Array.isArray(response.errors) || response.errors.length > 0))
            throw new Error('Lifecycle persistence is unconfirmed; reread and reconcile the original request');
        return this.unwrap(response);
    },
    /** Lists bounded lifecycle records. @param {string} tenant Tenant. @param {Object} query Query. @param {Object} authData Auth context. @param {number} limit Limit. @returns {Promise<Array>} Records. */
    list: async function (tenant, query, authData, limit) {
        const pageSize = Math.min(Number(limit === undefined ? 50 : limit), 100);
        if (!tenant || (authData?.tenant !== undefined && authData.tenant !== tenant) ||
            (query?.tenant !== undefined && query.tenant !== tenant) ||
            !Number.isSafeInteger(pageSize) || pageSize < 1)
            throw new Error('A scoped, bounded Order lifecycle read is required');
        const response = await SERVICE.DefaultOrderLifecycleRequestService.get({
            tenant, authData, query: { ...query, tenant }, options: { recursive: false, skipItemCache: true },
            searchOptions: { pageSize, pageNumber: 1 }
        });
        const rows = this.confirmedResult(response);
        if (!Array.isArray(rows) || rows.length > pageSize ||
            (response.count !== undefined && (!Number.isSafeInteger(response.count) ||
                response.count < rows.length || Math.min(response.count, pageSize) !== rows.length)) ||
            rows.some(row => !row || row.tenant !== tenant || ['ownerId', 'code', 'orderCode', 'idempotencyKey'].some(key =>
                typeof query?.[key] === 'string' && row[key] !== query[key])))
            throw new Error('Order lifecycle records are unconfirmed');
        return rows;
    },
    /** Gets one lifecycle record. @param {string} tenant Tenant. @param {string} code Code. @param {Object} authData Auth context. @returns {Promise<Object>} Record. */
    get: async function (tenant, code, authData) {
        const rows = await this.list(tenant, { code }, authData, 2);
        if (rows.length > 1) throw new Error('Order lifecycle record is ambiguous');
        return rows[0];
    },
    /** Verifies the existing database owner's installed uniqueness fence for a fresh generic submission. */
    assertSubmissionIndex: async function (tenant) {
        const schema = 'orderLifecycleRequest';
        const model = NODICS.getModels('order', tenant)?.[UTILS.createModelName(schema)];
        const evidence = model && await SERVICE.DefaultDatabaseModelHandlerService.inspectIndexes(model);
        const key = Object.fromEntries(Object.values(submissionIndex).map(field => [field.name, 1]));
        const predicate = submissionIndex.tenant.options.partialFilterExpression;
        if (evidence?.versioned !== false || !Array.isArray(evidence.indexes) || !evidence.indexes.some(index =>
            index.unique === true && index.sparse !== true && index.expireAfterSeconds === undefined &&
            (!index.collation || index.collation.locale === 'simple') && isDeepStrictEqual(index.key, key) &&
            isDeepStrictEqual(index.partialFilterExpression, predicate)))
            throw new Error('Order lifecycle submission uniqueness is unconfirmed; inspect the installed Order index');
    },
    /** Saves a lifecycle record. @param {string} tenant Tenant. @param {Object} model Model. @param {Object} authData Auth context. @returns {Promise<Object>} Stored record. */
    save: async function (tenant, model, authData) {
        if (!tenant || model?.tenant !== tenant || (authData?.tenant !== undefined && authData.tenant !== tenant))
            throw new Error('A scoped Order lifecycle record is required');
        if (typeof model.ownerId !== 'string' || !model.ownerId.trim() ||
            typeof model.idempotencyKey !== 'string' || !model.idempotencyKey.trim() ||
            !model.evidence?.submissionIntent || typeof model.evidence.submissionIntent !== 'object' ||
            Array.isArray(model.evidence.submissionIntent)) throw new Error('Order lifecycle submission identity is incomplete');
        await this.assertSubmissionIndex(tenant);
        const expected = structuredClone(model);
        const response = await SERVICE.DefaultOrderLifecycleRequestService.save({
            tenant, authData, model, options: { insertOnly: true }
        });
        const stored = this.confirmedResult(response);
        if (typeof stored?.code !== 'string' || !stored.code ||
            ['tenant', 'enterpriseCode', 'ownerId', 'orderCode', 'idempotencyKey', 'requestType', 'status', 'revision'].some(key => stored[key] !== expected[key]) ||
            (expected.code !== undefined && stored.code !== expected.code) ||
            !isDeepStrictEqual(stored.evidence?.submissionIntent, expected.evidence?.submissionIntent))
            throw new Error('Order lifecycle submission is unconfirmed; reread the original intent');
        return stored;
    },
    /** Updates a lifecycle record optimistically. @param {string} tenant Tenant. @param {Object} record Current record. @param {Object} patch Patch. @param {Object} authData Auth context. @returns {Promise<Object>} Updated record. */
    update: async function (tenant, record, patch, authData) {
        const fail = () => { throw new Error('Lifecycle persistence is unconfirmed; reread and reconcile the original request'); };
        if (typeof tenant !== 'string' || !tenant || record.tenant !== tenant || typeof record.code !== 'string' || !record.code ||
            !Number.isSafeInteger(record.revision) || record.revision < 0 || record.revision >= Number.MAX_SAFE_INTEGER ||
            patch.revision !== record.revision + 1 ||
            ['tenant', 'code', 'enterpriseCode', 'ownerId', 'orderCode'].some(key => patch[key] !== undefined && patch[key] !== record[key])) fail();
        const owner = SERVICE.DefaultOrderLifecycleRequestService;
        const placement = Object.fromEntries(['enterpriseCode', 'ownerId', 'orderCode']
            .filter(key => typeof record[key] === 'string').map(key => [key, record[key]]));
        const result = this.confirmedResult(await owner.update({ tenant, authData,
            options: { recursive: false, skipItemCache: true },
            query: { tenant, code: record.code, ...placement, revision: record.revision }, model: { $set: patch } }));
        if (result?.acknowledged !== true || result.matchedCount !== 1 || result.modifiedCount !== 1 ||
            result.upsertedCount > 0 || result.upsertedId != null) fail();
        const rows = this.confirmedResult(await owner.get({ tenant, authData,
            options: { recursive: false, skipItemCache: true },
            query: { tenant, code: record.code, ...placement, revision: patch.revision },
            searchOptions: { pageSize: 2, limit: 2, pageNumber: 1 } }));
        if (!Array.isArray(rows) || rows.length !== 1) fail();
        const stored = rows[0];
        if (['tenant', 'code', 'enterpriseCode', 'ownerId', 'orderCode'].some(key => stored[key] !== record[key]) ||
            Object.entries(patch).some(([key, value]) => !isDeepStrictEqual(stored[key], value))) fail();
        return stored;
    }
};
