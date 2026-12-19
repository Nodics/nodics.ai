/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module nPublish/test/PublicationOperationsService
 * @description Checks publication diagnostics, stuck operations, readiness and authorized recovery information.
 * @layer test
 * @owner publish
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('assert');
const service = require('../src/service/defaultPublicationOperationsService');
const lifecycle = require('../src/service/defaultPublicationLifecycleService');
class NodicsError extends Error { constructor(code, message) { super(message || code); this.code = code; } }
const now = Date.now();
const rows = [
    { code: 'online', state: 'ONLINE', revision: 4, correlationId: 'corr-a', targetVersion: 'm4', updatedAt: new Date(now).toISOString(), secret: 'hidden' },
    { code: 'stuck', state: 'ACTIVATING', revision: 3, correlationId: 'corr-a', updatedAt: new Date(now - 10000).toISOString() },
    { code: 'failed', state: 'FAILED', revision: 2, correlationId: 'corr-b', failureCode: 'SAFE_FAILURE', updatedAt: new Date(now).toISOString() }
];
let retried;
let reconciledScopes = [];
global.CLASSES = { NodicsError };
global.CONFIG = { get: key => key === 'publish' ? { reconciliation: {
    correlationSearchLimit: 10, stuckAfterMs: 1000, alertFailureCount: 1
} } : undefined };
global.SERVICE = {
    DefaultPublicationAuditReconciliationService: {
        getRepository: () => ({ list: async request => request.publicationCode
            ? rows.filter(item => item.code === request.publicationCode) : rows }),
        reconcile: async request => { reconciledScopes.push(['audit', request.publicationCode]); return { scanned: 3, restored: 1 }; }
    },
    DefaultCmsPublicationOutboxService: { reconcile: async request => {
        reconciledScopes.push(['outbox', request.publicationCode]); return { delivered: 1 };
    } },
    DefaultPublicationLifecycleService: {
        requireExpectedRevision: lifecycle.requireExpectedRevision, copyRequest: lifecycle.copyRequest,
        getVersionProvider: () => ({ reconcile: async publication => ({ status: 'CONSISTENT', manifestCode: publication.targetVersion }) }),
        get: async request => rows.find(item => item.code === request.publicationCode),
        retry: async request => { retried = request; return { state: 'VALIDATING' }; },
        resubmit: async request => ({ resubmitted: request.publicationCode })
    }
};

