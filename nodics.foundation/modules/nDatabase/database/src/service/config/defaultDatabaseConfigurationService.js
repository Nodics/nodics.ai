/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');
const crypto = require('node:crypto');
const { isCompleteGeneratedFind } = require('../../utils/utils');
const { definitionChangeItems } = require('../../../../../nCommon/src/utils/utils');

// Private acquisition evidence; never persisted as tenant configuration or binding.
const acquiredConfigurations = new WeakMap();

// A synchronous admission or readiness observation owns its resolution and binding evidence.
const configurationObservations = new WeakMap();

/** Reuses an effective destination only within the current synchronous admission observation. */


/**
 * @module database/service/config/DefaultDatabaseConfigurationService
 * @description Runtime registry for Nodics database configuration, tenant database
 * handles, raw schema contracts, schema interceptors, and schema validators.
 * This service is part of the schema-driven persistence layer and must remain
 * compatible with layered module overrides.
 * @layer service
 * @owner database
 * @override Project modules may override this service to customize database
 * configuration resolution, connection registry behavior, or schema-level
 * interceptor/validator caching while preserving tenant and module isolation.
 *
 * @property {Object} rawSchema Effective merged raw schema registry.
 * @property {Object} dbs Tenant database connection registry grouped by module.
 * @property {Object} interceptors Cached schema interceptor configuration.
 * @property {Object} validators Cached tenant-aware schema validator configuration.
 * @property {Object} CONFIG.database Layered database configuration per tenant.
 * @property {Object} SERVICE.DefaultFilesLoaderService Loads schema model files.
 * @property {Object} SERVICE.DefaultInterceptorConfigurationService Builds schema interceptor chains.
 * @property {Object} SERVICE.DefaultValidatorConfigurationService Builds schema validator chains.
 */
