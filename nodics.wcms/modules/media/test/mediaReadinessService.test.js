/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module media/test/mediaReadinessService
 * @description Validates Media-owned object, physical artifact, reference, and cleanup readiness
 *   diagnostics.
 * @layer test
 * @owner media
 * @override Extend the media test fixtures and expectations when this owner contract changes.
 */
const assert = require('assert');
const service = require('../src/service/defaultMediaOperationalReadinessService');

global.SERVICE = {
    DefaultMediaService: { get: () => Promise.resolve({ result: [
        { code: 'ready-image', providerCode: 'local', storageKey: 'product/ready.png', mimeType: 'image/png',
            ownerType: 'PRODUCT_IMAGE', ownerReference: 'sku-1', status: 'READY' },
        { code: 'missing-blob', providerCode: 'local', mimeType: 'image/png',
            ownerType: 'PRODUCT_IMAGE', ownerReference: 'sku-2', status: 'READY' },
        { code: 'incomplete-metadata', storageKey: 'draft/item.png', status: 'READY' },
    ] }) },
    DefaultMediaReferenceService: { get: () => Promise.resolve({ result: [
        { code: 'ref-ready', mediaCode: 'ready-image', status: 'ACTIVE', evidence: { licenseExpiresAt: '2000-01-01T00:00:00Z' } },
        { code: 'ref-missing', mediaCode: 'missing-media', status: 'ACTIVE' },
        { code: 'ref-inactive', mediaCode: 'ready-image', status: 'INACTIVE' },
    ] }) },
    DefaultMediaCleanupLifecycleService: { previewCandidates: () => Promise.resolve({
        previewOnly: true, saved: 0, status: 'MEDIA_CLEANUP_PREVIEW_COMPLETE', candidates: 1,
        records: [{ code: 'cleanup-1', mediaCode: 'old-image' }],
    }) },
};

(async function () {
    let readiness = await service.readiness({ tenant: 'default', authData: { tokenType: 'service' } });
    assert.strictEqual(readiness.contractVersion, 1);
    assert.strictEqual(readiness.businessStatus, 'NEEDS_ATTENTION');
    assert.strictEqual(readiness.summary.providerAvailable, true);
    assert.strictEqual(readiness.summary.mediaCount, 3);
    assert.strictEqual(readiness.summary.incompleteMetadataCount, 1);
    assert.strictEqual(readiness.summary.missingPhysicalCount, 1);
    assert.strictEqual(readiness.summary.referenceCount, 3);
    assert.deepStrictEqual(readiness.blockers.find(row => row.code === 'MEDIA_REFERENCE_LICENSE_REVIEW_REQUIRED')
        .targetIdentifiers, { referenceCodes: ['ref-ready'] });
    assert.strictEqual(readiness.summary.brokenReferenceCount, 2);
    assert.strictEqual(readiness.summary.cleanupCandidateCount, 1);
    assert(readiness.blockers.some(blocker => blocker.code === 'MEDIA_OBJECT_METADATA_INCOMPLETE'
        && blocker.repair.operation === 'media.repairObjects'));
    assert(readiness.blockers.some(blocker => blocker.code === 'MEDIA_PHYSICAL_ARTIFACT_MISSING'
        && blocker.repair.operation === 'media.reconcilePhysicalArtifacts'));
    assert(readiness.blockers.some(blocker => blocker.code === 'MEDIA_REFERENCE_BROKEN'
        && blocker.repair.operation === 'media.reconcileReferences'));
    assert(readiness.blockers.some(blocker => blocker.code === 'MEDIA_CLEANUP_REVIEW_REQUIRED'
        && blocker.repair.operation === 'media.cleanup.reviewCandidates'));
    assert(readiness.blockers.every(blocker => blocker.repair?.available !== true));
    const plans = readiness.blockers.map(row => row.repair?.plan).filter(Boolean);
    assert.strictEqual(plans.length, 4);
    assert(plans.every(plan => plan.previewOnly && !plan.executionAllowed && !plan.saved && plan.complete));
    assert(!JSON.stringify(plans).includes('draft/item.png'));
    assert.strictEqual(service.reviewPlan({repair: {action: 'RECONCILE_MEDIA_REFERENCES'}},
        [{code: 'one'}, {code: 'one'}]).complete, false);
    assert.strictEqual(readiness.summary.unverifiedPhysicalCount, 2);
    const bytes = Buffer.from('verified');
    const row = { code: 'image', providerCode: 'local', storageKey: 'private', mimeType: 'image/png',
        ownerType: 'PRODUCT_IMAGE', status: 'READY', access: 'PUBLIC', versionId: 0, sizeBytes: bytes.length,
        checksumAlgorithm: 'sha256', checksum: require('node:crypto').createHash('sha256').update(bytes).digest('hex') };
    const request = { tenant: 'default', authData: { tokenType: 'service' } };
    SERVICE.DefaultMediaService.get = async () => ({ result: [row] });
    SERVICE.DefaultMediaReferenceService.get = async () => ({ result: [{ code: 'ref', mediaSetCode: 'gallery' }] });
    SERVICE.DefaultMediaCleanupLifecycleService.previewCandidates = async () => ({ candidates: 0 });
    const unconfirmed = await service.readiness(request);
    assert.equal(unconfirmed.summary.cleanupProviderAvailable, false);
    assert.ok(unconfirmed.blockers.some(item => item.code === 'MEDIA_CLEANUP_PREVIEW_UNCONFIRMED'));
    SERVICE.DefaultMediaCleanupLifecycleService.previewCandidates = async () => ({
        previewOnly: true, saved: 0, status: 'MEDIA_CLEANUP_PREVIEW_COMPLETE', candidates: 0, records: [],
    });
    SERVICE.DefaultMediaRetainedPublicationService = {
        ...require('../src/service/publication/defaultMediaRetainedPublicationService'),
        policy: () => ({ maximumAssetBytes: 128, maximumTotalBytes: bytes.length }),
    };
    SERVICE.DefaultMediaStorageProviderRegistryService = { read: async input => {
        assert.strictEqual(input.authData, request.authData);
        assert.strictEqual(input.maximumBytes, bytes.length);
        return bytes;
    } };
    assert.strictEqual((await service.readiness(request)).summary.brokenReferenceCount, 1);
    SERVICE.DefaultMediaReferenceLookupService = { loadReference: async () => ({ code: 'gallery', status: 'ACTIVE' }) };
    SERVICE.DefaultMediaSetEntryService = { get: async () => ({ result: [{ mediaSetCode: 'gallery', mediaCode: 'image', status: 'ACTIVE' }] }) };
    assert.strictEqual((await service.readiness(request)).businessStatus, 'READY');
    SERVICE.DefaultMediaService.get = async () => ({ result: [row, { ...row, code: 'other' }] });
    assert.strictEqual((await service.readiness(request)).summary.unverifiedPhysicalCount, 1);
    SERVICE.DefaultMediaService.get = async () => ({ result: [row] });
    SERVICE.DefaultMediaStorageProviderRegistryService.read = async () => Buffer.from('mismatch');
    assert.strictEqual((await service.readiness(request)).summary.unverifiedPhysicalCount, 1);
    delete row.storageKey;
    row.url = 'https://example.invalid/image';
    assert.strictEqual((await service.readiness(request)).summary.missingPhysicalCount, 1);
    SERVICE.DefaultMediaService.get = async () => ({ count: 2, result: [row] });
    assert.strictEqual((await service.readiness(request)).summary.providerAvailable, false);
    console.log('media readiness service contract validated');
})().catch(error => { console.error(error); process.exit(1); });
