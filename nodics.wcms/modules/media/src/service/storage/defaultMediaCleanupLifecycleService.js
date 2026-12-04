/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const crypto = require('crypto');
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
        if (typeof SERVICE.DefaultMediaReferenceService?.get !== 'function') {
            throw new CLASSES.NodicsError('ERR_MED_00019', 'Media references could not be verified');
        }
        let response = await SERVICE.DefaultMediaReferenceService.get({ tenant: request.tenant, authData: request.authData,
            skipcache: true, query: { active: true, mediaCode: media.code, status: 'ACTIVE' }, searchOptions: { pageSize: 1, pageNumber: 1 } });
        if (!Array.isArray(response?.result) || response.error || response.success === false || response.acknowledged === false) {
            throw new CLASSES.NodicsError('ERR_MED_00019', 'Media references could not be verified');
        }
        return response.result.length > 0;
    },
    /** Projects one safe cleanup candidate record. */
    candidateFor: function (media, request, now) {
        let reason = this.reasonFor(media, now);
        let policy = this.policy(request.tenant);
        let detectedAt = now.toISOString();
        let purgeEligibleAt = new Date(now.getTime() + policy.passiveRetentionDays * 86400000).toISOString();
        return { code: this.recordCode([media.code, media.checksum, reason.code]), active: true, mediaCode: media.code, mediaChecksum: media.checksum,
            folderCode: media.folderCode, providerCode: media.providerCode, ownerModule: media.ownerModule, ownerType: media.ownerType,
            ownerReference: media.ownerReference, artifactClass: this.artifactClass(media), reasonCode: reason.code, reasonMessage: reason.message,
            detectedAt: detectedAt, purgeEligibleAt: purgeEligibleAt, legalHold: media.legalHold === true,
            status: media.legalHold === true ? 'LEGAL_HOLD_BLOCKED' : (request.previewOnly ? 'CLEANUP_PREVIEWED' : 'CLEANUP_CANDIDATE'),
            evidence: { source: request.source || 'media-cleanup-scan', mediaStatus: media.status, retentionUntil: media.retentionUntil, scannedAt: detectedAt } };
    },
    /** Scans and optionally persists cleanup candidates after reference and legal-hold checks. */
    scanCandidates: async function (request) {
        if (!SERVICE.DefaultMediaService || typeof SERVICE.DefaultMediaService.get !== 'function') throw new CLASSES.NodicsError('ERR_MED_00025', 'Media service is unavailable for cleanup scanning');
        let policy = this.policy(request.tenant);
        let now = request.now ? new Date(request.now) : new Date();
        let batchSize = this.cleanupBatchSize(request.batchSize, policy);
        let mediaResponse = await SERVICE.DefaultMediaService.get({ tenant: request.tenant, authData: request.authData,
            query: { ...this.exactCleanupScope(request.mediaCode), active: true, legalHold: { $ne: true },
                $or: [{ status: { $in: policy.removableStatuses } }, { retentionUntil: { $lte: now } }] }, searchOptions: { pageNumber: 1, pageSize: batchSize } });
        if (!mediaPolicy.mediaPageConfirmed(mediaResponse, mediaResponse?.result, batchSize)) throw new CLASSES.NodicsError('ERR_MED_00020', 'Media cleanup scan could not be confirmed');
        let mediaItems = mediaResponse.result;
        let result = { scanned: mediaItems.length, candidates: 0, skippedReferenced: 0, blockedByHold: 0, saved: 0,
            previewOnly: request.previewOnly === true, records: [], status: request.previewOnly === true ? 'MEDIA_CLEANUP_PREVIEW_COMPLETE' : 'MEDIA_CLEANUP_SCAN_COMPLETE' };
        for (let media of mediaItems) {
            if (media.legalHold === true) { result.blockedByHold += 1; continue; }
            if (await this.hasActiveReferences(media, request)) { result.skippedReferenced += 1; continue; }
            let candidate = this.candidateFor(media, request, now);
            result.candidates += 1;
            if (request.previewOnly !== true && SERVICE.DefaultMediaCleanupCandidateService && typeof SERVICE.DefaultMediaCleanupCandidateService.save === 'function') {
                let response = await SERVICE.DefaultMediaCleanupCandidateService.save({ tenant: request.tenant, authData: request.authData,
                    transactionContext: request.transactionContext, query: { code: candidate.code }, model: candidate });
                candidate = this.items(response)[0] || candidate;
                result.saved += 1;
            }
            result.records.push({ ...candidate, evidence: this.cleanupEvidence(candidate) });
        }
        return result;
    },
    /** Returns cleanup candidates in dry-run mode without persistence. */
    previewCandidates: function (request) { return this.scanCandidates(Object.assign({}, request, { previewOnly: true })); },
    /** Marks one cleanup candidate passive while preserving physical media until approval-gated cleanup. */
    markPassive: async function (request) {
        if (!SERVICE.DefaultMediaCleanupCandidateService || typeof SERVICE.DefaultMediaCleanupCandidateService.get !== 'function') throw new CLASSES.NodicsError('ERR_MED_00026', 'Media cleanup candidate service is unavailable');
        let code = request.candidateCode || request.code;
        let candidates = this.items(await SERVICE.DefaultMediaCleanupCandidateService.get({ tenant: request.tenant, authData: request.authData,
            query: { code: code, active: true }, searchOptions: { pageSize: 2, pageNumber: 1 } }));
        if (candidates.length !== 1) throw new CLASSES.NodicsError('ERR_MED_00027', 'Media cleanup candidate is unavailable or ambiguous');
        let candidate = candidates[0];
        if (candidate.legalHold === true || candidate.status === 'LEGAL_HOLD_BLOCKED') throw new CLASSES.NodicsError('ERR_MED_00028', 'Media cleanup candidate is blocked by legal hold');
        let now = request.now ? new Date(request.now) : new Date();
        let model = Object.assign({}, candidate, { passiveMarkedAt: now, status: 'PASSIVE', evidence: Object.assign(this.cleanupEvidence(candidate), {
            passiveMarkedAt: now.toISOString(), passiveMarkedBy: request.authData && (request.authData.email || request.authData.uid || request.authData.userName) || request.source || 'system', passiveReason: request.reason || candidate.reasonCode }) });
        const lifecycle = SERVICE.DefaultMediaLifecycleCoordinationService;
        const versioned = lifecycle && lifecycle.isVersioned(request);
        if (versioned && candidate.mediaCode) {
            const current = await lifecycle.load({ ...request, mediaCode: candidate.mediaCode });
            if (current.legalHold === true) throw new CLASSES.NodicsError('ERR_MED_00028', 'Current Media legal hold blocks retirement');
            if (current.status !== 'RETIRED') await lifecycle.updateMetadata(request, current, { status: 'RETIRED' });
        }
        let response = await SERVICE.DefaultMediaCleanupCandidateService.save({ tenant: request.tenant, authData: request.authData,
            transactionContext: request.transactionContext, query: { code: code }, model: model });
        if (!versioned && SERVICE.DefaultMediaService && typeof SERVICE.DefaultMediaService.save === 'function' && candidate.mediaCode) {
            await SERVICE.DefaultMediaService.save({ tenant: request.tenant, authData: request.authData,
                transactionContext: request.transactionContext, query: { code: candidate.mediaCode }, model: { code: candidate.mediaCode, status: 'RETIRED' } });
        }
        const saved = this.items(response)[0] || model;
        return { ...saved, evidence: this.cleanupEvidence(saved) };
    },
    /** Rechecks live eligibility and resolves exact physical locations before a purge. */
    cleanupLocations: async function (candidate, request) {
        const scope = { tenant: request.tenant, authData: request.authData, skipcache: true };
        const mediaResponse = await SERVICE.DefaultMediaService.get({
            ...scope, query: { code: candidate.mediaCode, active: true }, searchOptions: { pageSize: 2, pageNumber: 1 }
        });
        const current = this.items(mediaResponse);
        const media = current[0];
        if (current.length !== 1 || !candidate.mediaChecksum || media.checksum !== candidate.mediaChecksum ||
            media.status !== 'RETIRED' || media.legalHold === true) {
            throw new CLASSES.NodicsError('ERR_MED_00019', 'Cleanup requires the same retired, unheld Media revision');
        }
        if (await this.hasActiveReferences(media, request)) {
            throw new CLASSES.NodicsError('ERR_MED_00019', 'Media references are active or unverified');
        }
        const placements = await SERVICE.DefaultMediaPlacementService.get({
            ...scope, query: { active: true, mediaCode: media.code, mediaChecksum: media.checksum },
            searchOptions: { pageSize: 101, pageNumber: 1 }
        });
        if (!Array.isArray(placements?.result) || placements.result.length > 100) {
            throw new CLASSES.NodicsError('ERR_MED_00019', 'Media placements are unverified or exceed the cleanup limit');
        }
        const locations = media.providerCode && media.storageKey ? [media, ...placements.result] : placements.result;
        if (!locations.length || locations.some(location => !location.providerCode || !location.storageKey)) {
            throw new CLASSES.NodicsError('ERR_MED_00019', 'No verified Media storage location is available for cleanup');
        }
        return [...new Map(locations.map(({ providerCode, storageKey }) =>
            [JSON.stringify([providerCode, storageKey]), { providerCode, storageKey }])).values()];
    },
    /** Runs approval-gated passive retention cleanup through provider APIs. */
    runRetentionCleanup: async function (request) {
        const lifecycle = SERVICE.DefaultMediaLifecycleCoordinationService;
        if (typeof lifecycle?.assertPhysicalCleanup !== 'function') {
            throw new CLASSES.NodicsError('ERR_MED_00019', 'Media physical cleanup eligibility is unavailable');
        }
        await lifecycle.assertPhysicalCleanup(request);
        if (!SERVICE.DefaultMediaCleanupCandidateService || typeof SERVICE.DefaultMediaCleanupCandidateService.get !== 'function') throw new CLASSES.NodicsError('ERR_MED_00026', 'Media cleanup candidate service is unavailable');
        let policy = this.policy(request.tenant);
        const now = new Date(request.now === undefined ? Date.now() : mediaPolicy.mediaTimestamp(request.now));
        if (!Number.isFinite(now.getTime())) throw new CLASSES.NodicsError('ERR_MED_00019', 'Media retention cleanup requires a valid clock');
        let statuses = request.statuses || ['PASSIVE', 'CLEANUP_APPROVED'];
        const pageSize = this.cleanupBatchSize(request.batchSize, policy);
        let response = await SERVICE.DefaultMediaCleanupCandidateService.get({ tenant: request.tenant, authData: request.authData,
            query: { ...this.exactCleanupScope(request.candidateCode), active: true, status: { $in: statuses },
                legalHold: { $ne: true }, purgeEligibleAt: { $lte: now } }, searchOptions: { pageNumber: 1, pageSize } });
        if (!mediaPolicy.mediaPageConfirmed(response, response?.result, pageSize)) throw new CLASSES.NodicsError('ERR_MED_00020', 'Media retention candidates could not be confirmed');
        const candidates = response.result;
        const eligible = candidate => candidate?.active === true && candidate.legalHold !== true &&
            (!request.candidateCode || candidate.code === request.candidateCode) && statuses.includes(candidate.status) &&
            mediaPolicy.mediaTimestamp(candidate.purgeEligibleAt) <= now.getTime();
        if (!candidates.every(eligible)) throw new CLASSES.NodicsError('ERR_MED_00019', 'Media cleanup eligibility could not be confirmed');
        let result = { scanned: candidates.length, cleaned: 0, skippedApproval: 0, failed: 0, status: 'MEDIA_RETENTION_CLEANUP_COMPLETE', records: [] };
        for (let candidate of candidates) {
            if (policy.cleanupApprovalRequired && !candidate.approvedAt && candidate.status !== 'CLEANUP_APPROVED') { result.skippedApproval += 1; continue; }
            try {
                const locations = await this.cleanupLocations(candidate, request);
                await SERVICE.DefaultMediaCleanupCandidateService.save({ tenant: request.tenant, authData: request.authData,
                    transactionContext: request.transactionContext, query: { code: candidate.code }, model: Object.assign({}, candidate, { status: 'CLEANUP_IN_PROGRESS', evidence: this.cleanupEvidence(candidate) }) });
                let removedPlacements = 0;
                let absentPlacements = 0;
                for (const location of locations) {
                    const result = await SERVICE.DefaultMediaStorageProviderRegistryService.remove({ ...location, tenant: request.tenant });
                    if (result?.removed === true) removedPlacements += 1;
                    else if (result?.removed === false) absentPlacements += 1;
                    else throw new CLASSES.NodicsError('ERR_MED_00006', 'Media removal was not acknowledged');
                }
                let cleaned = Object.assign({}, candidate, { status: 'CLEANED', evidence: Object.assign(this.cleanupEvidence(candidate), {
                    cleanedAt: now.toISOString(), removedPlacements, absentPlacements,
                    cleanupSource: request.source || 'media-retention-cleanup' }) });
                let saved = await SERVICE.DefaultMediaCleanupCandidateService.save({ tenant: request.tenant, authData: request.authData,
                    transactionContext: request.transactionContext, query: { code: candidate.code }, model: cleaned });
                if (SERVICE.DefaultMediaService && typeof SERVICE.DefaultMediaService.save === 'function') {
                    await SERVICE.DefaultMediaService.save({ tenant: request.tenant, authData: request.authData,
                        transactionContext: request.transactionContext, query: { code: candidate.mediaCode }, model: { code: candidate.mediaCode, status: 'DELETED' } });
                }
                result.cleaned += 1;
                const row = this.items(saved)[0] || cleaned;
                result.records.push({ ...row, evidence: this.cleanupEvidence(row) });
            } catch (error) {
                result.failed += 1;
                let failed = Object.assign({}, candidate, { status: 'CLEANUP_FAILED', evidence: Object.assign(this.cleanupEvidence(candidate), {
                    failureCode: this.errorCode(error), failureMessage: this.errorMessage(error), failedAt: now.toISOString() }) });
                if (SERVICE.DefaultMediaCleanupCandidateService && typeof SERVICE.DefaultMediaCleanupCandidateService.save === 'function') {
                    await SERVICE.DefaultMediaCleanupCandidateService.save({ tenant: request.tenant, authData: request.authData,
                        transactionContext: request.transactionContext, query: { code: candidate.code }, model: failed });
                }
            }
        }
        if (result.failed) result.status = 'MEDIA_RETENTION_CLEANUP_FAILED';
        return result;
    }
};
