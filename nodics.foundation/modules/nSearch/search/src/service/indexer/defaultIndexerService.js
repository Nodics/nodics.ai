/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nSearch/search/src/service/indexer/defaultIndexerService
 * @description Implements nSearch default indexer service business behavior and extension logic.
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
     * Looks up exactly one indexer for this tenant before dispatching the admitted Search target.
     * @param {Object} request Routed tenant, index name, indexer code and optional Search model.
     * @returns {Promise<Object>} The selected pipeline's result.
     * @throws {CLASSES.SearchError} If the stored definition is missing, ambiguous or belongs to a different target.
     */
    prepareIndexer: async function (request) {
        const { tenant, authData, indexerCode, indexName } = request;
        if (!tenant || typeof indexerCode !== 'string' || !indexerCode.trim() ||
            (authData?.tenant !== undefined && authData.tenant !== tenant)) {
            throw new CLASSES.SearchError('ERR_SRCH_00013');
        }
        let response;
        try {
            response = await this.get({
                tenant, authData,
                options: { skipItemCache: true },
                searchOptions: { pageNumber: 1, pageSize: 2 },
                query: { code: indexerCode },
            });
        } catch (error) {
            throw new CLASSES.SearchError(error);
        }
        let rows;
        try {
            rows = UTILS.confirmedGeneratedFindRows(response);
        } catch {
            throw new CLASSES.SearchError('ERR_SRCH_00013');
        }
        const page = response.result === undefined && response.data !== undefined ? response.data : response;
        if (rows.length > 1 || (page.count !== undefined && page.count !== rows.length) ||
            (page.total !== undefined && page.total !== rows.length)) {
            throw new CLASSES.SearchError('ERR_SRCH_00012');
        }
        if (!rows.length) throw new CLASSES.SearchError('ERR_SRCH_00013');
        const indexer = rows[0];
        if (indexer?.target?.indexName !== indexName || indexer.code !== indexerCode ||
            (indexer.tenant !== undefined && indexer.tenant !== tenant)) {
            throw new CLASSES.SearchError('ERR_SRCH_00011');
        }
        const model = this.targetModel(request, indexer.target);
        this.targetOperation(indexer.target, tenant);
        request.searchModel = model;
        request.indexerConfig = indexer;
        return SERVICE.DefaultPipelineService.start('indexerInitializerPipeline', request, {});
    },

    /** Resolves the stored target to the same registered Search model already admitted by this route and tenant. */
    targetModel: function (request, target) {
        const local = SERVICE.DefaultModuleService;
        if (!request.moduleName || !request.tenant || !request.indexName ||
            target?.indexName !== request.indexName || !local.isLocalModuleActive(request.moduleName))
            throw new CLASSES.SearchError('ERR_SRCH_00011');
        const admitted = NODICS.getSearchModel(request.moduleName, request.tenant, request.indexName);
        const owner = admitted?.moduleName;
        if (!owner || admitted.tntCode !== request.tenant ||
            (request.searchModel !== undefined && request.searchModel !== admitted) ||
            (target.moduleName !== undefined && target.moduleName !== owner) ||
            !local.isLocalModuleActive(owner))
            throw new CLASSES.SearchError('ERR_SRCH_00011');
        if (owner !== request.moduleName && NODICS.getSearchModel(owner, request.tenant, request.indexName) !== admitted)
            throw new CLASSES.SearchError('ERR_SRCH_00011');
        return admitted;
    },

    /** Reads the optional stored operation or the configured Search owner default. */
    targetOperation: function (target, tenant) {
        const operation = target.operation === undefined ? CONFIG.get('search', tenant)?.defaultDoSaveOperation : target.operation;
        if (typeof operation !== 'string' || !/^[A-Za-z][A-Za-z0-9_]*$/.test(operation) ||
            Object.hasOwn(Object.prototype, operation))
            throw new CLASSES.SearchError('ERR_SRCH_00011');
        return operation;
    }
};