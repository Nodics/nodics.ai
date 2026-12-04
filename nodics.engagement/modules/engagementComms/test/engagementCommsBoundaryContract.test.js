/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
/**
 * @module engagementComms/test/engagementCommsBoundaryContract
 * @description Proves the active bridge is one-way, bounded, idempotent, content-free, and
 *   failure-isolating.
 * @layer test
 * @owner engagementComms
 * @override Extend the engagementComms test fixtures and expectations when this owner contract changes.
 */
const assert = require('assert'); const service = require('../src/service/defaultEngagementCommunicationService');
(async () => { let captured; let policy = require('../config/properties').engagementComms; let context = { tenant: 't1', domainType: 'CONTACT', domainCode: 'C1', recipientId: 'u1', recipientAddressReference: 'profile:u1:email', channel: 'EMAIL', locale: 'en', variables: { reference: 'C1' }, correlationId: 'corr1' }; let result = await service.request(context, { request: async command => { captured = command; return { intentCode: 'I1', status: 'DELIVERED', providerReference: 'local-1', correlationId: command.correlationId }; } }, policy); assert.strictEqual(captured.sourceModule, 'contactSubmission'); assert.strictEqual(captured.idempotencyKey, 'engagement:CONTACT:C1:CONTACT_ACKNOWLEDGEMENT'); assert.deepStrictEqual(Object.keys(result).sort(), ['correlationId', 'intentCode', 'providerReference', 'status']); let failed = await service.request(Object.assign({}, context, { domainCode: 'C2' }), { request: async () => { throw new Error('provider offline'); } }, policy); assert.strictEqual(failed.status, 'DEFERRED'); assert.strictEqual(failed.domainStateChanged, false); console.log('Engagement communication bridge contract validated'); })().catch(error => { console.error(error); process.exitCode = 1; });


require('node:test')('unselected or disabled bridge policy defers before dispatch', async () => {
    const port = { request: () => assert.fail('unselected bridge reached its provider') };
    const context = { tenant: 'merchant', correlationId: 'review-1' };
    for (const policy of [undefined, { enabled: false }, { enabled: 1 }, { enabled: "false" }]) {
        const result = await service.request(context, port, policy);
        assert.deepStrictEqual(result, {
            status: 'DEFERRED', reason: 'BRIDGE_DISABLED', domainStateChanged: false, correlationId: 'review-1',
        });
    }
});

require('node:test')('each explicit tenant policy resolves its own template, purpose and channel before reaching the port', async () => {
    const defaults = require('../config/properties').engagementComms;
    let calls = 0;
    const context = { tenant: 'merchant', domainType: 'CONTACT', domainCode: 'contact', correlationId: 'review-1' };
    const port = { request: async cmd => { calls++; return { intentCode: cmd.templateCode, status: cmd.channel, correlationId: cmd.tenant }; } };
    for (const [domainType, template] of Object.entries(defaults.acknowledgementTemplates))
        for (const purpose of defaults.allowedPurposes) {
            const actual = await service.request({ ...context, domainType, purpose }, port, defaults);
            assert.equal(actual.intentCode, template); assert.equal(actual.status, defaults.defaultChannel); assert.equal(actual.correlationId, 'merchant');
        }
    const selected = { ...defaults, acknowledgementTemplates: { NEW: 'NEW_TEMPLATE' }, defaultChannel: 'SMS', allowedPurposes: ['SERVICE'] };
    const picked = await service.request({ ...context, domainType: 'NEW', purpose: 'SERVICE' }, port, selected);
    assert.equal(picked.intentCode, 'NEW_TEMPLATE'); assert.equal(picked.status, 'SMS'); assert.equal(service.sourceModule('NEW'), 'engagementCore');
    const before = calls;
    await assert.rejects(service.request({ ...context, purpose: 'SERVICE' }, port, { ...defaults, allowedPurposes: 'TRANSACTIONAL,SERVICE' }));
    await assert.rejects(service.request({ ...context, domainType: 'toString' }, port, defaults));
    await assert.rejects(service.request({ ...context, tenant: '' }, port, defaults));
    await assert.rejects(service.request(context, port, selected));
    assert.equal(calls, before);
});
