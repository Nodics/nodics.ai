/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module commsCore/test/communicationCoreContract.test
 * @description Exercises template rendering, intent persistence, retries and delivery events through the
 *   Communication owners.
 * @layer test
 * @owner commsCore
 * @override Extend the commsCore test fixtures and expectations when this owner contract changes.
 */
'use strict';
const assert = require('assert'); const service = require('../src/service/defaultCommunicationCoreService');
const policy = { allowedChannels: ['EMAIL', 'IN_APP'], maximumAttempts: 3, baseRetryMilliseconds: 1000, maximumRetryMilliseconds: 5000, rendering: { maximumVariables: 5, maximumRenderedBytes: 1000 } };
let template = { code: 'CONTACT_ACK', templateCode: 'CONTACT_ACK', version: 1, declaredVariables: ['reference'], subjectTemplate: 'Received {{reference}}', bodyTemplate: 'We received {{reference}}.' };
assert.strictEqual(service.render(template, { reference: 'C1' }, policy).body, 'We received C1.'); assert.throws(() => service.render(template, { secret: 'x' }, policy), /not declared/);
let command = { tenant: 't1', sourceModule: 'contactSubmission', sourceType: 'CONTACT', sourceCode: 'C1', recipientId: 'u1', recipientAddressReference: 'profile:u1:email', purpose: 'TRANSACTIONAL', channel: 'EMAIL', locale: 'en', variables: { reference: 'C1' }, idempotencyKey: 'i1', correlationId: 'c1' };
let created = service.intent(command, template, [], null, policy); assert.strictEqual(created.intent.status, 'ACCEPTED'); assert.strictEqual(service.intent(command, template, [], created.intent, policy).duplicate, true);
let suppressed = service.intent(command, template, [{ recipientId: 'u1', purpose: 'TRANSACTIONAL', channel: 'EMAIL' }], null, policy); assert.strictEqual(suppressed.intent.status, 'SUPPRESSED');
assert.strictEqual(service.retry(2, 0, policy).status, 'DEAD_LETTER'); let event = service.event(Object.assign({ code: 'I1' }, created.intent), { status: 'DELIVERED', attempt: 1 }); assert(!Object.prototype.hasOwnProperty.call(event, 'body'));
console.log('Communication core Phase 1C contract validated');

require('node:test')('port requests validate deliverable content before persisting an intent and preserve suppression and replay', async t => {
    const request = require('../src/service/defaultCommunicationRequestService');
    const intents = new Map(), outcomes = [], deliveries = [];
    let suppressions = [];
    const ports = {
        providerCode: 'test', getTemplate: async () => template,
        findIntent: async (tenant, key) => intents.get(tenant + '/' + key),
        listSuppressions: async () => suppressions,
        saveIntent: async intent => {
            const row = { ...intent, code: 'I' + (intents.size + 1) };
            intents.set(intent.tenant + '/' + intent.idempotencyKey, row);
            return row;
        },
        deliver: async message => { deliveries.push(message); return { status: 'DELIVERED' }; },
        saveOutcome: async outcome => { outcomes.push(outcome); }
    };
    const previous = global.SERVICE;
    t.after(() => { if (previous === undefined) delete global.SERVICE; else global.SERVICE = previous; });
    global.SERVICE = { DefaultCommunicationCoreService: service };
    const malformed = { ...command, variables: { undeclared: true } };
    await assert.rejects(request.request(malformed, ports, policy), /not declared/);
    assert.deepStrictEqual([intents.size, deliveries.length, outcomes.length], [0, 0, 0]);
    const first = await request.request(command, ports, policy);
    assert.strictEqual(first.status, 'DELIVERED');
    assert.strictEqual((await request.request(command, ports, policy)).duplicate, true);
    assert.deepStrictEqual([intents.size, deliveries.length, outcomes.length], [1, 1, 1]);
    suppressions = [{ recipientId: command.recipientId, purpose: command.purpose, channel: command.channel }];
    const suppressed = await request.request({ ...malformed, idempotencyKey: 'suppressed' }, ports, policy);
    assert.strictEqual(suppressed.status, 'SUPPRESSED');
    assert.deepStrictEqual([intents.size, deliveries.length, outcomes.length], [2, 1, 1]);
});
