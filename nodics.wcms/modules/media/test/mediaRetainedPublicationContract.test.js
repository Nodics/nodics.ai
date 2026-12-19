/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module media/test/MediaRetainedPublicationContract
 * @description Tests exact metadata/bytes, invisible preparation, transactional receipts, retained rollback
 *   and provider gates.
 * @layer test
 * @owner media
 * @override Extend the media test fixtures and expectations when this owner contract changes.
 */
const assert = require('node:assert/strict');
const test = require('node:test');
const crypto = require('node:crypto');
const manifests = require('../src/service/publication/defaultMediaRetainedPublicationService');
const target = require('../src/service/publication/defaultMediaPublicationTargetService');
const provider = require('../src/service/publication/defaultMediaPublicationVersionProviderService');
const delivery = require('../src/service/storage/defaultMediaDeliveryService');
const handler = require('../src/service/storage/defaultMediaContentResponseHandlerService');

/** Installs generated-service and transaction test doubles; no application runtime or database is accessed. */
function fixture() {
    const policy = { versionProviderEnabled: true, runtimeRole: 'STAGED', maximumAssetBytes: 100,
        targetTransportProvider: 'TargetTransport', transactionModuleName: 'media' };
    let tables = {};
    let retained = new Map();
    let failReceipt = false;
    let reads = [];
    const context = { tenant: 'one', authData: { code: 'reviewer' } };
    const service = name => ({
        get: async request => {
            reads.push({ name, request });
            let rows = Object.values(tables[request.tenant + name] || {});
            return { code: 'SUC_FIND_00000', result: structuredClone(rows.filter(row => Object.entries(request.query).every(([key, value]) => row[key] === value))) };
        },
        save: async request => {
            assert(request.transactionContext);
            if (name === 'receipt' && failReceipt) throw new Error('receipt unavailable');
            let table = tables[request.tenant + name] ||= {};
            if (table[request.model.code]) throw new Error('duplicate');
            table[request.model.code] = structuredClone(request.model);
            return { code: 'SUC_SAVE_00000', result: structuredClone(request.model) };
        },
        update: async request => {
            assert(request.transactionContext);
            let table = tables[request.tenant + name] || {};
            let current = table[request.query.code];
            if (!current || !Object.entries(request.query).every(([key, value]) => current[key] === value)) return { result: { modifiedCount: 0 } };
            table[current.code] = structuredClone(request.model);
            return { result: { modifiedCount: 1 } };
        }
    });
    const bytes = Buffer.from('version-one');
    const record = { code: 'hero', versionId: 0, active: true, status: 'READY', name: 'First name',
        folderCode: 'cmsAssets', formatCode: 'original', originalFileName: 'hero.png', mimeType: 'image/png',
        access: 'PUBLIC', sizeBytes: bytes.length, checksumAlgorithm: 'sha256',
        checksum: crypto.createHash('sha256').update(bytes).digest('hex'), providerCode: 'local', storageKey: 'mutable' };
    tables.onemedia = { hero: structuredClone(record) };
    retained.set('mutable', bytes);
    global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message); this.code = code; } } };
    global.CONFIG = { get: key => key === 'media' ? { publication: policy, delivery: { publicAccessEnabled: true } } : undefined };
    global.UTILS = { createModelName: name => name + 'Model' };
    global.NODICS = { getModels: (moduleName, tenant) => {
        assert.equal(moduleName, 'media'); assert.equal(tenant, 'one');
        return { mediaModel: { versioned: true, rawSchema: { versionedReadMode: 'CURRENT' } } };
    } };
    global.SERVICE = {
        DefaultMediaRetainedPublicationService: manifests, DefaultMediaPublicationTargetService: target,
        DefaultMediaService: service('media'), DefaultMediaTransferManifestService: service('manifest'),
        DefaultMediaPlacementService: service('pointer'), DefaultMediaPublicationReceiptService: service('receipt'),
        DefaultMediaStorageProviderRegistryService: {
            read: async request => { assert.equal(request.tenant, context.tenant); assert.equal(request.authData, context.authData); const bytes = retained.get(request.storageKey); if (!bytes) throw new Error('missing bytes'); return Buffer.from(bytes); },
            storeRetained: async request => { const key = 'retained-' + retained.size; retained.set(key, Buffer.from(request.buffer));
                return { providerCode: 'local', storageKey: key }; }
        },
        DefaultDatabaseTransactionService: {
            capabilities: () => ({ multiRecordAtomic: true, contextPropagation: true }),
            execute: async (scope, work) => { assert.equal(scope.moduleName, 'media'); const before = structuredClone(tables);
                try { return await work({ transaction: true }); } catch (error) { tables = before; throw error; } }
        }
    };
    return { policy, context, reads, retained, record, bytes, tables: () => tables,
        failReceipt: value => { failReceipt = value; }, online: () => { policy.runtimeRole = 'ONLINE'; } };
}

