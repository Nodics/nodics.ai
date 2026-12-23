/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module media/test/mediaCleanupLifecycleContract
 * @description Validates generic media cleanup scan, passive marking, approval-gated cleanup, and Cron declaration.
 * @layer test
 * @owner media
 * @override Cleanup must remain media-owned and generic across CMS, product, import, export, and custom media owners.
 */

const assert = require('assert');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const service = require('../src/service/storage/defaultMediaCleanupLifecycleService');
const localProvider = require('../src/service/storage/provider/defaultLocalMediaStorageProviderService');
const manifest = require('../data/manifest.json');
const jobData = require('../data/init-v001/records/jobs/mediaCleanupRetentionJobData');
const jobHeader = require('../data/init-v001/headers/jobs/mediaCleanupRetentionJobHeader');

let savedCandidates = [];
let savedMedia = [];
let removed = [];
let candidateQuery;
let mediaQuery;
global.CONFIG = { get: (key) => key === 'media' ? { cleanup: { passiveRetentionDays: 1, cleanupApprovalRequired: true } } :
    key === 'authSecurity' ? { internalToken: { routePermission: 'internal.run' } } : undefined };
global.CLASSES = { NodicsError: class NodicsError extends Error { constructor(code, message) { super(message); this.code = code; } } };
const updated = () => ({ code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } });
const operator = { tenant:'shop', authData: { tenant:'shop', entCode:'shop', loginId:'reviewer',
    tokenType:'access', principalType:'human', permissions:['media.cleanup.manage'] } };
const worker = { tenant:'shop', authData: { tenant:'shop', entCode:'shop', tokenType:'service', permissions:['internal.run'] } };
global.SERVICE = {
    DefaultMediaLibraryService: require('../src/service/defaultMediaLibraryService'),
    DefaultSecuredRequestPipelineService: require('../../../../nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService'),
    DefaultMediaLifecycleCoordinationService: require('../src/service/storage/defaultMediaLifecycleCoordinationService'),
    DefaultMediaService: {
        update: async ({ query, model }) => {
            assert.strictEqual(query.checksum, 'abc');
            assert.strictEqual(query.status, 'RETIRED');
            assert.strictEqual(model.status, 'DELETED');
            return updated();
        },
        get: (request) => {
            mediaQuery = request.query;
            return Promise.resolve({ result: [
                { code: 'product-image-old', checksum: 'abc', folderCode: 'productAssets', providerCode: 'local', storageKey: 'safe/product-image-old.png', ownerType: 'PRODUCT_IMAGE', ownerReference: 'sku-1', status: 'RETIRED', legalHold: false },
                { code: 'cms-referenced', checksum: 'hold', folderCode: 'cmsAssets', providerCode: 'local', ownerType: 'CMS_ASSET', status: 'RETIRED', legalHold: true },
            ].filter(row => (!request.query.code || row.code === request.query.code) && (!request.query.storageKey || row.storageKey === request.query.storageKey)) });
        },
        save: (request) => { savedMedia.push(request.model); return Promise.resolve({ result: [request.model] }); },
    },
    DefaultMediaSetEntryService: { get: async () => ({ result: [] }) },
    DefaultMediaReferenceService: { get: (request) => Promise.resolve({ result: request.query.mediaCode === 'product-image-old' ? [] : [{ code: 'active-ref' }] }) },
    DefaultMediaCleanupCandidateService: {
        update: async ({ query, model }) => {
            assert.strictEqual(query.status, model.status === 'CLEANUP_IN_PROGRESS' && !model.evidence.placementReceipts ? 'PASSIVE' : 'CLEANUP_IN_PROGRESS');
            if (model.status === 'CLEANUP_IN_PROGRESS' && model.evidence.placementReceipts) {
                assert.ok(query.evidence.$eq);
                assert.match(model.evidence.placementReceipts.at(-1).locationDigest,/^[a-f0-9]{64}$/);
            }
            assert.strictEqual(query.mediaChecksum, 'abc');
            savedCandidates.push(model);
            return updated();
        },
        get: (request) => {
            candidateQuery = request.query;
            if (request.query.code && request.query.code !== 'candidate-1') {
                return Promise.resolve({ result: savedCandidates.filter(row => row.code === request.query.code) });
            }
            return Promise.resolve({ result: [{ code: 'candidate-1', active: true, mediaCode: 'product-image-old', mediaChecksum: 'abc', status: 'PASSIVE', purgeEligibleAt: new Date('2026-01-01T00:00:00.000Z'), approvedAt: new Date('2026-01-02T00:00:00.000Z') }] });
        },
        save: (request) => {
            assert.strictEqual(request.options.insertOnly, true);
            savedCandidates.push(request.model);
            return Promise.resolve({ code: 'SUC_SAVE_00000', result: request.model });
        },
    },
    DefaultMediaPlacementService: { get: () => Promise.resolve({ result: [{ active: true, mediaCode: 'product-image-old', mediaChecksum: 'abc', providerCode: 'local', storageKey: 'safe/product-image-old.png' }] }) },
    DefaultMediaStorageProviderRegistryService: { remove: (request) => { removed.push(request); return Promise.resolve({ removed: true }); } },
};

