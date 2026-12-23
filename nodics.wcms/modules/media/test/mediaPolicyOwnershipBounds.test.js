/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module media/test/mediaPolicyOwnershipBounds
 * @description Verifies inherited and overridden Media policy at its delivery, storage and topology readers.
 * @layer test
 * @owner media
 * @override Extend the media test fixtures and expectations when this owner contract changes.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const defaults = require('../config/properties').media;
const transfer = require('../src/service/publication/defaultMediaPublicationTransferService');
const artifact = require('../src/service/publication/defaultMediaArtifactPublicationService');
const delivery = require('../src/service/storage/defaultMediaDeliveryService');
const policy = require('../src/service/storage/defaultMediaStoragePolicyService');
const root = require('../src/service/storage/defaultMediaStorageRootResolverService');
const utils = require('../src/utils/utils');
const cleanup = require('../src/service/storage/defaultMediaCleanupLifecycleService');
const importSource = require('../src/service/storage/defaultMediaImportSourceResolverService');
const reference = require('../src/service/reference/defaultMediaReferenceLookupService');

test('one effective Media topology drives switching, replication timing and admission', t => {
    const topology = { activeLocationRole: 'CENTRAL', replicationLocationRole: 'SECONDARY', retryDelaySeconds: 19, maxRetryAttempts: 3 };
    t.mock.method(transfer, 'policy', () => ({ topology }));
    t.after(() => { delete global.CONFIG; delete global.CLASSES; });
    global.CONFIG = { get: () => ({ publication: { topology } }) };
    global.CLASSES = { NodicsError: Error };
    assert.equal(transfer.topology().retryDelaySeconds, 19);
    assert.equal(transfer.topology().maxRetryAttempts, 3);
    assert.equal(artifact.switchProdDrRoles({}).activeLocationRole, 'SECONDARY');
    assert.equal(artifact.switchProdDrRoles({ activeLocationRole: 'THIRD' }).replicationLocationRole, 'THIRD');
    topology.maxRetryAttempts = 0;
    assert.throws(() => transfer.topology());
    topology.maxRetryAttempts = 2;
    topology.activeLocationRole = 'SECONDARY';
    assert.throws(() => artifact.switchProdDrRoles({}));
});

test('delivery caps, folder overrides, new checksum policy and local fallback remain independent', t => {
    t.after(() => { delete global.CONFIG; delete global.CLASSES; });
    global.CLASSES = { NodicsError: Error };
    const media = { delivery: { maximumResults: 1, contentDisposition: 'attachment', cacheControl: 'no-store' },
        storage: { providers: { local: { fallbackRelativeBasePath: 'scoped-media' } } } };
    global.CONFIG = { get: () => media };
    assert.equal(delivery.policy().maximumResults, 2);
    assert.equal(delivery.policy().cacheControl, 'no-store');
    assert.equal(delivery.resolveContentDisposition({}, delivery.policy()), 'attachment');
    media.delivery.cacheControl = null;
    assert.throws(() => delivery.policy());
    assert.equal(policy.resolveFolderMaximumBytes({ maximumFileSizeBytes: 0 }, { maximumFileSizeBytes: 32 }), 32);
    assert.equal(policy.resolveFolderMaximumBytes({ maximumFileSizeBytes: 64 }, { maximumFileSizeBytes: 32 }), 64);
    assert.equal(utils.mediaUploadChecksum({}), defaults.upload.checksumAlgorithm);
    assert.equal(utils.mediaUploadChecksum({ checksumAlgorithm: 'sha512' }), 'sha512');
    assert.throws(() => utils.mediaUploadChecksum({ checksumAlgorithm: 'unavailable' }));
    const selection = { ...root, resolveServerRoot: () => '/selected-server' };
    assert.equal(selection.resolveLocalRoot({}), '/selected-server/runtimeData/scoped-media');
    assert.equal(selection.resolveLocalRoot({ provider: { fallbackRelativeBasePath: 'different' } }), '/selected-server/runtimeData/different');
});

