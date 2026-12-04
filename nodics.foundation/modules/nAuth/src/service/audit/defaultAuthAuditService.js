/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module service/audit/DefaultAuthAuditService
 * @description Records sanitized authentication lifecycle events without
 * credentials. Project and environment modules may override this service to
 * persist events in a SIEM, audit database, or governed event stream.
 * @layer service
 * @owner auth
 * @override Preserve the `record(event)` promise contract and never persist
 * passwords, bearer tokens, refresh tokens, or API keys.
 */
module.exports = {
    /**
     * Executes sanitize behavior.
     *
     * @param {*} event Method input.
     * @returns {*} Method result.
     */
    sanitize: function (event) {
        const source = event || {};
        const logger = typeof SERVICE !== 'undefined' && typeof SERVICE.DefaultLoggerService?.getRedactionConfig === 'function'
            ? SERVICE.DefaultLoggerService : require('../../../../nConfig/src/service/DefaultLoggerService');
        const policy = logger.getRedactionConfig();
        const sanitized = {};
        const scalar = value => typeof value === 'string' ? logger.redactLogString(value, policy)
            : typeof value === 'boolean' || Number.isFinite(value) ? value : undefined;
        for (const key of [
            'eventType', 'outcome', 'tenant', 'entCode', 'principalId', 'tokenType',
            'reasonCode', 'traceId', 'correlationId', 'requestId', 'remoteAddress'
        ]) {
            const value = scalar(source[key]);
            if (value !== undefined) sanitized[key] = value;
        }
        if (source.source && typeof source.source === 'object' && !Array.isArray(source.source)) {
            // Profile supplies explicit owner and subject codes and lists of reviewed business areas.
            // Structured extras are subject to the normal request privacy and redaction rules.
            const details = Object.keys(source.source);
            sanitized.source = details.length > policy.maximumEntries ? policy.mask : Object.fromEntries(details.map(key => {
                if (logger.isSensitiveLogKey(key, policy)) return [key, policy.mask];
                const value = source.source[key];
                if (Array.isArray(value) && value.length <= policy.maximumEntries && value.every(item => typeof item === 'string')) {
                    return [key, value.map(scalar)];
                }
                return [key, scalar(value) ?? logger.redactLogValue(value, policy)];
            }));
        } else if (scalar(source.source) !== undefined) {
            sanitized.source = scalar(source.source);
        }
        sanitized.occurredAt = scalar(source.occurredAt) || (source.occurredAt instanceof Date
            ? source.occurredAt.toISOString() : new Date().toISOString());
        sanitized.nodeId = scalar(source.nodeId) || scalar(CONFIG.get('nodeId'));
        return sanitized;
    },

    /**

     * Executes record behavior.

     *

     * @param {*} event Method input.

     * @returns {*} Method result.

     */

    record: async function (event) {
        const configuration = CONFIG.get('authSecurity')?.audit || {};
        if (configuration.enabled === false) return false;

        const sanitized = this.sanitize(event);
        this.LOG.info('Authentication audit event', sanitized);
        if (!configuration.publisherService) return sanitized;

        const publisher = SERVICE[configuration.publisherService];
        if (typeof publisher?.record !== 'function' || publisher.record === this.record) {
            throw new CLASSES.NodicsError('ERR_AUTH_00000', 'The configured authentication audit publisher is unavailable');
        }
        return publisher.record(sanitized);
    }
};