test('first adoption accepts only the single retained selection on a participating receiver', () => {
    const { policy } = fixture();
    const roleMetadata = { publication: policy.runtimeRole };
    global.CONFIG = { get: key => ({ media: { publication: policy }, runtimeRole: roleMetadata })[key] };
    const schema = require('../src/schemas/schemas').media.mediaRuntimeReceiverApproval;
    assert.deepEqual(schema.runtimeReceiverApprovalValidators, {
        retainedPublication: 'DefaultMediaRetainedPublicationService.validateRetainedPublicationSelection',
    });
    for (const role of ['STAGED', 'ONLINE', 'OPERATIONAL']) {
        policy.runtimeRole = role;
        roleMetadata.publication = role;
        assert.equal(manifests.validateRetainedPublicationSelection({ entries: ['RETAINED'] }), role !== 'OPERATIONAL');
        for (const entries of [[], 'RETAINED', ['IMMUTABLE'], ['retained'], ['RETAINED', 'RETAINED'], [{ mode: 'RETAINED' }]]) {
            assert.equal(manifests.validateRetainedPublicationSelection({ entries }), false);
        }
    }
    policy.runtimeRole = 'ONLINE';
    roleMetadata.publication = 'STAGED';
    assert.equal(manifests.validateRetainedPublicationSelection({ entries: ['RETAINED'] }), false);
});

test('exact version capture pins bytes and metadata; latest source mutation is irrelevant', async () => {
    const f = fixture();
    const manifest = await manifests.capture({ code: 'hero', versionId: 0 }, f.context);
    assert.deepEqual(f.reads[0].request.query, { code: 'hero', versionId: 0, active: true, status: 'READY' });
    f.retained.set('mutable', Buffer.from('changed'));
    f.tables().onemedia.hero.name = 'Changed';
    const exported = await manifests.exportPackage(manifest, f.context);
    assert.equal(exported.asset.name, 'First name');
    assert.equal(exported.contentBase64, f.bytes.toString('base64'));
    assert.equal(exported.asset.storageKey, undefined);
    await assert.rejects(manifests.capture({ code: 'hero', versionId: '0' }, f.context));
    await assert.rejects(manifests.capture({ code: 'hero', versionId: 1 }, f.context));
    await assert.rejects(manifests.load(manifest.code, 'hero', { tenant: 'other' }));
    const damaged = structuredClone(manifest); damaged.artifacts.asset.name = 'Changed';
    await assert.rejects(manifests.readBytes(damaged, f.context));
    f.retained.set(manifest.evidence.retained.storageKey, Buffer.from('damaged'));
    await assert.rejects(manifests.exportPackage(manifest, f.context));
});

