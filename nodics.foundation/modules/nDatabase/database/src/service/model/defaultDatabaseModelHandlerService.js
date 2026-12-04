/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');
const fs = require('fs');
const path = require('path');

/**
 * @module database/service/model/DefaultDatabaseModelHandlerService
 * @description Builds and maintains tenant/channel scoped generated database
 * models from effective Nodics schemas. This service connects schema merging to
 * runtime model registries and delegates database-specific model creation to the
 * configured model handler.
 * @layer service
 * @owner database
 * @override Project modules may override this service to customize model
 * generation, channel handling, middleware registration, or database adapter
 * delegation while preserving module, tenant, schema, and channel isolation.
 *
 * @property {Object} NODICS.modules Active module registry containing `rawSchema` and generated `models`.
 * @property {Object} SERVICE.DefaultDatabaseConfigurationService Resolves tenant database handles.
 * @property {Object} SERVICE[modelHandler] Database-specific model adapter.
 * @property {Object} NODICS.rawModels Raw model middleware definitions loaded from module hierarchy.
 */
module.exports = {
    /**
     * Returns true when a module may build local generated database models.
     *
     * @param {string} moduleName Module name to check.
     * @returns {boolean} True when the module is active in this runtime.
     */
    isLocalActiveModule: function (moduleName) {
        return !NODICS.isModuleActive || NODICS.isModuleActive(moduleName);
    },

    /**
     * Initializes the database model handler.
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
     * Finalizes the database model handler.
     *
     * @param {Object} options Startup options supplied by the module initializer.
     * @returns {Promise<boolean>} Resolves when post-initialization is complete.
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Removes all generated models for one module and tenant.
     *
     * @param {string} moduleName Active module name.
     * @param {string} tntCode Tenant code.
     * @returns {Promise<boolean>} Resolves after model registry cleanup.
     * @sideEffects Deletes `moduleObject.models[tntCode]`.
     */
    removeModelsForTenant: function (moduleName, tntCode) {
        return new Promise((resolve, reject) => {
            try {
                let moduleObject = NODICS.getModule(moduleName);
                if (moduleObject.models && moduleObject.models[tntCode]) {
                    this.LOG.debug('Deleting all models for tenant: ' + tntCode + ' from module: ' + moduleName);
                    delete moduleObject.models[tntCode];
                }
                resolve(true);
            } catch (error) {
                reject(new CLASSES.NodicsError(error, 'While removing models for tenant' + tntCode, 'ERR_DBS_00000'));
            }
        });
    },

    /**
     * Removes one schema and its generated models from every active tenant.
     *
     * @param {string} moduleName Active module name.
     * @param {string} schemaName Schema code.
     * @returns {undefined}
     * @sideEffects Deletes raw schema and master/test generated model entries.
     */
    removeModelFromModule: function (moduleName, schemaName) {
        let moduleObject = NODICS.getModule(moduleName);
        let modelName = UTILS.createModelName(schemaName);
        NODICS.getActiveTenants().forEach(tntCode => {
            if (moduleObject.rawSchema[schemaName]) {
                delete moduleObject.rawSchema[schemaName];
            }
            if (moduleObject.models[tntCode] &&
                moduleObject.models[tntCode].master &&
                moduleObject.models[tntCode].master[modelName]) {
                delete moduleObject.models[tntCode].master[modelName];
            }
            if (moduleObject.models[tntCode] &&
                moduleObject.models[tntCode].test &&
                moduleObject.models[tntCode].test[modelName]) {
                delete moduleObject.models[tntCode].test[modelName];
            }
        });
    },

    /**
     * Restore exactly the affected schema handles after removing a governed overlay.
     * Withdraw stale handles before awaiting an adapter. A failed refresh can be retried
     * without leaving the previous tenant or test-channel binding accessible.
     */
    reconcileRuntimeSchemaModels: async function (affectedSchemas) {
        const bindings = [];
        for (const { moduleName, schemaName } of affectedSchemas) {
            const moduleObject = NODICS.getModule(moduleName);
            const schema = moduleObject.rawSchema[schemaName];
            const modelName = UTILS.createModelName(schemaName);
            for (const tntCode of NODICS.getActiveTenants()) {
                const registered = moduleObject.models?.[tntCode];
                if (registered?.master) delete registered.master[modelName];
                if (registered?.test) delete registered.test[modelName];
                if (schema?.model === true && (!schema.tenants || schema.tenants.includes(tntCode))) {
                    bindings.push({ moduleName, schemaName, moduleObject, modelName, tntCode });
                }
            }
        }
        for (const binding of bindings) {
            const { moduleName, moduleObject, modelName, tntCode } = binding;
            const dataBase = SERVICE.DefaultDatabaseConfigurationService.getTenantDatabase(moduleName, tntCode);
            if (!dataBase?.master) continue;
            // Build both channels off-registry so a declined test binding cannot publish half a refresh.
            const prepared = { ...moduleObject, models: { [tntCode]: {} } };
            await this.buildModel({ ...binding, dataBase, moduleObject: prepared });
            moduleObject.models ??= {};
            const tenantModels = moduleObject.models[tntCode] ??= {};
            for (const [channel, models] of Object.entries(prepared.models[tntCode])) {
                const registered = tenantModels[channel] ??= {};
                registered[modelName] = models[modelName];
            }
        }
    },

    /**
     * Builds generated models for every active module for one tenant.
     *
     * @param {string} [tntCode] Explicit tenant code, or the configured default tenant.
     * @returns {Promise<boolean>} Resolves after all active module models are built.
     */
    buildModelsForTenant: function (tntCode = CONFIG.get('defaultTenant')) {
        let _self = this;
        return new Promise((resolve, reject) => {
            try {
                if (typeof tntCode !== 'string' || !tntCode.trim()) {
                    reject(new Error('A tenant is required to build database models'));
                    return;
                }
                _self.buildModelsForModules(tntCode, NODICS.getActiveModules()).then(success => {
                    resolve(success);
                }).catch(error => {
                    reject(error);
                });
            } catch (error) {
                reject(new CLASSES.NodicsError(error, 'while building models for tenant: ' + tntCode, 'ERR_DBS_00000'));
            }
        });
    },

    /**
     * Ensures generated CRUD services are available for every active local schema
     * after runtime models are rebuilt.
     *
     * @returns {Promise<boolean>} Resolves after required generated services are verified.
     * @sideEffects Preserves already composed services; missing generated baselines reject startup.
     */
    ensureGeneratedSchemaServices: function () {
        let _self = this;
        return new Promise((resolve, reject) => {
            try {
                _.each(NODICS.getActiveModules(), moduleName => {
                    let moduleObject = NODICS.getModule(moduleName);
                    if (!_self.isLocalActiveModule(moduleName) || !moduleObject || !moduleObject.rawSchema) {
                        return;
                    }
                    _.each(moduleObject.rawSchema, (rawSchema, schemaName) => {
                        if (rawSchema && rawSchema.model && rawSchema.service && rawSchema.service.enabled === true) {
                            _self.ensureGeneratedSchemaService(moduleName, schemaName);
                        }
                    });
                });
                resolve(true);
            } catch (error) {
                reject(new CLASSES.NodicsError(error, 'while ensuring generated schema services', 'ERR_DBS_00000'));
            }
        });
    },

    /**
     * Requires the server build's generated service baseline without fabricating a runtime replacement.
     * @param {string} moduleName Owning active module.
     * @param {string} schemaName Schema code.
     * @returns {Object} Already composed generated/custom service.
     */
    ensureGeneratedSchemaService: function (moduleName, schemaName) {
        const serviceName = 'Default' + schemaName.toUpperCaseFirstChar() + 'Service';
        const expected = path.join(NODICS.getGeneratedArtifactPath('service'), serviceName + '.js');
        if (!fs.existsSync(expected) || !SERVICE[serviceName]) {
            throw new Error('Generated service is missing for ' + moduleName + '.' + schemaName +
                '. Run the selected project server build before startup: ' + expected);
        }
        return SERVICE[serviceName];
    },

    /**
     * Builds generated models for a supplied module list sequentially.
     *
     * @param {string} tntCode Tenant code.
     * @param {string[]} modules Mutable module list to process.
     * @returns {Promise<boolean>} Resolves after all modules are processed.
     * @sideEffects Consumes the `modules` array with `shift`.
     */
    buildModelsForModules: function (tntCode, modules) {
        let _self = this;
        return new Promise((resolve, reject) => {
            if (modules.length > 0) {
                let moduleName = modules.shift();
                _self.buildModelsForModule(tntCode, moduleName).then(success => {
                    _self.buildModelsForModules(tntCode, modules).then(success => {
                        resolve(success);
                    }).catch(error => {
                        reject(error);
                    });
                }).catch(error => {
                    reject(error);
                });
            } else {
                resolve(true);
            }
        });
    },

    /**
     * Builds generated models for one module and tenant.
     *
     * @param {string} tntCode Tenant code.
     * @param {string} moduleName Active module name.
     * @returns {Promise<boolean>} Resolves when module models are built or skipped.
     * @sideEffects Initializes `moduleObject.models[tntCode]`.
     */
    buildModelsForModule: function (tntCode, moduleName) {
        let _self = this;
        return new Promise((resolve, reject) => {
            if (!_self.isLocalActiveModule(moduleName)) {
                resolve(true);
                return;
            }
            let moduleObject = NODICS.getModule(moduleName);
            if (moduleObject && moduleObject.rawSchema) {
                if (!moduleObject.models) {
                    moduleObject.models = {};
                }
                if (!moduleObject.models[tntCode]) {
                    moduleObject.models[tntCode] = {};
                }
                _self.buildModels({
                    tntCode: tntCode,
                    moduleName: moduleName,
                    moduleObject: moduleObject,
                    dataBase: SERVICE.DefaultDatabaseConfigurationService.getTenantDatabase(moduleName, tntCode),
                    schemas: Object.keys(moduleObject.rawSchema),
                }).then(success => {
                    resolve(success);
                }).catch(error => {
                    reject(error);
                });
            } else {
                resolve(true);
            }
        });
    },

    /**
     * Builds generated models for a module schema list.
     *
     * @param {Object} options Model build context.
     * @param {string[]} options.schemas Mutable schema code list to process.
     * @param {Object} options.moduleObject Active module object.
     * @param {Object} options.dataBase Tenant database handle map.
     * @returns {Promise<boolean>} Resolves after all schemas are processed.
     * @sideEffects Consumes `options.schemas` with `shift`.
     */
    buildModels: function (options) {
        let _self = this;
        return new Promise((resolve, reject) => {
            if (!options.schemas.length) { resolve(true); return; }
            options.schemaName = options.schemas.shift();
            _self.buildModel(options).then(success => {
                if (options.schemas.length > 0) {
                    _self.buildModels(options).then(success => {
                        resolve(success);
                    }).catch(error => {
                        reject(error);
                    });
                } else {
                    resolve(success);
                }
            }).catch(error => {
                reject(error);
            });
        });
    },

    /**
     * Builds one generated model for master and optional test channels.
     *
     * @param {Object} options Model build context.
     * @param {string} options.tntCode Tenant code.
     * @param {string} options.moduleName Active module name.
     * @param {Object} options.moduleObject Active module object with `rawSchema`.
     * @param {Object} options.dataBase Tenant database handle map.
     * @param {string} options.schemaName Schema code being built.
     * @returns {Promise<boolean>} Resolves when the model is registered or skipped.
     * @sideEffects Writes generated model entries into `moduleObject.models`.
     */
    buildModel: async function (options) {
        const schema = options.moduleObject.rawSchema[options.schemaName];
        if (!options.dataBase?.master) {
            this.LOG.warn('No active database handle for module: ' + options.moduleName + ' and tenant: ' + options.tntCode);
            return true;
        }
        if (schema.model !== true || (schema.tenants && !schema.tenants.includes(options.tntCode))) return true;
        options.modelName = UTILS.createModelName(options.schemaName);
        const provider = SERVICE[options.dataBase.master.getOptions().modelHandler];
        await provider.prepareDatabaseOptions(options);
        const prepared = {};
        for (const channel of options.dataBase.test ? ['master', 'test'] : ['master']) {
            const input = { ...options, channel, cache: _.merge({}, schema.cache || {}) };
            const model = await provider.retrieveModel(input, options.dataBase[channel]);
            this.registerModelMiddleWare(input, model);
            prepared[channel] = model;
        }
        const registered = options.moduleObject.models[options.tntCode];
        for (const [channel, model] of Object.entries(prepared)) {
            registered[channel] ??= {};
            registered[channel][options.modelName] = model;
        }
        return true;
    },

    /**
     * Applies raw model middleware definitions to a generated model.
     *
     * @param {Object} options Model build context.
     * @param {string} options.moduleName Active module name.
     * @param {string} options.schemaName Schema code.
     * @param {Object} schemaModel Generated database model wrapper.
     * @returns {undefined}
     * @sideEffects Merges default, module-default, and schema-specific raw model definitions.
     */
    registerModelMiddleWare: function (options, schemaModel) {
        let rawModels = NODICS.getRawModels();
        _.merge(schemaModel, rawModels.default);
        if (!UTILS.isBlank(rawModels[options.moduleName])) {
            _.merge(schemaModel, rawModels[options.moduleName].default);
            if (!UTILS.isBlank(rawModels[options.moduleName])) {
                _.merge(schemaModel, rawModels[options.moduleName][options.schemaName]);
            }
        }
    },

    /**
     * Delegates database validator refresh for one generated model.
     *
     * @param {Object} model Generated schema model wrapper.
     * @returns {Promise<Object>} Database-specific validator update response.
     */
    updateValidator: function (model) {
        return new Promise((resolve, reject) => {
            SERVICE[model.dataBase.getOptions().modelHandler].updateValidator(model).then(success => {
                resolve(success);
            }).catch(error => {
                reject(error);
            });
        });
    },

    /** Delegates installed-index inspection through the model's selected provider, without falling back to another database. */
    inspectIndexes: async function (model) {
        const options = model && model.dataBase && model.dataBase.getOptions();
        const provider = options && SERVICE[options.modelHandler];
        if (!provider || typeof provider.inspectIndexes !== 'function' || provider === this) {
            throw new CLASSES.NodicsError('ERR_DBS_00004', 'Selected database provider does not support installed-index inspection');
        }
        return provider.inspectIndexes(model);
    },

    /**
     * Delegates database index creation for one generated model.
     *
     * @param {Object} model Generated schema model wrapper.
     * @param {boolean} cleanOrphan Whether the adapter should remove orphan indexes.
     * @returns {Promise<Object>} Database-specific index creation response.
     */
    createIndexes: function (model, cleanOrphan) {
        return new Promise((resolve, reject) => {
            SERVICE[model.dataBase.getOptions().modelHandler].createIndexes(model, cleanOrphan).then(success => {
                resolve(success);
            }).catch(error => {
                reject(error);
            });
        });
    },
};
