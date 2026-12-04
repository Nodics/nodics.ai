/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */


/**
 * @module router/service/DefaultRequestHandlerService
 * @description Entry point from Express route binding into the Nodics request pipeline.
 * It creates the internal request context, starts `requestHandlerPipeline`, and delegates
 * the final response to the configured response handler.
 * @layer service
 * @owner router
 * @override Project modules may override this service to enrich request context, add
 * correlation metadata, or change response handler selection.
 *
 * @property {Object} CONFIG Runtime configuration registry for response handler lookup.
 * @property {Object} SERVICE.DefaultPipelineService Executes the request handler pipeline.
 * @property {Object} routerDef Effective router definition selected by `DefaultRouterOperationService`.
 */
module.exports = {
    /**
     * Initializes the request handler service during service loading.
     *
     * @param {Object} options Nodics initialization options for the active module hierarchy.
     * @returns {Promise<boolean>} Resolves when initialization is complete.
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Finalizes the request handler service after service loading.
     *
     * @param {Object} options Nodics initialization options for the active module hierarchy.
     * @returns {Promise<boolean>} Resolves when post-initialization is complete.
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Creates Nodics request context and starts the configured request handler pipeline.
     *
     * @param {Object} request Express request.
     * @param {Object} response Express response.
     * @param {Object} routerDef Effective Nodics router definition.
     * @returns {Promise<*>|*} Configured response completion or an early binding failure.
     * @sideEffects Generates request id, copies HTTP request metadata, starts pipeline, and writes HTTP response through handler.
     * @throws Pipeline errors are handled by the configured response handler.
     */
    startRequestHandler: function (request, response, routerDef) {
        let input = {
            requestId: UTILS.generateUniqueCode(),
            parentRequestId: request.get('requestId'),
            router: routerDef,
            httpRequest: request,
            httpResponse: response,
            protocal: request.protocol,
            host: request.hostname,
            originalUrl: request.originalUrl,
            secured: routerDef.secured,
            moduleName: routerDef.moduleName,
            special: (routerDef.controller) ? false : true,
            method: request.method,
            body: request.body || {}
        };
        SERVICE.DefaultLoggerService.inheritRequestPrivacy(input, request);
        if (response && typeof response.setHeader === 'function') {
            response.setHeader('X-Request-Id', input.requestId);
            response.setHeader('X-Correlation-Id', input.parentRequestId || input.requestId);
        }
        const handlers = CONFIG.get('responseHandler') || {};
        const handler = SERVICE[handlers[routerDef.responseHandler || 'jsonResponseHandler']];
        if (typeof handler?.handleSuccess !== 'function' || typeof handler?.handleError !== 'function') {
            return SERVICE.DefaultRouterOperationService.sendRouterError(request, response, routerDef, { code: 'ERR_SYS_00000' });
        }
        // Only the secured pipeline supplies authData; the Express transport itself carries no proof.
        const authenticated = () => input.secured === true && typeof input.authData?.tenant === 'string' &&
            input.authData.tenant === input.tenant && Boolean(input.authData.entCode);
        return SERVICE.DefaultPipelineService.start('requestHandlerPipeline', input, {})
            .then(success => handler.handleSuccess(request, response, success, routerDef, authenticated()))
            .catch(error => {
                if (!response.headersSent) return handler.handleError(request, response, error, authenticated());
            });
    }
};