test('metadata versioning follows explicit publication context and capture verifies the installed model before any version lookup', async () => {
    const f = fixture();
    const schemas = require('../src/schemas/schemas').media;
    const bindings = require('../../../../nodics.foundation/modules/nConfig/src/service/defaultConfigurationBindingService');
    const rawProperties = require('../config/properties');
    const properties = bindings.resolve(rawProperties, {}, { readRuntimeProperty: () => 'OPERATIONAL' });
    const schemaHandler = require('../../../../nodics.foundation/modules/nDatabase/database/src/service/schema/defaultDatabaseSchemaHandlerService');
    const originalGet = CONFIG.get;
    const policies = bindings.resolve(properties.schemaPolicies, {}, {
        serverCode: 'mediaOperational', readRuntimeProperty: () => 'OPERATIONAL',
    });
    CONFIG.get = key => key === 'schemaPolicies' ? policies : originalGet(key);
    assert.deepEqual(schemas.media.schemaPolicies, ['publicationVersioned']);
    for (const [name, schema] of Object.entries(schemas)) {
        if (name !== 'media') assert(![].concat(schema.schemaPolicies || []).includes('publicationVersioned'));
    }
    assert.equal(schemaHandler.applyNamedSchemaPolicies('media', structuredClone(schemas)).media.isVersionedEnabled, false);
    // Staged selects CURRENT source metadata; installed storage and provider qualification remain independent gates.
    const stagedProperties = bindings.resolve(rawProperties, {}, { readRuntimeProperty: () => 'STAGED' });
    policies.media.publicationVersioned = structuredClone(stagedProperties.schemaPolicies.media.publicationVersioned);
    const effective = schemaHandler.applyNamedSchemaPolicies('media', structuredClone(schemas));
    assert.equal(effective.media.isVersionedEnabled, true); assert.equal(effective.media.versionedReadMode, 'CURRENT');
    for (const name of ['mediaTransferManifest', 'mediaPlacement', 'mediaPublicationReceipt']) assert.equal(effective[name].isVersionedEnabled, false);
    const installed = NODICS.getModels;
    for (const model of [undefined, { versioned: false, rawSchema: { versionedReadMode: 'CURRENT' } },
        { versioned: true, rawSchema: {} }, { versioned: true, rawSchema: { versionedReadMode: 'HISTORY' } }]) {
        NODICS.getModels = () => ({ mediaModel: model });
        await assert.rejects(manifests.capture({ code: 'hero', versionId: 0, versioned: true }, { ...f.context, qualified: true }), /CURRENT versioned/);
        assert.equal(f.reads.length, 0); assert.equal(f.retained.size, 1);
    }
    NODICS.getModels = installed;
    assert.equal((await manifests.capture({ code: 'hero', versionId: 0 }, f.context)).artifacts.asset.versionId, 0);
    assert.equal(properties.media.publication.versionProviderEnabled, null);
});

test('Media writers use final owner schema and tenant model, including narrowed schema overrides', () => {
    fixture();
    const lifecycle = require('../src/service/storage/defaultMediaLifecycleCoordinationService');
    const request = { tenant: 'writerTenant' };
    const registry = { rawSchema: { media: { isVersionedEnabled: true, versionedReadMode: 'CURRENT' } } };
    let installed = { versioned: false, rawSchema: {} };
    NODICS.getModule = name => { assert.equal(name, 'media'); return registry; };
    NODICS.getModels = (name, tenant) => {
        assert.equal(name, 'media'); assert.equal(tenant, request.tenant);
        return installed && { mediaModel: installed };
    };
    CONFIG.get = name => { assert.notEqual(name, 'schemaPolicies'); };
    assert.throws(() => lifecycle.isVersioned(request), { code: 'ERR_MED_00014' });
    registry.rawSchema.media.isVersionedEnabled = false;
    assert.equal(lifecycle.isVersioned(request), false);
    installed = { versioned: true, rawSchema: { versionedReadMode: 'CURRENT' } };
    assert.equal(lifecycle.isVersioned(request), true);
    installed.rawSchema.versionedReadMode = 'HISTORY';
    assert.throws(() => lifecycle.isVersioned(request), { code: 'ERR_MED_00014' });
    installed = undefined;
    assert.throws(() => lifecycle.isVersioned(request), { code: 'ERR_MED_00014' });
});

