/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module media/test/mediaOperationalFailureEvidence.test
 * @description Checks bounded failure reporting and recovery evidence when a Media placement save fails.
 * @layer test
 * @owner media
 * @override Extend the media test fixtures and expectations when this owner contract changes.
 */

const assert = require('node:assert/strict');
const { test } = require('node:test');
const transfer = require('../src/service/publication/defaultMediaPublicationTransferService');
const cleanup = require('../src/service/storage/defaultMediaCleanupLifecycleService');
const defaults = require('../config/properties').media;
const statuses = require('../src/utils/statusDefinitions');
const asset = { code: 'hero', checksum: 'a'.repeat(64) };
const request = { tenant: 'example', manifestCode: 'batch', retryCount: 1 };
const privateText = 'diagnostic-marker://storage/private-object?signature=private-signature';

function fixture(t) {
    const config = { ...defaults, publication: { ...defaults.publication } };
    for (const key of ['SERVICE', 'CONFIG', 'CLASSES']) {
        const previous = Object.getOwnPropertyDescriptor(global, key);
        t.after(() => { if (previous) Object.defineProperty(global, key, previous); else delete global[key]; });
    }
    global.CONFIG = { get: key => key === 'media' ? config : undefined };
    global.SERVICE = {};
    global.CLASSES = { NodicsError: class extends Error {
        constructor(code, message) { super(message); this.code = code; }
    } };
    return config;
}

test('failed placement saves log only the stable placement identity and recognized status', async t => {
    fixture(t);
    const warnings = [];
    const owner = { ...transfer, LOG: { warn: (...args) => warnings.push(args) } };
    const port = global.SERVICE.DefaultMediaPlacementService = {};
    const expected = owner.recordCode([asset.code, asset.checksum, 'DR', request.manifestCode]);
    for (const failure of [
        async () => { throw Object.assign(new Error(privateText), { code: 'EACCES' }); },
        async () => ({ success: false, message: privateText, code: 'PRIVATE_UNREGISTERED_MARKER' }),
        async () => ({ acknowledged: false, error: privateText })
    ]) {
        port.save = failure;
        assert.equal(await owner.savePlacement({ fullPath: privateText }, asset, 'DR', request), undefined);
    }
    assert.deepEqual(warnings.map(row => row[1]), [
        { placementCode: expected, failureCode: 'EACCES' },
        { placementCode: expected, failureCode: 'MEDIA_REPLICATION_FAILED' },
        { placementCode: expected, failureCode: 'MEDIA_REPLICATION_FAILED' }
    ]);
    assert.ok(!JSON.stringify(warnings).includes(privateText));
});

test('strict replication keeps retry identity, bounded failure code and operator-safe diagnostics', async t => {
    const config = fixture(t);
    config.publication.topology = { policy: 'STRICT_PROD_WITH_DR', replicationProviderCode: 'dr-fixture', maxRetryAttempts: 2 };
    const models = [];
    global.SERVICE.DefaultMediaReplicationQueueService = { save: async ({ model }) => {
        models.push(model);
        return { result: [{ ...model, failureCode: model.failureCode || 'DR_DOWN', failureMessage: privateText }] };
    } };
    const owner = { ...transfer, storePlacementCopy: async () => {
        throw Object.assign(new Error(privateText), { code: 'DR_DOWN' });
    } };
    await assert.rejects(owner.replicateAsset(asset, Buffer.from('x'), {}, request), error =>
        error.code === 'DR_DOWN' && !error.message.includes(privateText));
    assert.equal(models.length, 1);
    assert.equal(models[0].failureCode, 'DR_DOWN');
    assert.equal(models[0].retryCount, request.retryCount);
    assert.ok(models[0].nextRetryAt);
    assert.ok(!JSON.stringify(models).includes(privateText));
    const synchronized = await owner.markReplicationSynchronized(asset, { providerCode: 'dr-fixture' }, request);
    assert.equal(synchronized.code, models[0].code);
    assert.equal(synchronized.status, 'REPLICATION_SYNCHRONIZED');
    assert.ok(!JSON.stringify(synchronized).includes(privateText));
    assert.equal(owner.errorMessage({ code: 'ERR_MED_00021', message: privateText }), statuses.ERR_MED_00021.message);
    assert.equal(owner.errorCode({ name: 'PRIVATE_UNREGISTERED_MARKER' }), 'MEDIA_REPLICATION_FAILED');
});

