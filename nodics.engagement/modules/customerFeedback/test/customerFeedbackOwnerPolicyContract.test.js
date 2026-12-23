/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module customerFeedback/test/customerFeedbackOwnerPolicyContract.test
 * @description Verifies effective customerFeedback policy through the authorized item operations, including
 *   failures and concurrent state changes.
 * @layer test
 * @owner customerFeedback
 * @override Extend the customerFeedback test fixtures and expectations when this owner contract changes.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const conf = require('../config/properties').customerFeedback;
const governance = require('../src/service/defaultCustomerFeedbackGovernanceService');
const insight = require('../src/service/defaultCustomerFeedbackInsightService');
const life = require('../src/service/defaultCustomerFeedbackLifecycleService');
const repo = require('../src/service/defaultCustomerFeedbackRepositoryService');
const operation = require('../src/service/defaultCustomerFeedbackOperationService');
const privacy = require('../../engagementCore/src/service/defaultEngagementPrivacyService');
const auth = { tenant: 't', entCode: 'merchant', principalId: 'actor', tokenType: 'access', principalType: 'human' };

function matches(row, query) {
    return Object.entries(query).every(([key, expected]) => {
        if (key === '$or') return expected.some(alternative => matches(row, alternative));
        if (expected && typeof expected === 'object') {
            if (Object.hasOwn(expected, '$ne')) return row[key] !== expected.$ne;
            if (Object.hasOwn(expected, '$exists')) return Object.hasOwn(row, key) === expected.$exists;
        }
        return Array.isArray(row[key]) ? row[key].includes(expected) : row[key] === expected;
    });
}

function itemPort(rows, calls) {
    return {
        get: async request => {
            calls.push(request);
            return { result: rows.filter(row => matches(row, request.query)).map(row => structuredClone(row)) };
        },
        save: async request => {
            calls.push(request);
            rows.push(structuredClone(request.model));
            return { result: structuredClone(request.model) };
        },
        update: async request => {
            calls.push(request);
            assert.equal(request.options.upsert, false);
            const matched = rows.filter(row => matches(row, request.query));
            for (const row of matched) {
                Object.assign(row, request.model.$set);
                for (const key of Object.keys(request.model.$unset || {})) delete row[key];
            }
            return { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: matched.length, modifiedCount: matched.length, models: structuredClone(matched) } };
        },
    };
}

