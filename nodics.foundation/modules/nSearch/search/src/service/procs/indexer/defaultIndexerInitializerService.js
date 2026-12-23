/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */


/**
 * @module nodics.foundation/modules/nSearch/search/src/service/procs/indexer/defaultIndexerInitializerService
 * @description Implements nSearch default indexer initializer service business behavior and extension logic.
 * @layer service
 * @owner search
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
const { isConfirmedGeneratedRevisionUpdate } = require('../../../../../../nDatabase/database/src/utils/utils');
const { randomUUID } = require('node:crypto');
const path = require('node:path');
const searchDefaults = require('../../../../config/properties').search;
const { resolveRuntimeDirectory } = require('../../../../../../nConfig/src/utils/utils');
const dataWorkspace = require('../../../../../../nData/dataCore/src/utils/utils');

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
        this.LOG.debug('Validating indexer request');
        if (!request.indexerConfig) {
            process.error(request, response, new CLASSES.SearchError('ERR_SRCH_00003', 'Invalid indexer configuration found'));
        } else if (request.indexerConfig.state === ENUMS.IndexerState.RUNNING.key) {
            process.error(request, response, new CLASSES.SearchError('ERR_SRCH_00003', 'Currently indexer: ' + request.indexerConfig.code + ' is on RUNNING state'));
        } else if (!request.moduleName) {
            process.error(request, response, new CLASSES.SearchError('ERR_SRCH_00003', 'Invalid module name'));

        } else {
            process.nextSuccess(request, response);
        }
    },

    /**

     * Executes change indexer state behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    changeIndexerState: async function (request, response, process) {
        try {
            const current = request.indexerConfig;
            if (current.state === ENUMS.IndexerState.RUNNING.key) throw new CLASSES.SearchError('ERR_SRCH_00014');
            const observed = { state: current.state ?? { $exists: false } };
            if (current.updated !== undefined) observed.updated = current.updated;
            await this.updateState(request, observed, { state: ENUMS.IndexerState.RUNNING.key, startTime: new Date() });
        } catch (error) {
            return process.error(request, response, new CLASSES.SearchError(error, null, 'ERR_SRCH_00014'));
        }
        return process.nextSuccess(request, response);
    },

    /** Updates only the original tenant's observed indexer run and retains its checkpoint after acknowledgement. */
    updateState: async function (request, observed, changes) {
        const current = request.indexerConfig;
        const query = { code: current.code, ...observed };
        if (current._id !== undefined) query._id = current._id;
        const result = await SERVICE.DefaultIndexerService.update({
            tenant: request.tenant,
            query,
            model: { $set: changes },
            options: { upsert: false, returnModified: false }
        });
        if (!isConfirmedGeneratedRevisionUpdate(result)) throw new CLASSES.SearchError('ERR_SRCH_00014');
        Object.assign(current, changes);
    },

    /**
     * Keeps overlapping file-based runs separate, including runs for the same index.
     * Explicit absolute destinations retain their owner-selected mount. Relative ones use the runtime storage root.
     * @param {Object} target Admitted indexer target.
     * @param {string} indexName Exact registered index.
     * @returns {Object} Paths for this run. Only the file writer creates output.
     */
    indexOutputPaths: function (target, indexName) {
        if (!dataWorkspace.isImportRunDirectoryName(indexName)) throw new Error('Invalid Search output name');
        const directory = global.CONFIG?.get?.('search')?.storage?.directory;
        const base = resolveRuntimeDirectory(target.tempRootPath ||
            (directory === undefined ? searchDefaults.storage.directory : directory));
        const rootPath = path.join(base, randomUUID());
        return {
            rootPath,
            dataPath: path.join(rootPath, indexName),
            successPath: target.successPath ? resolveRuntimeDirectory(target.successPath) : path.join(rootPath, 'success'),
            errorPath: target.errorPath ? resolveRuntimeDirectory(target.errorPath) : path.join(rootPath, 'error')
        };
    },

    /**

     * Builds options data.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    buildOptions: function (request, response, process) {
        this.LOG.debug('Building options for indexer');
        let error = null;
        try {
            let indexerConfig = request.indexerConfig;
            if (indexerConfig.schema && !UTILS.isBlank(indexerConfig.schema)) {
                request.source = {
                    schemaName: indexerConfig.schema.name,
                    moduleName: indexerConfig.schema.moduleName || request.moduleName,
                    tenant: request.tenant
                };
                if (!NODICS.isModuleActive(request.source.moduleName)) {
                    throw new CLASSES.SearchError('Indexing requires an active source schema owner');
                }
                request.schemaModel = NODICS.getModels(request.source.moduleName, request.source.tenant)[request.source.schemaName.toUpperCaseFirstChar() + 'Model'];
                if (!request.schemaModel) {
                    throw new CLASSES.SearchError('Invalid schema name: ' + request.source.schemaName + ' within indexer configuration');
                }
                request.schemaService = SERVICE['Default' + request.source.schemaName.toUpperCaseFirstChar() + 'Service'];
                if (!request.schemaService) {
                    throw new CLASSES.SearchError('Invalid schema service name: ' + request.source.schemaName + ' within indexer configuration');
                }
            } else if (indexerConfig.path && !UTILS.isBlank(indexerConfig.path)) {
                request.source = {
                    rootPath: indexerConfig.path.rootPath,
                    successPath: indexerConfig.path.successPath,
                    errorPath: indexerConfig.path.errorPath
                };
            }
            if (indexerConfig.target) {
                request.searchModel = SERVICE.DefaultIndexerService.targetModel(request, indexerConfig.target);
                request.target = {
                    indexName: indexerConfig.target.indexName || request.indexName,
                    typeName: indexerConfig.target.typeName || indexerConfig.target.indexName || request.indexName,
                    moduleName: request.searchModel.moduleName
                };
                if (indexerConfig.finalizeData !== false) {
                    Object.assign(request.target, this.indexOutputPaths(indexerConfig.target, request.target.indexName));
                }
                if (request.target.indexName) {
                    request.searchService = SERVICE['Default' + request.target.indexName.toUpperCaseFirstChar() + 'Service'] || SERVICE.DefaultSearchService;
                } else {
                    request.searchService = SERVICE.DefaultSearchService;
                }
            } else {
                throw new CLASSES.SearchError('Target object within indexer can not be null or empty');
            }
        } catch (err) {
            error = new CLASSES.SearchError(err, null, 'ERR_SRCH_00015');
        }
        if (error) {
            process.error(request, response, error);
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**

     * Processes index behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    triggerIndex: function (request, response, process) {
        this.LOG.debug('Triggering index process');
        if (request.indexerConfig.schema && !UTILS.isBlank(request.indexerConfig.schema)) {
            response.targetNode = 'internalIndexerInitializer';
            process.nextSuccess(request, response);
        } else if (request.indexerConfig.path && !UTILS.isBlank(request.indexerConfig.path)) {
            response.targetNode = 'externalIndexerInitializer';
            process.nextSuccess(request, response);
        } else {
            process.error(request, response, new CLASSES.SearchError('ERR_SRCH_00000', 'Invalid type value in indexer: ' + request.indexerConfig.type));
        }
    },

    /**

     * Executes success handler behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    successHandler: async function (request, response, process) {
        const { startTime } = request.indexerConfig;
        try {
            await this.updateState(request, { state: ENUMS.IndexerState.RUNNING.key, startTime }, {
                state: ENUMS.IndexerState.SUCCESS.key, endTime: new Date(), lastSuccessTime: startTime, lastErrorLog: []
            });
        } catch (error) {
            return process.error(request, response, new CLASSES.SearchError(error, null, 'ERR_SRCH_00000'));
        }
        return process.nextSuccess(request, response);
    },

    /**

     * Executes error handler behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    errorHandler: async function (request, response, process) {
        const { startTime } = request.indexerConfig;
        try {
            await this.updateState(request, { state: ENUMS.IndexerState.RUNNING.key, startTime }, {
                state: ENUMS.IndexerState.ERROR.key, endTime: new Date(),
                lastErrorLog: response.errors?.length ? response.errors : [response.error]
            });
        } catch (error) {
            return process.error(request, response, new CLASSES.SearchError(error, null, 'ERR_SRCH_00000'));
        }
        return process.error(request, response);
    }
};
