/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module media/test/mediaLifecycleCoordinationContract.test
 * @description Exercises Media lifecycle coordination across its registered operation owners.
 * @layer test
 * @owner media
 * @override Extend the media test fixtures and expectations when this owner contract changes.
 */

const assert = require('assert');
const service = require('../src/service/storage/defaultMediaLifecycleCoordinationService');
describe('media lifecycle coordination contract', function () {
    const authData = { tenant: 't1', entCode: 'shop', tokenType: 'access', principalType: 'human', loginId: 'signed-reviewer' };
    let media; let reference; let removed; let updates; let referenceUpdates;
    const receipt = () => ({ code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } });
    beforeEach(function () { removed = 0; updates = []; referenceUpdates = []; media = { code: 'media-1', enterpriseCode: 'shop', providerCode: 'local', storageKey: 'safe/key', businessPurpose: 'kycDocuments', ownerReference: 'subject-1', reusable: false, retentionUntil: new Date(Date.now() - 1000), legalHold: false, checksum: 'sha256-media-1', checksumAlgorithm: 'sha256', status: 'READY', version: 2 }; reference = { code: 'ref-1', ownerModule: 'cms', ownerSchema: 'cmsComponent', ownerCode: 'homeHero', mediaCode: 'media-1', relationType: 'CMS_ASSET', position: 0, status: 'INACTIVE', evidence: { rightsStatus: 'REPLACEMENT_REQUIRED', approvalStatus: 'PENDING_ASSET_INTAKE' }, version: 1 }; global.SERVICE = {
        DefaultMediaLibraryService: require('../src/service/defaultMediaLibraryService'),
        DefaultSecuredRequestPipelineService: {
            getGrantedPermissions: () => ['media.reference.lifecycle.manage'],
            isPermissionGranted: (permission, grants) => grants.includes(permission)
        },
        DefaultMediaCleanupLifecycleService: require('../src/service/storage/defaultMediaCleanupLifecycleService'),
        DefaultMediaSetEntryService: { get: async () => ({ result: [] }) },
        DefaultMediaService: { get: async () => ({ result: [media] }), update: async input => { updates.push(input); return receipt(); } }, DefaultMediaReferenceService: { get: async ({ query }) => ({ result: query.status && query.status !== reference.status ? [] : [reference] }), update: async input => { referenceUpdates.push(input); reference = { ...reference, ...input.model }; return receipt(); } }, DefaultMediaStorageProviderRegistryService: { remove: async () => { removed += 1; return { removed: true }; } } }; });
    it('binds immutable purpose and scoped retention metadata', async function () { const result = await service.bind({ tenant: 't1', mediaCode: 'media-1', businessPurpose: 'kycDocuments', ownerType: 'KYC_SUBJECT', ownerReference: 'subject-1', retentionUntil: new Date(), legalHold: false }); assert.strictEqual(result.mediaCode, 'media-1'); assert.strictEqual(updates[0].query.version, 2); });
    it('blocks held deletion and deletes elapsed storage through media', async function () { media.legalHold = true; await assert.rejects(() => service.deleteExpired({ tenant: 't1', mediaCode: 'media-1' }), error => error.code === 'ERR_MED_00019'); media.legalHold = false; const result = await service.deleteExpired({ tenant: 't1', mediaCode: 'media-1' }); assert.strictEqual(result.deleted, true); assert.strictEqual(removed, 1); assert.strictEqual(updates[0].model.$set.status, 'DELETED'); });
    it('requires positive evidence that retention elapsed before changing storage or metadata', async function () {
        const at = '2026-01-01T00:00:00.000Z';
        for (const [until, now] of [[null, at], ['invalid', at], [false, at], [at, null], [at, 'invalid'], [at, 0]]) {
            media.retentionUntil = until;
            await assert.rejects(service.deleteExpired({ tenant: 't1', mediaCode: media.code, now }), { code: 'ERR_MED_00019' });
        }
        assert.strictEqual(removed, 0);
        assert.deepStrictEqual(updates, []);
        media.retentionUntil = new Date(at);
        assert.strictEqual((await service.deleteExpired({ tenant: 't1', mediaCode: media.code, now: at })).deleted, true);
        assert.strictEqual(removed, 1);
    });
    it('approves activates and deactivates media references with rights and rollback evidence', async function () {
        const approved = await service.approveReference({ authData, tenant: 't1', referenceCode: 'ref-1', reviewer: 'reviewer-1', sourceSystem: 'asset-intake', licenseType: 'NODICS_OWNED', assetOwner: 'Nodics', usageScope: 'CONTENT_BANNER', now: '2026-08-15T00:00:00.000Z' });
        assert.strictEqual(approved.approved, true);
        assert.strictEqual(approved.activated, false);
        assert.strictEqual(referenceUpdates[0].model.status, 'INACTIVE');
        assert.strictEqual(referenceUpdates[0].model.evidence.approvalStatus, 'APPROVED');
        assert.strictEqual(referenceUpdates[0].model.evidence.checksum, 'sha256-media-1');
        const activated = await service.activateReference({ authData, tenant: 't1', referenceCode: 'ref-1', activatedBy: 'operator-1', activationRevision: '2', now: '2026-08-15T00:01:00.000Z' });
        assert.strictEqual(activated.activated, true);
        assert.strictEqual(referenceUpdates[1].model.status, 'ACTIVE');
        assert.strictEqual(referenceUpdates[1].model.evidence.productionUseAllowed, true);
        assert.strictEqual(referenceUpdates[1].model.evidence.activationRevision, '2');
        const deactivated = await service.deactivateReference({ authData, tenant: 't1', referenceCode: 'ref-1', reasonCode: 'INCORRECT_ASSET', recoveryNote: 'Restore previous banner', now: '2026-08-15T00:02:00.000Z' });
        assert.strictEqual(deactivated.deactivated, true);
        assert.strictEqual(referenceUpdates[2].model.status, 'INACTIVE');
        assert.strictEqual(referenceUpdates[2].model.evidence.productionUseAllowed, false);
        assert.strictEqual(referenceUpdates[2].model.evidence.deactivationReason, 'INCORRECT_ASSET');
        assert.strictEqual(referenceUpdates[2].model.evidence.recoveryNote, 'Restore previous banner');
    });
    it('rechecks the owner of the asset at both steps without blocking withdrawal', async function () {
        const input = { tenant: 't1', referenceCode: reference.code, authData };
        const denied = { code: 'ERR_MED_00020' };
        media.enterpriseCode = 'another';
        await assert.rejects(service.approveReference(input), denied);
        delete media.enterpriseCode;
        media.access = 'PRIVATE';
        await assert.rejects(service.approveReference(input), denied);
        assert.equal(referenceUpdates.length, 0);
        media.access = 'PUBLIC';
        await service.approveReference(input);
        media.enterpriseCode = 'another';
        await assert.rejects(service.activateReference(input), denied);
        assert.equal(referenceUpdates.length, 1);
        media.enterpriseCode = 'shop';
        await service.activateReference(input);
        media.enterpriseCode = 'another';
        await service.deactivateReference(input);
        assert.equal(reference.status, 'INACTIVE');
        assert.equal(reference.evidence.productionUseAllowed, false);
    });
    it('takes the reviewer, time and exact target from the owner and preserves retirement', async function () {
        const input = { tenant: 't1', referenceCode: reference.code, authData, reviewer: 'body',
            activatedBy: 'body', approvalTimestamp: '1990-01-01T00:00:00Z', activationRevision: '999' };
        const denied = { code: 'ERR_MED_00020' };
        await assert.rejects(service.approveReference({ ...input, authData: undefined }), denied);
        await assert.rejects(service.approveReference({ ...input, targetCode: 'another' }), denied);
        reference.enterpriseCode = 'other';
        await assert.rejects(service.approveReference(input), denied);
        reference.enterpriseCode = 'shop';
        const approval = await service.approveReference(input);
        assert.equal(approval.evidence.reviewer, authData.loginId);
        assert.notEqual(approval.evidence.approvalTimestamp, input.approvalTimestamp);
        assert.equal(approval.evidence.targetCode, reference.ownerCode);
        reference.ownerCode = 'different';
        await assert.rejects(service.activateReference(input), denied);
        reference.ownerCode = approval.evidence.targetCode;
        const activation = await service.activateReference(input);
        assert.equal(activation.evidence.activatedBy, authData.loginId);
        assert.equal(activation.evidence.activationRevision, '2');
        reference.status = 'RETIRED';
        await assert.rejects(service.deactivateReference(input), denied);
        await assert.rejects(service.approveReference(input), denied);
        assert.equal(referenceUpdates.length, 2);
    });
    it('uses the stored digest and algorithm as the evidence for reference approval', async function () {
        const request = { authData, tenant: 't1', referenceCode: reference.code, reviewer: 'reviewer-1' };
        const stale = error => error.code === 'ERR_MED_00020';
        await assert.rejects(service.approveReference({ ...request, checksum: 'previous-version' }), stale);
        await assert.rejects(service.approveReference({ ...request, checksumAlgorithm: 'sha512' }), stale);
        const digest = media.checksum;
        media.checksum = undefined;
        await assert.rejects(service.approveReference({ ...request, checksum: digest }), stale);
        assert.strictEqual(referenceUpdates.length, 0);
        media.checksum = digest;
        const approved = await service.approveReference({ ...request, checksum: digest, checksumAlgorithm: 'sha256' });
        assert.strictEqual(approved.evidence.checksum, digest);
        assert.strictEqual(approved.evidence.checksumAlgorithm, 'sha256');
    });

    it('keeps the licence end across review and requires explicit renewal before activation', async function () {
        const request = { authData, tenant: 't1', referenceCode: reference.code, now: '1990-01-01T00:00:00Z' };
        const expired = '2000-01-01T00:00:00Z';
        const future = '2099-03-01T00:00:00.000Z';
        for (const licenseExpiresAt of [null, false, '', expired, '2099-02-31T12:00:00Z', '2099-03-01'])
            await assert.rejects(service.approveReference({ ...request, licenseExpiresAt }), { code: 'ERR_MED_00020' });
        assert.equal(referenceUpdates.length, 0);
        await service.approveReference({ ...request, licenseExpiresAt: future });
        assert.equal((await service.approveReference(request)).evidence.licenseExpiresAt, future);
        reference.evidence.licenseExpiresAt = expired;
        await assert.rejects(service.activateReference({ ...request, licenseExpiresAt: future }), { code: 'ERR_MED_00020' });
        await assert.rejects(service.approveReference(request), { code: 'ERR_MED_00020' });
        assert.equal(referenceUpdates.length, 2);
        await service.approveReference({ ...request, licenseExpiresAt: '2099-03-01T00:00:00Z' });
        assert.equal((await service.activateReference(request)).activated, true);
    });

    it('requires fresh approval if asset bytes change before activation', async function () {
        const request = { authData, tenant: 't1', referenceCode: reference.code };
        await service.approveReference({ ...request, reviewer: 'reviewer-1' });
        media.checksum = 'replacement-version';
        await assert.rejects(service.activateReference(request), error => error.code === 'ERR_MED_00020');
        assert.strictEqual(referenceUpdates.length, 1);
        assert.strictEqual(reference.status, 'INACTIVE');
        const reviewed = await service.approveReference({ ...request, reviewer: 'reviewer-2' });
        assert.strictEqual(reviewed.evidence.checksum, media.checksum);
        assert.strictEqual((await service.activateReference(request)).activated, true);
    });

    it('blocks media reference activation until approval has checksum evidence', async function () {
        reference.evidence = { approvalStatus: 'PENDING_ASSET_INTAKE' };
        await assert.rejects(() => service.activateReference({ authData, tenant: 't1', referenceCode: 'ref-1' }), error => error.code === 'ERR_MED_00020');
        media.checksum = undefined;
        await assert.rejects(() => service.approveReference({ authData, tenant: 't1', referenceCode: 'ref-1', reviewer: 'reviewer-1' }), error => error.code === 'ERR_MED_00020');
    });
    it('keeps a hold on rebind and requires an explicit confirmed release', async function () {
        const request = { tenant: 't1', mediaCode: media.code };
        media.legalHold = true;
        const result = await service.bind({ ...request, ownerReference: media.ownerReference,
            businessPurpose: media.businessPurpose, legalHold: false });
        assert.strictEqual(result.legalHold, true);
        assert.strictEqual(updates[0].model.$set.legalHold, true);
        assert.strictEqual(updates[0].model.$set.retentionUntil, media.retentionUntil);
        await assert.rejects(service.setLegalHold(request), { code: 'ERR_MED_00019' });
        SERVICE.DefaultMediaService.update = async () => ({ success: false });
        await assert.rejects(service.setLegalHold({ ...request, legalHold: false }), { code: 'ERR_MED_00014' });
    });

    it('holds referenced assets and rechecks a late hold before removing bytes', async function () {
        const request = { tenant: 't1', mediaCode: media.code };
        reference.status = 'ACTIVE';
        await assert.rejects(service.deleteExpired(request), { code: 'ERR_MED_00019' });
        reference.status = 'INACTIVE';
        SERVICE.DefaultMediaSetEntryService.get = async ({ query }) => {
            assert.strictEqual(query.mediaCode, media.code);
            return { result: [{ code: 'gallery' }] };
        };
        await assert.rejects(service.deleteExpired(request), { code: 'ERR_MED_00019' });
        SERVICE.DefaultMediaSetEntryService.get = async () => {
            media = { ...media, legalHold: true };
            return { result: [] };
        };
        await assert.rejects(service.deleteExpired(request), { code: 'ERR_MED_00019' });
        assert.strictEqual(removed, 0);
        assert.strictEqual(updates.length, 0);
    });

    it('does not accelerate retention or follow a changed asset during a reference scan', async function () {
        const request = { tenant: 't1', mediaCode: media.code };
        media.retentionUntil = new Date(Date.now() + 60000);
        await assert.rejects(service.deleteExpired({ ...request, now: Date.now() + 120000 }), { code: 'ERR_MED_00019' });
        media.retentionUntil = new Date(Date.now() - 1000);
        SERVICE.DefaultMediaSetEntryService.get = async () => {
            media.storageKey = 'other/replacement';
            return { result: [] };
        };
        await assert.rejects(service.deleteExpired(request), { code: 'ERR_MED_00019' });
        assert.equal(removed, 0);
        assert.equal(updates.length, 0);
    });

    it('refuses changed selection, failed provider evidence and missing cleanup acknowledgement', async function () {
        const request = { tenant: 't1', mediaCode: media.code };
        await assert.rejects(service.deleteExpired({ ...request, version: 1 }), { code: 'ERR_MED_00019' });
        assert.strictEqual(removed, 0);
        SERVICE.DefaultMediaStorageProviderRegistryService.remove = async () => ({ success: false, removed: false });
        await assert.rejects(service.deleteExpired(request), { code: 'ERR_MED_00006' });
        assert.strictEqual(updates.length, 0);
        SERVICE.DefaultMediaStorageProviderRegistryService.remove = async () => ({ removed: false });
        SERVICE.DefaultMediaService.update = async () => ({ code: 'SUC_UPD_00000', result: { modifiedCount: 0 } });
        await assert.rejects(service.deleteExpired(request), { code: 'ERR_MED_00019' });
    });

    it('requires an exact reference, guarded write and matching readback', async function () {
        const request = { authData, tenant: 't1', referenceCode: reference.code, reviewer: 'owner' };
        await assert.rejects(service.approveReference({ ...request, referenceCode: 'other' }), { code: 'ERR_MED_00001' });
        SERVICE.DefaultMediaReferenceService.update = async ({ query }) => {
            assert.deepStrictEqual(query.evidence, { $eq: reference.evidence });
            assert.deepStrictEqual(query.status, { $eq: 'INACTIVE' });
            return { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: 0, modifiedCount: 0 } };
        };
        await assert.rejects(service.approveReference(request), { code: 'ERR_MED_00020' });
        SERVICE.DefaultMediaReferenceService.update = async () => receipt();
        await assert.rejects(service.approveReference(request), { code: 'ERR_MED_00020' });
        reference.evidence = { approvalStatus: 'APPROVED', checksum: media.checksum };
        reference.status = 'RETIRED';
        await assert.rejects(service.activateReference(request), { code: 'ERR_MED_00020' });
    });
});