test('hidden target preparation, receipt replay, replacement and retained rollback preserve exact metadata and bytes', async () => {
    const f = fixture();
    const first = await manifests.capture({ code: 'hero', versionId: 0 }, f.context);
    const firstPackage = await manifests.exportPackage(first, f.context);
    f.online();
    const input = { manifest: firstPackage, operationKey: 'pub:activate:1', publicationCode: 'pub', expectedVersion: null };
    await target.deploy({ ...input, prepareOnly: true }, f.context);
    await assert.rejects(target.resolveDelivery('hero', f.context), { code: 'ERR_MED_00012' });
    assert.equal(await target.getStatus({ mediaCode: 'hero' }, f.context), null);
    const activation = await target.deploy(input, f.context);
    assert.equal(activation.receipt.previousOnlineVersion, null);
    assert.equal((await target.deploy(input, f.context)).replayed, true);
    const secondAsset = { ...firstPackage.asset, versionId: 1, name: 'Second name' };
    const secondPackage = { code: manifests.digest(secondAsset), asset: secondAsset, contentBase64: firstPackage.contentBase64 };
    const secondInput = { manifest: secondPackage, operationKey: 'pub2:activate:1', publicationCode: 'pub2', expectedVersion: first.code };
    const second = await target.deploy(secondInput, f.context);
    assert.notEqual(second.version, first.code, 'same bytes do not erase metadata changes');
    assert.equal((await target.resolveDelivery('hero', f.context)).media.name, 'Second name');
    await assert.rejects(target.deploy(input, f.context), /replay conflicts/);
    await assert.rejects(target.deploy({ ...secondInput, operationKey: 'different', expectedVersion: null }, f.context), /version conflict/);
    const rollback = { manifestCode: first.code, mediaCode: 'hero', expectedVersion: second.version, publicationCode: 'pub2', operationKey: 'pub2:rollback:1' };
    await target.rollback(rollback, f.context);
    assert.equal((await target.rollback(rollback, f.context)).replayed, true);
    const delivered = await delivery.deliver({ ...f.context, mediaCode: 'hero' });
    assert.equal(delivered.buffer.toString(), 'version-one');
    assert.equal(delivered.cacheControl, 'no-store');
    let sent;
    handler.handleSuccess({}, { type() {}, set() {}, send(bytes) { sent = bytes; } }, delivered);
    assert.deepEqual(sent, f.bytes);
});

test('bounded target pointer batches preserve scope, missing activation and validation before reads', async () => {
    const f = fixture();
    f.online(); f.policy.maximumAssets = 2;
    const before = f.reads.length;
    for (const input of [{ mediaCodes: [] }, { mediaCodes: ['hero', 'hero'] },
        { mediaCodes: ['hero', 'two', 'three'] }, { mediaCodes: ['hero', '../private'] },
        { mediaCodes: ['hero'], mediaCode: 'hero' }, { mediaCodes: 'hero' }]) {
        await assert.rejects(target.getStatus(input, f.context), /identities/);
        assert.equal(f.reads.length, before);
    }
    assert.deepEqual(await target.getStatus({ mediaCodes: ['hero', 'absent'] }, f.context), {
        statuses: [{ mediaCode: 'hero', status: null }, { mediaCode: 'absent', status: null }]
    });
    for (const read of f.reads) assert.equal(read.request.tenant, 'one');
    f.policy.runtimeRole = 'STAGED';
    await assert.rejects(target.getStatus({ mediaCodes: ['hero'] }, f.context), /scope/);
});

test('bounded integrity batches validate the whole selection before read-only owner checks', async () => {
    const f = fixture(); f.online(); f.policy.maximumAssets = 2;
    const calls = [];
    const asset = { mediaCode: 'hero', manifestCode: 'a'.repeat(64) };
    SERVICE.DefaultMediaCleanupLifecycleService = { reconcileRetainedPublication: async (input, request) => {
        assert.equal(request, f.context); calls.push(input);
        return { ...input, intact: input.mediaCode === 'hero', active: true, protected: true, repaired: false, deleted: false };
    } };
    for (const input of [null, { assets: [] }, { assets: 'hero' }, { assets: [asset, asset] },
        { assets: [asset, { ...asset, mediaCode: '../private' }] },
        { assets: [asset, { ...asset, mediaCode: 123 }] },
        { assets: [asset], operation: 'DEPLOY' }, { assets: [asset], mediaCode: 'hero' },
        { assets: [{ ...asset, repaired: true }] }, { assets: [{ ...asset, manifestCode: 'latest' }] },
        { assets: [asset, { ...asset, mediaCode: 'two' }, { ...asset, mediaCode: 'three' }] }]) {
        await assert.rejects(target.reconcile(input, f.context));
        assert.equal(calls.length, 0);
    }
    const result = await target.reconcile({ assets: [asset, { ...asset, mediaCode: 'two' }] }, f.context);
    assert.deepEqual(result.results.map(item => item.intact), [true, false]);
    assert.equal(calls.length, 2);
    assert.equal(f.reads.length, 0);
    f.policy.runtimeRole = 'STAGED';
    await assert.rejects(target.reconcile({ assets: [asset] }, f.context), /scope/);
    assert.equal(calls.length, 2);
});

