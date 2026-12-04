/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module loyaltyLedger/test/loyaltyLedgerContract
 * @description Verifies reward ledger movement types and append-only operation guard.
 * @layer test
 * @owner loyaltyLedger
 * @override Extend the loyaltyLedger test fixtures and expectations when this owner contract changes.
 */
const assert = require('assert');
const enums = require('../../loyaltyCore/src/utils/enums');
const postingService = require('../src/service/defaultLoyaltyLedgerPostingService');
const defaults = require('../../loyaltyCore/config/properties');
global.CONFIG = { get: key => defaults[key] };

assert.deepStrictEqual(enums.LoyaltyLedgerEntryType.definition, ['EARN', 'RESERVE', 'CAPTURE', 'RELEASE', 'EXPIRE', 'ADJUST', 'REVERSE']);
assert.throws(() => postingService.assertAppendOnlyMutation({ operation: 'update' }), /append-only/);

const entry = postingService.buildEntry({
    walletCode: 'wallet-001',
    programCode: 'default',
    rewardTypeCode: 'points',
    entryType: 'earn',
    amount: '12.5',
    sourceType: 'ORDER',
    sourceCode: 'order-001',
    idempotencyKey: 'idem-001',
    correlationId: 'corr-001'
});
assert.strictEqual(entry.entryType, 'EARN');
assert.strictEqual(entry.amount, '12.50');
assert(entry.postedAt instanceof Date);

const guards = require('../src/interceptors/interceptors');
const pending = { model: { code: 'movement-one' }, options: { insertOnly: false, recursive: false } };
const initialOptions = pending.options;
for (const trigger of ['preSave', 'preUpdate', 'preRemove']) {
    const gate = guards['rewardLedgerEntry_' + trigger];
    assert.strictEqual(gate.item, 'rewardLedgerEntry');
    assert.strictEqual(gate.trigger, trigger);
    assert.strictEqual(gate.active, true);
    const method = gate.handler.split('.')[1];
    if (trigger === 'preSave') {
        postingService[method](pending);
        assert.deepStrictEqual(pending.options, { insertOnly: true, recursive: false });
        assert.strictEqual(initialOptions.insertOnly, false);
        assert.throws(() => postingService[method]({ model: {} }), /code is required/);
    } else {
        const authority = Object.freeze({});
        global.SERVICE = { DefaultLocalResetProviderService: { authorizes: r => r.localResetAuthority === authority } };
        assert.throws(() => postingService[method]({ localResetAuthority: {} }), /append-only/);
        if (trigger === 'preRemove') postingService[method]({ localResetAuthority: authority });
        else assert.throws(() => postingService[method]({ localResetAuthority: authority }), /append-only/);
    }
}

console.log('Loyalty ledger contract validated');
