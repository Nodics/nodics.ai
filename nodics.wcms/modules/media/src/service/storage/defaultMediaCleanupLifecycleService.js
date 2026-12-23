/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const crypto = require('crypto');
const { confirmedGeneratedInsertRow, isConfirmedGeneratedRevisionUpdate } = require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
const mediaPolicy = require('../../utils/utils');

/**
 * @module media/service/storage/DefaultMediaCleanupLifecycleService
 * @description Governs generic media cleanup discovery, passive marking, and approved retention cleanup.
 * @layer service
 * @owner media
 * @override Customers may decorate candidate policy and approval checks while preserving Media-owned physical lifecycle authority.
 */
module.exports = {
    /** Checks one manifest-authoritative retained placement, keeping all retained versions protected from ordinary cleanup. */
    reconcileRetainedPublication: async function (input, request) {
        const owner = SERVICE.DefaultMediaRetainedPublicationService;
        await owner.assertScope(request, 'ONLINE');
        if (!input || typeof input.mediaCode !== 'string' || typeof input.manifestCode !== 'string' ||
            !/^[a-f0-9]{64}$/.test(input.manifestCode)) throw owner.invalid('Exact retained Media identity is required');
        const manifest = await owner.one(SERVICE.DefaultMediaTransferManifestService, { code: input.manifestCode }, request);
        if (!manifest || !manifest.artifacts || !manifest.artifacts.asset || manifest.artifacts.asset.code !== input.mediaCode) {
            throw owner.invalid('Retained Media manifest is unavailable');
        }
        const pointer = await SERVICE.DefaultMediaPublicationTargetService.pointer(input.mediaCode, request);
        let intact = true;
        try { await owner.readBytes(manifest, request); } catch (error) { intact = false; }
        return { manifestCode: manifest.code, mediaCode: input.mediaCode, intact,
            active: !!pointer && pointer.manifestCode === manifest.code,
            protected: true, repaired: false, deleted: false };
    },
    /** Initializes the service. */
    init: function () { return Promise.resolve(true); },
    /** Completes service initialization. */
    postInit: function () { return Promise.resolve(true); },
    /** Confirms the prepared evidence receiver; ordinary caller and schema access checks still apply. */
    providerRead: function (request, model) {
        return model?.moduleName === 'media' && model.schemaName === 'mediaCleanupCandidate';
    },
    /** Projects stored provider failure fields before an authorized generated read or export returns. */
    providerResult: function (request, response, model) {
        return this.providerRead(request, model) && mediaPolicy.mediaProjectFailureRows(response, row => Object.hasOwn(row, 'evidence') ? { ...row, evidence: this.cleanupEvidence(row) } : row);
    },
    /** Returns generated-service records from a Nodics response. */
    items: function (response) { return response && Array.isArray(response.result) ? response.result : []; },
    /** Returns effective media publication or cleanup policy. */
    policy: function (tenant) {
        const cleanup = CONFIG.get('media', tenant)?.cleanup;
        const approval = mediaPolicy.mediaPolicySetting(cleanup, 'cleanup', 'cleanupApprovalRequired');
        if (typeof approval !== 'boolean') throw new CLASSES.NodicsError('ERR_MED_00025', 'Invalid Media cleanup approval policy');
        return {
            scanBatchSize: mediaPolicy.mediaPolicyInteger(cleanup, 'cleanup', 'scanBatchSize'),
            passiveRetentionDays: mediaPolicy.mediaPolicyInteger(cleanup, 'cleanup', 'passiveRetentionDays'),
            cleanupApprovalRequired: approval,
            removableStatuses: mediaPolicy.mediaPolicyList(cleanup, 'cleanup', 'removableStatuses')
        };
    },
    /** Enforces the existing 500-row worker limit for both candidate scans and approved purges. */
    cleanupBatchSize: function (value, policy) {
        const size = value === undefined ? policy.scanBatchSize : value;
        if (!Number.isSafeInteger(size) || size < 1) throw new CLASSES.NodicsError('ERR_MED_00025', 'Invalid Media cleanup batch size');
        return Math.min(size, 500);
    },
    /** Builds a stable cleanup candidate code. */
    recordCode: function (parts) { return crypto.createHash('sha256').update([].concat(parts || []).map(part => String(part || '')).join('|')).digest('hex'); },
    /** Returns a redacted cleanup error code. */
    errorCode: function (error) { return mediaPolicy.mediaFailureEvidence(error, 'MEDIA_CLEANUP_FAILED').failureCode; },
    /** Returns a redacted cleanup error message. */
    errorMessage: function (error) { return mediaPolicy.mediaFailureEvidence(error, 'MEDIA_CLEANUP_FAILED').failureMessage; },
    /** Projects historical candidate diagnostics before an owner update or response, retaining other recovery evidence. */
    cleanupEvidence: function (candidate) {
        const evidence = { ...candidate.evidence };
        if (Object.hasOwn(evidence, 'failureCode') || Object.hasOwn(evidence, 'failureMessage')) {
            Object.assign(evidence, mediaPolicy.mediaFailureEvidence({ code: evidence.failureCode }, 'MEDIA_CLEANUP_FAILED'));
        }
        return evidence;
    },
    /** Accepts an optional exact owner identity for a bounded cleanup operation. */
    exactCleanupScope: function (code) {
        if (code === undefined) return {};
        if (typeof code !== 'string' || !code.trim() || code.length > 256) {
            throw new CLASSES.NodicsError('ERR_MED_00025', 'Cleanup requires an exact Media or candidate code');
        }
        return { code };
    },
    /** Classifies a cleanup candidate from media ownership metadata. */
    artifactClass: function (media) {
        let text = [media && media.folderCode, media && media.ownerType, media && media.businessPurpose].map(value => String(value || '')).join(' ').toLowerCase();
        if (text.includes('product')) return 'PRODUCT_ASSET';
        if (text.includes('cms') || text.includes('content')) return 'CMS_ASSET';
        if (text.includes('documentation') || text.includes('docs')) return 'DOCUMENTATION_ASSET';
        if (text.includes('import')) return 'IMPORT_FILE';
        if (text.includes('export')) return 'EXPORT_FILE';
        if (text.includes('generated')) return 'GENERATED_FILE';
        if (text.includes('customer')) return 'CUSTOMER_UPLOAD';
        if (text.includes('log') || text.includes('operational')) return 'OPERATIONAL_FILE';
        return 'CUSTOM';
    },
    /** Returns the cleanup reason for one media record. */
    reasonFor: function (media, now) {
        let status = String(media && media.status || '');
        if (media && mediaPolicy.mediaTimestamp(media.retentionUntil) <= now.getTime()) return { code: 'RETENTION_EXPIRED', message: 'Media retention boundary has passed and no active reference was found.' };
        if (status === 'RETIRED') return { code: 'RETIRED_MEDIA', message: 'Media is retired and no active reference was found.' };
        if (status === 'EXPIRED') return { code: 'EXPIRED_MEDIA', message: 'Media is expired and no active reference was found.' };
        return { code: 'UNUSED_MEDIA', message: 'No active reference was found for this media item.' };
    },
    /** Returns whether active media references still protect this media record from cleanup. */
    hasActiveReferences: async function (media, request) {
        const cms = SERVICE.DefaultCmsPublicationTargetService;
        if (media?.businessPurpose === 'CMS_PUBLICATION' || media?.ownerType === 'CMS_PUBLICATION_ASSET' ||
            (cms && CONFIG.get('runtimeRole')?.publication === 'ONLINE')) {
            const protectedCodes = await cms?.protectedMediaCodes?.(request);
            if (!(protectedCodes instanceof Set)) throw new CLASSES.NodicsError('ERR_MED_00019', 'CMS reference protection is unavailable');
            if (protectedCodes.has(media.code)) return true;
        }
        for (const owner of [SERVICE.DefaultMediaReferenceService, SERVICE.DefaultMediaSetEntryService]) {
            if (!media?.code || typeof owner?.get !== 'function') {
                throw new CLASSES.NodicsError('ERR_MED_00019', 'Media references could not be verified');
            }
            const response = await owner.get({ tenant: request.tenant, authData: request.authData,
                skipcache: true, options: { skipItemCache: true, recursive: false },
                query: { active: true, mediaCode: media.code, status: 'ACTIVE' }, searchOptions: { pageSize: 1, pageNumber: 1 } });
            const rows = response?.result;
            if (!mediaPolicy.mediaPageConfirmed(response, rows, 1, rows?.length === 0) ||
                (response.totalCount !== undefined && (!Number.isSafeInteger(response.totalCount) ||
                    response.totalCount < rows.length || (!rows.length && response.totalCount !== 0)))) {
                throw new CLASSES.NodicsError('ERR_MED_00019', 'Media references could not be verified');
            }
            if (rows.length) return true;
        }
        return false;
    },
    /** Projects one safe cleanup candidate record. */
    candidateFor: function (media, request, now) {
        let reason = this.reasonFor(media, now);
        let policy = this.policy(request.tenant);
        const ownerModule = mediaPolicy.mediaNoticeOwner(media);
        let detectedAt = now.toISOString();
        let purgeEligibleAt = new Date(now.getTime() + policy.passiveRetentionDays * 86400000).toISOString();
        return { code: this.recordCode([media.code, media.checksum, reason.code]), active: true, mediaCode: media.code, mediaChecksum: media.checksum,
            folderCode: media.folderCode, providerCode: media.providerCode, ownerModule, ownerType: media.ownerType,
            ownerReference: media.ownerReference, artifactClass: this.artifactClass(media), reasonCode: reason.code, reasonMessage: reason.message,
            detectedAt: detectedAt, purgeEligibleAt: purgeEligibleAt,
            status: request.previewOnly ? 'CLEANUP_PREVIEWED' : 'CLEANUP_CANDIDATE',
            evidence: { source: request.source || 'media-cleanup-scan', mediaStatus: media.status,
                retentionUntil: media.retentionUntil, scannedAt: detectedAt,
                notice: { ownerModule, ownerReference: media.ownerReference,
                    reviewFrom: detectedAt, earliestRemoval: purgeEligibleAt,
                    reviewRequired: policy.cleanupApprovalRequired, action: 'REVIEW_REPLACEMENT_OR_RETENTION' } } };
    },
    /** Scans and optionally persists cleanup candidates after current reference checks. */
    scanCandidates: async function (request, publication) {
        if (!SERVICE.DefaultMediaService || typeof SERVICE.DefaultMediaService.get !== 'function') throw new CLASSES.NodicsError('ERR_MED_00025', 'Media service is unavailable for cleanup scanning');
        let policy = this.policy(request.tenant);
        const now = new Date(mediaPolicy.mediaRetentionClock(request.now));
        if (!Number.isFinite(now.getTime())) throw new CLASSES.NodicsError('ERR_MED_00019', 'Invalid Media review clock');
        let batchSize = this.cleanupBatchSize(request.batchSize, policy);
        let mediaResponse = await SERVICE.DefaultMediaService.get({ tenant: request.tenant, authData: request.authData,
            skipcache: true, options: { skipItemCache: true, recursive: false },
            query: { ...this.exactCleanupScope(request.mediaCode), active: true,
                $or: [{ status: { $in: policy.removableStatuses } },
                    { status: { $in: ['READY', 'CONSUMED'] }, retentionUntil: { $lte: now } }] }, searchOptions: { pageNumber: 1, pageSize: batchSize } });
        if (!mediaPolicy.mediaPageConfirmed(mediaResponse, mediaResponse?.result, batchSize)) throw new CLASSES.NodicsError('ERR_MED_00020', 'Media cleanup scan could not be confirmed');
        let mediaItems = mediaResponse.result;
        let result = { scanned: mediaItems.length, candidates: 0, skippedReferenced: 0, saved: 0,
            previewOnly: request.previewOnly === true, records: [], status: request.previewOnly === true ? 'MEDIA_CLEANUP_PREVIEW_COMPLETE' : 'MEDIA_CLEANUP_SCAN_COMPLETE' };
        for (let media of mediaItems) {
            if (!media?.code || (request.mediaCode && media.code !== request.mediaCode) ||
                (media.tenant !== undefined && media.tenant !== request.tenant) ||
                media.active === false || media.status === 'DELETED') {
                throw new CLASSES.NodicsError('ERR_MED_00019', 'Unexpected Media cleanup selection');
            }
            if (publication && (media.businessPurpose !== 'CMS_PUBLICATION' || media.status !== 'READY' ||
                !publication.checksum || !['code', 'checksum', 'version', 'enterpriseCode', 'storageKey', 'providerCode']
                    .every(key => media[key] === publication[key]) ||
                !(mediaPolicy.mediaTimestamp(media.retentionUntil) <= now.getTime()))) {
                throw new CLASSES.NodicsError('ERR_MED_00019', 'Published Media changed during cleanup review');
            }
            if (media.enterpriseCode && media.enterpriseCode !== request.authData?.entCode) continue;
            if (await this.hasActiveReferences(media, request)) { result.skippedReferenced += 1; continue; }
            let candidate = this.candidateFor(media, request, now);
            result.candidates += 1;
            if (request.previewOnly !== true) {
                const owner = SERVICE.DefaultMediaCleanupCandidateService;
                const scope = { tenant: request.tenant, authData: request.authData, transactionContext: request.transactionContext };
                const page = await owner.get({ ...scope, skipcache: true, options: { skipItemCache: true, recursive: false },
                    query: { code: candidate.code }, searchOptions: { pageNumber: 1, pageSize: 2 } });
                if (!mediaPolicy.mediaPageConfirmed(page, page?.result, 1, true))
                    throw new CLASSES.NodicsError('ERR_MED_00027', 'Cleanup candidate could not be verified');
                const saved = page.result[0] ?? confirmedGeneratedInsertRow(await owner.save({ ...scope,
                    options: { insertOnly: true, recursive: false }, model: candidate }));
                if (!saved || (saved.tenant !== undefined && saved.tenant !== request.tenant) ||
                    ['code', 'mediaCode', 'mediaChecksum', 'reasonCode'].some(field => saved[field] !== candidate[field]))
                    throw new CLASSES.NodicsError('ERR_MED_00027', 'The scanned cleanup candidate was not confirmed');
                if (!page.result.length) result.saved += 1;
                candidate = saved;
            }
            result.records.push({ ...candidate, evidence: this.cleanupEvidence(candidate) });
        }
        return result;
    },
    /** Returns cleanup candidates in dry-run mode without persistence. */
    previewCandidates: function (request) { return this.scanCandidates(Object.assign({}, request, { previewOnly: true })); },
    /** Marks one cleanup candidate passive while preserving physical media until approval-gated cleanup. */
    markPassive: async function (request) {
        const operator = SERVICE.DefaultMediaLibraryService;
        if (request.authData?.principalType !== 'human' || typeof request.authData.loginId !== 'string' || !request.authData.loginId.trim() ||
            request.authData.runtimeScope || request.authData.isSystem)
            throw new CLASSES.NodicsError('ERR_MED_00019', 'Media retirement requires a signed employee');
        operator.assertOperator(request, 'media.cleanup.manage');
        if (!SERVICE.DefaultMediaCleanupCandidateService || typeof SERVICE.DefaultMediaCleanupCandidateService.get !== 'function') throw new CLASSES.NodicsError('ERR_MED_00026', 'Media cleanup candidate service is unavailable');
        const code = request.candidateCode || request.code;
        if (typeof code !== 'string' || !code.trim()) throw new CLASSES.NodicsError('ERR_MED_00027', 'Cleanup candidate code is required');
        const page = await SERVICE.DefaultMediaCleanupCandidateService.get({ tenant: request.tenant, authData: request.authData,
            skipcache: true, options: { skipItemCache: true, recursive: false },
            query: { code, active: true }, searchOptions: { pageSize: 2, pageNumber: 1 } });
        const candidate = page?.result?.[0];
        if (!mediaPolicy.mediaPageConfirmed(page, page?.result, 1, true) || candidate?.code !== code || candidate.active !== true ||
            (candidate.tenant !== undefined && candidate.tenant !== request.tenant))
            throw new CLASSES.NodicsError('ERR_MED_00027', 'Media cleanup candidate is unavailable or ambiguous');
        const now = new Date(mediaPolicy.mediaRetentionClock(request.now));
        if (!Number.isFinite(now.getTime()) || !['CLEANUP_CANDIDATE', 'CLEANUP_PREVIEWED', 'PASSIVE_PENDING_APPROVAL', 'PASSIVE'].includes(candidate.status))
            throw new CLASSES.NodicsError('ERR_MED_00027', 'Cleanup candidate is unavailable for retirement');
        const lifecycle = SERVICE.DefaultMediaLifecycleCoordinationService;
        const current = require('lodash').cloneDeep(await lifecycle.load({ ...request, mediaCode: candidate.mediaCode }));
        if ((current.enterpriseCode && current.enterpriseCode !== request.authData.entCode) ||
            !candidate.mediaChecksum || current.checksum !== candidate.mediaChecksum ||
            (candidate.providerCode && candidate.providerCode !== current.providerCode) ||
            (candidate.folderCode && candidate.folderCode !== current.folderCode) ||
            (candidate.ownerReference && candidate.ownerReference !== current.ownerReference) ||
            !['READY', 'CONSUMED', 'EXPIRED', 'RETIRED'].includes(current.status) ||
            current.active === false || await this.hasActiveReferences(current, request))
            throw new CLASSES.NodicsError('ERR_MED_00019', 'Media retirement needs the same unreferenced asset');
        if (!require('lodash').isEqual(current, await lifecycle.load({ ...request, mediaCode: candidate.mediaCode })))
            throw new CLASSES.NodicsError('ERR_MED_00019', 'Media changed during retirement');
        operator.assertOperator(request, 'media.cleanup.manage');
        if (current.status !== 'RETIRED') {
            const changes = { status: 'RETIRED' };
            if (!lifecycle.isVersioned(request)) changes.version = Number(current.version || 0) + 1;
            await lifecycle.updateMetadata(request, current, changes);
        }
        if (candidate.status === 'PASSIVE') return { ...candidate, evidence: this.cleanupEvidence(candidate) };
        const evidence = { ...this.cleanupEvidence(candidate), passiveMarkedAt: now.toISOString(),
            passiveMarkedBy: request.authData.loginId,
            passiveReason: request.reason || candidate.reasonCode };
        return this.transitionCleanup(request, candidate, 'PASSIVE', evidence, now);
    },
    /** Rechecks live eligibility and resolves exact physical locations before a purge. */
    cleanupLocations: async function (candidate, request, expectedStatus = 'RETIRED') {
        const scope = { tenant: request.tenant, authData: request.authData, skipcache: true,
            options: { skipItemCache: true, recursive: false } };
        const mediaResponse = await SERVICE.DefaultMediaService.get({
            ...scope, query: { code: candidate.mediaCode, active: true }, searchOptions: { pageSize: 2, pageNumber: 1 }
        });
        const current = this.items(mediaResponse);
        const media = current[0] && require('lodash').cloneDeep(current[0]);
        if (!mediaPolicy.mediaPageConfirmed(mediaResponse, mediaResponse?.result, 1, true) ||
            current.length !== 1 || media?.code !== candidate.mediaCode || media.active === false ||
            (media.tenant !== undefined && media.tenant !== request.tenant) ||
            !candidate.mediaChecksum || media.checksum !== candidate.mediaChecksum ||
            (candidate.providerCode && candidate.providerCode !== media.providerCode) ||
            (candidate.folderCode && candidate.folderCode !== media.folderCode) ||
            (candidate.ownerReference && candidate.ownerReference !== media.ownerReference) ||
            media.status !== expectedStatus) {
            throw new CLASSES.NodicsError('ERR_MED_00019', 'Cleanup requires the same retired Media revision');
        }
        if ((media.enterpriseCode && media.enterpriseCode !== request.authData?.entCode) ||
            (media.retentionUntil != null && !(mediaPolicy.mediaTimestamp(media.retentionUntil) <= mediaPolicy.mediaRetentionClock(request.now))) ||
            await this.hasActiveReferences(media, request)) {
            throw new CLASSES.NodicsError('ERR_MED_00019', 'Media references are active or unverified');
        }
        const placements = await SERVICE.DefaultMediaPlacementService.get({
            ...scope, query: { active: true, mediaCode: media.code, mediaChecksum: media.checksum },
            searchOptions: { pageSize: 101, pageNumber: 1 }
        });
        if (!mediaPolicy.mediaPageConfirmed(placements, placements?.result, 100, true) ||
            placements.result.some(row => row?.active !== true || row.mediaCode !== media.code ||
                row.mediaChecksum !== media.checksum || (row.tenant !== undefined && row.tenant !== request.tenant))) {
            throw new CLASSES.NodicsError('ERR_MED_00019', 'Media placements are unverified or exceed the cleanup limit');
        }
        const locations = media.providerCode && media.storageKey ? [media, ...placements.result] : placements.result;
        if (!locations.length || locations.some(location => !location.providerCode || !location.storageKey)) {
            throw new CLASSES.NodicsError('ERR_MED_00019', 'No verified Media storage location is available for cleanup');
        }
        const unique = [...new Map(locations.map(({ providerCode, storageKey }) =>
            [JSON.stringify([providerCode, storageKey]), { providerCode, storageKey }])).values()];
        for (const location of unique) await this.assertExclusiveLocation(location, media, request);
        return { locations: unique, media };
    },
    /** Transition one current cleanup candidate. A stale worker cannot overwrite a newer decision or another worker's result. */
    transitionCleanup: async function (request, candidate, status, evidence, passiveMarkedAt) {
        const query = { code: candidate.code, active: true, status: candidate.status,
            mediaCode: candidate.mediaCode, mediaChecksum: candidate.mediaChecksum, purgeEligibleAt: candidate.purgeEligibleAt ?? { $exists: false } };
        for (const key of ['approvedAt', 'approvedBy', 'approvalCode']) {
            query[key] = candidate[key] === undefined ? { $exists: false } : { $eq: candidate[key] };
        }
        if (status === candidate.status || candidate.status === 'CLEANUP_FAILED' || candidate.evidence?.placementReceipts) query.evidence = { $eq: candidate.evidence };
        const model = passiveMarkedAt ? { status, evidence, passiveMarkedAt } : { status, evidence };
        const receipt = await SERVICE.DefaultMediaCleanupCandidateService.update({ tenant: request.tenant, authData: request.authData,
            transactionContext: request.transactionContext, query, model });
        if (!isConfirmedGeneratedRevisionUpdate(receipt))
            throw new CLASSES.NodicsError('ERR_MED_00019', 'Cleanup candidate transition was not confirmed');
        return { ...candidate, ...model };
    },
    /**
     * Resolves a lost metadata acknowledgement only after every removal was confirmed.
     * @param {Object} request Original authorized cleanup.
     * @param {Object} candidate Claimed identity and checksum.
     * @returns {Promise<boolean>} Whether this exact retired revision now reads as deleted.
     */
    confirmDeleted: async function (request, candidate) {
        const response = await SERVICE.DefaultMediaService.get({ tenant: request.tenant, authData: request.authData,
            transactionContext: request.transactionContext, skipcache: true, options: { skipItemCache: true, recursive: false },
            query: { code: candidate.mediaCode, active: true }, searchOptions: { pageSize: 2, pageNumber: 1 } });
        const row = response?.result?.[0];
        return mediaPolicy.mediaPageConfirmed(response, response?.result, 1, true) && row?.code === candidate.mediaCode &&
            (row.tenant === undefined || row.tenant === request.tenant) && row.active === true &&
            row.checksum === candidate.mediaChecksum && row.status === 'DELETED';
    },

    /** Bind a receipt to the exact owner revision and placement without exposing the physical key. */
    removalDigest: function (request,candidate,location) {
        return this.recordCode([JSON.stringify([request.tenant,candidate.code,candidate.mediaCode,candidate.mediaChecksum,
            location.providerCode,location.storageKey])]);
    },
    /** Reconcile only a complete owner deletion. Never reissue storage or metadata effects on this path. */
    reconcileDeleted: async function (request,candidate,now) {
        const evidence = this.cleanupEvidence(candidate);
        const receipts = evidence.placementReceipts;
        if (!request.candidateCode || request.candidateCode !== candidate.code || candidate.status !== 'CLEANUP_FAILED' ||
            !['METADATA_UNCONFIRMED','FINALIZATION_UNCONFIRMED'].includes(evidence.removalPhase) ||
            !Array.isArray(receipts) || !receipts.length || receipts.some(item => !item ||
                typeof item.removed !== 'boolean' || !Number.isFinite(Date.parse(item.confirmedAt))) ||
            evidence.removedPlacements !== receipts.filter(item => item.removed).length ||
            evidence.absentPlacements !== receipts.length - evidence.removedPlacements ||
            !await this.confirmDeleted(request,candidate)) return;
        const { locations } = await this.cleanupLocations(candidate,request,'DELETED');
        const hashes = new Set(receipts.map(item => item.locationDigest));
        if (hashes.size !== receipts.length || hashes.size !== locations.length ||
            locations.some(location => !hashes.has(this.removalDigest(request,candidate,location)))) return;
        return this.transitionCleanup(request,candidate,'CLEANED',{...evidence,previousPhase:evidence.removalPhase,
            removalPhase:'CONFIRMED',cleanedAt:now.toISOString(),cleanupSource:'media-retention-reconciliation'});
    },
    /** Only the configured internal route grant permits a service to run the physical sweep. */
    assertCleanupWorker: function (request) {
        const auth = request.authData;
        const permission = CONFIG.get('authSecurity')?.internalToken?.routePermission;
        if (auth?.tokenType !== 'service' || !request.tenant || auth.tenant !== request.tenant ||
            typeof permission !== 'string' || !permission.trim() ||
            !SERVICE.DefaultMediaLibraryService?.permitted(request, permission)) {
            throw new CLASSES.NodicsError('ERR_MED_00019', 'Internal Media cleanup access is required');
        }
    },
    /** A provider key cannot be purged while another Media record or placement still owns it. */
    assertExclusiveLocation: async function (location, media, request) {
        for (const owner of [SERVICE.DefaultMediaService, SERVICE.DefaultMediaPlacementService]) {
            const page = await owner.get({ tenant: request.tenant, authData: request.authData,
                skipcache: true, options: { skipItemCache: true, recursive: false },
                query: { providerCode: location.providerCode, storageKey: location.storageKey },
                searchOptions: { pageNumber: 1, pageSize: 2 } });
            const rows = page?.result;
            const primary = owner === SERVICE.DefaultMediaService;
            const original = media.storageKey === location.storageKey && media.providerCode === location.providerCode;
            if (!mediaPolicy.mediaPageConfirmed(page, rows, 1, true) ||
                (page.totalCount !== undefined && page.totalCount !== rows.length) ||
                (primary === original && !rows.length) ||
                rows.some(row => row?.storageKey !== location.storageKey || row.providerCode !== location.providerCode ||
                    (row.tenant !== undefined && row.tenant !== request.tenant) ||
                    (primary ? row.code !== media.code || row.checksum !== media.checksum || row.status !== media.status :
                        row.mediaCode !== media.code || row.mediaChecksum !== media.checksum))) {
                throw new CLASSES.NodicsError('ERR_MED_00019', 'Storage location is shared or ownership is unconfirmed');
            }
        }
    },
    /** Runs approval-gated passive retention cleanup through provider APIs. */
    runRetentionCleanup: async function (request) {
        const lifecycle = SERVICE.DefaultMediaLifecycleCoordinationService;
        if (typeof lifecycle?.assertPhysicalCleanup !== 'function') {
            throw new CLASSES.NodicsError('ERR_MED_00019', 'Media physical cleanup eligibility is unavailable');
        }
        await lifecycle.assertPhysicalCleanup(request);
        this.assertCleanupWorker(request);
        if (!SERVICE.DefaultMediaCleanupCandidateService || typeof SERVICE.DefaultMediaCleanupCandidateService.get !== 'function') throw new CLASSES.NodicsError('ERR_MED_00026', 'Media cleanup candidate service is unavailable');
        let policy = this.policy(request.tenant);
        const now = new Date(mediaPolicy.mediaRetentionClock(request.now));
        if (!Number.isFinite(now.getTime())) throw new CLASSES.NodicsError('ERR_MED_00019', 'Media retention cleanup requires a valid clock');
        const statuses = request.statuses ?? ['PASSIVE', 'CLEANUP_APPROVED'];
        if (!Array.isArray(statuses) || !statuses.length || statuses.some(status =>
            !['PASSIVE', 'CLEANUP_APPROVED', 'CLEANUP_FAILED'].includes(status))) {
            throw new CLASSES.NodicsError('ERR_MED_00019', 'Cleanup requires a passive, approved or failed candidate');
        }
        const pageSize = this.cleanupBatchSize(request.batchSize, policy);
        let response = await SERVICE.DefaultMediaCleanupCandidateService.get({ tenant: request.tenant, authData: request.authData,
            query: { ...this.exactCleanupScope(request.candidateCode), active: true, status: { $in: statuses },
                purgeEligibleAt: { $lte: now } }, searchOptions: { pageNumber: 1, pageSize } });
        if (!mediaPolicy.mediaPageConfirmed(response, response?.result, pageSize)) throw new CLASSES.NodicsError('ERR_MED_00020', 'Media retention candidates could not be confirmed');
        const candidates = response.result;
        const eligible = candidate => candidate?.active === true &&
            [candidate.code, candidate.mediaCode, candidate.mediaChecksum].every(value => typeof value === 'string' && value.trim()) &&
            (candidate.tenant === undefined || candidate.tenant === request.tenant) &&
            (!request.candidateCode || candidate.code === request.candidateCode) && statuses.includes(candidate.status) &&
            mediaPolicy.mediaTimestamp(candidate.purgeEligibleAt) <= now.getTime();
        if (!candidates.every(eligible)) throw new CLASSES.NodicsError('ERR_MED_00019', 'Media cleanup eligibility could not be confirmed');
        let result = { scanned: candidates.length, cleaned: 0, skippedApproval: 0, failed: 0, status: 'MEDIA_RETENTION_CLEANUP_COMPLETE', records: [] };
        for (let candidate of candidates) {
            if (policy.cleanupApprovalRequired && candidate.status !== 'CLEANUP_APPROVED' &&
                !(mediaPolicy.mediaTimestamp(candidate.approvedAt) <= now.getTime())) {
                result.skippedApproval += 1;
                continue;
            }
            // A failed attempt is re-dispatchable only with positive proof that storage was never called.
            if ((candidate.status === 'CLEANUP_FAILED' && candidate.evidence?.removalPhase !== 'NOT_STARTED') ||
                ['STORAGE_UNCONFIRMED', 'METADATA_UNCONFIRMED', 'FINALIZATION_UNCONFIRMED'].includes(candidate.evidence?.removalPhase)) {
                const confirmed = await this.reconcileDeleted(request,candidate,now).catch(() => undefined);
                if (confirmed) {
                    result.cleaned += 1;
                    result.records.push(confirmed);
                    continue;
                }
                result.failed += 1;
                result.records.push({ code: candidate.code, status: 'OWNER_RECONCILIATION_REQUIRED' });
                continue;
            }
            let claimed, removalPhase = 'NOT_STARTED', removedPlacements = 0, absentPlacements = 0;
            const placementReceipts = [];
            try {
                if (typeof SERVICE.DefaultMediaService?.update !== 'function')
                    throw new CLASSES.NodicsError('ERR_MED_00019', 'Media cleanup writer is unavailable');
                claimed = await this.transitionCleanup(request, candidate, 'CLEANUP_IN_PROGRESS', this.cleanupEvidence(candidate));
                const { locations, media } = await this.cleanupLocations(claimed, request);
                for (const location of locations) {
                    const fresh = await lifecycle.load({ ...request, mediaCode: candidate.mediaCode });
                    if (!require('lodash').isEqual(fresh, media) || await this.hasActiveReferences(fresh, request))
                        throw new CLASSES.NodicsError('ERR_MED_00019', 'Media changed before physical removal');
                    await this.assertExclusiveLocation(location, fresh, request);
                    this.assertCleanupWorker(request);
                    removalPhase = 'STORAGE_UNCONFIRMED';
                    const locationDigest = this.removalDigest(request,candidate,location);
                    const receipt = await SERVICE.DefaultMediaStorageProviderRegistryService.remove({ ...location, tenant: request.tenant, authData: request.authData });
                    if (!mediaPolicy.mediaRemovalConfirmed(receipt, location)) {
                        throw new CLASSES.NodicsError('ERR_MED_00006', 'Media removal was not acknowledged');
                    }
                    if (receipt.removed) removedPlacements += 1;
                    else absentPlacements += 1;
                    placementReceipts.push({ locationDigest, removed:receipt.removed === true, confirmedAt:new Date().toISOString() });
                    // Checkpoint each confirmed provider result before attempting another physical effect.
                    claimed = await this.transitionCleanup(request,claimed,'CLEANUP_IN_PROGRESS',{
                        ...this.cleanupEvidence(claimed),placementReceipts:structuredClone(placementReceipts),
                        removalPhase:placementReceipts.length === locations.length ? 'METADATA_UNCONFIRMED' : 'STORAGE_UNCONFIRMED'
                    });
                }
                removalPhase = 'METADATA_UNCONFIRMED';
                let receipt;
                try {
                    receipt = await SERVICE.DefaultMediaService.update({ tenant: request.tenant, authData: request.authData,
                        transactionContext: request.transactionContext, query: { code: candidate.mediaCode, active: true, status: 'RETIRED',
                            checksum: candidate.mediaChecksum, version: media.version ?? { $exists: false },
                            storageKey: media.storageKey ?? { $exists: false }, providerCode: media.providerCode ?? { $exists: false },
                            retentionUntil: media.retentionUntil ?? { $exists: false } }, model: { status: 'DELETED' } });
                } catch {
                    // A timeout can occur after commit. Re-read the same owner and never repeat physical removal.
                }
                if ((!receipt || !isConfirmedGeneratedRevisionUpdate(receipt)) && !await this.confirmDeleted(request, candidate))
                    throw new CLASSES.NodicsError('ERR_MED_00019', 'Media deletion was not confirmed');
                removalPhase = 'FINALIZATION_UNCONFIRMED';
                const cleaned = await this.transitionCleanup(request, claimed, 'CLEANED', {
                    ...this.cleanupEvidence(candidate), placementReceipts, cleanedAt: now.toISOString(), removedPlacements, absentPlacements,
                    cleanupSource: request.source || 'media-retention-cleanup' });
                result.cleaned += 1;
                result.records.push(cleaned);
            } catch (error) {
                result.failed += 1;
                if (claimed) await this.transitionCleanup(request, claimed, 'CLEANUP_FAILED', {
                    ...this.cleanupEvidence(candidate), placementReceipts, removalPhase, removedPlacements, absentPlacements, failureCode: this.errorCode(error),
                    failureMessage: this.errorMessage(error), failedAt: now.toISOString() });
            }
        }
        if (result.failed) result.status = 'MEDIA_RETENTION_CLEANUP_FAILED';
        return result;
    }
};
