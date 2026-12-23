/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module fulfillmentCore/service/defaultFulfillmentMethodReviewService
 * @owner fulfillmentCore
 * @layer service
 * @description Resolve Store delivery and return choices through nImport and signed owner review.
 * @override Keep existing actor, revision, owner and scope checks.
 */
const review = require('../../../../../../../nodics.foundation/modules/nAuth/src/utils/reviewedCommand');
const { confirmedGeneratedInsertRow, isConfirmedGeneratedRevisionUpdate } =
    require('../../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
const { isDeepStrictEqual: equal } = require('node:util');

module.exports = {
    /** Reusable capabilities. A Store must select the available subset. */
    returns: function () {
        return [
            { code: 'PICKUP', label: 'Pickup from address', requiresAddress: true },
            { code: 'DROP_OFF', label: 'Drop off', requiresAddress: false },
            { code: 'STORE_RETURN', label: 'Store return', requiresAddress: false },
        ];
    },

    /** Fail before offering an unverified method. */
    fail: function () {
        throw new CLASSES.NodicsError('ERR_FULFILLMENT_CUSTOMER_METHODS_UNAVAILABLE');
    },

    /** Read the merchant and transaction currency from the actual Store in this partition. */
    store: async function (tenant, storeCode) {
        if (!tenant || typeof storeCode !== 'string' || !/^[A-Za-z0-9_.:-]{1,96}$/.test(storeCode)) this.fail();
        const row = await SERVICE.DefaultStoreSalesChannelService.store({ tenant, platform: true }, storeCode);
        const store = SERVICE.DefaultStoreContextService.activeMerchantStore(tenant, row);
        if (store.code !== storeCode || typeof row.defaultCurrency !== 'string' || !/^[A-Z]{3}$/.test(row.defaultCurrency)) this.fail();
        return { code: storeCode, enterpriseCode: store.enterpriseCode, revision: store.revision, currency: row.defaultCurrency };
    },

    /** Build the same Store selection for explicit Sample adoption and review in Axis. */
    selection: function (tenant, store, input) {
        const { promise, returns } = input;
        const choices = this.returns();
        if (typeof promise !== 'string' || !promise.trim() || promise.length > 160 ||
            !Array.isArray(returns) || new Set(returns).size !== returns.length ||
            returns.some(code => !choices.some(method => method.code === code))) this.fail();
        return { code: 'customerMethods:' + store.code, storeCode: store.code, enterpriseCode: store.enterpriseCode,
            tenant, active: true, methods: [{ code: 'STANDARD', label: 'Standard', currency: store.currency, price: '0.00',
                promise: promise.trim(), requiresAddress: true, returnEligible: !!returns.length }],
            returnMethods: choices.filter(method => returns.includes(method.code)) };
    },

    /** Derive the Store scope before nImport expands the generated query. Never re-enable a changed selection. */
    prepareImportRows: async function (context, rows) {
        const { tenant, authData, operation } = context;
        if (operation !== 'saveAll' || !tenant || authData?.tenant && authData.tenant !== tenant) this.fail();
        const prepared = [];
        for (const row of rows) {
            if (row.code === 'customerMethods' && row.tenant === tenant && !row.storeCode) {
                prepared.push(row);
                continue;
            }
            if (Object.keys(row).sort().join(',') !== 'promise,returns,storeCode') this.fail();
            const store = await this.store(tenant, row.storeCode);
            if (!context.actorEnterprise ||
                [context.enterpriseCode, context.actorEnterprise, authData?.entCode].some(value =>
                value !== undefined && value !== store.enterpriseCode)) this.fail();
            const model = this.selection(tenant, store, row);
            const prior = await SERVICE.DefaultFulfillmentOperationService.record({ tenant, authData }, model.code);
            if (prior && Object.entries(model).some(([key, value]) => !equal(prior[key], value))) this.fail();
            prepared.push(model);
        }
        return prepared;
    },

    /** Retain the owner identity in the generated save selector. */
    scopedImportQuery: function (query) {
        if (query?.code !== '$code' || query?.tenant !== '$tenant') this.fail();
        return query;
    },

    /** Inspect, replace or withdraw this Store's free delivery terms with optimistic concurrency. */
    delivery: async function (request) {
        const input = review.input(request, ['storeCode', 'promise', 'returns']);
        const check = () => review.administrator(request, 'commerce.fulfillment.method.manage');
        check();
        const { tenant } = request;
        const store = await this.store(tenant, input.storeCode);
        if (store.enterpriseCode !== request.authData.entCode &&
            !SERVICE.DefaultSecuredRequestPipelineService.hasPlatformFullAccess(request)) this.fail();
        const code = 'customerMethods:' + store.code;
        const owner = SERVICE.DefaultFulfillmentOperationService;
        const current = await owner.record(request, code);
        if (current && (current.storeCode !== store.code || current.enterpriseCode !== store.enterpriseCode ||
            !Number.isSafeInteger(current.revision) || current.revision < 0)) this.fail();
        const enable = input.action === 'enable';
        const next = enable ? this.selection(tenant, store, input) :
            { code, tenant, storeCode: store.code, enterpriseCode: store.enterpriseCode, active: false, methods: [], returnMethods: [] };
        const describe = row => row?.active === false ? 'Withdrawn' : !row ? 'No Store selection' :
            [...owner.publicMethods(row.methods, true).map(m => m.label + ' ' + m.currency + ' ' + m.price + ' · ' + m.promise),
                ...owner.publicMethods(row.returnMethods, false).map(m => m.label)].join(' · ');
        const result = review.check(request, 'delivery', input, { current: current || null, store, next },
            { Store: store.code, Merchant: store.enterpriseCode, Current: describe(current),
                ...(input.action !== 'inspect' && { Proposed: describe(next) }) },
            !current || Object.entries(next).some(([key, value]) => !equal(value, current[key])));
        if (result) return { ...result, choices: this.returns().map(row => ({ value: row.code, label: row.label })) };
        if (!equal(store, await this.store(tenant, store.code))) this.fail();
        check();
        const service = SERVICE.DefaultFulfillmentCustomerMethodsService;
        const context = { tenant, authData: SERVICE.DefaultFulfillmentReturnExecutionService.serviceAuthData(request) };
        const revision = (current?.revision || 0) + 1;
        if (current) {
            const updated = await service.update({ ...context, query: { tenant, code, revision: current.revision },
                model: { $set: { active: next.active, methods: next.methods, returnMethods: next.returnMethods, revision } },
                options: { returnModified: false } });
            if (!isConfirmedGeneratedRevisionUpdate(updated)) this.fail();
        } else {
            const saved = await service.save({ ...context, model: { ...next, revision }, options: { insertOnly: true, returnModified: false } });
            if (confirmedGeneratedInsertRow(saved)?.code !== code) this.fail();
        }
        const after = await owner.record(request, code);
        if (after?.revision !== revision || Object.entries(next).some(([key, value]) => !equal(value, after[key]))) this.fail();
        return { saved: true };
    },
};
