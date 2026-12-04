/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */


const _ = require('lodash');

/**
 * @module nodics.foundation/modules/nDynamo/src/service/pipeline/defaultSchemaUpdatedPipelineService
 * @description Implements nDynamo default schema updated pipeline service business behavior and extension logic.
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
        this.LOG.debug('Validating schema update request');
        if (!request.schemaCode) {
            process.error(request, response, new CLASSES.NodicsError('ERR_SYS_00000', 'Schema Name can not be null or empty'));
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**

     * Retrieves schema information.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    retrieveSchema: function (request, response, process) {
        this.LOG.debug('Fetching updated schema configuration: ' + request.schemaCode);
        SERVICE.DefaultSchemaConfigurationService.readActivationSource(request, request.schemaCode).then(definition => {
            if (request.expectedRuntimeSchema && !_.isEqual(request.expectedRuntimeSchema, definition)) {
                throw new CLASSES.NodicsError('ERR_SYS_00002', 'Schema configuration changed after activation policy evaluation');
            }
            request.runtimeSchema = definition;
            return process.nextSuccess(request, response);
        }).catch(error => {
            this.LOG.error('Unable to resolve the reviewed schema configuration: ' + request.schemaCode);
            return process.error(request, response, error);
        });
    },

    /**

     * Executes redirect request behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    redirectRequest: function (request, response, process) {
        this.LOG.debug('Validating request for schema : ' + request.runtimeSchema.code);
        if (request.runtimeSchema.active === false) {
            response.targetNode = 'schemaDeActivated';
        } else {
            response.targetNode = 'schemaActivated';
        }
        process.nextSuccess(request, response);
    }
};
