/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module copilotProvider/test/helpers/budgetRecords
 * @description Provides in-memory generated budget records for recurring budget owner tests.
 * @layer test
 * @owner copilotProvider
 * @override Tests may supply their own records while preserving the generated service response shape.
 */
const owner = require('../../src/service/defaultCopilotRecurringBudgetService');

/**
 * Installs the recurring budget owner and an isolated generated persistence fixture in SERVICE.
 * @param {Array<Object>} enterprises Enterprise scopes and their employee allocations.
 * @param {Map<string,Object>} [records] Mutable map shared by fixture reads and writes.
 * @returns {Object} Fixture owner, generated store and backing record map.
 */
module.exports = function budgetRecords(enterprises, records = new Map()) {
    const count = row => ({ revision: 0, active: true, changes: [], ...row });
    const seed = () => enterprises.flatMap(({ tenantCode, enterpriseCode, users, ...enterprise }) => {
        const scope = { tenantCode, enterpriseCode }, code = owner.code(scope);
        return [
            count({ ...scope, ...enterprise, code, ownerType: 'ENTERPRISE' }),
            ...users.map(user => count({ ...scope, ...user, code: owner.code(scope, user.principalCode),
                ownerType: 'EMPLOYEE', parentBudgetCode: code })),
        ];
    });
    const store = {
        get: async ({ tenant, query, searchOptions: { pageNumber, pageSize } }) => {
            const matches = seed().concat([...records.values()]).filter(row => row.tenantCode === tenant &&
                Object.entries(query).every(([key, value]) => row[key] === value))
                .sort((left, right) => left.code.localeCompare(right.code));
            return { code: 'SUC_FIND_00000', result: structuredClone(matches.slice((pageNumber - 1) * pageSize, pageNumber * pageSize)),
                count: matches.length };
        },
        save: async ({ model }) => {
            if (records.has(model.code)) throw new Error('Duplicate budget');
            records.set(model.code, structuredClone(model));
            return { code: 'SUC_SAVE_00000', result: model };
        },
        update: async ({ query, model }) => {
            const row = records.get(query.code);
            const matched = row && Object.entries(query).every(([key, value]) => row[key] === value);
            if (matched) records.set(query.code, { ...row, ...structuredClone(model) });
            return { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: matched ? 1 : 0, modifiedCount: matched ? 1 : 0 } };
        },
    };
    SERVICE.DefaultCopilotRecurringBudgetService = owner;
    SERVICE.DefaultCopilotBudgetService = store;
    return { owner, store, records };
};
