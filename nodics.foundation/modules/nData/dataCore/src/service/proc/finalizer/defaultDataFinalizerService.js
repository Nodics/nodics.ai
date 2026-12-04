/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nData/dataCore/src/service/proc/finalizer/defaultDataFinalizerService
 * @description Implements nData default data finalizer service business behavior and extension logic.
 * @layer service
 * @owner dataCore
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
const dataWorkspace = require('../../../utils/utils');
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
        if (!request.inputPath) {
            process.error(request, response, new CLASSES.DataError('ERR_DATA_00003', 'Invalid source path object'));
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**

     * Runs pre-processing logic for pare file type.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    prepareFileType: function (request, response, process) {
        process.nextSuccess(request, response);
    },

    /**

     * Executes redirect to file type process behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    redirectToFileTypeProcess: async function (request, response, process) {
        try {
            const selected = dataWorkspace.importFilePipeline(request.inputPath.fileType);
            if (!selected) throw new CLASSES.DataError('ERR_DATA_00003', 'Could not find file type process for type: ' + request.inputPath.fileType);
            await SERVICE.DefaultPipelineService.start(selected, request, {});
        } catch (error) {
            return process.error(request, response, error);
        }
        return process.nextSuccess(request, response);
    },

    /**

     * Processes sucess end behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    handleSucessEnd: async function (request, response, process) {
        if (request.inputPath.importType !== 'system') {
            try {
                await SERVICE.DefaultFileHandlerService.moveFile(request.files, request.inputPath.successPath + '/data');
            } catch {
                response.error = new CLASSES.DataError('ERR_DATA_00003', 'Completed import data archive could not be confirmed');
                return SERVICE.DefaultPipelineService.handleErrorEnd(request, response, process);
            }
        }
        return SERVICE.DefaultPipelineService.handleSucessEnd(request, response, process);
    },

    /**

     * Processes error end behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    handleErrorEnd: async function (request, response, process) {
        try {
            if (request.inputPath && request.inputPath.importType !== 'system' && request.files?.length)
                await SERVICE.DefaultFileHandlerService.moveFile(request.files, request.inputPath.errorPath + '/data');
        } catch {
            this.LOG.error('Failed import data archive could not be confirmed');
        }
        return SERVICE.DefaultPipelineService.handleErrorEnd(request, response, process);
    }
};