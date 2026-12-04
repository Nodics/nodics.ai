/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module database/service/model/DefaultModelService
 * @description Handles schema-driven nested model operations for generated CRUD
 * services. It traverses `refSchema` definitions to save, populate, and remove
 * related models without hardcoding module-specific relationships.
 * @layer service
 * @owner database
 * @override Project modules may override this service to customize reference
 * traversal, recursive loading, or deep removal rules while preserving
 * schema-driven reference metadata.
 *
 * @property {Object} request.schemaModel.rawSchema.refSchema Schema reference contract.
 * @property {Object} SERVICE.DefaultDatabaseConfigurationService Converts database object ids.
 * @property {Object} SERVICE.Default<SchemaName>Service Generated schema service registry.
 */
const { isDeepStrictEqual } = require('node:util');

module.exports = {

    /**
     * Initializes the nested model service.
     *
     * @param {Object} options Startup options supplied by the module initializer.
     * @returns {Promise<boolean>} Resolves when initialization is complete.
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Finalizes the nested model service.
     *
     * @param {Object} options Startup options supplied by the module initializer.
     * @returns {Promise<boolean>} Resolves when post-initialization is complete.
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Detects portable reference descriptors that should be stored as
     * references, not treated as nested records to persist.
     *
     * @param {Object} model Candidate reference value.
     * @param {Object} propertyObject Schema reference definition.
     * @returns {boolean} True when the value is a lightweight reference.
     */
    isReferenceDescriptor: function (model, propertyObject) {
        if (!model || typeof model !== 'object' || Array.isArray(model) ||
            (UTILS.isObjectId && UTILS.isObjectId(model))) {
            return false;
        }
        let referenceKey = propertyObject.propertyName || 'code';
        if (model[referenceKey] === undefined || model[referenceKey] === null) return false;
        // Both published source-reference shapes are references, never nested child models.
        if (model.module && model.moduleName && model.module !== model.moduleName) return false;
        if (model.schema && model.schemaName && model.schema !== model.schemaName) return false;
        let moduleName = model.module || model.moduleName;
        let schemaName = model.schema || model.schemaName;
        if (moduleName && propertyObject.moduleName && moduleName !== propertyObject.moduleName) return false;
        if (schemaName && propertyObject.schemaName && schemaName !== propertyObject.schemaName) return false;
        let descriptorKeys = ['module', 'schema', 'moduleName', 'schemaName', 'tenant', referenceKey];
        return Object.keys(model).every(key => descriptorKeys.includes(key));
    },

    /**
     * Traverses a model list and delegates reference processing to a callback.
     *
     * @param {Object} options Traversal options.
     * @param {Object[]} options.models Models to traverse.
     * @param {number} options.index Current model index.
     * @param {Object} options.request Nodics model request.
     * @param {Object} options.response Aggregated operation response.
     * @param {Function} options.callback Reference-processing callback.
     * @returns {Promise<boolean>} Resolves after traversal completes.
     */
    travelModels: function (options) {
        let _self = this;
        return new Promise((resolve, reject) => {
            let rawSchema = options.request.schemaModel.rawSchema;
            let model = options.models[options.index];
            if (model && !UTILS.isBlank(rawSchema.refSchema)) {
                options.callback({
                    request: options.request,
                    response: options.response,
                    model: model,
                    propertiesList: Object.keys(options.request.schemaModel.rawSchema.refSchema),
                    callback: options.callback
                }).then(success => {
                    options.index = options.index + 1;
                    _self.travelModels(options).then(success => {
                        resolve(success);
                    }).catch(error => {
                        reject(error);
                    });
                }).catch(error => {
                    reject(error);
                });
            } else {
                resolve(true);
            }
        });
    },

    /**
     * Saves nested referenced models before the owning model is persisted.
     *
     * @param {Object} options Reference processing options.
     * @param {Object} options.request Nodics model request.
     * @param {Object} options.model Model being processed.
     * @param {string[]} options.propertiesList Mutable reference property list.
     * @returns {Promise<boolean>} Resolves after nested references are saved.
     * @sideEffects Replaces nested objects with reference ids on the parent model.
     */
    saveNestedModels: function (options) {
        return new Promise((resolve, reject) => {
            try {
                if (options.propertiesList.length > 0) {
                    let request = options.request;
                    let response = options.response;
                    let model = options.model;
                    let propertiesList = options.propertiesList;
                    let property = propertiesList.shift();
                    let propertyObject = request.schemaModel.rawSchema.refSchema[property];
                    let models = model[property];
                    if (propertyObject.enabled && models && ((UTILS.isObject(models) && !UTILS.isObjectId(models)) || UTILS.isArrayOfObject(models))) {
                        if (propertyObject.type === 'one') models = [models];
                        if (models.every(item => SERVICE.DefaultModelService.isReferenceDescriptor(item, propertyObject))) {
                            SERVICE.DefaultModelService.saveNestedModels(options).then(success => {
                                resolve(true);
                            }).catch(error => {
                                reject(error);
                            });
                            return;
                        }
                        const nestedOptions = Object.assign({}, request.options || {});
                        const targetModule = propertyObject.moduleName || request.schemaModel.moduleName;
                        const cms = request.schemaModel.moduleName === 'cms' && typeof NODICS !== 'undefined' &&
                            typeof NODICS.getModule === 'function' && NODICS.getModule('cms');
                        const cmsAssociation = request.schemaModel.moduleName === 'cms' && targetModule === 'cms' &&
                            cms && cms.rawSchema && cms.rawSchema[request.schemaModel.schemaName] === request.schemaModel.rawSchema &&
                            Boolean(cms.rawSchema[propertyObject.schemaName]);
                        if (!cmsAssociation) {
                            delete nestedOptions.allowCmsAssociationReplacement;
                            delete nestedOptions.replaceAllMatchesByQuery;
                            delete nestedOptions.replaceArraysOnVersionMerge;
                        }
                        // A version-selection option belongs to the selected root, never its child.
                        delete nestedOptions.governedVersionedImport;
                        if (nestedOptions.allowCmsAssociationReplacement === true) {
                            models.forEach(item => {
                                if (item && !Array.isArray(item.accessGroups)) {
                                    item.accessGroups = Array.isArray(model.accessGroups) ? model.accessGroups.slice() : ['userGroup'];
                                }
                            });
                        }
                        let nestedQuery = nestedOptions.allowCmsAssociationReplacement === true &&
                            models.every(item => item && item.code) ? { code: '$code' } : undefined;
                        const nestedService = SERVICE['Default' + propertyObject.schemaName.toUpperCaseFirstChar() + 'Service'];
                        SERVICE.DefaultModelService.reconcileNestedCmsVersions({
                            request: request,
                            service: nestedService,
                            schema: cmsAssociation && cms.rawSchema[propertyObject.schemaName],
                            models: models,
                            options: nestedOptions
                        }).then(reconciledModels => nestedService.saveAll({
                            tenant: request.tenant,
                            authData: request.authData,
                            searchOptions: request.searchOptions,
                            options: nestedOptions,
                            query: nestedQuery,
                            models: reconciledModels
                        })).then(success => {
                            if (!success || success.success === false || success.failed === true || success.acknowledged === false ||
                                success.error || (success.code !== undefined && success.code !== 'SUC_SAVE_00000') ||
                                (success.errors !== undefined && (!Array.isArray(success.errors) || success.errors.length)) ||
                                !Array.isArray(success.result) || success.result.length !== models.length) {
                                throw new CLASSES.NodicsError('ERR_SAVE_00007', 'Nested model save was incomplete');
                            }
                            const key = propertyObject.propertyName || '_id';
                            const references = success.result.map((record, index) => {
                                const value = record?.[key];
                                if (value === undefined || value === null ||
                                    (models[index]?.[key] !== undefined && !isDeepStrictEqual(models[index][key], value))) {
                                    throw new CLASSES.NodicsError('ERR_SAVE_00007', 'Nested model save did not confirm the configured reference');
                                }
                                return propertyObject.type !== 'one' && UTILS.isObjectId(value) ? value.toString() : value;
                            });
                            model[property] = propertyObject.type === 'one' ? references[0] : references;
                            return SERVICE.DefaultModelService.saveNestedModels(options);
                        }).then(() => resolve(true)).catch(error => {
                            reject(error);
                        });
                    } else {
                        SERVICE.DefaultModelService.saveNestedModels(options).then(success => {
                            resolve(true);
                        }).catch(error => {
                            reject(error);
                        });
                    }
                } else {
                    resolve(true);
                }
            } catch (error) {
                reject(error);
            }
        });
    },

    /**
     * Pins canonical nested CMS associations to their current stored revision.
     * The versioned provider then decides between an identical replay and one
     * append-only successor after its own fresh optimistic-lock read.
     *
     * @param {Object} input Canonical nested-save context.
     * @returns {Promise<Object[]>} The same models with current revision pins.
     */
    reconcileNestedCmsVersions: async function (input) {
        if (input.options?.allowCmsAssociationReplacement !== true ||
            input.schema?.isVersionedEnabled !== true) return input.models;
        if (!input.service || typeof input.service.get !== 'function' ||
            !Array.isArray(input.models) || input.models.some(model => !model || typeof model.code !== 'string' || !model.code)) {
            throw new CLASSES.NodicsError('ERR_SAVE_00007', 'Versioned CMS association reconciliation is unavailable');
        }
        for (const model of input.models) {
            const response = await input.service.get({
                tenant: input.request.tenant,
                authData: input.request.authData,
                query: { code: model.code },
                searchOptions: { pageSize: 1, pageNumber: 1, sort: { versionId: -1 } },
                options: { recursive: false, skipItemCache: true }
            });
            const records = UTILS.confirmedGeneratedFindRows(response);
            if (records.length > 1 || [response.count, response.total].some(count => count !== undefined &&
                (!Number.isSafeInteger(count) || count < records.length || (records.length === 0 && count !== 0))) ||
                (response.count !== undefined && response.total !== undefined && response.count !== response.total) ||
                (records.length && (records[0]?.code !== model.code || !Number.isSafeInteger(records[0].versionId) || records[0].versionId < 0))) {
                throw new CLASSES.NodicsError('ERR_SAVE_00007', 'Versioned CMS association evidence is invalid');
            }
            if (records[0]) model.versionId = records[0].versionId;
        }
        return input.models;
    },
    /**
     * Populates referenced models according to recursive request options.
     *
     * @param {Object} options Reference processing options.
     * @param {Object} options.request Nodics model request.
     * @param {Object} options.model Model being processed.
     * @param {string[]} options.propertiesList Mutable reference property list.
     * @returns {Promise<boolean>} Resolves after references are populated or skipped.
     * @sideEffects Replaces reference ids with loaded model documents when requested.
     */
    populateNestedModels: async function (options) {
        const {request, model, propertiesList} = options;
        const owner = SERVICE.DefaultModelService;
        while (propertiesList.length) {
            const property = propertiesList.shift();
            const reference = request.schemaModel.rawSchema.refSchema[property];
            const stored = model[property];
            if (!reference.enabled || stored === undefined || stored === null ||
                !(request.options?.recursive === true || request.options?.recursive?.[property])) continue;
            const one = reference.type === 'one';
            const field = reference.propertyName || '_id';
            const storedValues = one ? [stored] : stored;
            if (!Array.isArray(storedValues)) throw new CLASSES.NodicsError('ERR_FIND_00003', 'Invalid stored reference');
            const ids = storedValues.map(value => owner.referenceQueryValue(request, reference, field, value));
            if (!ids.length) { model[property] = null; continue; }
            const searchOptions = { ...request.searchOptions };
            if (one) Object.assign(searchOptions, {pageSize: 2, pageNumber: 1, skip: 0, limit: 2});
            const hideIdentity = owner.includeReferenceIdentity(searchOptions, field);
            const service = SERVICE['Default' + reference.schemaName.toUpperCaseFirstChar() + 'Service'];
            const response = await service.get({tenant: request.tenant, authData: request.authData, options: request.options,
                searchOptions, query: { [field]: one ? ids[0] : { $in: ids } }});
            const records = UTILS.confirmedGeneratedFindRows(response);
            if (one && (records.length > 1 || [response.count, response.total].some(count => count !== undefined && count !== records.length)))
                throw new CLASSES.NodicsError('ERR_FIND_00003', 'Single stored reference is ambiguous');
            const rows = records.map(row => {
                if (!row || !ids.some(id => isDeepStrictEqual(row[field], id)))
                    throw new CLASSES.NodicsError('ERR_FIND_00003', 'Generated read did not confirm the stored reference');
                if (!hideIdentity) return row;
                const presented = { ...row };
                delete presented[field];
                return presented;
            });
            model[property] = rows.length ? (one ? rows[0] : rows) : null;
        }
        return true;
    },

    /** Uses only a schema-owned portable reference, scalar, or identifier admitted by the selected database owner. */
    referenceQueryValue: function (request, reference, field, value) {
        const database = SERVICE.DefaultDatabaseConfigurationService;
        if (this.isReferenceDescriptor(value, reference)) {
            if (value.tenant !== undefined && value.tenant !== request.tenant)
                throw new CLASSES.NodicsError('ERR_FIND_00003', 'Stored reference tenant differs');
            value = value[field];
        }
        if (!['string', 'boolean'].includes(typeof value) && !Number.isFinite(value) &&
            !(field === '_id' && database?.isSafePublicScalar?.(request.schemaModel, value)))
            throw new CLASSES.NodicsError('ERR_FIND_00003', 'Stored reference identity is invalid');
        return field === '_id' ? database.toObjectId(request.schemaModel, value) : value;
    },

    /** Add the reference identity to an internal projection for confirmation and report whether to omit it on return. */
    includeReferenceIdentity: function (searchOptions, field) {
        const projection = searchOptions.projection;
        if (!projection || !Object.keys(projection).length) return false;
        const inclusion = Object.entries(projection).some(([key, value]) => key !== '_id' && Boolean(value)) ||
            (Object.keys(projection).length === 1 && Boolean(projection._id));
        if (Object.hasOwn(projection, field) ? Boolean(projection[field]) : !inclusion || field === '_id') return false;
        searchOptions.projection = { ...projection };
        if (inclusion) searchOptions.projection[field] = 1;
        else delete searchOptions.projection[field];
        return true;
    },

    /** Generic nested deletion has no domain transaction or compensation authority. */
    removeNestedModels: async function () {
        throw new CLASSES.NodicsError('ERR_DEL_00003', 'Nested removal requires a domain operation');
    },
};
