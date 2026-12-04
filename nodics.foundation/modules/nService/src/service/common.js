/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module service/common/CommonGeneratedServiceTemplate
 * @description Template service used by generated schema services to delegate
 * common CRUD operations into the Nodics database pipelines. During generation,
 * placeholders are replaced with the owning module and model identifiers.
 * @layer template
 * @owner nService
 * @sourceTemplate /src/service/common.js
 * @override This file is consumed by build generators and is not loaded into
 * SERVICE directly. Project modules override generated `*Service.js` artifacts
 * or contribute same-name service files through `src/service/**`.
 *
 * @property {string} mdulnm Placeholder for generated module name.
 * @property {string} mdlnm Placeholder for generated model name.
 * @property {Object} SERVICE.DefaultPipelineService Executes generated CRUD pipelines.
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
     * Executes schema-driven get operation.
     *
     * @param {Object} request Generated service request.
     * @returns {Promise<Object>} Pipeline get response.
     */
    get: function (request) {
        let moduleName = request.moduleName || 'mdulnm';
        request.schemaModel = NODICS.getModels(moduleName, request.tenant).mdlnm;
        request.moduleName = moduleName;
        return SERVICE.DefaultPipelineService.start('modelsGetInitializerPipeline', request, {});
    },

    /**
     * Executes schema-driven browser-safe search through the shared nDatabase
     * safe-query translator and this generated service's normal get pipeline.
     *
     * @param {Object} request Generated service request.
     * @returns {Promise<Object>} Paged generated service response.
     */
    safeSearch: function (request) {
        let moduleName = request.moduleName || 'mdulnm';
        request.schemaModel = NODICS.getModels(moduleName, request.tenant).mdlnm;
        request.moduleName = moduleName;
        request.schemaName = request.schemaName || 'schmanm';
        request.generatedServiceName = 'srvcName';
        if (!SERVICE.DefaultSchemaSafeQueryService || typeof SERVICE.DefaultSchemaSafeQueryService.searchGenerated !== 'function') {
            return Promise.reject(new CLASSES.NodicsError('ERR_DBS_00004', 'Generated safe search service is not available'));
        }
        return SERVICE.DefaultSchemaSafeQueryService.searchGenerated(request);
    },

    /** Executes bounded bulk deletion through the shared schema owner and normal remove pipeline. */
    bulk: function (request) {
        const moduleName = request.moduleName || 'mdulnm';
        request.schemaModel = (NODICS.getModels(moduleName, request.tenant) || {}).mdlnm;
        request.moduleName = moduleName;
        request.schemaName = 'schmanm';
        request.generatedServiceName = 'srvcName';
        if (!SERVICE.DefaultSchemaUtilityService || typeof SERVICE.DefaultSchemaUtilityService.bulkGenerated !== 'function') {
            return Promise.reject(new CLASSES.NodicsError('ERR_DBS_00004', 'Schema utility service is unavailable'));
        }
        return SERVICE.DefaultSchemaUtilityService.bulkGenerated(request);
    },

    /**
     * Returns browser-safe generated schema capabilities.
     *
     * @param {Object} request Generated service request.
     * @returns {Promise<Object>} Client-safe schema descriptor.
     */
    capabilities: function (request) {
        let moduleName = request.moduleName || 'mdulnm';
        request.schemaModel = NODICS.getModels(moduleName, request.tenant).mdlnm;
        request.moduleName = moduleName;
        request.schemaName = request.schemaName || 'schmanm';
        if (!SERVICE.DefaultSchemaUtilityService || typeof SERVICE.DefaultSchemaUtilityService.capabilitiesGenerated !== 'function') {
            return Promise.reject(new CLASSES.NodicsError('ERR_DBS_00004', 'Generated schema utility service is not available'));
        }
        return SERVICE.DefaultSchemaUtilityService.capabilitiesGenerated(request);
    },

    /**
     * Executes schema-driven get by id.
     *
     * @param {string} id Model id.
     * @param {string} tenant Tenant code.
     * @returns {Promise<Object>} Pipeline get response.
     */
    getById: function (id, tenant) {
        return this.get({
            tenant: tenant,
            query: {
                _id: id
            }
        });
    },

    /**
     * Executes schema-driven get by code.
     *
     * @param {string} code Model code.
     * @param {string} tenant Tenant code.
     * @returns {Promise<Object>} Pipeline get response.
     */
    getByCode: function (code, tenant) {
        return this.get({
            tenant: tenant,
            query: {
                code: code
            }
        });
    },

    /**
     * Executes schema-driven single save operation.
     *
     * @param {Object} request Generated service request.
     * @returns {Promise<Object>} Pipeline save response.
     */
    save: function (request) {
        let moduleName = request.moduleName || 'mdulnm';
        request.schemaModel = NODICS.getModels(moduleName, request.tenant).mdlnm;
        request.moduleName = moduleName;
        return SERVICE.DefaultPipelineService.start('modelSaveInitializerPipeline', request, {});
    },

    /**
     * Executes schema-driven bulk save operation.
     *
     * @param {Object} request Generated service request.
     * @returns {Promise<Object>} Pipeline bulk save response.
     */
    saveAll: function (request) {
        let moduleName = request.moduleName || 'mdulnm';
        request.schemaModel = NODICS.getModels(moduleName, request.tenant).mdlnm;
        request.moduleName = moduleName;
        return SERVICE.DefaultPipelineService.start('modelsSaveInitializerPipeline', request, {});
    },

    /**
     * Resolves the generated remove model for a tenant without running the remove pipeline.
     * @param {string} tenant Authenticated tenant.
     * @returns {Object|undefined} Loaded model in the active database channel.
     * @override A custom reset-capable remove must describe the same owner model here.
     */
    getLocalResetModel: function (tenant) {
        return NODICS.getModule('mdulnm')?.models?.[tenant]?.[NODICS.getActiveChannel()]?.mdlnm;
    },

    /**
     * Executes schema-driven remove operation.
     *
     * @param {Object} request Generated service request.
     * @returns {Promise<Object>} Pipeline remove response.
     */
    remove: function (request) {
        let moduleName = request.moduleName || 'mdulnm';
        let models = NODICS.getModels(moduleName, request.tenant) || {};
        request.schemaModel = models.mdlnm;
        request.moduleName = moduleName;
        if (!request.schemaModel && SERVICE.DefaultLocalResetProviderService &&
            SERVICE.DefaultLocalResetProviderService.authorizes(request)) {
            let error = new Error('Local reset skipped unavailable generated schema model: ' + moduleName + '.mdlnm');
            error.code = 'LOCAL_RESET_MODEL_REGISTRY_MISSING';
            error.localResetMissingModel = true;
            return Promise.reject(error);
        }
        return SERVICE.DefaultPipelineService.start('modelsRemoveInitializerPipeline', request, {});
    },

    /**
     * Executes generated schema delete-impact preview without mutating data.
     *
     * @param {Object} request Generated service request.
     * @returns {Promise<Object>} Safe delete-impact response.
     */
    deleteImpact: function (request) {
        let moduleName = request.moduleName || 'mdulnm';
        request.schemaModel = NODICS.getModels(moduleName, request.tenant).mdlnm;
        request.moduleName = moduleName;
        request.schemaName = request.schemaName || 'schmanm';
        if (!SERVICE.DefaultSchemaUtilityService || typeof SERVICE.DefaultSchemaUtilityService.deleteImpactGenerated !== 'function') {
            return Promise.reject(new CLASSES.NodicsError('ERR_DBS_00004', 'Generated schema utility service is not available'));
        }
        return SERVICE.DefaultSchemaUtilityService.deleteImpactGenerated(request);
    },

    /**
     * Executes schema-driven remove by ids.
     *
     * @param {string[]} ids Model ids.
     * @param {string} tenant Tenant code.
     * @returns {Promise<Object>} Pipeline remove response.
     */
    removeById: function (ids, tenant) {
        return this.remove({
            tenant: tenant,
            ids: ids
        });
    },

    /**
     * Executes schema-driven remove by codes.
     *
     * @param {string[]} codes Model codes.
     * @param {string} tenant Tenant code.
     * @returns {Promise<Object>} Pipeline remove response.
     */
    removeByCode: function (codes, tenant) {
        return this.remove({
            tenant: tenant,
            codes: codes
        });
    },

    /**
     * Executes schema-driven update operation.
     *
     * @param {Object} request Generated service request.
     * @returns {Promise<Object>} Pipeline update response.
     */
    update: function (request) {
        let moduleName = request.moduleName || 'mdulnm';
        request.schemaModel = NODICS.getModels(moduleName, request.tenant).mdlnm;
        request.moduleName = moduleName;
        return SERVICE.DefaultPipelineService.start('modelsUpdateInitializerPipeline', request, {});
    }
};