module.exports = {
    /** Reuses an effective destination only within the current synchronous admission observation. */
    resolveObservedConfiguration: function (owner, moduleName, tenant) {
        const observation = configurationObservations.get(owner);
        if (!observation) return owner.resolveTenantDatabaseConfiguration(moduleName, tenant);
        let modules = observation.destinations.get(tenant);
        if (!modules) observation.destinations.set(tenant, modules = new Map());
        if (!modules.has(moduleName)) {
            modules.set(moduleName, owner.resolveTenantDatabaseConfiguration(moduleName, tenant));
        }
        return modules.get(moduleName);
    },

    rawSchema: {},
    dbs: {},
    interceptors: {},
    validators: {},

    /**
     * Initializes the database configuration registry.
     *
     * @param {Object} options Startup options supplied by the module initializer.
     * @returns {Promise<boolean>} Resolves when initialization is complete.
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Loads raw model definitions after framework services are available.
     *
     * @param {Object} options Startup options supplied by the module initializer.
     * @returns {Promise<boolean>} Resolves after raw model files are loaded.
     * @sideEffects Updates `NODICS` raw model registry from `/src/schemas/model.js` files.
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            this.LOG.debug('Collecting database middlewares');
            NODICS.setRawModels(SERVICE.DefaultFilesLoaderService.loadFiles('/src/schemas/model.js'));
            resolve(true);
        });
    },

    /**
     * Returns the effective raw schema registry.
     *
     * @returns {Object} Raw schema definitions grouped by module and schema code.
     */
    getRawSchema: function () {
        return this.rawSchema;
    },

    /**
     * Replaces the effective raw schema registry.
     *
     * @param {Object} rawSchema Raw schema definitions grouped by module and schema code.
     * @returns {undefined}
     * @sideEffects Mutates the service-level schema registry.
     */
    setRawSchema: function (rawSchema) {
        this.rawSchema = rawSchema;
    },

    /** Checks for a connection fragment while reserving the runtime transaction policy key. */
    hasConnectionFragment: function (database, name) {
        return name !== 'transactions' && Object.hasOwn(database, name);
    },

    /**
     * Finds active modules that have database configuration.
     *
     * @returns {string[]} Active module names with a database configuration block.
     */
    getDatabaseActiveModules: function () {
        const database = CONFIG.get('database') || {};
        return Object.keys(NODICS.getModules() || {}).filter(moduleName =>
            this.hasConnectionFragment(database, moduleName) || this.databaseGroupFragment(database, moduleName));
    },

    /**
     * Finds the canonical immediate group that declares a member as its own dependency.
     * @param {string} moduleName Exact runtime package name.
     * @returns {string|undefined} Group package name when membership is declared and physical.
     */
    getDatabaseGroupName: function (moduleName) {
        if (typeof NODICS === 'undefined') return undefined;
        const member = NODICS.getRawModule?.(moduleName);
        const parentKey = member?.parentKey || member?.parent;
        const group = parentKey && NODICS.getRawModule?.(parentKey);
        const required = group?.metaData?.requiredModules;
        if (member?.name === moduleName && group?.metaData?.nodics?.kind === 'group' &&
            Array.isArray(required) && required.some(name =>
                (NODICS.resolveConfigurationModuleName?.(name) ?? name) === moduleName)) return group.name;
    },

    /** Reads an opted-in physical group override for this exact member. @param {Object} database Effective tenant configuration. @param {string} moduleName Exact member. @returns {Object|undefined} Applicable group override. */
    databaseGroupFragment: function (database, moduleName) {
        const groupName = this.getDatabaseGroupName(moduleName);
        if (!groupName || !this.hasConnectionFragment(database, groupName) || database[groupName]?.inheritToMembers !== true)
            return undefined;
        const enrollment = CONFIG.get('database') || {};
        if (this.hasConnectionFragment(enrollment, groupName) && enrollment[groupName]?.inheritToMembers === true)
            return database[groupName];
    },

    /**
     * Validates the module and tenant owning a database registry operation.
     *
     * @param {string} moduleName Active module name.
     * @param {string} tenant Active tenant code.
     * @returns {void}
     * @throws {CLASSES.NodicsError} When either scope is missing or inactive.
     */
    validateModuleTenant: function (moduleName, tenant) {
        if (!moduleName || !NODICS.isModuleActive(moduleName) || !NODICS.getModule(moduleName)) {
            throw new CLASSES.NodicsError('ERR_DBS_00003', 'Invalid or inactive database module: ' + moduleName);
        }
        let activeTenants = NODICS.getActiveTenants();
        let defaultTenant = CONFIG.get('defaultTenant') || 'default';
        let isBootstrapDefaultTenant = activeTenants.length === 0 && tenant === defaultTenant;
        if (!tenant || (!isBootstrapDefaultTenant && !activeTenants.includes(tenant))) {
            throw new CLASSES.NodicsError('ERR_DBS_00003', 'Invalid or inactive database tenant: ' + tenant);
        }
    },

    /**
     * Validates one effective database adapter configuration before connection creation.
     *
     * @param {string} moduleName Active module name.
     * @param {string} tenant Active tenant code.
     * @param {Object} databaseConfiguration Tenant-effective database configuration.
     * @returns {Object} Validated adapter configuration.
     * @throws {CLASSES.NodicsError} When database type, handler, or master endpoint is missing.
     */
    validateDatabaseConfiguration: function (moduleName, tenant, databaseConfiguration) {
        if (!_.isPlainObject(databaseConfiguration) || !_.isPlainObject(databaseConfiguration.options) ||
            typeof databaseConfiguration.options.databaseType !== 'string' || !databaseConfiguration.options.databaseType.trim()) {
            throw new CLASSES.NodicsError('ERR_DBS_00003', 'database.' + moduleName + '.options.databaseType is required for tenant: ' + tenant);
        }
        let databaseType = databaseConfiguration.options.databaseType;
        let adapter = databaseConfiguration[databaseType];
        if (!_.isPlainObject(adapter) || !_.isPlainObject(adapter.options) ||
            typeof adapter.options.connectionHandler !== 'string' || !adapter.options.connectionHandler.trim()) {
            throw new CLASSES.NodicsError('ERR_DBS_00003', 'database.' + moduleName + '.' + databaseType + '.options.connectionHandler is required for tenant: ' + tenant);
        }
        if (!_.isPlainObject(adapter.master) || !['URI', 'databaseName'].every(key =>
            typeof adapter.master[key] === 'string' && adapter.master[key].trim())) {
            throw new CLASSES.NodicsError('ERR_DBS_00003', 'database.' + moduleName + '.' + databaseType + '.master requires URI and databaseName for tenant: ' + tenant);
        }
        if (adapter.test !== undefined && (!_.isPlainObject(adapter.test) ||
            !['URI', 'databaseName'].every(key => typeof adapter.test[key] === 'string' && adapter.test[key].trim()))) {
            throw new CLASSES.NodicsError('ERR_DBS_00003', 'Invalid test database destination for module: ' + moduleName);
        }
        return adapter;
    },

    /**
     * Resolves the database connection configuration for a module and tenant.
     *
     * @param {string} moduleName Active module requesting a database connection.
     * @param {string} tenant Active tenant code.
     * @returns {Object} Database-type-specific connection configuration with merged options.
     * @throws {CLASSES.NodicsError} When the module, tenant, or database type configuration is invalid.
     */
    getDatabaseConfiguration: function (moduleName, tenant) {
        return this.withConfigurationObservation(() => {
            this.validateModuleTenant(moduleName, tenant);
            const connConfig = this.resolveObservedConfiguration(this, moduleName, tenant);
            this.assertTenantDatabaseIsolation(moduleName, tenant, connConfig);
            this.assertTenantNamespaceBinding(tenant);
            return connConfig;
        });
    },

    /**
     * Reuses pure resolution only within one synchronous admission call.
     * Nested binding and peer checks share evidence; no cache crosses an await,
     * next call or thrown failure. Overrides must preserve synchronous purity.
     * @param {Function} observe Synchronous configuration admission operation.
     * @returns {*} The operation's result; original refusals propagate unchanged.
     */
    withConfigurationObservation: function (observe) {
        if (configurationObservations.has(this)) return observe();
        configurationObservations.set(this, { destinations: new Map(), boundTenants: new Set() });
        try { return observe(); }
        finally { configurationObservations.delete(this); }
    },

    /**
     * Reads stable selected deployment/server identity, never a replica instance or process ID.
     * @returns {Object} Non-secret scopeKey and explicit deployment scope.
     */
    getTenantNamespaceBindingScope: function () {
        const projectCode = NODICS.getEnvironmentName?.();
        const environmentCode = NODICS.getSelectedEnvironmentName?.();
        const serverCode = NODICS.getServerName?.();
        if (![projectCode, environmentCode, serverCode].every(value => typeof value === 'string' &&
            /^[A-Za-z0-9._-]{1,128}$/.test(value))) {
            throw new CLASSES.NodicsError('ERR_DATABASE_TENANT_BINDING', 'Stable deployment/server scope is required');
        }
        const scopeKey = 'deployment_' + crypto.createHash('sha256')
            .update(JSON.stringify([projectCode, environmentCode, serverCode])).digest('hex');
        return { scopeKey, scope: { projectCode, environmentCode, serverCode } };
    },

    /**
     * Builds the exact pure candidate BEFORE pin admission. Profile owns durable CAS persistence.
     * Uses only the current runtime's fully effective module configuration; no network or writes.
     * @param {string} tenantCode Tenant with prepared effective properties and DERIVED intent.
     * @returns {Object} Independent scopeKey/binding suitable for existing Tenant.properties.
     */
    buildTenantNamespaceBinding: function (tenantCode) {
        return this.withConfigurationObservation(() => {
            this.createTenantNamespaceIntent(tenantCode);
            if (!CONFIG.get('database', tenantCode)?.tenantNamespace) {
                throw new CLASSES.NodicsError('ERR_DATABASE_TENANT_BINDING', 'Tenant namespace intent is required');
            }
            const { scopeKey, scope } = this.getTenantNamespaceBindingScope();
            const modules = {};
            const defaultTenant = CONFIG.get('defaultTenant') || 'default';
            for (const moduleName of [...new Set(['default', ...this.getDatabaseActiveModules()])].sort()) {
                const destination = this.resolveObservedConfiguration(this, moduleName, tenantCode);
                this.assertTenantDatabaseIsolation(moduleName, tenantCode, destination);
                const base = this.resolveObservedConfiguration(this, moduleName, defaultTenant);
                const baseConfig = CONFIG.get('database', defaultTenant);
                const targetConfig = CONFIG.get('database', tenantCode);
                const baseType = this.mergeDatabaseFragments(baseConfig, moduleName).options.databaseType;
                const databaseType = this.mergeDatabaseFragments(targetConfig, moduleName).options.databaseType;
                const channels = {};
                for (const channel of ['master', 'test']) {
                    if (!destination[channel]) continue;
                    if (!base[channel]) {
                        throw new CLASSES.NodicsError('ERR_DATABASE_TENANT_BINDING', 'Channel has no qualified base identity');
                    }
                    channels[channel] = {
                        base: { databaseType: baseType, connectionHandler: base.options.connectionHandler,
                            databaseName: base[channel].databaseName,
                            endpointFingerprint: this.getTenantEndpointFingerprint(base.options.connectionHandler, base[channel]) },
                        destination: { databaseName: destination[channel].databaseName,
                            endpointFingerprint: this.getTenantEndpointFingerprint(destination.options.connectionHandler, destination[channel]) }
                    };
                }
                modules[moduleName] = { databaseType, connectionHandler: destination.options.connectionHandler, channels };
            }
            const candidate = { scopeKey, binding: { version: 1, tenantCode, scope, modules } };
            this.validateTenantNamespaceBindingCandidate(candidate, { tenantCode, ...scope });
            return candidate;
        });
    },

    /**
     * Requires the selected provider's pure, non-secret endpoint configuration fingerprint.
     * @param {string} handler Selected connection provider.
     * @param {Object} channel Effective channel configuration; never persisted directly.
     * @returns {string} Bounded SHA-256 fingerprint, not installed cluster proof.
     */
    getTenantEndpointFingerprint: function (handler, channel) {
        const provider = typeof SERVICE === 'undefined' ? undefined : SERVICE[handler];
        if (!provider || typeof provider.getTenantEndpointFingerprint !== 'function') {
            throw new CLASSES.NodicsError('ERR_DATABASE_TENANT_BINDING', 'Provider has no qualified endpoint fingerprint');
        }
        let fingerprint;
        try { fingerprint = provider.getTenantEndpointFingerprint(channel); }
        catch (_) { throw new CLASSES.NodicsError('ERR_DATABASE_TENANT_BINDING', 'Invalid endpoint configuration identity'); }
        if (typeof fingerprint !== 'string' || !/^[a-f0-9]{64}$/.test(fingerprint)) {
            throw new CLASSES.NodicsError('ERR_DATABASE_TENANT_BINDING', 'Provider did not admit endpoint configuration identity');
        }
        return fingerprint;
    },

    /**
     * Validates bounded transport shape against fresh owner-derived scope, not caller authority.
     * Does not recompute another runtime's configuration or authorize first binding/persistence.
     * @param {Object} candidate Exact scopeKey/binding transport DTO.
     * @param {Object} expected Fresh owner-approved tenantCode/projectCode/environmentCode/serverCode.
     * @returns {boolean} Exactly true for a structurally admitted candidate.
     */
    validateTenantNamespaceBindingCandidate: function (candidate, expected) {
        const fail = () => { throw new CLASSES.NodicsError('ERR_DATABASE_TENANT_BINDING', 'Invalid tenant namespace binding candidate'); };
        const exact = (value, keys) => value && Object.getPrototypeOf(value) === Object.prototype &&
            _.isEqual(Object.keys(value).sort(), [...keys].sort());
        const code = value => typeof value === 'string' && /^[A-Za-z0-9._-]{1,128}$/.test(value) &&
            !['__proto__', 'prototype', 'constructor'].includes(value);
        const name = value => typeof value === 'string' && value.length > 0 && Buffer.byteLength(value, 'utf8') <= 256 &&
            !/[\u0000-\u001f\u007f]/u.test(value);
        const fingerprint = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
        if (!expected || !code(expected.projectCode) || !code(expected.environmentCode) || !code(expected.serverCode) || !name(expected.tenantCode) ||
            !exact(candidate, ['scopeKey', 'binding'])) fail();
        const scope = { projectCode: expected.projectCode, environmentCode: expected.environmentCode, serverCode: expected.serverCode };
        const scopeKey = 'deployment_' + crypto.createHash('sha256')
            .update(JSON.stringify([scope.projectCode, scope.environmentCode, scope.serverCode])).digest('hex');
        const binding = candidate.binding;
        if (candidate.scopeKey !== scopeKey || !exact(binding, ['version', 'tenantCode', 'scope', 'modules']) ||
            binding.version !== 1 || binding.tenantCode !== expected.tenantCode ||
            !exact(binding.scope, ['projectCode', 'environmentCode', 'serverCode']) || !_.isEqual(binding.scope, scope) ||
            !binding.modules || Object.getPrototypeOf(binding.modules) !== Object.prototype) fail();
        const modules = Object.keys(binding.modules);
        if (!modules.includes('default') || modules.length > 256 || !modules.every(code)) fail();
        for (const moduleName of modules) {
            const module = binding.modules[moduleName];
            if (!exact(module, ['databaseType', 'connectionHandler', 'channels']) || !code(module.databaseType) ||
                !code(module.connectionHandler) || !module.channels || Object.getPrototypeOf(module.channels) !== Object.prototype) fail();
            const channels = Object.keys(module.channels);
            if (!channels.includes('master') || channels.some(channel => !['master', 'test'].includes(channel))) fail();
            for (const channel of channels) {
                const entry = module.channels[channel];
                if (!exact(entry, ['base', 'destination']) ||
                    !exact(entry.base, ['databaseType', 'connectionHandler', 'databaseName', 'endpointFingerprint']) ||
                    !exact(entry.destination, ['databaseName', 'endpointFingerprint']) ||
                    !code(entry.base.databaseType) || !code(entry.base.connectionHandler) ||
                    !name(entry.base.databaseName) || !name(entry.destination.databaseName) ||
                    !fingerprint(entry.base.endpointFingerprint) || !fingerprint(entry.destination.endpointFingerprint)) fail();
            }
        }
        if (Buffer.byteLength(JSON.stringify(candidate), 'utf8') > 262144) fail();
        return true;
    },

    /**
     * Projects the current peer owner in an isolated process before Profile compares a reviewed
     * successor. The canonical project and tenant inputs are internal Profile data.
     * @param {Object} selection Server, environment and original tenant database fragment.
     * @returns {Promise<Object>} Complete non-secret candidate for the selected peer.
     */
    projectTenantNamespaceBinding: async function ({ projectRoot, environmentCode, serverCode, tenantCode, tenantDatabase }) {
        const fail = () => { throw new CLASSES.NodicsError('ERR_DATABASE_TENANT_BINDING', 'Cannot project tenant namespace binding'); };
        const intent = this.createTenantNamespaceIntent(tenantCode).database.tenantNamespace;
        if (typeof projectRoot !== 'string' || !projectRoot || projectRoot !== NODICS.getCustomHome() ||
            environmentCode !== NODICS.getSelectedEnvironmentName() || typeof serverCode !== 'string' ||
            !/^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(serverCode) || !_.isPlainObject(tenantDatabase) ||
            !_.isEqual(tenantDatabase.tenantNamespace, intent)) fail();
        const expected = { tenantCode, projectCode: NODICS.getEnvironmentName(), environmentCode, serverCode };
        // Historical durable pins are compared by Profile. They are never an input to derivation.
        const { tenantNamespaceBindings, ...fragment } = tenantDatabase;
        const projection = require('../../lib/tenantNamespaceProjection');
        const path = require('node:path');
        try {
            const candidate = await projection.read({
                projectRoot, frameworkRoot: path.dirname(NODICS.getNodicsHome()), environment: environmentCode,
                server: serverCode, tenantCode, database: fragment,
            });
            this.validateTenantNamespaceBindingCandidate(candidate, expected);
            return candidate;
        } catch { fail(); }
    },

    /**
     * Compares two complete pins under the same independently verified tenant/deployment scope.
     * Profile supplies the durable original and approved owner changes. This pure comparison
     * grants no runtime access and never persists, selects, or opens a database.
     * @param {Object} predecessor Original complete scoped pin.
     * @param {Object} successor Complete scoped replacement pin.
     * @param {Object} expected Independently established tenant and deployment.
     * @param {Object} changes Exact one-to-one module renames and separately reviewed retirements.
     * @returns {boolean} True only for the exact changes with identical database configurations.
     */
    validateTenantNamespaceBindingSuccessor: function (predecessor, successor, expected, changes) {
        this.validateTenantNamespaceBindingCandidate(predecessor, expected);
        this.validateTenantNamespaceBindingCandidate(successor, expected);
        const fail = () => { throw new CLASSES.NodicsError('ERR_DATABASE_TENANT_BINDING', 'Invalid tenant namespace binding succession'); };
        if (!_.isPlainObject(changes) || !_.isEqual(Object.keys(changes).sort(), ['renames', 'retirements']) ||
            !Array.isArray(changes.renames) || !Array.isArray(changes.retirements)) fail();

        const before = predecessor.binding.modules;
        const after = successor.binding.modules;
        const changeCount = changes.renames.length + changes.retirements.length;
        if (!changeCount || changeCount >= Object.keys(before).length) fail();
        const removed = new Set(), added = new Set();
        const remove = name => {
            if (typeof name !== 'string' || name === 'default' || !Object.hasOwn(before, name) ||
                Object.hasOwn(after, name) || removed.has(name)) fail();
            removed.add(name);
        };
        for (const rename of changes.renames) {
            if (!_.isPlainObject(rename) || !_.isEqual(Object.keys(rename).sort(), ['from', 'to'])) fail();
            remove(rename.from);
            if (typeof rename.to !== 'string' || !Object.hasOwn(after, rename.to) || Object.hasOwn(before, rename.to) ||
                added.has(rename.to) || !_.isEqual(before[rename.from], after[rename.to])) fail();
            added.add(rename.to);
        }
        for (const name of changes.retirements) remove(name);
        for (const [name, definition] of Object.entries(before)) {
            if (!removed.has(name) && (!Object.hasOwn(after, name) || !_.isEqual(after[name], definition))) fail();
        }
        if (Object.keys(after).some(name => !Object.hasOwn(before, name) && !added.has(name))) fail();
        return true;
    },

    /**
     * Admits DERIVED access only against a previously owner-persisted exact complete binding.
     * Missing pins never adopt configuration or connect storage. Legacy explicit tenants are unchanged.
     * @param {string} tenant Tenant code.
     * @returns {boolean} True for an exact binding or a non-DERIVED/default tenant.
     */
    assertTenantNamespaceBinding: function (tenant) {
        if (tenant === (CONFIG.get('defaultTenant') || 'default') ||
            CONFIG.get('database', tenant)?.tenantNamespace === undefined) return true;
        const observation = configurationObservations.get(this);
        if (observation?.boundTenants.has(tenant)) return true;
        const candidate = this.buildTenantNamespaceBinding(tenant);
        const bindings = CONFIG.get('database', tenant)?.tenantNamespaceBindings;
        if (!bindings || Object.getPrototypeOf(bindings) !== Object.prototype ||
            !Object.hasOwn(bindings, candidate.scopeKey) || !_.isEqual(bindings[candidate.scopeKey], candidate.binding)) {
            throw new CLASSES.NodicsError('ERR_DATABASE_TENANT_BINDING', 'Missing or mismatched durable tenant namespace binding');
        }
        observation?.boundTenants.add(tenant);
        return true;
    },

    /**
     * Creates non-secret intent for NEW provisioning, persisted in Tenant.properties.
     * @param {string} tenantCode Exact tenant code.
     * @returns {Object} Independent fragment, never a physical database override.
     */
    createTenantNamespaceIntent: function (tenantCode) {
        if (typeof tenantCode !== 'string' || !tenantCode || tenantCode.trim() !== tenantCode ||
            Buffer.byteLength(tenantCode, 'utf8') > 256 || /[\u0000-\u001f\u007f]/u.test(tenantCode) ||
            tenantCode === (CONFIG.get('defaultTenant') || 'default')) {
            throw new CLASSES.NodicsError('ERR_DATABASE_TENANT_NAMESPACE', 'Invalid tenant namespace intent');
        }
        return { database: { tenantNamespace: { version: 1, mode: 'DERIVED', tenantCode } } };
    },

    /**
     * Resolves layered configuration without provider operations or recursive peer checks.
     * @param {string} moduleName Module code.
     * @param {string} tenant Tenant code.
     * @returns {Object} Independent resolved adapter configuration.
     */
    resolveTenantDatabaseConfiguration: function (moduleName, tenant) {
        let tenantConfig = CONFIG.get('database', tenant);
        if (!_.isPlainObject(tenantConfig) || !_.isPlainObject(tenantConfig.default)) {
            throw new CLASSES.NodicsError('ERR_DBS_00003', 'Tenant database configuration must define database.default for tenant: ' + tenant);
        }
        let dbConfig = this.mergeDatabaseFragments(tenantConfig, moduleName);
        let connConfig = this.validateDatabaseConfiguration(moduleName, tenant, dbConfig);
        connConfig.options = _.merge({}, dbConfig.options, connConfig.options);
        const defaultTenant = CONFIG.get('defaultTenant') || 'default';
        if (tenant === defaultTenant) return connConfig;
        const intent = tenantConfig.tenantNamespace;
        if (intent !== undefined) {
            const expected = this.createTenantNamespaceIntent(tenant).database.tenantNamespace;
            if (!intent || Object.getPrototypeOf(intent) !== Object.prototype ||
                Object.keys(intent).length !== 3 || !_.isEqual(intent, expected)) {
                throw new CLASSES.NodicsError('ERR_DATABASE_TENANT_NAMESPACE', 'Invalid tenant namespace intent');
            }
        }
        const baseConfig = CONFIG.get('database', defaultTenant);
        if (!baseConfig || !baseConfig.default) {
            throw new CLASSES.NodicsError('ERR_DATABASE_TENANT_NAMESPACE', 'Missing base database namespace');
        }
        const base = this.mergeDatabaseFragments(baseConfig, moduleName);
        const baseAdapter = this.validateDatabaseConfiguration(moduleName, defaultTenant, base);
        const sameProvider = base.options.databaseType === dbConfig.options.databaseType;
        const provider = typeof SERVICE === 'undefined' ? undefined : SERVICE[connConfig.options.connectionHandler];
        if (!provider || typeof provider.validateTenantDatabaseName !== 'function') {
            throw new CLASSES.NodicsError('ERR_DATABASE_TENANT_NAMESPACE', 'Provider has no tenant namespace contract');
        }
        for (const channel of ['master', 'test']) {
            if (!connConfig[channel]) continue;
            const configured = connConfig[channel].databaseName;
            if (intent && baseAdapter[channel] && configured === baseAdapter[channel].databaseName) {
                if (!sameProvider || typeof provider.deriveTenantDatabaseName !== 'function') {
                    throw new CLASSES.NodicsError('ERR_DATABASE_TENANT_NAMESPACE', 'Provider has no qualified automatic tenant derivation');
                }
                connConfig[channel].databaseName = provider.deriveTenantDatabaseName(configured, tenant);
            }
            if (provider.validateTenantDatabaseName(connConfig[channel].databaseName) !== true) {
                throw new CLASSES.NodicsError('ERR_DATABASE_TENANT_NAMESPACE', 'Provider did not admit tenant database namespace');
            }
        }
        return connConfig;
    },

    /**
     * Merges the default, selected group, and exact member in precedence order.
     * @param {Object} database Effective base or tenant database properties.
     * @param {string} moduleName Exact module owning the connection.
     * @returns {Object} Validated independent provider configuration fragments.
     */
    mergeDatabaseFragments: function (database, moduleName) {
        const fail = () => { throw new CLASSES.NodicsError('ERR_DBS_00003', 'Invalid database destination for module: ' + moduleName); };
        if (!_.isPlainObject(database) || !_.isPlainObject(database.default)) fail();
        const fragments = [database.default];
        const group = this.databaseGroupFragment(database, moduleName);
        if (group) fragments.push(group);
        if (moduleName !== 'default' && this.hasConnectionFragment(database, moduleName)) fragments.push(database[moduleName]);
        if (fragments.some(fragment => !_.isPlainObject(fragment))) fail();
        const merged = _.merge({}, ...fragments);
        const type = merged.options?.databaseType;
        // Check authored fragments before Lodash can hide explicit undefined values.
        for (const fragment of fragments) {
            if (Object.hasOwn(fragment, 'inheritToMembers') && typeof fragment.inheritToMembers !== 'boolean') fail();
            if (Object.hasOwn(fragment, 'options') && !_.isPlainObject(fragment.options)) fail();
            if (fragment.options && Object.hasOwn(fragment.options, 'databaseType') &&
                (typeof fragment.options.databaseType !== 'string' || !fragment.options.databaseType.trim())) fail();
            if (!Object.hasOwn(fragment, type)) continue;
            const adapter = fragment[type];
            if (!_.isPlainObject(adapter)) fail();
            if (Object.hasOwn(adapter, 'options') && !_.isPlainObject(adapter.options)) fail();
            if (adapter.options && Object.hasOwn(adapter.options, 'connectionHandler') &&
                (typeof adapter.options.connectionHandler !== 'string' || !adapter.options.connectionHandler.trim())) fail();
            for (const channel of ['master', 'test']) {
                if (!Object.hasOwn(adapter, channel)) continue;
                if (!_.isPlainObject(adapter[channel])) fail();
                for (const key of ['URI', 'databaseName']) {
                    if (Object.hasOwn(adapter[channel], key) &&
                        (typeof adapter[channel][key] !== 'string' || !adapter[channel][key].trim())) fail();
                }
            }
        }
        return merged;
    },

    /**
     * Rejects aliases and registered-handle relocation before connection/model/Init work.
     * Comparison is deliberately endpoint-independent and case-insensitive.
     * @param {string} moduleName Module code.
     * @param {string} tenant Tenant code.
     * @param {Object} connection Resolved adapter.
     * @returns {boolean} True when isolated against configured active peers.
     */
    assertTenantDatabaseIsolation: function (moduleName, tenant, connection) {
        const defaultTenant = CONFIG.get('defaultTenant') || 'default';
        if (tenant === defaultTenant) return true;
        const modules = [...new Set(['default', ...this.getDatabaseActiveModules()])];
        const tenants = [...new Set([defaultTenant, ...NODICS.getActiveTenants()])];
        for (const peer of tenants) {
            if (peer === tenant) continue;
            for (const module of modules) {
                const other = this.resolveObservedConfiguration(this, module, peer);
                for (const channel of ['master', 'test']) {
                    if (!connection[channel]) continue;
                    if (['master', 'test'].some(otherChannel => other[otherChannel] &&
                        other[otherChannel].databaseName.toLowerCase() === connection[channel].databaseName.toLowerCase())) {
                        throw new CLASSES.NodicsError('ERR_DATABASE_TENANT_NAMESPACE', 'Tenant database namespace aliases another tenant');
                    }
                }
            }
        }
        if (connection.test && connection.master.databaseName.toLowerCase() === connection.test.databaseName.toLowerCase()) {
            throw new CLASSES.NodicsError('ERR_DATABASE_TENANT_NAMESPACE', 'Tenant database channels alias');
        }
        const held = this.dbs[moduleName]?.[tenant];
        for (const channel of ['master', 'test']) {
            const original = held?.[channel]?.getConnection?.()?.databaseName;
            if (original && original !== connection[channel]?.databaseName) {
                throw new CLASSES.NodicsError('ERR_DATABASE_TENANT_NAMESPACE', 'Established tenant namespace cannot be relocated');
            }
        }
        return true;
    },

    /**
     * Registers a tenant database handle for a module.
     *
     * @param {string} moduleName Active module name.
     * @param {string} tenant Active tenant code.
     * @param {Object} database Database handle or connection wrapper.
     * @param {Object} [acquisition] Configuration and channel selection captured before provider dispatch.
     * @returns {undefined}
     * @sideEffects Mutates the in-memory `dbs` registry.
     * @throws {CLASSES.NodicsError} When module or tenant input is invalid.
     */
    addTenantDatabase: function (moduleName, tenant, database, acquisition) {
        this.validateModuleTenant(moduleName, tenant);
        if (!database || typeof database !== 'object') {
            throw new CLASSES.NodicsError('ERR_DBS_00003', 'Tenant database handle is required for module: ' + moduleName + ', tenant: ' + tenant);
        }
        const retained = this.dbs[moduleName]?.[tenant];
        if (retained && retained !== database) {
            throw new CLASSES.NodicsError('ERR_DBS_00003', 'Existing database registration cannot be replaced');
        }
        if (acquisition && !retained) {
            acquiredConfigurations.set(database, _.cloneDeep(acquisition));
            if (!this.dbs[moduleName]) this.dbs[moduleName] = {};
            this.dbs[moduleName][tenant] = database;
        }
        const current = { tenant, configuration: this.getDatabaseConfiguration(moduleName, tenant),
            testEnabled: this.isTestDatabaseEnabled() };
        const original = acquiredConfigurations.get(database) || acquisition || current;
        if (!_.isEqual(original, current)) {
            throw new CLASSES.NodicsError('ERR_DBS_00003', 'Database acquisition configuration changed');
        }
        acquiredConfigurations.set(database, _.cloneDeep(original));
        if (!this.dbs[moduleName]) this.dbs[moduleName] = {};
        this.dbs[moduleName][tenant] = database;
    },

    /**
     * Reads a tenant database handle from the module registry.
     *
     * @param {string} moduleName Active module name. Shares default only for identical effective configuration.
     * @param {string} tenant Active tenant code.
     * @returns {Object|undefined} Database handle for the tenant.
     * @throws {CLASSES.NodicsError} When module or tenant input is invalid.
     */
    getTenantDatabase: function (moduleName, tenant) {
        const configuration = this.getDatabaseConfiguration(moduleName, tenant);
        return this.getAdmittedTenantDatabase(moduleName, tenant, configuration);
    },

    /** Returns the existing framework test-channel selection, without defining new defaults. */
    isTestDatabaseEnabled: function () {
        const test = CONFIG.get('test');
        return test?.enabled === true && test.uTest?.enabled === true;
    },

    /**
     * Selects exact or same-tenant shared handles after scope, isolation and binding admission.
     * Acquisition evidence must still match the full effective configuration and channel selection.
     * Missing exact handles may share default only on full resolved equality; stale handles reject.
     * @param {string} moduleName Admitted module.
     * @param {string} tenant Admitted tenant.
     * @param {Object} configuration Fresh resolved configuration.
     * @returns {Object|undefined} Admitted handle, or undefined when none matches.
     */
    getAdmittedTenantDatabase: function (moduleName, tenant, configuration) {
        let handle = this.dbs[moduleName]?.[tenant];
        if (!handle && moduleName !== 'default') {
            const defaultConfiguration = this.getDatabaseConfiguration('default', tenant);
            if (!_.isEqual(configuration, defaultConfiguration)) return undefined;
            handle = this.dbs.default?.[tenant];
        }
        if (!handle) return undefined;
        const acquired = acquiredConfigurations.get(handle);
        if (!acquired || !_.isEqual(acquired, { tenant, configuration, testEnabled: this.isTestDatabaseEnabled() })) {
            throw new CLASSES.NodicsError('ERR_DBS_00003', 'Database handle configuration is stale or unregistered');
        }
        return handle;
    },

    /**
     * Checks acquired required handles with fresh scope/isolation admission. The whole-runtime
     * durable binding is checked once per tenant per synchronous observation, not once per
     * module. No evidence survives this call; ordinary reads retain their existing guards.
     * @returns {boolean} False for invalid configuration, missing pins or missing master handles.
     * @override Preserve current binding/isolation checks; never open connections from a probe.
     */
    areRequiredConnectionsReady: function () {
        const modules = this.getDatabaseActiveModules();
        const tenants = NODICS.getActiveTenants();
        const requiredTenants = tenants.length ? tenants : [CONFIG.get('defaultTenant') || 'default'];
        try {
            const origins = this.xNodics && this.xNodics.memberOrigins;
            const readinessOrigin = origins && origins.areRequiredConnectionsReady;
            const legacyAdmissionCustomized = ['getTenantDatabase', 'getDatabaseConfiguration'].some(name =>
                this[name] !== module.exports[name] ||
                (origins && origins[name] && readinessOrigin &&
                    origins[name].contributionIndex > readinessOrigin.contributionIndex));
            // Startup composition preserves function identity. Generated/rebound/custom legacy
            // admissions conservatively keep their getter path, never the direct handle path.
            if (legacyAdmissionCustomized) {
                return modules.every(moduleName => requiredTenants.every(tenant => {
                    const handle = this.getTenantDatabase(moduleName, tenant);
                    return !!(handle && handle.master && handle.master.getConnection && handle.master.getConnection());
                }));
            }
            if (configurationObservations.has(this)) return false;
            configurationObservations.set(this, { destinations: new Map(), boundTenants: new Set() });
            try {
                return requiredTenants.every(tenant => {
                    this.assertTenantNamespaceBinding(tenant);
                    return modules.every(moduleName => {
                        this.validateModuleTenant(moduleName, tenant);
                        const configuration = this.resolveObservedConfiguration(this, moduleName, tenant);
                        this.assertTenantDatabaseIsolation(moduleName, tenant, configuration);
                        const handle = this.getAdmittedTenantDatabase(moduleName, tenant, configuration);
                        return !!(handle && handle.master && handle.master.getConnection && handle.master.getConnection());
                    });
                });
            } finally {
                configurationObservations.delete(this);
            }
        } catch (error) {
            return false;
        }
    },

    /**
     * Enumerates acquired registry scopes for internal cleanup, including inactive tenants/modules.
     * Never resolves configuration, connects a provider, or grants a write admission.
     * @returns {Object[]} Independent exact moduleName/tenant pairs, without handles.
     */
    getRetainedDatabaseScopesForCleanup: function () {
        return Object.keys(this.dbs).flatMap(moduleName =>
            Object.keys(this.dbs[moduleName] || {}).map(tenant => ({ moduleName, tenant })));
    },

    /**
     * Reads ONLY an exact owned retained handle for internal closure, without active/config admission.
     * No module fallback or connection creation is permitted; ordinary readers use getTenantDatabase.
     * @param {string} moduleName Exact retained registry module.
     * @param {string} tenant Exact retained registry tenant.
     * @returns {Object|undefined} Owned retained master/test wrapper.
     */
    getRetainedTenantDatabaseForCleanup: function (moduleName, tenant) {
        if (typeof moduleName !== 'string' || typeof tenant !== 'string' ||
            !Object.hasOwn(this.dbs, moduleName) || !Object.hasOwn(this.dbs[moduleName] || {}, tenant)) return undefined;
        return this.dbs[moduleName][tenant];
    },

    /**
     * Removes a tenant database handle from the module registry.
     *
     * @param {string} moduleName Active module name.
     * @param {string} tenant Active tenant code.
     * @returns {boolean} Always returns true after attempting removal.
     * @sideEffects Deletes an in-memory database handle.
     * @throws {CLASSES.NodicsError} When module or tenant input is invalid.
     */
    removeTenantDatabase: function (moduleName, tenant) {
        this.validateModuleTenant(moduleName, tenant);
        if (this.dbs[moduleName] && this.dbs[moduleName][tenant]) {
            delete this.dbs[moduleName][tenant];
        }
        return true;
    },

    /** Validates an owner-generated notification against its selected model before an exact reread. */
    modelChangeIdentifiers: function (request, model) {
        const event = request?.event;
        const data = event?.data;
        const field = model?.rawSchema?.definition?.code ? 'code' : '_id';
        if (model?.rawSchema?.event?.enabled !== true || !model.moduleName || !model.schemaName || !model.modelName ||
            !request.tenant || event?.tenant !== request.tenant ||
            (request.authData?.tenant !== undefined && request.authData.tenant !== request.tenant) ||
            (request.moduleName !== undefined && request.moduleName !== model.moduleName) ||
            event.sourceName !== model.moduleName || event.target !== model.moduleName ||
            (event.moduleName !== undefined && event.moduleName !== model.moduleName) ||
            ![model.schemaName + 'Save', model.schemaName + 'Updated'].includes(event.event) ||
            data?.schemaName !== model.schemaName || data.modelName !== model.modelName ||
            data.propertyName !== field || !Array.isArray(data.models) || !data.models.length) {
            throw new CLASSES.NodicsError('ERR_DBS_00004', 'Model notification has no matching active owner');
        }
        const ids = data.models.map(id => typeof id === 'string' ? id :
            field === '_id' && typeof id?.toHexString === 'function' ? id.toHexString() : undefined);
        if (ids.some(id => typeof id !== 'string' || !id) || new Set(ids).size !== ids.length) {
            throw new CLASSES.NodicsError('ERR_DBS_00004', 'Model notification identities are invalid');
        }
        return { field, ids };
    },

    /** Reads the exact acknowledged identities without relabeling foreign records or applying partial results. */
    readModelChangeRows: async function (request, model, owner) {
        const { field, ids } = this.modelChangeIdentifiers(request, model);
        const wanted = new Set(ids);
        const result = await owner.get({ tenant: request.tenant, authData: request.authData,
            query: { [field]: { $in: field === '_id' ? ids.map(id => this.toObjectId(model, id)) : ids } },
            options: { recursive: false, skipItemCache: true },
            searchOptions: { pageSize: wanted.size, pageNumber: 1 } });
        if (!isCompleteGeneratedFind(result, wanted.size) || result.result.length !== wanted.size) {
            throw new CLASSES.NodicsError('ERR_DBS_00004', 'Changed records could not be confirmed');
        }
        return result.result.map(row => {
            const value = row?.[field];
            const id = typeof value === 'string' ? value : field === '_id' && value?.toHexString?.();
            if (typeof row?.code !== 'string' || !row.code || Object.hasOwn(Object.prototype, row.code) ||
                row.code === 'prototype' || !wanted.delete(id) ||
                (row.tenant !== undefined && row.tenant !== request.tenant)) {
                throw new CLASSES.NodicsError('ERR_DBS_00004', 'Changed record identity or tenant is invalid');
            }
            const { _id, ...definition } = row;
            return definition;
        });
    },

    /**
     * Converts a value into the configured database object id type when required.
     *
     * @param {Object} schemaModel Schema model containing database options.
     * @param {*} value Raw identifier or already converted object id.
     * @returns {*} Converted object id when the model handler supports conversion.
     */
    toObjectId: function (schemaModel, value) {
        let modelHandlerName = schemaModel.dataBase.getOptions().modelHandler;
        if (UTILS.isObject(value)) {
            return value;
        } else if (!UTILS.isObjectId(value) && SERVICE[modelHandlerName] && SERVICE[modelHandlerName].toObjectId) {
            return SERVICE[modelHandlerName].toObjectId(value);
        } else {
            return value;
        }
    },

    /** Admits a non-plain public scalar only through the already selected schema provider, never caller type markers. */
    isSafePublicScalar: function (schemaModel, value) {
        const handler = schemaModel?.dataBase?.getOptions?.().modelHandler;
        return typeof handler === 'string' && typeof SERVICE[handler]?.isSafePublicScalar === 'function' &&
            SERVICE[handler].isSafePublicScalar(value) === true;
    },

    /**
     * Replaces the cached schema interceptor registry.
     *
     * @param {Object} interceptors Interceptor registry keyed by schema name.
     * @returns {undefined}
     */
    setSchemaInterceptors: function (interceptors) {
        this.interceptors = interceptors;
    },

    /**
     * Returns schema interceptors, building the cache on first access.
     *
     * @param {string} schemaName Schema code.
     * @returns {Object} Prepared schema interceptor configuration.
     */
    getSchemaInterceptors: function (schemaName) {
        if (!this.interceptors[schemaName]) {
            this.interceptors[schemaName] = SERVICE.DefaultInterceptorConfigurationService.prepareItemInterceptors(schemaName, ENUMS.InterceptorType.schema.key);
        }
        return this.interceptors[schemaName];
    },

    /**
     * Refreshes cached schema interceptor definitions.
     *
     * @param {string[]} schemaNames Schema names to refresh, or `default` to refresh all cached schemas.
     * @returns {undefined}
     * @sideEffects Rebuilds entries in the interceptor cache.
     */
    refreshSchemaInterceptors: function (schemaNames) {
        if (this.interceptors && !UTILS.isBlank(this.interceptors) && schemaNames && schemaNames.length > 0) {
            schemaNames.forEach(schemaName => {
                if (!schemaName || schemaName === 'default') {
                    let tmpInterceptors = {};
                    Object.keys(this.interceptors).forEach(schemaName => {
                        tmpInterceptors[schemaName] = SERVICE.DefaultInterceptorConfigurationService.prepareItemInterceptors(schemaName, ENUMS.InterceptorType.schema.key);
                    });
                    this.interceptors = tmpInterceptors;
                } else if (this.interceptors[schemaName]) {
                    this.interceptors[schemaName] = SERVICE.DefaultInterceptorConfigurationService.prepareItemInterceptors(schemaName, ENUMS.InterceptorType.schema.key);
                }
            });
        }
    },

    /**
     * Handles schema interceptor update events.
     *
     * @param {Object} request Nodics event request.
     * @param {Object} request.event Event payload.
     * @param {string[]} request.event.data Schema names affected by the update.
     * @param {Function} callback Node-style callback.
     * @returns {undefined}
     */
    handleSchemaInterceptorUpdated: function (request, callback) {
        try {
            const items = definitionChangeItems(request, 'schemaInterceptorUpdated', { interceptor: true });
            this.refreshSchemaInterceptors(items);
        } catch (error) {
            callback(new CLASSES.NodicsError(error, null, 'ERR_EVNT_00000'));
            return;
        }
        callback(null, { code: 'SUC_EVNT_00000' });
    },

    /**
     * Replaces the cached schema validator registry.
     *
     * @param {Object} validators Validator registry keyed by tenant and schema name.
     * @returns {undefined}
     */
    setSchemaValidators: function (validators) {
        this.validators = validators;
    },

    /**
     * Returns schema validators for a tenant and schema, building the cache on first access.
     *
     * @param {string} tenant Active tenant code.
     * @param {string} schemaName Schema code.
     * @returns {Object} Prepared validator configuration.
     */
    getSchemaValidators: function (tenant, schemaName) {
        if (!this.validators[tenant] || !this.validators[tenant][schemaName]) {
            if (!this.validators[tenant]) this.validators[tenant] = {};
            this.validators[tenant][schemaName] = SERVICE.DefaultValidatorConfigurationService.prepareItemValidators(tenant, schemaName, ENUMS.InterceptorType.schema.key);
        }
        return this.validators[tenant][schemaName];
    },

    /**
     * Refreshes cached schema validator definitions for a tenant.
     *
     * @param {string} tenant Active tenant code.
     * @param {string[]} schemaNames Schema names to refresh, or `default` to refresh all cached schemas.
     * @returns {undefined}
     * @sideEffects Rebuilds entries in the tenant validator cache.
     */
    refreshSchemaValidators: function (tenant, schemaNames) {
        if (this.validators[tenant] && !UTILS.isBlank(this.validators[tenant]) && schemaNames && schemaNames.length > 0) {
            schemaNames.forEach(schemaName => {
                if (!schemaName || schemaName === 'default') {
                    let tenantValidators = {};
                    Object.keys(this.validators[tenant]).forEach(schemaName => {
                        tenantValidators[schemaName] = SERVICE.DefaultValidatorConfigurationService.prepareItemValidators(tenant, schemaName, ENUMS.InterceptorType.schema.key);
                    });
                    this.validators[tenant] = tenantValidators;
                } else if (this.validators[tenant][schemaName]) {
                    this.validators[tenant][schemaName] = SERVICE.DefaultValidatorConfigurationService.prepareItemValidators(tenant, schemaName, ENUMS.InterceptorType.schema.key);
                }
            });
        }
    },

    /**
     * Handles schema validator update events.
     *
     * @param {Object} request Nodics event request.
     * @param {string} request.tenant Active tenant code.
     * @param {Object} request.event Event payload.
     * @param {string[]} request.event.data Schema names affected by the update.
     * @param {Function} callback Node-style callback.
     * @returns {undefined}
     */
    handleSchemaValidatorUpdated: function (request, callback) {
        try {
            const items = definitionChangeItems(request, 'schemaValidatorUpdated', { interceptor: false });
            this.refreshSchemaValidators(request.tenant, items);
        } catch (error) {
            callback(new CLASSES.NodicsError(error, null, 'ERR_EVNT_00000'));
            return;
        }
        callback(null, { code: 'SUC_EVNT_00000' });
    },
};