(async function () {
    const now = '2026-01-03T00:00:00.000Z';
    await assert.rejects(service.previewCandidates({ now, mediaCode: { $ne: '' } }), { code: 'ERR_MED_00025' });
    await assert.rejects(service.runRetentionCleanup({ ...worker, now, candidateCode: { $ne: '' } }), { code: 'ERR_MED_00025' });
    await assert.rejects(service.runRetentionCleanup({ ...operator, now }));
    await assert.rejects(service.runRetentionCleanup({ ...worker, authData:{...worker.authData,permissions:[]} }));
    await assert.rejects(service.markPassive({ ...worker, candidateCode:'candidate-1' }));
    await assert.rejects(service.markPassive({ ...operator, authData:{...operator.authData,permissions:[]}, candidateCode:'candidate-1' }));
    await assert.rejects(service.markPassive({ ...operator, tenant:'other', candidateCode:'candidate-1' }));
    const candidateReader = SERVICE.DefaultMediaCleanupCandidateService.get;
    // Exercise object retirement separately from file cleanup, including late permission revocation.
    const originalMedia = SERVICE.DefaultMediaService;
    const before = {code:'review',checksum:'v1',enterpriseCode:'shop',status:'EXPIRED',version:3,active:true,legalHold:true};
    const selection = {...operator, candidateCode:'review-choice', now};
    const review = { code:'review-choice', active:true, status:'CLEANUP_CANDIDATE',mediaCode:'review',mediaChecksum:'v1' };
    const originalCandidate = SERVICE.DefaultMediaCleanupCandidateService;
    let change;
    SERVICE.DefaultMediaCleanupCandidateService = {get:async()=>({result:[review]}),update:async ({model})=>{
        assert.equal(model.evidence.passiveMarkedBy,'reviewer');
        assert.equal(model.status,'PASSIVE');
        return updated();
    }};
    SERVICE.DefaultMediaService = {get:async()=>({result:[before]}),update:async input=>{change=input;return updated();}};
    const references=SERVICE.DefaultMediaReferenceService;
    SERVICE.DefaultMediaReferenceService={get:async()=>({result:[{code:'active'}]})};
    await assert.rejects(service.markPassive(selection));
    SERVICE.DefaultMediaReferenceService={get:async()=>{selection.authData.permissions=[];return {result:[]};}};
    await assert.rejects(service.markPassive(selection));
    selection.authData.permissions=['media.cleanup.manage'];
    SERVICE.DefaultMediaReferenceService={get:async()=>({result:[]})};
    await assert.rejects(service.markPassive({...selection,authData:{...selection.authData,entCode:'foreign'}}));
    assert.equal(change,undefined);
    assert.equal((await service.markPassive(selection)).status,'PASSIVE');
    assert.equal(change.model.$set.status,'RETIRED');
    assert.equal(change.query.checksum,'v1');
    assert.equal(change.query.version,3);
    assert.deepStrictEqual(removed,[]);
    SERVICE.DefaultMediaReferenceService=references;
    SERVICE.DefaultMediaService=originalMedia;
    SERVICE.DefaultMediaCleanupCandidateService=originalCandidate;
    const candidate = (await candidateReader({ query: {} })).result[0];
    for (const changes of [{ purgeEligibleAt: 'invalid' }, { purgeEligibleAt: '2030-01-01T00:00:00Z' },
        { tenant: 'elsewhere' }, { code: 'other' }, { active: false }, { status: 'CLEANED' }]) {
        SERVICE.DefaultMediaCleanupCandidateService.get = async () => ({ result: [{ ...candidate, ...changes }] });
        await assert.rejects(service.runRetentionCleanup({ ...worker, now, candidateCode: candidate.code }), { code: 'ERR_MED_00019' });
    }
    SERVICE.DefaultMediaCleanupCandidateService.get = candidateReader;
    await assert.rejects(service.runRetentionCleanup({ ...worker, now: null }), { code: 'ERR_MED_00019' });
    assert.deepStrictEqual(removed, []);
    assert.deepStrictEqual(savedCandidates, []);
    let preview = await service.previewCandidates({ now, mediaCode: 'product-image-old' });
    assert.strictEqual(mediaQuery.code, 'product-image-old', 'a scoped preview must query the exact Media code');
    assert.strictEqual(preview.previewOnly, true, 'preview must be dry-run only');
    assert.strictEqual(preview.saved, 0, 'preview must not persist candidates');
    assert.strictEqual(preview.records[0].artifactClass, 'PRODUCT_ASSET', 'cleanup must classify product media generically');
    assert.strictEqual(preview.records[0].evidence.notice.reviewFrom, preview.records[0].detectedAt);
    assert.strictEqual(preview.records[0].evidence.notice.earliestRemoval, preview.records[0].purgeEligibleAt);
    let scan = await service.scanCandidates({ now: '2026-01-03T00:00:00.000Z' });
    assert.strictEqual(scan.saved, 1, 'scan must persist one unreferenced candidate');
    assert.strictEqual(savedCandidates[0].status, 'CLEANUP_CANDIDATE', 'scan must create review candidate, not delete media');
    savedCandidates[0].status = 'CLEANUP_REJECTED';
    const repeated = await service.scanCandidates({ now });
    assert.strictEqual(repeated.saved, 0);
    assert.strictEqual(repeated.records[0].status, 'CLEANUP_REJECTED');
    let passive = await service.markPassive({ ...operator, candidateCode: 'candidate-1', now: '2026-01-03T00:00:00.000Z', source: 'operator' });
    assert.strictEqual(passive.status, 'PASSIVE', 'mark passive must not physically delete media');
    assert.strictEqual(savedMedia.length, 0, 'already retired asset must not be created or rewritten');
    for (const change of [{ mediaChecksum: 'other' }, { status: 'CLEANUP_REJECTED' }, { code: 'other' }]) {
        SERVICE.DefaultMediaCleanupCandidateService.get = async () => ({ result: [{ ...candidate, ...change }] });
        await assert.rejects(service.markPassive({ ...operator, candidateCode: candidate.code, now }));
    }
    SERVICE.DefaultMediaCleanupCandidateService.get = candidateReader;
    await assert.rejects(service.runRetentionCleanup({ ...worker, now, statuses: ['CLEANUP_REJECTED'] }), { code: 'ERR_MED_00019' });
    SERVICE.DefaultMediaCleanupCandidateService.get = async () => ({ result: [
        { ...candidate, purgeEligibleAt: new Date(Date.now() + 60000) }
    ] });
    await assert.rejects(service.runRetentionCleanup({ ...worker, now: Date.now() + 120000 }), { code: 'ERR_MED_00019' });
    assert.deepStrictEqual(removed, []);
    SERVICE.DefaultMediaCleanupCandidateService.get = candidateReader;
    const claim = SERVICE.DefaultMediaCleanupCandidateService.update;
    SERVICE.DefaultMediaCleanupCandidateService.update = async () => ({ code: 'SUC_UPD_00000', result: { matchedCount: 0 } });
    assert.strictEqual((await service.runRetentionCleanup({ ...worker, now })).failed, 1);
    SERVICE.DefaultMediaCleanupCandidateService.update = claim;
    const read = SERVICE.DefaultMediaPlacementService.get;
    for (const response of [{ result: [], count: 1 }, { code: 'ERR_FIND_00001', result: [] },
        { result: [{ active: true, mediaCode: 'other', mediaChecksum: 'abc', providerCode: 'local', storageKey: 'another-file' }] }]) {
        SERVICE.DefaultMediaPlacementService.get = async () => response;
        assert.strictEqual((await service.runRetentionCleanup({ ...worker, now })).failed, 1);
    }
    SERVICE.DefaultMediaPlacementService.get = read;
    assert.deepStrictEqual(removed, []);
    const getAsset = SERVICE.DefaultMediaService.get;
    for (const other of [{code:'another'}, {checksum:'replaced'}, {status:'READY'}]) {
        SERVICE.DefaultMediaService.get = async input => {
            const response = await getAsset(input);
            if (input.query.storageKey) response.result[0] = {...response.result[0], ...other};
            return response;
        };
        assert.equal((await service.runRetentionCleanup({...worker, now})).failed, 1);
    }
    SERVICE.DefaultMediaService.get = getAsset;
    const asset = (await getAsset({query:{code:'product-image-old'}})).result[0];
    for (const patch of [{retentionUntil:'invalid'}, {retentionUntil:'2099-01-01'}, {enterpriseCode:'other'}]) {
        SERVICE.DefaultMediaService.get = async () => ({result:[{...asset, ...patch}]});
        assert.equal((await service.runRetentionCleanup({...worker, now})).failed, 1);
    }
    SERVICE.DefaultMediaService.get = getAsset;
    const publication = {...asset,businessPurpose:'CMS_PUBLICATION'};
    await assert.rejects(service.hasActiveReferences(publication,worker));
    SERVICE.DefaultCmsPublicationTargetService = {protectedMediaCodes:async()=>new Set([asset.code])};
    assert.equal(await service.hasActiveReferences(publication,worker),true);
    SERVICE.DefaultCmsPublicationTargetService.protectedMediaCodes=async()=>new Set();
    assert.equal(await service.hasActiveReferences(publication,worker),false);
    delete SERVICE.DefaultCmsPublicationTargetService;
    assert.deepEqual(removed,[]);
    let cleanup = await service.runRetentionCleanup({ ...worker, now, candidateCode: 'candidate-1' });
    assert.strictEqual(candidateQuery.code, 'candidate-1', 'a scoped run must query the exact candidate code');
    assert.strictEqual(cleanup.cleaned, 1, 'approved passive candidate must be cleaned');
    assert.strictEqual(removed[0].storageKey, 'safe/product-image-old.png', 'cleanup must remove through provider storage key only');
    assert.strictEqual(removed.length, 1, 'metadata and placement for the same file must be deduplicated');
    global.SERVICE.DefaultMediaPlacementService.get = async () => ({ result: [] });
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'nodics-media-cleanup-test-'));
    try {
        const file = path.join(root, 'safe/product-image-old.png');
        const sibling = path.join(root, 'safe/protected.png');
        await fs.mkdir(path.dirname(file));
        await fs.writeFile(file, 'disposable Media fixture');
        await fs.writeFile(sibling, 'must be preserved');
        global.SERVICE.DefaultMediaStorageKeyService = require('../src/service/storage/defaultMediaStorageKeyService');
        global.SERVICE.DefaultMediaStorageRootResolverService = { resolveLocalRoot: () => root };
        global.SERVICE.DefaultMediaStorageProviderRegistryService.remove = async (request) => {
            removed.push(request);
            return localProvider.remove(request);
        };
        cleanup = await service.runRetentionCleanup({ ...worker, now: '2026-01-03T00:00:00.000Z' });
        assert.strictEqual(cleanup.cleaned, 1, 'an ordinary upload can use its owner metadata location');
        assert.strictEqual(cleanup.records[0].evidence.removedPlacements, 1);
        await assert.rejects(fs.stat(file), { code: 'ENOENT' });
        assert.strictEqual(await fs.readFile(sibling, 'utf8'), 'must be preserved');
    } finally {
        await fs.rm(root, { recursive: true, force: true });
    }
    global.SERVICE.DefaultMediaReferenceService.get = async () => ({ result: [{ code: 'late-reference' }] });
    cleanup = await service.runRetentionCleanup({ ...worker, now: '2026-01-03T00:00:00.000Z' });
    assert.strictEqual(cleanup.cleaned, 0, 'a reference added after candidate approval blocks purge');
    assert.strictEqual(removed.length, 2, 'a newly referenced item must not reach the provider');
    global.SERVICE.DefaultMediaReferenceService.get = async () => ({ result: [] });
    global.SERVICE.DefaultMediaStorageProviderRegistryService.remove = async () => ({ removed: false });
    cleanup = await service.runRetentionCleanup({ ...worker, now: '2026-01-03T00:00:00.000Z' });
    assert.strictEqual(cleanup.records[0].evidence.removedPlacements, 0, 'an already absent object must not count as removed');
    assert.strictEqual(cleanup.records[0].evidence.absentPlacements, 1, 'the receipt must distinguish already absent from removed');
    global.SERVICE.DefaultMediaStorageProviderRegistryService.remove = async () => ({});
    cleanup = await service.runRetentionCleanup({ ...worker, now: '2026-01-03T00:00:00.000Z' });
    assert.strictEqual(cleanup.failed, 1, 'an unacknowledged removal must not report success');
    assert.strictEqual(savedCandidates.at(-1).status, 'CLEANUP_FAILED');
    assert.strictEqual(savedCandidates.at(-1).evidence.removalPhase, 'STORAGE_UNCONFIRMED');
    let deleted = false, removals = 0;
    const originalGet = SERVICE.DefaultMediaService.get;
    SERVICE.DefaultMediaStorageProviderRegistryService.remove = async () => { removals++; return {removed: true}; };
    SERVICE.DefaultMediaService.update = async () => { deleted = true; throw new Error('Lost acknowledgement'); };
    SERVICE.DefaultMediaService.get = async input => {
        const response = await originalGet(input);
        if (deleted) return {...response, result: response.result.map(row => ({...row, active: true, status: 'DELETED'}))};
        return response;
    };
    const confirmed = await service.runRetentionCleanup({ ...worker, now, candidateCode: 'candidate-1' });
    assert.strictEqual(confirmed.cleaned, 1);
    assert.strictEqual(removals, 1);
    const failed = {...confirmed.records[0],status:'CLEANUP_FAILED',evidence:{
        ...confirmed.records[0].evidence,removalPhase:'METADATA_UNCONFIRMED'}};
    const retry = {...worker,candidateCode:failed.code};
    const recovery = {...service,transitionCleanup:async (_,row,status,evidence)=>({...row,status,evidence})};
    assert.strictEqual((await recovery.reconcileDeleted(retry,failed,new Date())).status,'CLEANED');
    assert.equal(await recovery.reconcileDeleted({...retry,tenant:'other'},failed,new Date()),undefined);
    assert.strictEqual(await recovery.reconcileDeleted(retry,{...failed,evidence:{...failed.evidence,
        placementReceipts:[]}},new Date()),undefined);
    assert.strictEqual(await recovery.reconcileDeleted(retry,{...failed,evidence:{...failed.evidence,
        removalPhase:'STORAGE_UNCONFIRMED'}},new Date()),undefined);
    assert.strictEqual(await recovery.reconcileDeleted({candidateCode:'other'},failed,new Date()),undefined);
    assert.strictEqual(removals,1);
    assert(manifest.sections.mediaCleanupRetentionJob, 'media cleanup retention job must be declared in media manifest');
    assert.strictEqual(jobData.record1.active, false, 'Retention cleanup starts inactive pending a reviewed schedule');
    assert.strictEqual(jobData.record1.runOnInit, false, 'Installing a release must not run retention cleanup');
    assert.strictEqual(jobData.record1.jobDetail.internal.module, 'media', 'cleanup job must call Media module');
    assert.strictEqual(jobData.record1.jobDetail.internal.uri, '/cleanup/retention/run', 'cleanup job must call retention cleanup route');
    assert.strictEqual(jobHeader.cronjob.mediaCleanupRetentionJob.options.schemaName, 'cronJob', 'cleanup job header must install Cron job');
    console.log('media cleanup lifecycle contract validated');
})().catch((error) => { console.error(error); process.exit(1); });