test('cleanup preserves approval and previous recovery fields while dropping raw provider diagnostics', async t => {
    fixture(t);
    const stored = [];
    global.SERVICE.DefaultMediaLifecycleCoordinationService = require('../src/service/storage/defaultMediaLifecycleCoordinationService');
    const configReader = global.CONFIG.get;
    global.CONFIG.get = key => key === 'authSecurity' ? {internalToken:{routePermission:'internal.run'}} : configReader(key);
    global.SERVICE.DefaultMediaLibraryService = {permitted:(_,p)=>p==='internal.run'};
    const cleanupRequest = { ...request, authData:{tenant:request.tenant,tokenType:'service'}, now: '2026-01-03T00:00:00Z' };
    const candidate = { code: 'candidate', mediaCode: asset.code, mediaChecksum: asset.checksum, status: 'PASSIVE', active: true,
        purgeEligibleAt: '2026-01-01T00:00:00Z',
        evidence: { failureCode: 'EACCES', failureMessage: privateText, review: 'previous-review' } };
    global.SERVICE.DefaultMediaCleanupCandidateService = {
        get: async ({ tenant, query }) => {
            assert.equal(tenant, cleanupRequest.tenant);
            assert.equal(query.active, true);
            assert.deepEqual(query.purgeEligibleAt, { $lte: new Date(cleanupRequest.now) });
            return { count: 1, result: [candidate] };
        },
        update: async ({ query, model }) => {
            assert.equal(query.mediaChecksum, asset.checksum);
            stored.push(model);
            return { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } };
        }
    };
    global.SERVICE.DefaultMediaService = { update: async () => assert.fail('A failed provider cannot mark the asset deleted') };
    SERVICE.DefaultMediaLifecycleCoordinationService = { ...SERVICE.DefaultMediaLifecycleCoordinationService, load:async()=>asset };
    const owner = { ...cleanup, hasActiveReferences:async()=>false, assertExclusiveLocation:async()=>{},
        cleanupLocations: async () => ({media:asset, locations:[{ providerCode: 'local', storageKey: 'private-object' }]}) };
    let attempts = 0;
    global.SERVICE.DefaultMediaStorageProviderRegistryService = { remove: async () => {
        attempts++;
        throw Object.assign(new Error(privateText), { code: 'EACCES' });
    } };
    assert.equal((await owner.runRetentionCleanup(cleanupRequest)).skippedApproval, 1);
    assert.equal(attempts, 0);
    candidate.approvedAt = '2026-01-02T00:00:00Z';
    assert.equal((await owner.runRetentionCleanup(cleanupRequest)).failed, 1);
    assert.equal(attempts, 1);
    assert.deepEqual(stored.map(row => row.status), ['CLEANUP_IN_PROGRESS', 'CLEANUP_FAILED']);
    assert.equal(stored[1].evidence.removalPhase, 'STORAGE_UNCONFIRMED');
    Object.assign(candidate, stored[1]);
    const held = await owner.runRetentionCleanup({...cleanupRequest, statuses: ['CLEANUP_FAILED']});
    assert.equal(held.records[0].status, 'OWNER_RECONCILIATION_REQUIRED');
    assert.equal(attempts, 1);
    assert.equal(stored[1].evidence.failureCode, 'EACCES');
    assert.equal(stored[1].evidence.review, 'previous-review');
    assert.ok(!JSON.stringify(stored).includes(privateText));
    assert.equal(owner.errorCode({ code: privateText }), 'MEDIA_CLEANUP_FAILED');
});

test('missing or invalid owner transfer bounds stop all reads and incoming writes', async t => {
    const config = fixture(t);
    global.SERVICE.DefaultMediaRetainedPublicationService = {
        isEnabled: async () => false, assertScope: async () => {}, assertVersionedSource: () => {}
    };
    for (const key of ['maximumAssets', 'maximumAssetBytes', 'maximumTotalBytes']) {
        for (const value of [undefined, 0, -1, 0.1, '100', Infinity, Number.MAX_SAFE_INTEGER + 1]) {
            config.publication = { ...defaults.publication, [key]: value };
            for (const method of ['exportReferenced', 'exportCurrentReferenced', 'importReferenced']) {
                await assert.rejects(transfer[method]([asset.code], request),
                    error => error.code === 'ERR_MED_00012' && error.message.includes(key));
            }
        }
    }
});

