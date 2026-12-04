/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module cart/test/helpers/cartWriteClaimFixture
 * @description Supplies exact in-memory generated CAS/insert-only acknowledgements for Cart owner and Checkout recovery regressions.
 * @owner cart
 * @layer test
 * @override Keep adapters isolated to these tests and preserve other domains' real or fixture model/services.
 */

/** Implements the generated owner repository contract for supplied rows. */
function generated(rows) {
    const matching = (query) => rows.filter((row) => Object.entries(query).every(([k, v]) => row[k] === v));
    return {
        get: async ({ query }) => {
            const result = structuredClone(matching(query));
            return { code: 'SUC_FIND_00000', count: result.length, result };
        },
        save: async ({ model, options }) => {
            const row = rows.find((item) => item.code === model.code);
            if (row && options?.insertOnly) throw Error('Duplicate code');
            if (row) Object.assign(row, structuredClone(model));
            else rows.push(structuredClone(model));
            return { result: structuredClone(model) };
        },
        update: async ({ query, model }) => {
            const rows = matching(query);
            for (const row of rows) Object.assign(row, structuredClone(model.$set || model));
            return {
                code: 'SUC_UPD_00000',
                result: { acknowledged: true, matchedCount: rows.length, modifiedCount: rows.length }
            };
        }
    };
}

/** Installs only the private Cart claim repository and qualifiers while retaining existing business model repositories. */
function installCartWriteClaimFixture() {
    const prior = global.NODICS || {},
        utils = global.UTILS || {},
        services = global.SERVICE;
    const naming = utils.createModelName || ((key) => key);
    const models = Object.fromEntries(
        ['cart', 'cartEntry', 'cartWriteClaimRecord'].map((key) => [
            naming(key),
            {
                primaryKey: 'code',
                versioned: false,
                compareAndSetItem() {},
                updateItems() {},
                rawSchema: { definition: { revision: { type: 'int' } } }
            }
        ])
    );
    const selected = Object.values(models);
    const concurrency = services.DefaultModelConcurrencyService;
    const database = services.DefaultDatabaseModelHandlerService;
    global.UTILS = {
        readScopedGeneratedRows: require('../../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils').readScopedGeneratedRows,
        ...utils, createModelName: naming
    };
    global.NODICS = {
        ...prior,
        getModels: (owner, ...args) =>
            owner === 'cart' ? { ...prior.getModels?.(owner, ...args), ...models } : prior.getModels?.(owner, ...args)
    };
    services.DefaultCartWriteClaimService = require('../../src/service/defaultCartWriteClaimService');
    services.DefaultCartWriteClaimRecordService = generated([]);
    services.DefaultModelConcurrencyService = {
        ...concurrency,
        getField: (schema, ...args) =>
            selected.some((model) => model.rawSchema === schema) ? undefined : concurrency?.getField(schema, ...args)
    };
    services.DefaultDatabaseModelHandlerService = {
        ...database,
        inspectIndexes: async (model, ...args) =>
            selected.includes(model)
                ? { versioned: false, indexes: [{ key: { code: 1 }, unique: true }] }
                : database?.inspectIndexes(model, ...args)
    };
}
module.exports = { generated, installCartWriteClaimFixture };
