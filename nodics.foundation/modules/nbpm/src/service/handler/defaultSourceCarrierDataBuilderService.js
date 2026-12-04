/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');

/**
 * @module nodics.foundation/modules/nbpm/src/service/handler/defaultSourceCarrierDataBuilderService
 * @description Implements nbpm default source carrier data builder service business behavior and extension logic.
 * @layer service
 * @owner bpm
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

     * Builds carrier data.

     *

     * @param {*} schemaDef Method input.

     * @param {*} model Method input.

     * @param {*} workflow Method input.

     * @returns {*} Method result.

     */

    buildCarrier: function (schemaDef, model, workflow, tenant = schemaDef.tenant) {
        const defaults = CONFIG.get('defaultWorkflowConfig', tenant).sourceBuilder.codeStrategy;
        const strategy = _.merge({}, defaults, workflow.sourceBuilder?.codeStrategy);
        const workflowPolicy = CONFIG.get('workflow', tenant);
        const codeGeneratorKey = strategy.name || 'DEFAULT';
        const codeGeneratorService = workflowPolicy.carrierCodeStrategy2Hnadler[codeGeneratorKey];
        if (!codeGeneratorService || !Object.hasOwn(workflowPolicy.carrierCodeStrategy2Hnadler, codeGeneratorKey)) {
            throw new Error('Invalid source builder configuration, check code strategy value');
        } else {
            return {
                code: SERVICE[codeGeneratorService].generateCarrierCode({
                    schemaDef, model, workflow, tenant, params: strategy.params
                }),
                sourceDetail: {
                    schemaName: schemaDef.schemaName,
                    moduleName: schemaDef.moduleName,
                },
                type: workflow.carrierType || workflowPolicy.defaultCarrierType,
                event: {
                    enabled: true,
                    isInternal: true
                }
            };
        }
    }
};