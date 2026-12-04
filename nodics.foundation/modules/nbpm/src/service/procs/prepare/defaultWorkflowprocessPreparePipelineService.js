/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */


/**
 * @module nodics.foundation/modules/nbpm/src/service/procs/prepare/defaultWorkflowprocessPreparePipelineService
 * @description Implements nbpm default workflowprocess prepare pipeline service business behavior and extension logic.
 * @layer service
 * @owner bpm
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
const { isCompleteGeneratedFind } = require('../../../../../nDatabase/database/src/utils/utils');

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
        this.LOG.debug('Validating input for workflow item assigned process');
        if (!request.tenant) {
            process.error(request, response, new CLASSES.WorkflowError('Invalid tenant value'));
        } else if (!request.data || !request.data.carrier || !request.data.carrier.sourceDetail || UTILS.isBlank(request.data.carrier.sourceDetail)) {
            process.error(request, response, new CLASSES.WorkflowError('Invalid event data value'));
        } else if (request.data.carrier.type === ENUMS.WorkflowCarrierType.FIXED.key && (!request.data.carrier.items || request.data.carrier.items.length <= 0)) {
            process.error(request, response, new CLASSES.WorkflowError('Invalid data, fix carrier without item is invalid'));
        } else if (!request.event) {
            process.error(request, response, new CLASSES.WorkflowError('Invalid event value'));
        } else {
            process.nextSuccess(request, response);
        }
    },
    /**
     * Validates operation rules.
     *
     * @param {*} request Method input.
     * @param {*} response Method input.
     * @param {*} process Method input.
     * @returns {*} Method result.
     */
    checkOperation: function (request, response, process) {
        this.LOG.debug('Validating input for workflow item assigned process');
        let sourceDetail = request.data.carrier.sourceDetail;
        if (!sourceDetail.schemaName && !sourceDetail.indexName) {
            process.error(request, response, new CLASSES.WorkflowError('Invalid internal item sourceDetail, schemaName and indexName both can not be null'));
        } else {
            if (sourceDetail.schemaName) {
                response.targetNode = 'schemaOperation';
            } else {
                response.targetNode = 'searchOperation';
            }
            process.nextSuccess(request, response);
        }
    },
    /**
     * Retrieves schema service information.
     *
     * @param {*} request Method input.
     * @param {*} response Method input.
     * @param {*} process Method input.
     * @returns {*} Method result.
     */
    loadSchemaService: function (request, response, process) {
        this.LOG.debug('Validating input for workflow item assigned process');
        let sourceDetail = request.data.carrier.sourceDetail;
        request.schemaService = SERVICE['Default' + sourceDetail.schemaName.toUpperCaseFirstChar() + 'Service'];
        if (request.schemaService) {
            process.nextSuccess(request, response);
        } else {
            process.error(request, response, new CLASSES.WorkflowError('Invalid schemaName, could not found any service'));
        }
    },

    /**

     * Retrieves schema model information.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    loadSchemaModel: async function (request, response, process) {
        const items = request.data.carrier.items || [];
        if (!items.length) return process.nextSuccess(request, response);
        const codes = items.map(item => item?.originalCode || item?.code);
        const pageSize = CONFIG.get('defaultPageSize');
        if (codes.some(code => typeof code !== 'string' || !code) || new Set(codes).size !== codes.length ||
            !Number.isSafeInteger(pageSize) || pageSize < 1) {
            return process.error(request, response, new CLASSES.WorkflowError('Invalid workflow carrier selection'));
        }
        const models = [];
        try {
            for (let offset = 0; offset < codes.length; offset += pageSize) {
                const selected = codes.slice(offset, offset + pageSize);
                const receipt = await request.schemaService.get({
                    tenant: request.tenant, authData: request.authData, options: { skipItemCache: true },
                    searchOptions: { pageNumber: 1, pageSize: selected.length, projection: { _id: 0 } },
                    query: { code: { $in: selected } }
                });
                if (!isCompleteGeneratedFind(receipt, selected.length) || receipt.result.length !== selected.length ||
                    receipt.result.some(row => !selected.includes(row.code) || (row.tenant !== undefined && row.tenant !== request.tenant))) {
                    throw new CLASSES.WorkflowError('Incomplete original workflow carrier records');
                }
                models.push(...receipt.result);
            }
        } catch (error) {
            return process.error(request, response, new CLASSES.WorkflowError(error, 'Could not load the original workflow carrier records'));
        }
        request.schemaModels = models;
        return process.nextSuccess(request, response);
    },
    /**
     * Retrieves search service information.
     *
     * @param {*} request Method input.
     * @param {*} response Method input.
     * @param {*} process Method input.
     * @returns {*} Method result.
     */
    loadSearchService: function (request, response, process) {
        this.LOG.debug('Validating input for workflow item assigned process');
        process.error(request, response, new CLASSES.WorkflowError('Not yet implemented this functionality loadSearchService: DefaultWorkflowProcessPreparePipelineService'));
        // request.searchService = SERVICE['Default' + itemDetail.indexName.toUpperCaseFirstChar() + 'Service'];
        // if (request.searchService) {
        //     process.nextSuccess(request, response);
        // } else {
        //     process.error(request, response, new CLASSES.WorkflowError('Invalid indexName, could not found any service'));
        // }
    },
    /**
     * Retrieves search model information.
     *
     * @param {*} request Method input.
     * @param {*} response Method input.
     * @param {*} process Method input.
     * @returns {*} Method result.
     */
    loadSearchModel: function (request, response, process) {
        this.LOG.debug('Loading search item for triggered workflow');
        process.error(request, response, new CLASSES.WorkflowError('Not yet implemented this functionality loadSearchModel: DefaultWorkflowProcessPreparePipelineService'));
        // request.searchService.doGet({
        //     tenant: request.tenant,
        //     query: {
        //         code: request.data.originalCode
        //     }
        // }).then(success => {
        //     if (success.result && success.result.length > 0) {
        //         request.schemaModel = success.result[0];
        //     } else {
        //         process.error(request, response, new CLASSES.WorkflowError('Search item not found for code: ' + request.data.originalCode));
        //     }
        // }).catch(error => {
        //     process.error(request, response, new CLASSES.WorkflowError(error, 'Could not load item for the workflow: ' + request.data.originalCode));
        // });
    },
    /**
     * Validates response rules.
     *
     * @param {*} request Method input.
     * @param {*} response Method input.
     * @param {*} process Method input.
     * @returns {*} Method result.
     */
    validateresponse: function (request, response, process) {
        this.LOG.debug('Validating loaded response, number of models');
        const items = request.data.carrier.items || [];
        if (items.length) {
            const expected = new Set(items.map(item => item.originalCode || item.code));
            const models = request.schemaModels || [];
            const loaded = new Set(models.map(model => model.code));
            if (expected.size !== items.length || models.length !== items.length ||
                loaded.size !== expected.size || [...expected].some(code => !code || !loaded.has(code))) {
                return process.error(request, response, new CLASSES.WorkflowError('Carrier items do not match the loaded schema items'));
            }
        }
        process.nextSuccess(request, response);
    }
};