/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');

/**
 * @module pipeline/service/pipeline/DefaultPipelineService
 * @description Runtime service for loading, updating, removing, and executing
 * Nodics pipelines. It merges static pipeline definitions from active module
 * hierarchy with persisted pipeline models when available, then executes
 * pipelines through `PipelineHead`.
 * @layer service
 * @owner pipeline
 * @override Project modules may override this service to customize persisted
 * pipeline loading, dynamic update policy, execution strategy, or error
 * terminals while preserving `start(name, request, response)` behavior.
 *
 * @property {Object} PIPELINE Global effective pipeline registry.
 * @property {Object} SERVICE.DefaultFilesLoaderService Loads layered pipeline definition files.
 * @property {Object} CLASSES.PipelineHead Runtime pipeline executor class.
 */
module.exports = {
    /** Validates a persisted Pipeline model code before registry lookup. */
    validModelCode: function (code) {
        return typeof code === 'string' && code.trim().length > 0 && code !== 'prototype' && !Object.hasOwn(Object.prototype, code);
    },

    /** Checks the tenant and status on a persisted Pipeline record. */
    validModelRecord: function (record, tenant) {
        return record && this.validModelCode(record.code) && (record.tenant === undefined || record.tenant === tenant) &&
            (record.active === undefined || typeof record.active === 'boolean');
    },

    /**
     * Initializes the pipeline service without starting an execution.
     * @param {Object} options Layered service initialization options.
     * @returns {Promise<boolean>} Resolves when initialization is complete.
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Finalizes pipeline service initialization without executing a pipeline.
     * @param {Object} options Layered service initialization options.
     * @returns {Promise<boolean>} Resolves when post-initialization is complete.
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Loads effective pipeline definitions from files and optional persisted models.
     *
     * @returns {Promise<boolean>} Resolves after the global `PIPELINE` registry is ready.
     * @sideEffects Replaces and mutates global `PIPELINE`.
     */
    loadPipelines: async function () {
        const source = SERVICE.DefaultFilesLoaderService.loadFiles('/src/pipelines/pipelines.js');
        if (!this.isPersistedPipelineModelAvailable()) {
            this.LOG.warn('Persisted pipeline loading skipped; no pipeline model service is available');
            global.PIPELINE = source;
            return true;
        }
        const tenant = CONFIG.get('defaultTenant');
        const pageSize = CONFIG.get('defaultPageSize', tenant);
        let rows;
        try {
            rows = await UTILS.readPartitionedGeneratedRows({ get: async request => {
                const page = await this.get(request);
                if (page?.code !== 'SUC_FIND_00000') throw new Error('Unconfirmed Pipeline read');
                return page;
            } }, { tenant, query: {}, options: { skipItemCache: true, recursive: false } }, pageSize);
        } catch (error) {
            throw new CLASSES.NodicsError('ERR_PIPE_00000', 'The current pipeline definitions could not be verified');
        }
        for (const row of rows) {
            if (!this.validModelRecord(row, tenant)) {
                throw new CLASSES.NodicsError('ERR_PIPE_00000', 'The current pipeline definition is ambiguous');
            }
            if (row.active === false) delete source[row.code];
            else source[row.code] = _.merge({}, source[row.code], row);
        }
        global.PIPELINE = source;
        return true;
    },

    /**
     * Checks whether persisted pipeline models can be read in the current startup context.
     *
     * @returns {boolean} True when this service has generated model access for pipelines.
     */
    isPersistedPipelineModelAvailable: function () {
        if (typeof this.get !== 'function') {
            return false;
        }
        try {
            const owner = CONFIG.get('dynamoModuleName');
            const tenant = CONFIG.get('defaultTenant');
            if (!owner || !tenant) return false;
            const models = NODICS.getModels(owner, tenant);
            return !!(models && models.PipelineModel);
        } catch (error) {
            return false;
        }
    },

    /**
     * Applies runtime pipeline create/update events to the global registry.
     *
     * @param {Object} request Nodics event request.
     * @param {Object} request.event Event payload.
     * @param {Object} request.event.data Event data containing changed model codes.
     * @returns {Promise<string>} Success message after registry update.
     * @sideEffects Mutates global `PIPELINE`.
     */
    handlePipelineChangeEvent: async function (request) {
        const tenant = CONFIG.get('defaultTenant');
        const owner = CONFIG.get('dynamoModuleName');
        const event = request?.event;
        const removed = event?.event === 'pipelineRemoved';
        const models = event?.data?.models;
        const codes = removed && Array.isArray(models) ? models.map(model => this.validModelRecord(model, tenant) && model.code) : models;
        if (!owner || !tenant || request?.tenant !== tenant || event?.tenant !== tenant ||
            (request.authData?.tenant !== undefined && request.authData.tenant !== tenant) ||
            event.sourceName !== owner || event.target !== owner ||
            (request.moduleName !== undefined && request.moduleName !== owner) ||
            (event.moduleName !== undefined && event.moduleName !== owner) ||
            !['pipelineSave', 'pipelineUpdated', 'pipelineRemoved'].includes(event.event) || event.data?.schemaName !== 'pipeline' ||
            (removed ? event.data?.modelName !== 'PipelineModel' : event.data?.propertyName !== 'code') || !Array.isArray(codes) || !codes.length ||
            codes.some(code => !this.validModelCode(code)) ||
            !this.isPersistedPipelineModelAvailable()) {
            throw new CLASSES.NodicsError('ERR_PIPE_00000', 'Pipeline change requires the current owner and its model codes');
        }
        const selected = new Set(codes);
        const refresh = (this.pendingPipelineChange || Promise.resolve()).catch(() => {}).then(async () => {
            const response = await this.get({
                authData: request.authData, tenant, options: { skipItemCache: true, recursive: false },
                searchOptions: { pageNumber: 1, pageSize: selected.size, projection: { _id: 0 } },
                query: { code: { $in: [...selected] } }
            });
            const rows = response?.result;
            if (!UTILS.isCompleteGeneratedFind(response, selected.size) ||
                (removed ? response.count !== rows.length : rows.length !== selected.size) ||
                rows.some(row => !this.validModelRecord(row, tenant) || !selected.has(row.code))) {
                throw new CLASSES.NodicsError('ERR_PIPE_00000', 'The current pipeline changes could not be verified');
            }
            const source = SERVICE.DefaultFilesLoaderService.loadFiles('/src/pipelines/pipelines.js');
            const current = new Map(rows.map(row => [row.code, row]));
            for (const code of selected) {
                const row = current.get(code);
                if (row?.active === false) delete PIPELINE[code];
                else if (row) PIPELINE[code] = _.merge({}, source[code], row);
                else if (Object.hasOwn(source, code)) PIPELINE[code] = source[code];
                else delete PIPELINE[code];
            }
            return removed ? 'Successfully pipeline removed' : 'Successfully pipeline updated';
        });
        this.pendingPipelineChange = refresh;
        try { return await refresh; }
        finally { if (this.pendingPipelineChange === refresh) this.pendingPipelineChange = undefined; }
    },

    /**
     * Applies runtime pipeline removal events to the global registry.
     *
     * @param {Object} request Nodics event request.
     * @param {Object} request.event Event payload.
     * @param {Object} request.event.data Event data containing removed pipeline models.
     * @returns {Promise<string>} Success message after registry removal.
     * @sideEffects Deletes entries from global `PIPELINE`.
     */
    handlePipelineRemovedEvent: function (request) {
        if (request?.event?.event !== 'pipelineRemoved') {
            return Promise.reject(new CLASSES.NodicsError('ERR_PIPE_00000', 'Pipeline removal requires its owner event'));
        }
        return this.handlePipelineChangeEvent(request);
    },

    /**
     * Default success terminal for pipelines.
     *
     * @param {Object} request Pipeline request.
     * @param {Object} response Pipeline response accumulator.
     * @param {Object} process Pipeline head instance.
     * @returns {undefined}
     * @sideEffects Resolves the pipeline promise with `response.success`.
     */
    handleSucessEnd: function (request, response, process) {
        this.LOG.debug('Pipeline: ' + process.getPipelineName() + ' with Id: ' + process.getPipelineId() + ' processed successfully');
        process.resolve(response.success);

    },

    /**
     * Default error terminal for pipelines.
     *
     * @param {Object} request Pipeline request.
     * @param {Object} response Pipeline response accumulator.
     * @param {Object} process Pipeline head instance.
     * @returns {undefined}
     * @sideEffects Rejects the pipeline promise with enriched error context.
     */
    handleErrorEnd: function (request, response, process) {
        let message = 'Pipeline: ' + process.getPipelineName() + ' with Id: ' + process.getPipelineId() + ' has error';
        if (request && request.suppressRetryErrorLog === true) {
            this.LOG.warn(message + ' during retryable phase');
        } else {
            this.LOG.error(message);
        }
        process.reject(CLASSES.NodicsError.enrich(response.error, {
            layer: 'pipeline',
            phase: 'errorEnd',
            pipelineName: process.getPipelineName(),
            pipelineId: process.getPipelineId(),
            nodeName: process.getNodeName ? process.getNodeName() : undefined,
            tenant: request && request.tenant,
            moduleName: request && request.moduleName
        }));
    },

    /**
     * Starts a named pipeline execution.
     *
     * @param {string} name Pipeline name from the effective `PIPELINE` registry.
     * @param {Object} request Pipeline request object.
     * @param {Object} response Pipeline response accumulator.
     * @returns {Promise<*>} Resolves or rejects with the pipeline terminal output.
     * @throws {CLASSES.NodicsError} Rejects when the pipeline name is invalid or construction fails.
     */
    start: function (name, request, response) {
        SERVICE.DefaultLoggerService.inheritRequestPrivacy(request);
        return new Promise((resolve, reject) => {
            if ((typeof name === 'string' || name instanceof String) && name !== 'defaultPipeline' && Object.hasOwn(PIPELINE, name) && PIPELINE[name] && PIPELINE[name].active !== false) {
                let id = name + '_' + UTILS.generateUniqueCode();
                try {
                    let defaultPipeline = _.merge({}, PIPELINE.defaultPipeline);
                    let pipelineDef = _.merge(defaultPipeline, PIPELINE[name]);
                    let pipeline = new CLASSES.PipelineHead(name, pipelineDef);
                    pipeline.LOG = SERVICE.DefaultLoggerService.createLogger('PipelineHead');
                    pipeline.buildPipeline();
                    pipeline.start(id, request, response, resolve, reject);
                } catch (err) {
                    reject(new CLASSES.NodicsError(err));
                }
            } else {
                reject(new CLASSES.NodicsError({
                    code: 'ERR_PIPE_00000',
                    message: 'Error while creating pipeline, Please provide a valid pipeline name',
                    metadata: {
                        found: 'Pipeline name: ' + name,
                        required: 'A valid pipeline name'
                    }
                }));
            }
        });
    }
};