test('failed receipt rolls back activation, malformed bytes fail before storage and unqualified providers reject', async () => {
    const f = fixture();
    const manifest = await manifests.capture({ code: 'hero', versionId: 0 }, f.context);
    const packet = await manifests.exportPackage(manifest, f.context);
    f.online(); f.failReceipt(true);
    const input = { manifest: packet, expectedVersion: null, publicationCode: 'pub', operationKey: 'op' };
    await assert.rejects(target.deploy(input, f.context), /receipt unavailable/);
    assert.equal(await target.getStatus({ mediaCode: 'hero' }, f.context), null);
    await assert.rejects(target.deploy({ ...input, manifest: { ...packet, contentBase64: '***' } }, f.context));
    await assert.rejects(target.deploy({ ...input, expectedVersion: undefined }, f.context));
    f.failReceipt(false);
    f.policy.versionProviderEnabled = false;
    await assert.rejects(target.deploy(input, f.context));
    await assert.rejects(provider.getVersion({ rootCode: 'hero', sourceVersion: manifest.code }, f.context));
    f.policy.versionProviderEnabled = true; f.policy.runtimeRole = 'STAGED';
    assert.throws(() => provider.transport(), /unavailable/);
    let sent;
    SERVICE.TargetTransport = { deploy: async input => { sent = input; return { version: input.manifest.code }; }, getStatus() {}, rollback() {} };
    await provider.activate({ code: 'pub', domain: 'media', rootType: 'media', rootCode: 'hero', sourceVersion: manifest.code,
        activationOperation: { key: 'stable-original-key', previousOnlineVersion: null } }, f.context);
    assert.equal(sent.operationKey, 'stable-original-key');
    assert.equal(sent.expectedVersion, null);
    assert.equal(provider.targetReceiptContract, 'v1');
    const approval = { code: 'pub', domain: 'media', rootType: 'media', rootCode: 'hero',
        sourceVersion: manifest.code, activationOperation: { key: 'stable-original-key', previousOnlineVersion: null } };
    const failure = new Error('activation acknowledgement lost');
    let sends = 0;
    SERVICE.TargetTransport.deploy = async () => { sends++; throw failure; };
    const receipt = { publicationCode: 'pub', operationKey: 'stable-original-key', sourceVersion: manifest.code,
        targetVersion: manifest.code, previousOnlineVersion: null };
    const evidence = { status: 'ACTIVE', repaired: false, mediaCode: 'hero', manifestCode: manifest.code,
        version: manifest.code, operationKey: 'stable-original-key', publicationCode: 'pub', receipt };
    SERVICE.TargetTransport.reconcile = async input => {
        assert.equal(input.operationKey, 'stable-original-key');
        return evidence;
    };
    assert.deepEqual(await provider.activate(approval, f.context), {
        version: manifest.code, previousOnlineVersion: null, receipt
    });
    assert.equal(sends, 1);
    SERVICE.TargetTransport.reconcile = async () => ({ ...evidence, receipt: { ...receipt, previousOnlineVersion: 'another' } });
    await assert.rejects(provider.activate(approval, f.context), failure);
    const publication = { domain: 'media', rootType: 'media', rootCode: 'hero', sourceVersion: manifest.code };
    assert.deepEqual(provider.resolveDependencies(publication, manifest), [{ schema: 'media', code: 'hero', version: 0 }]);
    assert.equal((await provider.validate(publication, manifest, f.context)).valid, true);
    await assert.rejects(provider.getVersion({ ...publication, domain: 'cms' }, f.context));
});

