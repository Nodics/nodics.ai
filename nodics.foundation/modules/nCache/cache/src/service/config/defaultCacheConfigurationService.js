/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nCache/cache/service/config/DefaultCacheConfigurationService
 * @description Builds layered cache engine/channel configuration and deterministic tenant- and principal-scoped cache keys.
 * @layer service
 * @owner cache
 * @override Project modules may extend channel mappings and cache-key material while preserving deterministic tenant and principal isolation.
 */

const _ = require('lodash');

module.exports = {
    channels: {},
    engines: {},

    /**
     * This function is used to initiate entity loader process. If there is any functionalities, required to be executed on entity loading.
     * defined it that with Promise way
     * @param {*} options
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * This function is used to finalize entity loader process. If there is any functionalities, required to be executed after entity loading.
     * defined it that with Promise way
     * @param {*} options
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /** Selects the deployment's configured Search channel for an index or the Search channel by default. */
    getSearchCacheChannel: function (indexName) {
        return CONFIG.get('cache')?.schemaCacheChannelNameMapping?.[indexName] || 'search';
    },

    /** Returns the effective cache channels for one active module. */
    getCacheChannels: function (moduleName) {
        return this.channels[moduleName];
    },

    /** Returns the effective cache engines for one active module. */
    getCacheEngines: function (moduleName) {
        return this.engines[moduleName];
    },

    /** Returns one effective cache engine or null when it is not configured. */
    getCacheEngine: function (moduleName, engineName) {
        let moduleEngines = this.engines[moduleName];
        if (moduleEngines) {
            return moduleEngines[engineName];
        } else {
            return null;
        }
    },

    /** Gives declared capability fields precedence and accepts flat flags from legacy adapters. */
    getEngineCapabilities: function (engineOptions) {
        engineOptions = engineOptions || {};
        return Object.assign({
            distributed: engineOptions.distributed === true,
            atomicConsume: engineOptions.atomicConsume === true,
            atomicBoundedIncrement: engineOptions.atomicBoundedIncrement === true,
            atomicVersionWrite: engineOptions.atomicVersionWrite === true,
            ttl: true,
            nonExpiringTtl: true,
            prefixFlush: true,
            keyFlush: true,
            serialization: 'custom'
        }, engineOptions.capabilities || {});
    },

    /**
     * Composes one module's configured channels and engines before provider initialization.
     * @param {string} moduleName Loaded module or logical cache namespace.
     * @param {Object} cache Resolved cache properties.
     * @returns {{channels: Object, engines: Object}} Detached effective options.
     */
    resolveModuleCacheConfiguration: function (moduleName, cache = CONFIG.get('cache') || {}) {
        const defaults = cache.default || {};
        const contribution = cache[moduleName] || {};
        const channels = _.merge({}, defaults.channels, contribution.channels);
        const engines = _.merge({}, defaults.engines, contribution.engines);
        const requiredEngines = new Set(Object.values(channels)
            .filter(channel => channel?.enabled === true && channel.fallback === false)
            .map(channel => channel.engine));
        for (const [name, options] of Object.entries(engines)) {
            if (options?.enabled === null) options.enabled = requiredEngines.has(name);
        }
        return { channels, engines };
    },

    /** Resolves TTL consistently: explicit zero never expires, positive values override defaults, and negative/invalid values fail. */
    resolveTtl: function (options) {
        options = options || {};
        let channel = options.channel || {};
        let channelOptions = channel.channelOptions || channel.chennalOptions || {};
        let engineOptions = channel.engineOptions || {};
        let configured = options.ttl !== undefined ? options.ttl : channelOptions.ttl !== undefined ? channelOptions.ttl : engineOptions.ttl !== undefined ? engineOptions.ttl : engineOptions.options && engineOptions.options.ttl !== undefined ? engineOptions.options.ttl : 0;
        let ttl = Number(configured);
        if (!Number.isFinite(ttl) || ttl < 0) {
            throw new CLASSES.CacheError('ERR_CACHE_00009', 'TTL must be zero or a positive number');
        }
        return ttl;
    },

    /** Builds the physical adapter namespace from channel, module prefix, and optional tenant scope. */
    createStoragePrefix: function (options) {
        options = options || {};
        let channel = options.channel || {};
        let engineOptions = channel.engineOptions || {};
        let modulePrefix = engineOptions.options && engineOptions.options.prefix || options.moduleName;
        let tenantPrefix = options.tenant ? '_' + options.tenant : '';
        return channel.channelName + '_' + modulePrefix + tenantPrefix + '_';
    },

    /** Builds one physical cache key without changing the caller-owned logical key. */
    createStorageKey: function (options, key) {
        return this.createStoragePrefix(options) + (key !== undefined ? key : options.key);
    },

    /** Composes default and module-owned cache configuration for all active modules. */
    loadCacheConfiguration: function () {
        return new Promise((resolve, reject) => {
            try {
                const cache = CONFIG.get('cache');
                for (const moduleName of Object.keys(NODICS.getModules())) {
                    const { channels, engines } = this.resolveModuleCacheConfiguration(moduleName, cache);
                    this.channels[moduleName] = channels;
                    this.engines[moduleName] = engines;
                }
                resolve(true);
            } catch (error) {
                reject(error);
            }
        });
    },

    /** Preserves the cache model-update lifecycle hook for layered extensions. */
    updateModels: function () {
        return new Promise((resolve, reject) => {
            try {
                let modules = Object.keys(NODICS.getModules());
                for (var count = 0; count < modules.length; count++) {
                    let moduleName = modules[count];
                    let moduleObject = NODICS.getModule(moduleName);
                }
                resolve(true);
            } catch (error) {
                reject(error);
            }
        });
    },

    /** Builds a deterministic API-cache key scoped by request, tenant, enterprise, and governed principal context. */
    createApiKey: function (request) {
        const httpRequest = request.httpRequest || request;
        const authData = request.authData || {};
        const method = String(httpRequest.method || request.method || 'GET').toUpperCase();
        const scope = this.readScope(request);
        const principal = { ...scope.principal, id: scope.principal.id || authData.email || null };
        return this.stableStringify({
            method: method,
            url: httpRequest.originalUrl || request.originalUrl,
            body: ['POST', 'PUT', 'PATCH'].includes(method) ? httpRequest.body || null : null,
            tenant: request.tenant || authData.tenant || CONFIG.get('defaultTenant') || 'default',
            enterprise: scope.enterprise,
            principal: principal
        });
    },

    /** Deterministically serializes cache-key material without credential values. */
    stableStringify: function (value) {
        if (value instanceof Date) return JSON.stringify(value);
        if (Array.isArray(value)) return '[' + value.map(item => this.stableStringify(item)).join(',') + ']';
        if (value && typeof value === 'object') return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + this.stableStringify(value[key])).join(',') + '}';
        return JSON.stringify(value);
    },

    /** Builds a tenant-scoped item-cache key from schema query and read options. */
    createItemKey: function (request) {
        const material = {
            version: 2,
            ...this.readScope(request),
            options: { ...request.options, recursive: request.options?.recursive || false },
            searchOptions: request.searchOptions || {},
            query: request.query || {}
        };
        return request.schemaModel.schemaName + '_' + request.tenant + '_' + UTILS.generateHash(JSON.stringify(material));
    },

    /** Original enterprise, identity, groups and permissions used by generated item and Search reads. */
    readScope: function (request) {
        const auth = request.authData || {};
        const enterprise = request.enterpriseCode || request.entCode || auth.enterpriseCode || auth.entCode || null;
        // Keep the actor's placement even when two employees can select the same target.
        const explicit = Object.hasOwn(auth, 'permissions');
        const rights = explicit ? auth.permissions : auth.userGroupPermissions;
        return {
            enterprise,
            principal: {
                id: auth.serviceId || auth.principalId || auth.loginId || auth.userId || auth.uid || auth.code || null,
                isSystem: auth.isSystem === true,
                enterprise: auth.entCode || auth.enterpriseCode || enterprise,
                type: auth.principalType || null,
                tokenType: auth.tokenType || null,
                version: auth.authVersion ?? null,
                method: auth.authenticationMethod ?? null,
                external: Boolean(auth.externalIdentityLinkCode),
                retainedGroups: [].concat(auth.allUserGroupCodes || []).sort(),
                membership: auth.sessionContext?.code ?? null,
                revision: auth.sessionContext?.version ?? null,
                groups: [].concat(auth.userGroups || []).sort(),
                explicit,
                inherited: !explicit && auth.userGroupPermissions != null,
                runtime: auth.runtimeScope ? {
                    assignment: auth.runtimeScope.assignmentCode ?? null,
                    instance: auth.runtimeScope.instanceCode ?? null,
                    targets: [].concat(auth.modules || []).sort()
                } : null,
                permissions: [].concat(rights || []).sort(),
                keyScopes: auth.apiKeyScopes === undefined ? null : [].concat(auth.apiKeyScopes || []).sort(),
                restricted: auth.accessRestriction !== undefined,
                restriction: auth.accessRestriction?.scope ?? null,
                purpose: auth.accessRestriction?.purpose ?? null
            }
        };
    },

    /** Hashes the complete query and current non-secret caller scope; structured source filters must never share cached results. */
    createSearchKey: function (request) {
        const material = {
            version: 2,
            module: request.searchModel.moduleName || request.moduleName || null,
            index: request.searchModel.indexName,
            tenant: request.tenant,
            ...this.readScope(request),
            options: request.options || {},
            searchOptions: request.searchOptions || {},
            query: request.query || null,
            q: request.q || null,
            searchRequest: request.normalizedSearchRequest || request.searchRequest || null
        };
        return request.searchModel.indexName + '_' + request.tenant + '_' +
            UTILS.generateHash(this.stableStringify(material));
    },
};
