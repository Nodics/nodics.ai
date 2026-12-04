/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nSearch/search/src/service/procs/doremove/defaultDoRemoveModelsByQueryInitializerService
 * @description Implements nSearch default do remove models by query initializer service business behavior and extension logic.
 * @layer service
 * @owner search
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
const searchPolicy = require('../../../utils/utils');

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

     * Validates request rules.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    validateRequest: function (request, response, process) {
        this.LOG.debug('Validating do remove request');
        if (!request.searchModel) {
            process.error(request, response, new CLASSES.SearchError('ERR_SRCH_00003', 'Invalid search model or search is not active for this schema'));
        } else if (!request.query || UTILS.isBlank(request.query)) {
            process.error(request, response, new CLASSES.SearchError('ERR_SRCH_00003', 'Invalid search request, query can not be null or conatian invalid property'));
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**

     * Builds options data.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    buildOptions: function (request, response, process) {
        this.LOG.debug('Building query options');
        process.nextSuccess(request, response);
    },

    /**

     * Executes apply pre interceptors behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    applyPreInterceptors: function (request, response, process) {
        this.LOG.debug('Applying pre do remove models interceptors');
        let indexName = request.indexName || request.searchModel.indexName;
        let interceptors = SERVICE.DefaultSearchConfigurationService.getSearchInterceptors(indexName);
        if (interceptors && interceptors.preDoRemove) {
            SERVICE.DefaultInterceptorService.executeInterceptors([].concat(interceptors.preDoRemove), request, response).then(success => {
                process.nextSuccess(request, response);
            }).catch(error => {
                process.error(request, response, new CLASSES.SearchError(error, null, 'ERR_SRCH_00007'));
            });
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**

     * Executes apply pre validators behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    applyPreValidators: function (request, response, process) {
        this.LOG.debug('Applying pre do remove models validators');
        let indexName = request.indexName || request.searchModel.indexName;
        let validators = SERVICE.DefaultSearchConfigurationService.getSearchValidators(request.tenant, indexName);
        if (validators && validators.preDoRemove) {
            SERVICE.DefaultValidatorService.executeValidators([].concat(validators.preDoRemove), request, response).then(success => {
                process.nextSuccess(request, response);
            }).catch(error => {
                process.error(request, response, new CLASSES.SearchError(error, null, 'ERR_SRCH_00007'));
            });
        } else {
            process.nextSuccess(request, response);
        }
    },


    /**


     * Processes query behavior.


     *


     * @param {*} request Method input.


     * @param {*} response Method input.


     * @param {*} process Method input.


     * @returns {*} Method result.


     */


    executeQuery: function (request, response, process) {
        this.LOG.debug('Executing get query');
        request.searchModel.doRemoveByQuery(request).then(result => {
            response.success = {
                code: 'SUC_SRCH_00000',
                result: result
            };
            process.nextSuccess(request, response);
        }).catch(error => {
            process.error(request, response, error);
        });
    },

    /**

     * Executes populate virtual properties behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    populateVirtualProperties: function (request, response, process) {
        this.LOG.debug('Populating virtual properties');
        let virtualProperties = SERVICE.DefaultSearchConfigurationService.getTenantRawSearchSchema(request.moduleName, request.tenant, request.indexName).virtualProperties;
        if (response.success.result && virtualProperties && !UTILS.isBlank(virtualProperties)) {
            SERVICE.DefaultSearchVirtualPropertiesHandlerService.populateVirtualProperties(virtualProperties, response.success.result);
            process.nextSuccess(request, response);
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**

     * Executes apply post validators behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    applyPostValidators: function (request, response, process) {
        this.LOG.debug('Applying post do remove models validators');
        let indexName = request.indexName || request.searchModel.indexName;
        let validators = SERVICE.DefaultSearchConfigurationService.getSearchValidators(request.tenant, indexName);
        if (validators && validators.postDoRemove) {
            SERVICE.DefaultValidatorService.executeValidators([].concat(validators.postDoRemove), request, response).then(success => {
                process.nextSuccess(request, response);
            }).catch(error => {
                process.error(request, response, new CLASSES.SearchError(error, null, 'ERR_SRCH_00008'));
            });
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**

     * Executes apply post interceptors behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    applyPostInterceptors: function (request, response, process) {
        this.LOG.debug('Applying post do remove models interceptors');
        let indexName = request.indexName || request.searchModel.indexName;
        let interceptors = SERVICE.DefaultSearchConfigurationService.getSearchInterceptors(indexName);
        if (interceptors && interceptors.postDoRemove) {
            SERVICE.DefaultInterceptorService.executeInterceptors([].concat(interceptors.postDoRemove), request, response).then(success => {
                process.nextSuccess(request, response);
            }).catch(error => {
                process.error(request, response, new CLASSES.SearchError(error, null, 'ERR_SRCH_00008'));
            });
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**

     * Executes invalidate router cache behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    invalidateRouterCache: async function (request, response, process) {
        const model = request.searchModel;
        try {
            if (searchPolicy.searchDocumentChangeConfirmed(request, response, 'removeByQuery')) {
                await SERVICE.DefaultCacheService.invalidateResource({
                    tenant: request.tenant, authData: request.authData, moduleName: model.moduleName,
                    cacheType: 'router', resourceName: request.schemaModel?.schemaName || model.indexName
                });
            }
        } catch (error) {
            this.LOG.error('Could not invalidate the router cache after a Search document change', error);
        }
        return process.nextSuccess(request, response);
    },

    /**

     * Executes invalidate search cache behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    invalidateSearchCache: async function (request, response, process) {
        const model = request.searchModel;
        try {
            if (model.indexDef?.cache?.enabled === true && searchPolicy.searchDocumentChangeConfirmed(request, response, 'removeByQuery')) {
                await SERVICE.DefaultCacheService.invalidateResource({
                    tenant: request.tenant, authData: request.authData, moduleName: model.moduleName,
                    cacheType: 'search', resourceName: model.indexName
                });
            }
        } catch (error) {
            this.LOG.error('Could not invalidate the search cache after a Search document change', error);
        }
        return process.nextSuccess(request, response);
    },

    /**

     * Processes model change event behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    triggerModelChangeEvent: async function (request, response, process) {
        const model = request.searchModel;
        const policy = model.indexDef?.event;
        try {
            if (policy?.enabled === true && searchPolicy.searchDocumentChangeConfirmed(request, response, 'removeByQuery', true)) {
                await SERVICE.DefaultEventService.publish({
                    tenant: request.tenant, event: 'searchItemRemoved', sourceName: model.moduleName,
                    sourceId: CONFIG.get('nodeId'), target: model.moduleName, state: 'NEW',
                    type: policy.type || 'ASYNC', targetType: policy.targetType || ENUMS.TargetType.MODULE_NODES.key,
                    active: true, data: { indexName: model.indexName, result: response.success.result }
                });
            }
        } catch (error) {
            this.LOG.error('Could not publish the Search document change', error);
        }
        return process.nextSuccess(request, response);
    }
};
