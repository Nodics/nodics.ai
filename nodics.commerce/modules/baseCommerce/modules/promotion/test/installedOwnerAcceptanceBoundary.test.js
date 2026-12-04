/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
'use strict';
/**
 * @module promotion/test/installedOwnerAcceptanceBoundary
 * @description Tests acceptance input fences only; no signed-owner qualification or provider double.
 * @layer test
 * @owner promotion
 * @override Extend the promotion test fixtures and expectations when this owner contract changes.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const entry = require('./helpers/runInstalledOwnerAcceptance');

test('native entrypoint refuses caller-selected unsupported actions before runtime access', async () => {
    await assert.rejects(entry.run({ action: 'setQualified', request: {} }), /explicit supported acceptance action required/);
});

test('native entrypoint refuses signed commands without an opted-in booted runtime', async () => {
    await assert.rejects(entry.run({ action: 'replayContribution', request: { tenant: 'default',
        authorization: 'Bearer invalid-test-only', authData: { principalType: 'human' } } }),
    /explicit opt-in required|booted owner runtime required/);
});

test('first-use review pins original bytes, campaigns, batches and 100-unit quantity', () => {
    const contribution = { releaseCode: 'original', checksum: 'a'.repeat(64) };
    const payload = { campaigns: [{ promotionCode: 'campaign' }], couponBatches: [{ batchCode: 'batch', quantity: 100 }] };
    const reviewed = { ...contribution, confirmed: true, campaignCodes: ['campaign'], batchCodes: ['batch'], quantityPerBatch: 100 };
    assert.doesNotThrow(() => entry.assertReviewedPayload(payload, reviewed, contribution));
    for (const changed of [{ ...reviewed, confirmed: false }, { ...reviewed, checksum: 'b'.repeat(64) },
        { ...reviewed, campaignCodes: ['foreign'] }, { ...reviewed, batchCodes: ['foreign'] },
        { ...reviewed, quantityPerBatch: 101 }])
        assert.throws(() => entry.assertReviewedPayload(payload, changed, contribution), /Native owner acceptance:/);
    assert.throws(() => entry.assertReviewedPayload({ ...payload, couponBatches: [{ batchCode: 'batch', quantity: 101 }] },
        reviewed, contribution), /original campaign\/batch\/quantity selection differs/);
});

test('standalone invocation does not start a runtime, acquire credentials or change selection', () => {
    const result = spawnSync(process.execPath, [require.resolve('./helpers/runInstalledOwnerAcceptance')], { encoding: 'utf8' });
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /standalone bootstrap is intentionally disabled/);
});

test('Native target guard checks the exact transport selected for a secure registry or static owner', async t => {
    const native = require('./helpers/installedOwnerAcceptance');
    const original = global.SERVICE;
    t.after(() => { global.SERVICE = original; });
    const holder = { endpoint: 'http://127.0.0.1:4001', httpsEndpoint: 'https://remote.invalid:4443' };
    const request = { moduleName: 'pricing', connectionName: 'pricing', targetAuthority: { publication: 'OPERATIONAL' } };
    const service = global.SERVICE = { DefaultModuleService: {
        resolveRuntimeOwner: async () => holder,
        requiresHttps: policy => policy.required === true && policy.allowInsecureLoopback !== true,
        buildRuntimeRegistryRequest: (options, owner) => ({ uri: options.secureTransport.required ? owner.httpsEndpoint : owner.endpoint }),
        buildRequest: (options, peer) => { assert.equal(options.nodeId, 'node2'); return { uri: peer.secure }; },
    }, DefaultDeploymentModuleOwnershipService: { staticModuleReceiver: () => ({
        node: 'node2', connectionName: 'exactPricing', secure: 'https://127.0.0.1:4443',
    }) } };
    await assert.rejects(native.assertLocalTarget(request), /native loopback owner target required/);
    holder.httpsEndpoint = 'https://127.0.0.1:4443';
    await native.assertLocalTarget(request);
    service.DefaultModuleService.resolveRuntimeOwner = async () => undefined;
    await native.assertLocalTarget(request);
});

test('signed Native admission uses the selected Profile connection and refuses a failed token-owner receipt', async t => {
    const guard = require('./helpers/installedOwnerAcceptance');
    const priorConfig = global.CONFIG, priorService = global.SERVICE;
    t.after(() => { global.CONFIG = priorConfig; global.SERVICE = priorService; });
    t.mock.method(guard, 'assertNativeLocal', async () => {});
    const targets = [];
    t.mock.method(guard, 'assertLocalTarget', async target => { targets.push(target); });
    const request = { tenant: 'fixtureTenant', authorization: 'Bearer offline-fixture' };
    const claims = { tenant: request.tenant, tokenType: 'access', principalType: 'human' };
    let failed = false;
    global.CONFIG = { get: (key, tenant) => {
        assert.equal(key, 'authSecurity'); assert.equal(tenant, request.tenant);
        return { sessionContextValidation: { qualified: true, remoteQualified: true,
            validatorService: 'DefaultModuleSessionContextValidationService' } };
    } };
    global.SERVICE = {
        DefaultModuleSessionContextValidationService: { policy: () => ({ moduleName: 'profile', connectionName: 'operatorProfile' }) },
        DefaultModuleService: { isLocalModuleActive: (name, connection) => {
            assert.equal(name, 'profile'); assert.equal(connection, 'operatorProfile'); return false;
        } },
        DefaultAuthorizationProviderService: { authorizeToken: async () => ({ code: 'SUC_SYS_00000', failed, result: claims }) },
    };
    assert.deepEqual((await entry.signedRequest(request)).authData, claims);
    const target = targets[0]; assert.equal(target.connectionName, 'operatorProfile');
    assert.equal(target.apiName, '/internal/session-context/validate'); assert.equal(target.tenant, request.tenant);
    assert.deepEqual(target.secureTransport, { required: true, allowInsecureLoopback: false });
    failed = true;
    await assert.rejects(entry.signedRequest(request), /native signed access identity required/);
});

test('replay evidence requires the original release, complete replay receipts and exact redacted coupon identities', () => {
    const { assertReplayReceipt, assertRedactedBatch } = require('./helpers/installedOwnerAcceptance');
    const contribution = { releaseCode: 'release', checksum: 'a'.repeat(64) };
    const intent = { batchCode: 'originalBatch', quantity: 1 };
    const batch = { ...intent, replayed: true };
    const receipt = { code: 'SUC_PROMOTION_SETUP_00001', data: { ...contribution, couponBatches: [batch] } };
    assertReplayReceipt(receipt, contribution, [intent]);
    for (const data of [{ ...receipt.data, couponBatches: [] }, { ...receipt.data, checksum: 'foreign' },
        { ...receipt.data, couponBatches: [{ ...batch, quantity: 2 }] }])
        assert.throws(() => assertReplayReceipt({ ...receipt, data }, contribution, [intent]), /replay unconfirmed/);
    const row = { code: 'coupon', batchCode: intent.batchCode, tenant: 'owner' };
    const generic = { code: 'SUC_FIND_00000', result: [row], count: 1 };
    assertRedactedBatch(generic, [row], row.tenant, intent);
    for (const changed of [{ ...generic, failed: true }, { ...generic, count: 2 },
        ...[{ code: 'other' }, { batchCode: 'other' }, { tenant: 'other' }, { protectedToken: 'test' }]
            .map(fields => ({ ...generic, result: [{ ...row, ...fields }] }))])
        assert.throws(() => assertRedactedBatch(changed, [row], row.tenant, intent), /redaction readback unconfirmed/);
});
