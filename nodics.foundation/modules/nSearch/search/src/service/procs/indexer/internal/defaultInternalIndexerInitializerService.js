/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');
const { isAcknowledgedGeneratedFind } = require('../../../../../../../nDatabase/database/src/utils/utils');
var sizeof = require('object-sizeof');
const fse = require('fs-extra');

/**
 * @module nodics.foundation/modules/nSearch/search/src/service/procs/indexer/internal/defaultInternalIndexerInitializerService
 * @description Implements nSearch default internal indexer initializer service business behavior and extension logic.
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
        this.LOG.debug('Validating internal indexer request');
        process.nextSuccess(request, response);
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
        request.inputPath = {};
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
            errorPath: request.target.errorPath,
            fileName: request.target.indexName + 'IndexData',
            version: 0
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
     * Builds query data.
     *
     * @param {*} request Method input.
     * @param {*} response Method input.
     * @param {*} process Method input.
     * @returns {*} Method result.
     */
    buildQuery: function (request, response, process) {
        let indexerConfig = request.header.local.indexerConfig;
        let query = _.merge({}, indexerConfig.schema.query || {});
        let queryOptions = _.merge({}, indexerConfig.schema.queryOptions ?? indexerConfig.schema.options ?? {});
        queryOptions.projection = _.merge({ _id: 0 }, queryOptions.projection || {});
        if (indexerConfig.incremental && indexerConfig.lastSuccessTime) {
            query = _.merge(query, {
                updated: {
                    $gte: indexerConfig.lastSuccessTime
                }
            });
        }
        request.query = query;
        request.queryOptions = queryOptions;
        process.nextSuccess(request, response);
    },

    /**

     * Initializes fatch data behavior for the module runtime.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    initFatchData: function (request, response, process) {
        this.LOG.debug('Changing state of current indexer: ' + request.header.local.indexerConfig.code);
        this.fatchData(request, {
            queryOptions: request.queryOptions,
            query: request.query,
            readBytes: 0,
            readBufferSize: (request.options && request.options.readBufferSize && request.options.readBufferSize > 0) ? request.options.readBufferSize : CONFIG.get('data', request.tenant).readBufferSize,
            pageNumber: 1,
            finalData: [],
        }).then(success => {
            response.success = 'Succesfully indexed data';
            process.nextSuccess(request, response);
        }).catch(error => {
            process.error(request, response, error);
        });
    },

    /**

     * Executes fatch data behavior.

     *

     * @param {*} request Method input.

     * @param {*} options Method input.

     * @returns {*} Method result.

     */

    fatchData: async function (request, options) {
        const { source, schemaService } = request.header.local;
        if (!NODICS.isModuleActive(source.moduleName) || typeof schemaService?.get !== 'function') {
            throw new CLASSES.SearchError('ERR_SRCH_00016', 'Indexing requires an active source schema owner');
        }
        const data = await schemaService.get({
            tenant: request.tenant,
            authData: request.authData,
            options: { skipItemCache: true },
            searchOptions: { ...options.queryOptions, pageNumber: options.pageNumber },
            query: options.query
        });
        return new Promise((resolve, reject) => this.processData(request, options, data, resolve, reject));
    },
    /**
     * Processes data behavior.
     *
     * @param {*} request Method input.
     * @param {*} options Method input.
     * @param {*} data Method input.
     * @param {*} resolve Method input.
     * @param {*} reject Method input.
     * @returns {*} Method result.
     */
    processData: function (request, options, data, resolve, reject) {
        let _self = this;
        try {
            const complete = data?.code === undefined ? data?.success === true : data.code === 'SUC_FIND_00000';
            if (!complete || !isAcknowledgedGeneratedFind(data) || !Array.isArray(data.result)) {
                throw new CLASSES.SearchError('Indexer source did not return a complete read');
            }
            const count = data.count ?? data.total ?? data.totalCount;
            const seen = (options.rowsRead || 0) + data.result.length;
            if ([data.count, data.total, data.totalCount].some(value => value !== undefined && value !== count) ||
                (options.pageNumber > 1 && count !== options.reportedCount) ||
                (count !== undefined && (!Number.isSafeInteger(count) || seen > count || (!data.result.length && seen !== count)))) {
                throw new CLASSES.SearchError('Indexer source did not return a complete read');
            }
            options.reportedCount = count;
            options.rowsRead = seen;
            if (data.result.length > 0) {
                options.readBytes = options.readBytes + sizeof(data.result);
                if (options.readBytes > options.readBufferSize && options.finalData.length > 0) {
                    if (request.outputPath) {
                        request.outputPath.version = request.outputPath.version + 1;
                    }
                    SERVICE.DefaultPipelineService.start('indexerDataHandlerPipeline', {
                        tenant: request.tenant,
                        moduleName: request.header?.options?.moduleName || request.moduleName,
                        header: request.header,
                        models: options.finalData,
                        inputPath: request.inputPath,
                        outputPath: request.outputPath
                    }, {}).then(success => {
                        options.finalData = data.result;
                        options.pageNumber = options.pageNumber + 1;
                        options.readBytes = sizeof(options.finalData);
                        _self.fatchData(request, options).then(success => {
                            resolve(true);
                        }).catch(error => {
                            reject(error);
                        });
                    }).catch(error => {
                        reject(error);
                    });
                } else {
                    options.finalData = options.finalData.concat(data.result);
                    options.pageNumber = options.pageNumber + 1;
                    _self.fatchData(request, options).then(success => {
                        resolve(true);
                    }).catch(error => {
                        reject(error);
                    });
                }
            } else {
                if (options.finalData && options.finalData.length > 0) {
                    if (request.outputPath) {
                        request.outputPath.version = request.outputPath.version + 1;
                    }
                    SERVICE.DefaultPipelineService.start('indexerDataHandlerPipeline', {
                        tenant: request.tenant,
                        moduleName: request.header?.options?.moduleName || request.moduleName,
                        header: request.header,
                        models: options.finalData,
                        inputPath: request.inputPath,
                        outputPath: request.outputPath
                    }, {}).then(success => {
                        resolve(success);
                    }).catch(error => {
                        reject(error);
                    });
                } else {
                    resolve(true);
                }
            }
        } catch (error) {
            reject(new CLASSES.SearchError(error));
        }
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
            process.error(request, response, new CLASSES.SearchError(error));
        }
    }
};