test('folder and format intake management use the protected tenant throughout the policy and context routes', async t => {
    const Registry = require('../../../../nodics.foundation/modules/nConfig/bin/config');
    const facade = require('../src/facade/storage/defaultMediaStorageFacade');
    const controller = require('../src/controller/storage/defaultMediaStorageController');
    const upload = require('../src/service/storage/defaultMediaUploadService');
    const keyRegistry = require('../src/service/storage/defaultMediaStorageKeyStrategyRegistryService');
    global.CONFIG = new Registry();
    global.CONFIG.LOG = { error() {} };
    global.CLASSES = { NodicsError: Error };
    global.SERVICE = { DefaultMediaStoragePolicyService: policy };
    global.FACADE = { DefaultMediaStorageFacade: facade };
    t.after(() => { delete global.CONFIG; delete global.SERVICE; delete global.FACADE; delete global.CLASSES; });

    for (const tenant of ['default', 'east', 'west']) CONFIG.setProperties({ media: structuredClone(defaults), otherGroup: tenant }, tenant);
    const request = tenant => ({ tenant, httpRequest: { body: { tenant: 'west' }, params: { folderCode: 'cmsAssets' } } });
    await controller.deactivateFolderPolicy(request('east'));
    const descriptor = { folderCode: 'cmsAssets', formatCode: 'original', fileName: 'image.png', mimeType: 'image/png', sizeBytes: 2 };
    assert.throws(() => policy.validateDescriptor({ ...descriptor, tenant: 'east' }));
    assert.equal(policy.validateDescriptor({ ...descriptor, tenant: 'west' }).folder.status, 'ACTIVE');
    const contexts = (await controller.listMediaContexts(request('east'))).data.contexts;
    assert.equal(contexts.find(row => row.code === 'contentMedia').allowedFolders[0].status, 'INACTIVE');
    await controller.activateFolderPolicy(request('east'));
    await controller.saveFormatPolicy({ tenant: 'east', httpRequest: { params: { formatCode: 'original' }, body: { tenant: 'west', status: 'INACTIVE' } } });
    assert.throws(() => policy.validateDescriptor({ ...descriptor, tenant: 'east' }));
    assert.equal(policy.validateDescriptor({ ...descriptor, tenant: 'west' }).format.status, 'ACTIVE');
    assert.equal(CONFIG.getProperties('east').otherGroup, 'east');
    assert.throws(() => policy.getFormatPolicy('unselected-format', 'west'));
    assert.throws(() => policy.getFolderPolicy('cmsAssets', 'unregistered'));
    assert.throws(() => policy.saveFolderPolicy({ ...descriptor, create: true, code: 'tempFolder', storagePrefix: 'media/temp', tenant: 'unregistered' }));
    assert.equal(CONFIG.getProperties('unregistered'), undefined);

    const east = CONFIG.get('media', 'east');
    east.upload.checksumAlgorithm = 'sha512';
    assert.equal(upload.resolveChecksumAlgorithm({ tenant: 'east' }), 'sha512');
    assert.equal(upload.resolveChecksumAlgorithm({ tenant: 'west' }), 'sha256');
    assert.throws(() => upload.resolveChecksumAlgorithm({ tenant: 'east', checksumAlgorithm: 'missing' }));
    SERVICE.StrictKey = { buildStorageKey: () => 'key-from-owner' };
    SERVICE.PartnerKey = { buildStorageKey: () => 'key-from-folder' };
    east.storage.defaultKeyStrategy = 'strict';
    Object.assign(east.storage.keyStrategyServices, { strict: 'StrictKey', partner: 'PartnerKey' });
    assert.equal(keyRegistry.resolveStrategy({ tenant: 'east', folderCode: 'cmsAssets' }).service, SERVICE.StrictKey);
    east.storage.keyStrategies = { cmsAssets: 'partner' };
    assert.equal(keyRegistry.resolveStrategy({ tenant: 'east', folderCode: 'cmsAssets' }).service, SERVICE.PartnerKey);
    assert.equal(keyRegistry.resolveStrategy({ tenant: 'east', folderCode: 'importSources' }).service, SERVICE.StrictKey);
});

test('scan and purge share the tenant cleanup batch and require a verified negative reference read', async t => {
    t.after(() => { delete global.CONFIG; delete global.CLASSES; delete global.SERVICE; });
    const selected = { cleanup: { scanBatchSize: 3, passiveRetentionDays: 2, removableStatuses: [] },
        delivery: { allowedStatuses: [] }, referenceLookup: { activeMediaStatuses: [] }, importSource: { allowedStatuses: [] } };
    global.CONFIG = { get: (key, tenant) => key === 'authSecurity' ? {internalToken:{routePermission:'internal.run'}} :
        tenant === 'east' ? selected : defaults };
    global.CLASSES = { NodicsError: Error };
    const seen = [];
    const get = async request => { seen.push(request); return { result: [] }; };
    const authData = {tenant:'east',tokenType:'service'};
    global.SERVICE = { DefaultMediaLibraryService: {permitted:(_, p) => p === 'internal.run'},
        DefaultMediaService: { get }, DefaultMediaCleanupCandidateService: { get },
        DefaultMediaLifecycleCoordinationService: { assertPhysicalCleanup: async () => true } };
    await cleanup.scanCandidates({ tenant: 'east' });
    await cleanup.runRetentionCleanup({ authData, tenant: 'east' });
    assert.deepEqual(seen.map(row => [row.tenant, row.searchOptions.pageSize]), [['east', 3], ['east', 3]]);
    assert.deepEqual(delivery.policy('east').allowedStatuses, []);
    assert.deepEqual(importSource.policy('east').allowedStatuses, []);
    assert.deepEqual(reference.policy('east').activeMediaStatuses, []);
    await assert.rejects(cleanup.runRetentionCleanup({ authData, tenant: 'east', batchSize: 0 }));
    await assert.rejects(cleanup.scanCandidates({ tenant: 'east', batchSize: -1 }));
    delete SERVICE.DefaultMediaLifecycleCoordinationService;
    await assert.rejects(cleanup.runRetentionCleanup({ authData, tenant: 'east' }));
    assert.equal(seen.length, 2);
    for (const response of [undefined, { result: [], success: false }, { result: [], error: true }]) {
        SERVICE.DefaultMediaReferenceService = { get: async () => response };
        await assert.rejects(cleanup.hasActiveReferences({ code: 'item' }, { tenant: 'east' }));
    }
    delete SERVICE.DefaultMediaReferenceService;
    await assert.rejects(cleanup.hasActiveReferences({ code: 'item' }, { tenant: 'east' }));
    SERVICE.DefaultMediaReferenceService = { get };
    await assert.rejects(cleanup.hasActiveReferences({ code: 'item' }, { tenant: 'east' }));
    SERVICE.DefaultMediaSetEntryService = { get };
    for (const response of [{ code: 'ERR_FIND_00001' }, { count: 1 }, { total: 1 }, { totalCount: 1 },
        { failed: true }, { data: [] }, { errors: ['unavailable'] }]) {
        SERVICE.DefaultMediaReferenceService = { get: async () => ({ ...response, result: [] }) };
        await assert.rejects(cleanup.hasActiveReferences({ code: 'item' }, { tenant: 'east' }));
    }
    SERVICE.DefaultMediaReferenceService = { get };
    assert.equal(await cleanup.hasActiveReferences({ code: 'item' }, { tenant: 'east' }), false);
    assert.equal(seen.at(-1).skipcache, true);
    assert.equal(seen.at(-1).tenant, 'east');
    assert.equal(cleanup.cleanupBatchSize(700, cleanup.policy('east')), 500);
});

