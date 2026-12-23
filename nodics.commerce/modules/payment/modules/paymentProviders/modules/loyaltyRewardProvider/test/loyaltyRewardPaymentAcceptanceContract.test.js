/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module loyaltyRewardProvider/test/loyaltyRewardPaymentAcceptanceContract
 * @description Proves earn, reserve, capture, release, refund, and payment evidence across Commerce Payment
 *   and Loyalty services.
 * @layer test
 * @owner loyaltyRewardProvider
 * @override Extend the loyaltyRewardProvider test fixtures and expectations when this owner contract
 *   changes.
 */
const assert = require('node:assert/strict');
const paymentExecution = require('../../../../paymentCore/src/service/defaultPaymentExecutionService');
const provider = require('../src/service/defaultLoyaltyRewardPaymentProviderService');
const operationService = require('../../../../../../../../nodics.loyalty/modules/loyaltyWallet/src/service/defaultLoyaltyRewardOperationService');
const loyaltyAmount = require('../../../../../../../../nodics.loyalty/modules/loyaltyCore/src/service/defaultLoyaltyAmountService');
require('../../../../../../../../nodics.loyalty/modules/loyaltyWallet/test/helpers/runtimeEnums')();
const decision = require('../../../../../../../../nodics.loyalty/modules/loyaltyWallet/src/service/defaultLoyaltyReservationDecisionService');
const transaction = require('../../../../../../../../nodics.loyalty/modules/loyaltyWallet/src/service/defaultLoyaltyTransactionService');
const runtimePrincipal = require('../../../../../../../../nodics.foundation/modules/nAuth/src/service/identity/defaultServiceTokenService');
const tenant = 'runtimeTenantFromToken';
const receiverGrant = { tenant, serviceId: 'commerce', entCode: 'platform', projectCode: 'project',
    environmentCode: 'test', serverCode: 'commerce', instanceCode: 'instance', assignmentCode: 'assignment' };
const database = {};
const models = {};
for (const [owner, name] of [
    ['loyaltyReservation', 'rewardReservationDecision'], ['loyaltyReservation', 'rewardReservation'],
    ['loyaltyWallet', 'loyaltyWalletRewardBalance'], ['loyaltyLedger', 'rewardLedgerEntry']
]) {
    models[owner] ??= {};
    models[owner][name] = { dataBase: database, versioned: false, compareAndSetItem() {},
        rawSchema: { transaction: { enabled: true, sideEffects: 'none' }, cache: { enabled: false }, event: { enabled: false } } };
}
global.NODICS = { getModels: owner => models[owner], getSelectedEnvironmentName: () => receiverGrant.environmentCode };
global.UTILS = { createModelName: name => name };

function createStore() {
    const rows = [];
    const matches = (row, query) => Object.keys(query || {}).every(key => row[key] === query[key]);
    return {
        rows,
        get: async request => {
            const result = structuredClone(rows.filter(row => matches(row, request.query || {})));
            return { code: 'SUC_FIND_00000', count: result.length, result };
        },
        save: async request => {
            if (request.options?.insertOnly && rows.some(row => row.code === request.model.code)) throw new Error('duplicate owner code');
            rows.push(structuredClone(request.model));
            return { code: 'SUC_SAVE_00000', result: structuredClone(request.model) };
        },
        update: async request => {
            const index = rows.findIndex(row => matches(row, request.query || {}));
            assert.equal(request.options.upsert, false);
            if (index >= 0) rows[index] = { ...rows[index], ...structuredClone(request.model.$set || request.model) };
            return { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: Number(index >= 0), modifiedCount: Number(index >= 0) } };
        }
    };
}

function paymentRepository() {
    const rows = [];
    return {
        rows,
        find: async (tenant, idempotencyKey) => rows.find(row => row.tenant === tenant && row.idempotencyKey === idempotencyKey),
        record: async model => {
            rows.push(Object.assign({}, model));
            return Object.assign({}, model);
        }
    };
}

const balanceStore = createStore();
const ledgerStore = createStore();
const reservationStore = createStore();
const redemptionStore = createStore();
const decisionStore = createStore();
const accountingStores = [balanceStore, ledgerStore, reservationStore, redemptionStore, decisionStore];
const approvals = new WeakSet();
const repository = paymentRepository();

