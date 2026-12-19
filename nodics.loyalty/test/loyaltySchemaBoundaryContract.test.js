/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.loyalty/test/loyaltySchemaBoundaryContract
 * @description Verifies wallet ownership and tenant-context schema boundaries.
 * @layer test
 * @owner nodics.loyalty
 * @override Extend the nodics.loyalty test fixtures and expectations when this owner contract changes.
 */
const assert = require('assert');
const path = require('path');

const moduleRoot = path.resolve(__dirname, '..');
const privateSchemas = new Set(['rewardTransferOperation', 'rewardTransferUsage', 'rewardTransferPolicy',
    'loyaltyPartnerRewardIntegration', 'loyaltyPartnerRewardAccount', 'loyaltyPartnerRewardConversionRecord', 'rewardTestCreditOperation',
    'rewardReservationDecision', 'loyaltySampleCreditApprovalRecord', 'loyaltyWalletRuntimeReceiverApproval',
    'loyaltyWalletOperationControl', 'loyaltyWalletDelegationControl']);
const schemaFiles = [
    'modules/loyaltyCore/src/schemas/schemas.js',
    'modules/loyaltyProgram/src/schemas/schemas.js',
    'modules/loyaltyRewardType/src/schemas/schemas.js',
    'modules/loyaltyWallet/src/schemas/schemas.js',
    'modules/loyaltyLedger/src/schemas/schemas.js',
    'modules/loyaltyReservation/src/schemas/schemas.js',
    'modules/loyaltyRedemption/src/schemas/schemas.js'
];

const schemaEntries = schemaFiles.flatMap(file => {
    const contributed = require(path.join(moduleRoot, file));
    return Object.keys(contributed).flatMap(moduleName => Object.keys(contributed[moduleName]).map(schemaName => ({
        moduleName, schemaName, schema: contributed[moduleName][schemaName], exposed: !privateSchemas.has(schemaName)
    })));
});
schemaEntries.forEach(({schemaName, schema, exposed}) => {
    const definition = schema.definition || {};
    assert.strictEqual(definition.tenant, undefined, 'Loyalty data schemas must derive tenant/schema from runtime context');
    if (schemaName === 'loyaltySampleCreditApprovalRecord') {
        assert.equal(definition.enterpriseCode.type, 'string');
        assert.equal(definition.enterpriseCode.required, true);
        assert.equal(definition.tenantCode.required, true);
        assert.equal(schema.backoffice.enabled, false);
    } else assert.strictEqual(definition.enterpriseCode, undefined, 'Loyalty business records use owner context');
    assert.strictEqual(schema.service.enabled, true, 'Loyalty schemas retain generated service capability');
    if (schemaName === 'loyaltyWalletRuntimeReceiverApproval') {
        assert.equal(schema.super, 'runtimeReceiverApprovalRecord');
        assert.equal(schema.router, undefined, 'private receiver approval inherits nAuth route denial');
        return;
    }
    assert.strictEqual(schema.router.enabled, exposed, 'Only explicitly public Loyalty schemas expose governed operations');
    assert.deepStrictEqual(schema.router.groups, exposed ? { schemaOperations: true } : undefined,
        'Private operational evidence and policies must not expose generic CRUD');
});
assert.deepStrictEqual(new Set(schemaEntries.filter(entry => !entry.exposed).map(entry => entry.schemaName)), privateSchemas);

const walletSchemas = require(path.join(moduleRoot, 'modules/loyaltyWallet/src/schemas/schemas.js')).loyaltyWallet;
const walletDefinition = walletSchemas.loyaltyWallet.definition;
assert.deepStrictEqual(walletDefinition.ownerType.enum, ['CUSTOMER', 'EMPLOYEE', 'ENTERPRISE', 'PARTNER', 'SYSTEM']);
assert.strictEqual(walletDefinition.ownerType.required, true);
assert.strictEqual(walletDefinition.ownerCode.required, true);

const balanceDefinition = walletSchemas.loyaltyWalletRewardBalance.definition;
['walletCode', 'programCode', 'rewardTypeCode', 'available', 'reserved'].forEach(field => {
    assert(balanceDefinition[field], 'wallet reward balance must expose ' + field);
});

require('../../nodics.foundation/modules/nRouter/test/helpers/schemaExposure.cjs')(schemaEntries);
console.log('Loyalty schema boundary and exposure contract validated');
