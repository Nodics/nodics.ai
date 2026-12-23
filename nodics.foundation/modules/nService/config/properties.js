/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nService/config/properties
 * @description Owns shared service transport defaults, including the default content type.
 * @layer config
 * @owner nService
 * @override Project modules may provide later property contributions for service behavior and diagnostics.
 * @property {string} defaultContentType Sets the content type for service calls without an explicit format.
 * @property {Object} runtimeAuthorityContexts Resolves publication authority by schema or module before using the runtime default.
 * @property {Object} profile Supplies tenant provisioning settings to callers before a Profile connection is available.
 * @property {Object} serviceCommunication Bounds remote service calls, connection reuse, retries and circuit breaking.
 * @property {Object} backofficeRegistration Controls registration of active module capabilities with BackOffice.
 */
module.exports = {
    defaultContentType: 'application/json',
    runtimeAuthorityContexts: { default: null, modules: {}, schemas: {} },
    profile: {
        tenantProvisioning: {
            enabled: {
                $config: 'ref',
                module: 'profile',
                path: 'profile.tenantProvisioning.enabled',
                fallback: false
            }
        }
    },
    serviceCommunication: {
        timeoutMs: 5000,
        retry: {
            maxAttempts: 2,
            baseDelayMs: 50,
            maxDelayMs: 1000,
            jitterRatio: 0.2,
            statuses: [408, 425, 429, 500, 502, 503, 504],
            errorCodes: ['ECONNRESET', 'ECONNREFUSED', 'EPIPE', 'ETIMEDOUT', 'EAI_AGAIN']
        },
        circuitBreaker: {
            enabled: true,
            failureThreshold: 5,
            recoveryTimeoutMs: 30000,
            domainRefusals: {}
        },
        connectionPool: {
            keepAlive: true,
            keepAliveMsecs: 1000,
            maxSockets: 128,
            maxFreeSockets: 16,
            timeoutMs: 60000
        }
    },
    backofficeRegistration: {
        enabled: true,
        asyncServerStartup: true,
        moduleName: 'backoffice',
        leaseTtlMs: 30000,
        operationalStateTtlMs: 30000,
        heartbeatIntervalMs: 10000,
        retryIntervalMs: 5000,
        requestTimeoutMs: 5000,
        maxModulesPerRegistration: 512
    }
};
