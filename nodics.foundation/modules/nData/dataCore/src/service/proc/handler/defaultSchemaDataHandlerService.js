/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nData/dataCore/src/service/proc/handler/defaultSchemaDataHandlerService
 * @description Implements nData default schema data handler service business behavior and extension logic.
 * @layer service
 * @owner dataCore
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
        this.LOG.debug('Validating request to process schema data handler');
        if (!Array.isArray(request.models)) {
            process.error(request, response, new CLASSES.DataError('ERR_DATA_00003', 'Invalid data object to process'));
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**

     * Executes apply processors behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    applyProcessors: function (request, response, process) {
        this.LOG.debug('Applying schema processors in models');
        if (request.header && request.header.options && request.header.options.processors) {
            SERVICE.DefaultProcessorHandlerService.executeProcessors([].concat(request.header.options.processors), {
                tenant: request.tenant,
                moduleName: request.moduleName,
                header: request.header,
                models: request.models,
            }, {}).then(success => {
                process.nextSuccess(request, response);
            }).catch(error => {
                process.error(request, response, new CLASSES.DataError(error, 'pre processors execution error', 'ERR_DATA_00009'));
            });
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**

     * Executes apply interceptors behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    applyInterceptors: function (request, response, process) {
        this.LOG.debug('Applying interceptors in models');
        let schemaName = request.header.options.schemaName;
        let interceptors = SERVICE.DefaultDataConfigurationService.getImportInterceptors(schemaName);
        if (interceptors && interceptors.import && interceptors.import.length > 0) {
            SERVICE.DefaultInterceptorService.executeInterceptors([].concat(interceptors.import), request, response).then(success => {
                process.nextSuccess(request, response);
            }).catch(error => {
                process.error(request, response, new CLASSES.DataImportError(error, 'Failed import interceptors execution', 'ERR_DATA_00007'));
            });
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**

     * Executes apply validators behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    applyValidators: function (request, response, process) {
        this.LOG.debug('Applying validators in models');
        let schemaName = request.header.options.schemaName;
        let interceptors = SERVICE.DefaultDataConfigurationService.getImportValidators(request.tenant, schemaName);
        if (interceptors && interceptors.import && interceptors.import.length > 0) {
            SERVICE.DefaultValidatorService.executeValidators([].concat(interceptors.import), request, response).then(success => {
                process.nextSuccess(request, response);
            }).catch(error => {
                process.error(request, response, new CLASSES.DataImportError(error, 'Failed import validators execution', 'ERR_DATA_00007'));
            });
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**

     * Processes schema pipeline behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    executeSchemaPipeline: function (request, response, process) {
        this.LOG.debug('Checking target process to handle request');
        let processPipeline = 'defaultImportDataFilterPipeline';
        if (request.header.options && request.header.options.processPipeline) {
            processPipeline = request.header.options.processPipeline;
        }
        SERVICE.DefaultPipelineService.start(processPipeline, {
            header: request.header,
            models: request.models,
            outputPath: request.outputPath
        }, {}).then(success => {
            process.nextSuccess(request, response);
        }).catch(error => {
            process.error(request, response, new CLASSES.DataImportError(error, 'Failed executing data filter pileline', 'ERR_DATA_00000'));
        });
    },

    /**

     * Processes data behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    processData: function (request, response, process) {
        let _self = this;
        try {
            if (request.models && request.models.length > 0) {
                if (request.header.options.finalizeData) {
                    SERVICE.DefaultPipelineService.start('writeDataIntoFileInitializerPipeline', {
                        tenant: request.tenant,
                        moduleName: request.moduleName,
                        header: request.header,
                        models: request.models,
                        outputPath: request.outputPath,
                        importRun: request.importRun
                    }, {}).then(success => {
                        process.nextSuccess(request, response);
                    }).catch(error => {
                        process.error(request, response, error);
                    });
                } else {
                    _self.processModels(request, {
                        pendingModels: request.models
                    }).then(success => {
                        process.nextSuccess(request, response);
                    }).catch(error => {
                        process.error(request, response, error);
                    });
                }
            } else {
                _self.LOG.warn('None data found to import');
                process.nextSuccess(request, response);
            }
        } catch (error) {
            process.error(request, response, new CLASSES.DataImportError(error, 'No data to finalize or process', 'ERR_IMP_00007'));
        }
    },

    /**

     * Processes models behavior.

     *

     * @param {*} request Method input.

     * @param {*} options Method input.

     * @returns {*} Method result.

     */

    processModels: async function (request, options) {
        const diagnostics = SERVICE.DefaultImportDiagnosticsService;
        for (const model of options.pendingModels || []) {
            diagnostics?.increment(request, 'recordsDispatched', 1);
            try {
                await SERVICE.DefaultPipelineService.start('processModelImportPipeline', {
                    tenant: request.tenant,
                    authData: { userGroups: request.header.options.userGroups },
                    moduleName: request.moduleName,
                    header: request.header,
                    dataModel: model,
                    importRun: request.importRun,
                    sourceDataFile: request.sourceDataFile,
                    inputPath: request.inputPath
                }, {});
            } catch (error) {
                const header = request.header?.options;
                diagnostics?.addFailure(request, {
                    tenant: request.tenant,
                    owningModule: header?.owningModule,
                    targetModule: header?.moduleName,
                    headerName: header?.dataFilePrefix || header?.schemaName || header?.indexName,
                    schemaName: header?.schemaName,
                    indexName: header?.indexName,
                    operation: header?.operation,
                    error
                });
                throw error;
            }
            diagnostics?.increment(request, 'recordsSucceeded', 1);
        }
        return true;
    }
};
