/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const mediaPolicy = require('../../utils/utils');

/**
 * @module media/service/storage/DefaultMediaLifecycleCoordinationService
 * @description Lets an owning capability bind retention and legal-hold policy while media alone mutates storage lifecycle.
 * @layer service
 * @owner media
 * @override Storage providers may replace deletion mechanics while retaining purpose, hold, optimistic version, and safe result contracts.
 */
module.exports = {
    /** Completes initialization without opening an additional resource. */
    init: function () { return Promise.resolve(true); },
    /** Completes post-initialization after dependencies are available. */
    postInit: function () { return Promise.resolve(true); },
    /** Returns the available record collection from the owning persistence result without mutating it. */
    records: function (value) { return value && Array.isArray(value.result) ? value.result : []; },
    /** Resolves installed metadata mode; policy opt-in cannot silently use an unmigrated model. */
    isVersioned: function (request) {
        const models = typeof NODICS !== 'undefined' && typeof NODICS.getModels === 'function' && NODICS.getModels('media', request.tenant);
        const name = typeof UTILS !== 'undefined' && typeof UTILS.createModelName === 'function' && UTILS.createModelName('media');
        const model = models && name && models[name];
        const owner = typeof NODICS !== 'undefined' && NODICS.getModule?.('media');
        const effective = owner?.rawSchema?.media || model?.rawSchema;
        if (model && model.versioned === true) {
            if (!model.rawSchema || model.rawSchema.versionedReadMode !== 'CURRENT') throw this.error('ERR_MED_00014', 'Media writers require CURRENT versioned metadata');
            return true;
        }
        if (effective?.isVersionedEnabled === true || effective?.versioned === true) {
            throw this.error('ERR_MED_00014', 'Installed Media versioned metadata is unavailable');
        }
        if (owner && (!effective || !model)) {
            throw this.error('ERR_MED_00014', 'Installed Media metadata is unavailable');
        }
        return false;
    },
    /** Uses generated immutable updates and verifies the exact successor without bypassing cache/event ownership. */
    updateMetadata: async function (request, media, patch) {
        if (!this.isVersioned(request)) return SERVICE.DefaultMediaService.update({ tenant: request.tenant, authData: request.authData,
            query: { code: media.code, version: media.version }, model: { $set: patch } });
        if (!Number.isSafeInteger(media.versionId) || media.versionId < 0 || media.versionId === Number.MAX_SAFE_INTEGER ||
            (request.versionId !== undefined && request.versionId !== media.versionId)) throw this.error('ERR_MED_00014', 'Media metadata version conflict');
        const fields = Object.fromEntries(Object.entries(patch).filter(([, value]) => value !== undefined));
        if (Object.keys(fields).some(key => key.startsWith('$') || ['_id', 'code', 'versionId'].includes(key))) throw this.error('ERR_MED_00014', 'Invalid Media metadata update');
        await SERVICE.DefaultMediaService.update({ tenant: request.tenant, authData: request.authData,
            query: { code: media.code, versionId: media.versionId }, model: fields });
        const rows = this.records(await SERVICE.DefaultMediaService.get({ tenant: request.tenant, authData: request.authData,
            query: { code: media.code, versionId: media.versionId + 1 }, searchOptions: { pageSize: 2, pageNumber: 1 } }));
        const equal = require('lodash').isEqual;
        if (rows.length !== 1 || rows[0].code !== media.code || rows[0].versionId !== media.versionId + 1 ||
            Object.entries(fields).some(([key, value]) => !equal(rows[0][key], value))) throw this.error('ERR_MED_00014', 'Media successor was not acknowledged');
        return rows[0];
    },
    /** Keeps physical history/retained cleanup closed until a reference-aware purge is qualified. */
    assertPhysicalCleanup: async function (request) {
        const media = typeof CONFIG !== 'undefined' && CONFIG.get('media') || {};
        const owner = SERVICE.DefaultMediaRetainedPublicationService;
        let retained = media.publication?.versionProviderEnabled === true;
        if (!retained) {
            try { retained = await mediaPolicy.mediaRetainedPublicationEnabled(request, media.publication, owner); }
            catch (_) { retained = true; }
        }
        if (retained || this.isVersioned(request)) {
            throw this.error('ERR_MED_00019', 'Physical cleanup is disabled for versioned or retained Media');
        }
    },

    /**

     * Loads the module artifact within the media-owned layered contract.

     *

     * @param {*} request Value defined by the surrounding Nodics operation contract.

     * @returns {*} The synchronous value or Promise produced by the implementation.

     * @throws Propagates validation, authorization, persistence, or delegated service failures.

     * @override Later project or customer modules may override this exported extension point.

     */

    load: async function (request) {
        const rows = this.records(await SERVICE.DefaultMediaService.get({ tenant: request.tenant, authData: request.authData, query: { code: request.mediaCode }, searchOptions: { pageSize: 2, pageNumber: 1 } }));
        if (rows.length !== 1) throw this.error('ERR_MED_00001', 'The scoped media item was not found.');
        return rows[0];
    },

    /** Loads one governed media reference by code. */
    loadReference: async function (request) {
        const rows = this.records(await SERVICE.DefaultMediaReferenceService.get({ tenant: request.tenant, authData: request.authData, query: { code: request.referenceCode }, searchOptions: { pageSize: 2, pageNumber: 1 } }));
        if (rows.length !== 1) throw this.error('ERR_MED_00001', 'The scoped media reference was not found.');
        return rows[0];
    },

    /** Ensures replacement media has backend-calculated checksum evidence before approval. */
    assertChecksumEvidence: function (media, request) {
        if (typeof media.checksum !== 'string' || !media.checksum.trim()) {
            throw this.error('ERR_MED_00020', 'Media checksum evidence is required.');
        }
        if ((request.checksum !== undefined && request.checksum !== media.checksum) ||
            (request.checksumAlgorithm !== undefined && request.checksumAlgorithm !== mediaPolicy.mediaUploadChecksum(media))) {
            throw this.error('ERR_MED_00020', 'Media checksum evidence does not match the stored asset.');
        }
        return media.checksum;
    },

    /** Approves rights and target usage without activating the reference. */
    approveReference: async function (request) {
        const reference = await this.loadReference(request);
        const media = await this.load(Object.assign({}, request, { mediaCode: request.mediaCode || reference.mediaCode }));
        const checksum = this.assertChecksumEvidence(media, request);
        const evidence = Object.assign({}, reference.evidence || {}, {
            rightsStatus: 'APPROVED',
            approvalStatus: 'APPROVED',
            approvedReferenceSiteAsset: false,
            productionUseAllowed: false,
            checksum: checksum,
            checksumAlgorithm: mediaPolicy.mediaUploadChecksum(media),
            sourceSystem: request.sourceSystem,
            licenseType: request.licenseType,
            assetOwner: request.assetOwner,
            reviewer: request.reviewer,
            approvalTimestamp: request.approvalTimestamp || request.now || new Date().toISOString(),
            targetType: request.targetType || reference.relationType,
            targetCode: request.targetCode || reference.ownerCode,
            usageScope: request.usageScope || 'TARGET_ONLY'
        });
        const model = Object.assign({}, reference, { mediaCode: media.code, status: 'INACTIVE', evidence });
        await SERVICE.DefaultMediaReferenceService.update({ tenant: request.tenant, authData: request.authData, query: { code: reference.code }, model });
        return { referenceCode: reference.code, mediaCode: media.code, approved: true, activated: false, evidence };
    },

    /** Activates an already approved media reference for the target usage. */
    activateReference: async function (request) {
        const reference = await this.loadReference(request);
        const evidence = Object.assign({}, reference.evidence || {});
        if (evidence.approvalStatus !== 'APPROVED' || !evidence.checksum) throw this.error('ERR_MED_00020', 'Approved checksum evidence is required before activation.');
        const media = await this.load({ ...request, mediaCode: reference.mediaCode });
        this.assertChecksumEvidence(media, evidence);
        const nextEvidence = Object.assign({}, evidence, {
            productionUseAllowed: true,
            activationRevision: request.activationRevision || String(Number(reference.revision || reference.version || 0) + 1),
            activatedBy: request.activatedBy || request.reviewer,
            activatedAt: request.activatedAt || request.now || new Date().toISOString()
        });
        const model = Object.assign({}, reference, { status: 'ACTIVE', evidence: nextEvidence });
        await SERVICE.DefaultMediaReferenceService.update({ tenant: request.tenant, authData: request.authData, query: { code: reference.code }, model });
        return { referenceCode: reference.code, mediaCode: reference.mediaCode, approved: true, activated: true, evidence: nextEvidence };
    },

    /** Deactivates a reference while retaining previous approval and rollback evidence. */
    deactivateReference: async function (request) {
        const reference = await this.loadReference(request);
        const evidence = Object.assign({}, reference.evidence || {}, {
            productionUseAllowed: false,
            deactivationReason: request.reasonCode || 'DEACTIVATION_REQUESTED',
            deactivatedBy: request.deactivatedBy || request.reviewer,
            deactivatedAt: request.deactivatedAt || request.now || new Date().toISOString(),
            recoveryNote: request.recoveryNote
        });
        const model = Object.assign({}, reference, { status: 'INACTIVE', evidence });
        await SERVICE.DefaultMediaReferenceService.update({ tenant: request.tenant, authData: request.authData, query: { code: reference.code }, model });
        return { referenceCode: reference.code, mediaCode: reference.mediaCode, deactivated: true, evidence };
    },

    /**

     * Executes the bind operation within the media-owned layered contract.

     *

     * @param {*} request Value defined by the surrounding Nodics operation contract.

     * @returns {*} The synchronous value or Promise produced by the implementation.

     * @throws Propagates validation, authorization, persistence, or delegated service failures.

     * @override Later project or customer modules may override this exported extension point.

     */

    bind: async function (request) {
        const media = await this.load(request);
        if (media.businessPurpose && media.businessPurpose !== request.businessPurpose) throw this.error('ERR_MED_00001', 'Media purpose cannot be rebound.');
        if (media.ownerReference && media.ownerReference !== request.ownerReference && media.reusable !== true) throw this.error('ERR_MED_00001', 'Media owner cannot be rebound.');
        await this.updateMetadata(request, media, { businessPurpose: request.businessPurpose, ownerType: request.ownerType, ownerReference: request.ownerReference, reusable: request.reusable === true, retentionUntil: request.retentionUntil, legalHold: request.legalHold === true, version: Number(media.version || 0) + 1 });
        return { mediaCode: media.code, businessPurpose: request.businessPurpose, retentionUntil: request.retentionUntil, legalHold: request.legalHold === true };
    },

    /**

     * Executes the set legal hold operation within the media-owned layered contract.

     *

     * @param {*} request Value defined by the surrounding Nodics operation contract.

     * @returns {*} The synchronous value or Promise produced by the implementation.

     * @throws Propagates validation, authorization, persistence, or delegated service failures.

     * @override Later project or customer modules may override this exported extension point.

     */

    setLegalHold: async function (request) {
        const media = await this.load(request);
        await this.updateMetadata(request, media, { legalHold: request.legalHold === true, version: Number(media.version || 0) + 1 });
        return { mediaCode: media.code, legalHold: request.legalHold === true };
    },

    /**

     * Deletes expired within the media-owned layered contract.

     *

     * @param {*} request Value defined by the surrounding Nodics operation contract.

     * @returns {*} The synchronous value or Promise produced by the implementation.

     * @throws Propagates validation, authorization, persistence, or delegated service failures.

     * @override Later project or customer modules may override this exported extension point.

     */

    deleteExpired: async function (request) {
        await this.assertPhysicalCleanup(request);
        const media = await this.load(request);
        if (media.legalHold === true || request.legalHold === true) throw this.error('ERR_MED_00019', 'Media deletion is blocked by legal hold.');
        const now = request.now === undefined ? Date.now() : mediaPolicy.mediaTimestamp(request.now);
        const elapsed = mediaPolicy.mediaTimestamp(media.retentionUntil) <= now;
        if (!elapsed) throw this.error('ERR_MED_00019', 'Media retention has not elapsed.');
        if (media.status === 'DELETED') return { mediaCode: media.code, deleted: true, idempotent: true };
        await SERVICE.DefaultMediaStorageProviderRegistryService.remove({ tenant: request.tenant, authData: request.authData, providerCode: media.providerCode, storageKey: media.storageKey });
        await SERVICE.DefaultMediaService.update({ tenant: request.tenant, authData: request.authData, query: { code: media.code, version: media.version }, model: { $set: { status: 'DELETED', storageKey: 'deleted', relativePath: undefined, fullPath: undefined, url: undefined, accessUrl: undefined, version: Number(media.version || 0) + 1 } } });
        return { mediaCode: media.code, deleted: true, idempotent: false };
    },

    /**

     * Executes the error operation within the media-owned layered contract.

     *

     * @param {*} code Value defined by the surrounding Nodics operation contract.

     * @param {*} message Value defined by the surrounding Nodics operation contract.

     * @returns {*} The synchronous value or Promise produced by the implementation.

     * @throws Propagates validation, authorization, persistence, or delegated service failures.

     * @override Later project or customer modules may override this exported extension point.

     */

    error: function (code, message) { const error = new Error(message); error.code = code; return error; }
};
