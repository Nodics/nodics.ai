/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const defaultRetryPolicy = require('../init/defaultImportRetryPolicyService');

/**
 * @module nodics.foundation/modules/nData/nImport/import/src/service/process/file/defaultFileDataImportProcessService
 * @description Implements nData default file data import process service business behavior and extension logic.
 * @layer service
 * @owner import
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
const ownerBatch = require('../../../../config/properties').data.batchImport;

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
        if (!request.fileName) {
            process.error(request, response, new CLASSES.DataImportError('ERR_IMP_00003', 'Import requires fileName'));
        } else if (!request.fileData) {
            process.error(request, response, new CLASSES.DataImportError('ERR_IMP_00003', 'Import requires fileData'));
        } else if (!request.dataFiles) {
            process.error(request, response, new CLASSES.DataImportError('ERR_IMP_00003', 'Import requires dataFiles'));
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**

     * Processes models behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    processModels: function (request, response, process) {
        this.LOG.debug('Processing models from file: ' + request.fileName);
        if (request.fileData.models && Object.keys(request.fileData.models).length > 0) {
            let header = request.fileData.header;
            let tenants;
            try {
                tenants = this.resolveTargetTenants(request, header);
            } catch (error) {
                process.error(request, response, error);
                return;
            }
            return this.processTenantModel(request, response, {
                tenants: tenants,
                pendingModels: Object.keys(request.fileData.models),
                errors: []
            }).then(success => {
                return process.nextSuccess(request, response);
            }, error => {
                process.error(request, response, error);
            });
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**
     * Resolves the safe tenant set for one finalized import header.
     * A request tenant narrows the header tenant set and can never broaden it.
     *
     * @param {Object} request Import request carrying an optional trusted tenant scope.
     * @param {Object} header Effective layered import header.
     * @returns {string[]} Active tenants allowed by both request and header contracts.
     * @throws {CLASSES.DataImportError} When an explicit request tenant is inactive.
     */
    resolveTargetTenants: function (request, header) {
        let activeTenants = Array.from(new Set([].concat(NODICS.getActiveTenants() || []).filter(Boolean)));
        let configuredTenants = header && header.options && header.options.tenants;
        let headerTenants = configuredTenants && configuredTenants.length > 0 ?
            Array.from(new Set([].concat(configuredTenants).filter(Boolean))) : activeTenants;
        if (request.tenant) {
            if (!activeTenants.includes(request.tenant)) {
                throw new CLASSES.DataImportError('ERR_IMP_00003', 'Requested import tenant is not active: ' + request.tenant);
            }
            if (!headerTenants.includes(request.tenant)) {
                this.recordTenantExclusion(request, request.tenant, headerTenants);
                return [];
            }
            this.recordTargetTenants(request, [request.tenant]);
            return [request.tenant];
        }
        let resolvedTenants = headerTenants.filter(tenant => activeTenants.includes(tenant));
        this.recordTargetTenants(request, resolvedTenants);
        return resolvedTenants;
    },

    /** Records resolved target tenants in import diagnostics without duplicates. */
    recordTargetTenants: function (request, tenants) {
        if (request.importRun) {
            request.importRun.targetTenants = Array.from(new Set([].concat(request.importRun.targetTenants || [], tenants || [])));
        }
    },

    /** Records a safe no-dispatch decision when request and header tenant scopes do not intersect. */
    recordTenantExclusion: function (request, tenant, headerTenants) {
        this.LOG.warn('Skipping import header because requested tenant is outside header scope: ' + tenant);
        if (request.importRun) {
            request.importRun.tenantExclusions = request.importRun.tenantExclusions || [];
            request.importRun.tenantExclusions.push({
                requestedTenant: tenant,
                headerTenants: [].concat(headerTenants || [])
            });
        }
    },

    /**

     * Processes tenant model behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} options Method input.

     * @returns {*} Method result.

     */

    processTenantModel: function (request, response, options) {
        let _self = this;
        return new Promise((resolve, reject) => {
            if (options.tenants && options.tenants.length > 0) {
                let tenant = options.tenants.shift();
                let activeTenants = [].concat(request.fileData.header.options.tenants || NODICS.getActiveTenants());
                if (activeTenants.includes(tenant) && NODICS.getActiveTenants().includes(tenant)) {
                    this.processModel(request, response, {
                        tenant: tenant,
                        pendingModels: Object.keys(request.fileData.models),
                        errors: options.errors
                    }).then(success => {
                        _self.processTenantModel(request, response, options).then(success => {
                            resolve(success);
                        }).catch(error => {
                            reject(error);
                        });
                    }).catch(error => {
                        if (_self.shouldStopImportOnFailure(request)) {
                            reject(error);
                            return;
                        }
                        _self.processTenantModel(request, response, options).then(success => {
                            resolve(success);
                        }).catch(error => {
                            reject(error);
                        });
                    });
                } else {
                    _self.LOG.warn('Tenant: ' + tenant + ' is no more active');
                    _self.processTenantModel(request, response, options).then(success => {
                        resolve(success);
                    }).catch(error => {
                        reject(error);
                    });
                }
            } else {
                if (options.errors && options.errors.length > 0) {
                    reject(_self.createAggregateImportError(options.errors, 'Import processing completed with record-level errors'));
                } else {
                    resolve(true);
                }
            }
        });
    },

    /**

     * Processes model behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} options Method input.

     * @returns {*} Method result.

     */

    processModel: function (request, response, options) {
        let _self = this;
        return new Promise((resolve, reject) => {
            try {
                let batch = _self.collectNextImportBatch(request, options);
                if (!batch || batch.length === 0) {
                    resolve(true);
                    return;
                }
                _self.dispatchImportBatch(request, response, options, batch).then(success => {
                    _self.processModel(request, response, options).then(success => {
                        resolve(success);
                    }).catch(error => {
                        reject(error);
                    });
                }).catch(error => {
                    if (_self.shouldStopImportOnFailure(request)) {
                        reject(error);
                        return;
                    }
                    _self.processModel(request, response, options).then(success => {
                        resolve(success);
                    }).catch(error => {
                        reject(error);
                    });
                });
            } catch (error) {
                reject(new CLASSES.DataImportError(error));
            }
        });
    },

    /**
     * Collects the next unprocessed record batch for the active tenant.
     *
     * @param {Object} request Import request containing finalized file data.
     * @param {Object} options Tenant processing options.
     * @returns {Object[]} Batch entries containing record keys, processed keys, and models.
     */
    collectNextImportBatch: function (request, options) {
        let batchOptions = this.resolveBatchImportOptions(request);
        let batch = [];
        let fileObj = request.dataFiles[request.fileName];
        while (options.pendingModels && options.pendingModels.length > 0 && batch.length < batchOptions.size) {
            let modelHash = options.pendingModels.shift();
            let processedKey = options.tenant + ':' + modelHash;
            if (fileObj.processed.includes(processedKey)) {
                if (SERVICE.DefaultImportDiagnosticsService) {
                    SERVICE.DefaultImportDiagnosticsService.increment(request, 'recordsSkipped', 1);
                }
            } else {
                batch.push({
                    recordKey: modelHash,
                    processedKey: processedKey,
                    model: request.fileData.models[modelHash]
                });
            }
            if (!batchOptions.enabled && batch.length > 0) {
                break;
            }
        }
        return batch;
    },

    /**
     * Dispatches one finalized import batch through the standard model import pipeline.
     *
     * @param {Object} request Import request.
     * @param {Object} response Pipeline response accumulator.
     * @param {Object} options Tenant processing options.
     * @param {Object[]} batch Batch entries.
     * @returns {Promise<boolean>} Resolves when the batch succeeds or is recorded as recoverable.
     */
    dispatchImportBatch: function (request, response, options, batch) {
        let header = request.fileData.header;
        let models = batch.map(entry => entry.model);
        let suppressRetryErrorLog = !this.shouldRecordImportFailure(request);
        const modelRequest = {
            tenant: options.tenant,
            authData: {
                userGroups: header.options.userGroups
            },
            header: header,
            dataModel: models.length === 1 ? models[0] : models,
            importRun: request.importRun,
            sourceDataFile: request.sourceDataFile,
            inputPath: request.inputPath,
            suppressRetryErrorLog: suppressRetryErrorLog
        };
        return SERVICE.DefaultPipelineService.start('processModelImportPipeline', modelRequest, {}).then(success => {
            try { SERVICE.DefaultModelImportProcessService?.takeModelFailureStage?.(modelRequest); } catch {}
            if (SERVICE.DefaultImportDiagnosticsService) {
                SERVICE.DefaultImportDiagnosticsService.increment(request, 'recordsDispatched', batch.length);
                SERVICE.DefaultImportDiagnosticsService.increment(request, 'recordsSucceeded', batch.length);
            }
            this.appendImportSuccess(response, success);
            this.markImportBatchProcessed(request, batch);
            return true;
        }).catch(error => {
            let stage;
            try { stage = SERVICE.DefaultModelImportProcessService?.takeModelFailureStage?.(modelRequest); } catch {}
            // Only terminal owner denials gain a fixed boundary diagnostic; proved dependency retries remain unchanged.
            if (error?.code === 'ERR_AUTH_00003') {
                const known = ['REQUEST', 'SCHEMA', 'MEDIA', 'ACCESS', 'SCHEMA_REFERENCES', 'SEARCH_REFERENCES', 'PERSIST'];
                try {
                    const diagnostic = new CLASSES.DataImportError('ERR_IMP_MODEL_' + (known.includes(stage) ? stage : 'STAGE_UNAVAILABLE'));
                    if (typeof diagnostic.add === 'function') {
                        diagnostic.add(error);
                        error = diagnostic;
                    }
                } catch {}
            }
            this.recordImportBatchFailure(request, options, batch, error);
            if (this.shouldStopImportOnFailure(request)) {
                return Promise.reject(error);
            }
            return Promise.resolve(true);
        });
    },

    /**
     * Appends model import output without assuming single-record or batch shape.
     *
     * @param {Object} response Pipeline response accumulator.
     * @param {*} success Import pipeline success output.
     * @returns {undefined}
     */
    appendImportSuccess: function (response, success) {
        if (!response.success) response.success = [];
        if (success && UTILS.isArray(success)) {
            success.forEach(element => {
                response.success.push(element);
            });
        } else {
            response.success.push(success);
        }
    },

    /**
     * Marks all records in a successful batch as processed for the file and tenant.
     *
     * @param {Object} request Import request.
     * @param {Object[]} batch Successful batch entries.
     * @returns {undefined}
     */
    markImportBatchProcessed: function (request, batch) {
        let fileObj = request.dataFiles[request.fileName];
        batch.forEach(entry => {
            fileObj.processed.push(entry.processedKey);
        });
    },

    /**
     * Records one failed batch against every record contained in that batch.
     *
     * @param {Object} request Import request.
     * @param {Object} options Tenant processing options.
     * @param {Object[]} batch Failed batch entries.
     * @param {*} error Batch failure.
     * @returns {undefined}
     */
    recordImportBatchFailure: function (request, options, batch, error) {
        let header = request.fileData.header;
        let recordDiagnosticFailure = this.shouldRecordImportFailure(request, error);
        options.errors = options.errors || [];
        batch.forEach(entry => {
            let recordError = this.createRecordImportFailureError(request, header, entry, error);
            if (recordDiagnosticFailure && SERVICE.DefaultImportDiagnosticsService) {
                SERVICE.DefaultImportDiagnosticsService.increment(request, 'recordsDispatched', 1);
                SERVICE.DefaultImportDiagnosticsService.addFailure(request, {
                    tenant: options.tenant,
                    owningModule: header.options.owningModule,
                    targetModule: header.options.moduleName,
                    fileName: request.fileName,
                    recordKey: entry.recordKey,
                    schemaName: header.options.schemaName,
                    indexName: header.options.indexName,
                    operation: header.options.operation,
                    error: recordError
                });
            }
            options.errors.push(recordError);
        });
    },

    /**
     * Resolves whether a record-level failure should be written to import run
     * diagnostics. Earlier phases are retry probes; recording them as permanent
     * failures makes successful later phases look failed.
     *
     * @param {Object} request Import request containing phase metadata.
     * @param {*} [error] Owner failure to classify before retry.
     * @returns {boolean} True when the failure is terminal, final or fail-fast is active.
     */
    shouldRecordImportFailure: function (request, error) {
        const retryPolicy = SERVICE.DefaultImportRetryPolicyService || defaultRetryPolicy;
        if (error && !retryPolicy.canRetry(error)) return true;
        if (this.shouldStopImportOnFailure(request)) {
            return true;
        }
        if (!request || request.phase === undefined || request.phaseLimit === undefined) {
            return true;
        }
        return request.phase >= request.phaseLimit - 1;
    },

    /**
     * Creates a safe row-level import error without exposing lower-level service internals.
     *
     * @param {Object} request Import request.
     * @param {Object} header Finalized import header.
     * @param {Object} entry Failed record entry.
     * @param {*} error Original failure.
     * @returns {*} Original error or a safe DataImportError when the failure can be translated.
     */
    createRecordImportFailureError: function (request, header, entry, error) {
        let missingProperty = this.extractMissingQueryProperty(error);
        if (!missingProperty) {
            return error;
        }
        let targetName = header.options.schemaName || header.options.indexName || 'selected target model';
        return new CLASSES.DataImportError({
            code: 'ERR_IMP_00011',
            responseCode: '400',
            message: 'Import record "' + entry.recordKey + '" is missing required property "' + missingProperty + '" for ' + targetName + ' ' + (header.options.operation || 'operation'),
            metadata: {
                tenant: request && request.tenant,
                recordKey: entry.recordKey,
                propertyName: missingProperty,
                schemaName: header.options.schemaName,
                indexName: header.options.indexName,
                operation: header.options.operation
            }
        });
    },

    /**
     * Extracts a missing query property name from lower-level query-builder errors.
     *
     * @param {*} error Original failure.
     * @returns {string|undefined} Missing property name.
     */
    extractMissingQueryProperty: function (error) {
        let message = String(error && error.message || error || '');
        let match = message.match(/could not find a valid property\s+([A-Za-z0-9_.-]+)/);
        return match && match[1] || undefined;
    },

    /**
     * Resolves whether import processing should stop at the first record failure.
     *
     * @param {Object} request Import request carrying header and layered configuration context.
     * @returns {boolean} True when the active configuration requires fail-fast behavior.
     */
    shouldStopImportOnFailure: function (request) {
        let headerOption = request && request.fileData && request.fileData.header &&
            request.fileData.header.options && request.fileData.header.options.stopImportOnFailure;
        if (headerOption === true || headerOption === false) {
            return headerOption;
        }
        let dataConfig = this.getDataConfig(request.tenant);
        return dataConfig.stopImportOnFailure === true;
    },

    /**
     * Resolves active batch import options from header overrides and layered data configuration.
     *
     * @param {Object} request Import request carrying header options.
     * @returns {{enabled: boolean, size: number}} Effective batch import options.
     */
    resolveBatchImportOptions: function (request) {
        let dataConfig = this.getDataConfig(request.tenant);
        let configuredBatch = dataConfig.batchImport || {};
        let headerBatch = request && request.fileData && request.fileData.header &&
            request.fileData.header.options && request.fileData.header.options.batchImport || {};
        let enabled = headerBatch.enabled === true || headerBatch.enabled === false ?
            headerBatch.enabled : configuredBatch.enabled === true;
        const configuredSize = headerBatch.size === undefined ? configuredBatch.size : headerBatch.size;
        const selected = configuredSize === undefined ? ownerBatch.size : configuredSize;
        let size = 1;
        if (enabled) {
            size = typeof selected === 'string' && selected.trim() ? Number(selected) : selected;
            if (!Number.isSafeInteger(size) || size < 1)
                throw new CLASSES.DataImportError('ERR_IMP_00003', 'Invalid import batch size');
        }
        return {
            enabled: enabled,
            size: size
        };
    },

    /**
     * Reads layered data configuration with safe defaults for isolated tests.
     *
     * @returns {Object} Active data configuration or an empty object.
     */
    getDataConfig: function (tenant) {
        if (typeof CONFIG === 'undefined' || !CONFIG || typeof CONFIG.get !== 'function') {
            return {};
        }
        return CONFIG.get('data', tenant) || {};
    },

    /**
     * Creates a single import error that preserves all record-level failures.
     *
     * @param {Array} errors Record-level errors collected during recursive processing.
     * @param {string} message Aggregate error message.
     * @returns {CLASSES.DataImportError} Aggregate import error.
     */
    createAggregateImportError: function (errors, message) {
        let aggregateError = new CLASSES.DataImportError('ERR_IMP_00010', message || 'Import processing completed with record-level errors');
        [].concat(errors || []).forEach(error => {
            if (typeof aggregateError.add === 'function') {
                aggregateError.add(error);
            }
        });
        return aggregateError;
    }
};
