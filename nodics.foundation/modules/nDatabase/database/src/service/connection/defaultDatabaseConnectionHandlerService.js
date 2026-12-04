/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');
// Provenance of opened handles, not a second connection registry.
const openedConnectionConfigurations = new WeakMap();
// Failed closes of rejected acquisitions remain cleanup-only; never available to readers.
const rejectedAcquisitionCleanup = new Map();

/**
 * @module database/service/connection/DefaultDatabaseConnectionHandlerService
 * @description Coordinates tenant and module database connection lifecycle for
 * Nodics. It creates default and module-specific database handles, registers
 * them in the runtime registry, detects initialization requirements, retrieves
 * runtime schemas, and closes active connections.
 * @layer service
 * @owner database
 * @override Project modules may override this service to customize tenant
 * connection strategy, database bootstrap, runtime schema retrieval, or channel
 * handling while preserving module/tenant scoped connection registration.
 *
 * @property {Object} SERVICE.DefaultDatabaseConfigurationService Resolves and stores tenant database handles.
 * @property {Object} SERVICE[connectionHandler] Database-specific connection adapter.
 * @property {Object} CONFIG.database Layered database configuration.
 * @property {Object} CONFIG.test.uTest Test channel configuration.
 */
module.exports = {
    /**
     * Initializes the database connection handler.
     *
     * @param {Object} options Startup options supplied by the module initializer.
     * @returns {Promise<boolean>} Resolves when initialization is complete.
     */
    init: function (options) {
        if (SERVICE.DefaultRuntimeLifecycleService) {
            SERVICE.DefaultRuntimeLifecycleService.registerContributor('databaseConnections', {
                order: 600,
                shutdown: () => this.closeAllConnections()
            });
        }
        if (SERVICE.DefaultHealthService) {
            SERVICE.DefaultHealthService.registerReadinessContributor('databaseConnections', {
                required: true,
                order: 100,
                description: 'Required tenant database handles are initialized',
                check: () => this.areRequiredConnectionsReady()
            });
        }
        return Promise.resolve(true);
    },

    /**
     * Finalizes the database connection handler.
     *
     * @param {Object} options Startup options supplied by the module initializer.
     * @returns {Promise<boolean>} Resolves when post-initialization is complete.
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /** Checks existing required tenant database handles without opening probe connections. */
    areRequiredConnectionsReady: function () {
        if (typeof SERVICE.DefaultDatabaseConfigurationService.areRequiredConnectionsReady === 'function') {
            return SERVICE.DefaultDatabaseConfigurationService.areRequiredConnectionsReady();
        }
        let modules = SERVICE.DefaultDatabaseConfigurationService.getDatabaseActiveModules();
        let tenants = NODICS.getActiveTenants();
        if (tenants.length === 0) tenants = [CONFIG.get('defaultTenant') || 'default'];
        return modules.every(moduleName => tenants.every(tenant => {
            let value;
            try { value = SERVICE.DefaultDatabaseConfigurationService.getTenantDatabase(moduleName, tenant); } catch (error) { return false; }
            return !!(value && value.master && value.master.getConnection && value.master.getConnection());
        }));
    },

    /** Closes all registered module and tenant database handles during shutdown. */
    closeAllConnections: async function () {
        const scopes = SERVICE.DefaultDatabaseConfigurationService.getRetainedDatabaseScopesForCleanup();
        const closed = new Set();
        const results = await Promise.allSettled([
            ...scopes.map(({ moduleName, tenant }) => this.closeConnection(moduleName, tenant, closed)),
            this.closeRejectedAcquisitions()
        ]);
        const failure = results.find(result => result.status === 'rejected');
        if (failure) throw failure.reason;
        return true;
    },

    /** Retains only cleanup for a client that could not be acquired by its owner. */
    retainRejectedAcquisition: function (identity, close) {
        if (!rejectedAcquisitionCleanup.has(identity)) rejectedAcquisitionCleanup.set(identity, { close });
    },

    /** Attempts every rejected acquisition close; failures remain available for shutdown retry. */
    closeRejectedAcquisitions: async function (identities = [...rejectedAcquisitionCleanup.keys()]) {
        const results = await Promise.allSettled(identities.map(async identity => {
            const entry = rejectedAcquisitionCleanup.get(identity);
            if (!entry) return;
            if (!entry.closing) entry.closing = Promise.resolve().then(() => entry.close());
            try {
                await entry.closing;
                rejectedAcquisitionCleanup.delete(identity);
            } finally { entry.closing = undefined; }
        }));
        const failure = results.find(result => result.status === 'rejected');
        if (failure) throw failure.reason;
        return true;
    },

    /** Acquires one admitted provider channel without publishing it to the runtime registry. */
    acquireDatabaseHandle: async function (moduleName, options, channel, provider) {
        const database = new CLASSES.Database();
        database.setName(moduleName);
        database.setURI(channel.URI);
        database.setOptions(options);
        database.setConnectionOptions(channel.options);
        const result = await provider.createConnection(channel);
        database.setClient(result.client);
        try {
            database.setConnection(result.connection);
            database.setCollections(result.collections);
            database.setCapabilities(result.capabilities);
            return database;
        } catch (error) {
            try { await this.closeUnregisteredDatabaseHandles(provider, { master: database }); }
            catch (_) { this.LOG.error('Unregistered database connection cleanup failed'); }
            throw error;
        }
    },

    /** Releases temporary handles unless an exact retained runtime scope already owns the same client. */
    closeUnregisteredDatabaseHandles: async function (provider, handles) {
        const registry = SERVICE.DefaultDatabaseConfigurationService;
        const retained = new Set();
        for (const scope of registry.getRetainedDatabaseScopesForCleanup()) {
            const value = registry.getRetainedTenantDatabaseForCleanup(scope.moduleName, scope.tenant);
            for (const database of [value?.master, value?.test]) {
                if (database) retained.add(database.getClient?.() || database);
            }
        }
        const identities = new Set();
        for (const database of [handles.master, handles.test]) {
            if (!database) continue;
            const identity = database.getClient?.() || database;
            if (retained.has(identity)) continue;
            this.retainRejectedAcquisition(identity, () => provider.closeConnection(database));
            identities.add(identity);
        }
        await this.closeRejectedAcquisitions([...identities]);
    },

    /** Reads tool/build schemas through an admitted borrowed default or an owned temporary master. */
    readRuntimeSchemasForBuild: async function () {
        const tenant = CONFIG.get('defaultTenant') || 'default';
        const registry = SERVICE.DefaultDatabaseConfigurationService;
        const borrowed = registry.getTenantDatabase('default', tenant);
        if (borrowed?.master) return this.getRuntimeSchema(borrowed.master);
        const configuration = registry.getDatabaseConfiguration('default', tenant);
        const provider = SERVICE[configuration.options.connectionHandler];
        if (typeof provider?.createConnection !== 'function' || typeof provider?.closeConnection !== 'function' ||
                typeof provider?.getRuntimeSchema !== 'function') {
            throw new CLASSES.NodicsError('ERR_DBS_00000', 'Runtime schema connection provider unavailable');
        }
        const master = await this.acquireDatabaseHandle('default', configuration.options, configuration.master, provider);
        let readFailed = false;
        try { return await this.getRuntimeSchema(master); }
        catch (error) { readFailed = true; throw error; }
        finally {
            try { await this.closeUnregisteredDatabaseHandles(provider, { master }); }
            catch (error) {
                if (!readFailed) throw error;
                this.LOG.error('Temporary runtime schema connection cleanup failed');
            }
        }
    },

    /**
     * Removes a registered tenant database handle.
     *
     * @param {string} moduleName Active module name.
     * @param {string} tntCode Tenant code.
     * @returns {Promise<boolean>} Resolves after the registry entry is removed.
     * @sideEffects Mutates the database configuration service registry.
     */
    removeTenantDatabase: function (moduleName, tntCode) {
        return new Promise((resolve, reject) => {
            SERVICE.DefaultDatabaseConfigurationService.removeTenantDatabase(moduleName, tntCode);
            resolve(true);
        });
    },

    /**
     * Creates database connections for the default database and optionally all database-enabled modules.
     *
     * @param {string} [tntCode] Tenant code. Falls back to configured default tenant.
     * @param {boolean} [onlyDefault=false] When true, only the default database is connected.
     * @returns {Promise<boolean>} Resolves after connections are registered.
     * @throws {CLASSES.NodicsError} When connection configuration or adapter execution fails.
     */
    createDatabaseConnection: function (tntCode, onlyDefault = false) {
        let _self = this;
        return new Promise((resolve, reject) => {
            try {
                tntCode = tntCode || CONFIG.get('defaultTenant') || 'default';
                let dbModules = SERVICE.DefaultDatabaseConfigurationService.getDatabaseActiveModules();
                let defaultIndex = dbModules.indexOf('default');
                if (defaultIndex >= 0) {
                    dbModules.splice(defaultIndex, 1);
                }
                // Admit the whole requested batch before even the default provider opens.
                const registry = SERVICE.DefaultDatabaseConfigurationService;
                registry.getDatabaseConfiguration('default', tntCode);
                const groups = [];
                for (const moduleName of onlyDefault ? [] : dbModules) {
                    const configuration = registry.getDatabaseConfiguration(moduleName, tntCode);
                    const group = groups.find(item => _.isEqual(item.configuration, configuration));
                    if (group) group.modules.push(moduleName);
                    else groups.push({ configuration, modules: [moduleName] });
                }
                _self.createDatabase('default', tntCode).then(success => {
                    const allModules = groups.map(async group => {
                        for (const moduleName of group.modules) await _self.createDatabase(moduleName, tntCode);
                    });
                    Promise.allSettled(allModules).then(results => {
                        const failure = results.find(result => result.status === 'rejected');
                        if (failure) reject(failure.reason);
                        else resolve(true);
                    });
                }).catch(error => {
                    reject(error);
                });
            } catch (error) {
                if (['ERR_DATABASE_TENANT_NAMESPACE', 'ERR_DATABASE_TENANT_BINDING'].includes(error.code)) return reject(error);
                reject(new CLASSES.NodicsError(error, 'Default database connection error', 'ERR_DBS_00000'));
            }
        });
    },

    /**
     * Creates and registers master/test database handles for one module and tenant.
     *
     * @param {string} moduleName Active module name.
     * @param {string} tntCode Tenant code.
     * @returns {Promise<void>} Resolves when the module database handles are registered.
     * @sideEffects Adds tenant database handles to `DefaultDatabaseConfigurationService`.
     * @throws {CLASSES.NodicsError|string} When configuration or connection creation fails.
     */
    createDatabase: function (moduleName, tntCode) {
        let _self = this;
        return new Promise((resolve, reject) => {
            try {
                let dbConfig = SERVICE.DefaultDatabaseConfigurationService.getDatabaseConfiguration(moduleName, tntCode);
                if (dbConfig && !UTILS.isBlank(dbConfig.options) && dbConfig.options.connectionHandler) {
                    const testConfig = CONFIG.get('test');
                    const testEnabled = testConfig?.enabled === true && testConfig.uTest?.enabled === true;
                    const configuration = _.cloneDeep(dbConfig);
                    const registry = SERVICE.DefaultDatabaseConfigurationService;
                    if (registry.getRetainedTenantDatabaseForCleanup?.(moduleName, tntCode)) {
                        registry.getTenantDatabase(moduleName, tntCode);
                        return resolve();
                    }
                    if (moduleName !== 'default') {
                        const existing = registry.getTenantDatabase('default', tntCode);
                        const matches = handles => {
                            const opened = handles?.master && openedConnectionConfigurations.get(handles.master);
                            return opened?.tenant === tntCode && opened.testEnabled === testEnabled &&
                                _.isEqual(opened.configuration, configuration) && (!testEnabled || handles.test);
                        };
                        const owner = !matches(existing) && registry.getRetainedDatabaseScopesForCleanup?.().find(scope =>
                            scope.tenant === tntCode && matches(registry.getRetainedTenantDatabaseForCleanup(scope.moduleName, tntCode)));
                        const shared = owner ? registry.getTenantDatabase(owner.moduleName, tntCode) : existing;
                        if (matches(shared)) {
                            registry.addTenantDatabase(moduleName, tntCode, { master: shared.master, test: shared.test });
                            return resolve();
                        }
                    }
                    const provider = SERVICE[dbConfig.options.connectionHandler];
                    const register = async handles => {
                        try {
                            registry.addTenantDatabase(moduleName, tntCode, handles, { tenant: tntCode, testEnabled, configuration });
                        } catch (error) {
                            try { await _self.closeUnregisteredDatabaseHandles(provider, handles); }
                            catch (cleanupError) {
                                throw new AggregateError([error, cleanupError], 'Database registration rejected and acquisition cleanup failed');
                            }
                            throw error;
                        }
                        openedConnectionConfigurations.set(handles.master, {
                            tenant: tntCode, testEnabled, configuration
                        });
                    };
                    let testDatabase = null;
                    if (SERVICE[dbConfig.options.connectionHandler] &&
                        SERVICE[dbConfig.options.connectionHandler].createConnection && typeof SERVICE[dbConfig.options.connectionHandler].createConnection === 'function') {
                        _self.LOG.info('Connecting database for tenant: ' + tntCode);
                        _self.acquireDatabaseHandle(moduleName, dbConfig.options, dbConfig.master, provider).then(async masterDatabase => {
                            if (testEnabled) {
                                if (dbConfig.test) {
                                    try {
                                        testDatabase = await _self.acquireDatabaseHandle(moduleName, dbConfig.options, dbConfig.test, provider);
                                    } catch (error) {
                                        try { await _self.closeUnregisteredDatabaseHandles(provider, { master: masterDatabase }); }
                                        catch (_) { _self.LOG.error('Unregistered database connection cleanup failed'); }
                                        throw error;
                                    }
                                    await register({ master: masterDatabase, test: testDatabase });
                                    resolve();
                                } else {
                                    let testDB;
                                    try {
                                        testDB = registry.getTenantDatabase('default', tntCode)?.test;
                                        if (!testDB) {
                                            throw new CLASSES.NodicsError('ERR_DBS_00000', 'Default test database connection is unavailable');
                                        }
                                    } catch (error) {
                                        try { await _self.closeUnregisteredDatabaseHandles(provider, { master: masterDatabase }); }
                                        catch (_) { _self.LOG.error('Unregistered database connection cleanup failed'); }
                                        throw error;
                                    }
                                    await register({
                                        master: masterDatabase,
                                        test: testDB
                                    });
                                    resolve();
                                }
                            } else {
                                await register({
                                    master: masterDatabase,
                                    test: testDatabase
                                });
                                resolve();
                            }
                        }).catch(error => {
                            reject(error);
                        });
                    } else {
                        reject(new CLASSES.NodicsError('ERR_DBS_00000', 'Invalid database configuration for connection handler found for module: ' + moduleName + ', and tenant: ' + tntCode));
                    }
                } else {
                    reject(new CLASSES.NodicsError('ERR_DBS_00000', 'Invalid database configuration found for module: ' + moduleName + ', and tenant: ' + tntCode));
                }
            } catch (error) {
                if (['ERR_DATABASE_TENANT_NAMESPACE', 'ERR_DATABASE_TENANT_BINDING'].includes(error.code)) return reject(error);
                reject(new CLASSES.NodicsError(error, 'Default database connection error', 'ERR_DBS_00000'));
            }
        });
    },

    /**
     * Detects whether database initialization is required for the default tenant.
     *
     * @returns {Promise<boolean>} Resolves after `NODICS.initRequired` is updated.
     * @sideEffects Updates the global Nodics initialization-required flag.
     * @throws {CLASSES.NodicsError} When profile database connection handler is invalid.
     */
    isInitRequired: function () {
        let _self = this;
        return new Promise((resolve, reject) => {
            if (NODICS.isModuleActive(CONFIG.get('profileModuleName'))) {
                let defaultTenant = CONFIG.get('defaultTenant') || 'default';
                let profileModuleName = CONFIG.get('profileModuleName');
                let dbConnection = SERVICE.DefaultDatabaseConfigurationService.getTenantDatabase(profileModuleName, defaultTenant);
                if (dbConnection) {
                    let masterDatabase = dbConnection.master;
                    if (SERVICE[masterDatabase.getOptions().connectionHandler] &&
                        SERVICE[masterDatabase.getOptions().connectionHandler].isInitRequired &&
                        typeof SERVICE[masterDatabase.getOptions().connectionHandler].isInitRequired === 'function') {
                        SERVICE[masterDatabase.getOptions().connectionHandler].isInitRequired(masterDatabase).then(isRequired => {
                            _self.LOG.info(' ###  Database initialization required: ' + isRequired + '  ### ');
                            NODICS.setInitRequired(isRequired);
                            resolve(true);
                        }).catch(error => {
                            reject(error);
                        });
                    } else {
                        reject(new CLASSES.NodicsError('ERR_DBS_00000', 'Invalid database configuration for connection handler found for module: ' + profileModuleName + ', and tenant: ' + defaultTenant));
                    }
                } else {
                    reject(new CLASSES.NodicsError('ERR_DBS_00000', 'Invalid database connection handler found for module: ' + profileModuleName + ', and tenant: ' + defaultTenant));
                }
            } else {
                resolve(true);
            }
        });
    },

    /**
     * Retrieves runtime schema definitions from the default tenant database.
     *
     * @returns {Promise<Object>} Runtime schema map grouped by module and schema code.
     * @throws {CLASSES.NodicsError} When the default database or handler is unavailable.
     */
    getRuntimeSchema: function (acquiredMaster) {
        return new Promise((resolve, reject) => {
            const defaultTenant = CONFIG.get('defaultTenant') || 'default';
            const masterDatabase = acquiredMaster || SERVICE.DefaultDatabaseConfigurationService.getTenantDatabase('default', defaultTenant)?.master;
            if (masterDatabase) {
                if (SERVICE[masterDatabase.getOptions().connectionHandler] &&
                    SERVICE[masterDatabase.getOptions().connectionHandler].getRuntimeSchema &&
                    typeof SERVICE[masterDatabase.getOptions().connectionHandler].getRuntimeSchema === 'function') {
                    SERVICE[masterDatabase.getOptions().connectionHandler].getRuntimeSchema(masterDatabase).then(schemas => {
                        this.LOG.info(' ###  Found runtime schemas ' + schemas.length);
                        let runtimeSchema = {};
                        if (schemas && schemas.length > 0) {
                            schemas.forEach(schema => {
                                if (schema.active === false) return;
                                if (!runtimeSchema[schema.moduleName]) runtimeSchema[schema.moduleName] = {};
                                if (runtimeSchema[schema.moduleName][schema.code]) {
                                    runtimeSchema[schema.moduleName][schema.code] = _.merge(runtimeSchema[schema.moduleName][schema.code], schema);
                                } else {
                                    runtimeSchema[schema.moduleName][schema.code] = schema;
                                }
                            });
                        }
                        resolve(runtimeSchema);
                    }).catch(error => {
                        reject(error);
                    });
                } else {
                    reject(new CLASSES.NodicsError('ERR_DBS_00000', 'Invalid database configuration for connection handler found for module: default, and tenant: ' + defaultTenant));
                }
            } else {
                reject(new CLASSES.NodicsError('ERR_DBS_00000', 'Invalid database connection handler found for module: default, and tenant: ' + defaultTenant));
            }
        });
    },

    /**
     * Closes master and test database connections for one module and tenant.
     *
     * @param {string} moduleName Active module name.
     * @param {string} tntCode Tenant code.
     * @returns {Promise<boolean>} Resolves after owned handles close.
     * @sideEffects Delegates connection closure to the configured connection handler.
     */
    closeConnection: async function (moduleName, tntCode, closed = new Set()) {
        const connection = SERVICE.DefaultDatabaseConfigurationService.getRetainedTenantDatabaseForCleanup(moduleName, tntCode);
        const work = [];
        for (const database of connection ? [connection.master, connection.test] : []) {
            if (!database) continue;
            const handle = (typeof database.getClient === 'function' ? database.getClient() : undefined) || database;
            if (closed.has(handle)) continue;
            closed.add(handle);
            work.push(Promise.resolve().then(() => {
                const handler = SERVICE[database.getOptions().connectionHandler];
                if (!handler || typeof handler.closeConnection !== 'function') {
                    throw new CLASSES.NodicsError('ERR_DBS_00000', 'Retained database has no closure provider');
                }
                return handler.closeConnection(database);
            }));
        }
        const results = await Promise.allSettled(work);
        const failure = results.find(result => result.status === 'rejected');
        if (failure) throw failure.reason;
        return true;
    }
};
