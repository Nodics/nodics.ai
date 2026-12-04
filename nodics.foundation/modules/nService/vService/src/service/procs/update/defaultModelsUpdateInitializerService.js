/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module service/vService/procs/update/DefaultModelsUpdateInitializerService
 * @description Version-aware override for the generated update pipeline
 * execution step. It delegates to versioned update behavior when the schema
 * model is marked `versioned`.
 * @layer service
 * @owner vService
 * @override Project modules may override this service to customize versioned
 * update semantics while preserving the update pipeline request/response/process
 * contract.
 *
 * @property {Object} request.schemaModel Generated schema model wrapper.
 * @property {Object} request.schemaModel.versioned Enables versioned persistence.
 */
module.exports = {
    /** Selects versioned persistence after the base private-write checks. @param {Object} request Prepared generated update. @returns {string} Provider method. */
    resolveUpdateMethod: function (request) {
        return request.schemaModel.versioned
            ? 'updateVersionedItems'
            : 'updateItems';
    },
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
     * Executes update using versioned persistence when enabled.
     *
     * @param {Object} request Nodics update request.
     * @param {Object} response Pipeline response accumulator.
     * @param {Object} process Pipeline process controller.
     * @returns {Promise<*>} Pipeline completion.
     */
    executeQuery: async function (request, response, process) {
        this.LOG.debug('Executing update query');
        let result;
        try {
            result = await this.persistUpdates(request);
        } catch (error) {
            const logger = SERVICE.DefaultLoggerService;
            const privateRequest = !logger?.isSensitiveRequest || logger.isSensitiveRequest(request);
            this.LOG.error(privateRequest ? 'ERR_UPD_00000' : error);
            return process.error(request, response, {
                success: false,
                code: 'ERR_UPD_00000',
                error: error,
            });
        }
        response.success = {
            success: true,
            code: 'SUC_UPD_00000',
            result: result,
        };
        return process.nextSuccess(request, response);
    },
};
