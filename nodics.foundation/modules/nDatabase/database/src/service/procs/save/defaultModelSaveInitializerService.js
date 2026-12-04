/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');

/**
 * @module database/service/procs/save/DefaultModelSaveInitializerService
 * @description Pipeline step service for generated single-model save operations.
 * It validates input, checks write access, applies schema defaults, strips
 * virtual properties, executes schema interceptors/validators, saves nested
 * references, persists the model, populates response data, invalidates cache,
 * and publishes model change events.
 * @layer service
 * @owner database
 * @override Project modules may override individual save pipeline steps to
 * customize write behavior while preserving the generated CRUD pipeline
 * request/response/process contract.
 *
 * @property {Object} request.schemaModel Generated schema model wrapper.
 * @property {Object} request.model Model being saved.
 * @property {Object} response.success Save response payload.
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
     * Validates that a model is present for save.
     *
     * @param {Object} request Nodics save request.
     * @param {Object} response Pipeline response accumulator.
     * @param {Object} process Pipeline process controller.
     * @returns {undefined}
     */
    validateModel: function (request, response, process) {
        this.LOG.debug('Validating input for saving model');
        if (
            !request.model ||
            !UTILS.isObject(request.model) ||
            Array.isArray(request.model)
        ) {
            process.error(
                request,
                response,
                new CLASSES.NodicsError(
                    'ERR_SAVE_00003',
                    'Model can not be null or empty for save operation',
                ),
            );
        } else if (
            request.options?.insertOnly !== undefined &&
            typeof request.options.insertOnly !== 'boolean'
        ) {
            process.error(
                request,
                response,
                new CLASSES.NodicsError(
                    'ERR_SAVE_00003',
                    'insertOnly must be a boolean',
                ),
            );
        } else {
            process.nextSuccess(request, response);
        }
    },
    /**
     * Checks write access using schema access groups.
     *
     * @param {Object} request Nodics save request.
     * @param {Object} response Pipeline response accumulator.
     * @param {Object} process Pipeline process controller.
     * @returns {undefined}
     */
    checkAccess: function (request, response, process) {
        this.LOG.debug('Checking model access');
        let rawSchema = request.schemaModel.rawSchema;
        if (
            SERVICE.DefaultSchemaAccessHandlerService.getAccessPoint(
                request.authData,
                rawSchema.accessGroups,
                request,
            ) >= CONFIG.get('accessPoints').writeAccessPoint ||
            SERVICE.DefaultDataReleaseService?.hasStagedSourceWriteAccess?.(request) === true
        ) {
            SERVICE.DefaultRecordOwnershipPolicyService.enforce(
                request,
                'create',
            )
                .then(() => process.nextSuccess(request, response))
                .catch((error) => process.error(request, response, error));
        } else {
            process.error(
                request,
                response,
                new CLASSES.NodicsError(
                    'ERR_AUTH_00003',
                    'current user do not have access to this resource',
                ),
            );
        }
    },
    /**
     * Enforces runtime property-level create policies before defaults and persistence.
     *
     * @param {Object} request Nodics save request.
     * @param {Object} response Pipeline response accumulator.
     * @param {Object} process Pipeline process controller.
     * @returns {undefined}
     */
    enforceCreateAccessPolicies: function (request, response, process) {
        this.LOG.debug('Applying create access policies');
        if (
            !SERVICE.DefaultSchemaWriteAccessPolicyService ||
            typeof SERVICE.DefaultSchemaWriteAccessPolicyService
                .enforceCreatePolicies !== 'function'
        ) {
            process.nextSuccess(request, response);
            return;
        }
        SERVICE.DefaultSchemaWriteAccessPolicyService.enforceCreatePolicies(
            request,
            response,
        )
            .then((success) => {
                process.nextSuccess(request, response);
            })
            .catch((error) => {
                process.error(request, response, error);
            });
    },
    /**
     * Resolves tenant-specific schema options defensively.
     *
     * @param {Object} request Nodics save request.
     * @returns {Object} Schema options for the active tenant, or an empty object.
     */
    getTenantSchemaOptions: function (request) {
        let schemaOptions = request.schemaModel.rawSchema.schemaOptions || {};
        return schemaOptions[request.tenant] || {};
    },
    /**
     * Reads defaults declared directly on the effective schema definition.
     *
     * @param {Object} request Nodics save request.
     * @returns {Object} Default values keyed by model property.
     */
    getRawSchemaDefaultValues: function (request) {
        let definition = request.schemaModel.rawSchema.definition || {};
        return Object.keys(definition).reduce((defaults, property) => {
            let descriptor = definition[property] || {};
            if (Object.prototype.hasOwnProperty.call(descriptor, 'default')) {
                defaults[property] = descriptor.default;
            }
            return defaults;
        }, {});
    },
    /**
     * Applies schema configured default values before persistence.
     *
     * @param {Object} request Nodics save request.
     * @param {Object} response Pipeline response accumulator.
     * @param {Object} process Pipeline process controller.
     * @returns {undefined}
     * @sideEffects Mutates `request.model`.
     */
    applyDefaultValues: function (request, response, process) {
        this.LOG.debug('Applying default values to the model');
        try {
            if (SERVICE.DefaultModelConcurrencyService)
                SERVICE.DefaultModelConcurrencyService.initializeSave(request);
        } catch (error) {
            process.error(request, response, error);
            return;
        }
        let defaultValues = Object.assign(
            {},
            this.getRawSchemaDefaultValues(request),
            this.getTenantSchemaOptions(request).defaultValues || {},
        );
        try {
            for (const [property, value] of Object.entries(defaultValues || {})) {
                request.model = this.resolveDefaultProperty(property.split('.'), request.model, value, { tenant: request.tenant });
            }
        } catch (error) {
            return process.error(request, response, error);
        }
        process.nextSuccess(request, response);
    },
    /**
     * Resolves one default value into a possibly nested model property.
     *
     * @param {string[]} properties Mutable property path.
     * @param {Object} model Model or nested model object.
     * @param {Object} [context] Trusted save tenant passed to dynamic defaults.
     * @param {*} value Static value or `Service.method` provider reference.
     * @returns {Object} Mutated model object.
     */
    resolveDefaultProperty: function (properties, model, value, context) {
        if (properties.length > 1) {
            const [first, ...rest] = properties;
            model[first] = this.resolveDefaultProperty(rest, model[first] || {}, value, context);
        } else if (properties.length && model[properties[0]] == null) {
            const reference = typeof value === 'string' && /^([A-Za-z_$][\w$]*)\.([A-Za-z_$][\w$]*)$/.exec(value);
            const service = reference && typeof SERVICE !== 'undefined' && Object.hasOwn(SERVICE, reference[1]) && SERVICE[reference[1]];
            if (service && typeof service[reference[2]] === 'function') {
                model[properties[0]] = service[reference[2]](model, context);
            } else if (reference && reference[1].endsWith('Service')) {
                throw new Error('Configured model default service is unavailable');
            } else {
                model[properties[0]] = Array.isArray(value) || _.isPlainObject(value) ? _.cloneDeep(value) : value;
            }
        }
        return model;
    },
    /**
     * Removes virtual properties before saving the physical model.
     *
     * @param {Object} request Nodics save request.
     * @param {Object} response Pipeline response accumulator.
     * @param {Object} process Pipeline process controller.
     * @returns {undefined}
     * @sideEffects Mutates `request.model`.
     */
    removeVirtualProperties: function (request, response, process) {
        this.LOG.debug('Removing virtual properties from model');
        let rawSchema = request.schemaModel.rawSchema;
        if (!UTILS.isBlank(rawSchema.virtualProperties)) {
            this.excludeProperty(request.model, rawSchema.virtualProperties);
        }
        process.nextSuccess(request, response);
    },
    /**
     * Recursively removes virtual properties from a model object.
     *
     * @param {Object} model Model or nested model object.
     * @param {Object} virtualProperties Virtual property map from schema.
     * @returns {undefined}
     * @sideEffects Deletes virtual properties from `model`.
     */
    excludeProperty: function (model, virtualProperties) {
        if (!model || typeof model !== 'object') return;
        let _self = this;
        _.each(virtualProperties, (value, property) => {
            if (UTILS.isObject(value)) {
                let subModel = model[property];
                if (subModel && UTILS.isArray(subModel)) {
                    subModel.forEach((element) => {
                        _self.excludeProperty(element, value);
                    });
                } else if (subModel && UTILS.isObject(subModel)) {
                    _self.excludeProperty(subModel, value);
                }
            } else {
                delete model[property];
            }
        });
    },
    /**
     * Executes pre-save schema interceptors.
     *
     * @param {Object} request Nodics save request.
     * @param {Object} response Pipeline response accumulator.
     * @param {Object} process Pipeline process controller.
     * @returns {undefined}
     */
    applyPreInterceptors: function (request, response, process) {
        this.LOG.debug('Applying pre save model interceptors');
        let schemaName = request.schemaModel.schemaName;
        let interceptors =
            SERVICE.DefaultDatabaseConfigurationService.getSchemaInterceptors(
                schemaName,
            );
        if (interceptors && interceptors.preSave) {
            SERVICE.DefaultInterceptorService.executeInterceptors(
                [].concat(interceptors.preSave),
                request,
                response,
            )
                .then((success) => {
                    process.nextSuccess(request, response);
                })
                .catch((error) => {
                    process.error(
                        request,
                        response,
                        new CLASSES.NodicsError(error, null, 'ERR_SAVE_00009'),
                    );
                });
        } else {
            process.nextSuccess(request, response);
        }
    },
    /**
     * Executes pre-save schema validators.
     *
     * @param {Object} request Nodics save request.
     * @param {Object} response Pipeline response accumulator.
     * @param {Object} process Pipeline process controller.
     * @returns {undefined}
     */
    applyPreValidators: function (request, response, process) {
        this.LOG.debug('Applying pre model validator');
        let schemaName = request.schemaModel.schemaName;
        let validators =
            SERVICE.DefaultDatabaseConfigurationService.getSchemaValidators(
                request.tenant,
                schemaName,
            );
        if (validators && validators.preSave) {
            SERVICE.DefaultValidatorService.executeValidators(
                [].concat(validators.preSave),
                request,
                response,
            )
                .then((success) => {
                    process.nextSuccess(request, response);
                })
                .catch((error) => {
                    process.error(
                        request,
                        response,
                        new CLASSES.NodicsError(error, null, 'ERR_SAVE_00009'),
                    );
                });
        } else {
            process.nextSuccess(request, response);
        }
    },
    /**
     * Runs each supplied value through its tenant schema validator before the next save phase.
     *
     * @param {Object} request Nodics save request.
     * @param {Object} response Pipeline response accumulator.
     * @param {Object} process Pipeline process controller.
     * @returns {Promise<void>} Resolves after all selected validators have settled.
     */
    applyValidators: async function (request, response, process) {
        this.LOG.debug('Applying configured property validators');
        let validators = this.getTenantSchemaOptions(request).validators;
        if (validators && !UTILS.isBlank(validators)) {
            let properties = Object.keys(validators);
            for (let index = 0; index < properties.length; index++) {
                let property = properties[index];
                let value = validators[property];
                if (Object.hasOwn(request.model, property) && request.model[property] != null) {
                    try {
                        let serviceName = value.substring(
                            0,
                            value.indexOf('.'),
                        );
                        let functionName = value.substring(
                            value.indexOf('.') + 1,
                            value.length,
                        );
                        await SERVICE[serviceName][functionName](
                            request.model[property],
                        );
                    } catch (error) {
                        process.error(
                            request,
                            response,
                            new CLASSES.NodicsError(
                                error,
                                null,
                                'ERR_SAVE_00011',
                            ),
                        );
                        return;
                    }
                }
            }
        }
        process.nextSuccess(request, response);
    },
    /**
     * Saves nested referenced models before saving the owning model.
     *
     * @param {Object} request Nodics save request.
     * @param {Object} response Pipeline response accumulator.
     * @param {Object} process Pipeline process controller.
     * @returns {undefined}
     */
    handleNestedModelsSave: function (request, response, process) {
        this.LOG.debug('Saving nexted models');
        let rawSchema = request.schemaModel.rawSchema;
        if (!UTILS.isBlank(rawSchema.refSchema)) {
            SERVICE.DefaultModelService.travelModels({
                request: request,
                response: response,
                models: [request.model],
                index: 0,
                callback: SERVICE.DefaultModelService.saveNestedModels,
            })
                .then((success) => {
                    process.nextSuccess(request, response);
                })
                .catch((error) => {
                    process.error(
                        request,
                        response,
                        new CLASSES.NodicsError(error, null, 'ERR_FIND_00003'),
                    );
                });
        } else {
            process.nextSuccess(request, response);
        }
    },
    /**
     * Persists the model through the generated schema model wrapper.
     *
     * @param {Object} request Nodics save request.
     * @param {Object} response Pipeline response accumulator.
     * @param {Object} process Pipeline process controller.
     * @returns {undefined}
     * @sideEffects Writes `response.success`.
     * @privacy Sensitive failures log only a fixed status; original errors remain with the existing pipeline/error owner.
     */
    saveModel: function (request, response, process) {
        this.LOG.debug('Saving model ');
        const save = Promise.resolve().then(() => this.persistModel(request));
        save.then((success) => {
            response.success = {
                code: 'SUC_SAVE_00000',
                result: success,
            };
            process.nextSuccess(request, response);
        }).catch((error) => {
            this.logSaveFailure(request, error);
            process.error(request, response, error);
        });
    },
    /**
     * Logs a fixed status for a private save and delegates ordinary errors to the logger.
     * @param {Object} request Original generated save request.
     * @param {Error} error Original provider or validation failure.
     * @returns {void}
     */
    logSaveFailure: function (request, error) {
        this.LOG.error(
            SERVICE.DefaultLoggerService?.isSensitiveRequest?.(request)
                ? 'ERR_SAVE_00000'
                : error,
        );
    },
    /**
     * Selects ordinary persistence; versioned layers override this selector only.
     * @param {Object} request Prepared generated save.
     * @returns {string} Provider method name.
     */
    resolveSaveMethod: function (request) {
        if (request.schemaModel.versioned) {
            throw new CLASSES.NodicsError(
                'ERR_SAVE_00003',
                'Version-aware save capability is unavailable',
            );
        }
        return 'saveItems';
    },
    /**
     * Preserves insertion/journal guards before variant provider selection.
     * @param {Object} request Authorized and validated generated save.
     * @returns {Promise<Object>} Native persistence result.
     */
    persistModel: async function (request) {
        if (
            request.internalPersistence !== undefined &&
            request.options?.insertOnly !== true
        ) {
            throw new CLASSES.NodicsError(
                'ERR_SAVE_00003',
                'Durable journal save requires explicit insert-only persistence',
            );
        }
        if (
            request.options?.insertOnly !== undefined &&
            typeof request.options.insertOnly !== 'boolean'
        ) {
            throw new CLASSES.NodicsError(
                'ERR_SAVE_00003',
                'insertOnly must be a boolean',
            );
        }
        if (request.options?.insertOnly === true)
            return this.insertModel(request);
        const concurrency = SERVICE.DefaultModelConcurrencyService;
        if (
            !request.schemaModel.versioned &&
            concurrency &&
            concurrency.getField(request.schemaModel.rawSchema)
        ) {
            return concurrency.execute(request, 'save');
        }
        const method = this.resolveSaveMethod(request);
        if (typeof request.schemaModel[method] !== 'function') {
            throw new CLASSES.NodicsError(
                'ERR_SAVE_00003',
                'Required save capability is unavailable',
            );
        }
        return request.schemaModel[method](request);
    },
    /**
     * Returns a fixed diagnostic category for an unsupported insert-only request.
     * The category contains no model or selector values and does not weaken any
     * admission rule.
     * @param {Object} request Prepared generated save request.
     * @returns {string|undefined} Rejection category, or undefined when admitted.
     */
    resolveInsertOnlyAdmissionFailure: function (request) {
        const model = request.schemaModel;
        const query = request.query || {};
        if (!_.isPlainObject(request.model)) return 'model-shape';
        if (!_.isPlainObject(query)) return 'query-shape';
        if (model.versioned) return 'versioned-model';
        if (SERVICE.DefaultModelConcurrencyService?.getField(model.rawSchema))
            return 'managed-concurrency';
        if (typeof model.compareAndSetItem !== 'function')
            return 'atomic-create-capability';
        if (request.options?.replaceAllMatchesByQuery === true)
            return 'replace-all';
        if (request.options?.recursive === true) return 'recursive-save';
        if (
            Object.entries(query).some(
                ([key, value]) =>
                    key.startsWith('$') ||
                    key.includes('.') ||
                    value === undefined ||
                    !_.isEqual(value, request.model[key]) ||
                    (typeof value === 'object' &&
                        value !== null &&
                        !(value instanceof Date) &&
                        typeof value.toHexString !== 'function'),
            )
        )
            return 'query-constraint';
        return undefined;
    },
    /**
     * Inserts once through the existing atomic adapter primitive after save authorization and validators.
     * Query constraints must exactly describe the new model; operators and mismatches fail closed.
     * Managed/versioned schemas retain their own lifecycle and cannot opt into this path.
     * @param {Object} request Prepared generated save request.
     * @returns {Promise<Object>} Acknowledged inserted model, never an upserted existing model.
     */
    insertModel: async function (request) {
        const model = request.schemaModel;
        const capability =
            request.internalPersistence !== undefined
                ? model.persistenceCapabilities?.()
                : undefined;
        if (
            request.internalPersistence !== undefined &&
            (request.internalPersistence !== 'DURABLE_JOURNAL' ||
                request.transactionContext ||
                model.rawSchema?.router?.enabled !== false ||
                model.rawSchema?.cache?.enabled !== false ||
                model.rawSchema?.event?.enabled !== false ||
                model.rawSchema?.credentialRetirement !== undefined ||
                capability?.contractVersion !== 1 ||
                capability.durableJournal !== true ||
                capability.primaryMajorityReadback !== true)
        ) {
            throw new CLASSES.NodicsError(
                'ERR_SAVE_00003',
                'Qualified durable journal persistence required',
            );
        }
        const admissionFailure = this.resolveInsertOnlyAdmissionFailure(request);
        if (admissionFailure) {
            throw new CLASSES.NodicsError(
                'ERR_SAVE_00003',
                'Insert-only save requires supported model and exact constraints: ' +
                    admissionFailure,
            );
        }
        return model.compareAndSetItem({
            operation: 'create',
            model: request.model,
            insertOnly: true,
            ...(request.internalPersistence
                ? { internalPersistence: request.internalPersistence }
                : {}),
            ...(request.transactionContext
                ? { transactionContext: request.transactionContext }
                : {}),
        });
    },
    /**
     * Recursively populates referenced models in the save response when requested.
     *
     * @param {Object} request Nodics save request.
     * @param {Object} response Pipeline response accumulator.
     * @param {Object} process Pipeline process controller.
     * @returns {undefined}
     */
    populateSubModels: function (request, response, process) {
        this.LOG.debug('Populating sub models');
        if (
            response.success.result &&
            request.options &&
            request.options.recursive
        ) {
            SERVICE.DefaultModelService.travelModels({
                request: request,
                response: response,
                models: [response.success.result],
                index: 0,
                callback: SERVICE.DefaultModelService.populateNestedModels,
            })
                .then((success) => {
                    process.nextSuccess(request, response);
                })
                .catch((error) => {
                    process.error(
                        request,
                        response,
                        new CLASSES.NodicsError(error, null, 'ERR_FIND_00003'),
                    );
                });
        } else {
            process.nextSuccess(request, response);
        }
    },
    /**
     * Populates schema-defined virtual properties on the saved model response.
     *
     * @param {Object} request Nodics save request.
     * @param {Object} response Pipeline response accumulator.
     * @param {Object} process Pipeline process controller.
     * @returns {undefined}
     */
    populateVirtualProperties: function (request, response, process) {
        let virtualProperties = request.schemaModel.rawSchema.virtualProperties;
        if (
            response.success.result &&
            virtualProperties &&
            !UTILS.isBlank(virtualProperties)
        ) {
            this.LOG.debug('Populating virtual properties');
            SERVICE.DefaultSchemaVirtualPropertiesHandlerService.populateVirtualProperties(
                virtualProperties,
                response.success.result,
            );
            process.nextSuccess(request, response);
        } else {
            process.nextSuccess(request, response);
        }
    },
    /**
     * Executes post-save schema validators.
     *
     * @param {Object} request Nodics save request.
     * @param {Object} response Pipeline response accumulator.
     * @param {Object} process Pipeline process controller.
     * @returns {undefined}
     */
    applyPostValidators: function (request, response, process) {
        let schemaName = request.schemaModel.schemaName;
        let validators =
            SERVICE.DefaultDatabaseConfigurationService.getSchemaValidators(
                request.tenant,
                schemaName,
            );
        if (validators && validators.postSave) {
            this.LOG.debug('Applying post model validator');
            SERVICE.DefaultValidatorService.executeValidators(
                [].concat(validators.postSave),
                request,
                response,
            )
                .then((success) => {
                    process.nextSuccess(request, response);
                })
                .catch((error) => {
                    process.error(
                        request,
                        response,
                        new CLASSES.NodicsError(error, null, 'ERR_SAVE_00010'),
                    );
                });
        } else {
            process.nextSuccess(request, response);
        }
    },
    /**
     * Executes post-save schema interceptors.
     *
     * @param {Object} request Nodics save request.
     * @param {Object} response Pipeline response accumulator.
     * @param {Object} process Pipeline process controller.
     * @returns {undefined}
     */
    applyPostInterceptors: function (request, response, process) {
        if (
            SERVICE.DefaultModelConcurrencyService &&
            SERVICE.DefaultModelConcurrencyService.wasUnchanged(request)
        ) {
            process.nextSuccess(request, response);
            return;
        }
        let schemaName = request.schemaModel.schemaName;
        let interceptors =
            SERVICE.DefaultDatabaseConfigurationService.getSchemaInterceptors(
                schemaName,
            );
        if (interceptors && interceptors.postSave) {
            this.LOG.debug('Applying post save model interceptors');
            SERVICE.DefaultInterceptorService.executeInterceptors(
                [].concat(interceptors.postSave),
                request,
                response,
            )
                .then((success) => {
                    process.nextSuccess(request, response);
                })
                .catch((error) => {
                    process.error(
                        request,
                        response,
                        new CLASSES.NodicsError(error, null, 'ERR_SAVE_00010'),
                    );
                });
        } else {
            process.nextSuccess(request, response);
        }
    },
    /**
     * Invalidates schema router cache after save.
     *
     * @param {Object} request Nodics save request.
     * @param {Object} response Pipeline response accumulator.
     * @param {Object} process Pipeline process controller.
     * @returns {undefined}
     */
    invalidateRouterCache: function (request, response, process) {
        if (
            SERVICE.DefaultModelConcurrencyService &&
            SERVICE.DefaultModelConcurrencyService.wasUnchanged(request)
        ) {
            process.nextSuccess(request, response);
            return;
        }
        let invalidation = Promise.resolve();
        try {
            let schemaModel = request.schemaModel;
            if (response.success) {
                this.LOG.debug('Invalidating router cache for modified model');
                invalidation = SERVICE.DefaultCacheService.invalidateResource({
                    tenant: request.tenant,
                    authData: request.authData,
                    moduleName: schemaModel.moduleName,
                    cacheType: 'router',
                    resourceName: schemaModel.schemaName,
                })
                    .then((success) => {
                        this.LOG.debug(
                            'Cache for router: ' +
                                schemaModel.schemaName +
                                ' has been flushed cuccessfully',
                        );
                    })
                    .catch((error) => {
                        this.LOG.warn(
                            'Cache for router: ' +
                                schemaModel.schemaName +
                                ' has not been flushed cuccessfully',
                            error.message,
                        );
                    });
            }
        } catch (error) {
            this.LOG.error('Facing issue while invalidating router cache ');
            this.LOG.error(error);
        }
        invalidation.then(() => process.nextSuccess(request, response));
    },
    /**
     * Invalidates schema item cache after save.
     *
     * @param {Object} request Nodics save request.
     * @param {Object} response Pipeline response accumulator.
     * @param {Object} process Pipeline process controller.
     * @returns {undefined}
     */
    invalidateItemCache: function (request, response, process) {
        if (
            SERVICE.DefaultModelConcurrencyService &&
            SERVICE.DefaultModelConcurrencyService.wasUnchanged(request)
        ) {
            process.nextSuccess(request, response);
            return;
        }
        let invalidation = Promise.resolve();
        try {
            let schemaModel = request.schemaModel;
            if (
                response.success &&
                schemaModel.cache &&
                schemaModel.cache.enabled
            ) {
                this.LOG.debug('Invalidating item cache for modified model');
                invalidation = SERVICE.DefaultCacheService.invalidateResource({
                    tenant: request.tenant,
                    authData: request.authData,
                    moduleName: schemaModel.moduleName,
                    cacheType: 'schema',
                    resourceName: schemaModel.schemaName,
                })
                    .then((success) => {
                        this.LOG.debug(
                            'Cache for schema: ' +
                                schemaModel.schemaName +
                                ' has been flushed cuccessfully',
                        );
                    })
                    .catch((error) => {
                        this.LOG.warn(
                            'Cache for schema: ' +
                                schemaModel.schemaName +
                                ' has not been flushed cuccessfully',
                            error.message,
                        );
                    });
            }
        } catch (error) {
            this.LOG.error('Facing issue while invalidating item cache ');
            this.LOG.error(error);
        }
        invalidation.then(() => process.nextSuccess(request, response));
    },
    /**
     * Publishes schema save events after successful persistence.
     *
     * @param {Object} request Nodics save request.
     * @param {Object} response Pipeline response accumulator.
     * @param {Object} process Pipeline process controller.
     * @returns {undefined}
     */
    triggerModelChangeEvent: function (request, response, process) {
        if (
            SERVICE.DefaultModelConcurrencyService &&
            SERVICE.DefaultModelConcurrencyService.wasUnchanged(request)
        ) {
            process.nextSuccess(request, response);
            return;
        }
        try {
            let schemaModel = request.schemaModel;
            if (
                response.success.result &&
                schemaModel.rawSchema.event &&
                schemaModel.rawSchema.event.enabled
            ) {
                this.LOG.debug('Triggering event for modified model');
                let event = {
                    tenant: request.tenant,
                    event: schemaModel.schemaName + 'Save',
                    sourceName: schemaModel.moduleName,
                    sourceId: CONFIG.get('nodeId'),
                    target: schemaModel.moduleName,
                    state: 'NEW',
                    type: schemaModel.rawSchema.event.type || 'ASYNC',
                    targetType:
                        schemaModel.rawSchema.event.targetType ||
                        ENUMS.TargetType.MODULE_NODES.key,
                    active: true,
                    data: {
                        schemaName: schemaModel.schemaName,
                        modelName: schemaModel.modelName,
                        propertyName: schemaModel.rawSchema.definition.code
                            ? 'code'
                            : '_id',
                        models: [
                            response.success.result.code ||
                                response.success.result._id,
                        ],
                    },
                };
                this.LOG.debug(
                    'Pushing event for item created : ' +
                        schemaModel.schemaName,
                );
                SERVICE.DefaultEventService.publish(event)
                    .then((success) => {
                        this.LOG.debug('Event successfully posted');
                    })
                    .catch((error) => {
                        this.LOG.error(
                            'While posting model change event : ',
                            error,
                        );
                    });
            }
        } catch (error) {
            this.LOG.error('Facing issue while pushing save event : ', error);
        }
        process.nextSuccess(request, response);
    },
};