global.CONFIG = { get: key => key === 'loyaltyRewardProvider' ? require('../config/properties').loyaltyRewardProvider : key === 'loyalty' ? {
    ...require('../../../../../../../../nodics.loyalty/modules/loyaltyCore/config/properties').loyalty,
    ...require('../../../../../../../../nodics.loyalty/modules/loyaltyReservation/config/properties').loyalty,
    ...require('../../../../../../../../nodics.loyalty/modules/loyaltyWallet/config/properties').loyalty,
    transactions: { enabled: true, moduleName: 'loyaltyWallet' }
} : key === 'database' ? { transactions: { enabled: true, failClosed: true, maximumCommitTimeMs: 1000 } } : undefined };
global.SERVICE = {
    DefaultSecuredRequestPipelineService: require('../../../../../../../../nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService'),
    DefaultLoyaltyAmountService: loyaltyAmount,
    DefaultLoyaltyRewardOperationService: operationService,
    DefaultLoyaltyReservationDecisionService: decision,
    DefaultRewardReservationDecisionService: decisionStore,
    DefaultLoyaltyTransactionService: transaction,
    DefaultServiceTokenService: runtimePrincipal,
    DefaultRuntimeReceiverApprovalService: {
        open: async (request, owner, scope) => {
            assert.equal(request.tenant, tenant);
            assert.equal(owner, 'loyaltyWallet');
            assert.equal(scope, 'reservationDecisions');
            const proof = { entries: [structuredClone(receiverGrant)] };
            approvals.add(proof);
            return proof;
        },
        assertCurrent: async proof => {
            assert(approvals.has(proof));
            assert.deepEqual(proof.entries, [receiverGrant]);
        }
    },
    DefaultDatabaseModelHandlerService: { inspectIndexes: async () => ({ versioned: false, indexes: [{ unique: true, key: { code: 1 } }] }) },
    DefaultDatabaseTransactionService: {
        capabilities: () => ({ multiRecordAtomic: true, contextPropagation: true }),
        resolve: () => ({ database }),
        execute: async (scope, work) => {
            assert.deepEqual(scope, { tenant, moduleName: 'loyaltyWallet' });
            const before = accountingStores.map(store => structuredClone(store.rows));
            try { return await work({}); }
            catch (error) {
                accountingStores.forEach((store, index) => store.rows.splice(0, store.rows.length, ...before[index]));
                throw error;
            }
        }
    },
    DefaultExactAmountService: require('../../../../../../baseCommerce/modules/pricing/src/service/defaultExactAmountService'),
    DefaultLoyaltyWalletRewardBalanceService: balanceStore,
    DefaultRewardLedgerEntryService: ledgerStore,
    DefaultRewardReservationService: reservationStore,
    DefaultRewardRedemptionService: redemptionStore,
    DefaultModuleService: {
        invokeModule: options => {
            assert.equal(options.requireInternalAuth, true);
            assert.equal(options.moduleName, 'loyaltyApi');
            assert.equal(options.request.authData.runtimeScope, undefined);
            // The receiver uses the exact runtime token supplied by internal transport.
            const authData = { tenant, principalType: 'service', tokenType: 'service', userGroups: [],
                entCode: receiverGrant.entCode, serviceId: receiverGrant.serviceId,
                runtimeScope: receiverGrant, runtimeInstanceId: receiverGrant.instanceCode, modules: ['loyaltyApi'],
                permissions: ['loyalty.rewards.reserve', 'loyalty.rewards.release', 'loyalty.wallet.read'] };
            return operationService[options.operationName]({ ...options.request, authData });
        }
    }
};

async function pay(request) {
    return paymentExecution.execute({ ...request, methodCode: 'LOYALTY_REWARD' }, provider, repository);
}

