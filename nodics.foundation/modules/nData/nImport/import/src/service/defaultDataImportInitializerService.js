/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');

/**
 * @module nodics.foundation/modules/nData/nImport/import/src/service/defaultDataImportInitializerService
 * @description Implements nData default data import initializer service business behavior and extension logic.
 * @layer service
 * @owner import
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

     * Validates request rules.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    validateRequest: function (request, response, process) {
        this.LOG.debug('Validating request');
        if (!request.data.headers) {
            process.error(request, response, new CLASSES.DataImportError('ERR_IMP_00003', 'Please validate request. Mandate property headers not have valid value'));
        } else if (!request.inputPath) {
            process.error(request, response, new CLASSES.DataImportError('ERR_IMP_00003', 'Please validate request. Mandate property inputPath not have valid value'));
        } else if (!request.outputPath) {
            process.error(request, response, new CLASSES.DataImportError('ERR_IMP_00003', 'Please validate request. Mandate property outputPath not have valid value'));
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**

     * Processes data headers behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    processDataHeaders: async function (request, response, process) {
        try {
            const pendingHeaders = Object.keys(request.data?.headers || {});
            if (pendingHeaders.length) await this.processHeaders(request, response, { pendingHeaders });
        } catch (error) {
            return process.error(request, response, error);
        }
        return process.nextSuccess(request, response);
    },

    /**

     * Processes headers behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} options Method input.

     * @returns {*} Method result.

     */

    processHeaders: async function (request, response, options) {
        const headers = request.data.headers;
        while (options.pendingHeaders?.length) {
            const headerName = options.pendingHeaders.shift();
            const header = headers[headerName];
            this.LOG.debug('Processing header: ' + headerName);
            await SERVICE.DefaultPipelineService.start('headerProcessPipeline', {
                tenant: request.tenant, moduleName: request.moduleName, importRun: request.importRun,
                header, headerName, outputPath: _.merge({}, request.outputPath), inputPath: _.merge({}, request.inputPath)
            }, {});
            if (request.inputPath.importType && request.inputPath.importType !== 'system') {
                header.options.done = true;
                const { fileName, filePath } = header.options;
                if (filePath && Object.values(headers).every(item => item.options.fileName !== fileName || item.options.done)) {
                    try {
                        await SERVICE.DefaultFileHandlerService.moveFile([filePath], request.inputPath.successPath + '/headers');
                    } catch {
                        throw new CLASSES.DataImportError('ERR_IMP_00003', 'Completed import header archive could not be confirmed');
                    }
                }
            }
        }
        return true;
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
            if (request.inputPath?.importType && request.inputPath.importType !== 'system') {
                const files = Object.values(request.data?.headers || {})
                    .filter(header => !header.options.done && header.options.filePath)
                    .map(header => header.options.filePath);
                if (files.length) await SERVICE.DefaultFileHandlerService.moveFile([...new Set(files)], request.inputPath.errorPath + '/headers');
            }
        } catch {
            this.LOG.error('Failed import header archive could not be confirmed');
        }
        return SERVICE.DefaultPipelineService.handleErrorEnd(request, response, process);
    }
};