test('Media generated first pages preserve owner bounds, reject malformed input and require complete counts only for whole selections', () => {
    const initializer = require('../../../../nodics.foundation/modules/nDatabase/database/src/service/procs/get/defaultModelsGetInitializerService');
    const previous = { CONFIG: global.CONFIG, CLASSES: global.CLASSES };
    global.CONFIG = { get: key => key === 'defaultPageSize' ? 10 : 1 };
    global.CLASSES = { NodicsError: Error };
    try {
        for (const supplied of [0, -1, NaN, Infinity, true, '', 1.2]) assert.throws(() => utils.mediaOperationalPageSize(supplied));
        for (const [supplied, expected] of [[undefined, 100], [8, 8], ['120', 120], [900, 500]]) {
            const request = { searchOptions: { pageSize: utils.mediaOperationalPageSize(supplied), pageNumber: 1 } };
            initializer.buildOptions.call({ LOG: { debug() {} } }, request, {}, { nextSuccess() {} });
            assert.equal(request.searchOptions.limit, expected);
            assert.equal(request.searchOptions.skip, 0);
        }
        const page = [{code:'a'}];
        assert.equal(utils.mediaPageConfirmed({code:'SUC_FIND_00000',count:2}, page, 1), true);
        assert.equal(utils.mediaPageConfirmed({code:'SUC_FIND_00000',count:2}, page, 1, true), false);
        assert.equal(utils.mediaPageConfirmed({code:'ERR_FIND_00005'}, page, 1), false);
        assert.equal(utils.mediaPageConfirmed({errors:['not acknowledged']}, page, 1), false);
        assert.equal(utils.mediaPageConfirmed({responseCode:403, result:page}, page, 1), false);
        assert.equal(utils.mediaPageConfirmed({count:1, total:2}, page, 1, true), false);
    } finally { Object.assign(global, previous); }
});

test('Media import and delivery require an eligible exact row under the generated tenant query', async t => {
    t.after(() => { delete global.CONFIG; delete global.CLASSES; delete global.SERVICE; });
    global.CONFIG = { get: () => defaults };
    global.CLASSES = { NodicsError: Error };
    const request = { tenant: 'east', authData: { tenant: 'east' } };
    const row = { code: 'asset', tenant: 'east', status: 'READY' };
    let response;
    global.SERVICE = { DefaultMediaService: { get: async input => {
        assert.equal(input.tenant, request.tenant);
        assert.deepEqual(input.authData, request.authData);
        assert.deepEqual(input.searchOptions, {pageNumber:1, pageSize:2});
        return response;
    } } };
    for (const owner of [delivery, importSource]) {
        response = { result: [row], count: 1, total: 1 };
        assert.equal(await owner.loadMedia(request, 'asset'), row);
        for (const invalid of [{...row, status:'RETIRED'}, {...row, tenant:'west'}, {...row, code:'other'}]) {
            response = { result: [invalid], count: 1 };
            await assert.rejects(owner.loadMedia(request, 'asset'));
        }
        for (const flags of [{responseCode:403}, {total:2}, {acknowledged:false}]) {
            response = { result: [row], ...flags };
            await assert.rejects(owner.loadMedia(request, 'asset'));
        }
    }
});
