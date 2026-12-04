/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nDynamo/src/service/pipeline/defaultSchemaDeActivatedPipelineService
 * @description Implements nDynamo default schema de activated pipeline service business behavior and extension logic.
 * @layer service
 * @owner dynamo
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

     * Validates schema rules.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    validateSchema: function (request, response, process) {
        this.LOG.debug('Validating request for schema : ' + request.runtimeSchema.code);
        process.nextSuccess(request, response);
    },

    /**

     * Executes deactivate raw schema behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    deactivateRawSchema: function (request, response, process) {
        try {
            if (request.expectedSchemaPreview) {
                SERVICE.DefaultRuntimeConfigurationPreviewService.assertCurrentSchemaPreview(request.runtimeSchema, request.expectedSchemaPreview);
            }
            request.affectedSchemas = SERVICE.DefaultDatabaseSchemaHandlerService.applyRuntimeSchema(request.runtimeSchema);
        } catch (error) {
            return process.error(request, response, error);
        }
        return process.nextSuccess(request, response);
    },

    /**

     * Removes or clears models information.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    removeModels: async function (request, response, process) {
        try {
            await SERVICE.DefaultDatabaseModelHandlerService.reconcileRuntimeSchemaModels(request.affectedSchemas);
        } catch (error) {
            return process.error(request, response, error);
        }
        return process.nextSuccess(request, response);
    },

    /**

     * Removes or clears search models information.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    removeSearchModels: async function (request, response, process) {
        try {
            if (NODICS.isModuleActive('search') && request.affectedSchemas.length) {
                await SERVICE.DefaultSearchModelHandlerService.reconcileRuntimeSchemaModels(request.affectedSchemas);
            }
        } catch (error) {
            return process.error(request, response, error);
        }
        return process.nextSuccess(request, response);
    },

    /** Restore the receiver bindings of surviving schemas using the same selection and denials as startup. */
    restoreRouters: function (request, response, process) {
        try {
            if (NODICS.isModuleActive('router')) {
                for (const { moduleName, schemaName } of request.affectedSchemas) {
                    SERVICE.DefaultRouterService.registerRuntimeSchemaRoutes(moduleName, schemaName);
                }
            }
        } catch (error) {
            return process.error(request, response, error);
        }
        return process.nextSuccess(request, response);
    }
};