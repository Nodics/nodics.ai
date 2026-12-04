/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const groupBy = require('lodash/groupBy');

/**
 * @module common/service/pipeline/DefaultInterceptorUpdatedPipelineService
 * @description Pipeline service for applying persisted interceptor changes at runtime.
 * It validates update events, loads changed interceptor records, merges them into the
 * effective interceptor registry, and publishes cleanup events for affected interceptor types.
 * @layer pipeline
 * @owner nCommon
 * @override Project modules may override this service or the corresponding pipeline
 * definition to add governance, audit, validation, or rollback around dynamic interceptors.
 *
 * @property {Object} SERVICE.DefaultInterceptorService Loads changed interceptors into effective registry.
 * @property {Object} SERVICE.DefaultEventService Publishes cleanup/update events.
 * @property {Object} request.interceptorList Changed interceptor records loaded from persistence.
 */
module.exports = {

    /**
     * Initializes the interceptor update pipeline service.
     *
     * @param {Object} options Startup options.
     * @returns {Promise<boolean>} Resolves when initialization is complete.
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Finalizes the interceptor update pipeline service.
     *
     * @param {Object} options Startup options.
     * @returns {Promise<boolean>} Resolves when post-initialization is complete.
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Validates interceptor update event payload.
     *
     * @param {Object} request Pipeline request.
     * @param {Object} request.data Event data containing model ids and tenant context.
     * @param {Object} response Pipeline response.
     * @param {Object} process Pipeline process controller.
     * @returns {void}
     * @throws Emits pipeline error when models or tenant are missing.
     */
    validateRequest: function (request, response, process) {
        try {
            const model = request.tenant === CONFIG.get('defaultTenant') && NODICS.getModels(CONFIG.get('systemModuleName'), request.tenant)?.InterceptorModel;
            SERVICE.DefaultDatabaseConfigurationService.modelChangeIdentifiers(request, model);
            process.nextSuccess(request, response);
        } catch (error) {
            process.error(request, response, error);
        }
    },

    /**
     * Loads changed interceptor records from persistence.
     *
     * @param {Object} request Pipeline request.
     * @param {Object} request.event Interceptor update event.
     * @param {Object} response Pipeline response.
     * @param {Object} process Pipeline process controller.
     * @returns {void}
     * @sideEffects Writes `request.interceptorList`.
     */
    loadInterceptor: function (request, response, process) {
        return Promise.resolve().then(() => {
            const model = request.tenant === CONFIG.get('defaultTenant') && NODICS.getModels(CONFIG.get('systemModuleName'), request.tenant)?.InterceptorModel;
            return SERVICE.DefaultDatabaseConfigurationService.readModelChangeRows(
                request, model, SERVICE.DefaultInterceptorService
            );
        }).then(rows => {
            request.interceptorList = rows;
            process.nextSuccess(request, response);
        }).catch(error => process.error(request, response, error));
    },

    /**
     * Merges changed interceptor records into the effective runtime interceptor registry.
     *
     * @param {Object} request Pipeline request.
     * @param {Object[]} request.interceptorList Changed interceptor records.
     * @param {Object} response Pipeline response.
     * @param {Object} process Pipeline process controller.
     * @returns {void}
     */
    mergeExisting: function (request, response, process) {
        this.LOG.debug('Adding updated interceptor with existing one');
        let rawInterceptors = {};
        request.interceptorList.forEach(interceptor => {
            rawInterceptors[interceptor.code] = interceptor;
        });
        SERVICE.DefaultInterceptorService.loadRawInterceptors(rawInterceptors);
        process.nextSuccess(request, response);
    },

    /**
     * Publishes cleanup events for updated interceptor types.
     *
     * @param {Object} request Pipeline request.
     * @param {Object[]} request.interceptorList Changed interceptor records.
     * @param {Object} response Pipeline response.
     * @param {Object} process Pipeline process controller.
     * @returns {void}
     * @sideEffects Publishes sync events and writes `response.success`.
     */
    publishCleanup: function (request, response, process) {
        let allPromise = [];
        let typedInterceptors = groupBy(request.interceptorList, interceptor => interceptor.type);
        Object.keys(typedInterceptors).forEach(type => {
            this.LOG.debug('Publishing cleanup event for: ' + type);
            allPromise.push(SERVICE.DefaultEventService.handleEvent({
                tenant: request.tenant,
                moduleName: request.modelName,
                event: {
                    tenant: request.tenant,
                    event: type + 'InterceptorUpdated',
                    sourceName: request.moduleName,
                    sourceId: CONFIG.get('nodeId'),
                    target: request.moduleName,
                    state: "NEW",
                    type: "SYNC",
                    targetType: ENUMS.TargetType.MODULE.key,
                    active: true,
                    data: typedInterceptors[type].map(interceptor => {
                        return interceptor.item;
                    })
                }
            }));
        });
        if (allPromise.length > 0) {
            Promise.all(allPromise).then(success => {
                response.success = success;
                process.nextSuccess(request, response);
            }).catch(error => {
                process.error(request, response, error);
            });
        } else {
            response.success = 'None interceptors found to process';
            process.nextSuccess(request, response);
        }
    }
};
