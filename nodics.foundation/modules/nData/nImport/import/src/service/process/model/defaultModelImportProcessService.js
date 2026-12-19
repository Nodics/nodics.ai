/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');
const managedImportSnapshots = new WeakMap();
const admittedOperationMetadata = new WeakMap();
const modelFailureStages = new WeakMap();

/**
 * @module nodics.foundation/modules/nData/nImport/import/src/service/process/model/defaultModelImportProcessService
 * @description Implements nData default model import process service business behavior and extension logic.
 * @layer service
 * @owner import
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    /** Consumes a content-free stage recorded only by the exact model pipeline request; no caller field is authority. */
    takeModelFailureStage: function (request) {
        const stage = modelFailureStages.get(request);
        modelFailureStages.delete(request);
        return stage;
    },

    /** Returns private content-free placement only for the exact currently awaited generated operation request. @param {Object} request Exact schema-service request. @returns {Object|undefined} Frozen metadata. @override Preserve request identity and transient lifetime; never accept body markers. */
    readAdmittedOperationMetadata: function (request) {
        return request && typeof request === 'object' ? admittedOperationMetadata.get(request) : undefined;
    },
    /** Revalidates an explicitly placed immutable header with the configured capability owner, then admits only the awaited generated request. @param {Object} request Internal model-import request. @param {Object} operationRequest Exact generated schema-service request. @param {Object} schemaService Existing generated service. @returns {Promise<Object>} Existing operation result. */
    executeAdmittedSchemaOperation: async function (request, operationRequest, schemaService) {
        const options = request.header.options;
        const operation = options.operation;
        const hasPlacement = options.enterpriseCode !== undefined;
        let metadata;
        if (hasPlacement) {
            metadata = SERVICE.DefaultDataReleaseService?.readTrustedOperationMetadata(request);
            if (!metadata) throw new CLASSES.DataImportError('ERR_IMP_00003', 'Import placement requires exact immutable source-header provenance');
            const providerName = CONFIG.get('data')?.dataReleases?.targetValidators?.[metadata.moduleName];
            const provider = providerName && SERVICE[providerName];
            let admitted;
            if (provider && typeof provider.validateImportTarget === 'function') {
                try { admitted = await provider.validateImportTarget(metadata); }
                catch (error) { throw SERVICE.DefaultDataReleaseService.targetAdmissionError(error); }
            }
            if (admitted !== true)
                throw new CLASSES.DataImportError('ERR_IMP_00003', 'Import placement owner did not admit the operation');
        }
        try {
            if (metadata) admittedOperationMetadata.set(operationRequest, metadata);
            const releases = SERVICE.DefaultDataReleaseService;
            if (typeof releases?.executeStagedSourceOperation === 'function')
                return await releases.executeStagedSourceOperation(request, operationRequest, schemaService);
            if (typeof releases?.executeIdentityAuthorityOperation === 'function')
                return await releases.executeIdentityAuthorityOperation(request, operationRequest, schemaService);
            return await schemaService[operation](operationRequest);
        } finally {
            admittedOperationMetadata.delete(operationRequest);
        }
    },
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
        modelFailureStages.set(request, "REQUEST");
        this.LOG.debug('Validating request');
        if (!request.header) {
            process.error(request, response, new CLASSES.DataImportError('ERR_IMP_00003', 'Please validate request. Mandate property header not have valid value'));
        } else if (!request.dataModel) {
            process.error(request, response, new CLASSES.DataImportError('ERR_IMP_00003', 'Please validate request. Mandate property dataModel not have valid value'));
        } else if (!request.header.options?.schemaName && !request.header.options?.indexName) {
            process.error(request, response, new CLASSES.DataImportError('ERR_IMP_00003', 'Please validate request. Both schemaName and indexName can not be null or empty'));
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**

     * Retrieves raw schema information.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    loadRawSchema: function (request, response, process) {
        modelFailureStages.set(request, "SCHEMA");
        this.LOG.debug('Loading raw schema for header');
        let header = request.header;
        if (header.options.schemaName) {
            header.rawSchema = this.resolveRawSchema(header.options.moduleName, header.options.schemaName);
            header.localSchemaAvailable = Boolean(header.rawSchema);
            const preparation = header.rawSchema?.dataRelease?.samplePreparation;
            if (preparation && request.importRun?.dataType === 'sample') {
                try {
                    // Only the loaded owner schema chooses the service. A preview never claims a receipt.
                    const startedAt = request.importRun.validationOnly === true ? request.importRun.startedAt :
                        SERVICE.DefaultDataReleaseService.admittedSampleStart(request);
                    const prepare = row => SERVICE[preparation].prepareSampleRow(row, startedAt);
                    request.dataModel = Array.isArray(request.dataModel) ? request.dataModel.map(prepare) : prepare(request.dataModel);
                } catch (error) {
                    return process.error(request, response, error);
                }
            }
            const parent = header.rawSchema?.dataRelease?.importParent;
            if (parent) {
                modelFailureStages.set(request, "SCHEMA_REFERENCES");
                // Bind owner-derived fields before import property admission and query expansion.
                return Promise.resolve().then(async () => {
                    const scope = SERVICE.DefaultDataReleaseService?.readTrustedOperationMetadata?.(request);
                    const parentContext = SERVICE.DefaultDataReleaseService?.admittedParentContext?.(request);
                    const models = Array.isArray(request.dataModel) ? request.dataModel : [request.dataModel];
                    const owner = SERVICE[parent.service];
                    const prepared = await owner.prepareImportRows({
                        tenant: request.tenant, authData: request.authData, enterpriseCode: scope?.enterpriseCode,
                        actorEnterprise: parentContext?.actorEnterprise, childScopes: parentContext?.childScopes, operation: header.options.operation
                    }, models, parentContext?.parents || []);
                    request.header = { ...header, query: owner.scopedImportQuery(header.query, header.options.operation, prepared) };
                    request.dataModel = Array.isArray(request.dataModel) ? prepared : prepared[0];
                }).then(() => process.nextSuccess(request, response), error => process.error(request, response, error));
            }
        }
        process.nextSuccess(request, response);
    },

    /**
     * Hydrates declarative media release records with storage-owned fields.
     *
     * Media data files declare only business metadata plus an import-only
     * `asset.sourceFile`. nImport resolves the physical artifact, asks nMedia
     * storage to place it, and removes the authoring marker before normal
     * schema access policy and persistence continue.
     *
     * @param {Object} request Import request.
     * @param {Object} response Pipeline response accumulator.
     * @param {Object} process Pipeline process controller.
     * @returns {undefined}
     */
    hydrateMediaReleaseAsset: function (request, response, process) {
        modelFailureStages.set(request, "MEDIA");
        if (!SERVICE.DefaultMediaReleaseAssetHydrationService ||
            typeof SERVICE.DefaultMediaReleaseAssetHydrationService.hydrateRequest !== 'function') {
            process.nextSuccess(request, response);
            return;
        }
        return SERVICE.DefaultMediaReleaseAssetHydrationService.hydrateRequest(request).then(success => {
            return process.nextSuccess(request, response);
        }, error => {
            process.error(request, response, new CLASSES.DataImportError(error,
                'Media release asset preparation failed', 'ERR_IMP_00003'));
        });
    },

    /**
     * Resolves the raw schema for a model import target.
     *
     * @param {string} moduleName Header module name.
     * @param {string} schemaName Header schema name.
     * @returns {Object|undefined} Resolved raw schema.
     */
    resolveRawSchema: function (moduleName, schemaName) {
        return this.resolveImportSchemaOwner(moduleName, schemaName)?.schema;
    },

    /** Uses an explicitly identified effective schema first, with a unique active owner for composed headers. */
    resolveImportSchemaOwner: function (preferredName, schemaName, allowFallback = true) {
        const owns = (name, owner) => owner?.rawSchema && Object.hasOwn(owner.rawSchema, schemaName) &&
            (!NODICS.isModuleActive || NODICS.isModuleActive(name));
        const preferred = NODICS.getModule(preferredName);
        if (owns(preferredName, preferred)) return { name: preferredName, owner: preferred, schema: preferred.rawSchema[schemaName] };
        if (!allowFallback) return;
        let match;
        for (const [name, owner] of Object.entries(NODICS.getModules?.() || {})) {
            if (!owns(name, owner)) continue;
            if (match && match.owner !== owner) {
                throw new CLASSES.DataImportError('ERR_IMP_00003', 'A composed schema reference requires one active owner: ' + schemaName);
            }
            match ||= { name, owner, schema: owner.rawSchema[schemaName] };
        }
        return match;
    },

    /** A browser file or stored file template cannot edit an aggregate owned by a dedicated command. */
    assertMediaTargetWritable: function (schema) {
        if (schema?.backoffice?.mutationMode === 'READ_ONLY') {
            throw new CLASSES.DataImportError('ERR_IMP_00009',
                'This record is read-only. Use its owning workflow to make changes.');
        }
    },

    /**
     * Enforces runtime schema/property import policies before relation resolution and insert.
     *
     * @param {Object} request Nodics import request containing header and dataModel.
     * @param {Object} response Pipeline response accumulator.
     * @param {Object} process Pipeline process controller.
     * @returns {undefined}
     */
    enforceImportAccessPolicies: function (request, response, process) {
        modelFailureStages.set(request, "ACCESS");
        this.LOG.debug('Applying import access policies');
        let header = request.header;
        if (request.importRun?.mediaSource) {
            try {
                this.assertMediaTargetWritable(header.rawSchema);
            } catch (error) {
                return process.error(request, response, error);
            }
        }
        if (!header.options.schemaName || !header.rawSchema ||
            !SERVICE.DefaultSchemaWriteAccessPolicyService ||
            typeof SERVICE.DefaultSchemaWriteAccessPolicyService.enforceImportPolicies !== 'function') {
            process.nextSuccess(request, response);
            return;
        }
        return SERVICE.DefaultSchemaWriteAccessPolicyService.enforceImportPolicies({
            tenant: request.tenant,
            authData: {
                userGroups: header.options.userGroups
            },
            schemaModel: {
                moduleName: header.options.moduleName,
                schemaName: header.options.schemaName,
                rawSchema: header.rawSchema
            },
            model: request.dataModel,
            importRun: request.importRun
        }, response).then(success => {
            return process.nextSuccess(request, response);
        }, error => {
            process.error(request, response, new CLASSES.DataImportError(error, 'Import payload violates schema access policy', 'ERR_IMP_00003'));
        });
    },

    /**
     * Normalizes finalized import scalar values using the effective schema
     * before generated persistence executes. Finalized JavaScript imports can
     * cross a JSON boundary, so dates and scalar values need the same runtime
     * casting protection normal API payloads receive.
     *
     * @param {Object} header Effective import header carrying raw schema.
     * @param {Object[]} models Import records.
     * @returns {Object[]} Normalized import records.
     */
    normalizeModelsForSchema: function (header, models) {
        let definition = header && header.rawSchema && header.rawSchema.definition || {};
        return (models || []).map(model => this.normalizeModelForSchema(definition, model));
    },

    /**
     * Normalizes one model according to scalar schema definitions.
     *
     * @param {Object} definition Effective schema definition map.
     * @param {Object} model Import model.
     * @returns {Object} Normalized model.
     */
    normalizeModelForSchema: function (definition, model) {
        if (!model || typeof model !== 'object') return model;
        let normalized = Object.assign({}, model);
        Object.keys(definition || {}).forEach(propertyName => {
            if (normalized[propertyName] === undefined || normalized[propertyName] === null) return;
            let property = definition[propertyName] || {};
            normalized[propertyName] = this.normalizeScalarValue(property.type, normalized[propertyName]);
        });
        return normalized;
    },

    /**
     * Normalizes one scalar value for generated schema persistence.
     *
     * @param {string} type Nodics schema scalar type.
     * @param {*} value Import value.
     * @returns {*} Normalized value.
     */
    normalizeScalarValue: function (type, value) {
        const dateOnly = type === 'date' || (Array.isArray(type) && type.length === 2 &&
            type.includes('date') && type.includes('null'));
        if (dateOnly && typeof value === 'string') {
            let parsed = new Date(value);
            return Number.isNaN(parsed.getTime()) ? value : parsed;
        }
        if (value === null || value === undefined) return value;
        const integer = type === 'int' || type === 'integer';
        if (integer || type === 'number' || type === 'float' || type === 'double') {
            const text = typeof value === 'string' ? value.trim() : undefined;
            const syntax = integer ? /^[+-]?\d+(?:\.0+)?$/u : /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/iu;
            const parsed = text !== undefined && syntax.test(text) ? Number(text) : value;
            if (integer ? !Number.isSafeInteger(parsed) : !Number.isFinite(parsed))
                throw new TypeError(integer ? 'Import value must be a safe integer' : 'Import value must be a finite number');
            return parsed;
        }
        if ((type === 'bool' || type === 'boolean') && typeof value === 'string') {
            if (value.toLowerCase() === 'true') return true;
            if (value.toLowerCase() === 'false') return false;
        }
        return value;
    },

    /**

     * Executes populate schema dependancies behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    populateSchemaDependancies: function (request, response, process) {
        modelFailureStages.set(request, "SCHEMA_REFERENCES");
        this.LOG.debug('Populating all schema dependancies');
        let header = request.header;
        if (header.macros && header.rawSchema) {
            if (header.rawSchema.refSchema) {
                return this.resolveRelationsForModels(request, response, {
                    header: header,
                    refSchema: header.rawSchema.refSchema,
                    macros: header.macros,
                    models: UTILS.isArray(request.dataModel) ? request.dataModel.slice() : [request.dataModel]
                }).then(() => process.nextSuccess(request, response), error => process.error(request, response, error));
            } else {
                this.LOG.warn('Macros definition can not be used without schema ref definition');
                process.nextSuccess(request, response);
            }
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**
     * Resolves configured relation macros for every record in an import batch.
     *
     * @param {Object} request Import request.
     * @param {Object} response Pipeline response accumulator.
     * @param {Object} options Relation resolution options.
     * @returns {Promise<boolean>} Resolves when all models have relation values resolved.
     */
    resolveRelationsForModels: async function (request, response, options) {
        const staged = [];
        for (const model of options.models || []) {
            const resolved = { ...model };
            await this.resolveRelation({ ...request, dataModel: resolved }, response, {
                header: options.header, refSchema: options.refSchema, properties: Object.keys(options.macros), macros: options.macros
            });
            staged.push({ model, resolved });
        }
        for (const { model, resolved } of staged) Object.assign(model, resolved);
        return true;
    },

    /**

     * Retrieves relation information.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} options Method input.

     * @returns {*} Method result.

     */

    resolveRelation: async function (request, response, options) {
        const model = request.dataModel;
        for (const property of options.properties || []) {
            const refObject = options.refSchema[property];
            if (!refObject || !model[property]) continue;
            const macro = options.macros[property];
            if (refObject.type === 'one') {
                const values = await this.resolveOneToOneRelation(request, response, { refObject, model, property, value: model[property], macro });
                model[property] = values[0];
            } else {
                model[property] = await this.resolveOneToManyRelation(request, response, { refObject, model, property, values: model[property], macro, result: [] });
            }
        }
        return true;
    },

    /**

     * Retrieves one to one relation information.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} options Method input.

     * @returns {*} Method result.

     */

    resolveOneToOneRelation: function (request, response, options) {
        return this.fetchModel(request, response, { property: options.property, value: options.value, macro: options.macro });
    },

    /**

     * Retrieves one to many relation information.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} options Method input.

     * @returns {*} Method result.

     */

    resolveOneToManyRelation: async function (request, response, options) {
        const result = [...options.result];
        if (!Array.isArray(options.values)) throw new CLASSES.DataImportError('ERR_IMP_00003', 'A collection reference requires an array');
        for (const value of options.values) {
            const rows = await this.fetchModel(request, response, { property: options.property, value, macro: options.macro });
            result.push(rows[0]);
        }
        return result;
    },

    /**

     * Retrieves model information.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} options Method input.

     * @returns {*} Method result.

     */

    fetchModel: async function (request, response, options) {
        let values = options.value.split(':');
        let query = {};
        let properties = Object.keys(options.macro.rule);
        for (let count = 0; count < properties.length; count++) {
            let propertyName = properties[count];
            let propertyObject = options.macro.rule[propertyName];
            const type = typeof propertyObject.type === 'string' ? propertyObject.type.toLowerCase() : undefined;
            const value = values[propertyObject.index];
            if (value === undefined) throw new CLASSES.DataImportError('ERR_IMP_00003', 'Missing import reference selector');
            const numericOrBoolean = ['number', 'float', 'double', 'integer', 'int', 'boolean', 'bool'].includes(type);
            const normalized = numericOrBoolean ? this.normalizeScalarValue(type, value) : value;
            if ((type === 'boolean' || type === 'bool') && typeof normalized !== 'boolean')
                throw new CLASSES.DataImportError('ERR_IMP_00003', 'Invalid boolean import reference selector');
            query[propertyName] = normalized;
        }
        if (!properties.length) throw new CLASSES.DataImportError('ERR_IMP_00003', 'A reference requires an exact selector');
        const returnField = options.macro.options.returnProperty || '_id';
        const projection = Object.fromEntries([...properties, returnField].map(field => [field, 1]));
        const owner = SERVICE['Default' + options.macro.options.model.toUpperCaseFirstChar() + 'Service'];
        const result = await owner.get({
            tenant: request.tenant,
            authData: { userGroups: request.header.options.userGroups },
            searchOptions: { pageSize: 2, pageNumber: 1, projection },
            options: { ...request.options, recursive: false, skipItemCache: true },
            query
        });
        const rows = result?.result;
        if (result?.code !== 'SUC_FIND_00000' || !UTILS.isAcknowledgedGeneratedFind(result) ||
            !Array.isArray(rows) || rows.length > 1 ||
            [result.count, result.total, result.totalCount].some(count => count !== undefined && count !== rows.length))
            throw new CLASSES.DataImportError('ERR_IMP_00001', 'The reference query did not confirm one exact selection');
        if (!rows.length) {
            const error = new CLASSES.DataImportError('ERR_IMP_00001', 'The referenced record is unavailable');
            error.metadata = { ...error.metadata, importRetry: { kind: 'DEPENDENCY', writeOutcome: 'NOT_APPLIED' } };
            throw error;
        }
        const row = rows[0];
        if (!row || (row.tenant !== undefined && row.tenant !== request.tenant) || properties.some(field => !_.isEqual(_.get(row, field), query[field])) || _.get(row, returnField) == null)
            throw new CLASSES.DataImportError('ERR_IMP_00001', 'The reference owner returned a different or incomplete record');
        return [_.get(row, returnField)];
    },

    /**

     * Executes populate search dependancies behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    populateSearchDependancies: function (request, response, process) {
        modelFailureStages.set(request, "SEARCH_REFERENCES");
        this.LOG.debug('Populating all search dependancies');
        process.nextSuccess(request, response);
    },

    /**

     * Updates model information.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    insertModel: function (request, response, process) {
        modelFailureStages.set(request, "PERSIST");
        const options = request.header.options;
        const models = Array.isArray(request.dataModel) ? request.dataModel.slice() : [request.dataModel];
        const local = NODICS.isModuleActive(options.moduleName);
        let pending;
        if (local && options.schemaName && request.header.localSchemaAvailable !== false) {
            pending = this.insertLocalSchemaModel(request, models);
        } else if (local && !options.schemaName && options.indexName) {
            pending = this.insertLocalSearchModel(request, models);
        } else {
            pending = this.insertRemoteModel(request, models);
        }
        return pending.then(success => {
            response.success = success;
            return process.nextSuccess(request, response);
        }, error => process.error(request, response, error));
    },
    /**
     * Updates local schema model information.
     *
     * @param {*} request Method input.
     * @param {*} models Method input.
     * @returns {*} Method result.
     */
    insertLocalSchemaModel: function (request, models) {
        let header = request.header;
        models = this.normalizeModelsForSchema(header, models);
        return this.ensureLocalSchemaService(request).then(schemaService => {
            return this.reconcileContentPackVersions(request, schemaService, models)
                .then(versionedModels => this.reconcileManagedRevisions(request, schemaService, versionedModels))
                .then(reconciledModels => {
                return {
                    schemaService: schemaService,
                    reconciledModels: reconciledModels
                };
            });
        }).then(importContext => {
            let schemaService = importContext.schemaService;
            let reconciledModels = importContext.reconciledModels;
            if (header.options.operation === 'update' && reconciledModels.length !== 1) {
                throw new CLASSES.DataImportError('ERR_IMP_00003',
                    'A generated update import requires exactly one model per dispatch');
            }
            const query = header.options.operation === 'update'
                ? this.resolveImportModelQuery(header.query, reconciledModels[0])
                : header.query;
            if (header.options.operation === 'update' &&
                (!Object.keys(query).length || Object.values(query).some(value => value === undefined))) {
                throw new CLASSES.DataImportError('ERR_IMP_00003', 'A generated update import requires a resolved selector');
            }
            let options = Object.assign({}, request.options || {});
            if (header.options.insertOnly !== undefined && typeof header.options.insertOnly !== 'boolean')
                throw new CLASSES.DataImportError('ERR_IMP_00003', 'The import header insertOnly option must be a boolean');
            if (header.options.insertOnly === true) {
                if (header.options.operation !== 'saveAll')
                    throw new CLASSES.DataImportError('ERR_IMP_00003', 'An insert-only import requires the generated saveAll operation');
                options.insertOnly = true;
            }
            if (header.options.operation === 'update') options.returnModified = true;
            delete options.allowCmsAssociationReplacement;
            delete options.replaceAllMatchesByQuery;
            delete options.replaceArraysOnVersionMerge;
            delete options.governedVersionedImport;
            const cms = header.options.moduleName === 'cms' && typeof NODICS.getModule === 'function' && NODICS.getModule('cms');
            const ownsCmsTarget = header.options.moduleName === 'cms' &&
                cms && cms.rawSchema && cms.rawSchema[header.options.schemaName] === header.rawSchema;
            if (this.isGovernedContentPackRun(request) && ownsCmsTarget) {
                options.allowCmsAssociationReplacement = true;
                options.replaceAllMatchesByQuery = true;
                options.replaceArraysOnVersionMerge = true;
            }
            if (this.isGovernedContentPackRun(request)) {
                if (header.rawSchema && header.rawSchema.isVersionedEnabled === true) {
                    options.governedVersionedImport = true;
                }
            }
            return this.executeAdmittedSchemaOperation(request, {
                tenant: request.tenant,
                authData: {
                    userGroups: header.options.userGroups
                },
                options: options,
                searchOptions: request.searchOptions,
                query: query,
                models: reconciledModels,
                ...(header.options.operation === 'update' ? { model: reconciledModels[0] } : {}),
                suppressRetryErrorLog: request.suppressRetryErrorLog === true
            }, schemaService).then(
                receipt => this.readSchemaOperationResult(receipt, header.options.operation, options.insertOnly === true),
                error => { throw new CLASSES.DataImportError(error); }
            );
        });
    },

    /** Reads the generated mutation acknowledgement while retaining the ordinary bulk-save partial result contract. */
    readSchemaOperationResult: function (receipt, operation, insertOnly) {
        const result = receipt?.result;
        const codes = { save: 'SUC_SAVE_00000', saveAll: 'SUC_SAVE_00000', update: 'SUC_UPD_00000', remove: 'SUC_DEL_00000' };
        const errors = receipt?.errors;
        const partial = operation === 'saveAll' && !insertOnly && receipt?.code === 'SUC_SAVE_00001' &&
            Array.isArray(errors) && errors.length > 0 && Array.isArray(result) && result.length > 0;
        const hasErrors = list => list !== undefined && (!Array.isArray(list) || list.length > 0);
        // Save rows are business records. Only the envelope and driver mutation result carry write evidence.
        const denied = value => value && (value.error || value.failed === true || value.acknowledged === false ||
            value.ok === 0 || value.writeConcernError || hasErrors(value.writeErrors) || hasErrors(value.writeConcernErrors));
        const expected = Object.hasOwn(codes, operation) ? codes[operation] : undefined;
        const opaqueResult = operation === 'update' || operation === 'remove' ? result : undefined;
        const matchesCode = receipt?.code === undefined ? !insertOnly :
            expected ? receipt.code === expected : /^SUC_/.test(receipt.code);
        const accepted = receipt && !Object.hasOwn(receipt, 'data') && !denied(receipt) && !denied(opaqueResult) &&
            opaqueResult?.success !== false && !hasErrors(opaqueResult?.errors) &&
            (partial || (matchesCode && receipt.success !== false && !hasErrors(errors)));
        if (accepted) {
            if (operation === 'update' && Number.isSafeInteger(result?.matchedCount) && result.matchedCount > 0 &&
                (result.modifiedCount === undefined || Number.isSafeInteger(result.modifiedCount) &&
                    result.modifiedCount >= 0 && result.modifiedCount <= result.matchedCount) &&
                Array.isArray(result.models) && result.models.length === result.matchedCount) return result.models;
            if (Array.isArray(result) && result.length > 0) return result;
            if (operation === 'remove' && result) return result;
        }
        if (Array.isArray(errors) && errors.length) {
            const declarations = operation === 'saveAll' &&
                SERVICE.DefaultModelsSaveInitializerService?.takePrivateRetryDeclarations?.(receipt);
            if (declarations?.length === errors.length &&
                declarations.every(declaration => SERVICE.DefaultImportRetryPolicyService?.canRetry(declaration))) {
                const batch = new CLASSES.DataImportError('ERR_IMP_00010');
                for (const declaration of declarations) {
                    const cause = new CLASSES.DataImportError(declaration);
                    cause.responseCode = declaration.responseCode;
                    batch.add(cause);
                }
                throw batch;
            }
            const error = new CLASSES.DataImportError(errors[0]);
            for (const item of errors.slice(1)) error.add(new CLASSES.DataImportError(item));
            throw error;
        }
        throw new CLASSES.DataImportError('ERR_IMP_00001', 'The selected schema operation was not confirmed');
    },

    /**
     * Ensures a generated schema service exists for an active local import target.
     *
     * Some runtime compositions activate optional accelerator schemas without
     * pre-generating their runtime service artifact. Import must create the
     * same local model/service contract used by schema activation instead of
     * failing with an opaque JavaScript `undefined.saveAll` error.
     *
     * @param {Object} request Import request carrying the current header.
     * @returns {Promise<Object>} Resolved generated schema service.
     * @throws {CLASSES.DataImportError} When the local schema cannot be activated.
     */
    ensureLocalSchemaService: function (request) {
        let header = request.header;
        let schemaName = header.options.schemaName;
        let serviceName = 'Default' + schemaName.toUpperCaseFirstChar() + 'Service';
        let operation = header.options.operation;
        let schemaService = SERVICE[serviceName];
        if (schemaService && typeof schemaService[operation] === 'function') {
            return Promise.resolve(schemaService);
        }
        if (!header.rawSchema) {
            return Promise.reject(new CLASSES.DataImportError('ERR_IMP_00003',
                'Target schema service operation not found: ' + serviceName + '.' + operation));
        }
        return this.ensureLocalSchemaModel(request).then(() => {
            return this.ensureRuntimeSchemaService(request);
        }).then(() => {
            return this.ensureReferencedSchemaServices(request, {});
        }).then(() => {
            schemaService = SERVICE[serviceName];
            if (!schemaService || typeof schemaService[operation] !== 'function') {
                throw new CLASSES.DataImportError('ERR_IMP_00003',
                    'Target schema service operation not found after generation: ' + serviceName + '.' + operation);
            }
            return schemaService;
        }).catch(error => {
            throw new CLASSES.DataImportError(error, 'Target schema runtime generation failed for import: ' +
                header.options.moduleName + '.' + schemaName, 'ERR_IMP_00003');
        });
    },

    /**
     * Ensures the active local module has a database model for the import
     * schema. This is intentionally scoped to the current import schema; it does
     * not activate routers, facades, or any externally exposed API contract.
     *
     * @param {Object} request Import request carrying the current header.
     * @returns {Promise<boolean>} Resolved when the model is available.
     */
    ensureLocalSchemaModel: function (request) {
        let header = request.header;
        let moduleName = header.options.moduleName;
        let schemaName = header.options.schemaName;
        let modelName = UTILS.createModelName(schemaName);
        let moduleObject = NODICS.getModule(moduleName);
        if (!moduleObject || !moduleObject.rawSchema || !moduleObject.rawSchema[schemaName] ||
            !SERVICE.DefaultDatabaseModelHandlerService || !SERVICE.DefaultDatabaseConfigurationService) {
            return Promise.reject(new CLASSES.DataImportError('ERR_IMP_00003',
                'Target schema model not available for import: ' + moduleName + '.' + schemaName));
        }
        let existingModels = this.getAvailableRuntimeModels(moduleName, request.tenant);
        if (existingModels && existingModels[modelName]) {
            return Promise.resolve(true);
        }
        if (!moduleObject.models) {
            moduleObject.models = {};
        }
        if (!moduleObject.models[request.tenant]) {
            moduleObject.models[request.tenant] = {};
        }
        return SERVICE.DefaultDatabaseModelHandlerService.buildModel({
            tntCode: request.tenant,
            moduleName: moduleName,
            schemaName: schemaName,
            moduleObject: moduleObject,
            dataBase: SERVICE.DefaultDatabaseConfigurationService.getTenantDatabase(moduleName, request.tenant),
            schemas: [schemaName]
        });
    },

    /**
     * Safely reads generated runtime models without leaking raw registry
     * dereference errors when a module or tenant has not been initialized.
     *
     * @param {string} moduleName Owning module name.
     * @param {string} tenant Tenant code.
     * @returns {Object|null} Generated model map, when available.
     */
    getAvailableRuntimeModels: function (moduleName, tenant) {
        let moduleObject = NODICS.getModule(moduleName);
        if (!moduleObject || !moduleObject.models || !moduleObject.models[tenant]) return null;
        try {
            return NODICS.getModels(moduleName, tenant) || null;
        } catch (error) {
            return null;
        }
    },

    /**
     * Resolves one generated model or fails with a controlled import error.
     *
     * @param {string} moduleName Owning module name.
     * @param {string} modelName Generated model registry key.
     * @param {Object} request Generated service request.
     * @returns {Object} Generated schema model.
     */
    requireRuntimeSchemaModel: function (moduleName, modelName, request) {
        let models = this.getAvailableRuntimeModels(moduleName, request.tenant);
        if (models && models[modelName]) return models[modelName];
        throw new CLASSES.DataImportError('ERR_IMP_00003',
            'Runtime schema model not available for import: ' + moduleName + '.' + modelName);
    },

    /**
     * Ensures a runtime schema service exists and is registered in SERVICE.
     *
     * @param {Object} request Import request carrying the current header.
     * @returns {Promise<boolean>} Resolved when the service is available.
     */
    ensureRuntimeSchemaService: function (request) {
        let header = request.header;
        let moduleName = header.options.moduleName;
        let schemaName = header.options.schemaName;
        let modelName = UTILS.createModelName(schemaName);
        let serviceName = 'Default' + schemaName.toUpperCaseFirstChar() + 'Service';
        let operation = header.options.operation;
        let schemaService = SERVICE[serviceName];
        if (schemaService && typeof schemaService[operation] === 'function') {
            return Promise.resolve(true);
        }
        if (!SERVICE.DefaultPipelineService) {
            return Promise.reject(new CLASSES.DataImportError('ERR_IMP_00003',
                'Runtime pipeline service is unavailable for import: ' + serviceName));
        }
        let runtimeSchemaService = this.createRuntimeSchemaService(moduleName, modelName);
        SERVICE[serviceName] = schemaService ? Object.assign(runtimeSchemaService, schemaService) : runtimeSchemaService;
        return Promise.resolve(true);
    },

    /**
     * Ensures import-scoped services exist for schemas referenced by a target
     * schema so nested object saves can use the normal generated-service shape
     * during fresh bootstrap.
     *
     * @param {Object} request Import request carrying the active raw schema.
     * @param {Object} visited Recursion guard keyed by module and schema.
     * @returns {Promise<boolean>} Resolved when referenced services are available.
     */
    ensureReferencedSchemaServices: function (request, visited) {
        let header = request.header || {};
        let rawSchema = header.rawSchema || {};
        let refSchema = rawSchema.refSchema || {};
        let chain = Promise.resolve(true);
        _.each(refSchema, (propertyObject, referencePropertyName) => {
            chain = chain.then(() => {
                if (!propertyObject || propertyObject.enabled === false || !propertyObject.schemaName) {
                    return true;
                }
                if (request.dataModel !== undefined &&
                    !this.hasPersistableNestedReference(request.dataModel, referencePropertyName, propertyObject)) {
                    return true;
                }
                let schemaName = propertyObject.schemaName;
                const explicitOwner = propertyObject.moduleName || propertyObject.targetModule;
                const selected = this.resolveImportSchemaOwner(explicitOwner || header.options.moduleName, schemaName, !explicitOwner);
                const moduleName = selected?.name || explicitOwner || header.options.moduleName;
                let visitKey = moduleName + '.' + schemaName;
                if (visited[visitKey]) return true;
                visited[visitKey] = true;
                const relatedRawSchema = selected?.schema;
                if (!relatedRawSchema) {
                    return Promise.reject(new CLASSES.DataImportError('ERR_IMP_00003',
                        'Referenced schema model not available for import: ' + moduleName + '.' + schemaName));
                }
                let relatedRequest = Object.assign({}, request, {
                    header: {
                        rawSchema: relatedRawSchema,
                        options: Object.assign({}, header.options, {
                            moduleName: moduleName,
                            schemaName: schemaName,
                            operation: 'saveAll'
                        })
                    }
                });
                return this.ensureLocalSchemaModel(relatedRequest).then(() => {
                    return this.ensureRuntimeSchemaService(relatedRequest);
                }).then(() => {
                    return this.ensureReferencedSchemaServices(relatedRequest, visited);
                });
            });
        });
        return chain;
    },

    /**
     * Detects whether import data carries nested records that require generated
     * reference services. Lightweight descriptors are already portable refs.
     *
     * @param {Object|Object[]} dataModel Import data.
     * @param {string} referencePropertyName RefSchema field name.
     * @param {Object} propertyObject Schema reference definition.
     * @returns {boolean} True when a nested record must be persisted.
     */
    hasPersistableNestedReference: function (dataModel, referencePropertyName, propertyObject) {
        let models = Array.isArray(dataModel) ? dataModel : [dataModel];
        let propertyName = propertyObject.propertyName || 'code';
        return models.some(model => {
            if (!model || typeof model !== 'object') return false;
            let referenceValue = model[referencePropertyName];
            return this.isPersistableNestedReferenceValue(referenceValue, propertyObject, propertyName);
        });
    },

    /**
     * Determines if a reference value is a full nested model rather than a
     * lightweight `{ moduleName, schemaName, code }` descriptor.
     *
     * @param {*} value Candidate reference value.
     * @param {Object} propertyObject Schema reference definition.
     * @param {string} propertyName Reference key name.
     * @returns {boolean} True when the value requires nested persistence.
     */
    isPersistableNestedReferenceValue: function (value, propertyObject, propertyName) {
        if (!value) return false;
        if (Array.isArray(value)) {
            return value.some(item => this.isPersistableNestedReferenceValue(item, propertyObject, propertyName));
        }
        if (typeof value !== 'object' || (UTILS.isObjectId && UTILS.isObjectId(value))) return false;
        if (this.isReferenceDescriptor(value, propertyObject, propertyName)) return false;
        return true;
    },

    /**
     * Detects portable reference descriptors contributed by data releases.
     *
     * @param {Object} value Candidate reference value.
     * @param {Object} propertyObject Schema reference definition.
     * @param {string} propertyName Reference key name.
     * @returns {boolean} True when the value is a descriptor.
     */
    isReferenceDescriptor: function (value, propertyObject, propertyName) {
        if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
        if (value[propertyName] === undefined || value[propertyName] === null) return false;
        if (value.moduleName && propertyObject.moduleName && value.moduleName !== propertyObject.moduleName) return false;
        if (value.schemaName && propertyObject.schemaName && value.schemaName !== propertyObject.schemaName) return false;
        let descriptorKeys = ['moduleName', 'schemaName', 'tenant', propertyName];
        return Object.keys(value).every(key => descriptorKeys.includes(key));
    },

    /**
     * Resolves the module that owns a referenced schema.
     *
     * @param {string} preferredModuleName Module declared by the active header.
     * @param {string} schemaName Referenced schema name.
     * @returns {string} Owning module name when discovered, otherwise preferred module.
     */
    resolveSchemaModuleName: function (preferredModuleName, schemaName) {
        return this.resolveImportSchemaOwner(preferredModuleName, schemaName)?.name || preferredModuleName;
    },

    /**
     * Creates an import-scoped schema service that delegates to the standard
     * Nodics generated-service persistence pipelines.
     *
     * @param {string} moduleName Owning module name.
     * @param {string} modelName Runtime model name.
     * @returns {Object} Runtime schema service.
     */
    createRuntimeSchemaService: function (moduleName, modelName) {
        let importService = this;
        return {
            /**
             * Executes generated get pipeline for an import-scoped runtime schema.
             *
             * @param {Object} request Generated service request.
             * @returns {Promise<Object>} Pipeline response.
             */
            get: function (request) {
                request.schemaModel = importService.requireRuntimeSchemaModel(moduleName, modelName, request);
                request.moduleName = request.moduleName || moduleName;
                return SERVICE.DefaultPipelineService.start('modelsGetInitializerPipeline', request, {});
            },
            /**
             * Executes generated save pipeline for one import-scoped runtime record.
             *
             * @param {Object} request Generated service request.
             * @returns {Promise<Object>} Pipeline response.
             */
            save: function (request) {
                request.schemaModel = importService.requireRuntimeSchemaModel(moduleName, modelName, request);
                request.moduleName = request.moduleName || moduleName;
                return SERVICE.DefaultPipelineService.start('modelSaveInitializerPipeline', request, {});
            },
            /**
             * Executes generated save-all pipeline for import-scoped runtime records.
             *
             * @param {Object} request Generated service request.
             * @returns {Promise<Object>} Pipeline response.
             */
            saveAll: function (request) {
                request.schemaModel = importService.requireRuntimeSchemaModel(moduleName, modelName, request);
                request.moduleName = request.moduleName || moduleName;
                return SERVICE.DefaultPipelineService.start('modelsSaveInitializerPipeline', request, {});
            },
            /**
             * Executes generated remove pipeline for import-scoped runtime records.
             *
             * @param {Object} request Generated service request.
             * @returns {Promise<Object>} Pipeline response.
             */
            remove: function (request) {
                request.schemaModel = importService.requireRuntimeSchemaModel(moduleName, modelName, request);
                request.moduleName = request.moduleName || moduleName;
                return SERVICE.DefaultPipelineService.start('modelsRemoveInitializerPipeline', request, {});
            }
        };
    },

    /**
     * Reconciles immutable content-pack records with the latest Staged revision.
     *
     * Source-controlled releases intentionally carry portable version zero
     * records and cannot know a target database's current revision. Only a
     * governed content-pack run may resolve that revision through the owning
     * generated service. The subsequent save remains optimistic: a concurrent
     * writer that advances the record after this read is rejected by the
     * versioned persistence provider.
     *
     * @param {Object} request Active import request.
     * @param {Object} schemaService Owning generated schema service.
     * @param {Object[]} models Normalized release records.
     * The selected current revision is carried to persistence. The versioned
     * provider returns an identical replay unchanged or advances a changed
     * governed record exactly once after rechecking that revision.
     *
     * @returns {Promise<Object[]>} Records carrying the selected current revision.
     */
    reconcileContentPackVersions: function (request, schemaService, models) {
        let header = request.header || {};
        let options = header.options || {};
        let isGovernedRelease = this.isGovernedContentPackRun(request);
        let isVersionedSchema = Boolean(header.rawSchema && header.rawSchema.isVersionedEnabled === true);
        if (!isGovernedRelease || !isVersionedSchema || !options.schemaName) {
            return Promise.resolve(models);
        }
        if (typeof schemaService?.get !== 'function') return Promise.reject(new CLASSES.NodicsError('ERR_CONCURRENCY_00003'));
        return Promise.all(models.map(model => {
            const query = this.resolveImportModelQuery(header.query || {}, model);
            if (!Object.keys(query).length && typeof model.code === 'string') query.code = model.code;
            if (!Object.keys(query).length || Object.values(query).some(value => value === undefined))
                throw new CLASSES.NodicsError('ERR_CONCURRENCY_00003');
            return schemaService.get({
                tenant: request.tenant,
                authData: {
                    userGroups: options.userGroups
                },
                query: query,
                searchOptions: {
                    pageSize: 1,
                    pageNumber: 1,
                    sort: { versionId: -1 }
                },
                options: { ...request.options, recursive: false, skipItemCache: true }
            }).then(response => {
                const existing = this.confirmRevisionRow(response, request.tenant, query, true);
                if (existing) {
                    if (!Number.isSafeInteger(existing.versionId) || existing.versionId < 0)
                        throw new CLASSES.NodicsError('ERR_CONCURRENCY_00003');
                    model.versionId = existing.versionId;
                }
                return model;
            });
        }));
    },

    /**
     * Captures technical revisions through the owning generated read service.
     * Portable data files do not own these counters. A retry of the same import
     * request retains its first snapshots, so it cannot hide a concurrent edit
     * by fetching a newer token. Release checks and operation selection stay in nImport.
     */
    reconcileManagedRevisions: async function (request, schemaService, models) {
        const header = request.header || {};
        const concurrency = SERVICE.DefaultModelConcurrencyService;
        const field = concurrency && concurrency.getField(header.rawSchema);
        if (!field) return models;
        const credentialPolicy = concurrency.getCredentialWritePolicy(header.rawSchema);
        if (!header.options || header.options.operation !== 'saveAll') {
            throw new CLASSES.NodicsError('ERR_CONCURRENCY_00003', 'Managed-counter data imports require the saveAll operation');
        }
        if (!schemaService || typeof schemaService.get !== 'function') throw new CLASSES.NodicsError('ERR_CONCURRENCY_00003');
        let snapshots = managedImportSnapshots.get(request);
        if (!snapshots) {
            snapshots = new Map();
            managedImportSnapshots.set(request, snapshots);
        }
        for (const model of models) {
            const query = this.resolveImportModelQuery(header.query || {}, model);
            delete query[field];
            if (credentialPolicy && (Object.hasOwn(query, credentialPolicy.credentialField) ||
                Object.hasOwn(query, credentialPolicy.evidenceField) || Object.hasOwn(model, credentialPolicy.evidenceField))) {
                throw new CLASSES.NodicsError('ERR_CONCURRENCY_00003');
            }
            if (Object.keys(query).length === 0 && typeof model.code === 'string') query.code = model.code;
            if (Object.keys(query).length === 0 || Object.values(query).some(value => value === undefined)) {
                throw new CLASSES.NodicsError('ERR_CONCURRENCY_00003');
            }
            const key = JSON.stringify([request.tenant, header.options.moduleName, header.options.schemaName, query]);
            if (!snapshots.has(key)) {
                const response = await schemaService.get({ tenant: request.tenant,
                    authData: { userGroups: header.options.userGroups },
                    query: query, searchOptions: { pageSize: 2, pageNumber: 1 }, options: { recursive: false, skipItemCache: true } });
                const record = this.confirmRevisionRow(response, request.tenant, query, false);
                const revision = record?.[field] === undefined ? 0 : record[field];
                if (!Number.isSafeInteger(revision) || revision < 0) throw new CLASSES.NodicsError('ERR_CONCURRENCY_00003');
                if (credentialPolicy && record && (revision < 1 || record.active !== true ||
                    Object.hasOwn(record, credentialPolicy.evidenceField))) throw new CLASSES.NodicsError('ERR_CONCURRENCY_00001');
                snapshots.set(key, revision);
            }
            model[field] = snapshots.get(key);
        }
        return models;
    },

    /** Confirms the original tenant and exact authored record selector before adopting a generated revision. */
    confirmRevisionRow: function (response, tenant, query, latestVersion) {
        const rows = response?.result;
        const fields = Object.entries(query);
        if (!fields.length || fields.some(([, value]) => value === undefined) ||
            response?.code !== 'SUC_FIND_00000' || !UTILS.isAcknowledgedGeneratedFind(response) ||
            !Array.isArray(rows) || rows.length > 1)
            throw new CLASSES.NodicsError('ERR_CONCURRENCY_00003');
        const total = response.count ?? response.total ?? response.totalCount;
        if ([response.count, response.total, response.totalCount].some(value => value !== undefined && value !== total) ||
            (total !== undefined && (!Number.isSafeInteger(total) || total < rows.length ||
                (rows.length === 0 || !latestVersion) && total !== rows.length)))
            throw new CLASSES.NodicsError('ERR_CONCURRENCY_00003');
        const row = rows[0];
        if (rows.length && (!row || typeof row !== 'object' || Array.isArray(row) ||
            (row.tenant !== undefined && row.tenant !== tenant) ||
            fields.some(([name, value]) => !_.isEqual(_.get(row, name), value))))
            throw new CLASSES.NodicsError('ERR_CONCURRENCY_00003');
        return row;
    },

    /**
     * Detects immutable release-driven imports that own portable source revisions.
     *
     * Content-pack imports identify themselves with contentPackCode. Guided data-release setup
     * carries the same immutable release contract through dataReleasePlan/importRun.dataReleases.
     *
     * @param {Object} request Active import request.
     * @returns {boolean} True when the import is governed by a declared immutable release.
     */
    isGovernedContentPackRun: function (request) {
        let importRun = request && request.importRun || {};
        if (importRun.contentPackCode) return true;
        if (Array.isArray(importRun.dataReleases) && importRun.dataReleases.length > 0) return true;
        if (Array.isArray(request && request.dataReleasePlan) && request.dataReleasePlan.length > 0) return true;
        return false;
    },

    /** Resolves `$property` import query placeholders from one release record. */
    resolveImportModelQuery: function (query, model) {
        return Object.keys(query || {}).reduce((resolved, propertyName) => {
            let value = query[propertyName];
            if (typeof value === 'string' && value.startsWith('$')) {
                resolved[propertyName] = model[value.substring(1)];
            } else {
                resolved[propertyName] = value;
            }
            return resolved;
        }, {});
    },

    /**

     * Updates local search model information.

     *

     * @param {*} request Method input.

     * @param {*} models Method input.

     * @returns {*} Method result.

     */

    insertLocalSearchModel: async function (request, models) {
        const header = request.header;
        const options = header.options;
        const indexService = SERVICE['Default' + options.indexName.toUpperCaseFirstChar() + 'Service'] || SERVICE.DefaultSearchService;
        let receipt;
        try {
            receipt = await indexService[options.operation]({
                tenant: request.tenant,
                authData: { userGroups: options.userGroups },
                indexName: request.indexName || options.indexName,
                moduleName: request.moduleName || options.moduleName,
                options: request.options || {},
                searchOptions: request.searchOptions,
                query: header.query,
                models,
                model: models[0]
            });
        } catch (error) {
            throw new CLASSES.DataImportError(error);
        }
        if (Array.isArray(receipt?.errors) && receipt.errors.length) {
            const error = new CLASSES.DataImportError(receipt.errors[0]);
            for (const item of receipt.errors.slice(1)) error.add(new CLASSES.DataImportError(item));
            throw error;
        }
        const result = receipt?.result;
        if (!UTILS.isSearchReceiptAcknowledged(receipt) || result === null || result === undefined)
            throw new CLASSES.DataImportError('ERR_IMP_00001', 'The selected search operation was not confirmed');
        if (options.operation === 'doSave' &&
            (receipt.code !== 'SUC_SRCH_00000' || !Array.isArray(result) || result.length === 0 ||
                result.length !== models.length || !result.every(item => !Array.isArray(item) &&
                    UTILS.isSearchReceiptAcknowledged(item) && Object.keys(item).length > 0 &&
                    (item.body === undefined || UTILS.isSearchReceiptAcknowledged(item.body)))))
            throw new CLASSES.DataImportError('ERR_IMP_00001', 'The search import did not confirm every model');
        return result;
    },

    /**
     * Refuses a raw cross-runtime model write. The remote release API performs its own signed admission.
     * @returns {Promise<never>} Rejected when the selected node does not own persistence for this import.
     */
    insertRemoteModel: function () {
        return Promise.reject(new CLASSES.DataImportError('ERR_IMP_00003',
            'Import requires local generated owner admission. Run the governed release on its selected receiver.'));
    }
};
