/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module product/test/helpers/searchIndexReceipt
 * @description Binds the real nSearch and Elastic acknowledgement policies to an isolated Product index.
 * @layer test
 * @owner product
 * @override Adapt the fixture through the Product index owner when generated persistence or search contracts change.
 */
const search = require('../../../../../../../nodics.foundation/modules/nSearch/search/src/utils/utils');
const database = require('../../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
const elastic = require('../../../../../../../nodics.foundation/modules/nSearch/elastic/src/schemas/elasticSearchModel').default;

module.exports = {
    /** Exposes the selected index and its actual save receipt validator to offline Product tests. */
    install: function () {
        global.UTILS = { ...global.UTILS, ...database, ...search };
        global.NODICS = { ...global.NODICS, getSearchModel: (moduleName, tenant, indexName) =>
            moduleName === 'product' && tenant && indexName
                ? { tntCode: tenant, documentChangeConfirmed: elastic.documentChangeConfirmed, indexOperationConfirmed: elastic.indexOperationConfirmed } : undefined };
    },
    /** Returns the current fixture projection through the generated owner find contract. */
    read: function (writes, request) {
        const row = writes.findLast(({ model }) => Object.entries(request.query).every(([key, value]) => model[key] === value));
        return { code: 'SUC_FIND_00000', count: row ? 1 : 0, result: row ? [structuredClone(row.model)] : [] };
    },
    /** Genuine generated responses for refresh and zero-or-more persisted and indexed withdrawals. */
    refresh: function () {
        return { code: 'SUC_SRCH_00000', result: { _shards: { total: 1, successful: 1, failed: 0 } } };
    },
    /** Returns the admitted existence response for the selected Product index after withdrawal. */
    withdraw: function (count = 0) {
        return { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: count, modifiedCount: count } };
    },
    /** Returns the acknowledged number of removed Product projections. */
    remove: function (count = 0) {
        return { code: 'SUC_SRCH_00000', result: { timed_out: false, deleted: count, version_conflicts: 0, failures: [] } };
    },
    /** Records the isolated index write and returns the receipt shape from the single-document pipeline. */
    save: function (writes, request) {
        writes.push(request);
        return { code: 'SUC_SRCH_00000', result: [{ _id: request.model.code, result: 'created', _shards: { failed: 0 } }] };
    }
};