test('legacy PUBLIC READY metadata and stored bytes do not authorize retained Online delivery', async () => {
    const f = fixture();
    assert.equal(f.tables().onemedia.hero.status, 'READY');
    assert.equal(f.tables().onemedia.hero.access, 'PUBLIC');
    assert(f.retained.has(f.record.storageKey));
    f.online();
    let mutableFallback = false;
    SERVICE.DefaultMediaStorageProviderRegistryService.resolveImportSource = () => {
        mutableFallback = true;
        throw new Error('mutable fallback must never run');
    };
    await assert.rejects(delivery.deliver({ tenant: 'one', mediaCode: 'hero' }), /Media is not activated/);
    assert.equal(mutableFallback, false);
    assert.equal(Object.keys(f.tables().onepointer || {}).length, 0);
    assert.equal(Object.keys(f.tables().onereceipt || {}).length, 0);
});

test('private retained metadata still obeys delivery access policy without mutable fallback', async () => {
    const f = fixture(); f.tables().onemedia.hero.access = 'PRIVATE';
    const manifest = await manifests.capture({ code: 'hero', versionId: 0 }, f.context);
    const packet = await manifests.exportPackage(manifest, f.context); f.online();
    await target.deploy({ manifest: packet, publicationCode: 'private', operationKey: 'op', expectedVersion: null }, f.context);
    const registry = SERVICE.DefaultMediaStorageProviderRegistryService;
    let privateByteReads = 0;
    const read = registry.read;
    registry.read = async request => { privateByteReads++; return read.call(registry, request); };
    await assert.rejects(delivery.deliver({ tenant: 'one', mediaCode: 'hero' }), /authenticated/);
    assert.equal(privateByteReads, 0);
    await assert.rejects(delivery.deliver({ tenant: 'other', mediaCode: 'hero' }), /not activated/);
});

test('unsupported transactions reject before retained file allocation and evidence schemas suppress precommit effects', async () => {
    const f = fixture();
    SERVICE.DefaultDatabaseTransactionService.capabilities = () => ({ multiRecordAtomic: false });
    await assert.rejects(manifests.capture({ code: 'hero', versionId: 0 }, f.context), /transaction/);
    assert.equal(f.retained.size, 1);
    const schemas = require('../src/schemas/schemas').media;
    for (const name of ['mediaTransferManifest', 'mediaPlacement', 'mediaPublicationReceipt']) {
        assert.deepEqual(schemas[name].transaction, { enabled: true, sideEffects: 'none' });
        assert.equal(schemas[name].event.enabled, false);
        assert.equal(schemas[name].cache.enabled, false);
        assert.equal(schemas[name].isVersionedEnabled, false);
        assert.equal(schemas[name].backoffice.mutationMode, 'READ_ONLY');
    }
    assert.equal(require('../config/properties').media.publication.versionProviderEnabled, null);
});

test('retained readiness uses the exact Media receiver and refuses mutable delivery after revocation', async () => {
    const f = fixture();
    f.online();
    f.policy.versionProviderEnabled = null;
    f.context.authData.tenant = 'one';
    const originalConfig = CONFIG.get;
    const receiver = { publication: 'ONLINE' };
    CONFIG.get = key => key === 'runtimeRole' ? receiver : originalConfig(key);
    NODICS.getModule = (name) => name === 'media' && {};
    const operations = [];
    let approval;
    SERVICE.DefaultRuntimeReceiverApprovalService = {
        scope: (tenant, moduleName, operation) => ({ receiver: { publication: 'ONLINE' }, code: [tenant, moduleName, operation].join(':') }),
        read: async (scope) => { operations.push(scope.code); return approval; }
    };

    assert.equal(await manifests.isEnabled(f.context), true);
    approval = { status: 'APPROVED', entries: ['RETAINED'] };
    assert.equal(await manifests.isEnabled(f.context), true);
    assert.deepEqual(operations, ['one:media:retainedPublication', 'one:media:retainedPublication']);
    await assert.rejects(manifests.isEnabled({ ...f.context, tenant: 'foreign' }), /tenant/);
    assert.equal(operations.length, 2);
    receiver.publication = 'STAGED';
    await assert.rejects(manifests.isEnabled(f.context), /unavailable/);
    receiver.publication = 'ONLINE';

    f.policy.versionProviderEnabled = true;
    approval = { status: 'REVOKED', entries: ['RETAINED'] };
    await assert.rejects(delivery.deliver({ ...f.context, mediaCode: 'hero' }), /disabled/);
    assert.equal(f.reads.length, 0, 'refusal must not read mutable Media metadata');
});

