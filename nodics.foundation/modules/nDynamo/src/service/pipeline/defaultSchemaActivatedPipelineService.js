/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nDynamo/src/service/pipeline/defaultSchemaActivatedPipelineService
 * @description Implements nDynamo default schema activated pipeline service business behavior and extension logic.
 * @layer service
 * @owner dynamo
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    /** Resolve the selected tenant's logical model from the schema and Search registries. */
    runtimeSearchBinding: function (moduleName, schemaName, tntCode) {
        const moduleObject = NODICS.getModule(moduleName);
        const schema = moduleObject.rawSchema?.[schemaName];
        if (!schema?.search?.enabled || (schema.tenants && !schema.tenants.includes(tntCode))) return;

        const configuration = SERVICE.DefaultSearchConfigurationService;
        const searchEngine = configuration.getTenantSearchEngine(moduleName, tntCode);
        if (!searchEngine?.getOptions()?.enabled) return;

        const schemaModel = NODICS.getModels(moduleName, tntCode)[schemaName.toUpperCaseFirstChar() + 'Model'];
        const typeName = schemaModel?.typeName || schema.search.typeName || schema.search.indexName || schemaName;
        const moduleTenantSearchRawSchema = configuration.getRawSearchSchema(moduleName, tntCode);
        const definition = moduleTenantSearchRawSchema[typeName];
        if (!definition) return;
        if (definition.schemaName !== schemaName || definition.moduleName !== moduleName) {
            throw new CLASSES.SearchError('ERR_SRCH_00003', 'Search binding owner mismatch for ' + moduleName + '.' + schemaName);
        }
        return { moduleObject, searchEngine, moduleTenantSearchRawSchema, typeName };
    },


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

     * Validates schema rules.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    validateSchema: function (request, response, process) {
        this.LOG.debug('Validating request for schema : ' + request.runtimeSchema.code);
        process.nextSuccess(request, response);
    },

    /**

     * Builds raw schema data.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    buildRawSchema: async function (request, response, process) {
        this.LOG.debug('Validating request for schema : ' + request.runtimeSchema.code);
        try {
            if (request.expectedSchemaPreview) {
                SERVICE.DefaultRuntimeConfigurationPreviewService.assertCurrentSchemaPreview(request.runtimeSchema, request.expectedSchemaPreview);
            }
            const schemaOwner = SERVICE.DefaultDatabaseSchemaHandlerService;
            const { changes } = schemaOwner.planRuntimeSchema(request.runtimeSchema);
            for (const { owner, name, model } of changes) {
                if (!model?.model || !model.service?.enabled) continue;
                const artifact = 'Default' + name.toUpperCaseEachWord();
                for (const [layer, registry] of [['Service', SERVICE], ['Facade', FACADE], ['Controller', CONTROLLER]]) {
                    if (!Object.hasOwn(registry, artifact + layer)) {
                        throw new CLASSES.NodicsError('ERR_SYS_00002',
                            'The selected server build must supply ' + artifact + layer + ' for ' + owner + '.' + name);
                    }
                }
            }
            await schemaOwner.buildRuntimeSchema(request.runtimeSchema);
        } catch (error) {
            return process.error(request, response, error);
        }
        return process.nextSuccess(request, response);
    },

    /**

     * Builds models data.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    buildModels: async function (request, response, process) {
        const { moduleName, code } = request.runtimeSchema;
        if (moduleName === 'default') return process.nextSuccess(request, response);
        try {
            const moduleObject = NODICS.getModule(moduleName);
            for (const tntCode of NODICS.getActiveTenants()) {
                await SERVICE.DefaultDatabaseModelHandlerService.buildModel({
                    tntCode, moduleName, schemaName: code, moduleObject,
                    dataBase: SERVICE.DefaultDatabaseConfigurationService.getTenantDatabase(moduleName, tntCode),
                    schemas: Object.keys(moduleObject.rawSchema)
                });
            }
        } catch (error) {
            return process.error(request, response, error);
        }
        return process.nextSuccess(request, response);
    },

    /**

     * Builds search schema data.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    buildSearchSchema: async function (request, response, process) {
        if (request.runtimeSchema.moduleName === 'default' || !NODICS.isModuleActive('search')) {
            return process.nextSuccess(request, response);
        }
        const { moduleName, code } = request.runtimeSchema;
        this.LOG.debug('Preparing search schema : ' + code);
        try {
            for (const tenant of NODICS.getActiveTenants()) {
                await SERVICE.DefaultSearchSchemaHandlerService.prepareFromSchema(moduleName, code, tenant);
            }
        } catch (error) {
            this.LOG.error('While collecting properties from module: ' + moduleName);
            return process.error(request, response, error);
        }
        return process.nextSuccess(request, response);
    },

    /**

     * Builds search models data.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    buildSearchModels: async function (request, response, process) {
        if (request.runtimeSchema.moduleName === 'default' || !NODICS.isModuleActive('search')) {
            return process.nextSuccess(request, response);
        }
        const { moduleName, code } = request.runtimeSchema;
        this.LOG.debug('Preparing search models : ' + code);
        try {
            for (const tntCode of NODICS.getActiveTenants()) {
                const binding = this.runtimeSearchBinding(moduleName, code, tntCode);
                if (!binding) continue;
                const { moduleObject, searchEngine, moduleTenantSearchRawSchema, typeName } = binding;
                await SERVICE.DefaultSearchModelHandlerService.prepareTypeSearchModels({
                    moduleObject, moduleTenantSearchRawSchema, moduleName, tntCode, searchEngine,
                    rawSearchModelDef: SERVICE.DefaultSearchConfigurationService.getRawSearchModelDefinition(searchEngine.getOptions().engine),
                    indexNames: [typeName]
                });
            }
        } catch (error) {
            return process.error(request, response, error);
        }
        return process.nextSuccess(request, response);
    },

    /**

     * Updates search indexes information.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    updateSearchIndexes: async function (request, response, process) {
        if (request.runtimeSchema.moduleName === 'default' || !NODICS.isModuleActive('search')) {
            return process.nextSuccess(request, response);
        }
        const { moduleName, code } = request.runtimeSchema;
        this.LOG.debug('Preparing search indexes : ' + code);
        try {
            for (const tntCode of NODICS.getActiveTenants()) {
                const binding = this.runtimeSearchBinding(moduleName, code, tntCode);
                if (!binding) continue;
                await SERVICE.DefaultSearchModelHandlerService.updateIndexTypeSchema({
                    searchModelsName: [binding.typeName.toUpperCaseFirstChar() + 'SearchModel'],
                    moduleName, tntCode, searchEngine: binding.searchEngine
                });
            }
        } catch (error) {
            return process.error(request, response, error);
        }
        return process.nextSuccess(request, response);
    },

    /** Continue after validating the selected build's loaded artifacts before schema activation. */
    buildServices: function (request, response, process) {
        return process.nextSuccess(request, response);
    },

    /** Continue after validating the selected build's loaded artifacts before schema activation. */
    buildFacades: function (request, response, process) {
        return process.nextSuccess(request, response);
    },

    /** Continue after validating the selected build's loaded artifacts before schema activation. */
    buildController: function (request, response, process) {
        return process.nextSuccess(request, response);
    },

    /**

     * Executes activate routers behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    activateRouters: function (request, response, process) {
        if (request.runtimeSchema.moduleName === 'default') return process.nextSuccess(request, response);
        this.LOG.debug('Validating request for schema : ' + request.runtimeSchema.code);
        try {
            SERVICE.DefaultRouterService.registerRuntimeSchemaRoutes(request.runtimeSchema.moduleName, request.runtimeSchema.code);
            process.nextSuccess(request, response);
        } catch (error) {
            process.error(request, response, error);
        }

    }
};