async function main() {
    const authData = { tenant, principalType: 'service', tokenType: 'service', userGroups: ['serviceAccountUserGroup'],
        entCode: receiverGrant.entCode, serviceId: receiverGrant.serviceId };
    const walletCode = 'acceptance-wallet-001';
    const base = { tenant, authData, walletCode, programCode: 'default', rewardTypeCode: 'points' };

    const earn = await operationService.earn(Object.assign({}, base, {
        amount: '100.00',
        sourceType: 'ORDER',
        sourceCode: 'earn-order-001',
        targetType: 'ORDER',
        targetCode: 'earn-order-001',
        idempotencyKey: 'acceptance-earn-001',
        correlationId: 'acceptance-corr-001'
    }));
    assert.equal(earn.balance.available, '100.00');

    const authorization = await pay(Object.assign({}, base, {
        operation: 'AUTHORIZE',
        amount: '25.00',
        currency: 'POINTS',
        orderCode: 'order-001',
        idempotencyKey: 'payment-authorize-001',
        correlationId: 'payment-corr-001'
    }));
    assert.equal(authorization.status, 'AUTHORIZED');
    assert.equal(authorization.providerCode, 'loyalty-reward-points');
    assert(authorization.providerReference);
    assert.equal(balanceStore.rows[0].available, '75.00');
    assert.equal(balanceStore.rows[0].reserved, '25.00');

    const duplicateAuthorization = await pay(Object.assign({}, base, {
        operation: 'AUTHORIZE',
        amount: '25.00',
        currency: 'POINTS',
        orderCode: 'order-001',
        idempotencyKey: 'payment-authorize-001',
        correlationId: 'payment-corr-001'
    }));
    assert.equal(duplicateAuthorization.providerReference, authorization.providerReference);
    assert.equal(ledgerStore.rows.filter(row => row.entryType === 'RESERVE').length, 1);

    const capture = await pay(Object.assign({}, base, {
        operation: 'CAPTURE',
        amount: '25.00',
        currency: 'POINTS',
        orderCode: 'order-001',
        providerReference: authorization.providerReference,
        idempotencyKey: 'payment-capture-001',
        correlationId: 'payment-corr-001'
    }));
    assert.equal(capture.status, 'CAPTURED');
    assert.equal(balanceStore.rows[0].available, '75.00');
    assert.equal(balanceStore.rows[0].reserved, '0.00');
    assert.equal(balanceStore.rows[0].spent, '25.00');

    const voidAuthorization = await pay(Object.assign({}, base, {
        operation: 'AUTHORIZE',
        amount: '10.00',
        currency: 'POINTS',
        orderCode: 'order-002',
        idempotencyKey: 'payment-authorize-002',
        correlationId: 'payment-corr-002'
    }));
    assert.equal(balanceStore.rows[0].available, '65.00');
    assert.equal(balanceStore.rows[0].reserved, '10.00');

    const voided = await pay(Object.assign({}, base, {
        operation: 'VOID',
        amount: '10.00',
        currency: 'POINTS',
        orderCode: 'order-002',
        providerReference: voidAuthorization.providerReference,
        idempotencyKey: 'payment-void-001',
        correlationId: 'payment-corr-002'
    }));
    assert.equal(voided.status, 'VOIDED');
    assert.equal(balanceStore.rows[0].available, '75.00');
    assert.equal(balanceStore.rows[0].reserved, '0.00');

    const refund = await pay(Object.assign({}, base, {
        operation: 'REFUND',
        amount: '25.00',
        currency: 'POINTS',
        orderCode: 'order-001',
        providerReference: capture.providerReference,
        idempotencyKey: 'payment-refund-001',
        correlationId: 'payment-corr-003'
    }));
    assert.equal(refund.status, 'REFUND_SUCCEEDED');
    assert.equal(balanceStore.rows[0].available, '100.00');
    assert.equal(balanceStore.rows[0].spent, '0.00');
    assert.equal(balanceStore.rows[0].reversed, '25.00');

    assert.equal(ledgerStore.rows.filter(row => row.entryType === 'EARN').length, 1);
    assert.equal(ledgerStore.rows.filter(row => row.entryType === 'RESERVE').length, 2);
    assert.equal(ledgerStore.rows.filter(row => row.entryType === 'CAPTURE').length, 1);
    assert.equal(ledgerStore.rows.filter(row => row.entryType === 'RELEASE').length, 1);
    assert.equal(ledgerStore.rows.filter(row => row.entryType === 'REVERSE').length, 1);
    assert.equal(repository.rows.length, 5);
    assert.equal(balanceStore.rows[0].tenant, undefined);
    assert.equal(balanceStore.rows[0].enterpriseCode, undefined);

    console.log('Loyalty reward payment acceptance contract validated');
}

main().finally(() => {
    delete global.CONFIG;
    delete global.SERVICE;
    delete global.NODICS;
    delete global.UTILS;
}).catch(error => {
    console.error(error);
    process.exitCode = 1;
});
