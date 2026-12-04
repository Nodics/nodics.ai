/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nSearch/search/src/service/procs/doRemoveIndex/defaultDoRemoveIndexInitializerService
 * @description Implements nSearch default do remove index initializer service business behavior and extension logic.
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
        this.LOG.debug('Validating do remove index request');
        const model = request.searchModel;
        if (!model || typeof request.tenant !== 'string' || !request.tenant.trim() ||
            (model.tntCode && model.tntCode !== request.tenant) ||
            (request.authData?.tenant !== undefined && request.authData.tenant !== request.tenant)) {
            process.error(request, response, new CLASSES.SearchError('ERR_SRCH_00003', 'Invalid tenant or index for search model removal'));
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
        this.LOG.debug('Applying pre do remove index interceptors');
        let indexName = request.indexName || request.searchModel.indexName;
        let interceptors = SERVICE.DefaultSearchConfigurationService.getSearchInterceptors(indexName);
        if (interceptors && interceptors.preDoRemoveIndex) {
            SERVICE.DefaultInterceptorService.executeInterceptors([].concat(interceptors.preDoRemoveIndex), request, response).then(success => {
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
        this.LOG.debug('Applying pre do remove index validators');
        let indexName = request.indexName || request.searchModel.indexName;
        let validators = SERVICE.DefaultSearchConfigurationService.getSearchValidators(request.tenant, indexName);
        if (validators && validators.preDoRemoveIndex) {
            SERVICE.DefaultValidatorService.executeValidators([].concat(validators.preDoRemoveIndex), request, response).then(success => {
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
        this.LOG.debug('Executing do remove index query');
        request.searchModel.doRemoveIndex(request).then(result => {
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

     * Executes apply post validators behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    applyPostValidators: function (request, response, process) {
        this.LOG.debug('Applying post do remove index validators');
        let indexName = request.indexName || request.searchModel.indexName;
        let validators = SERVICE.DefaultSearchConfigurationService.getSearchValidators(request.tenant, indexName);
        if (validators && validators.postDoRemoveIndex) {
            SERVICE.DefaultValidatorService.executeValidators([].concat(validators.postDoRemoveIndex), request, response).then(success => {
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
        this.LOG.debug('Applying post do remove index interceptors');
        let indexName = request.indexName || request.searchModel.indexName;
        let interceptors = SERVICE.DefaultSearchConfigurationService.getSearchInterceptors(indexName);
        if (interceptors && interceptors.postDoRemoveIndex) {
            SERVICE.DefaultInterceptorService.executeInterceptors([].concat(interceptors.postDoRemoveIndex), request, response).then(success => {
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

    invalidateRouterCache: function (request, response, process) {
        return this.invalidateAcknowledgedIndexCache(request, response, process, 'router',
            request.schemaModel?.schemaName || request.searchModel.indexName);
    },

    /**

     * Executes invalidate search cache behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    invalidateSearchCache: function (request, response, process) {
        const model = request.searchModel;
        if (model.indexDef?.cache?.enabled !== true) return process.nextSuccess(request, response);
        return this.invalidateAcknowledgedIndexCache(request, response, process, 'search', model.indexName);
    },

    /** Returns true when the provider acknowledged removal for the same request, model and authenticated tenant. */
    acknowledgedRemoval: function (request, response) {
        const success = response.success;
        const result = success?.result;
        const body = result?.body ?? result;
        return searchPolicy.searchModelOwnsRequestTenant(request) && success?.code === 'SUC_SRCH_00000' &&
            [success, result, body].every(searchPolicy.isSearchReceiptAcknowledged) &&
            searchPolicy.searchProviderStatusConfirmed(result.statusCode) && searchPolicy.searchProviderStatusConfirmed(body.status) && body.acknowledged === true;
    },

    /** Evicts only the routed tenant’s resource after the selected provider acknowledges index removal. */
    invalidateAcknowledgedIndexCache: async function (request, response, process, cacheType, resourceName) {
        const tenant = request.tenant;
        const cache = SERVICE.DefaultCacheService;
        if (this.acknowledgedRemoval(request, response) &&
            typeof cache?.invalidateResource === 'function') {
            try {
                await cache.invalidateResource({ tenant, authData: request.authData,
                    moduleName: request.searchModel.moduleName, cacheType, resourceName });
            } catch (error) {
                this.LOG.error('Failed to invalidate ' + cacheType + ' cache after index removal', error);
            }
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

    triggerModelChangeEvent: function (request, response, process) {
        this.LOG.debug('Triggering event for modified model');
        try {
            let searchModel = request.searchModel;
            if (this.acknowledgedRemoval(request, response) && searchModel.indexDef?.event?.enabled === true) {
                let event = {
                    tenant: request.tenant,
                    event: 'indexRemoved',
                    sourceName: searchModel.moduleName,
                    sourceId: CONFIG.get('nodeId'),
                    target: searchModel.moduleName,
                    state: "NEW",
                    type: searchModel.indexDef.event.type || "ASYNC",
                    targetType: searchModel.indexDef.event.targetType || ENUMS.TargetType.MODULE_NODES.key,
                    active: true,
                    data: {
                        indexName: searchModel.indexName,
                        result: response.success.result
                    }
                };
                this.LOG.debug('Publishing index removal for ' + searchModel.indexName);
                SERVICE.DefaultEventService.publish(event).then(success => {
                    this.LOG.debug('Event successfully posted');
                }).catch(error => {
                    this.LOG.error('While posting model change event : ', error);
                });
            }
        } catch (error) {
            this.LOG.error('Could not publish the index removal event: ', error);
        }
        process.nextSuccess(request, response);
    }
};
