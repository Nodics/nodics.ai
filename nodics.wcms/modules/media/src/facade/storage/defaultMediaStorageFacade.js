/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.wcms/media/src/facade/storage/defaultMediaStorageFacade
 * @description Delegates media storage policy and location operations.
 * @layer facade
 * @owner media
 * @override Later layers may decorate facade behavior while preserving provider-neutral storage service ownership.
 */
module.exports = {
    /** Reuse the owner's scoped repair handoff. */
    receiveRepair: async function (request) {
        return SERVICE.DefaultMediaReadinessRepairService.receive(request);
    },
    /** Enforces internal runtime authority before dispatching fixed owner publication operations. */
    retainedPublication: async function (operation, input, request) {
        let result;
        if (operation === 'createGoverned') {
            if (!request.authData || request.authData.tokenType !== 'access' || !request.authData.tenant ||
                request.tenant !== request.authData.tenant || CONFIG.get('publishEnabled') === false) {
                throw new CLASSES.NodicsError('ERR_MED_00023', 'Authenticated publication operator tenant is required');
            }
            result = await SERVICE.DefaultMediaPublicationVersionProviderService.createGoverned(input, request);
        } else if (operation === 'applyPublicationDecision') {
            await SERVICE.DefaultMediaRetainedPublicationService.assertScope(request, 'STAGED');
            result = await SERVICE.DefaultPublicationApprovalCallbackService.applyDecision(request,
                { domain: 'media', actionKey: 'media.applyPublicationDecision' });
        } else if (operation === 'authorizeTarget') {
            result = await SERVICE.DefaultMediaPublicationVersionProviderService.authorizeTarget(input, request);
        } else {
            if (!['deploy', 'getStatus', 'rollback', 'reconcile'].includes(operation)) {
                throw new CLASSES.NodicsError('ERR_MED_00023', 'Unsupported Media publication operation');
            }
            SERVICE.DefaultServiceTokenService.requireRuntimePrincipal(request, 'media');
            if (operation === 'deploy' || operation === 'rollback') {
                await SERVICE.DefaultMediaRetainedPublicationService.assertScope(request, 'ONLINE');
                const command = { operation, publicationCode: input.publicationCode, operationKey: input.operationKey,
                    expectedVersion: input.expectedVersion, mediaCode: operation === 'deploy' ? input.manifest && input.manifest.asset && input.manifest.asset.code : input.mediaCode,
                    sourceVersion: operation === 'deploy' ? input.manifest && input.manifest.code : input.sourceVersion,
                    manifestCode: operation === 'deploy' ? input.manifest && input.manifest.code : input.manifestCode };
                const approved = await SERVICE.DefaultMediaPublicationModuleTransportService.authorize(command, request);
                if (!approved || approved.authorized !== true || approved.fingerprint !== SERVICE.DefaultMediaRetainedPublicationService.digest(command)) {
                    throw new CLASSES.NodicsError('ERR_MED_00023', 'Media source authorization mismatch');
                }
            }
            result = await SERVICE.DefaultMediaPublicationTargetService[operation](input, request);
        }
        return { code: 'SUC_SYS_00000', result: result === undefined ? null : result };
    },
    /**
     * Initializes the media storage facade.
     *
     * @returns {Promise<boolean>} Resolves when initialization is complete.
     */
    init: function () {
        return Promise.resolve(true);
    },
    /**
     * Finalizes the media storage facade.
     *
     * @returns {Promise<boolean>} Resolves when post-initialization is complete.
     */
    postInit: function () {
        return Promise.resolve(true);
    },
    /**
     * Resolves safe upload policy metadata.
     *
     * @param {Object} request Media descriptor request.
     * @returns {Promise<Object>} Policy response.
     */
    resolveStoragePolicy: function (request) {
        let descriptor = SERVICE.DefaultMediaStoragePolicyService.validateDescriptor(request);
        return Promise.resolve({
            code: 'SUC_MED_00001',
            data: {
                folderCode: descriptor.folder.code,
                access: descriptor.folder.access,
                uploadPolicy: descriptor.uploadPolicy
            }
        });
    },
    /**
     * Lists safe backend-owned media source context metadata.
     *
     * @returns {Promise<Object>} Media context metadata response.
     */
    listMediaContexts: function (request) {
        return Promise.resolve({
            code: 'SUC_MED_00006',
            data: {
                contexts: SERVICE.DefaultMediaStoragePolicyService.listMediaContexts(request?.tenant)
            }
        });
    },
    /**
     * Returns safe operational storage-provider metadata.
     *
     * @param {Object} request Provider summary request.
     * @returns {Promise<Object>} Provider summary response.
     */
    summarizeStorageProviders: function (request) {
        return Promise.resolve({
            code: 'SUC_MED_00018',
            data: SERVICE.DefaultMediaStorageProviderRegistryService.summarizeProviders(request)
        });
    },
    /**
     * Creates or updates one effective media folder policy.
     *
     * @param {Object} request Folder policy mutation request.
     * @returns {Promise<Object>} Folder policy response.
     */
    saveFolderPolicy: function (request) {
        return Promise.resolve({
            code: 'SUC_MED_00007',
            data: SERVICE.DefaultMediaStoragePolicyService.saveFolderPolicy(request)
        });
    },
    /**
     * Activates one effective media folder policy.
     *
     * @param {Object} request Folder lifecycle request.
     * @returns {Promise<Object>} Folder policy response.
     */
    activateFolderPolicy: function (request) {
        return Promise.resolve({
            code: 'SUC_MED_00008',
            data: SERVICE.DefaultMediaStoragePolicyService.setFolderPolicyStatus(request, 'ACTIVE')
        });
    },
    /**
     * Deactivates one effective media folder policy.
     *
     * @param {Object} request Folder lifecycle request.
     * @returns {Promise<Object>} Folder policy response.
     */
    deactivateFolderPolicy: function (request) {
        return Promise.resolve({
            code: 'SUC_MED_00009',
            data: SERVICE.DefaultMediaStoragePolicyService.setFolderPolicyStatus(request, 'INACTIVE')
        });
    },
    /**
     * Creates or updates one effective media format policy.
     *
     * @param {Object} request Format policy mutation request.
     * @returns {Promise<Object>} Format policy response.
     */
    saveFormatPolicy: function (request) {
        return Promise.resolve({
            code: 'SUC_MED_00010',
            data: SERVICE.DefaultMediaStoragePolicyService.saveFormatPolicy(request)
        });
    },
    /**
     * Activates one effective media format policy.
     *
     * @param {Object} request Format lifecycle request.
     * @returns {Promise<Object>} Format policy response.
     */
    activateFormatPolicy: function (request) {
        return Promise.resolve({
            code: 'SUC_MED_00011',
            data: SERVICE.DefaultMediaStoragePolicyService.setFormatPolicyStatus(request, 'ACTIVE')
        });
    },
    /**
     * Deactivates one effective media format policy.
     *
     * @param {Object} request Format lifecycle request.
     * @returns {Promise<Object>} Format policy response.
     */
    deactivateFormatPolicy: function (request) {
        return Promise.resolve({
            code: 'SUC_MED_00012',
            data: SERVICE.DefaultMediaStoragePolicyService.setFormatPolicyStatus(request, 'INACTIVE')
        });
    },
    /**
     * Adds a media set entry through media-owned set-entry operations.
     *
     * @param {Object} request Set-entry request.
     * @returns {Promise<Object>} Set-entry response.
     */
    addMediaSetEntry: async function (request) {
        return {
            code: 'SUC_MED_00013',
            data: await SERVICE.DefaultMediaSetEntryManagementService.addEntry(request)
        };
    },
    /**
     * Updates a media set entry through media-owned set-entry operations.
     *
     * @param {Object} request Set-entry request.
     * @returns {Promise<Object>} Set-entry response.
     */
    updateMediaSetEntry: function (request) {
        return Promise.resolve({
            code: 'SUC_MED_00014',
            data: SERVICE.DefaultMediaSetEntryManagementService.updateEntry(request)
        });
    },
    /**
     * Removes a media set entry through media-owned set-entry operations.
     *
     * @param {Object} request Set-entry request.
     * @returns {Promise<Object>} Set-entry response.
     */
    removeMediaSetEntry: function (request) {
        return Promise.resolve({
            code: 'SUC_MED_00015',
            data: SERVICE.DefaultMediaSetEntryManagementService.removeEntry(request)
        });
    },
    /**
     * Reorders media set entries through media-owned set-entry operations.
     *
     * @param {Object} request Set-entry reorder request.
     * @returns {Promise<Object>} Set-entry response.
     */
    reorderMediaSetEntries: function (request) {
        return Promise.resolve({
            code: 'SUC_MED_00016',
            data: SERVICE.DefaultMediaSetEntryManagementService.reorderEntries(request)
        });
    },
    /**
     * Marks one media set entry as primary.
     *
     * @param {Object} request Set-entry primary request.
     * @returns {Promise<Object>} Set-entry response.
     */
    setPrimaryMediaSetEntry: function (request) {
        return Promise.resolve({
            code: 'SUC_MED_00017',
            data: SERVICE.DefaultMediaSetEntryManagementService.setPrimaryEntry(request)
        });
    },
    /** Read only due references for the authorized recipient. */
    dueRightsNotices: async function (request) {
        return {code:'SUC_MED_00019',data:await SERVICE.DefaultMediaLifecycleCoordinationService.dueRightsNotices(request)};
    },
    /** Read a customer upload protection decision without changing its lifecycle. */
    customerReleaseDecision: async function(request) {
        const data=await SERVICE.DefaultMediaLifecycleCoordinationService.customerReleaseDecision(request,request.httpRequest.body);
        return {code:'SUC_MED_00019',data};
    },
    /** Deliver the named employee's own rights notice. */
    rightsNotice: async function (request) {
        return {code:'SUC_MED_00019',data:await SERVICE.DefaultMediaLifecycleCoordinationService.rightsNotice(request)};
    },
    /** Read one bound preview without approval or activation. */
    inspectMediaReference: async function (request) {
        return { code: 'SUC_MED_00019', data: await SERVICE.DefaultMediaLifecycleCoordinationService.inspectReference(request) };
    },
    /** Approves one governed media reference through the media lifecycle authority. */
    approveMediaReference: function (request) {
        return SERVICE.DefaultMediaLifecycleCoordinationService.approveReference(request).then(result => ({
            code: 'SUC_MED_00019',
            data: result
        }));
    },
    /** Activates one approved media reference through the media lifecycle authority. */
    activateMediaReference: function (request) {
        return SERVICE.DefaultMediaLifecycleCoordinationService.activateReference(request).then(result => ({
            code: 'SUC_MED_00020',
            data: result
        }));
    },
    /** Deactivates one media reference through the media lifecycle authority. */
    deactivateMediaReference: function (request) {
        return SERVICE.DefaultMediaLifecycleCoordinationService.deactivateReference(request).then(result => ({
            code: 'SUC_MED_00021',
            data: result
        }));
    },
    /**
     * Resolves a provider-neutral storage location descriptor.
     *
     * @param {Object} request Media descriptor request.
     * @returns {Promise<Object>} Location response.
     */
    resolveStorageLocation: function (request) {
        let location = SERVICE.DefaultMediaStorageProviderRegistryService.resolveLocation(request);
        delete location.internalAbsolutePath;
        return Promise.resolve({
            code: 'SUC_MED_00002',
            data: location
        });
    },
    /**
     * Returns a Media-owned path-free upload inspection.
     *
     * @param {Object} request Desired upload descriptor and trusted request context.
     * @returns {Promise<Object>} Inspection response.
     */
    inspectUpload: function (request) {
        return SERVICE.DefaultMediaUploadService.inspectUpload(request).then(data => ({ code: 'SUC_MED_00004', data }));
    },
    /** Aggregates persisted CURRENT readiness without reading bytes or granting publication. */
    readReadiness: function (input, request) {
        return SERVICE.DefaultMediaReadinessService.read(input, request).then(data => ({ code: 'SUC_MED_00004', data }));
    },
    /**
     * Delegates a parsed media upload to the upload service.
     * @param {Object} request Parsed upload request.
     * @returns {Promise<Object>} Upload response.
     */
    uploadMedia: function (request) {
        return SERVICE.DefaultMediaUploadService.upload(request).then(media => ({
            code: 'SUC_MED_00004',
            data: media
        }));
    },
    /**
     * Imports checksum-verified path-free publication assets into the target runtime.
     *
     * @param {Object} request Publication asset import request.
     * @returns {Promise<Object>} Imported media descriptors.
     */
    importPublishedMediaAssets: function (request) {
        let assets = request.mediaAssets || request.assets || [];
        return SERVICE.DefaultMediaPublicationTransferService.importReferenced(assets, request).then(media => ({
            code: 'SUC_MED_00022',
            data: {
                imported: media.length,
                media: media
            }
        }));
    },
    /**
     * Replays checksum-verified publication assets to the replication location.
     *
     * @param {Object} request Publication replication request.
     * @returns {Promise<Object>} Replication reconciliation result.
     */
    reconcilePublishedMediaReplication: function (request) {
        let assets = request.mediaAssets || request.assets || [];
        return SERVICE.DefaultMediaPublicationTransferService.reconcileReplication(assets, request).then(result => ({
            code: 'SUC_MED_00023',
            data: result
        }));
    },
    /**
     * Retries due generic media replication obligations from the media-owned queue.
     *
     * @param {Object} request Retry request.
     * @returns {Promise<Object>} Retry result.
     */
    retryPendingMediaReplication: function (request) {
        return SERVICE.DefaultMediaPublicationTransferService.retryPendingReplication(request).then(result => ({
            code: 'SUC_MED_00024',
            data: result
        }));
    },
    /** Builds a generic physical media transfer manifest for publication. */
    buildArtifactTransferManifest: function (request) {
        return SERVICE.DefaultMediaArtifactPublicationService.buildTransferManifest(request).then(result => ({ code: 'SUC_MED_00029', data: result }));
    },
    /** Records a target import/publication receipt for physical media. */
    recordArtifactPublicationReceipt: function (request) {
        return SERVICE.DefaultMediaArtifactPublicationService.recordReceipt(request).then(result => ({ code: 'SUC_MED_00030', data: result }));
    },
    /** Resolves PROD/DR media role switch behavior without copying files directly. */
    switchProdDrMediaRoles: function (request) {
        return Promise.resolve({ code: 'SUC_MED_00031', data: SERVICE.DefaultMediaArtifactPublicationService.switchProdDrRoles(request) });
    },
    /** Returns dry-run cleanup candidates without persisting them. */
    previewCleanupCandidates: function (request) {
        return SERVICE.DefaultMediaCleanupLifecycleService.previewCandidates(request).then(result => ({
            code: 'SUC_MED_00025',
            data: result
        }));
    },
    /** Scans and persists cleanup candidates for operator review. */
    scanCleanupCandidates: function (request) {
        return SERVICE.DefaultMediaCleanupLifecycleService.scanCandidates(request).then(result => ({
            code: 'SUC_MED_00026',
            data: result
        }));
    },
    /** Marks one cleanup candidate passive without deleting physical media. */
    markCleanupCandidatePassive: function (request) {
        return SERVICE.DefaultMediaCleanupLifecycleService.markPassive(request).then(result => ({
            code: 'SUC_MED_00027',
            data: result
        }));
    },
    /** Runs approved passive-retention physical cleanup. */
    runPassiveRetentionCleanup: function (request) {
        return SERVICE.DefaultMediaCleanupLifecycleService.runRetentionCleanup(request).then(result => ({
            code: 'SUC_MED_00028',
            data: result
        }));
    },
    /** Delegates path-free Staged image listing. */
    listDraftImages: function (request) {
        return SERVICE.DefaultMediaDeliveryService.listDraftImages(request);
    },

    /** Delegates authenticated Staged raster delivery. */
    previewDraftImage: function (request) {
        return SERVICE.DefaultMediaDeliveryService.previewDraftImage(request);
    },

    /**
     * Resolves an authorized media content delivery descriptor.
     *
     * @param {Object} request Delivery request.
     * @returns {Promise<Object>} File response descriptor.
     */
    deliverMediaContent: function (request) {
        return SERVICE.DefaultMediaDeliveryService.deliver(request);
    }
};