(async function () {
    let diagnostics = await service.diagnostics({ tenant: 'tenant-a' });
    assert.strictEqual(diagnostics.readiness, 'DEGRADED');
    assert.deepStrictEqual(diagnostics.metrics, { publicationTotal: 3, failedTotal: 1, stuckTotal: 1 });
    assert.strictEqual(diagnostics.stuck[0].code, 'stuck');
    assert.strictEqual(Object.prototype.hasOwnProperty.call(diagnostics.stuck[0], 'secret'), false);
    assert.deepStrictEqual(diagnostics.pending.map(item => item.code), ['stuck']);
    rows.push({ code: 'awaiting-review', state: 'PENDING_APPROVAL', secret: 'private', updatedAt: new Date().toISOString() });
    const pending = await service.diagnostics({ tenant: 'tenant-a' });
    assert.deepStrictEqual(pending.pending.map(item => item.code), ['stuck', 'awaiting-review']);
    assert.strictEqual(Object.prototype.hasOwnProperty.call(pending.pending[1], 'secret'), false);
    assert.strictEqual(pending.stuck.length, 1, 'fresh pending work is not automatically stuck');
    rows.pop();
    assert.deepStrictEqual(diagnostics.alerts, [{ code: 'PUBLICATION_FAILURES_PRESENT', severity: 'WARNING', count: 1 }]);
    let correlation = await service.correlation({ params: { correlationId: 'corr-a' } });
    assert.deepStrictEqual(correlation.publications.map(item => item.code), ['online', 'stuck']);
    await assert.rejects(service.correlation({ params: { correlationId: '../unsafe' } }), error => error.code === 'ERR_PUB_00001');
    let reconciliation = await service.reconcile({ tenant: 'tenant-a' });
    assert.deepStrictEqual(reconciliation.projection, { scanned: 3, restored: 1 });
    assert.deepStrictEqual(reconciliation.outbox, { delivered: 1 });
    assert.deepStrictEqual(reconciliation.target, [{ publicationCode: 'online',
        result: { status: 'CONSISTENT', manifestCode: 'm4' } },
        { publicationCode: 'stuck', result: { status: 'CONSISTENT', manifestCode: undefined } }]);
    rows[2].activationOperation = { key: 'failed:activate:1' };
    assert.strictEqual((await service.reconcile({ tenant: 'tenant-a' })).target.length, 3);
    reconciledScopes = [];
    const scoped = await service.reconcile({ tenant: 'tenant-a', publicationCode: 'failed' });
    assert.deepStrictEqual(scoped.target.map(item => item.publicationCode), ['failed']);
    assert.deepStrictEqual(reconciledScopes, [['audit', 'failed'], ['outbox', 'failed']]);
    const controller = require('../src/controller/defaultPublicationLifecycleController');
    for (const publicationCode of ['', ' ', null, { $ne: '' }]) {
        const request = controller.prepare({ httpRequest: { body: { publicationCode } } });
        await assert.rejects(service.reconcile(request), error => error.code === 'ERR_PUB_00001');
    }
    assert.deepStrictEqual(reconciledScopes, [['audit', 'failed'], ['outbox', 'failed']],
        'invalid HTTP scope must not become a broad reconciliation');
    for (const state of ['REJECTED', 'WITHDRAWN', 'ROLLED_BACK']) {
        rows.push({ code: state, state, revision: 9 });
        assert.deepStrictEqual(await service.recover({ publicationCode: state, expectedRevision: 9 }), { resubmitted: state });
    }
    for (const expectedRevision of [undefined, 1]) await assert.rejects(service.recover({ publicationCode: 'failed', expectedRevision }), error => error.code === 'ERR_PUB_00004');
    let recovered = await service.recover({ publicationCode: 'failed', expectedRevision: 2, reason: 'operator repair' });
    assert.strictEqual(recovered.state, 'VALIDATING');
    assert.strictEqual(retried.expectedRevision, 2);
    await assert.rejects(service.recover({ publicationCode: 'online' }), error => error.code === 'ERR_PUB_00003');
    const controlled = Object.create(service);
    const scope = { tenant: 'tenant-a', publicationCode: 'online' };
    for (const selection of [[rows[0], rows[0]], [rows[1]], [{ ...rows[0], tenantCode: 'other' }]]) {
        controlled.select = async () => selection;
        await assert.rejects(controlled.reconcile(scope), error => error.code === 'ERR_PUB_00001');
    }
    await assert.rejects(service.reconcile({ ...scope, authData: { tenant: 'other' } }), error => error.code === 'ERR_PUB_00001');
    const audit = SERVICE.DefaultPublicationAuditReconciliationService;
    const original = audit.reconcile;
    const before = reconciledScopes.length;
    try {
        audit.reconcile = async request => { delete request.publicationCode; };
        await assert.rejects(service.reconcile({ ...scope }), error => error.code === 'ERR_PUB_00001');
        assert.strictEqual(reconciledScopes.length, before, 'losing the item must not run a batch outbox repair');
    } finally { audit.reconcile = original; }
    const Config = require('../../nConfig/bin/config');
    const registry = new Config();
    registry.setProperties({ publish: { reconciliation: { correlationSearchLimit: 6, stuckAfterMs: 1000, alertFailureCount: 1 } } });
    registry.setProperties({ publish: { reconciliation: { correlationSearchLimit: 2, stuckAfterMs: 60000, alertFailureCount: 9 } } }, 'dedicated');
    global.CONFIG = registry;
    const projected = Object.create(service);
    let observedLimit;
    projected.repository = () => ({ list: async (request, limit) => { observedLimit = limit; return rows.slice(1, 3); } });
    const narrowed = await projected.diagnostics({ tenant: 'dedicated' });
    assert.strictEqual(observedLimit, 2);
    assert.deepStrictEqual(narrowed.alerts, []);
    assert.deepStrictEqual(narrowed.stuck, []);
    console.log('publication operations service validated');
})().catch(error => { console.error(error); process.exit(1); });
