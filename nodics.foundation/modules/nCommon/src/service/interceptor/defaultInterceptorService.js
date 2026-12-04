/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');

/**
 * @module common/service/interceptor/DefaultInterceptorService
 * @description Loads, validates, merges, and executes Nodics interceptors. Interceptors
 * are dynamic extension points for model, schema, and process behavior and are executed
 * in configured trigger/index order.
 * @layer service
 * @owner nCommon
 * @override Project modules may contribute interceptor definitions or override this
 * service to customize dynamic behavior governance. Preserve error enrichment context.
 *
 * @property {Object} ENUMS.InterceptorType Interceptor type enum used for validation.
 * @property {Object} SERVICE.DefaultInterceptorConfigurationService Stores effective interceptor definitions.
 * @property {Object} SERVICE Dynamic service registry used to invoke interceptor handlers.
 */
module.exports = {

    /**
     * Validates raw interceptor definitions and merges them into the effective registry.
     *
     * @param {Object} rawInterceptors Raw interceptor definitions keyed by interceptor code/name.
     * @returns {void}
     * @throws NodicsError when interceptor type or trigger is invalid.
     */
    loadRawInterceptors: function (rawInterceptors) {
        let interceptors = {};
        Object.keys(rawInterceptors).forEach(interceptorName => {
            let interceptor = rawInterceptors[interceptorName];
            if (!interceptor.type || !ENUMS.InterceptorType.isDefined(interceptor.type)) {
                this.LOG.error('Type within interceptor definition is invalid for : ' + interceptorName);
                throw new CLASSES.NodicsError('ERR_SYS_00000', 'Type within interceptor definition is invalid for : ' + interceptorName);
            } else if (!interceptor.trigger) {
                this.LOG.error('trigger within interceptor definition can not be null or empty: ' + interceptorName);
                throw new CLASSES.NodicsError('ERR_SYS_00000', 'Trigger within interceptor definition can not be null or empty: ' + interceptorName);
            } else {
                if (!interceptor.item) {
                    interceptor.item = 'default';
                }
                if (!interceptors[interceptor.type]) {
                    interceptors[interceptor.type] = {};
                }
                if (!interceptors[interceptor.type][interceptor.item]) {
                    interceptors[interceptor.type][interceptor.item] = {};
                }
                if (!interceptors[interceptor.type][interceptor.item][interceptorName]) {
                    interceptors[interceptor.type][interceptor.item][interceptorName] = interceptor;
                } else {
                    _.merge(interceptors[interceptor.type][interceptor.item][interceptorName], interceptor);
                }
            }
        });
        SERVICE.DefaultInterceptorConfigurationService.setRawInterceptors(_.merge(
            SERVICE.DefaultInterceptorConfigurationService.getRawInterceptors(),
            interceptors
        ));
    },

    /**
     * Starts the interceptor update pipeline after a persisted interceptor change event.
     *
     * @param {Object} request Generated System notification and original caller scope.
     * @returns {Promise<string>} Resolves when interceptor update processing completes.
     * @throws Rejects when update pipeline fails.
     */
    handleInterceptorChangeEvent: async function (request) {
        const owner = CONFIG.get('systemModuleName');
        const tenant = CONFIG.get('defaultTenant');
        const event = request?.event;
        const data = event?.data;
        const model = owner && tenant && NODICS.getModels(owner, tenant)?.InterceptorModel;
        if (!model || event?.sourceName !== owner || event.target !== owner || event.tenant !== tenant ||
            request.tenant !== tenant || (request.moduleName !== undefined && request.moduleName !== owner) ||
            (request.authData?.tenant !== undefined && request.authData.tenant !== tenant) ||
            !['interceptorSave', 'interceptorUpdated'].includes(event.event) || data?.schemaName !== 'interceptor' ||
            data.modelName !== model.modelName || !['code', '_id'].includes(data.propertyName) ||
            !Array.isArray(data.models) || !data.models.length || data.models.some(id => typeof id !== 'string' || !id)) {
            throw new CLASSES.NodicsError('ERR_SYS_00001', 'Interceptor notification has no matching System tenant or model');
        }
        await SERVICE.DefaultPipelineService.start('interceptorUpdatedPipeline', {
            authData: request.authData, tenant, moduleName: owner, event, data
        }, {});
        return 'Interceptor updated successfully';
    },

    /**
     * Executes interceptor handlers sequentially.
     *
     * @param {Object[]} interceptorList Interceptors to execute in order.
     * @param {Object} request Nodics request context.
     * @param {Object} response Nodics response context.
     * @returns {Promise<boolean>} Resolves after all interceptors execute.
     * @throws Rejects with enriched NodicsError containing interceptor layer context.
     */
    executeInterceptors: async function (interceptorList, request, response) {
        for (const interceptor of interceptorList || []) {
            let serviceName;
            let functionName;
            try {
                const handler = interceptor.handler;
                const separator = handler.indexOf('.');
                serviceName = handler.substring(0, separator);
                functionName = handler.substring(separator + 1);
                await SERVICE[serviceName.toUpperCaseFirstChar()][functionName](request, response);
            } catch (error) {
                throw CLASSES.NodicsError.enrich(error, {
                    layer: 'interceptor',
                    handler: interceptor?.handler,
                    serviceName,
                    operation: functionName,
                    tenant: request?.tenant,
                    moduleName: request?.moduleName,
                    schemaName: request?.schemaModel?.schemaName
                });
            }
        }
        return true;
    }
};
