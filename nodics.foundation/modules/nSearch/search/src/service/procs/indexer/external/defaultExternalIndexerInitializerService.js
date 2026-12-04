/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');
const fse = require('fs-extra');
const path = require('node:path');

/**
 * @module nodics.foundation/modules/nSearch/search/src/service/procs/indexer/external/defaultExternalIndexerInitializerService
 * @description Implements nSearch default external indexer initializer service business behavior and extension logic.
 * @layer service
 * @owner search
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
        this.LOG.debug('Validating external indexer request');
        const sourcePath = request.source?.dataPath ?? request.source?.rootPath;
        if (typeof sourcePath !== 'string' || !sourcePath.trim()) {
            process.error(request, response, new CLASSES.SearchError('ERR_SRCH_00003', 'Invalid data file to locate data'));
        } else if (!request.target) {
            process.error(request, response, new CLASSES.SearchError('ERR_SRCH_00003', 'Invalid index definition information'));
        } else {
            process.nextSuccess(request, response);
        }
    },
    /**
     * Runs pre-processing logic for pare header.
     *
     * @param {*} request Method input.
     * @param {*} response Method input.
     * @param {*} process Method input.
     * @returns {*} Method result.
     */
    prepareHeader: function (request, response, process) {
        this.LOG.debug('Building options for internal indexer');
        request.header = {
            options: {
                indexName: request.target.indexName,
                typeName: request.target.typeName,
                operation: SERVICE.DefaultIndexerService.targetOperation(request.indexerConfig.target, request.tenant),
                tenants: [request.tenant],
                moduleName: request.target.moduleName || request.moduleName,
                dataHandler: 'indexerDataHandlerPipeline',
                userGroups: request.authData ? request.authData.userGroups : []
            },
            local: {
                indexerConfig: request.indexerConfig,
                schemaModel: request.schemaModel,
                schemaService: request.schemaService,
                source: request.source,
                target: request.target,
                searchModel: request.searchModel,
                searchService: request.searchService
            }
        };
        if (request.header.local.indexerConfig.finalizeData === undefined) {
            request.header.options.finalizeData = true;
        } else {
            request.header.options.finalizeData = request.header.local.indexerConfig.finalizeData;
        }
        process.nextSuccess(request, response);
    },

    /**

     * Runs pre-processing logic for pare input path.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    prepareInputPath: function (request, response, process) {
        this.LOG.debug('Preparing input data path');
        const rootPath = request.source.rootPath || path.dirname(request.source.dataPath);
        const dataPath = request.source.dataPath || path.join(rootPath, request.target.indexName);
        try {
            if (!fse.statSync(dataPath).isDirectory()) throw new Error();
        } catch {
            return process.error(request, response, new CLASSES.SearchError('ERR_SRCH_00003', 'Index source directory is unavailable'));
        }
        request.inputPath = {
            rootPath, dataPath,
            successPath: request.source.successPath || path.join(rootPath, 'success'),
            errorPath: request.source.errorPath || path.join(rootPath, 'error')
        };
        process.nextSuccess(request, response);
    },

    /**

     * Runs pre-processing logic for pare output path.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    prepareOutputPath: function (request, response, process) {
        this.LOG.debug('Preparing output file path');
        request.outputPath = {
            rootPath: request.target.rootPath,
            dataPath: request.target.dataPath,
            successPath: request.target.successPath,
            errorPath: request.target.errorPath
        };
        process.nextSuccess(request, response);
    },

    /**

     * Executes flush output folder behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    flushOutputFolder: function (request, response, process) {
        if (request.header.options.finalizeData) {
            try {
                const source = fse.realpathSync(request.inputPath.dataPath);
                const destination = path.resolve(request.outputPath.dataPath);
                let ancestor = destination;
                while (!fse.existsSync(ancestor) && ancestor !== path.dirname(ancestor)) ancestor = path.dirname(ancestor);
                const output = path.resolve(fse.realpathSync(ancestor), path.relative(ancestor, destination));
                const relative = [path.relative(source, output), path.relative(output, source)];
                if (relative.some(part => !part || (part !== '..' && !part.startsWith('..' + path.sep) && !path.isAbsolute(part)))) {
                    return process.error(request, response, new CLASSES.SearchError('ERR_SRCH_00003',
                        'Index source and output directories must be separate'));
                }
            } catch (error) {
                return process.error(request, response, error);
            }
            this.LOG.debug('Cleaning output directory : ' + request.outputPath.dataPath);
            fse.remove(request.outputPath.dataPath).then(() => {
                process.nextSuccess(request, response);
            }).catch(error => {
                process.error(request, response, error);
            });
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**

     * Retrieves data file list information.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    loadDataFileList: function (request, response, process) {
        this.LOG.debug('Loading list of files from Path to be imported: ' + request.inputPath.dataPath);
        if (request.header) {
            let dataFiles = {};
            let fileList = {};
            let filePrefix = request.header.options.dataFilePrefix;
            SERVICE.DefaultImportUtilityService.getAllFrefixFiles(request.inputPath.dataPath, fileList, filePrefix);
            _.each(fileList, (dataFile, name) => {
                if (dataFiles[name]) {
                    dataFiles[name].push(dataFile);
                } else {
                    dataFiles[name] = [dataFile];
                }
            });
            request.header.dataFiles = dataFiles;
            process.nextSuccess(request, response);
        } else {
            this.LOG.debug('Could not found any header to import local data');
            process.nextSuccess(request, response);
        }
    },

    /**

     * Retrieves file type information.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    resolveFileType: function (request, response, process) {
        this.LOG.debug('Resolving file type');
        if (request.header && request.header.dataFiles && !UTILS.isBlank(request.header.dataFiles)) {
            let dataFiles = {};
            _.each(request.header.dataFiles, (list, name) => {
                let fileType = list[0].substring(list[0].lastIndexOf('.') + 1, list[0].length);
                dataFiles[name] = {
                    type: fileType,
                    list: list,
                    processedRecords: []
                };
            });
            request.header.dataFiles = dataFiles;
        } else {
            this.LOG.warn('Cound not found any data to index');
        }
        process.nextSuccess(request, response);
    },

    /**

     * Processes process behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    triggerProcess: function (request, response, process) {
        this.LOG.debug('Starting process to read index data');
        let indexerConfig = request.header.local.indexerConfig;
        const importRequest = { ...request, data: { headers: {
            [indexerConfig.target.indexName + 'DataHeader']: request.header
        } } };
        delete importRequest.header;
        delete importRequest.dataFiles;
        SERVICE.DefaultPipelineService.start('dataImportInitializerPipeline', importRequest, {}).then(success => {
            process.nextSuccess(request, response);
        }).catch(error => {
            process.error(request, response, error);
        });
    },

    /**

     * Executes import finalize data behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    importFinalizeData: function (request, response, process) {
        try {
            if (request.header.options.finalizeData) {
                SERVICE.DefaultImportService.processImportData({
                    tenant: request.tenant,
                    inputPath: {
                        rootPath: request.outputPath.rootPath,
                        dataPath: request.outputPath.dataPath,
                        successPath: request.outputPath.successPath,
                        errorPath: request.outputPath.errorPath
                    }
                }).then(success => {
                    process.nextSuccess(request, response);
                }).catch(error => {
                    process.error(request, response, error);
                });
            } else {
                process.nextSuccess(request, response);
            }
        } catch (error) {
            process.error(request, response, error);
        }
    }
};