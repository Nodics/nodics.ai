/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module media/test/mediaReadinessRepair
 * @owner media
 * @layer test
 * @description Check signed, single-record Media proposals and scoped interventions with in-memory owners.
 * @override Preserve stale proposal, evidence, suspension, hold and actor checks.
 */
const assert = require('node:assert/strict');
const test = require('node:test');
const provider = require('../src/service/defaultMediaReadinessRepairService');
const registry = require('../src/service/defaultMediaOperationalReadinessService');
global.CLASSES = { NodicsError: Error };
global.CONFIG = { get: () => ({ publication:'STAGED' }) };
const subject = { tenant:'one', authData:{ tenant:'one', principalType:'human', loginId:'employee', entCode:'enterprise' } };
const media = { active:true, status:'READY', versionId:1, code:'image', enterpriseCode:'enterprise',
    checksum:'a'.repeat(64), providerCode:'p', sizeBytes:5, ownerModule:'cms', ownerReference:'page' };
const request = (index, direction) => ({ ...provider.operations()[index], ownerModule:'media', idempotencyKey:'original-command', dryRun:true,
    targetIdentifiers:{ sourceCode:'image' }, context:direction ? { direction } : {} });
const apply = async repair => {
    const result = await provider.executeRepair(repair, subject);
    return { ...repair, context:{ ...repair.context, reviewDigest:result.preview.reviewDigest }, dryRun:false };
};
test.beforeEach(() => {
    global.SERVICE = {
        DefaultMediaLibraryService:{ assertOperator:() => {}, identifier:value => value === 'image', current:async () => ({ ...media }) },
        DefaultMediaOperationalReadinessService:registry,
        DefaultMediaLifecycleCoordinationService:{ isVersioned:() => true },
        DefaultMediaRetainedPublicationService:{ policy:() => ({ maximumAssetBytes:1000 }), project:item => item,
            validateBytes:(item, data) => assert.equal(data.length, item.sizeBytes) }
    };
});
test('only exact owner, actor and current source can acknowledge one notice without authorizing disposal', async () => {
    let row = { code:'image', active:true, status:'CLEANUP_CANDIDATE', mediaCode:'image', mediaChecksum:media.checksum,
        evidence:{ notice:{ ownerModule:'cms', ownerReference:'page' } } };
    SERVICE.DefaultMediaLifecycleCoordinationService.loadScoped = async () => row;
    SERVICE.DefaultMediaCleanupLifecycleService = { hasActiveReferences:async () => false,
        transitionCleanup:async (scope, before, status, evidence) => { row = { ...before, status, evidence }; } };
    const repair = await apply(request(3));
    await assert.rejects(provider.executeRepair(repair, { ...subject, authData:{ ...subject.authData, loginId:'other' } }));
    await assert.rejects(provider.executeRepair({ ...repair, batch:true }, subject));
    row.legalHold = true;
    await assert.rejects(provider.checkProposal(repair, subject));
    delete row.legalHold;
    await provider.checkProposal(repair, subject);
    await provider.executeRepair(repair, subject);
    assert.equal(row.status, 'CLEANUP_CANDIDATE');
    assert.equal(row.evidence.acknowledgement.reviewedBy, 'employee');
    assert.equal((await provider.reconcileRepair(repair, subject)).completionVerified, true);
    assert.equal(await provider.reconcileRepair({ ...repair, idempotencyKey:'another-command' }, subject), undefined);
    await assert.rejects(provider.executeRepair(repair, subject));
});
test('placement must be unique and exact, stale source and mismatched bytes are rejected', async () => {
    let writes = 0;
    const placement = { active:true, status:'ACTIVE', targetRole:'STAGED', providerCode:'p', mediaCode:'image',
        mediaChecksum:media.checksum, checksumAlgorithm:'sha256', storageKey:'verified' };
    SERVICE.DefaultMediaPlacementService = { get:async () => ({ result:[placement] }) };
    SERVICE.DefaultMediaStorageProviderRegistryService = { read:async () => Buffer.alloc(5) };
    SERVICE.DefaultMediaLifecycleCoordinationService.updateMetadata = async (scope, before, patch) => {
        assert.deepEqual(patch, { storageKey:'verified' }); writes++;
    };
    const repair = await apply(request(1));
    await provider.executeRepair(repair, subject);
    placement.storageKey = 'another';
    await assert.rejects(provider.executeRepair(repair, subject));
    SERVICE.DefaultMediaStorageProviderRegistryService.read = async () => Buffer.alloc(4);
    await assert.rejects(apply(request(1)));
    SERVICE.DefaultMediaPlacementService.get = async () => ({ result:[placement, placement] });
    await assert.rejects(apply(request(1)));
    assert.equal(writes, 1);
});
test('activation uses approved rights and reversal requires a fresh signed proposal', async () => {
    const reference = { status:'INACTIVE', ownerCode:'page', mediaCode:'image', enterpriseCode:'enterprise',
        evidence:{ targetCode:'page', reviewer:'employee', approvalTimestamp:'2026-01-01T00:00:00Z', approvalStatus:'APPROVED', rightsStatus:'APPROVED', checksum:media.checksum } };
    Object.assign(SERVICE.DefaultMediaLifecycleCoordinationService, {
        referenceDecision:async () => ({ reference }), assertChecksumEvidence:() => {},
        activateReference:async () => { reference.status = 'ACTIVE'; },
        deactivateReference:async () => { reference.status = 'INACTIVE'; }
    });
    await assert.rejects(apply(request(2, 'ACTIVATE')));
    reference.evidence.reviewer = 'rights-reviewer';
    const approved = await apply(request(2, 'ACTIVATE'));
    reference.evidence.licenseExpiresAt = '2000-01-01T00:00:00Z';
    await assert.rejects(provider.executeRepair(approved, subject));
    delete reference.evidence.licenseExpiresAt;
    await provider.executeRepair(approved, subject);
    await assert.rejects(provider.executeRepair(approved, subject));
    await provider.executeRepair(await apply(request(2, 'SUSPEND')), subject);
    assert.equal(reference.status, 'INACTIVE');
});
test('metadata uses original bounded bytes and refuses contradictory dimensions', async () => {
    const raster = require('../src/utils/pngRaster');
    const png = Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
        raster.chunk('IHDR', Buffer.from([0,0,0,1,0,0,0,1,8,6,0,0,0])),
        raster.chunk('IDAT', require('node:zlib').deflateSync(Buffer.alloc(5))), raster.chunk('IEND', Buffer.alloc(0))]);
    const asset = { ...media, sizeBytes:png.length, storageKey:'verified' };
    SERVICE.DefaultMediaLibraryService.current = async () => asset;
    SERVICE.DefaultMediaStorageProviderRegistryService = { read:async () => png };
    SERVICE.DefaultMediaLifecycleCoordinationService.updateMetadata = async (scope, before, patch) =>
        assert.deepEqual(patch, { mimeType:'image/png', width:1, height:1 });
    await provider.executeRepair(await apply(request(0)), subject);
    asset.width = 5;
    await assert.rejects(apply(request(0)));
});

