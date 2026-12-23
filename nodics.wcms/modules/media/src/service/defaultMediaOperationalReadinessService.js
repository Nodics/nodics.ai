/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module media/service/DefaultMediaOperationalReadinessService
 * @description Reports Media-owned readiness for physical artifacts, metadata, references, and cleanup review.
 * @layer service
 * @owner media
 * @override Domains may add collector evidence, but Media owns object/reference/physical lifecycle readiness.
 */
const mediaPolicy = require('../utils/utils');

module.exports = {
    /** Initializes the service. */
    init: function () { return Promise.resolve(true); },
    /** Completes service initialization. */
    postInit: function () { return Promise.resolve(true); },
    /** Returns generated-service records from a Nodics response. */
    items: function (response) { return response && Array.isArray(response.result) ? response.result : []; },
    /**
     * Builds a bounded read-only handoff using the Media owner's current observations.
     * @param {Object} blocker Observed blocker with a repair hint.
     * @param {Array} rows Objects or references inspected during this read.
     * @returns {Object} Review coverage and safe next steps without storage coordinates.
     */
    reviewPlan: function (blocker, rows) {
        const action = blocker.repair.action;
        const steps = {
            REPAIR_MEDIA_OBJECT_METADATA: ['Check the original upload and ownership.', 'Match its version and checksum before correcting metadata.'],
            RECONCILE_MEDIA_PHYSICAL_ARTIFACTS: ['Compare retained bytes with the approved checksum.', 'If removal is unconfirmed, reconcile the storage receipt before any further write.'],
            RECONCILE_MEDIA_REFERENCES: ['Resolve the reference with its content owner.', 'Check the replacement rights and all active placements.'],
            REVIEW_MEDIA_CLEANUP_CANDIDATES: ['Review access, retention and active references.', 'Recheck the original preview before any separate cleanup command.'],
        };
        const codes = rows.map(row => row.code);
        const complete = codes.length <= 25 && codes.every(code => typeof code === 'string' && code.trim()) &&
            new Set(codes).size === codes.length;
        return { previewOnly: true, saved: 0, targetCount: rows.length, complete,
            businessSteps: steps[action], executionAllowed: false };
    },

    /** Builds stable governed repair metadata for Axis/BackOffice. */
    repair: function (operation, action, label, available) {
        return { operation: operation, action: action, label: label, available: available === true, eligibility: available === true ? 'MANUAL' : 'NOT_AVAILABLE' };
    },
    /** Check source bytes under the original scoped provider. This never captures or promotes a version. */
    inspectPhysical: async function (media, request, budget) {
        if (!media.storageKey) return 'MISSING';
        if (!media.providerCode || !Number.isSafeInteger(media.versionId) || media.versionId < 0 ||
            !Number.isSafeInteger(media.sizeBytes) || media.sizeBytes <= 0 ||
            media.checksumAlgorithm !== 'sha256' || !/^[a-f0-9]{64}$/.test(media.checksum || '')) return 'UNPINNED';
        const owner = SERVICE.DefaultMediaRetainedPublicationService;
        try {
            const maximumBytes = mediaPolicy.mediaPublicationLimit(owner.policy(), 'maximumAssetBytes');
            if (budget.remaining === undefined)
                budget.remaining = mediaPolicy.mediaPublicationLimit(owner.policy(), 'maximumTotalBytes');
            if (media.sizeBytes > maximumBytes || media.sizeBytes > budget.remaining) return 'UNVERIFIED';
            budget.remaining -= media.sizeBytes;
            const bytes = await SERVICE.DefaultMediaStorageProviderRegistryService.read({
                tenant: request.tenant, authData: request.authData, providerCode: media.providerCode,
                storageKey: media.storageKey, maximumBytes: media.sizeBytes,
            });
            if (!Buffer.isBuffer(bytes) || !bytes.length) return 'MISSING';
            owner.validateBytes(owner.project(media), bytes);
            return 'VERIFIED';
        } catch {
            return 'UNVERIFIED';
        }
    },
    /** Require the active set and all its active members in the same bounded owner inventory. */
    setResolved: async function (code, request, mediaByCode) {
        try {
            await SERVICE.DefaultMediaReferenceLookupService.loadReference(request, 'MEDIA_SET', code);
            const maximum = mediaPolicy.mediaOperationalPageSize(request.limit);
            const reply = await SERVICE.DefaultMediaSetEntryService.get({ tenant: request.tenant, authData: request.authData,
                query: { mediaSetCode: code, status: 'ACTIVE' }, searchOptions: { pageNumber: 1, pageSize: maximum } });
            const rows = reply?.result;
            return mediaPolicy.mediaPageConfirmed(reply, rows, maximum, true) && rows.length > 0 &&
                (rows.length < maximum || (reply.count ?? reply.total) === rows.length) &&
                rows.every(row => row?.mediaSetCode === code && row.status === 'ACTIVE' &&
                    (row.tenant === undefined || row.tenant === request.tenant) && mediaByCode.has(row.mediaCode));
        } catch {
            return false;
        }
    },
    /** Returns whether media object metadata is complete enough for owner consumption/publication. */
    hasRequiredMetadata: function (media) {
        return !!(media && media.code && media.providerCode && media.status &&
            (media.mimeType || media.extension || media.formatCode) &&
            (media.ownerReference || media.ownerType || media.folderCode || media.businessPurpose));
    },
    /** Loads a bounded set of media objects for readiness diagnostics. */
    mediaObjects: async function (request) {
        if (!SERVICE.DefaultMediaService || typeof SERVICE.DefaultMediaService.get !== 'function') {
            return { providerAvailable: false, records: [] };
        }
        const pageSize = mediaPolicy.mediaOperationalPageSize(request.limit);
        let response = await SERVICE.DefaultMediaService.get({ tenant: request.tenant, authData: request.authData,
            options: { skipItemCache: true }, query: Object.assign({ active: true }, request.mediaQuery || {}), searchOptions: { pageNumber: 1, pageSize } });
        return mediaPolicy.mediaPageConfirmed(response, response?.result, pageSize, true) &&
            (response.result.length < pageSize || (response.count ?? response.total) === pageSize) &&
            response.result.every(row => row && typeof row.code === 'string' && row.code &&
                (row.tenant === undefined || row.tenant === request.tenant)) &&
            new Set(response.result.map(row => row.code)).size === response.result.length ?
            { providerAvailable: true, records: response.result } : { providerAvailable: false, records: [] };
    },
    /** Loads a bounded set of media references for readiness diagnostics. */
    mediaReferences: async function (request) {
        if (!SERVICE.DefaultMediaReferenceService || typeof SERVICE.DefaultMediaReferenceService.get !== 'function') {
            return { providerAvailable: false, records: [] };
        }
        const pageSize = mediaPolicy.mediaOperationalPageSize(request.limit);
        let response = await SERVICE.DefaultMediaReferenceService.get({ tenant: request.tenant, authData: request.authData,
            options: { skipItemCache: true }, query: Object.assign({ active: true }, request.referenceQuery || {}), searchOptions: { pageNumber: 1, pageSize } });
        return mediaPolicy.mediaPageConfirmed(response, response?.result, pageSize, true) &&
            (response.result.length < pageSize || (response.count ?? response.total) === pageSize) &&
            response.result.every(row => row && typeof row.code === 'string' && row.code &&
                (row.tenant === undefined || row.tenant === request.tenant)) &&
            new Set(response.result.map(row => row.code)).size === response.result.length ?
            { providerAvailable: true, records: response.result } : { providerAvailable: false, records: [] };
    },
    /** Builds read-only cleanup candidate evidence through the existing Media cleanup lifecycle contract. */
    cleanupPreview: async function (request) {
        if (!SERVICE.DefaultMediaCleanupLifecycleService || typeof SERVICE.DefaultMediaCleanupLifecycleService.previewCandidates !== 'function') {
            return { providerAvailable: false, candidates: 0, records: [] };
        }
        let preview = await SERVICE.DefaultMediaCleanupLifecycleService.previewCandidates(Object.assign({}, request, { source: 'media-readiness' }));
        if (!preview || preview.error || preview.failed === true || preview.success === false ||
            preview.previewOnly !== true || preview.status !== 'MEDIA_CLEANUP_PREVIEW_COMPLETE' ||
            preview.saved !== 0 || !Number.isSafeInteger(preview.candidates) || preview.candidates < 0 ||
            !Array.isArray(preview.records) || preview.records.length !== preview.candidates)
            return { providerAvailable: false, candidates: 0, records: [] };
        return { providerAvailable: true, candidates: preview.candidates, records: preview.records };
    },
    /** Returns true when a media reference points to a loaded media object. */
    referenceResolved: function (reference, mediaByCode, sets) {
        if (!reference) return false;
        if (reference.status && !['ACTIVE', 'APPROVED', 'READY', 'PUBLISHED'].includes(String(reference.status))) return false;
        if (!reference.mediaCode && !reference.mediaSetCode) return false;
        if (reference.mediaSetCode) return !reference.mediaCode && sets.get(reference.mediaSetCode) === true;
        return mediaByCode.has(reference.mediaCode);
    },
    /** Produces owner-owned readiness evidence for BackOffice and Axis. */
    readiness: async function (request) {
        request = request || {};
        if (!request.tenant || !request.authData || (request.authData.tenant !== undefined && request.authData.tenant !== request.tenant))
            throw new CLASSES.NodicsError('ERR_MED_00012', 'Media inspection scope is unavailable');
        let media = await this.mediaObjects(request);
        let references = await this.mediaReferences(request);
        let cleanup = await this.cleanupPreview(request);
        let mediaRecords = media.records || [];
        let referenceRecords = references.records || [];
        const mediaByCode = new Set(mediaRecords.filter(row => row.status === 'READY' && row.active !== false).map(row => row.code));
        const sets = new Map();
        for (const row of referenceRecords) {
            if (row.mediaSetCode && !sets.has(row.mediaSetCode))
                sets.set(row.mediaSetCode, await this.setResolved(row.mediaSetCode, request, mediaByCode));
        }
        const incompleteMetadata = mediaRecords.filter(item => !this.hasRequiredMetadata(item));
        const physical = { VERIFIED: [], MISSING: [], UNPINNED: [], UNVERIFIED: [] };
        const budget = {};
        for (const row of mediaRecords) physical[await this.inspectPhysical(row, request, budget)].push(row);
        const missingPhysical = physical.MISSING;
        const brokenReferences = referenceRecords.filter(item => !this.referenceResolved(item, mediaByCode, sets));
        const blockers = [];
        for (const status of ['UNPINNED', 'UNVERIFIED']) {
            if (physical[status].length) blockers.push({
                code: 'MEDIA_PHYSICAL_ARTIFACT_' + status, severity: 'NEEDS_ATTENTION', source: 'MEDIA_READINESS',
                action: 'Inspect original Media version',
                message: status === 'UNPINNED' ? 'The original version, size or checksum is missing.' :
                    'Stored bytes could not be verified against the original Media version.',
                targetIdentifiers: { mediaCodes: physical[status].map(row => row.code).slice(0, 25) },
            });
        }
        if (media.providerAvailable === false) blockers.push({
            code: 'MEDIA_OBJECT_PROVIDER_UNAVAILABLE',
            severity: 'NEEDS_ATTENTION',
            source: 'MEDIA_READINESS',
            action: 'Start Media runtime',
            message: 'Media object records cannot be scanned because the Media service is unavailable.',
            repair: this.repair('media.readiness', 'START_MEDIA_RUNTIME', 'Start Media runtime', false),
        });
        if (incompleteMetadata.length) blockers.push({
            code: 'MEDIA_OBJECT_METADATA_INCOMPLETE',
            severity: 'NEEDS_ATTENTION',
            source: 'MEDIA_READINESS',
            action: 'Repair media metadata',
            message: 'One or more media objects are missing required metadata for governed use.',
            repair: this.repair('media.repairObjects', 'REPAIR_MEDIA_OBJECT_METADATA', 'Repair media metadata', false),
            targetIdentifiers: { mediaCodes: incompleteMetadata.map(item => item.code).filter(Boolean).slice(0, 25) },
        });
        if (missingPhysical.length) blockers.push({
            code: 'MEDIA_PHYSICAL_ARTIFACT_MISSING',
            severity: 'NEEDS_ATTENTION',
            source: 'MEDIA_READINESS',
            action: 'Reconcile physical media artifacts',
            message: 'One or more media objects lack a storage key or stored bytes. A link cannot establish availability.',
            repair: this.repair('media.reconcilePhysicalArtifacts', 'RECONCILE_MEDIA_PHYSICAL_ARTIFACTS', 'Reconcile physical artifacts', false),
            targetIdentifiers: { mediaCodes: missingPhysical.map(item => item.code).filter(Boolean).slice(0, 25) },
        });
        if (references.providerAvailable === false) blockers.push({
            code: 'MEDIA_REFERENCE_PROVIDER_UNAVAILABLE',
            severity: 'NEEDS_ATTENTION',
            source: 'MEDIA_READINESS',
            action: 'Start Media reference runtime',
            message: 'Media reference records cannot be scanned because the Media reference service is unavailable.',
            repair: this.repair('media.reconcileReferences', 'START_MEDIA_REFERENCE_RUNTIME', 'Start Media reference runtime', false),
        });
        const expired = referenceRecords.filter(item => item.status === 'ACTIVE' && item.active !== false &&
            !mediaPolicy.mediaReferenceLicenseCurrent(item.evidence));
        if (expired.length) blockers.push({
            code: 'MEDIA_REFERENCE_LICENSE_REVIEW_REQUIRED',
            severity: 'NEEDS_ATTENTION',
            source: 'MEDIA_READINESS',
            action: 'Review reference rights',
            message: 'An active reference has an expired or invalid licence end date.',
            targetIdentifiers: { referenceCodes: expired.map(item => item.code).filter(Boolean).slice(0, 25) },
        });
        if (brokenReferences.length) blockers.push({
            code: 'MEDIA_REFERENCE_BROKEN',
            severity: 'NEEDS_ATTENTION',
            source: 'MEDIA_READINESS',
            action: 'Reconcile media references',
            message: 'One or more consuming records point to missing or inactive media evidence.',
            repair: this.repair('media.reconcileReferences', 'RECONCILE_MEDIA_REFERENCES', 'Reconcile media references', false),
            targetIdentifiers: { referenceCodes: brokenReferences.map(item => item.code).filter(Boolean).slice(0, 25) },
        });
        if (cleanup.providerAvailable !== true) blockers.push({
            code: 'MEDIA_CLEANUP_PREVIEW_UNCONFIRMED', severity: 'NEEDS_ATTENTION', source: 'MEDIA_CLEANUP',
            action: 'Inspect cleanup readiness',
            message: 'The Media owner could not confirm the cleanup preview. Check access, retention and references before retrying.',
        });
        if ((cleanup.candidates || 0) > 0) blockers.push({
            code: 'MEDIA_CLEANUP_REVIEW_REQUIRED',
            severity: 'INFO',
            source: 'MEDIA_CLEANUP',
            action: 'Review cleanup candidates',
            message: 'Media cleanup candidates exist and should be reviewed under retention policy.',
            repair: this.repair('media.cleanup.reviewCandidates', 'REVIEW_MEDIA_CLEANUP_CANDIDATES', 'Review cleanup candidates', false),
        });
        const affected = {
            REPAIR_MEDIA_OBJECT_METADATA: incompleteMetadata,
            RECONCILE_MEDIA_PHYSICAL_ARTIFACTS: missingPhysical,
            RECONCILE_MEDIA_REFERENCES: brokenReferences,
            REVIEW_MEDIA_CLEANUP_CANDIDATES: cleanup.records,
        };
        for (const blocker of blockers) {
            const rows = affected[blocker.repair?.action];
            if (!rows) continue;
            blocker.repair.plan = this.reviewPlan(blocker, rows);
            const owner = SERVICE.DefaultMediaReadinessRepairService;
            if (rows.length !== 1 || !owner) continue;
            const context = blocker.code === 'MEDIA_REFERENCE_BROKEN' ?
                { direction: rows[0].status === 'ACTIVE' ? 'SUSPEND' : 'ACTIVATE' } : {};
            const hint = { ...blocker.repair, ownerModule:'media', blockerCode:blocker.code, context,
                targetIdentifiers:{ sourceCode:rows[0].code }, dryRun:true };
            try {
                const result = await owner.executeRepair(hint, request);
                blocker.repair = { ...hint, available:true, eligibility:'MANUAL', preview:result.preview };
            } catch {
                // Missing evidence, ambiguous intent and unavailable permissions leave advisory guidance only.
            }
        }
        return {
            contractVersion: 1,
            businessStatus: blockers.filter(item => item.severity !== 'INFO').length ? 'NEEDS_ATTENTION' : 'READY',
            source: 'MEDIA_READINESS',
            summary: {
                providerAvailable: media.providerAvailable === true,
                referenceProviderAvailable: references.providerAvailable === true,
                cleanupProviderAvailable: cleanup.providerAvailable === true,
                mediaCount: mediaRecords.length,
                incompleteMetadataCount: incompleteMetadata.length,
                missingPhysicalCount: missingPhysical.length,
                verifiedPhysicalCount: physical.VERIFIED.length,
                unverifiedPhysicalCount: physical.UNPINNED.length + physical.UNVERIFIED.length,
                referenceCount: referenceRecords.length,
                brokenReferenceCount: brokenReferences.length,
                cleanupCandidateCount: cleanup.candidates || 0,
                draftCleanupStatus: 'OWNER_POLICY_REVIEW_REQUIRED',
                rejectedDraftCleanupStatus: 'OWNER_POLICY_REVIEW_REQUIRED',
                acceptedEvidenceRetentionStatus: 'RETAIN_WITH_APPROVED_ASSET_EVIDENCE',
            },
            blockers: blockers,
            nextAction: blockers.length ? 'Open Media Management and follow the owner repair guidance for object, physical artifact, reference, or cleanup readiness.' :
                'Media objects, references, and cleanup readiness are clear.',
        };
    }
};
