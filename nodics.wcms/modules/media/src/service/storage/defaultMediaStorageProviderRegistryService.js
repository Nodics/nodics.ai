/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const mediaPolicy = require('../../utils/utils');

/**
 * @module nodics.wcms/media/src/service/storage/defaultMediaStorageProviderRegistryService
 * @description Selects and invokes the configured media storage provider.
 * @layer service
 * @owner media
 * @override Later layers may add provider services behind this registry without changing callers.
 */
module.exports = {

    /** Initializes the media storage provider registry. */
    init: function () {
        return Promise.resolve(true);
    },

    /** Finalizes the media storage provider registry. */
    postInit: function () {
        return Promise.resolve(true);
    },

    /** Inspect a detached upload before storage using the selected provider's processor, when available. */
    inspectBeforeStore: async function (request, checksum, algorithm) {
        const provider = this.resolveProvider(request);
        const inspect = provider.service.inspectBeforeStore;
        if (inspect === undefined) return;
        const reject = () => { throw new CLASSES.NodicsError('ERR_MED_00014', 'Upload inspection was not confirmed'); };
        if (typeof inspect !== 'function') reject();
        const coordinates = () => [request.tenant, request.enterpriseCode, request.folderCode,
            request.formatCode, request.mimeType, request.mediaCode, request.providerCode];
        const original = coordinates();
        const bytes = Buffer.from(request.buffer);
        const result = await inspect.call(provider.service, { tenant: request.tenant, enterpriseCode: request.enterpriseCode,
            folderCode: request.folderCode, formatCode: request.formatCode, mimeType: request.mimeType,
            checksum, algorithm, buffer: bytes });
        const current = this.resolveProvider(request);
        if (current.code !== provider.code || current.service !== provider.service ||
            current.service.inspectBeforeStore !== inspect || result?.status !== 'CLEAN' || result?.checksum !== checksum ||
            result.error || result.failed || result.success === false ||
            (result.duplicate !== undefined && result.duplicate !== false) ||
            !require('node:util').isDeepStrictEqual(original, coordinates()) || !request.buffer.equals(bytes) ||
            require('node:crypto').createHash(algorithm).update(bytes).digest('hex') !== checksum) reject();
    },

    /**
     * Resolves active provider service and policy.
     *
     * @param {Object} request Media request.
     * @returns {Object} Provider context.
     */
    resolveProvider: function (request) {
        let policy = SERVICE.DefaultMediaStoragePolicyService.getProviderPolicy(request?.providerCode, request?.tenant);
        let serviceName = policy.provider.service;
        if (!serviceName || !SERVICE[serviceName]) {
            throw new CLASSES.NodicsError('ERR_MED_00002', 'Invalid media storage provider service');
        }
        return {
            code: policy.code,
            policy: policy,
            serviceName: serviceName,
            service: SERVICE[serviceName]
        };
    },

    /**
     * Resolves a storage location using the active provider.
     *
     * @param {Object} request Media request.
     * @returns {Object} Resolved location.
     */
    resolveLocation: function (request) {
        let context = this.resolveProvider(request);
        return context.service.resolveLocation(Object.assign({}, request, {
            providerCode: context.code,
            provider: context.policy.provider,
            storage: context.policy.storage
        }));
    },

    /**
     * Stores a parsed internal media payload using the active provider.
     *
     * @param {Object} request Media storage request.
     * @returns {Promise<Object>} Stored descriptor.
     */
    store: function (request) {
        let context = this.resolveProvider(request);
        return context.service.store(Object.assign({}, request, {
            providerCode: context.code,
            provider: context.policy.provider,
            storage: context.policy.storage
        }));
    },

    /** Retains publication bytes using a provider's create-only storage contract; never falls back to mutable store. */
    storeRetained: function (request) {
        let context = this.resolveProvider(request);
        if (typeof context.service.storeRetained !== 'function') {
            throw new CLASSES.NodicsError('ERR_MED_00011', 'Media provider does not support retained publication bytes');
        }
        return context.service.storeRetained(Object.assign({}, request, {
            providerCode: context.code, provider: context.policy.provider, storage: context.policy.storage
        }));
    },

    /** Reads one bounded backend-only payload through its owning provider. */
    read: async function (request) {
        const maximum = mediaPolicy.mediaPublicationLimit(request, 'maximumBytes');
        let context = this.resolveProvider(request);
        if (typeof context.service.read !== 'function') {
            throw new CLASSES.NodicsError('ERR_MED_00011', 'Media storage provider cannot read publication payloads');
        }
        const bytes = await context.service.read(Object.assign({}, request, {
            providerCode: context.code,
            provider: context.policy.provider,
            storage: context.policy.storage
        }));
        if (!Buffer.isBuffer(bytes) || bytes.length > maximum) {
            throw new CLASSES.NodicsError('ERR_MED_00012', 'Media provider returned an invalid or oversized payload');
        }
        return bytes;
    },

    /**
     * Transfers media between provider locations through the provider
     * abstraction. Providers can implement native copy/streaming; otherwise the
     * registry safely falls back to bounded read plus target store.
     *
     * @param {Object} request Media transfer request.
     * @returns {Promise<Object>} Target stored descriptor.
     */
    transfer: async function (request) {
        const maximum = mediaPolicy.mediaPublicationLimit(request, 'maximumBytes');
        if (request.buffer !== undefined && (!Buffer.isBuffer(request.buffer) || request.buffer.length > maximum)) {
            throw new CLASSES.NodicsError('ERR_MED_00012', 'Invalid or oversized Media transfer payload');
        }
        let sourceContext = this.resolveProvider({ tenant: request.tenant, providerCode: request.sourceProviderCode || request.providerCode });
        let targetContext = this.resolveProvider({ tenant: request.tenant, providerCode: request.targetProviderCode || request.providerCode });
        let transferRequest = Object.assign({}, request, {
            sourceProviderCode: sourceContext.code,
            sourceProvider: sourceContext.policy.provider,
            targetProviderCode: targetContext.code,
            providerCode: targetContext.code,
            provider: targetContext.policy.provider,
            storage: targetContext.policy.storage
        });
        if (sourceContext.service === targetContext.service && typeof targetContext.service.transfer === 'function') {
            return targetContext.service.transfer(transferRequest);
        }
        if (!request.sourceStorageKey) {
            return targetContext.service.store(transferRequest);
        }
        // A destination can be withdrawn while the source provider is reading.
        const tenant = request.tenant;
        const expected = request.buffer && Buffer.from(request.buffer);
        const buffer = await this.read({
            tenant: request.tenant, authData: request.authData,
            providerCode: sourceContext.code, storageKey: request.sourceStorageKey, maximumBytes: maximum
        });
        const currentSource = this.resolveProvider({ tenant, providerCode: request.sourceProviderCode || request.providerCode });
        const currentTarget = this.resolveProvider({ tenant, providerCode: request.targetProviderCode || request.providerCode });
        if (request.tenant !== tenant || request.sourceStorageKey !== transferRequest.sourceStorageKey ||
            currentSource.code !== sourceContext.code || currentSource.service !== sourceContext.service ||
            currentTarget.code !== targetContext.code || currentTarget.service !== targetContext.service ||
            (expected && !expected.equals(buffer))) {
            throw new CLASSES.NodicsError('ERR_MED_00012', 'Media transfer source changed');
        }
        return targetContext.service.store(Object.assign({}, transferRequest, { buffer, sizeBytes: buffer.length }));
    },

    /**
     * Removes media data through the active provider.
     *
     * @param {Object} request Media remove request.
     * @returns {Promise<Object>} Removal result.
     */
    remove: function (request) {
        let context = this.resolveProvider(request);
        return context.service.remove(Object.assign({}, request, {
            providerCode: context.code,
            provider: context.policy.provider,
            storage: context.policy.storage
        }));
    },

    /**
     * Resolves a backend-only readable media source descriptor for another
     * trusted Nodics service.
     *
     * @param {Object} request Media source request.
     * @returns {Object} Internal readable source descriptor.
     */
    resolveImportSource: function (request) {
        let context = this.resolveProvider(request);
        if (typeof context.service.resolveImportSource !== 'function') {
            throw new CLASSES.NodicsError('ERR_MED_00011', 'Media storage provider cannot resolve import sources');
        }
        return context.service.resolveImportSource(Object.assign({}, request, {
            providerCode: context.code,
            provider: context.policy.provider,
            storage: context.policy.storage
        }));
    },

    /**
     * Returns safe operational storage-provider metadata for BackOffice users.
     *
     * @param {Object} request Summary request.
     * @returns {Object} Safe provider summary.
     */
    summarizeProviders: function (request) {
        let configuration = SERVICE.DefaultMediaStoragePolicyService.getConfiguration(request?.tenant);
        let storage = configuration.storage || {};
        let providers = storage.providers || {};
        let defaultProvider = mediaPolicy.mediaPolicyText(storage, 'storage', 'defaultProvider');
        return {
            activeProviderCode: defaultProvider,
            keyStrategyName: storage.keyStrategies?.default || mediaPolicy.mediaPolicyText(storage, 'storage', 'defaultKeyStrategy'),
            delivery: SERVICE.DefaultMediaStoragePolicyService.projectDeliveryPolicy(request?.tenant),
            providers: Object.keys(providers).sort().map(code => this.projectProviderSummary(code, providers[code], code === defaultProvider, request?.tenant))
        };
    },

    /**
     * Projects one provider without exposing paths, buckets, credentials, or secrets.
     *
     * @param {string} code Provider code.
     * @param {Object} provider Provider configuration.
     * @param {boolean} active Active provider flag.
     * @param {string} tenant Selected tenant.
     * @returns {Object} Safe provider summary.
     */
    projectProviderSummary: function (code, provider, active, tenant) {
        provider = provider || {};
        let serviceName = provider.service || '';
        let service = provider.enabled === true && serviceName && Object.hasOwn(SERVICE, serviceName) ? SERVICE[serviceName] : undefined;
        let providerType = this.providerType(code);
        let observed;
        try {
            observed = service?.summarizeHealth?.({ providerCode: code, provider, active, tenant });
        } catch (_) {
            // A failed provider check leaves the rest of the registry available for inspection.
        }
        const health = this.projectHealth(observed, provider.enabled === true);
        return {
            providerCode: code,
            providerType: providerType,
            active: active,
            enabled: provider.enabled === true,
            health: health,
            deliveryMode: this.deliveryMode(provider),
            secretsHidden: true,
            rawPathsHidden: true
        };
    },

    /**
     * Projects provider observations into the operator response without adapter diagnostics.
     * @param {Object} observed Synchronous adapter observation.
     * @param {boolean} enabled Explicit provider selection.
     * @returns {Object} Safe status and recognized filesystem or cloud dimensions.
     */
    projectHealth: function (observed, enabled) {
        const messages = {
            AVAILABLE: 'Provider reports availability.',
            DISABLED: 'Provider is disabled.',
            NOT_CONFIGURED: 'A concrete storage adapter is required.',
            UNAVAILABLE: 'Provider is unavailable.',
            DEGRADED: 'Provider reports degraded health.',
            UNKNOWN: 'Provider health is not available.'
        };
        const reported = observed?.status;
        const status = !enabled ? 'DISABLED' : typeof reported === 'string' && Object.hasOwn(messages, reported) ? reported : 'UNKNOWN';
        const health = { status, message: messages[status], pathExposed: false };
        if (['SERVER_RUNTIME_FALLBACK', 'CONFIGURED_ABSOLUTE', 'CONFIGURED_RELATIVE'].includes(observed?.rootMode)) {
            health.rootMode = observed.rootMode;
        }
        if (['LOCAL_FILESYSTEM', 'SHARED_FILESYSTEM', 'CLOUD_OBJECT_STORAGE'].includes(observed?.providerType)) {
            health.providerType = observed.providerType;
        }
        return health;
    },

    /**
     * Resolves a provider type from the configured provider code.
     *
     * @param {string} code Provider code.
     * @returns {string} Provider type.
     */
    providerType: function (code) {
        return ({
            local: 'LOCAL_FILESYSTEM',
            nas: 'SHARED_FILESYSTEM',
            s3: 'S3_COMPATIBLE',
            azureBlob: 'AZURE_BLOB',
            gcpStorage: 'GCP_STORAGE',
            ftp: 'FTP',
            sftp: 'SFTP'
        })[code] || 'CUSTOM';
    },

    /**
     * Resolves a safe delivery mode label without returning URLs or secrets.
     *
     * @param {Object} provider Provider configuration.
     * @returns {string} Delivery mode.
     */
    deliveryMode: function (provider) {
        if (!provider || provider.enabled !== true) {
            return 'DISABLED';
        }
        if (provider.baseUrl) {
            return 'MEDIA_ENDPOINT';
        }
        return 'BACKEND_DELIVERY';
    }
};
