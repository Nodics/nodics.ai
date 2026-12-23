/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nCache/cache/config/Properties
 * @description Defines layered cache channels, adapters, capability metadata, TTL defaults, and schema/router/auth channel mappings.
 * @layer config
 * @owner cache
 * @override Project, environment, server, and node modules may replace engines and channels while preserving the declared adapter capability contract.
 * @property {Object} cache Supplies cache engine options, entry policy or invalidation behavior for this module.
 * @property {Object} defaultErrorCodes Maps failure categories to the default codes used when reporting errors.
 */

module.exports = {

    cache: {
        enabled: true,
        diagnostics: {
            enabled: true,
            includeTenant: true
        },
        cacheability: {
            enabled: true,
            maxPayloadBytes: 262144,
            allowSensitiveFields: false,
            skipEmptyResults: false,
            skipBinaryPayloads: true,
            logSkippedReason: true,
            handlerFailureMode: 'failClosed',
            policyHandlers: [],
            sensitiveFieldNames: [
                'password',
                'token',
                'accessToken',
                'refreshToken',
                'authorization',
                'apiKey',
                'secret',
                'credential'
            ]
        },
        invalidation: {
            crossNode: null,
            eventName: 'cacheInvalidation'
        },
        schemaCacheChannelNameMapping: {
            // Maps a schema or index name to a registered cache channel.
        },
        routerCacheChannelNameMapping: {
            // Maps a route name to a registered cache channel.
        },
        authCacheChannelNameMapping: {
            // Maps a tenant name to its authentication cache channel.
        },
        default: {
            channels: {
                router: {
                    enabled: true,
                    fallback: true,
                    engine: 'local'
                },
                schema: {
                    enabled: true,
                    fallback: true,
                    engine: 'local'
                },
                rateLimit: {
                    enabled: true,
                    fallback: true,
                    engine: 'local'
                }
            }
        }
    },

    defaultErrorCodes: {
        CacheError: 'ERR_CACHE_00000'
    }
};
