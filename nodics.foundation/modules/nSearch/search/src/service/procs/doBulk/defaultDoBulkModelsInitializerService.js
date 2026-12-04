/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nSearch/search/src/service/procs/doBulk/defaultDoBulkModelsInitializerService
 * @description Implements nSearch default do bulk models initializer service business behavior and extension logic.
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
        this.LOG.debug('Validating bulk request');
        process.nextSuccess(request, response);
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

     * Executes lookup cache behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    lookupCache: function (request, response, process) {
        process.nextSuccess(request, response);
    },

    /** Runs the routed index's interceptors before the provider receives a bulk operation. */
    applyPreInterceptors: function (request, response, process) {
        return this.applyBulkHooks(request, response, process, 'preDoBulk', 'interceptors', 'ERR_SRCH_00007');
    },

    /** Runs the tenant's validators before any bulk write. */
    applyPreValidators: function (request, response, process) {
        return this.applyBulkHooks(request, response, process, 'preDoBulk', 'validators', 'ERR_SRCH_00007');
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
        this.LOG.debug('Executing bulk operation');
        request.searchModel.doBulk(request).then(result => {
            response.success = {
                code: 'SUC_SRCH_00000',
                result: result
            };
            process.nextSuccess(request, response);
        }).catch(error => {
            process.error(request, response, new CLASSES.SearchError(error, null, 'ERR_SRCH_00000'));
        });
    },

    /**

     * Executes populate sub models behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    populateSubModels: function (request, response, process) {
        this.LOG.debug('Populating sub models');
        process.nextSuccess(request, response);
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
        process.nextSuccess(request, response);
    },

    /** Validates the provider's acknowledged response without resubmitting the bulk operation. */
    applyPostValidators: function (request, response, process) {
        return this.applyBulkHooks(request, response, process, 'postDoBulk', 'validators', 'ERR_SRCH_00008');
    },

    /** Completes routed index interceptors after the acknowledged result passed validation. */
    applyPostInterceptors: function (request, response, process) {
        return this.applyBulkHooks(request, response, process, 'postDoBulk', 'interceptors', 'ERR_SRCH_00008');
    },

    /**
     * Dispatches the effective hook list through its owner in configured order.
     * The executors consume their input lists, so each request receives its own copy.
     */
    applyBulkHooks: async function (request, response, process, trigger, kind, errorCode) {
        const indexName = request.indexName || request.searchModel.indexName;
        const configuration = SERVICE.DefaultSearchConfigurationService;
        try {
            if (kind === 'validators') {
                const hooks = configuration.getSearchValidators(request.tenant, indexName)?.[trigger];
                if (hooks) await SERVICE.DefaultValidatorService.executeValidators([].concat(hooks), request, response);
            } else {
                const hooks = configuration.getSearchInterceptors(indexName)?.[trigger];
                if (hooks) await SERVICE.DefaultInterceptorService.executeInterceptors([].concat(hooks), request, response);
            }
        } catch (error) {
            return process.error(request, response, new CLASSES.SearchError(error, null, errorCode));
        }
        return process.nextSuccess(request, response);
    },

    /**
     * Evicts query and router responses for the acknowledged bulk write before post-processing.
     * An optional cache failure cannot turn a completed provider write into a retry.
     */
    updateCache: async function (request, response, process) {
        const cache = SERVICE.DefaultCacheService;
        // Partial bulk writes can change data and still require eviction in their original tenant.
        if (searchPolicy.searchModelOwnsRequestTenant(request) && response.success?.code === 'SUC_SRCH_00000' &&
            searchPolicy.isSearchReceiptAcknowledged(response.success) && response.success.result != null &&
            typeof cache?.invalidateResource === 'function') {
            const model = request.searchModel;
            const resources = [{ cacheType: 'router', resourceName: request.schemaModel?.schemaName || model.indexName }];
            if (model.indexDef?.cache?.enabled) resources.push({ cacheType: 'search', resourceName: model.indexName });
            for (const resource of resources) {
                try {
                    await cache.invalidateResource({
                        tenant: request.tenant,
                        authData: request.authData,
                        moduleName: model.moduleName,
                        ...resource
                    });
                } catch {
                    this.LOG.error('Bulk write completed but ' + resource.cacheType + ' cache invalidation failed');
                }
            }
        }
        return process.nextSuccess(request, response);
    }
};