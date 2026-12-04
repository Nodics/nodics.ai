/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');

/**
 * @module nodics.foundation/modules/nSearch/search/src/service/procs/dosave/defaultDoSaveModelInitializerService
 * @description Implements nSearch default do save model initializer service business behavior and extension logic.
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

     * Validates model rules.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    validateModel: function (request, response, process) {
        this.LOG.debug('Validating input for doSaving model');
        if (!request.model || !UTILS.isObject(request.model) || Array.isArray(request.model)) {
            process.error(request, response, new CLASSES.SearchError('ERR_SRCH_00003', 'Invalid data model to save'));
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**

     * Builds query data.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    buildQuery: function (request, response, process) {
        this.LOG.debug('Building query to doSave model');
        process.nextSuccess(request, response);
    },

    /**

     * Executes apply value providers behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    applyValueProviders: function (request, response, process) {
        this.LOG.debug('Applying default values to the model');
        let valueProviders = SERVICE.DefaultSearchConfigurationService.getTenantRawSearchSchema(request.moduleName, request.tenant, request.indexName).valueProviders;
        if (valueProviders && !UTILS.isBlank(valueProviders)) {
            SERVICE.DefaultSearchValueProviderHandlerService.handleValueProviders(valueProviders, request.model).then(success => {
                process.nextSuccess(request, response);
            }).catch(error => {
                process.error(request, response, new CLASSES.SearchError(error, null, 'ERR_SRCH_00007'));
            });
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**

     * Executes apply default values behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    applyDefaultValues: function (request, response, process) {
        this.LOG.debug('Applying default values to the model');
        const schemaDefaults = request.schemaModel?.rawSchema?.schemaOptions?.[request.tenant]?.defaultValues;
        const defaultValues = { ...schemaDefaults, ...request.searchModel?.indexDef?.defaultValues };
        try {
            for (const [property, value] of Object.entries(defaultValues || {})) {
                request.model = this.resolveDefaultProperty(property.split('.'), request.model, value, { tenant: request.tenant });
            }
        } catch (error) {
            return process.error(request, response, error);
        }
        process.nextSuccess(request, response);
    },

    /**

     * Retrieves default property information.

     *

     * @param {*} properties Method input.

     * @param {*} model Method input.

     * @param {*} value Static value or registered default provider.
     * @param {Object} [context] Trusted save tenant passed to dynamic defaults.

     * @returns {*} Method result.

     */

    resolveDefaultProperty: function (properties, model, value, context) {
        if (properties.length > 1) {
            const [first, ...rest] = properties;
            if (model[first] == null || typeof model[first] === 'object' && !Array.isArray(model[first])) {
                model[first] = this.resolveDefaultProperty(rest, model[first] ?? {}, value, context);
            }
        } else if (properties.length && model[properties[0]] == null) {
            const reference = typeof value === 'string' && /^([A-Za-z_$][\w$]*)\.([A-Za-z_$][\w$]*)$/.exec(value);
            const service = reference && typeof SERVICE !== 'undefined' && Object.hasOwn(SERVICE, reference[1]) && SERVICE[reference[1]];
            if (service && typeof service[reference[2]] === 'function') {
                model[properties[0]] = service[reference[2]](model, context);
            } else if (reference && reference[1].endsWith('Service')) {
                throw new Error('Configured model default service is unavailable');
            } else {
                model[properties[0]] = value;
            }
        }
        return model;
    },

    /**

     * Removes or clears virtual properties information.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    removeVirtualProperties: function (request, response, process) {
        this.LOG.debug('Removing virtual properties from model');
        let virtualProperties = SERVICE.DefaultSearchConfigurationService.getTenantRawSearchSchema(request.moduleName, request.tenant, request.indexName).virtualProperties;
        if (virtualProperties && !UTILS.isBlank(virtualProperties)) {
            this.excludeProperty(request.model, virtualProperties);
        }
        process.nextSuccess(request, response);
    },

    /**

     * Executes exclude property behavior.

     *

     * @param {*} model Method input.

     * @param {*} virtualProperties Method input.

     * @returns {*} Method result.

     */

    excludeProperty: function (model, virtualProperties) {
        if (!model || typeof model !== 'object') return;
        let _self = this;
        _.each(virtualProperties, (value, property) => {
            if (UTILS.isObject(value)) {
                let subModel = model[property];
                if (subModel && UTILS.isArray(subModel)) {
                    subModel.forEach(element => {
                        _self.excludeProperty(element, value);
                    });
                } else if (subModel && UTILS.isObject(subModel)) {
                    _self.excludeProperty(subModel, value);
                }
            } else {
                delete model[property];
            }
        });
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
        this.LOG.debug('Applying pre doSave model interceptors');
        let indexName = request.indexName || request.searchModel.indexName;
        let interceptors = SERVICE.DefaultSearchConfigurationService.getSearchInterceptors(indexName);
        if (interceptors && interceptors.preDoSave) {
            SERVICE.DefaultInterceptorService.executeInterceptors([].concat(interceptors.preDoSave), request, response).then(success => {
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
        this.LOG.debug('Applying pre doSave model validators');
        let indexName = request.indexName || request.searchModel.indexName;
        let validators = SERVICE.DefaultSearchConfigurationService.getSearchValidators(request.tenant, indexName);
        if (validators && validators.preDoSave) {
            SERVICE.DefaultValidatorService.executeValidators([].concat(validators.preDoSave), request, response).then(success => {
                process.nextSuccess(request, response);
            }).catch(error => {
                process.error(request, response, new CLASSES.SearchError(error, null, 'ERR_SRCH_00007'));
            });
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**

     * Executes do save model behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    doSaveModel: function (request, response, process) {
        this.LOG.debug('Executing doSave operation');
        request.searchModel.doSave(request).then(result => {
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
        this.LOG.debug('Applying post do save model validators');
        let indexName = request.indexName || request.searchModel.indexName;
        let validators = SERVICE.DefaultSearchConfigurationService.getSearchValidators(request.tenant, indexName);
        if (validators && validators.postDoSave) {
            SERVICE.DefaultValidatorService.executeValidators([].concat(validators.postDoSave), request, response).then(success => {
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
        this.LOG.debug('Applying post do save model interceptors');
        let indexName = request.indexName || request.searchModel.indexName;
        let interceptors = SERVICE.DefaultSearchConfigurationService.getSearchInterceptors(indexName);
        if (interceptors && interceptors.postDoSave) {
            SERVICE.DefaultInterceptorService.executeInterceptors([].concat(interceptors.postDoSave), request, response).then(success => {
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
            if (searchPolicy.searchDocumentChangeConfirmed(request, response, 'save')) {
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
            if (model.indexDef?.cache?.enabled === true && searchPolicy.searchDocumentChangeConfirmed(request, response, 'save')) {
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
            if (policy?.enabled === true && searchPolicy.searchDocumentChangeConfirmed(request, response, 'save', true)) {
                await SERVICE.DefaultEventService.publish({
                    tenant: request.tenant, event: 'save', sourceName: model.moduleName,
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