test('an active receiver with a missing selector refuses mutable reads, transfer and cleanup', async () => {
    const f = fixture();
    f.online();
    f.policy.versionProviderEnabled = null;
    NODICS.getModule = name => name === 'media' && {};
    delete SERVICE.DefaultMediaRetainedPublicationService;
    NODICS.getModels = () => ({}); // Ordinary metadata isolates retention policy from versioned-model protection.
    const lifecycle = require('../src/service/storage/defaultMediaLifecycleCoordinationService');
    const transfer = require('../src/service/publication/defaultMediaPublicationTransferService');
    await assert.rejects(delivery.deliver({ ...f.context, mediaCode: 'hero' }), { code: 'ERR_MED_00014' });
    await assert.rejects(transfer.exportReferenced(['hero'], f.context), { code: 'ERR_MED_00014' });
    await assert.rejects(transfer.usesRetainedReplication('a'.repeat(64), f.context), { code: 'ERR_MED_00014' });
    await assert.rejects(lifecycle.assertPhysicalCleanup(f.context), { code: 'ERR_MED_00019' });
    SERVICE.DefaultMediaRetainedPublicationService = { isEnabled: async () => undefined };
    await assert.rejects(delivery.deliver({ ...f.context, mediaCode: 'hero' }), { code: 'ERR_MED_00014' });
    assert.equal(f.reads.length, 0);
    delete SERVICE.DefaultMediaRetainedPublicationService;
    NODICS.getModule = () => undefined;
    await lifecycle.assertPhysicalCleanup(f.context);
});

test('delivery requires the same current placement on both sides of a retained read', async () => {
    const f = fixture();
    const first = await manifests.capture({ code: 'hero', versionId: 0 }, f.context);
    const manifest = await manifests.exportPackage(first, f.context);
    f.online();
    await target.deploy({ manifest, operationKey: 'pub:activate:1', publicationCode: 'pub', expectedVersion: null }, f.context);
    let entry = f.tables().onepointer[target.pointerCode('hero')];
    const original = structuredClone(entry);
    for (const patch of [{ active: false }, { status: 'INACTIVE' }, { targetRole: 'STAGED' },
        { mediaCode: 'different' }, { revision: 0 }, { evidence: {} }, { manifestCode: '' }]) {
        Object.assign(entry, patch);
        await assert.rejects(target.getStatus({ mediaCodes: ['hero'] }, f.context), { code: 'ERR_MED_00012' });
        await assert.rejects(target.resolveDelivery('hero', f.context), { code: 'ERR_MED_00012' });
        await assert.rejects(target.deploy({ manifest, operationKey: 'pub:activate:1', publicationCode: 'pub',
            expectedVersion: null }, f.context), { code: 'ERR_MED_00012' });
        // A rejected activation restores a cloned transaction snapshot.
        entry = f.tables().onepointer[target.pointerCode('hero')];
        Object.assign(entry, original);
    }
    entry.mediaChecksum = '0'.repeat(64);
    await assert.rejects(target.resolveDelivery('hero', f.context), { code: 'ERR_MED_00012' });
    Object.assign(entry, original);
    const storage = SERVICE.DefaultMediaStorageProviderRegistryService;
    const read = storage.read;
    storage.read = async input => {
        const bytes = await read(input);
        entry.revision++;
        return bytes;
    };
    await assert.rejects(delivery.deliver({ ...f.context, mediaCode: 'hero' }), { code: 'ERR_MED_00012' });
    storage.read = read;
    Object.assign(entry, original);
    const delivered = await delivery.deliver({ ...f.context, mediaCode: 'hero' });
    assert.deepEqual(delivered.buffer, f.bytes);
});