test('uses exact Feedback owner policy for new records, optimistic actions and source privacy', async t => {
    const records = [], derived = [], calls = [];
    const items = itemPort(records, calls), insights = itemPort(derived, calls);
    const configuration = structuredClone(conf);
    const original = { CONFIG: global.CONFIG, SERVICE: global.SERVICE };
    t.after(() => {
        for (const [name, value] of Object.entries(original))
            if (value === undefined) delete global[name]; else global[name] = value;
    });
    global.CONFIG = { get: (name, tenant) => { if (name === 'customerFeedback') { assert.equal(tenant, 't'); return configuration; } return { capabilities: { customerFeedback: true } }; } };
    global.SERVICE = {
        DefaultEngagementCapabilityActivationService: { enabled: async () => true },
        DefaultCustomerFeedbackOperationService: operation, DefaultCustomerFeedbackLifecycleService: life,
        DefaultCustomerFeedbackGovernanceService: governance, DefaultCustomerFeedbackInsightService: insight,
        DefaultCustomerFeedbackRepositoryService: repo, DefaultCustomerFeedbackService: items,
        DefaultEngagementPrivacyService: privacy,
    };
    // The loader composes the specialized insight behavior and generated CRUD onto the same registered service.
    Object.assign(global.SERVICE, { DefaultCustomerFeedbackInsightService: Object.assign({}, insight, insights) });
    configuration.retention.policyCode = 'short-term';
    configuration.intake.defaultPriority = 'LOW';
    const request = { tenant: 't', authData: auth, correlationId: 'c', payload: { type: 'COMPLAINT', message: 'Issue', retentionPolicyCode: 'spoofed', code: 'old', priority: 'HIGH', legalHold: true } };
    const accepted = await operation.submit(request);
    assert.equal(accepted.retentionPolicyCode, 'short-term'); assert.equal(accepted.priority, 'LOW');
    assert.notEqual(accepted.code, 'old'); assert.equal(accepted.legalHold, undefined);
    const anonymous = await operation.submit({ ...request, payload: { ...request.payload, anonymous: true } });
    assert.equal(anonymous.ownerId, undefined);
    assert.equal(anonymous.anonymous, true);
    assert.equal(anonymous.enterpriseCode, 'merchant');
    const routed = { tenant: 't', entCode: 'sibling', enterprise: { code: 'sibling', tenant: { code: 't' } },
        payload: { ...request.payload, enterpriseCode: 'merchant' }, correlationId: 'guest' };
    const guest = await operation.submit(routed);
    assert.equal(guest.enterpriseCode, 'sibling');
    assert.equal(guest.ownerId, undefined);
    assert.equal(await repo.get('customerFeedback', 't', guest.code, auth), undefined);
    await assert.rejects(operation.act({ ...request, feedbackCode: guest.code, actionCode: 'TRIAGE' }),
        { code: 'ERR_FEEDBACK_00001' });
    await assert.rejects(operation.listOwn({ tenant: 't', authData: {} }), { code: 'ERR_FEEDBACK_00007' });
    const classifications = [];
    global.SERVICE.DefaultCustomerFeedbackClassificationService = itemPort(classifications, calls);
    const classify = { tenant: 't', authData: auth, feedbackCode: accepted.code, payload: { confidence: 0 } };
    const classified = await operation.classify(classify);
    assert.equal(classified.confidence, 0);
    assert.equal(classified.enterpriseCode, auth.entCode);
    await assert.rejects(operation.classify({ ...classify, payload: { code: classified.code } }));
    await assert.rejects(operation.classify({ ...classify, payload: { correctedFromCode: { $ne: '' } } }));
    await assert.rejects(operation.classify({ ...classify, feedbackCode: anonymous.code,
        payload: { correctedFromCode: classified.code } }));
    const correction = await operation.classify({ ...classify, payload: { correctedFromCode: classified.code } });
    assert.equal(correction.correctedFromCode, classified.code);
    assert.equal((await operation.classify({ ...classify, payload: {} })).confidence, 1);
    await assert.rejects(operation.classify({ ...classify, payload: { confidence: 1.01 } }), RangeError);
    assert.equal(classifications.length, 3);
    const code = accepted.code;
    configuration.retention.policyCode = 'new';
    assert.equal((await repo.get('customerFeedback', 't', code, auth)).retentionPolicyCode, 'short-term');
    assert.equal((await operation.submit(request)).retentionPolicyCode, 'new');
    const act = { tenant: 't', authData: auth, feedbackCode: code, actionCode: 'TRIAGE', payload: { expectedRevision: 0 } };
    const raced = await Promise.allSettled([operation.act(act), operation.act(act)]);
    assert.equal(raced.filter(result => result.status === 'fulfilled').length, 1);
    assert.equal(raced.find(result => result.status === 'rejected').reason.code, 'ERR_FEEDBACK_00004');
    const claim = { ...act, actionCode: 'ASSIGN', payload: { expectedRevision: 1 } };
    await assert.rejects(operation.act({ ...claim, payload: { ...claim.payload, assigneeId: 'another' } }));
    await assert.rejects(operation.act({ ...claim, authData: { ...auth, principalType: 'customer' } }));
    await operation.act(claim);
    assert.equal((await repo.get('customerFeedback', 't', code, auth)).assigneeId, 'actor');
    await assert.rejects(operation.act({ ...claim, actionCode: 'START',
        authData: { ...auth, principalId: 'other' }, payload: { expectedRevision: 2 } }), {code: 'ERR_FEEDBACK_00002'});
    const derive = { tenant: 't', authData: auth, payload: { feedbackCodes: [code], confidence: 0, insightType: 'TOPIC', value: { topic: 'reference' } } };
    configuration.insight.enabled = false;
    const before = calls.length;
    await assert.rejects(operation.deriveInsight(derive), { code: 'ERR_FEEDBACK_00008' });
    assert.equal(calls.length, before); delete configuration.insight.enabled;
    await assert.rejects(operation.deriveInsight({ ...derive, payload: { ...derive.payload, feedbackCodes: [code, 'missing'] } }), { code: 'ERR_FEEDBACK_00001' });
    await assert.rejects(operation.deriveInsight({ ...derive, payload: { ...derive.payload, confidence: 1.1 } }), RangeError);
    const current = await operation.deriveInsight(derive);
    assert.equal(current.status, 'REJECTED'); assert.equal(current.confidence, 0); assert.deepEqual(current.sourceFeedbackCodes, [code]);
    const privacyRequest = { tenant: 't', authData: auth, domainCode: code, payload: { operation: 'ANONYMIZE', purpose: 'customer request' } };
    records[0].legalHold = true;
    assert.equal((await operation.privacy(privacyRequest)).result.status, 'DENIED_LEGAL_HOLD');
    assert.equal(derived[0].active, true); delete records[0].legalHold;
    await assert.rejects(operation.privacy({ ...privacyRequest, payload: { ...privacyRequest.payload, operation: 'unknown' } }), { code: 'ERR_FEEDBACK_00002' });
    records[0].scores = { nps: 10 }; records[0].structuredAnswers = { answer: 'one' };
    derived.push({ ...current, code: 'other-tenant', tenant: 'other' }, { ...current, code: 'unrelated', sourceFeedbackCodes: ['elsewhere'] });
    const originalUpdate = insights.update;
    let fail = true;
    insights.update = async input => { if (fail && input.query.sourceFeedbackCodes) { fail = false; throw new Error('storage unavailable'); } return originalUpdate(input); };
    global.SERVICE.DefaultCustomerFeedbackInsightService.update = input => insights.update(input);
    await assert.rejects(operation.privacy(privacyRequest), /storage unavailable/);
    assert.equal(records[0].ownerId, 'ANONYMIZED'); assert.equal(records[0].scores, undefined);
    const once = records[0].revision;
    const successful = { code: 'SUC_UPD_00000', result: { acknowledged: true, modifiedCount: 1, matchedCount: 1 } };
    for (const receipt of [undefined, {}, { ...successful, code: 'ERR_UPD_00000' },
        { ...successful, acknowledged: false }, { ...successful, errors: ['failed retirement'] },
        { ...successful, result: { acknowledged: false, matchedCount: 1, modifiedCount: 1 } },
        { ...successful, result: { acknowledged: true, matchedCount: 2, modifiedCount: 1 } },
        { ...successful, result: { acknowledged: true } }]) {
        insights.update = async () => receipt;
        await assert.rejects(operation.privacy(privacyRequest), /retirement was not confirmed/);
        assert.equal(records[0].revision, once);
        assert.equal(derived[0].active, true);
    }
    insights.update = originalUpdate;
    await operation.privacy(privacyRequest);
    assert.equal((await operation.privacy(privacyRequest)).result.status, 'COMPLETED');
    insights.update = async () => ({ code: 'SUC_UPD_00000', result: { ok: 1, n: 0, nModified: 0 } });
    assert.equal((await operation.privacy(privacyRequest)).result.status, 'COMPLETED');
    insights.update = originalUpdate;
    assert.equal(records[0].revision, once); assert.equal(derived[0].status, 'DELETED'); assert.equal(derived[1].status, 'REJECTED'); assert.equal(derived[2].status, 'REJECTED');
    await assert.rejects(operation.deriveInsight(derive), { code: 'ERR_FEEDBACK_00001' });
    await assert.rejects(repo.get('customerFeedback', 'other', code, auth), { code: 'ERR_FEEDBACK_00007' });
    const oldOwnerMarker = await operation.submit(request);
    const partial = records.find(row => row.code === oldOwnerMarker.code);
    Object.assign(partial, { ownerId: 'ANONYMIZED', scores: { nps: 7 }, structuredAnswers: { old: true } });
    const repaired = await operation.privacy({ ...privacyRequest, domainCode: partial.code });
    assert.equal(repaired.result.changed, true);
    assert.equal(partial.scores, undefined);
    assert.equal(partial.structuredAnswers, undefined);
    assert.ok(partial.anonymizedAt);
    const next = (await operation.submit(request)).code;
    const originalGet = items.get;
    let reads = 0;
    items.get = async input => {
        const snapshot = await originalGet(input);
        if (input.query.code === next && ++reads === 2)
            await operation.privacy({ ...privacyRequest, domainCode: next });
        return snapshot;
    };
    await assert.rejects(operation.deriveInsight({ ...derive, payload: { ...derive.payload, feedbackCodes: [next] } }), { code: 'ERR_FEEDBACK_00001' });
    assert.equal(derived.at(-1).status, 'DELETED'); assert.deepEqual(derived.at(-1).value, {});
});

