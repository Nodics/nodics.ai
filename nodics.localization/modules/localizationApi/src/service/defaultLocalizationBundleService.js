/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
const { createHash } = require('node:crypto');
const zlib = require('zlib');
/** @module localizationApi/service/DefaultLocalizationBundleService @description Projects published immutable releases into allow-listed public runtime bundles with ETag and optional gzip transport metadata. @layer service @owner localizationApi @override Cache transports may vary while preserving scope, exposure, version, and checksum boundaries. */
module.exports = {
    /** Validates the layered API bounds before any repository read. */
    configuration: function (tenant) {
        const config = CONFIG.get('localization', tenant)?.api;
        const result = { ...config };
        for (const field of ['maximumNamespaces', 'maximumBundleKeys', 'compressionThresholdBytes', 'contractVersion']) {
            const raw = config?.[field];
            const value = typeof raw === 'string' && raw.trim() ? Number(raw) : raw;
            if (!Number.isSafeInteger(value) || value < 0) throw this.error('ERR_LAPI_00002', 'Invalid localization API setting: ' + field);
            result[field] = value;
        }
        return result;
    },
    /** Returns only public messages from the exact Online scope and revision. */
    get: async function (request) {
        const config = this.configuration(request?.tenant);
        this.validateRequest(request, config);
        const repository = SERVICE.DefaultLocalizationReleaseManagementService.repository(request.tenant);
        const online = await repository.getOnline(request.scopeCode, request);
        const version = online?.version || online?.releaseVersion;
        if (!version || online.active === false) throw this.error('ERR_LAPI_00001', 'Published localization release is unavailable');
        const release = await repository.getRelease(version, request);
        if (release?.version !== version || release.active === false || ['tenant', 'scopeCode', 'channel', 'locale'].some(field => release[field] !== request[field])) {
            throw this.error('ERR_LAPI_00001', 'Published localization release is unavailable');
        }
        SERVICE.DefaultLocalizationReleaseManagementService.validate(release, request.tenant);
        const exposures = CONFIG.get('localization', request.tenant)?.authority?.publicExposures;
        const publicAdmitted = Array.isArray(exposures) && exposures.includes('PUBLIC');
        const namespaces = new Set(request.namespaces);
        const entries = {};
        let count = 0;
        for (const [identity, value] of Object.entries(release.entries || {})) {
            if (!publicAdmitted || value.exposure !== 'PUBLIC' || !namespaces.has(identity.split(':')[0])) continue;
            if (++count > config.maximumBundleKeys) throw this.error('ERR_LAPI_00002', 'Bundle contains too many keys');
            entries[identity.replace(':', '.')] = value.message;
        }
        const bundle = { contractVersion: config.contractVersion, locale: release.locale, scopeCode: release.scopeCode,
            channel: release.channel, namespaces: [...namespaces].sort(), releaseVersion: version, entries };
        const serialized = Buffer.from(JSON.stringify(bundle));
        const gzip = request.acceptsGzip === true && serialized.length >= config.compressionThresholdBytes;
        const payload = gzip ? zlib.gzipSync(serialized) : serialized;
        const etag = '"loc-' + createHash('sha256').update(payload).digest('hex') + '"';
        if (request.ifNoneMatch === etag) return { statusCode: 304, etag, cacheControl: config.cacheControl, releaseVersion: version, notModified: true };
        const response = { statusCode: 200, etag, cacheControl: config.cacheControl, releaseVersion: version };
        if (gzip) {
            response.contentEncoding = 'gzip';
            response.encodedBody = payload.toString('base64');
        } else {
            response.bundle = bundle;
        }
        return Object.freeze(response);
    },
    /** Validates bounded trusted public bundle scope. */
    validateRequest: function (request, config = this.configuration(request?.tenant)) {
        if (!request || ['tenant', 'scopeCode', 'channel', 'locale'].some(field =>
            typeof request[field] !== 'string' || !request[field].trim()) ||
            !Array.isArray(request.namespaces) || !request.namespaces.length || request.namespaces.length > config.maximumNamespaces ||
            request.namespaces.some(value => typeof value !== 'string' || !/^[a-z][a-z0-9.-]*$/.test(value))) {
            throw this.error('ERR_LAPI_00000', 'Bundle scope is invalid');
        }
    },
    /** Creates a stable bundle error. */ error: function (code, message) { let error = typeof CLASSES !== 'undefined' && CLASSES.NodicsError ? new CLASSES.NodicsError(code, message) : new Error(message); error.code = error.code || code; return error; }
};