test('provider cannot exceed remaining bytes and oversized input is rejected before provider access', async t => {
    const config = fixture(t);
    const buffer = Buffer.from('abc');
    config.publication = { maximumAssets: 2, maximumAssetBytes: 4, maximumTotalBytes: 5 };
    const checksum = transfer.checksum(buffer);
    const limits = [];
    global.SERVICE.DefaultMediaService = { get: async ({ query }) => ({ code: 'SUC_FIND_00000', result: [{ code: query.code, active: true, status: 'READY', checksum }] }) };
    global.SERVICE.DefaultMediaStorageProviderRegistryService = { read: async ({ maximumBytes }) => {
        limits.push(maximumBytes); return buffer;
    } };
    await assert.rejects(transfer.exportReferenced(['a', 'b'], request), { code: 'ERR_MED_00012' });
    assert.deepEqual(limits, [4, 2]);
    const encoded = { ...asset, sizeBytes: 1, contentBase64: Buffer.alloc(24).toString('base64') };
    global.SERVICE.DefaultMediaService.get = () => assert.fail('Oversized import attempted to read Media');
    await assert.rejects(transfer.importReferenced([encoded], request), { code: 'ERR_MED_00014' });
});

test('CMS replication retry and binary delivery responses and logs retain only safe Media status evidence', async t => {
    fixture(t);
    const raw = Object.assign(new Error(privateText), { code: 'DR_DOWN', metadata: { provider: privateText } });
    const target = { ...require('../../cms/src/service/publication/defaultCmsPublicationTargetService'),
        assertOnlineRuntime() {}, reconcileMediaReplication: async () => { throw raw; } };
    global.SERVICE.DefaultMediaReplicationQueueService = { get: async () => ({ code: 'SUC_FIND_00000', result: [{ manifestCode: 'manifest', status: 'REPLICATION_PENDING' }] }) };
    global.SERVICE.DefaultMediaPublicationTransferService = transfer;
    const retry = await target.retryPendingMediaReplication(request);
    assert.equal(retry.status, 'RETRY_PARTIAL_FAILURE');
    assert.equal(retry.failures[0].failureCode, 'DR_DOWN');
    assert.ok(!JSON.stringify(retry).includes(privateText));

    const log = [];
    const handler = { ...require('../src/service/storage/defaultMediaContentResponseHandlerService'),
        LOG: { error: value => log.push(value) }, normalizeError: error => error };
    for (const composer of [undefined, { publicError: safe => ({ ...safe }) }]) {
        global.SERVICE.DefaultJsonResponseHandlerService = composer;
        const replies = [];
        handler.handleError({}, { status: value => assert.equal(value, 403), json: value => replies.push(value) },
            { code: 'ERR_MED_00012', responseCode: 403, message: privateText, name: privateText, errors: [raw] });
        assert.equal(replies[0].code, 'ERR_MED_00012');
        assert.equal(replies[0].message, statuses.ERR_MED_00012.message);
        assert.ok(!JSON.stringify([log, replies]).includes(privateText));
    }
});

test('actual generated read and export projections withhold historical provider text without rewriting the stored row', async t => {
    fixture(t);
    const guard = require('../../../../nodics.foundation/modules/nDatabase/database/src/service/schema/defaultSchemaReadAccessPolicyService');
    const schemas = require('../src/schemas/schemas').media;
    global.SERVICE = { DefaultMediaPublicationTransferService: transfer, DefaultMediaCleanupLifecycleService: cleanup,
        DefaultSchemaReadAccessPolicyService: guard };
    for (const [schemaName, row] of [
        ['mediaReplicationQueue', { code: 'retry', failureCode: 'DR_DOWN', failureMessage: privateText }],
        ['mediaCleanupCandidate', { code: 'purge', evidence: { failureCode: 'EACCES', failureMessage: privateText, review: 'retained' } }]
    ]) {
        const model = { schemaName, moduleName: 'media', rawSchema: schemas[schemaName] };
        const stored = { toObject: () => row };
        assert.equal(await guard.providerRead(request, model), true);
        for (const method of ['applyReadPolicies', 'applyExportPolicies']) {
            const response = { success: { result: [stored], count: 1 } };
            const projected = await guard[method]({ ...request, schemaModel: model }, response);
            assert.equal(projected.success.result[0].code, row.code);
            assert.equal(projected.success.count, 1);
            assert.ok(!JSON.stringify(projected).includes(privateText));
            assert.ok(JSON.stringify(row).includes(privateText));
        }
        await assert.rejects(guard.providerRead(request, { ...model, moduleName: 'other' }));
    }
});
