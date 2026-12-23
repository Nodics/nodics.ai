/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const mediaPolicy = require('../../utils/utils');

/**
 * @module nodics.wcms/media/src/service/reference/defaultMediaReferenceLookupService
 * @description Provides a bounded media-owned reference validation contract for domain modules.
 * @layer service
 * @owner media
 * @override Later layers may extend projection details while preserving media ownership of media item and media set lifecycle.
 */
const { isDeepStrictEqual } = require('node:util');

module.exports = {
    /** Initializes media reference lookup. */ init: function () { return Promise.resolve(true); },
    /** Completes media reference lookup initialization. */ postInit: function () { return Promise.resolve(true); },
    /** Returns effective reference lookup configuration. */
    policy: function (tenant) { return ((CONFIG.get('media', tenant) || {}).referenceLookup) || {}; },
    /** Extracts generated-service result items. */
    items: function (response) { return response && Array.isArray(response.result) ? response.result : []; },
    /** Validates remote route use is restricted to module identities. */
    validateServiceIdentity: function (request) {
        const auth = request?.authData;
        if (auth?.tokenType !== 'service' || typeof auth.serviceId !== 'string' || !auth.serviceId.trim() ||
            typeof request.tenant !== 'string' || !request.tenant.trim() || auth.tenant !== request.tenant) {
            throw new CLASSES.NodicsError('ERR_MED_00007', 'Media reference lookup requires an internal service identity');
        }
        return true;
    },
    /** Normalizes the reference type used by callers. */
    referenceType: function (input) {
        let type = String(input.referenceType || input.kind || '').toUpperCase();
        if (type === 'MEDIASET') type = 'MEDIA_SET';
        if (!['MEDIA', 'MEDIA_SET'].includes(type)) throw new CLASSES.NodicsError('ERR_MED_00007', 'Media reference type is invalid');
        return type;
    },
    /** Loads one active media-owned reference without exposing generated CRUD authority. */
    loadReference: async function (request, type, code) {
        let policy = this.policy(request?.tenant), maximum = Math.max(2, mediaPolicy.mediaPolicyInteger(policy, 'referenceLookup', 'maximumResults'));
        let service = type === 'MEDIA_SET' ? SERVICE.DefaultMediaSetService : SERVICE.DefaultMediaService;
        if (!service || typeof service.get !== 'function') throw new CLASSES.NodicsError('ERR_MED_00007', 'Media reference authority is unavailable');
        let statuses = mediaPolicy.mediaPolicyList(policy, 'referenceLookup', type === 'MEDIA_SET' ? 'activeMediaSetStatuses' : 'activeMediaStatuses');
        const query = { code: code, status: { $in: statuses.slice() } };
        let response = await service.get({ tenant: request.tenant, authData: request.authData, query: structuredClone(query), searchOptions: { pageNumber: 1, pageSize: maximum } });
        let items = this.items(response).filter(item => item.code === code && statuses.includes(item.status));
        if (items.length !== 1 || this.items(response).length !== 1 || !mediaPolicy.mediaPageConfirmed(response, items, maximum, true) ||
            (items[0]?.tenant !== undefined && items[0].tenant !== request.tenant)) {
            const error = new CLASSES.NodicsError('ERR_MED_00008', 'Active media reference is missing or ambiguous');
            // An affirmative generated empty read precedes any caller write. A
            // later import phase may hydrate the selected Media dependency.
            // Ambiguity, denied/provider reads and malformed evidence never retry.
            if (response && response.code === 'SUC_FIND_00000' && response.count === 0 &&
                Array.isArray(response.result) && response.result.length === 0 &&
                isDeepStrictEqual(response.query, query) && !response.error &&
                (response.total === undefined || response.total === 0) &&
                (response.success === undefined || response.success === true) &&
                (response.acknowledged === undefined || response.acknowledged === true) &&
                (response.errors === undefined || response.errors === null ||
                    Array.isArray(response.errors) && response.errors.length === 0) &&
                [response.responseCode, response.statusCode].every(status => status === undefined ||
                    Number(status) >= 200 && Number(status) < 300)) {
                error.metadata = Object.assign({}, error.metadata, {
                    importRetry: { kind: 'DEPENDENCY', writeOutcome: 'NOT_APPLIED' }
                });
            }
            throw error;
        }
        return items[0];
    },
    /** Returns a minimal projection safe for caller-module reference validation. */
    project: function (type, item) {
        if (type === 'MEDIA_SET') return { referenceType: type, code: item.code, enterpriseCode: item.enterpriseCode, mediaType: item.mediaType, businessPurpose: item.businessPurpose, status: item.status };
        return { referenceType: type, code: item.code, folderCode: item.folderCode, formatCode: item.formatCode, providerCode: item.providerCode, access: item.access, mimeType: item.mimeType, extension: item.extension, sizeBytes: item.sizeBytes, businessPurpose: item.businessPurpose, enterpriseCode: item.enterpriseCode, ownerType: item.ownerType, ownerReference: item.ownerReference, checksum: item.checksum, originalFileName: item.originalFileName, reusable: item.reusable === true, retentionUntil: item.retentionUntil, status: item.status };
    },
    /** Performs local reference validation for co-hosted modules. */
    validateInternal: async function (request) {
        request = request || {};
        let input = request.body || request, type = this.referenceType(input), code = input.referenceCode || input.code;
        if (!code) throw new CLASSES.NodicsError('ERR_MED_00007', 'Media reference code is required');
        const auth = request.authData || {};
        if ((auth.tenant !== undefined && auth.tenant !== request.tenant) ||
            (auth.enterpriseCode !== undefined && auth.entCode && auth.entCode !== auth.enterpriseCode))
            throw new CLASSES.NodicsError('ERR_MED_00007', 'Media reference context mismatch');
        const item = await this.loadReference(request, type, code);
        const enterprise = auth.entCode || auth.enterpriseCode;
        if ((item.enterpriseCode && item.enterpriseCode !== enterprise) ||
            (input.ownerReference && item.ownerReference !== input.ownerReference))
            throw new CLASSES.NodicsError('ERR_MED_00007', 'Media reference outside authorized scope');
        return this.project(type, item);
    },
    /** Validates a purpose-bound media reference without exposing storage paths or delivery URLs. */
    validatePurposeBound: async function (request) {
        let input = request.body || request, projection = await this.validateInternal(Object.assign({}, request, { body: { referenceType: 'MEDIA', referenceCode: input.mediaCode || input.referenceCode } }));
        if (input.requiredAccess && projection.access !== input.requiredAccess) throw new CLASSES.NodicsError('ERR_MED_00007', 'Media access does not satisfy the purpose-bound policy');
        if (input.businessPurpose && projection.businessPurpose !== input.businessPurpose && projection.folderCode !== input.businessPurpose) throw new CLASSES.NodicsError('ERR_MED_00007', 'Media purpose does not satisfy the owner policy');
        if (input.enterpriseCode && projection.enterpriseCode && projection.enterpriseCode !== input.enterpriseCode) throw new CLASSES.NodicsError('ERR_MED_00007', 'Media enterprise scope does not satisfy the owner policy');
        if (input.allowedMimeTypes && !input.allowedMimeTypes.includes(projection.mimeType)) throw new CLASSES.NodicsError('ERR_MED_00007', 'Media MIME type does not satisfy the owner policy');
        if (input.maximumSizeBytes && Number(projection.sizeBytes || 0) > Number(input.maximumSizeBytes)) throw new CLASSES.NodicsError('ERR_MED_00007', 'Media size exceeds the owner policy');
        if (projection.retentionUntil != null) {
            const withinRetention = mediaPolicy.mediaTimestamp(projection.retentionUntil) > Date.now();
            if (!withinRetention) throw new CLASSES.NodicsError('ERR_MED_00008', 'Media retention is expired or invalid');
        }
        if (input.ownerReference && projection.ownerReference && projection.ownerReference !== input.ownerReference && projection.reusable !== true) throw new CLASSES.NodicsError('ERR_MED_00007', 'Media reuse is not allowed for this owner');
        return projection;
    },
    /** Validates remote service identity and returns a bounded media reference result. */
    validate: async function (request) {
        this.validateServiceIdentity(request);
        const tenant = request.tenant, auth = structuredClone(request.authData);
        const data = await this.validateInternal({ ...request, authData: structuredClone(auth) });
        if (request.tenant !== tenant || !isDeepStrictEqual(request.authData, auth))
            throw new CLASSES.NodicsError('ERR_MED_00007', 'Media reference principal changed during lookup');
        return { code: 'SUC_MED_00003', data };
    }
};
