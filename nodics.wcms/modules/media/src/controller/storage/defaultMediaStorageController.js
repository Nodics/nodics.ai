/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.wcms/media/src/controller/storage/defaultMediaStorageController
 * @description Exposes media storage policy and location controller operations.
 * @layer controller
 * @owner media
 * @override Later layers may add upload endpoints after media-owned multipart intake exists.
 */
module.exports = {
    /** Review the current private upload without transferring control of the asset. */
    customerReleaseDecision: function(request,callback) {
        request.httpResponse?.setHeader?.('Cache-Control','no-store');
        const promise=FACADE.DefaultMediaStorageFacade.customerReleaseDecision(request);
        return callback ? promise.then(value=>callback(null,value),callback) : promise;
    },
    /** Receive an exact owner repair handoff. */
    receiveRepair: function (request, callback) {
        request.httpResponse?.setHeader?.('Cache-Control','no-store');
        const result = FACADE.DefaultMediaStorageFacade.receiveRepair(request).then(result => ({code:'SUC_SYS_00000',result}));
        return callback ? result.then(value => callback(null,value),callback) : result;
    },
    /** Maps a fixed publication action while discarding body-supplied tenant, auth and transaction contexts. */
    invokeRetainedPublication: function (operation, request, callback) {
        const promise = Promise.resolve().then(() => {
            const input = request && request.httpRequest && request.httpRequest.body || {};
            const context = { tenant: request.tenant, authData: request.authData,
                requestId: request.requestId, correlationId: request.correlationId, httpRequest: request.httpRequest };
            return FACADE.DefaultMediaStorageFacade.retainedPublication(operation, input, context);
        });
        if (!callback) return promise;
        return promise.then(result => callback(null, result), callback);
    },
    /** Prepares or activates exact retained Media content. */
    deployRetainedPublication: function (request, callback) { return this.invokeRetainedPublication('deploy', request, callback); },
    /** Captures exact metadata and bytes before requesting governed Process approval. */
    createRetainedPublication: function (request, callback) {
        const promise = Promise.resolve().then(() => {
            const http = request.httpRequest || {};
            if (request.httpResponse && typeof request.httpResponse.setHeader === 'function') request.httpResponse.setHeader('Cache-Control', 'no-store');
            if (Object.keys(http.query || {}).length) SERVICE.DefaultMediaLibraryService.fail();
            return FACADE.DefaultMediaLibraryFacade.requestPublication(http.body || {}, {
                tenant: request.tenant, authData: request.authData,
                requestId: request.requestId, correlationId: request.correlationId,
                httpRequest: { headers: { authorization: (http.headers || {}).authorization || (http.headers || {}).Authorization } }
            });
        }).then(result => ({ code: 'SUC_SYS_00000', result })).catch(() => {
            throw new CLASSES.NodicsError('ERR_MED_00023', 'Media library operation is unavailable or invalid');
        });
        if (!callback) return promise;
        return promise.then(result => callback(null, result), callback);
    },
    /** Checks stored Staged publication intent for an authenticated target runtime. */
    authorizeRetainedPublication: function (request, callback) { return this.invokeRetainedPublication('authorizeTarget', request, callback); },
    /** Returns active Media publication evidence. */
    retainedPublicationStatus: function (request, callback) { return this.invokeRetainedPublication('getStatus', request, callback); },
    /** Restores an exact retained Media release. */
    rollbackRetainedPublication: function (request, callback) { return this.invokeRetainedPublication('rollback', request, callback); },
    /** Verifies retained Media content without mutating pointers or deleting files. */
    reconcileRetainedPublication: function (request, callback) { return this.invokeRetainedPublication('reconcile', request, callback); },
    /** Delegates only the fixed Media Process action to the shared claimed-decision bridge. */
    applyPublicationDecision: function (request, callback) { return this.invokeRetainedPublication('applyPublicationDecision', request, callback); },
    /**
     * Initializes the media storage controller.
     *
     * @returns {Promise<boolean>} Resolves when initialization is complete.
     */
    init: function () {
        return Promise.resolve(true);
    },
    /**
     * Finalizes the media storage controller.
     *
     * @returns {Promise<boolean>} Resolves when post-initialization is complete.
     */
    postInit: function () {
        return Promise.resolve(true);
    },
    /**
     * Resolves the upload policy for a media folder.
     *
     * @param {Object} request Nodics request wrapper.
     * @param {Function} callback Optional callback used by router pipeline.
     * @returns {Promise<Object>|void} Policy response or callback result.
     */
    resolveStoragePolicy: function (request, callback) {
        let body = request && request.httpRequest && request.httpRequest.body || {};
        let input = Object.assign({}, body, {
            tenant: request && request.tenant,
            authData: request && request.authData
        });
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.resolveStoragePolicy(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.resolveStoragePolicy(input);
        }
    },
    /**
     * Lists safe backend-owned media source context metadata.
     *
     * @param {Object} request Nodics request wrapper.
     * @param {Function} callback Optional callback used by router pipeline.
     * @returns {Promise<Object>|void} Context metadata response or callback result.
     */
    listMediaContexts: function (request, callback) {
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.listMediaContexts({ tenant: request?.tenant }).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.listMediaContexts({ tenant: request?.tenant });
        }
    },
    /**
     * Returns safe storage provider summary metadata.
     *
     * @param {Object} request Nodics request wrapper.
     * @param {Function} callback Optional callback used by router pipeline.
     * @returns {Promise<Object>|void} Provider summary response or callback result.
     */
    summarizeStorageProviders: function (request, callback) {
        let input = {
            tenant: request && request.tenant,
            authData: request && request.authData
        };
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.summarizeStorageProviders(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.summarizeStorageProviders(input);
        }
    },
    /**
     * Creates or updates a backend-owned media folder policy.
     *
     * @param {Object} request Nodics request wrapper.
     * @param {Function} callback Optional callback used by router pipeline.
     * @returns {Promise<Object>|void} Folder policy response or callback result.
     */
    saveFolderPolicy: function (request, callback) {
        let body = request && request.httpRequest && request.httpRequest.body || {};
        let params = request && request.httpRequest && request.httpRequest.params || {};
        let input = Object.assign({}, body, params, {
            tenant: request && request.tenant,
            authData: request && request.authData
        });
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.saveFolderPolicy(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.saveFolderPolicy(input);
        }
    },
    /**
     * Creates a backend-owned media folder policy.
     *
     * @param {Object} request Nodics request wrapper.
     * @param {Function} callback Optional callback used by router pipeline.
     * @returns {Promise<Object>|void} Folder policy response or callback result.
     */
    createFolderPolicy: function (request, callback) {
        let body = request && request.httpRequest && request.httpRequest.body || {};
        let input = Object.assign({}, body, {
            create: true,
            tenant: request && request.tenant,
            authData: request && request.authData
        });
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.saveFolderPolicy(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.saveFolderPolicy(input);
        }
    },
    /**
     * Activates a backend-owned media folder policy.
     *
     * @param {Object} request Nodics request wrapper.
     * @param {Function} callback Optional callback used by router pipeline.
     * @returns {Promise<Object>|void} Folder policy response or callback result.
     */
    activateFolderPolicy: function (request, callback) {
        let params = request && request.httpRequest && request.httpRequest.params || {};
        let input = {
            folderCode: params.folderCode,
            tenant: request && request.tenant,
            authData: request && request.authData
        };
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.activateFolderPolicy(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.activateFolderPolicy(input);
        }
    },
    /**
     * Deactivates a backend-owned media folder policy.
     *
     * @param {Object} request Nodics request wrapper.
     * @param {Function} callback Optional callback used by router pipeline.
     * @returns {Promise<Object>|void} Folder policy response or callback result.
     */
    deactivateFolderPolicy: function (request, callback) {
        let params = request && request.httpRequest && request.httpRequest.params || {};
        let input = {
            folderCode: params.folderCode,
            tenant: request && request.tenant,
            authData: request && request.authData
        };
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.deactivateFolderPolicy(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.deactivateFolderPolicy(input);
        }
    },
    /**
     * Updates a backend-owned media format policy.
     *
     * @param {Object} request Nodics request wrapper.
     * @param {Function} callback Optional callback used by router pipeline.
     * @returns {Promise<Object>|void} Format policy response or callback result.
     */
    saveFormatPolicy: function (request, callback) {
        let body = request && request.httpRequest && request.httpRequest.body || {};
        let params = request && request.httpRequest && request.httpRequest.params || {};
        let input = Object.assign({}, body, params, {
            tenant: request && request.tenant,
            authData: request && request.authData
        });
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.saveFormatPolicy(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.saveFormatPolicy(input);
        }
    },
    /**
     * Creates a backend-owned media format policy.
     *
     * @param {Object} request Nodics request wrapper.
     * @param {Function} callback Optional callback used by router pipeline.
     * @returns {Promise<Object>|void} Format policy response or callback result.
     */
    createFormatPolicy: function (request, callback) {
        let body = request && request.httpRequest && request.httpRequest.body || {};
        let input = Object.assign({}, body, {
            create: true,
            tenant: request && request.tenant,
            authData: request && request.authData
        });
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.saveFormatPolicy(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.saveFormatPolicy(input);
        }
    },
    /**
     * Activates a backend-owned media format policy.
     *
     * @param {Object} request Nodics request wrapper.
     * @param {Function} callback Optional callback used by router pipeline.
     * @returns {Promise<Object>|void} Format policy response or callback result.
     */
    activateFormatPolicy: function (request, callback) {
        let params = request && request.httpRequest && request.httpRequest.params || {};
        let input = {
            formatCode: params.formatCode,
            tenant: request && request.tenant,
            authData: request && request.authData
        };
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.activateFormatPolicy(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.activateFormatPolicy(input);
        }
    },
    /**
     * Deactivates a backend-owned media format policy.
     *
     * @param {Object} request Nodics request wrapper.
     * @param {Function} callback Optional callback used by router pipeline.
     * @returns {Promise<Object>|void} Format policy response or callback result.
     */
    deactivateFormatPolicy: function (request, callback) {
        let params = request && request.httpRequest && request.httpRequest.params || {};
        let input = {
            formatCode: params.formatCode,
            tenant: request && request.tenant,
            authData: request && request.authData
        };
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.deactivateFormatPolicy(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.deactivateFormatPolicy(input);
        }
    },
    /** Adds a media set entry. */
    addMediaSetEntry: function (request, callback) {
        let body = request && request.httpRequest && request.httpRequest.body || {};
        let params = request && request.httpRequest && request.httpRequest.params || {};
        let input = Object.assign({}, body, params, { tenant: request && request.tenant, authData: request && request.authData });
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.addMediaSetEntry(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.addMediaSetEntry(input);
        }
    },
    /** Updates a media set entry. */
    updateMediaSetEntry: function (request, callback) {
        let body = request && request.httpRequest && request.httpRequest.body || {};
        let params = request && request.httpRequest && request.httpRequest.params || {};
        let input = Object.assign({}, body, params, { tenant: request && request.tenant, authData: request && request.authData });
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.updateMediaSetEntry(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.updateMediaSetEntry(input);
        }
    },
    /** Removes a media set entry. */
    removeMediaSetEntry: function (request, callback) {
        let params = request && request.httpRequest && request.httpRequest.params || {};
        let input = Object.assign({}, params, { tenant: request && request.tenant, authData: request && request.authData });
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.removeMediaSetEntry(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.removeMediaSetEntry(input);
        }
    },
    /** Reorders media set entries. */
    reorderMediaSetEntries: function (request, callback) {
        let body = request && request.httpRequest && request.httpRequest.body || {};
        let params = request && request.httpRequest && request.httpRequest.params || {};
        let input = Object.assign({}, body, params, { tenant: request && request.tenant, authData: request && request.authData });
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.reorderMediaSetEntries(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.reorderMediaSetEntries(input);
        }
    },
    /** Marks one media set entry primary. */
    setPrimaryMediaSetEntry: function (request, callback) {
        let params = request && request.httpRequest && request.httpRequest.params || {};
        let input = Object.assign({}, params, { tenant: request && request.tenant, authData: request && request.authData });
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.setPrimaryMediaSetEntry(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.setPrimaryMediaSetEntry(input);
        }
    },
    /** Expose a private page of references due for review, without recording delivery. */
    dueRightsNotices: function (request,callback) {
        request.httpResponse?.setHeader?.('Cache-Control','no-store');
        const result = FACADE.DefaultMediaStorageFacade.dueRightsNotices({tenant:request.tenant,authData:request.authData,
            after:request.httpRequest.query?.after});
        return callback ? result.then(value=>callback(null,value),callback) : result;
    },
    /** Keep recipient identity and scope on the authenticated request. */
    rightsNotice: function (request,callback) {
        request.httpResponse?.setHeader?.('Cache-Control','no-store');
        const http = request.httpRequest;
        const result = FACADE.DefaultMediaStorageFacade.rightsNotice({tenant:request.tenant,authData:request.authData,
            referenceCode:http.params.referenceCode, acknowledge:http.body?.acknowledge});
        return callback ? result.then(value=>callback(null,value),callback) : result;
    },
    /** Prepare the exact persisted use selected in the signed Media workspace. */
    inspectMediaReference: function (request, callback) {
        const result = FACADE.DefaultMediaStorageFacade.inspectMediaReference({ tenant: request.tenant,
            authData: request.authData, referenceCode: request.httpRequest.params.referenceCode });
        return callback ? result.then(value => callback(null, value), callback) : result;
    },
    /** Approves one media reference for target usage. */
    approveMediaReference: function (request, callback) {
        let body = request && request.httpRequest && request.httpRequest.body || {};
        let params = request && request.httpRequest && request.httpRequest.params || {};
        const input = { ...body, referenceCode: params.referenceCode, tenant: request.tenant, authData: request.authData };
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.approveMediaReference(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.approveMediaReference(input);
        }
    },
    /** Activates one approved media reference. */
    activateMediaReference: function (request, callback) {
        let body = request && request.httpRequest && request.httpRequest.body || {};
        let params = request && request.httpRequest && request.httpRequest.params || {};
        const input = { ...body, referenceCode: params.referenceCode, tenant: request.tenant, authData: request.authData };
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.activateMediaReference(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.activateMediaReference(input);
        }
    },
    /** Deactivates one media reference while retaining rollback evidence. */
    deactivateMediaReference: function (request, callback) {
        let body = request && request.httpRequest && request.httpRequest.body || {};
        let params = request && request.httpRequest && request.httpRequest.params || {};
        const input = { ...body, referenceCode: params.referenceCode, tenant: request.tenant, authData: request.authData };
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.deactivateMediaReference(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.deactivateMediaReference(input);
        }
    },
    /**
     * Resolves a safe provider storage location for a media descriptor.
     *
     * @param {Object} request Nodics request wrapper.
     * @param {Function} callback Optional callback used by router pipeline.
     * @returns {Promise<Object>|void} Location response or callback result.
     */
    resolveStorageLocation: function (request, callback) {
        let body = request && request.httpRequest && request.httpRequest.body || {};
        let input = Object.assign({}, body, {
            tenant: request && request.tenant,
            authData: request && request.authData
        });
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.resolveStorageLocation(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.resolveStorageLocation(input);
        }
    },
    /**
     * Inspects desired upload bytes through the trusted tenant and principal.
     *
     * @param {Object} request Nodics request wrapper containing the desired descriptor.
     * @param {Function} callback Optional callback used by router pipeline.
     * @returns {Promise<Object>|void} Inspection response or callback result.
     */
    inspectUpload: function (request, callback) {
        const body = request && request.httpRequest && request.httpRequest.body || {};
        const input = Object.assign({}, body, { tenant: request && request.tenant, authData: request && request.authData });
        const result = FACADE.DefaultMediaStorageFacade.inspectUpload(input);
        if (callback) return result.then(value => callback(null, value), error => callback(error));
        return result;
    },
    /** Reads one bounded Media-owned metadata aggregate through the authenticated facade. */
    readReadiness: function (request, callback) {
        const result = Promise.resolve().then(() => {
            if (request.httpResponse && typeof request.httpResponse.setHeader === 'function') request.httpResponse.setHeader('Cache-Control', 'no-store');
            const http = request.httpRequest || {};
            if (Object.keys(http.query || {}).length) SERVICE.DefaultMediaLibraryService.fail();
            return FACADE.DefaultMediaStorageFacade.readReadiness(http.body || {}, { tenant: request.tenant, authData: request.authData });
        }).catch(() => { throw new CLASSES.NodicsError('ERR_MED_00023', 'Media readiness evidence is unavailable'); });
        if (callback) return result.then(value => callback(null, value), error => callback(error));
        return result;
    },
    /**
     * Stores one media-parsed media upload through media.
     * @param {Object} request Nodics request wrapper containing `httpRequest.files`.
     * @param {Function} callback Optional callback used by router pipeline.
     * @returns {Promise<Object>|void} Upload response or callback result.
     */
    uploadMedia: function (request, callback) {
        let body = request && request.httpRequest && request.httpRequest.body || {};
        let files = request && request.httpRequest && request.httpRequest.files || [];
        let versionId = body.versionId;
        if (versionId !== undefined) {
            if (typeof versionId === 'string' && /^(0|[1-9][0-9]*)$/.test(versionId)) versionId = Number(versionId);
            if (!Number.isSafeInteger(versionId) || versionId < 0) {
                const error = new CLASSES.NodicsError('ERR_MED_00014', 'Media versionId must be one nonnegative safe integer');
                if (callback) return callback(error);
                return Promise.reject(error);
            }
        }
        let input = Object.assign({}, body, {
            tenant: request && request.tenant,
            authData: request && request.authData,
            versionId: versionId,
            files: files
        });
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.uploadMedia(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.uploadMedia(input);
        }
    },
    /**
     * Imports path-free media publication assets through the internal publication boundary.
     *
     * @param {Object} request Nodics request wrapper.
     * @param {Function} callback Optional callback used by router pipeline.
     * @returns {Promise<Object>|void} Imported media response.
     */
    importPublishedMediaAssets: function (request, callback) {
        let body = request && request.httpRequest && request.httpRequest.body || {};
        let input = Object.assign({}, body, {
            tenant: request && request.tenant,
            authData: request && request.authData
        });
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.importPublishedMediaAssets(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.importPublishedMediaAssets(input);
        }
    },
    /**
     * Replays path-free media publication assets to the replication target.
     *
     * @param {Object} request Nodics request wrapper.
     * @param {Function} callback Optional callback used by router pipeline.
     * @returns {Promise<Object>|void} Replication reconciliation response.
     */
    reconcilePublishedMediaReplication: function (request, callback) {
        let body = request && request.httpRequest && request.httpRequest.body || {};
        let input = Object.assign({}, body, {
            tenant: request && request.tenant,
            authData: request && request.authData
        });
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.reconcilePublishedMediaReplication(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.reconcilePublishedMediaReplication(input);
        }
    },
    /**
     * Retries due generic media replication obligations.
     *
     * @param {Object} request Nodics request wrapper.
     * @param {Function} callback Optional callback used by router pipeline.
     * @returns {Promise<Object>|void} Retry response.
     */
    retryPendingMediaReplication: function (request, callback) {
        let body = request && request.httpRequest && request.httpRequest.body || {};
        let input = Object.assign({}, body, {
            tenant: request && request.tenant,
            authData: request && request.authData
        });
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.retryPendingMediaReplication(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.retryPendingMediaReplication(input);
        }
    },
    /** Builds a generic physical media transfer manifest. */
    buildArtifactTransferManifest: function (request, callback) {
        let body = request && request.httpRequest && request.httpRequest.body || {};
        let input = Object.assign({}, body, { tenant: request && request.tenant, authData: request && request.authData });
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.buildArtifactTransferManifest(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.buildArtifactTransferManifest(input);
        }
    },
    /** Records a physical media publication receipt. */
    recordArtifactPublicationReceipt: function (request, callback) {
        let body = request && request.httpRequest && request.httpRequest.body || {};
        let input = Object.assign({}, body, { tenant: request && request.tenant, authData: request && request.authData });
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.recordArtifactPublicationReceipt(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.recordArtifactPublicationReceipt(input);
        }
    },
    /** Resolves PROD/DR media role switch behavior. */
    switchProdDrMediaRoles: function (request, callback) {
        let body = request && request.httpRequest && request.httpRequest.body || {};
        let input = Object.assign({}, body, { tenant: request && request.tenant, authData: request && request.authData });
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.switchProdDrMediaRoles(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.switchProdDrMediaRoles(input);
        }
    },
    /** Previews media cleanup candidates without persistence. */
    previewCleanupCandidates: function (request, callback) {
        let body = request && request.httpRequest && request.httpRequest.body || {};
        const input = { mediaCode: body.mediaCode, batchSize: body.batchSize,
            tenant: request.tenant, authData: request.authData };
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.previewCleanupCandidates(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.previewCleanupCandidates(input);
        }
    },
    /** Scans and persists media cleanup candidates. */
    scanCleanupCandidates: function (request, callback) {
        let body = request && request.httpRequest && request.httpRequest.body || {};
        const input = { mediaCode: body.mediaCode, batchSize: body.batchSize,
            tenant: request.tenant, authData: request.authData };
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.scanCleanupCandidates(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.scanCleanupCandidates(input);
        }
    },
    /** Marks one media cleanup candidate passive. */
    markCleanupCandidatePassive: function (request, callback) {
        let body = request && request.httpRequest && request.httpRequest.body || {};
        let params = request && request.httpRequest && request.httpRequest.params || {};
        const input = { candidateCode: params.candidateCode, reason: body.reason,
            tenant: request.tenant, authData: request.authData };
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.markCleanupCandidatePassive(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.markCleanupCandidatePassive(input);
        }
    },
    /** Runs approved passive-retention cleanup. */
    runPassiveRetentionCleanup: function (request, callback) {
        let body = request && request.httpRequest && request.httpRequest.body || {};
        const input = { candidateCode: body.candidateCode, statuses: body.statuses, batchSize: body.batchSize,
            tenant: request.tenant, authData: request.authData };
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.runPassiveRetentionCleanup(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.runPassiveRetentionCleanup(input);
        }
    },
    /** Returns path-free choices for the Staged content author. */
    listDraftImages: function (request, callback) {
        if (request.httpResponse?.setHeader) request.httpResponse.setHeader('Cache-Control', 'no-store');
        const result = FACADE.DefaultMediaStorageFacade.listDraftImages({
            tenant: request.tenant,
            authData: request.authData,
            query: request.httpRequest?.query || request.query
        }).then(data => ({ code: 'SUC_MED_00032', data }));
        return callback ? result.then(value => callback(null, value), callback) : result;
    },
    /** Serves a scoped Staged raster to an authorized author. */
    previewDraftImage: function (request, callback) {
        const input = {
            tenant: request.tenant,
            authData: request.authData,
            params: request.httpRequest?.params || request.params,
            formatCode: request.httpRequest?.query?.formatCode
        };
        const result = FACADE.DefaultMediaStorageFacade.previewDraftImage(input);
        return callback ? result.then(value => callback(null, value), callback) : result;
    },
    /**
     * Delivers authorized media content by media code.
     *
     * @param {Object} request Nodics request wrapper.
     * @param {Function} callback Optional callback used by router pipeline.
     * @returns {Promise<Object>|void} File response descriptor or callback result.
     */
    deliverMediaContent: function (request, callback) {
        let params = Object.assign(
            {},
            request && request.params || {},
            request && request.httpRequest && request.httpRequest.params || {}
        );
        let query = Object.assign(
            {},
            request && request.query || {},
            request && request.httpRequest && request.httpRequest.query || {}
        );
        let input = {
            tenant: request && request.tenant,
            authData: request && request.authData,
            params: params,
            query: query
        };
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.deliverMediaContent(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.deliverMediaContent(input);
        }
    },
    /**
     * Downloads authorized media content by media code.
     *
     * @param {Object} request Nodics request wrapper.
     * @param {Function} callback Optional callback used by router pipeline.
     * @returns {Promise<Object>|void} File response descriptor or callback result.
     */
    downloadMediaContent: function (request, callback) {
        let params = Object.assign(
            {},
            request && request.params || {},
            request && request.httpRequest && request.httpRequest.params || {}
        );
        let query = Object.assign(
            {},
            request && request.query || {},
            request && request.httpRequest && request.httpRequest.query || {}
        );
        let input = {
            tenant: request && request.tenant,
            authData: request && request.authData,
            params: params,
            query: query,
            download: true
        };
        if (callback) {
            return FACADE.DefaultMediaStorageFacade.deliverMediaContent(input).then(success => callback(null, success), callback);
        } else {
            return FACADE.DefaultMediaStorageFacade.deliverMediaContent(input);
        }
    }
};
