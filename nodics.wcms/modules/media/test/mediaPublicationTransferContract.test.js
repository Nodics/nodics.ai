/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module media/test/MediaPublicationTransferContract
 * @description Exercises transfer of media publication evidence and its original asset digest through the
 *   storage owner.
 * @layer test
 * @owner media
 * @override Extend the media test fixtures and expectations when this owner contract changes.
 */
const assert = require('assert');
const crypto = require('crypto');
const service = require('../src/service/publication/defaultMediaPublicationTransferService');

class NodicsError extends Error { constructor(code, message) { super(message || code); this.code = code; } }

(async function () {
    let saved;
    let buffer = Buffer.from('referenced-media');
    let checksum = crypto.createHash('sha256').update(buffer).digest('hex');
    global.CLASSES = { NodicsError };
    let mediaConfig = { publication: { maximumAssets: 2, maximumAssetBytes: 100,
        maximumTotalBytes: 100, retentionDays: 7, garbageCollectionBatchSize: 10 } };
    global.CONFIG = { get: key => key === 'media' ? mediaConfig : undefined };
    const uploaded = request => ({ code: request.mediaCode, checksum, tenant: request.tenant,
        enterpriseCode: request.enterpriseCode, ownerType: request.ownerType, ownerReference: request.ownerReference,
        businessPurpose: request.businessPurpose, reusable: request.reusable });
    global.SERVICE = {
        DefaultMediaService: {
            get: async request => request.query.code === 'hero' ? { code: 'SUC_FIND_00000', result: [{ code: 'hero', active: true, status: 'READY',
                name: 'Hero', folderCode: 'cmsAssets', formatCode: 'original', providerCode: 'staged-local',
                storageKey: 'private/staged/path.png', originalFileName: 'hero.png', mimeType: 'image/png',
                sizeBytes: buffer.length, checksum: checksum, checksumAlgorithm: 'sha256', access: 'PUBLIC' }] } : { result: [] }
        },
        DefaultMediaStorageProviderRegistryService: { read: async request => {
            assert.strictEqual(request.storageKey, 'private/staged/path.png'); return buffer;
        } },
        DefaultMediaUploadService: { upload: async request => { saved = request; return uploaded(request); } }
    };

    let assets = await service.exportReferenced(['hero', 'hero'], { tenant: 'default', authData: {} });
    assert.strictEqual(assets.length, 1);
    assert.strictEqual(assets[0].contentBase64, buffer.toString('base64'));
    assert.strictEqual(Object.prototype.hasOwnProperty.call(assets[0], 'storageKey'), false);
    assert.strictEqual(assets[0].reusable, false);
    global.SERVICE.DefaultMediaService.get = async () => ({ code: 'SUC_FIND_00000', result: [] });
    let imported = await service.importReferenced(assets, { tenant: 'default', authData: {}, transactionContext: { id: 'tx' } });
    assert.strictEqual(imported[0].code, 'hero');
    assert.strictEqual(saved.transactionContext, undefined);
    assert.strictEqual(saved.files[0].buffer.equals(buffer), true);
    assert.strictEqual(saved.businessPurpose, 'CMS_PUBLICATION');
    assert.strictEqual(saved.ownerType, 'CMS_PUBLICATION_ASSET');
    assert.strictEqual(saved.ownerReference, checksum);
    assert.strictEqual(saved.reusable, false);
    assert(saved.retentionUntil instanceof Date);
    let productAsset = Object.assign({}, assets[0], {
        code: 'productHero',
        businessPurpose: 'AGORA_PRODUCT_PRIMARY_IMAGE',
        ownerType: 'PRODUCT',
        ownerReference: 'linenWrapDress',
        reusable: false
    });
    await service.importReferenced([productAsset], { tenant: 'default', authData: {}, transactionContext: { id: 'tx' } });
    assert.strictEqual(saved.mediaCode, 'productHero');
    assert.strictEqual(saved.businessPurpose, 'AGORA_PRODUCT_PRIMARY_IMAGE');
    assert.strictEqual(saved.ownerType, 'PRODUCT');
    assert.strictEqual(saved.ownerReference, 'linenWrapDress');
    assert.strictEqual(saved.reusable, false);
    await service.importReferenced([{ ...productAsset, reusable: true }], { tenant: 'default' });
    assert.strictEqual(saved.reusable, true);
    const prior = { code: 'hero', active: true, status: 'READY', businessPurpose: 'CMS_PUBLICATION',
        ownerType: 'CMS_PUBLICATION_ASSET', ownerReference: checksum, checksum, reusable: false };
    const existing = patch => async () => ({ code: 'SUC_FIND_00000', result: [{ ...prior, ...patch }] });
    global.SERVICE.DefaultMediaService.get = existing({});
    const repeated = await service.importReferenced(assets, { tenant: 'default' });
    assert.deepStrictEqual(repeated, [prior]);
    for (const patch of [{ enterpriseCode: 'other' }, { ownerReference: 'other' }, { reusable: true },
        { tenant: 'other' }, { active: false }, { ownerType: 'PRODUCT' }, { businessPurpose: 'other' }]) {
        global.SERVICE.DefaultMediaService.get = existing(patch);
        await assert.rejects(service.importReferenced(assets, { tenant: 'default' }), { code: 'ERR_MED_00015' });
    }
    const old = { checksum: 'stale-online-checksum', ownerReference: 'stale-online-checksum' };
    global.SERVICE.DefaultMediaService.get = existing({ ...old, legalHold: true });
    await assert.rejects(service.importReferenced(assets, { tenant: 'default' }), { code: 'ERR_MED_00019' });
    global.SERVICE.DefaultMediaService.get = async () => ({ code: 'SUC_FIND_00000', result: [] });
    global.SERVICE.DefaultMediaUploadService.upload = async request => ({ ...uploaded(request), reusable: true });
    await assert.rejects(service.importReferenced(assets, { tenant: 'default' }), { code: 'ERR_MED_00015' });
    let refreshed = false;
    global.SERVICE.DefaultMediaService.get = existing(old);
    global.SERVICE.DefaultMediaUploadService.upload = async request => {
        refreshed = true;
        saved = request;
        return uploaded(request);
    };
    imported = await service.importReferenced(assets, { tenant: 'default', authData: {} });
    assert.strictEqual(imported[0].code, 'hero');
    assert.strictEqual(refreshed, true);
    assert.strictEqual(saved.mediaCode, 'hero');
    assert.strictEqual(saved.files[0].buffer.equals(buffer), true);
    global.SERVICE.DefaultMediaService.get = async () => ({ code: 'SUC_FIND_00000', result: [
        { code: 'hero', checksum: 'first' },
        { code: 'hero', checksum: 'second' }
    ] });
    await assert.rejects(service.importReferenced(assets, { tenant: 'default' }), error => error.code === 'ERR_MED_00015');
    let corrupt = Object.assign({}, assets[0], { contentBase64: Buffer.from('wrong').toString('base64'), sizeBytes: 5 });
    await assert.rejects(service.importReferenced([corrupt], { tenant: 'default' }), error => error.code === 'ERR_MED_00014');

    let placements = [];
    let replicationRecords = [];
    mediaConfig.publication.topology = { policy: 'PRIMARY_FIRST_WITH_DR_RECONCILIATION', replicationEnabled: true,
        activeLocationRole: 'ACTIVE_PROD_MEDIA_LOCATION', replicationLocationRole: 'REPLICATION_PROD_MEDIA_LOCATION',
        activeProviderCode: 'online-local', replicationProviderCode: 'dr-local', retryDelaySeconds: 1, maxRetryAttempts: 2 };
    global.SERVICE.DefaultMediaService.get = async request => request.query.code === 'hero' && request.query.checksum === checksum
        ? { result: [{ code: 'hero', checksum: checksum, providerCode: 'online-local', storageKey: 'active/hero.png' }] }
        : { result: [] };
    global.SERVICE.DefaultMediaStorageProviderRegistryService.transfer = async request => {
        if (request.targetProviderCode === 'dr-down') throw new NodicsError('DR_DOWN', 'Replication location is unavailable');
        assert.strictEqual(request.sourceProviderCode, 'online-local');
        assert.strictEqual(request.sourceStorageKey, 'active/hero.png');
        return { providerCode: request.targetProviderCode, storageKey: request.targetProviderCode + '/hero.png',
            folderCode: request.folderCode, relativePath: request.providerCode + '/hero.png', access: 'PUBLIC',
            originalFileName: request.originalFileName, fileName: 'hero.png', mimeType: request.mimeType,
            sizeBytes: request.sizeBytes };
    };
    global.SERVICE.DefaultMediaPlacementService = { save: async request => {
        assert.strictEqual(request.transactionContext, undefined);
        assert.strictEqual(request.moduleName, undefined);
        assert.strictEqual(request.schemaModel, undefined);
        placements.push(request.model); return { result: [request.model] };
    } };
    global.SERVICE.DefaultMediaReplicationQueueService = { save: async request => {
        assert.strictEqual(request.transactionContext, undefined);
        assert.strictEqual(request.moduleName, undefined);
        assert.strictEqual(request.schemaModel, undefined);
        replicationRecords.push(request.model); return { result: [request.model] };
    } };
    await service.reconcileReplication(assets, { tenant: 'default', authData: {}, moduleName: 'cms',
        schemaModel: { rawSchema: {} }, transactionContext: { id: 'tx' }, manifestCode: 'manifest-1' });
    assert.strictEqual(placements[0].targetRole, 'REPLICATION_PROD_MEDIA_LOCATION');
    assert.strictEqual(replicationRecords[0].status, 'REPLICATION_SYNCHRONIZED');
    global.SERVICE.DefaultMediaStorageProviderRegistryService.read = async request => {
        assert.strictEqual(request.providerCode, 'online-local');
        assert.strictEqual(request.storageKey, 'active/hero.png');
        return buffer;
    };
    let redactedAssets = assets.map(asset => {
        let clone = Object.assign({}, asset);
        delete clone.contentBase64;
        return clone;
    });
    await service.reconcileReplication(redactedAssets, { tenant: 'default', authData: {}, manifestCode: 'manifest-1' });
    assert.strictEqual(placements[1].targetRole, 'REPLICATION_PROD_MEDIA_LOCATION');
    assert.strictEqual(replicationRecords[1].status, 'REPLICATION_SYNCHRONIZED');
    mediaConfig.publication.topology.replicationProviderCode = 'dr-down';
    await service.reconcileReplication(assets, { tenant: 'default', authData: {}, manifestCode: 'manifest-1' });
    assert.strictEqual(replicationRecords[2].status, 'REPLICATION_RETRY_SCHEDULED');
    assert.strictEqual(replicationRecords[2].failureCode, 'DR_DOWN');
    mediaConfig.publication.topology.replicationEnabled = false;

    let genericTransfers = [];
    let genericQueueRecords = [{
        code: 'queue-product-hero', active: true, mediaCode: 'productHero', mediaChecksum: checksum,
        checksumAlgorithm: 'sha256', ownerModule: 'product', ownerType: 'PRODUCT', ownerReference: 'linenWrapDress',
        publicationType: 'PRODUCT', publicationCode: 'productPublication-1', manifestCode: 'productManifest-1',
        activeLocationRole: 'ACTIVE_PROD_MEDIA_LOCATION', replicationLocationRole: 'REPLICATION_PROD_MEDIA_LOCATION',
        activeProviderCode: 'online-local', replicationProviderCode: 'dr-local', sourceStorageKey: 'active/productHero.png',
        retryCount: 0, status: 'REPLICATION_RETRY_SCHEDULED'
    }];
    global.SERVICE.DefaultMediaReplicationQueueService.get = async () => ({ result: genericQueueRecords });
    global.SERVICE.DefaultMediaService.get = async request => request.query.code === 'productHero'
        ? { result: [{ code: 'productHero', name: 'Product Hero', checksum: checksum, providerCode: 'online-local',
            storageKey: 'active/productHero.png', folderCode: 'productAssets', formatCode: 'original',
            originalFileName: 'productHero.png', mimeType: 'image/png', sizeBytes: buffer.length,
            ownerType: 'PRODUCT', ownerReference: 'linenWrapDress', businessPurpose: 'AGORA_PRODUCT_PUBLICATION' }] }
        : { result: [] };
    global.SERVICE.DefaultMediaStorageProviderRegistryService.transfer = async request => {
        genericTransfers.push(request);
        return { providerCode: request.targetProviderCode, storageKey: 'dr/productHero.png', relativePath: 'dr/productHero.png', sizeBytes: request.sizeBytes };
    };
    replicationRecords = [];
    placements = [];
    const originalLookup = global.SERVICE.DefaultMediaService.get;
    const active = (await originalLookup({ query: { code: 'productHero' } })).result[0];
    for (const reply of [{ failed: true, result: [] }, { result: [active, active] }, { result: [{ ...active, tenant: 'foreign' }] },
        { result: [{ ...active, ownerReference: 'other' }] }, { result: [{ ...active, checksum: 'b'.repeat(64) }] }]) {
        global.SERVICE.DefaultMediaService.get = async () => reply;
        await assert.rejects(service.retryPendingReplication({ tenant: 'default' }), { code: 'ERR_MED_00024' });
        assert.strictEqual(genericTransfers.length, 0);
        assert.strictEqual(replicationRecords.length, 0);
    }
    global.SERVICE.DefaultMediaService.get = originalLookup;
    let genericRetry = await service.retryPendingReplication({ tenant: 'default', authData: {}, now: '2026-08-23T00:00:00.000Z' });
    assert.strictEqual(genericRetry.status, 'MEDIA_REPLICATION_RETRY_COMPLETE');
    assert.strictEqual(genericRetry.synchronized, 1);
    assert.strictEqual(genericTransfers[0].sourceProviderCode, 'online-local');
    assert.strictEqual(genericTransfers[0].sourceStorageKey, 'active/productHero.png');
    assert.strictEqual(genericTransfers[0].targetProviderCode, 'dr-local');
    assert.strictEqual(genericTransfers[0].buffer, undefined);
    assert.strictEqual(genericTransfers[0].maximumBytes, buffer.length);
    assert.strictEqual(replicationRecords[0].ownerModule, 'product');
    assert.strictEqual(replicationRecords[0].publicationType, 'PRODUCT');
    assert.strictEqual(replicationRecords[0].ownerReference, 'linenWrapDress');

    const retainedManifest = 'a'.repeat(64);
    const retainedAsset = { ...assets[0], manifestCode: retainedManifest };
    mediaConfig.publication.runtimeRole = 'ONLINE';
    mediaConfig.publication.versionProviderEnabled = true;
    mediaConfig.publication.topology.replicationEnabled = true;
    mediaConfig.publication.topology.replicationProviderCode = 'dr-local';
    mediaConfig.publication.topology.maxRetryAttempts = 5;
    global.SERVICE.DefaultMediaRetainedPublicationService = {
        one: async (owner, query) => query.code === retainedManifest ? { artifacts: { asset: retainedAsset } } : undefined
    };
    global.SERVICE.DefaultMediaPublicationTargetService = {
        resolveDelivery: async () => ({ manifestCode: retainedManifest, media: retainedAsset, buffer })
    };
    global.SERVICE.DefaultMediaService.get = async () => assert.fail('Retained replication must use the active manifest');
    const retainedReceipts = [];
    global.SERVICE.DefaultMediaPublicationReceiptService = {};
    global.SERVICE.DefaultMediaArtifactPublicationService = {
        recordReceipt: async request => retainedReceipts.push(request)
    };
    let replicaAvailable = false;
    const retainedKeys = [];
    global.SERVICE.DefaultMediaStorageProviderRegistryService.transfer = async request => {
        assert.strictEqual(request.sourceStorageKey, undefined);
        assert.strictEqual(request.buffer, buffer);
        if (!replicaAvailable) throw new NodicsError('DR_DOWN', 'Unavailable replica');
        retainedKeys.push(request.mediaCode);
        return { providerCode: 'dr-local', storageKey: 'replica/hero' };
    };
    global.SERVICE.DefaultMediaStorageProviderRegistryService.read = async () => buffer;
    const failedRetained = await service.reconcileReplication([retainedAsset], { tenant: 'default' });
    assert.strictEqual(failedRetained.queued, 1);
    const retainedQueue = replicationRecords.at(-1);
    assert.strictEqual(retainedQueue.failureCode, 'DR_DOWN');
    genericQueueRecords = [retainedQueue];
    replicaAvailable = true;
    const recoveredRetained = await service.retryPendingReplication({ tenant: 'default' });
    assert.strictEqual(recoveredRetained.synchronized, 1);
    assert.strictEqual(replicationRecords.at(-1).code, retainedQueue.code);
    assert.strictEqual(placements.at(-1).manifestCode, retainedManifest);
    assert.strictEqual(retainedReceipts.at(-1).evidence.placementCode, placements.at(-1).code);
    assert.strictEqual(retainedReceipts.at(-1).checksum, checksum);
    await service.reconcileReplication([retainedAsset], { tenant: 'default' });
    assert.deepStrictEqual(retainedKeys, Array(2).fill(service.recordCode(['hero', retainedManifest])));
    mediaConfig.publication.versionProviderEnabled = false;

    let deleted = [];
    global.SERVICE.DefaultMediaService.get = async () => ({ result: [
        { code: 'active', businessPurpose: 'CMS_PUBLICATION', status: 'READY', retentionUntil: '2026-01-01T00:00:00.000Z' },
        { code: 'rollback', businessPurpose: 'CMS_PUBLICATION', status: 'READY', retentionUntil: '2026-01-01T00:00:00.000Z' },
        { code: 'orphan', businessPurpose: 'CMS_PUBLICATION', status: 'READY', retentionUntil: '2026-01-01T00:00:00.000Z' },
        { code: 'unknown-retention', businessPurpose: 'CMS_PUBLICATION', status: 'READY', retentionUntil: 'invalid' },
        { code: 'young', businessPurpose: 'CMS_PUBLICATION', status: 'READY', retentionUntil: '2027-01-01T00:00:00.000Z' },
        { code: 'held', businessPurpose: 'CMS_PUBLICATION', status: 'READY', retentionUntil: '2026-01-01T00:00:00.000Z', legalHold: true }
    ] });
    global.SERVICE.DefaultMediaLifecycleCoordinationService = { ...require('../src/service/storage/defaultMediaLifecycleCoordinationService'),
        deleteExpired: async request => {
            deleted.push(request.mediaCode);
            return { mediaCode: request.mediaCode, deleted: true };
        } };
    let collected = await service.collectGarbage({ tenant: 'default', authData: {},
        protectedMediaCodes: ['active', 'rollback'], now: '2026-06-01T00:00:00.000Z', dryRun: false });
    assert.deepStrictEqual(deleted, ['orphan']);
    assert.deepStrictEqual(collected, { scanned: 6, protected: 2, retained: 3, deleted: 1, deletedMediaCodes: ['orphan'] });
    const unverifiedClock = await service.collectGarbage({ tenant: 'default', authData: {},
        protectedMediaCodes: ['active', 'rollback'], now: 'invalid' });
    assert.strictEqual(unverifiedClock.retained, 4);
    assert.strictEqual(unverifiedClock.deleted, 0);
    const originalDelete = SERVICE.DefaultMediaLifecycleCoordinationService.deleteExpired;
    for (const receipt of [undefined, { deleted: true, mediaCode: 'other' }, { deleted: false, mediaCode: 'orphan' }]) {
        SERVICE.DefaultMediaLifecycleCoordinationService.deleteExpired = async () => receipt;
        await assert.rejects(service.collectGarbage({ tenant: 'default', protectedMediaCodes: ['active', 'rollback'],
            now: '2026-06-01T00:00:00.000Z', dryRun: false }), { code: 'ERR_MED_00019' });
    }
    SERVICE.DefaultMediaLifecycleCoordinationService.deleteExpired = originalDelete;
    assert.deepStrictEqual(deleted, ['orphan']);
    console.log('media publication transfer contract validated');
})().catch(error => { console.error(error); process.exit(1); });