test('Staged draft controller serves only a bound current PNG preview and rejects a version change', async () => {
    const raster = require('../src/utils/pngRaster');
    const source = Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
        raster.chunk('IHDR', Buffer.from([0,0,0,2,0,0,0,1,8,6,0,0,0])),
        raster.chunk('IDAT', require('node:zlib').deflateSync(Buffer.alloc(9))), raster.chunk('IEND', Buffer.alloc(0))]);
    const current = { ...media, mimeType:'image/png', sizeBytes:source.length, access:'PUBLIC', storageKey:'source',
        checksumAlgorithm:'sha256', checksum:require('node:crypto').createHash('sha256').update(source).digest('hex') };
    const controller = require('../src/controller/storage/defaultMediaStorageController');
    const initial = global.CONFIG;
    const oldFacade = global.FACADE;
    try {
        const properties = require('../config/properties');
        global.CONFIG = {get:key => key === 'runtimeRole' ? { publication:'STAGED' } : properties[key]};
        global.FACADE = { DefaultMediaStorageFacade:{ previewDraftImage:input =>
            SERVICE.DefaultMediaDeliveryService.previewDraftImage(input) } };
        const retained = require('../src/service/publication/defaultMediaRetainedPublicationService');
        let drift = false;
        Object.assign(SERVICE, {
            DefaultMediaLibraryService:{ assertOperator:(_,permission) => assert.equal(permission, 'media.content.read'),
                fail:() => { throw new Error('refused'); }, currentModel:() => true, inScope:() => true },
            DefaultMediaPublicationReviewService:{ previewAvailable:() => true },
            DefaultMediaDeliveryService:{ ...require('../src/service/storage/defaultMediaDeliveryService'),
                policy:() => ({ enabled:true, publicAccessEnabled:true, maximumResults:2, allowedStatuses:['READY'] }) },
            DefaultMediaService:{ get:async request => {
                assert.equal(request.skipcache, true);
                return { result:[current] };
            } },
            DefaultMediaStoragePolicyService:{ getFormatPolicy:code => {
                assert.equal(code,'thumbnail');
                return { width:1, height:1 };
            } },
            DefaultMediaRetainedPublicationService:{...retained, policy:() => ({ maximumAssetBytes:1024 })},
            DefaultMediaStorageProviderRegistryService:{ read:async () => {
                if (drift) current.versionId++;
                return source;
            } }
        });
        const preview = () => controller.previewDraftImage({ ...subject,
            httpRequest:{ params:{mediaCode:'image'}, query:{formatCode:'thumbnail'} } });
        const result = await preview();
        assert.equal(result.cacheControl, 'no-store');
        assert.equal(raster.inspect(result.buffer, 1024).width, 1);
        drift = true;
        await assert.rejects(preview(), /refused/);
    } finally { global.CONFIG = initial; global.FACADE = oldFacade; }
});

test('notice resolution requires a unique active schema and never manufactures reusable rights', () => {
    const utils = require('../src/utils/utils');
    const initial = global.NODICS;
    try {
        const modules = { cms:{ rawSchema:{ cmsComponent:{ model:true } } } };
        global.NODICS = { getModules:() => modules };
        const asset = { ownerReference:'hero', ownerType:'CMS_COMPONENT' };
        assert.equal(utils.mediaNoticeOwner(asset), 'cms');
        modules.duplicate = modules.cms;
        assert.equal(utils.mediaNoticeOwner(asset), undefined);
        assert.equal(asset.reusable, undefined);
        assert.equal(utils.mediaNoticeOwner({ ...asset, ownerType:'APPLICATION' }), undefined);
    } finally { global.NODICS = initial; }
});
