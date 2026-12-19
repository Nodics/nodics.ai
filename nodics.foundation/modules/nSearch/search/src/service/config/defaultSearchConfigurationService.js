/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');
// Only the checked, source-only maintenance reader can select the default deployment layer.
const offlineDefaultScope = Symbol('offlineDefaultSearchScope');
const { definitionChangeItems } = require('../../../../../nCommon/src/utils/utils');

/**
 * @module nodics.foundation/modules/nSearch/search/src/service/config/defaultSearchConfigurationService
 * @description Implements nSearch default search configuration service business behavior and extension logic.
 * @layer service
 * @owner search
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {

    /** Reads the physical naming choice from the selected environment package. */
    getIndexNameNamespace: function () {
        const environment = NODICS.getSelectedEnvironmentName?.();
        if (!environment) return undefined;
        const metadata = NODICS.getRawModule?.(environment)?.metaData;
        const naming = metadata?.nodics?.searchIndexNaming;
        if (naming === undefined) return undefined;
        if (naming !== 'ENVIRONMENT_PREFIX' || metadata.name !== environment ||
            !/^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(environment))
            throw new Error('Invalid environment search index naming');
        return environment.toLowerCase();
    },

    /** Derives a missing physical name. Explicit names and retirement bindings keep their original semantics. */
    resolveAuthoredIndexName: function (definition, fallback, namespace) {
        if (definition.indexName || !namespace || definition.retirement !== undefined)
            return definition.indexName || fallback;
        if (typeof fallback !== 'string' || !fallback)
            throw new Error('Invalid search index base name');
        const name = namespace + '_' + fallback.toLowerCase();
        if (!/^[a-z0-9][a-z0-9._-]{0,199}$/.test(name))
            throw new Error('Invalid derived search index name');
        return name;
    },

    /**
     * Resolves authored native Local index bindings without provider startup or persisted-index loading.
     * This selection is not exclusivity proof; offline tooling independently admits each physical effect.
     * @param {Object} input Explicit environment and default tenant.
     * @returns {Object[]} Private effective bindings, including provider configuration.
     */
    readLocalResetBindings: function ({ environment, tenant }) {
        const fail = () => { throw new Error('RESET_SEARCH_BINDING_UNQUALIFIED'); };
        if (!/^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(environment || '') ||
            tenant !== (CONFIG.get('defaultTenant') || 'default')) fail();
        const files = SERVICE.DefaultFilesLoaderService;
        if (!files?.loadFiles || !files.loadSchemaFiles) fail();
        const definitions = files.loadFiles('/src/search/indexes.js', {});
        const schemas = files.loadSchemaFiles('/src/schemas/schemas.js', {});
        const namespace = this.getIndexNameNamespace();
        if (namespace && NODICS.getSelectedEnvironmentName() !== environment) fail();
        const bindings = [];
        for (const moduleName of Object.keys(NODICS.getModules())) {
            const configuration = this.getSearchConfiguration(moduleName, tenant, offlineDefaultScope);
            if (configuration.options?.enabled !== true) continue;
            const declared = {};
            for (const [schemaName, schema] of Object.entries(schemas[moduleName] || {})) {
                if (schema.search?.enabled === true && (!schema.tenants || schema.tenants.includes(tenant))) {
                    const key = schema.search.typeName || schema.search.indexName || schemaName;
                    declared[key] = _.merge({}, schema.search, {
                        indexName: this.resolveAuthoredIndexName(schema.search, schemaName, namespace), typeName: key
                    });
                }
            }
            for (const [fileKey, source] of Object.entries(definitions[moduleName] || {})) {
                const logicalName = source.typeName || fileKey;
                if (typeof logicalName !== 'string' || !logicalName) fail();
                declared[logicalName] = _.merge({}, declared[logicalName] || {}, source, {
                    indexName: this.resolveAuthoredIndexName(source, fileKey, namespace), typeName: logicalName
                });
            }
            for (const [logicalName, definition] of Object.entries(declared)) {
                // Retirement belongs to a separate immutable lifecycle, never disposable Local reset.
                if (definition.retirement !== undefined) fail();
                const index = (definition.indexName || logicalName).toLowerCase();
                if (!/^[a-z0-9][a-z0-9._-]{0,199}$/.test(index) ||
                    !index.startsWith(environment.toLowerCase() + '_') || bindings.length >= 128) fail();
                bindings.push({ index, moduleName, tenant, logicalName, cacheIndexName: definition.indexName || logicalName,
                    handler: configuration.options.connectionHandler, configuration: _.cloneDeep(configuration) });
            }
        }
        return bindings;
    },

    searchEngines: {},
    searchSchema: {},
    rawSearchModel: {},
    interceptors: {},
    validators: {},

    /**
     * This function is used to initiate entity loader process. If there is any functionalities, required to be executed on entity loading. 
     * defined it that with Promise way
     * @param {*} options 
     */
    init: function (options) {
        this.stoppingSearchEngines = false;
        if (SERVICE.DefaultRuntimeLifecycleService) {
            SERVICE.DefaultRuntimeLifecycleService.registerContributor('searchEngines', {
                order: 270,
                shutdown: () => this.closeSearchEngines()
            });
        }
        if (SERVICE.DefaultHealthService) {
            SERVICE.DefaultHealthService.registerReadinessContributor('searchEngines', {
                required: false,
                order: 370,
                description: 'Initialized search engine clients remain active',
                check: () => this.getSearchReadiness()
            });
        }
        return Promise.resolve(true);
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

    /**

     * Retrieves search active modules information.

     *

     * @returns {*} Method result.

     */

    getSearchActiveModules: function (tenant) {
        return this.configuredSearchModules(tenant);
    },

    /**

     * Retrieves raw search model definition information.

     *

     * @param {*} engine Method input.

     * @returns {*} Method result.

     */

    getRawSearchModelDefinition: function (engine) {
        return this.rawSearchModel[engine];
    },

    /**

     * Updates raw search model definition information.

     *

     * @param {*} engine Method input.

     * @param {*} definition Method input.

     * @returns {*} Method result.

     */

    addRawSearchModelDefinition: function (engine, definition) {
        this.rawSearchModel[engine] = definition;
    },

    /** Classifies expected disabled startup logging only; missing/invalid configuration remains warning-worthy and cannot alter provider admission. */
    isSearchExplicitlyDisabled: function (moduleName, tenant) {
        try {
            return this.getSearchConfiguration(moduleName, tenant)?.options?.enabled === false;
        } catch {
            return false;
        }
    },
    /** Resolves effective module/tenant provider options through the canonical layered configuration. */
    getSearchConfiguration: function (moduleName, tenant, selection) {
        const offlineDefault = selection === offlineDefaultScope && tenant === (CONFIG.get('defaultTenant') || 'default');
        if (typeof moduleName !== 'string' || !moduleName || !NODICS.isModuleActive(moduleName)) {
            throw new CLASSES.SearchError('ERR_SRCH_00003', 'Invalid module name: ' + moduleName);
        } else if (typeof tenant !== 'string' || !tenant || (!offlineDefault && !NODICS.getActiveTenants().includes(tenant))) {
            throw new CLASSES.SearchError('ERR_SRCH_00003', 'Invalid tenant name: ' + tenant);
        } else {
            let defaultSearchConfig = CONFIG.get('search', offlineDefault ? undefined : tenant);
            let searchConfig = _.merge(_.merge({}, defaultSearchConfig.default), defaultSearchConfig[moduleName] || {});
            let connConfig = searchConfig[searchConfig.options.engine];
            if (connConfig) {
                connConfig.options = _.merge(_.merge({}, searchConfig.options), connConfig.options);
                return connConfig;
            } else {
                throw new CLASSES.SearchError('Configuration is not valid for module: ' + moduleName + ', tenant: ' + tenant);
            }
        }
    },

    /**

     * Retrieves search engines information.

     *

     * @returns {*} Method result.

     */

    getSearchEngines: function () {
        return this.searchEngines;
    },

    /** Reports readiness for initialized search engines without activating or probing disabled providers. */
    getSearchReadiness: function () {
        return Object.keys(this.searchEngines).every(moduleName => Object.keys(this.searchEngines[moduleName]).every(tenant => {
            let engine = this.searchEngines[moduleName][tenant];
            return Boolean(engine && typeof engine.isActive === 'function' && engine.isActive() === true);
        }));
    },

    /** Returns configured active search modules without failing when framework globals are not available yet. */
    configuredSearchModules: function (tenant) {
        let modules = {};
        try {
            modules = NODICS && typeof NODICS.getModules === 'function' ? NODICS.getModules() || {} : {};
        } catch (error) {
            modules = {};
        }
        let search = {};
        try {
            search = CONFIG && typeof CONFIG.get === 'function' ? CONFIG.get('search', tenant) || {} : {};
        } catch (error) {
            search = {};
        }
        return Object.keys(modules).filter(moduleName => !!search[moduleName]);
    },

    /**
     * Reports effective module search policy after configuration projection.
     * Uses the canonical module/tenant resolver; never recomposes role presets.
     * @returns {Object} Credential-free policy summary for operator projections.
     */
    readSourcePolicy: function (tenant = CONFIG.get('defaultTenant') || 'default') {
        const search = CONFIG.get('search', tenant) || {};
        const defaultOptions = search.default?.options || {};
        const modules = this.configuredSearchModules(tenant);
        const enabledModuleCodes = modules.filter(moduleName =>
            this.getSearchConfiguration(moduleName, tenant).options?.enabled === true);
        const defaultEnabled = defaultOptions.enabled === true;
        const fallbackEnabled = defaultOptions.fallback === true;
        return {
            runtimeRole: CONFIG.get('runtimeRole')?.code || 'UNKNOWN',
            engine: String(defaultOptions.engine || 'database'),
            defaultSearchEnabled: defaultEnabled,
            defaultFallbackEnabled: fallbackEnabled,
            enabledModuleCount: enabledModuleCodes.length,
            enabledModuleCodes,
            readSourcePolicy: defaultEnabled || enabledModuleCodes.length > 0 ? 'SEARCH_ENGINE' : 'DATABASE_OR_OWNER_DEFAULT',
            policyEvidence: 'CONFIGURATION_ONLY',
            fallbackExecution: 'OWNER_DEFINED',
        };
    },

    /** Returns owner-owned search readiness, repair actions, and policy visibility for BackOffice/Axis. */
    readiness: function (request = {}) {
        const tenant = request.tenant;
        if (tenant !== undefined && (!NODICS.getActiveTenants().includes(tenant) ||
            (request.authData?.tenant !== undefined && request.authData.tenant !== tenant)))
            throw new CLASSES.SearchError('ERR_SRCH_00003', 'Search scope is unavailable');
        let policy = this.readSourcePolicy(tenant);
        let engineEntries = Object.entries(this.searchEngines || {}).reduce((result, entry) => {
            let moduleName = entry[0];
            Object.entries(entry[1] || {}).forEach(tenantEntry => {
                if (tenant !== undefined && tenantEntry[0] !== tenant) return;
                let engine = tenantEntry[1];
                let active = Boolean(engine && typeof engine.isActive === 'function' && engine.isActive() === true);
                result.push({ moduleName: moduleName, tenant: tenantEntry[0], active: active });
            });
            return result;
        }, []);
        let inactive = engineEntries.filter(entry => entry.active !== true);
        let configuredModules = this.configuredSearchModules(tenant);
        const selected = [...policy.enabledModuleCodes];
        if (policy.defaultSearchEnabled) selected.push('default');
        const missing = selected.filter(name => !engineEntries.some(entry =>
            entry.moduleName === (this.searchEngines?.[name] ? name : 'default') &&
            entry.tenant === (tenant ?? CONFIG.get('defaultTenant') ?? 'default')));
        let repairActions = [
            { action: 'REFRESH_SEARCH_ENGINE', operation: 'search.refreshEngines', label: 'Refresh search engine', available: false, reason: 'OWNER_COMMAND_REQUIRED' },
            { action: 'REBUILD_SEARCH_INDEX', operation: 'search.index.rebuild', label: 'Rebuild search index', available: false, reason: 'OWNER_COMMAND_REQUIRED' },
            { action: 'REFRESH_SEARCH_PROJECTIONS', operation: 'search.projection.refresh', label: 'Refresh search projections', available: false, reason: 'OWNER_COMMAND_REQUIRED' },
        ];
        let blockers = inactive.length ? [{
            code: 'SEARCH_ENGINE_UNAVAILABLE',
            severity: 'NEEDS_ATTENTION',
            source: 'NSEARCH_RUNTIME',
            action: 'Open Search controls',
            message: 'One or more initialized search engine clients are unavailable.',
            repair: repairActions[0],
            targetIdentifiers: { engines: inactive.map(entry => entry.moduleName + ':' + entry.tenant).slice(0, 25) },
        }] : [];
        if (missing.length) blockers.push({
            code: 'SEARCH_ENGINE_NOT_INITIALIZED', severity: 'NEEDS_ATTENTION', source: 'NSEARCH_RUNTIME',
            action: 'Open Search controls', message: 'The configured reader has no initialized provider for this tenant.',
            repair: repairActions[0], targetIdentifiers: { modules: missing.slice(0, 25) },
        });
        return {
            contractVersion: 1,
            businessStatus: blockers.length ? 'NEEDS_ATTENTION' : 'READY',
            source: 'NSEARCH_CONFIGURATION',
            summary: Object.assign({}, policy, {
                configuredModuleCount: configuredModules.length,
                configuredModuleCodes: configuredModules,
                initializedEngineCount: engineEntries.length,
                inactiveEngineCount: inactive.length,
                projectionFreshness: 'UNKNOWN',
                indexFreshness: 'UNKNOWN',
                axisConfigurationVisible: true,
                configurationRoute: '/discovery',
                repairActions: repairActions,
            }),
            blockers: blockers,
            nextAction: blockers.length ? 'Open Discovery/Search controls and use the owning application to inspect and recover its configured provider.' :
                'Search connections are ready. Verify source and index freshness with the owning application.',
        };
    },

    /** Closes each unique initialized search provider connection during central runtime shutdown. */
    closeSearchEngines: async function () {
        this.stoppingSearchEngines = true;
        await Promise.allSettled(this.openingSearchEngines?.values() || []);
        const tasks = [...(this.releasingSearchEngines?.values() || []), ...Object.entries(this.searchEngines).flatMap(([moduleName, tenants]) =>
            Object.keys(tenants).map(tenant => this.releaseSearchEngine(moduleName, tenant)))];
        const results = await Promise.allSettled(tasks);
        const failure = results.find(result => result.status === 'rejected');
        if (failure) throw failure.reason;
        return true;
    },

    /** Shares one in-flight startup for an exact module/tenant; recovery reuses an existing live registration. */
    openTenantSearchEngine: function (moduleName, tenant, create) {
        if (this.stoppingSearchEngines) return Promise.reject(new CLASSES.SearchError('ERR_SRCH_00003', 'Search is shutting down'));
        const key = JSON.stringify([moduleName, tenant]);
        this.openingSearchEngines ??= new Map();
        if (this.openingSearchEngines.has(key)) return this.openingSearchEngines.get(key);
        const opening = Promise.resolve().then(async () => {
            const releasing = this.releasingSearchEngines?.get(key);
            if (releasing) await releasing;
            const existing = this.searchEngines[moduleName]?.[tenant];
            if (existing?.isActive?.() === true) return true;
            if (existing) await this.releaseSearchEngine(moduleName, tenant);
            const engine = await create();
            try {
                if (this.stoppingSearchEngines) throw new CLASSES.SearchError('ERR_SRCH_00003', 'Search is shutting down');
                if (engine?.isActive?.() !== true || !engine.getConnection?.())
                    throw new CLASSES.SearchError('ERR_SRCH_00003', 'The selected Search provider has no active connection');
                if (this.closingSearchConnections?.has(engine.getConnection()))
                    throw new CLASSES.SearchError('ERR_SRCH_00003', 'The selected Search connection is closing');
                this.addTenantSearchEngine(moduleName, tenant, engine);
            } catch (error) {
                await this.closeUnusedSearchConnection(engine);
                throw error;
            }
            return true;
        }).finally(() => this.openingSearchEngines.delete(key));
        this.openingSearchEngines.set(key, opening);
        return opening;
    },

    /** Closes a selected adapter connection only after its final registration releases it. */
    closeUnusedSearchConnection: async function (engine) {
        const connection = engine?.getConnection?.();
        if (!connection || typeof connection.close !== 'function') return;
        const heldElsewhere = Object.entries(this.searchEngines).some(([name, tenants]) =>
            Object.entries(tenants).some(([tenant, held]) => held?.getConnection?.() === connection &&
                !this.releasingSearchEngines?.has(JSON.stringify([name, tenant]))));
        if (heldElsewhere) return;
        this.closingSearchConnections ??= new WeakMap();
        if (!this.closingSearchConnections.has(connection)) {
            const closing = Promise.resolve().then(() => connection.close()).finally(() => this.closingSearchConnections.delete(connection));
            this.closingSearchConnections.set(connection, closing);
        }
        await this.closingSearchConnections.get(connection);
    },

    /** Keeps the exact registration available until its close is confirmed, including after a provider failure. */
    releaseSearchEngine: function (moduleName, tenant) {
        const key = JSON.stringify([moduleName, tenant]);
        this.releasingSearchEngines ??= new Map();
        if (this.releasingSearchEngines.has(key)) return this.releasingSearchEngines.get(key);
        const tenants = this.searchEngines[moduleName];
        const engine = tenants?.[tenant];
        if (!engine) return Promise.resolve(true);
        const release = Promise.resolve().then(() => this.closeUnusedSearchConnection(engine)).then(() => {
            if (tenants[tenant] === engine) delete tenants[tenant];
            if (!Object.keys(tenants).length && this.searchEngines[moduleName] === tenants) delete this.searchEngines[moduleName];
            return true;
        }).finally(() => this.releasingSearchEngines.delete(key));
        this.releasingSearchEngines.set(key, release);
        return release;
    },

    /**

     * Updates tenant search engine information.

     *

     * @param {*} moduleName Method input.

     * @param {*} tenant Method input.

     * @param {*} searchEngine Method input.

     * @returns {*} Method result.

     */

    addTenantSearchEngine: function (moduleName, tenant, searchEngine) {
        if (typeof moduleName !== 'string' || !moduleName || !NODICS.isModuleActive(moduleName)) {
            throw new Error('Invalid module name: ' + moduleName);
        } else if (typeof tenant !== 'string' || !tenant || !NODICS.getActiveTenants().includes(tenant)) {
            throw new Error('Invalid tenant name: ' + tenant);
        } else if (!this.searchEngines[moduleName]) {
            this.searchEngines[moduleName] = {};
        }
        this.searchEngines[moduleName][tenant] = searchEngine;
    },

    /**

     * Removes or clears tenant search engine information.

     *

     * @param {*} moduleName Method input.

     * @param {*} tenant Method input.

     * @returns {*} Method result.

     */

    removeTenantSearchEngine: async function (moduleName, tenant) {
        const opening = this.openingSearchEngines?.get(JSON.stringify([moduleName, tenant]));
        if (opening) await Promise.allSettled([opening]);
        return this.releaseSearchEngine(moduleName, tenant);
    },

    /**

     * Retrieves tenant search engine information.

     *

     * @param {*} moduleName Method input.

     * @param {*} tenant Method input.

     * @returns {*} Method result.

     */

    getTenantSearchEngine: function (moduleName, tenant) {
        if (typeof moduleName !== 'string' || !moduleName || !NODICS.isModuleActive(moduleName)) {
            throw new CLASSES.SearchError('ERR_SRCH_00003', 'Invalid module name: ' + moduleName);
        } else if (typeof tenant !== 'string' || !tenant || !NODICS.getActiveTenants().includes(tenant)) {
            throw new CLASSES.SearchError('ERR_SRCH_00003', 'Invalid tenant name: ' + tenant);
        } else {
            let searchEngine = this.searchEngines[moduleName] || this.searchEngines.default;
            return searchEngine ? searchEngine[tenant] : null;
        }
    },

    /**

     * Updates tenant raw search schema information.

     *

     * @param {*} moduleName Method input.

     * @param {*} tenant Method input.

     * @param {*} definition Method input.

     * @returns {*} Method result.

     */

    addTenantRawSearchSchema: function (moduleName, tenant, definition) {
        if (typeof moduleName !== 'string' || !moduleName || !NODICS.isModuleActive(moduleName)) {
            throw new CLASSES.SearchError('ERR_SRCH_00003', 'Invalid module name: ' + moduleName);
        } else if (typeof tenant !== 'string' || !tenant || !NODICS.getActiveTenants().includes(tenant)) {
            throw new CLASSES.SearchError('ERR_SRCH_00003', 'Invalid tenant name: ' + tenant);
        } else {
            if (!this.searchSchema[moduleName]) {
                this.searchSchema[moduleName] = {};
            }
            if (!this.searchSchema[moduleName][tenant]) {
                this.searchSchema[moduleName][tenant] = {};
            }
            this.searchSchema[moduleName][tenant][definition.typeName] = definition;
        }
    },

    /**

     * Retrieves all raw search schema information.

     *

     * @param {*} moduleName Method input.

     * @param {*} tenant Method input.

     * @returns {*} Method result.

     */

    getAllRawSearchSchema: function (moduleName, tenant) {
        return this.searchSchema;
    },

    /**

     * Retrieves raw search schema information.

     *

     * @param {*} moduleName Method input.

     * @param {*} tenant Method input.

     * @returns {*} Method result.

     */

    getRawSearchSchema: function (moduleName, tenant) {
        if (typeof moduleName !== 'string' || !moduleName || !NODICS.isModuleActive(moduleName)) {
            throw new CLASSES.SearchError('ERR_SRCH_00003', 'Invalid module name: ' + moduleName);
        } else if (typeof tenant !== 'string' || !tenant || !NODICS.getActiveTenants().includes(tenant)) {
            throw new CLASSES.SearchError('ERR_SRCH_00003', 'Invalid tenant name: ' + tenant);
        } else if (this.searchSchema[moduleName] && this.searchSchema[moduleName][tenant]) {
            return this.searchSchema[moduleName][tenant];
        } else {
            return {};
        }
    },

    /**

     * Retrieves tenant raw search schema information.

     *

     * @param {*} moduleName Method input.

     * @param {*} tenant Method input.

     * @param {*} typeName Method input.

     * @returns {*} Method result.

     */

    getTenantRawSearchSchema: function (moduleName, tenant, typeName) {
        if (typeof moduleName !== 'string' || !moduleName || !NODICS.isModuleActive(moduleName)) {
            throw new CLASSES.SearchError('ERR_SRCH_00003', 'Invalid module name: ' + moduleName);
        } else if (typeof tenant !== 'string' || !tenant || !NODICS.getActiveTenants().includes(tenant)) {
            throw new CLASSES.SearchError('ERR_SRCH_00003', 'Invalid tenant name: ' + tenant);
        } else if (this.searchSchema[moduleName] && this.searchSchema[moduleName][tenant]) {
            return this.searchSchema[moduleName][tenant][typeName];
        } else {
            return null;
        }
    },

    /**

     * Removes or clears tenant raw search schema information.

     *

     * @param {*} moduleName Method input.

     * @param {*} tenant Method input.

     * @returns {*} Method result.

     */

    removeTenantRawSearchSchema: function (moduleName, tenant) {
        if (this.searchSchema[moduleName] && this.searchSchema[moduleName][tenant]) {
            delete this.searchSchema[moduleName][tenant];
        }
        return true;
    },

    /**

     * Updates search interceptors information.

     *

     * @param {*} interceptors Method input.

     * @returns {*} Method result.

     */

    setSearchInterceptors: function (interceptors) {
        this.interceptors = interceptors;
    },

    /**

     * Retrieves search interceptors information.

     *

     * @param {*} indexName Method input.

     * @returns {*} Method result.

     */

    getSearchInterceptors: function (indexName) {
        if (!this.interceptors[indexName]) {
            this.interceptors[indexName] = SERVICE.DefaultInterceptorConfigurationService.prepareItemInterceptors(indexName, ENUMS.InterceptorType.search.key);
        }
        return this.interceptors[indexName];
    },

    /**

     * Executes refresh search interceptors behavior.

     *

     * @param {*} indexes Method input.

     * @returns {*} Method result.

     */

    refreshSearchInterceptors: function (indexes) {
        if (this.interceptors && !UTILS.isBlank(this.interceptors) && Array.isArray(indexes) && indexes.length > 0) {
            indexes.forEach(indexName => {
                if (!indexName || indexName === 'default') {
                    let tmpInterceptors = {};
                    Object.keys(this.interceptors).forEach(indexName => {
                        tmpInterceptors[indexName] = SERVICE.DefaultInterceptorConfigurationService.prepareItemInterceptors(indexName, ENUMS.InterceptorType.search.key);
                    });
                    this.interceptors = tmpInterceptors;
                } else if (Object.hasOwn(this.interceptors, indexName)) {
                    this.interceptors[indexName] = SERVICE.DefaultInterceptorConfigurationService.prepareItemInterceptors(indexName, ENUMS.InterceptorType.search.key);
                }
            });
        }
    },

    /**

     * Processes search interceptor updated behavior.

     *

     * @param {*} request Method input.

     * @param {*} callback Method input.

     * @returns {*} Method result.

     */

    handleSearchInterceptorUpdated: function (request, callback) {
        try {
            const indexes = definitionChangeItems(request, 'searchInterceptorUpdated', { interceptor: true });
            this.refreshSearchInterceptors(indexes);
        } catch (error) {
            callback(new CLASSES.NodicsError(error, null, 'ERR_EVNT_00000'));
            return;
        }
        callback(null, { code: 'SUC_EVNT_00000' });
    },

    /**

     * Updates search validators information.

     *

     * @param {*} validators Method input.

     * @returns {*} Method result.

     */

    setSearchValidators: function (validators) {
        this.validators = validators;
    },

    /**

     * Retrieves search validators information.

     *

     * @param {*} tenant Method input.

     * @param {*} indexName Method input.

     * @returns {*} Method result.

     */

    getSearchValidators: function (tenant, indexName) {
        if (!this.validators[tenant] || !this.validators[tenant][indexName]) {
            if (!this.validators[tenant]) this.validators[tenant] = {};
            this.validators[tenant][indexName] = SERVICE.DefaultValidatorConfigurationService.prepareItemValidators(tenant, indexName, ENUMS.InterceptorType.search.key);
        }
        return this.validators[tenant][indexName];
    },

    /**

     * Executes refresh search validators behavior.

     *

     * @param {*} tenant Method input.

     * @param {*} indexes Method input.

     * @returns {*} Method result.

     */

    refreshSearchValidators: function (tenant, indexes) {
        if (this.validators[tenant] && !UTILS.isBlank(this.validators[tenant]) && indexes && indexes.length > 0) {
            indexes.forEach(indexName => {
                if (!indexName || indexName === 'default') {
                    let tenantValidators = {};
                    Object.keys(this.validators[tenant]).forEach(indexName => {
                        tenantValidators[indexName] = SERVICE.DefaultValidatorConfigurationService.prepareItemValidators(tenant, indexName, ENUMS.InterceptorType.search.key);
                    });
                    this.validators[tenant] = tenantValidators;
                } else if (this.validators[tenant][indexName]) {
                    this.validators[tenant][indexName] = SERVICE.DefaultValidatorConfigurationService.prepareItemValidators(tenant, indexName, ENUMS.InterceptorType.search.key);
                }
            });
        }
    },

    /**

     * Processes search validator updated behavior.

     *

     * @param {*} request Method input.

     * @param {*} callback Method input.

     * @returns {*} Method result.

     */

    handleSearchValidatorUpdated: function (request, callback) {
        try {
            const indexes = definitionChangeItems(request, 'searchValidatorUpdated', { interceptor: false });
            this.refreshSearchValidators(request.tenant, indexes);
        } catch (error) {
            callback(new CLASSES.NodicsError(error, null, 'ERR_EVNT_00000'));
            return;
        }
        callback(null, { code: 'SUC_EVNT_00000' });
    },
};
