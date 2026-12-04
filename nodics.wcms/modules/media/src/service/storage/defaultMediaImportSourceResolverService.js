/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const mediaPolicy = require('../../utils/utils');

/**
 * @module nodics.wcms/media/src/service/storage/defaultMediaImportSourceResolverService
 * @description Resolves backend-only media descriptors that nImport can stage as governed import sources.
 * @layer service
 * @owner media
 * @override Later storage providers may override readable-source resolution while preserving media upload and storage authority.
 */
module.exports = {

    /** Initializes media import source resolver. */
    init: function () {
        return Promise.resolve(true);
    },

    /** Finalizes media import source resolver. */
    postInit: function () {
        return Promise.resolve(true);
    },

    /**
     * Returns effective media import-source policy.
     *
     * @returns {Object} Import-source policy.
     */
    policy: function (tenant) {
        let media = CONFIG && CONFIG.get ? (CONFIG.get('media', tenant) || {}) : {};
        let lookup = media.importSource || {};
        return {
            allowedFolders: mediaPolicy.mediaPolicyList(lookup, 'importSource', 'allowedFolders'),
            allowedFormats: mediaPolicy.mediaPolicyList(lookup, 'importSource', 'allowedFormats'),
            validationOnlyFolders: mediaPolicy.mediaPolicyList(lookup, 'importSource', 'validationOnlyFolders'),
            validationOnlyFormats: mediaPolicy.mediaPolicyList(lookup, 'importSource', 'validationOnlyFormats'),
            allowedStatuses: mediaPolicy.mediaPolicyList(lookup, 'importSource', 'allowedStatuses'),
            maximumResults: Math.max(2, mediaPolicy.mediaPolicyInteger(lookup, 'importSource', 'maximumResults'))
        };
    },

    /**
     * Resolves one media item into a backend-only import source descriptor.
     *
     * @param {Object} request Media import-source request.
     * @returns {Promise<Object>} Trusted backend descriptor.
     */
    resolve: async function (request) {
        request = request || {};
        let mediaCode = request.mediaCode || request.code || (request.source && request.source.mediaCode);
        if (!mediaCode) {
            throw new CLASSES.NodicsError('ERR_MED_00011', 'Media code is required for import source resolution');
        }
        let media = await this.loadMedia(request, mediaCode);
        this.validateImportSourceMedia(media, request);
        let source = SERVICE.DefaultMediaStorageProviderRegistryService.resolveImportSource({
            tenant: request.tenant,
            authData: request.authData,
            providerCode: media.providerCode,
            storageKey: media.storageKey,
            originalFileName: media.originalFileName,
            storedFileName: media.storedFileName,
            mimeType: media.mimeType,
            extension: media.extension,
            sizeBytes: media.sizeBytes,
            checksum: media.checksum,
            checksumAlgorithm: media.checksumAlgorithm
        });
        return {
            mediaCode: media.code,
            folderCode: media.folderCode,
            formatCode: media.formatCode,
            providerCode: media.providerCode,
            fileName: source.fileName,
            mimeType: source.mimeType,
            extension: source.extension,
            sizeBytes: source.sizeBytes,
            checksum: source.checksum,
            checksumAlgorithm: source.checksumAlgorithm,
            source: source
        };
    },

    /**
     * Loads one active media model through the generated media service.
     *
     * @param {Object} request Media source request.
     * @param {string} mediaCode Media code.
     * @returns {Promise<Object>} Media model.
     */
    loadMedia: async function (request, mediaCode) {
        let service = SERVICE.DefaultMediaService;
        if (!service || typeof service.get !== 'function') {
            throw new CLASSES.NodicsError('ERR_MED_00009', 'Media metadata service is unavailable');
        }
        let policy = this.policy(request?.tenant);
        let response = await service.get({
            tenant: request.tenant,
            authData: request.authData,
            query: {
                code: mediaCode,
                status: { $in: policy.allowedStatuses }
            },
            searchOptions: { pageNumber: 1, pageSize: policy.maximumResults }
        });
        let items = this.items(response).filter(item => item?.code === mediaCode && policy.allowedStatuses.includes(item.status));
        if (items.length !== 1 || this.items(response).length !== 1 || !mediaPolicy.mediaPageConfirmed(response, items, policy.maximumResults, true) ||
            (items[0]?.tenant !== undefined && items[0].tenant !== request.tenant)) {
            throw new CLASSES.NodicsError('ERR_MED_00011', 'Media import source is missing or ambiguous');
        }
        return items[0];
    },

    /**
     * Extracts generated-service result items.
     *
     * @param {Object} response Generated service response.
     * @returns {Object[]} Result items.
     */
    items: function (response) {
        if (!response) return [];
        if (Array.isArray(response.result)) return response.result;
        if (response.result) return [response.result];
        if (Array.isArray(response.data)) return response.data;
        if (response.data) return [response.data];
        return [];
    },

    /**
     * Validates that a media item may be consumed by import.
     *
     * @param {Object} media Media model.
     * @param {Object} request Import-source request.
     * @returns {boolean} True when valid.
     */
    validateImportSourceMedia: function (media, request) {
        let policy = this.policy(request?.tenant);
        let validationOnly = request && (request.validationOnly === true || request.options && request.options.validateOnly === true);
        let allowedFolders = validationOnly ? policy.allowedFolders.concat(policy.validationOnlyFolders) : policy.allowedFolders;
        let allowedFormats = validationOnly ? policy.allowedFormats.concat(policy.validationOnlyFormats) : policy.allowedFormats;
        if (!allowedFolders.includes(media.folderCode)) {
            throw new CLASSES.NodicsError('ERR_MED_00011', 'Media folder is not allowed for import sources');
        }
        if (media.formatCode && allowedFormats.length && !allowedFormats.includes(media.formatCode)) {
            throw new CLASSES.NodicsError('ERR_MED_00011', 'Media format is not allowed for import sources');
        }
        if (!media.providerCode || !media.storageKey) {
            throw new CLASSES.NodicsError('ERR_MED_00011', 'Media import source storage metadata is incomplete');
        }
        return true;
    }
};
