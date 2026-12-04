/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');

/**
 * @module nodics.foundation/modules/nDynamo/src/service/interceptors/defaultSchemaConfigurationSaveInterceptorService
 * @description Implements nDynamo default schema configuration save interceptor service business behavior and extension logic.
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


     * Validates if module active rules.


     *


     * @param {*} request Method input.


     * @param {*} response Method input.


     * @returns {*} Method result.


     */


    checkIfModuleActive: function (request, response) {
        return new Promise((resolve, reject) => {
            let moduleName = request.model.moduleName;
            if (NODICS.isModuleActive(moduleName)) {
                resolve(true);
            } else {
                reject(new CLASSES.NodicsError('ERR_SYS_00001', 'Invalid moduleName, it should not be null or inactive'));
            }
        });
    },

    /**
     * Verifies the effective group map after nDatabase applies the schema and tenant defaults.
     * @param {Object} request Generated save request containing the schema authoring record.
     * @returns {Promise<boolean>} Resolves when the access map is valid.
     */
    assignDefaultAccessGroup: async function (request) {
        if (!_.isPlainObject(request.model.accessGroups))
            throw new CLASSES.NodicsError('ERR_SYS_00001', 'Runtime schema access groups must be a map');
        return true;
    },

    /**
     * Validates transaction metadata through the nDatabase schema authority.
     *
     * @param {Object} request Runtime schema save request.
     * @param {Object} response Pipeline response.
     * @returns {Promise<boolean>} Resolves when transaction metadata is safe.
     */
    validateTransactionConfiguration: function (request, response) {
        return new Promise((resolve, reject) => {
            try {
                SERVICE.DefaultDatabaseSchemaHandlerService.validateTransactionConfiguration({
                    moduleName: request.model.moduleName,
                    schemaName: request.model.code,
                    schema: request.model
                });
                resolve(true);
            } catch (error) {
                reject(error);
            }
        });
    }
};