test('Feedback rejects contradictory or foreign conditional update evidence', async t => {
    t.after(() => { if (original === undefined) delete global.SERVICE; else global.SERVICE = original; });
    const original = global.SERVICE;
    const record = { tenant: 't', enterpriseCode: 'merchant', code: 'feedback', status: 'TRIAGED', revision: 1 };
    const current = { ...record, status: 'NEW', revision: 0 };
    const command = { tenant: 't', authData: auth };
    const patch = { $set: { status: record.status, revision: record.revision } };
    const result = { acknowledged: true, matchedCount: 1, modifiedCount: 1, models: [record] };
    let reply = { code: 'SUC_UPD_00000', result };
    global.SERVICE = { DefaultCustomerFeedbackService: { update: async () => reply },
        DefaultCustomerFeedbackInsightService: { update: async () => reply } };
    assert.deepEqual(await repo.updateFeedback(command, current, patch), record);
    for (const rejected of [{ ...reply, error: true }, { ...reply, code: 'ERR_UPD_00000' },
        { result: { ...result, errors: ['unconfirmed'] } }, { result: { ...result, matchedCount: 2 } },
        ...[{ tenant: 'other' }, { code: 'adjacent' }, { revision: 0 }].map(change => ({
            result: { ...result, models: [{ ...record, ...change }] },
        }))]) {
        reply = rejected;
        await assert.rejects(repo.updateFeedback(command, current, patch), { code: 'ERR_FEEDBACK_00004' });
    }
    const projected = { ...record, status: 'PROPOSED', active: true, policyVersion: '1' };
    const insight = { ...projected, value: { topic: 'test' } };
    reply = { result: { ...result, models: [projected] } };
    assert.deepEqual(await repo.completeInsight(command, record, insight), projected);
    reply.result.models = [{ ...projected, code: 'another' }];
    await assert.rejects(repo.completeInsight(command, record, insight), { code: 'ERR_FEEDBACK_00001' });
});
