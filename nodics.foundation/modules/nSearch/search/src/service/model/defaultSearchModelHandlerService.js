/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */


const _ = require('lodash');
const { isSearchReceiptAcknowledged } = require('../../utils/utils');

/**
 * @module nodics.foundation/modules/nSearch/search/src/service/model/defaultSearchModelHandlerService
 * @description Implements nSearch default search model handler service business behavior and extension logic.
 * @layer service
 * @owner search
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
// A failed restoration must remain retriable after the stale executable model is withdrawn.
const withdrawnTypes = new WeakMap();

module.exports = {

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

    /** Remove one explicitly named current logical registration without touching a physical or historical index. */
    removeSearchModelFromModule: function (moduleName, logicalName) {
        const moduleObject = NODICS.getModule(moduleName);
        const registeredName = logicalName.toUpperCaseFirstChar() + 'SearchModel';
        for (const tenant of NODICS.getActiveTenants()) {
            const registered = moduleObject.searchModels?.[tenant];
            const model = registered?.[registeredName];
            if (model?.moduleName === moduleName && model.tntCode === tenant && model.typeName === logicalName &&
                !Object.hasOwn(model.indexDef, 'retirement')) delete registered[registeredName];
        }
    },

    /** Build the registered receiver's logical model without provisioning a physical index. */
    buildRegisteredModel: function (options, logicalName, indexDef) {
        const model = {
            moduleName: options.moduleName, tntCode: options.tntCode, searchEngine: options.searchEngine,
            indexName: indexDef.indexName || logicalName, typeName: indexDef.typeName || logicalName,
            indexDef, LOG: SERVICE.DefaultLoggerService.createLogger(logicalName.toUpperCaseFirstChar() + 'SearchModel')
        };
        const definitions = options.rawSearchModelDef;
        this.registerSearchModels(definitions.default, model);
        this.registerSearchModels(definitions[options.moduleName], model);
        this.registerSearchModels(definitions[logicalName] || definitions[indexDef.indexName], model);
        return model;
    },

    /** Attach only a current binding to its registered database model on the active channel. */
    attachSchemaModel: function (model, registeredName) {
        const { schemaName } = model.indexDef;
        if (!schemaName || Object.hasOwn(model.indexDef, 'retirement')) return;
        const databaseModel = NODICS.getModels(model.moduleName, model.tntCode)?.[schemaName.toUpperCaseFirstChar() + 'Model'];
        if (databaseModel) {
            databaseModel.searchModelName = registeredName;
            databaseModel.indexName = model.indexName;
            databaseModel.typeName = model.typeName;
        }
    },

    /**
     * Withdraw only logical bindings owned by this database schema on this tenant.
     * Keep their names for a retry until all resulting independent sources have been checked.
     */
    withdrawSchemaTypes: function (moduleName, schemaName, tenant) {
        const moduleObject = NODICS.getModule(moduleName);
        const configuration = SERVICE.DefaultSearchConfigurationService;
        const raw = configuration.getRawSearchSchema(moduleName, tenant);
        const models = moduleObject.searchModels?.[tenant] || {};
        let tenants = withdrawnTypes.get(moduleObject);
        if (!tenants) withdrawnTypes.set(moduleObject, tenants = new Map());
        if (!tenants.has(tenant)) tenants.set(tenant, new Map());
        const pending = tenants.get(tenant);
        const schema = moduleObject.rawSchema?.[schemaName];
        const ticket = { names: new Set(pending.get(schemaName)?.names), schema,
            source: schema && _.cloneDeep(_.omit(schema, 'schemaOptions')) };
        pending.set(schemaName, ticket);
        const names = ticket.names;
        const owned = definition => definition?.moduleName === moduleName && definition.schemaName === schemaName &&
            !Object.hasOwn(definition, 'retirement');
        for (const [name, definition] of Object.entries(raw)) if (owned(definition)) names.add(name);
        for (const [registeredName, model] of Object.entries(models)) {
            if (model.moduleName === moduleName && model.tntCode === tenant && owned(model.indexDef) &&
                registeredName === model.typeName.toUpperCaseFirstChar() + 'SearchModel') names.add(model.typeName);
        }
        for (const name of names) {
            const registeredName = name.toUpperCaseFirstChar() + 'SearchModel';
            const model = models[registeredName];
            if (model?.moduleName === moduleName && model.tntCode === tenant && owned(model.indexDef)) {
                delete models[registeredName];
                const databaseModel = moduleObject.models?.[tenant] &&
                    NODICS.getModels(moduleName, tenant)?.[schemaName.toUpperCaseFirstChar() + 'Model'];
                if (databaseModel?.searchModelName === registeredName) {
                    delete databaseModel.searchModelName;
                    delete databaseModel.indexName;
                    delete databaseModel.typeName;
                }
            }
            if (owned(raw[name])) delete raw[name];
        }
        return ticket;
    },

    /**
     * Rebuild only the database owner's affected logical names using startup's authored and
     * persisted overlays. Retired, foreign and unrelated logical models and physical indexes
     * remain untouched. No executable replacement is published until every tenant read succeeds.
     */
    reconcileRuntimeSchemaModels: async function (affectedSchemas) {
        const configuration = SERVICE.DefaultSearchConfigurationService;
        const schemas = SERVICE.DefaultSearchSchemaHandlerService;
        const scopes = new Map();
        const tenants = NODICS.getActiveTenants();
        for (const { moduleName, schemaName } of affectedSchemas) {
            if (!scopes.has(moduleName)) scopes.set(moduleName, new Map());
            const owner = scopes.get(moduleName);
            for (const tenant of tenants) {
                if (!owner.has(tenant)) owner.set(tenant, { names: new Set(), desired: new Map(), schemas: new Map(), independent: new Set() });
                const scope = owner.get(tenant);
                if (scope.schemas.has(schemaName)) continue;
                const ticket = this.withdrawSchemaTypes(moduleName, schemaName, tenant);
                scope.schemas.set(schemaName, ticket);
                for (const name of ticket.names) scope.names.add(name);
            }
        }

        const selectedTenants = new Set();
        for (const [moduleName, owner] of scopes) {
            const moduleObject = NODICS.getModule(moduleName);
            for (const [tenant, scope] of owner) {
                const engine = configuration.getTenantSearchEngine(moduleName, tenant);
                if (!engine?.getOptions()?.enabled) continue;
                scope.engine = engine;
                for (const [schemaName, { schema }] of scope.schemas) {
                    if (!schema?.search?.enabled || (schema.tenants && !schema.tenants.includes(tenant))) continue;
                    const binding = schemas.prepareFromSchema(moduleName, schemaName, tenant, false);
                    if (!binding) throw new CLASSES.SearchError('ERR_SRCH_00003', 'Restored search schema has no adapter definition');
                    if (scope.desired.has(binding.typeName)) throw new CLASSES.SearchError('ERR_SRCH_00003', 'Conflicting restored logical search type');
                    scope.desired.set(binding.typeName, binding);
                    scope.names.add(binding.typeName);
                }
                if (scope.names.size) selectedTenants.add(tenant);
            }
        }

        // Use the same loader, selected adapter, namespace and tenant-owned index records as startup.
        const selection = {
            includes: (module, tenant, type) => {
                const scope = scopes.get(module)?.get(tenant);
                return !!scope?.engine && (type === undefined ? scope.names.size > 0 : scope.names.has(type));
            },
            getTenantRawSearchSchema: (module, tenant, type) => scopes.get(module).get(tenant).desired.get(type),
            addTenantRawSearchSchema: (module, tenant, definition) => {
                const scope = scopes.get(module)?.get(tenant);
                if (!scope?.names.has(definition.typeName) || definition.moduleName !== module ||
                    (definition.schemaName && !scope.schemas.has(definition.schemaName))) {
                    throw new CLASSES.SearchError('ERR_SRCH_00003', 'Restored search binding owner mismatch');
                }
                scope.independent.add(definition.typeName);
                scope.desired.set(definition.typeName, definition);
            }
        };
        if (selectedTenants.size) {
            schemas.loadSearchSchema([...selectedTenants], selection);
            await schemas.loadSearchSchemaFromDatabase([...selectedTenants], selection);
        }

        const replacements = [];
        for (const [moduleName, owner] of scopes) {
            const moduleObject = NODICS.getModule(moduleName);
            for (const [tntCode, scope] of owner) {
                const pending = withdrawnTypes.get(moduleObject).get(tntCode);
                for (const [schemaName, ticket] of scope.schemas) {
                    const current = moduleObject.rawSchema?.[schemaName];
                    if (pending.get(schemaName) !== ticket || current !== ticket.schema ||
                        !_.isEqual(ticket.source, current && _.omit(current, 'schemaOptions'))) {
                        throw new CLASSES.SearchError('ERR_SRCH_00003', 'Database schema changed during search model restoration');
                    }
                }
                for (const [name, definition] of scope.desired) {
                    const registeredName = name.toUpperCaseFirstChar() + 'SearchModel';
                    const existing = configuration.getTenantRawSearchSchema(moduleName, tntCode, name);
                    const registered = moduleObject.searchModels?.[tntCode]?.[registeredName];
                    const owned = current => current.moduleName === moduleName && !Object.hasOwn(current, 'retirement') &&
                        (scope.schemas.has(current.schemaName) || (!current.schemaName && scope.independent.has(name)));
                    if ((existing && !owned(existing)) || (registered && (registered.moduleName !== moduleName ||
                        registered.tntCode !== tntCode || !owned(registered.indexDef)))) {
                        throw new CLASSES.SearchError('ERR_SRCH_00003', 'Restoration would replace an independent search binding');
                    }
                    schemas.extractSchemaOptions({ [moduleName]: { [tntCode]: { [name]: definition } } });
                    const rawSearchModelDef = configuration.getRawSearchModelDefinition(scope.engine.getOptions().engine);
                    const model = this.buildRegisteredModel({ moduleName, tntCode, searchEngine: scope.engine, rawSearchModelDef }, name, definition);
                    replacements.push({ moduleObject, model, registeredName });
                }
            }
        }
        for (const { moduleObject, model, registeredName } of replacements) {
            configuration.addTenantRawSearchSchema(model.moduleName, model.tntCode, model.indexDef);
            const registered = moduleObject.searchModels ??= {};
            (registered[model.tntCode] ??= {})[registeredName] = model;
            if (moduleObject.models?.[model.tntCode]) this.attachSchemaModel(model, registeredName);
        }
        for (const [moduleName, owner] of scopes) {
            const pending = withdrawnTypes.get(NODICS.getModule(moduleName));
            for (const [tenant, scope] of owner) for (const name of scope.schemas.keys()) pending.get(tenant).delete(name);
        }
    },

    /**

     * Runs pre-processing logic for pare search models.

     *

     * @param {*} modules Method input.

     * @param {*} tenants Method input.

     * @returns {*} Method result.

     */

    prepareSearchModels: function (modules = Object.keys(NODICS.getModules()), tenants = NODICS.getActiveTenants()) {
        let _self = this;
        return new Promise((resolve, reject) => {
            try {
                if (modules && modules.length > 0) {
                    let moduleName = modules.shift();
                    let moduleObject = NODICS.getModule(moduleName);
                    if (!moduleObject.searchModels) {
                        moduleObject.searchModels = {};
                    }
                    _self.prepareModuleSearchModels(moduleName, [].concat(tenants)).then(success => {
                        _self.prepareSearchModels(modules, tenants).then(success => {
                            resolve(true);
                        }).catch(error => {
                            reject(error);
                        });
                    }).catch(error => {
                        reject(error);
                    });
                } else {
                    resolve(true);
                }
            } catch (error) {
                reject(new CLASSES.SearchError(error, 'Failed while loading search schema from schema definitions'));
            }
        });
    },

    /**

     * Runs pre-processing logic for pare module search models.

     *

     * @param {*} moduleName Method input.

     * @param {*} tenants Method input.

     * @returns {*} Method result.

     */

    prepareModuleSearchModels: function (moduleName, tenants = NODICS.getActiveTenants()) {
        let _self = this;
        return new Promise((resolve, reject) => {
            try {
                if (moduleName && tenants && tenants.length > 0) {
                    let tntCode = tenants.shift();
                    let moduleObject = NODICS.getModule(moduleName);
                    if (!moduleObject.searchModels[tntCode]) {
                        moduleObject.searchModels[tntCode] = {};
                    }
                    let searchEngine = SERVICE.DefaultSearchConfigurationService.getTenantSearchEngine(moduleName, tntCode);
                    if (searchEngine && searchEngine.getOptions() && searchEngine.getOptions().enabled) {
                        _self.prepareTenantSearchModels(moduleName, tntCode).then(success => {
                            _self.prepareModuleSearchModels(moduleName, tenants).then(success => {
                                resolve(true);
                            }).catch(error => {
                                reject(error);
                            });
                        }).catch(error => {
                            reject(error);
                        });
                    } else {
                        resolve(_self.prepareModuleSearchModels(moduleName, tenants));
                    }
                } else {
                    resolve(true);
                }
            } catch (error) {
                reject(new CLASSES.SearchError(error, 'Failed while loading search schema from schema definitions', 'ERR_SRCH_00000'));
            }
        });
    },

    /**

     * Runs pre-processing logic for pare tenant search models.

     *

     * @param {*} moduleName Method input.

     * @param {*} tntCode Method input.

     * @returns {*} Method result.

     */

    prepareTenantSearchModels: function (moduleName, tntCode) {
        let _self = this;
        return new Promise((resolve, reject) => {
            try {
                let searchEngine = SERVICE.DefaultSearchConfigurationService.getTenantSearchEngine(moduleName, tntCode);
                if (searchEngine && searchEngine.getOptions() && searchEngine.getOptions().enabled) {
                    let rawSearchModelDef = SERVICE.DefaultSearchConfigurationService.getRawSearchModelDefinition(searchEngine.getOptions().engine);
                    let moduleTenantSearchRawSchema = SERVICE.DefaultSearchConfigurationService.getRawSearchSchema(moduleName, tntCode);
                    let moduleObject = NODICS.getModule(moduleName);
                    if (moduleObject && moduleTenantSearchRawSchema && !UTILS.isBlank(moduleTenantSearchRawSchema)) {
                        _self.prepareTypeSearchModels({
                            moduleObject: moduleObject,
                            moduleTenantSearchRawSchema: moduleTenantSearchRawSchema,
                            rawSearchModelDef: rawSearchModelDef,
                            moduleName: moduleName,
                            tntCode: tntCode,
                            searchEngine: searchEngine,
                            indexNames: Object.keys(moduleTenantSearchRawSchema)
                        }).then(success => {
                            resolve(true);
                        }).catch(error => {
                            reject(error);
                        });
                    } else {
                        resolve(true);
                    }
                } else {
                    if (SERVICE.DefaultSearchConfigurationService.isSearchExplicitlyDisabled(moduleName, tntCode))
                        _self.LOG.debug('Search is not enabled for module: ' + moduleName + ', tenant: ' + tntCode);
                    else
                        _self.LOG.warn('Search is not enabled for module: ' + moduleName + ', tenant: ' + tntCode);
                    resolve(true);
                }
            } catch (error) {
                reject(new CLASSES.SearchError(error, 'Failed while loading search schema from schema definitions', 'ERR_SRCH_00000'));
            }
        });
    },
    /**
     * Runs pre-processing logic for pare type search models.
     *
     * @param {*} options Method input.
     * @returns {*} Method result.
     */
    prepareTypeSearchModels: async function (options) {
        for (const logicalName of options.indexNames || []) {
            const indexDef = options.moduleTenantSearchRawSchema[logicalName];
            const registeredName = logicalName.toUpperCaseFirstChar() + 'SearchModel';
            const model = this.buildRegisteredModel(options, logicalName, indexDef);
            const physicalName = model.indexName.toLowerCase();
            // Historical bindings remain inspectable without recreating the retired physical index.
            if (!Object.hasOwn(indexDef, 'retirement') && !options.searchEngine.isActiveIndex(physicalName)) {
                this.confirmProviderMutation(await model.doCreateIndex({}));
                options.searchEngine.addIndex(physicalName, {});
            }
            options.moduleObject.searchModels[options.tntCode][registeredName] = model;
            this.attachSchemaModel(model, registeredName);
        }
        return true;
    },

    /** Legacy extension operations may complete without a result. Explicit refusals always stop preparation. */
    confirmProviderMutation: function (receipt) {
        if (receipt === undefined || receipt === true) return;
        if (!isSearchReceiptAcknowledged(receipt) || (receipt.body !== undefined && !isSearchReceiptAcknowledged(receipt.body))) {
            throw new CLASSES.SearchError('ERR_SRCH_00003', 'The selected search provider did not confirm the index mutation');
        }
    },

    /**

     * Updates search models information.

     *

     * @param {*} defaultSearchModelDef Method input.

     * @param {*} modelSchema Method input.

     * @returns {*} Method result.

     */

    registerSearchModels: function (defaultSearchModelDef, modelSchema) {
        if (defaultSearchModelDef) {
            Object.keys(defaultSearchModelDef).forEach(element => {
                if (element.indexOf('defineDefault') === 0 && typeof defaultSearchModelDef[element] === 'function') {
                    defaultSearchModelDef[element](modelSchema);
                }
            });
        }
    },

    /**

     * Updates indexes schema information.

     *

     * @param {*} modules Method input.

     * @param {*} tenants Method input.

     * @returns {*} Method result.

     */

    updateIndexesSchema: function (modules = Object.keys(NODICS.getModules()), tenants = NODICS.getActiveTenants()) {
        let _self = this;
        return new Promise((resolve, reject) => {
            try {
                if (modules && modules.length > 0) {
                    let moduleName = modules.shift();
                    let moduleObject = NODICS.getModule(moduleName);
                    if (!moduleObject.searchModels) {
                        moduleObject.searchModels = {};
                    }
                    _self.updateModuleIndexesSchema(moduleName, [].concat(tenants)).then(success => {
                        _self.updateIndexesSchema(modules, tenants).then(success => {
                            resolve(true);
                        }).catch(error => {
                            reject(error);
                        });
                    }).catch(error => {
                        reject(error);
                    });
                } else {
                    resolve(true);
                }
            } catch (error) {
                reject(new CLASSES.SearchError(error, 'Failed while loading search schema from schema definitions', 'ERR_SRCH_00000'));
            }
        });
    },

    /**

     * Updates module indexes schema information.

     *

     * @param {*} moduleName Method input.

     * @param {*} tenants Method input.

     * @returns {*} Method result.

     */

    updateModuleIndexesSchema: function (moduleName, tenants = NODICS.getActiveTenants()) {
        let _self = this;
        return new Promise((resolve, reject) => {
            try {
                if (moduleName && tenants && tenants.length > 0) {
                    let tntCode = tenants.shift();
                    let moduleObject = NODICS.getModule(moduleName);
                    if (!moduleObject.searchModels[tntCode]) {
                        moduleObject.searchModels[tntCode] = {};
                    }
                    let searchEngine = SERVICE.DefaultSearchConfigurationService.getTenantSearchEngine(moduleName, tntCode);
                    if (searchEngine && searchEngine.getOptions() && searchEngine.getOptions().enabled) {
                        let searchModels = NODICS.getSearchModels(moduleName, tntCode);
                        if (searchModels && !UTILS.isBlank(searchModels)) {
                            _self.updateIndexTypeSchema({
                                searchModelsName: Object.keys(searchModels),
                                moduleName: moduleName,
                                tntCode: tntCode,
                                searchEngine: searchEngine
                            }).then(success => {
                                _self.updateModuleIndexesSchema(moduleName, tenants).then(success => {
                                    resolve(true);
                                }).catch(error => {
                                    reject(error);
                                });
                            }).catch(error => {
                                reject(error);
                            });
                        } else {
                            resolve(_self.updateModuleIndexesSchema(moduleName, tenants));
                        }
                    } else {
                        if (SERVICE.DefaultSearchConfigurationService.isSearchExplicitlyDisabled(moduleName, tntCode))
                            _self.LOG.debug('Search is not enabled for module: ' + moduleName + ', tenant: ' + tntCode);
                        else
                            _self.LOG.warn('Search is not enabled for module: ' + moduleName + ', tenant: ' + tntCode);
                        resolve(_self.updateModuleIndexesSchema(moduleName, tenants));
                    }
                } else {
                    resolve(true);
                }
            } catch (error) {
                reject(new CLASSES.SearchError(error, 'Failed while loading search schema from schema definitions', 'ERR_SRCH_00000'));
            }
        });
    },

    /**

     * Updates index type schema information.

     *

     * @param {*} options Method input.

     * @returns {*} Method result.

     */

    updateIndexTypeSchema: function (options) {
        let _self = this;
        return new Promise((resolve, reject) => {
            try {
                if (options.searchModelsName && options.searchModelsName.length > 0) {
                    let searchModelName = options.searchModelsName.shift();
                    let searchModel = NODICS.getSearchModels(options.moduleName, options.tntCode)[searchModelName];
                    if (searchModel) {
                        let indexDef = searchModel.indexDef;
                        if (Object.hasOwn(indexDef, 'retirement')) {
                            _self.updateIndexTypeSchema(options).then(resolve).catch(reject);
                            return;
                        }
                        let indexName = searchModel.indexName;
                        let typeName = searchModel.typeName;
                        let indexObj = options.searchEngine.getIndex(indexName.toLowerCase());
                        if (indexObj?.schemas && Object.hasOwn(indexObj.schemas, typeName) && indexObj.schemas[typeName]) {
                            _self.LOG.debug('Schema already available for indexName: ' + indexName);
                            _self.updateIndexTypeSchema(options).then(success => {
                                resolve(true);
                            }).catch(error => {
                                reject(error);
                            });
                        } else {
                            if (SERVICE[options.searchEngine.getOptions().schemaHandler].prepareTypeSchema) {
                                SERVICE[options.searchEngine.getOptions().schemaHandler].prepareTypeSchema({
                                    indexName: indexName,
                                    indexDef: indexDef
                                }).then(schemaDef => {
                                    if (schemaDef && !UTILS.isBlank(schemaDef)) {
                                        searchModel.doUpdateSchema({
                                            searchSchema: schemaDef
                                        }).then(success => {
                                            _self.confirmProviderMutation(success);
                                            _self.updateIndexTypeSchema(options).then(success => {
                                                resolve(true);
                                            }).catch(error => {
                                                reject(error);
                                            });
                                        }).catch(error => {
                                            reject(error);
                                        });
                                    } else {
                                        _self.LOG.warn('Got blank schema definition to update Schema for indexName: ' + indexName);
                                        _self.updateIndexTypeSchema(options).then(success => {
                                            resolve(true);
                                        }).catch(error => {
                                            reject(error);
                                        });
                                    }
                                }).catch(error => {
                                    reject(error);
                                });
                            } else {
                                reject(new CLASSES.SearchError('Please validate your schema handler, looks definitions is not fine: could not found prepareTypeSchema function'));
                            }
                        }
                    } else {
                        reject(new CLASSES.SearchError('Invalid search model definition for model: ' + searchModelName + ', module: ' + options.moduleName + ', tenant: ' + options.tntCode));
                    }
                } else {
                    resolve(true);
                }
            } catch (error) {
                reject(new CLASSES.SearchError(error, 'Failed while loading search schema from schema definitions', 'ERR_SRCH_00000'));
            }
        });
    }
};
