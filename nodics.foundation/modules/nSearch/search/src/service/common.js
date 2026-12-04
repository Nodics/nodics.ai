/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nSearch/search/src/service/common
 * @description Template service used by generated nSearch schema services.
 * During generation, placeholders are replaced with the owning search service,
 * schema, and index identifiers.
 * @layer template
 * @owner search
 * @sourceTemplate /src/service/common.js
 * @override This file is consumed by build generators and is not loaded into
 * SERVICE directly. Project modules override generated `*Service.js` artifacts
 * or contribute same-name service files through `src/service/**`.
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

     * Retrieves search model information.

     *

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    getSearchModel: function (request) {
        const moduleName = request.moduleName || 'mdulnm';
        const tenant = request.tenant;
        if (typeof tenant !== 'string' || !tenant.trim() ||
            (request.authData?.tenant !== undefined && request.authData.tenant !== tenant)) {
            throw new CLASSES.SearchError('ERR_SRCH_00003', 'Invalid routed search tenant');
        }
        const models = NODICS.getModels(moduleName, tenant);
        const schemaModel = models?.mdlnm;
        const indexName = request.indexName || schemaModel?.typeName || schemaModel?.indexName;
        if (!models || !indexName) throw new CLASSES.SearchError('ERR_SRCH_00003', 'Search index is unavailable');
        const searchModel = NODICS.getSearchModel(moduleName, tenant, indexName);
        if (!searchModel || (searchModel.tntCode !== undefined && searchModel.tntCode !== tenant) ||
            (searchModel.moduleName !== undefined && searchModel.moduleName !== moduleName &&
                NODICS.getSearchModel(searchModel.moduleName, tenant, indexName) !== searchModel)) {
            throw new CLASSES.SearchError('ERR_SRCH_00003', 'Search model is unavailable in the selected scope');
        }
        request.moduleName = moduleName;
        request.schemaModel = schemaModel;
        request.indexName = indexName;
        return searchModel;
    },

    /**

     * Executes do refresh behavior.

     *

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    doRefresh: function (request) {
        try {
            request.searchModel = this.getSearchModel(request);
            return SERVICE.DefaultPipelineService.start('doRefreshIndexInitializerPipeline', request, {});
        } catch (error) {
            return Promise.reject(new CLASSES.SearchError(error));
        }
    },

    /**

     * Executes do check health behavior.

     *

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    doCheckHealth: function (request) {
        try {
            request.searchModel = this.getSearchModel(request);
            return SERVICE.DefaultPipelineService.start('doHealthCheckClusterInitializerPipeline', request, {});
        } catch (error) {
            return Promise.reject(new CLASSES.SearchError(error));
        }
    },

    /**

     * Executes do exists behavior.

     *

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    doExists: function (request) {
        try {
            request.searchModel = this.getSearchModel(request);
            return SERVICE.DefaultPipelineService.start('doExistModelInitializerPipeline', request, {});
        } catch (error) {
            return Promise.reject(new CLASSES.SearchError(error));
        }
    },

    /**

     * Executes do get behavior.

     *

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    doGet: function (request) {
        try {
            request.searchModel = this.getSearchModel(request);
            return SERVICE.DefaultPipelineService.start('doGetModelsInitializerPipeline', request, {});
        } catch (error) {
            return Promise.reject(new CLASSES.SearchError(error));
        }
    },

    /**

     * Executes do search behavior.

     *

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    doSearch: function (request) {
        try {
            request.searchModel = this.getSearchModel(request);
            return SERVICE.DefaultPipelineService.start('doSearchModelInitializerPipeline', request, {});
        } catch (error) {
            return Promise.reject(new CLASSES.SearchError(error));
        }
    },

    /**

     * Executes do save behavior.

     *

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    doSave: function (request) {
        try {
            request.searchModel = this.getSearchModel(request);
            return SERVICE.DefaultPipelineService.start('doSaveModelsInitializerPipeline', request, {});
        } catch (error) {
            return Promise.reject(new CLASSES.SearchError(error));
        }
    },


    /**


     * Executes do bulk behavior.


     *


     * @param {*} request Method input.


     * @returns {*} Method result.


     */


    doBulk: function (request) {
        try {
            request.searchModel = this.getSearchModel(request);
            return SERVICE.DefaultPipelineService.start('doBulkModelInitializerPipeline', request, {});
        } catch (error) {
            return Promise.reject(new CLASSES.SearchError(error));
        }
    },

    /**

     * Executes do remove behavior.

     *

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    doRemove: function (request) {
        try {
            request.searchModel = this.getSearchModel(request);
            return SERVICE.DefaultPipelineService.start('doRemoveModelsInitializerPipeline', request, {});
        } catch (error) {
            return Promise.reject(new CLASSES.SearchError(error));
        }
    },

    /**

     * Executes do remove by query behavior.

     *

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    doRemoveByQuery: function (request) {
        try {
            request.searchModel = this.getSearchModel(request);
            return SERVICE.DefaultPipelineService.start('doRemoveModelsByQueryInitializerPipeline', request, {});
        } catch (error) {
            return Promise.reject(new CLASSES.SearchError(error));
        }
    },

    /**

     * Executes do get schema behavior.

     *

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    doGetSchema: function (request) {
        try {
            request.searchModel = this.getSearchModel(request);
            return SERVICE.DefaultPipelineService.start('doGetSchemaModelInitializerPipeline', request, {});
        } catch (error) {
            return Promise.reject(new CLASSES.SearchError(error));
        }
    },

    /**

     * Executes do update schema behavior.

     *

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    doUpdateSchema: function (request) {
        try {
            request.searchModel = this.getSearchModel(request);
            return SERVICE.DefaultPipelineService.start('doUpdateSchemaModelInitializerPipeline', request, {});
        } catch (error) {
            return Promise.reject(new CLASSES.SearchError(error));
        }
    },

    /**

     * Executes do remove index behavior.

     *

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    doRemoveIndex: function (request) {
        try {
            request.searchModel = this.getSearchModel(request);
            return SERVICE.DefaultPipelineService.start('doRemoveIndexInitializerPipeline', request, {});
        } catch (error) {
            return Promise.reject(new CLASSES.SearchError(error));
        }
    },

    /**

     * Executes do indexing behavior.

     *

     * @param {*} request Method input.

     * @returns {*} Method result.

     */

    doIndexing: function (request) {
        try {
            request.searchModel = this.getSearchModel(request);
            return SERVICE.DefaultIndexerService.prepareIndexer(request);
        } catch (error) {
            return Promise.reject(new CLASSES.SearchError(error));
        }
    },
};
