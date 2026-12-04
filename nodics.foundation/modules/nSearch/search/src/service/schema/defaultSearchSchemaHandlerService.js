/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');
const { isAcknowledgedGeneratedFind } = require('../../../../../nDatabase/database/src/utils/utils');

/**
 * @module nodics.foundation/modules/nSearch/search/src/service/schema/defaultSearchSchemaHandlerService
 * @description Implements nSearch default search schema handler service business behavior and extension logic.
 * @layer service
 * @owner search
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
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

    /**

     * Runs pre-processing logic for pare search schema.

     *

     * @param {*} tenants Method input.

     * @returns {*} Method result.

     */

    prepareSearchSchema: function (tenants = NODICS.getActiveTenants()) {
        let _self = this;
        return new Promise((resolve, reject) => {
            try {
                _self.loadSearchSchemaFromSchema(tenants);
                _self.loadSearchSchema(tenants);
                _self.loadSearchSchemaFromDatabase(tenants).then(success => {
                    _self.extractSchemaOptions();
                    resolve(true);
                }).catch(error => {
                    reject(error);
                });
            } catch (error) {
                reject(new CLASSES.SearchError(error, ' Failed preparing search schema'));
            }
        });
    },

    /**

     * Retrieves search schema from schema information.

     *

     * @param {*} tenants Method input.

     * @returns {*} Method result.

     */

    loadSearchSchemaFromSchema: function (tenants = NODICS.getActiveTenants()) {
        let _self = this;
        try {
            tenants.forEach(tntCode => {
                Object.keys(NODICS.getModules()).forEach(moduleName => {
                    _self.loadSearchSchemaForModule(moduleName, tntCode);
                });
            });
        } catch (error) {
            throw error;
        }
    },

    /**

     * Retrieves search schema for module information.

     *

     * @param {*} moduleName Method input.

     * @param {*} tntCode Method input.

     * @returns {*} Method result.

     */

    loadSearchSchemaForModule: function (moduleName, tntCode) {
        let _self = this;
        try {
            let moduleObject = NODICS.getModule(moduleName);
            if (moduleObject && moduleObject.rawSchema) {
                _self.LOG.debug('Collecting data from module: ' + moduleName);
                Object.keys(moduleObject.rawSchema).forEach(schemaName => {
                    _self.prepareFromSchema(moduleName, schemaName, tntCode);
                });
            }
        } catch (error) {
            throw new CLASSES.SearchError(error, 'While collecting properties from module: ' + moduleName);
        }
    },

    /**

     * Runs pre-processing logic for pare from schema.

     *

     * @param {*} moduleName Method input.

     * @param {*} schemaName Method input.

     * @param {*} tntCode Method input.

     * @returns {*} Method result.

     */

    prepareFromSchema: function (moduleName, schemaName, tntCode, register = true) {
        const _self = this;
        let moduleObject = NODICS.getModule(moduleName);
        let rawSchema = moduleObject.rawSchema[schemaName];
        if (!rawSchema.tenants || rawSchema.tenants.includes(tntCode)) {
            let searchEngine = SERVICE.DefaultSearchConfigurationService.getTenantSearchEngine(moduleName, tntCode);
            if (searchEngine) {
                let searchOptions = searchEngine.getOptions();
                if (searchOptions.enabled && searchOptions.schemaHandler &&
                    SERVICE[searchOptions.schemaHandler] &&
                    SERVICE[searchOptions.schemaHandler].prepareFromSchema &&
                    typeof SERVICE[searchOptions.schemaHandler].prepareFromSchema === 'function') {
                    let searchSchema = SERVICE[searchOptions.schemaHandler].prepareFromSchema(moduleName, schemaName, false, [], tntCode);
                    if (searchSchema && !UTILS.isBlank(searchSchema)) {
                        // The caller supplies the schema owner and tenant registry for this binding.
                        if ((searchSchema.moduleName !== undefined && searchSchema.moduleName !== moduleName) ||
                            (searchSchema.schemaName !== undefined && searchSchema.schemaName !== schemaName)) {
                            throw new CLASSES.SearchError('ERR_SRCH_00003', 'Search schema owner mismatch for ' + moduleName + '.' + schemaName);
                        }
                        searchSchema.moduleName = moduleName;
                        searchSchema.schemaName = schemaName;
                        const configuration = SERVICE.DefaultSearchConfigurationService;
                        const namespace = configuration.getIndexNameNamespace?.();
                        if (namespace)
                            searchSchema.indexName = configuration.resolveAuthoredIndexName(rawSchema.search,
                                searchSchema.indexName, namespace);
                        if (rawSchema.cache) {
                            searchSchema.cache = _.merge(_.merge({}, rawSchema.cache), rawSchema.search.cache || {});
                        }
                        searchSchema.event = rawSchema.search.event || rawSchema.event || false;
                        if (!register) return searchSchema;
                        let schemaModel = NODICS.getModels(moduleName, tntCode)[schemaName.toUpperCaseFirstChar() + 'Model'];
                        if (schemaModel) {
                            schemaModel.typeName = searchSchema.typeName;
                        }
                        SERVICE.DefaultSearchConfigurationService.addTenantRawSearchSchema(moduleName, tntCode, searchSchema);
                    }
                } else if (searchOptions.enabled) {
                    _self.LOG.error('Invalid connection handler configuration for : ' + moduleName + ', tenant: ' + tntCode);
                }
            }
        }
    },

    /**

     * Retrieves search schema information.

     *

     * @param {*} tenants Method input.

     * @returns {*} Method result.

     */

    loadSearchSchema: function (tenants = NODICS.getActiveTenants(), selection) {
        let _self = this;
        try {
            let searchSchemas = {};
            SERVICE.DefaultFilesLoaderService.loadFiles('/src/search/indexes.js', searchSchemas);
            if (!UTILS.isBlank(searchSchemas) && tenants && tenants.length > 0) {
                const configuration = SERVICE.DefaultSearchConfigurationService;
                const namespace = configuration.getIndexNameNamespace?.();
                tenants.forEach(tntCode => {
                    Object.keys(searchSchemas).forEach(moduleName => {
                        if (selection && !selection.includes(moduleName, tntCode)) return;
                        let searchEngine = SERVICE.DefaultSearchConfigurationService.getTenantSearchEngine(moduleName, tntCode);
                        if (searchEngine) {
                            let searchOptions = searchEngine.getOptions();
                            if (searchOptions.enabled && searchOptions.schemaHandler &&
                                SERVICE[searchOptions.schemaHandler] &&
                                SERVICE[searchOptions.schemaHandler].prepareFromDefinitions &&
                                typeof SERVICE[searchOptions.schemaHandler].prepareFromDefinitions === 'function') {
                                let moduleIndexSchemas = searchSchemas[moduleName];
                                Object.keys(moduleIndexSchemas).forEach(typeName => {
                                    const definition = moduleIndexSchemas[typeName];
                                    const logicalName = definition.typeName || typeName;
                                    if (selection && !selection.includes(moduleName, tntCode, logicalName)) return;
                                    const registry = selection || configuration;
                                    const target = registry.getTenantRawSearchSchema(moduleName, tntCode, logicalName);
                                    const source = namespace ? {
                                        ...definition,
                                        indexName: configuration.resolveAuthoredIndexName(definition, typeName, namespace),
                                    } : definition;
                                    let mergedTypeSchema = SERVICE[searchOptions.schemaHandler].prepareFromDefinitions(moduleName, tntCode, source, target, typeName);
                                    if (mergedTypeSchema && !UTILS.isBlank(mergedTypeSchema)) {
                                        registry.addTenantRawSearchSchema(moduleName, tntCode, mergedTypeSchema);
                                    }
                                });
                            } else if (searchOptions.enabled) {
                                _self.LOG.error('Invalid connection handler configuration for : ' + moduleName + ', tenant: ' + tntCode);
                            }
                        }
                    });
                });
            }
        } catch (error) {
            throw new CLASSES.SearchError(error, 'Failed while loading search schema from schema definitions');
        }
    },

    /**
     * Reads one stable, complete set of persisted definitions using generated get pagination.
     * @param {Object} indexService Generated index service.
     * @param {string} tenant Selected tenant.
     * @returns {Promise<Object[]>} Acknowledged index definitions.
     * @throws {Error} If the response is invalid or the inventory changes during paging.
     */
    readPersistedIndexDefinitions: async function (indexService, tenant) {
        const definitions = [];
        const seen = new Set();
        let expectedCount;
        for (let pageNumber = 1; ; pageNumber++) {
            const response = await indexService.get({
                tenant, options: { skipItemCache: true }, searchOptions: { pageNumber, sort: { code: 1 } }
            });
            const acknowledged = response?.code === 'SUC_FIND_00000' ||
                (response?.code === undefined && response?.success === true);
            if (!acknowledged || !isAcknowledgedGeneratedFind(response) || !Array.isArray(response.result)) {
                throw new CLASSES.SearchError('ERR_SRCH_00003', 'Invalid persisted index response');
            }
            const count = response.count ?? response.total ?? response.totalCount;
            if ([response.count, response.total, response.totalCount].some(value => value !== undefined && value !== count)) {
                throw new CLASSES.SearchError('ERR_SRCH_00003', 'Conflicting persisted index counts');
            }
            if (pageNumber === 1) expectedCount = count;
            for (const row of response.result) {
                if (!row || (row.tenant !== undefined && row.tenant !== tenant)) {
                    throw new CLASSES.SearchError('ERR_SRCH_00003', 'Persisted index has a different tenant');
                }
                const key = typeof row.code === 'string' && row.code ? JSON.stringify(row.code) :
                    JSON.stringify([this.persistedIndexOwner(row), row.typeName || row.indexName]);
                if (seen.has(key)) throw new CLASSES.SearchError('ERR_SRCH_00003', 'Repeated persisted index identity');
                seen.add(key);
                definitions.push(row);
            }
            if (count !== expectedCount || (count !== undefined && (!Number.isSafeInteger(count) ||
                definitions.length > count || (definitions.length < count && response.result.length === 0)))) {
                throw new CLASSES.SearchError('ERR_SRCH_00003', 'Persisted index inventory changed during preparation');
            }
            if (definitions.length === count || !response.result.length) return definitions;
        }
    },

    /**
     * Resolves the stored owner, accepting the historical spelling for retained records.
     * @param {Object} definition Persisted index definition.
     * @returns {string} Exact module owner.
     * @throws {Error} When an owner is absent or conflicting.
     */
    persistedIndexOwner: function (definition) {
        const canonical = definition?.moduleName;
        const legacy = definition?.moduleNane;
        const owner = canonical ?? legacy;
        if (typeof owner !== 'string' || !owner.trim() || (canonical != null && legacy != null && canonical !== legacy)) {
            throw new CLASSES.SearchError('ERR_SRCH_00003', 'Invalid persisted index module owner');
        }
        return owner;
    },

    /**
     * Prepares enabled persisted indexes only after every selected tenant has been read.
     * @param {string[]} tenants Selected tenants.
     * @returns {Promise<boolean>} Completion of the persisted preparation phase.
     */
    loadSearchSchemaFromDatabase: async function (tenants = NODICS.getActiveTenants(), selection) {
        if (tenants.length === 0) return true;
        const indexService = SERVICE.DefaultIndexService;
        if (typeof indexService?.get !== 'function') {
            this.LOG.warn('Persisted search index loading skipped; no index model service is available');
            return true;
        }

        const configuration = SERVICE.DefaultSearchConfigurationService;
        const prepared = [];
        for (const tenant of tenants) {
            const definitions = await this.readPersistedIndexDefinitions(indexService, tenant);
            const owners = new Map();
            for (const definition of definitions) {
                const moduleName = this.persistedIndexOwner(definition);
                const typeName = definition.typeName || definition.indexName;
                if (selection && !selection.includes(moduleName, tenant, typeName)) continue;
                if (!NODICS.isModuleActive(moduleName)) continue;
                const options = configuration.getTenantSearchEngine(moduleName, tenant)?.getOptions();
                if (!options?.enabled) continue;
                const handler = SERVICE[options.schemaHandler];
                if (typeof handler?.loadSearchSchemaFromDatabase !== 'function') {
                    throw new CLASSES.SearchError('ERR_SRCH_00003', 'Configured search adapter cannot load persisted indexes');
                }
                if (!owners.has(moduleName)) owners.set(moduleName, new Set());
                const types = owners.get(moduleName);
                if (typeof typeName !== 'string' || !typeName.trim() || types.has(typeName)) {
                    throw new CLASSES.SearchError('ERR_SRCH_00003', 'Invalid or duplicate persisted search model');
                }
                types.add(typeName);
                const target = (selection || configuration).getTenantRawSearchSchema(moduleName, tenant, typeName) || {};
                const merged = handler.loadSearchSchemaFromDatabase(
                    moduleName, tenant, { ...definition, moduleName }, target, typeName
                );
                if (merged && !UTILS.isBlank(merged)) prepared.push({ moduleName, tenant, merged });
            }
        }
        for (const { moduleName, tenant, merged } of prepared) {
            (selection || configuration).addTenantRawSearchSchema(moduleName, tenant, merged);
        }
        return true;
    },

    /**

     * Executes extract schema options behavior.

     *

     * @returns {*} Method result.

     */

    extractSchemaOptions: function (searchSchemas = SERVICE.DefaultSearchConfigurationService.getAllRawSearchSchema()) {
        if (searchSchemas && !UTILS.isBlank(searchSchemas)) {
            _.each(searchSchemas, (moduleObject, ModuleName) => {
                _.each(moduleObject, (tenantObject, tenantName) => {
                    _.each(tenantObject, (schemaObject, indexName) => {
                        let defaultProps = {};
                        let valueProviders = {};
                        let validators = {};
                        let properties = Object.keys(schemaObject.properties);
                        for (let count = 0; count < properties.length; count++) {
                            let propertyName = properties[count];
                            let propertyObject = schemaObject.properties[propertyName];
                            if (Object.hasOwn(propertyObject, 'default') && propertyObject.default != null) {
                                defaultProps[propertyName] = propertyObject.default;
                            }
                            if (propertyObject.valueProvider && !UTILS.isBlank(propertyObject.valueProvider)) {
                                valueProviders[propertyName] = propertyObject.valueProvider;
                            }
                            if (propertyObject.validator && !UTILS.isBlank(propertyObject.validator)) {
                                validators[propertyName] = propertyObject.validator;
                            }
                        }
                        if (!UTILS.isBlank(defaultProps)) {
                            schemaObject.defaultValues = defaultProps;
                        }
                        if (!UTILS.isBlank(valueProviders)) {
                            schemaObject.valueProviders = valueProviders;
                        }
                        if (!UTILS.isBlank(validators)) {
                            schemaObject.validators = validators;
                        }
                    });
                });
            });
        }
    },
};
