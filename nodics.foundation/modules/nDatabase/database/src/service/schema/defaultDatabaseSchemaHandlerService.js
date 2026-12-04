/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');

/**
 * @module database/service/schema/DefaultDatabaseSchemaHandlerService
 * @description Builds effective Nodics database schemas from layered schema
 * definitions. It merges default schema contracts, resolves `super` inheritance,
 * and supports runtime schema additions without breaking module ownership.
 * @layer service
 * @owner database
 * @override Project modules may override this service to customize schema
 * inheritance and runtime merge rules, but must preserve module-scoped final
 * schema output for generated models, APIs, and validators.
 *
 * @property {Object} NODICS.modules Active module registry whose module objects receive `rawSchema`.
 * @property {Object} SERVICE.DefaultDatabaseConfigurationService Stores runtime raw schema registry.
 */
module.exports = {
    /**
     * Returns true when a schema-owning module is active in the current runtime.
     *
     * `default` is the shared inheritance contract and is merged into active
     * owners, but it is not assigned as an independent runtime schema owner.
     *
     * @param {string} moduleName Schema-owning module name.
     * @returns {boolean} True when local persistence may be prepared.
     */
    isLocalActiveSchemaModule: function (moduleName) {
        if (moduleName === 'default') return true;
        return !NODICS.isModuleActive || NODICS.isModuleActive(moduleName);
    },

    /**
     * Initializes the database schema handler.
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
     * Finalizes the database schema handler.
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
     * Builds effective module schemas from the merged schema registry.
     *
     * @param {Object} mergedSchema Merged schema map grouped by module name.
     * @returns {Promise<boolean>} Resolves after each owning module receives its final `rawSchema`.
     * @sideEffects Mutates active module objects by assigning `moduleObject.rawSchema`.
     * @throws {CLASSES.NodicsError} When schema inheritance resolution fails.
     */
    buildDatabaseSchema: function (mergedSchema) {
        let _self = this;
        return new Promise((resolve, reject) => {
            try {
                _self.LOG.debug('Starting schemas loading process');
                let defaultSchema = mergedSchema.default || {};
                let modules = NODICS.getModules();
                Object.keys(mergedSchema).forEach(function (key) {
                    if (key !== 'default') {
                        if (!_self.isLocalActiveSchemaModule(key)) {
                            return;
                        }
                        let moduleObject = modules[key];
                        if (!moduleObject) {
                            throw new Error('Active schema owner is missing from the module registry: ' + key);
                        }
                        moduleObject.rawSchema = _self.resolveModuleSchemaDependancy({
                            moduleName: key,
                            rawSchema: _self.applyNamedSchemaPolicies(
                                key, _.merge(_.merge({}, defaultSchema), mergedSchema[key]))
                        });
                    }
                });
                resolve(true);
            } catch (error) {
                reject(new CLASSES.NodicsError(error, null, 'ERR_DBS_00000'));
            }

        });
    },

    /**
     * Applies named, layered schema policies before inheritance resolution.
     * The resulting schema retains the established `accessGroups` and
     * `ownership` runtime contract; `schemaPolicies` never becomes a second
     * authorization path.
     *
     * @param {string} moduleName Owning schema module.
     * @param {Object} rawSchema Effective pre-inheritance schema map.
     * @returns {Object} Schema map with materialized policy values.
     */
    applyNamedSchemaPolicies: function (moduleName, rawSchema) {
        let registry = CONFIG.get('schemaPolicies') || {};
        let modulePolicies = Object.hasOwn(registry, moduleName) ? registry[moduleName] : undefined;
        Object.keys(rawSchema || {}).forEach(schemaName => {
            let schema = rawSchema[schemaName];
            let names = schema && schema.schemaPolicies;
            if (!names) return;
            names = Array.isArray(names) ? names : [names];
            let materialized = {};
            names.forEach(policyName => {
                let policy = typeof policyName === 'string' && modulePolicies && Object.hasOwn(modulePolicies, policyName)
                    ? modulePolicies[policyName] : undefined;
                if (!_.isPlainObject(policy)) {
                    throw new CLASSES.NodicsError('ERR_DBS_00003',
                        'Unknown schema policy: ' + moduleName + '.' + policyName);
                }
                materialized = _.merge(materialized, this.materializeSchemaPolicy(policy));
            });
            rawSchema[schemaName] = _.merge(materialized, schema);
        });
        return rawSchema;
    },

    /**
     * Converts extensible keyed collection configuration into the arrays
     * consumed by the existing ownership enforcement contract.
     *
     * @param {Object} policy Layered named policy.
     * @returns {Object} Cloned runtime schema policy.
     */
    materializeSchemaPolicy: function (policy) {
        let result = _.merge({}, policy);
        let ownership = result.ownership;
        if (ownership) {
            ['bypassGroups', 'subjectGroups', 'principalTypes'].forEach(propertyName => {
                let value = ownership[propertyName];
                if (value && !Array.isArray(value) && typeof value === 'object') {
                    ownership[propertyName] = Object.keys(value).filter(key => value[key] === true);
                }
            });
        }
        return result;
    },

    /**
     * Adds or updates a schema definition at runtime.
     *
     * @param {Object} runtimeSchema Runtime schema definition.
     * @param {string} runtimeSchema.moduleName Owning module name or `default`.
     * @param {string} runtimeSchema.code Schema code.
     * @param {string} [runtimeSchema.super] Optional schema inherited within the owning module.
     * @returns {Promise<boolean>} Resolves after the runtime schema is merged.
     * @sideEffects Updates raw schema registry and the owning module raw schema.
     * @throws {CLASSES.NodicsError} When `super` points to an unknown schema.
     */
    buildRuntimeSchema: async function (runtimeSchema) {
        this.applyRuntimeSchema(runtimeSchema);
        return true;
    },

    /** Compute the validated source registry and effective owner/descendant changes without publishing them. */
    planRuntimeSchema: function (runtimeSchema) {
        const { moduleName, code } = runtimeSchema;
        if (!this.isLocalActiveSchemaModule(moduleName)) {
            throw new CLASSES.NodicsError('ERR_DBS_00004',
                'Runtime schema module is not active in this runtime: ' + moduleName);
        }
        const modules = NODICS.getModules();
        const owners = moduleName === 'default'
            ? Object.entries(modules).filter(([name, entry]) => this.isLocalActiveSchemaModule(name) && entry.rawSchema)
            : [[moduleName, modules[moduleName]]];
        if (moduleName !== 'default' && !owners[0][1]?.rawSchema) {
            throw new CLASSES.NodicsError('ERR_DBS_00004',
                'Runtime schema module schemas are not available locally: ' + moduleName);
        }

        const configuration = SERVICE.DefaultDatabaseConfigurationService;
        const current = configuration.getRawSchema();
        const candidate = { ...current, [moduleName]: { ...current[moduleName] } };
        const loader = SERVICE.DefaultFilesLoaderService;
        let merged = candidate;
        if (runtimeSchema.active === false) {
            // Cold startup reads the module definitions and omits inactive persisted rows.
            const authored = loader.loadSchemaFiles('/src/schemas/schemas.js', null);
            if (Object.hasOwn(authored[moduleName] || {}, code)) {
                candidate[moduleName][code] = authored[moduleName][code];
            } else {
                delete candidate[moduleName][code];
            }
        } else {
            merged = loader.mergeRuntimeSchemaFiles(candidate,
                { [moduleName]: { [code]: _.cloneDeep(runtimeSchema) } });
        }
        const changes = [];
        for (const [owner, entry] of owners) {
            const declarations = _.merge({}, merged.default, merged[owner]);
            const compiled = this.resolveModuleSchemaDependancy({
                moduleName: owner, rawSchema: this.applyNamedSchemaPolicies(owner, declarations)
            });
            const candidates = new Set([code, ...Object.keys(compiled), ...Object.keys(entry.rawSchema)]);
            for (const name of candidates) {
                const model = compiled[name];
                const previous = entry.rawSchema[name];
                if (name === code || model?.parents?.includes(code) || previous?.parents?.includes(code) ||
                    (code === 'versioned' && (model?.isVersionedEnabled || previous?.isVersionedEnabled))) {
                    changes.push({ owner, entry, name, model });
                }
            }
        }
        return { merged, changes };
    },

    /** Applies one governed overlay and returns the concrete schemas whose generated models must be reconciled. */
    applyRuntimeSchema: function (runtimeSchema) {
        try {
            const { merged, changes } = this.planRuntimeSchema(runtimeSchema);
            // Finish validation for every affected owner before changing either registry.
            SERVICE.DefaultDatabaseConfigurationService.setRawSchema(merged);
            for (const { entry, name, model } of changes) {
                const existing = entry.rawSchema[name];
                if (!model) {
                    delete entry.rawSchema[name];
                } else if (existing) {
                    // Installed model wrappers retain this object and its per-tenant provider options.
                    for (const key of Object.keys(existing)) {
                        if (key !== 'schemaOptions' && !Object.hasOwn(model, key)) delete existing[key];
                    }
                    Object.assign(existing, model);
                } else {
                    entry.rawSchema[name] = model;
                }
            }
            return changes.map(({ owner, name }) => ({ moduleName: owner, schemaName: name }));
        } catch (error) {
            throw new CLASSES.NodicsError(error, null, 'ERR_DBS_00000');
        }
    },

    /**
     * Resolves schema inheritance for a single module.
     *
     * @param {Object} options Resolution request.
     * @param {string} options.moduleName Owning module name.
     * @param {Object} options.rawSchema Raw schema definitions for the module.
     * @returns {Object} Effective schema definitions keyed by schema code.
     */
    resolveModuleSchemaDependancy: function (options) {
        let _self = this;
        let mergedSchema = {};
        Object.keys(options.rawSchema).forEach(schemaName => {
            if (!mergedSchema[schemaName]) {
                _self.resolveSchemaDependancy({
                    mergedSchema: mergedSchema,
                    rawSchema: options.rawSchema,
                    schemaName: schemaName,
                    schema: options.rawSchema[schemaName]
                });
            }
        });
        Object.keys(mergedSchema).forEach(schemaName => {
            if (schemaName !== 'versioned') {
                mergedSchema[schemaName] = _self.applyVersioningConfiguration({
                    moduleName: options.moduleName,
                    schemaName: schemaName,
                    schema: mergedSchema[schemaName],
                    versionedSchema: mergedSchema.versioned
                });
                _self.validateTransactionConfiguration({
                    moduleName: options.moduleName,
                    schemaName: schemaName,
                    schema: mergedSchema[schemaName]
                });
            }
        });
        return mergedSchema;
    },

    /**
     * Validates the standard schema transaction participation contract.
     *
     * Transaction metadata belongs to the effective Nodics schema. The database
     * framework validates it for every owning module; consumers and adapters
     * must not invent module-specific transaction eligibility rules.
     *
     * @param {Object} options Validation context.
     * @param {string} options.moduleName Owning module name.
     * @param {string} options.schemaName Schema code.
     * @param {Object} options.schema Effective schema definition.
     * @returns {Object} The validated schema.
     * @throws {CLASSES.NodicsError} When transactional schema invariants are unsafe.
     */
    validateTransactionConfiguration: function (options) {
        let transaction = options.schema.transaction;
        if (transaction === undefined) {
            return options.schema;
        }
        let prefix = 'Schema ' + options.moduleName + '.' + options.schemaName + ' transaction';
        if (!transaction || typeof transaction !== 'object' ||
            transaction.enabled !== true || transaction.sideEffects !== 'none') {
            throw new CLASSES.NodicsError('ERR_DBS_00000',
                prefix + ' must declare enabled true and sideEffects none');
        }
        if (options.schema.model !== true || !options.schema.service ||
            options.schema.service.enabled !== true) {
            throw new CLASSES.NodicsError('ERR_DBS_00000',
                prefix + ' requires generated model and service capabilities');
        }
        if ((options.schema.cache && options.schema.cache.enabled === true) ||
            (options.schema.event && options.schema.event.enabled === true)) {
            throw new CLASSES.NodicsError('ERR_DBS_00000',
                prefix + ' requires cache and event side effects to be disabled');
        }
        return options.schema;
    },

    /**
     * Composes the active versioned contract into one explicitly enabled schema.
     *
     * @param {Object} options Version-selection context.
     * @param {string} options.moduleName Owning module name.
     * @param {string} options.schemaName Schema code.
     * @param {Object} options.schema Resolved ordinary schema.
     * @param {Object} [options.versionedSchema] Active versioned schema contract.
     * @returns {Object} Original schema or its effective versioned composition.
     * @throws {CLASSES.NodicsError} When versioning is enabled without the capability contract.
     */
    applyVersioningConfiguration: function (options) {
        if (options.schema.isVersionedEnabled !== true) {
            return options.schema;
        }
        if (!options.versionedSchema) {
            throw new CLASSES.NodicsError(
                'ERR_DBS_00000',
                'Schema ' + options.moduleName + '.' + options.schemaName +
                ' enables versioning, but the versioned database contract is not active'
            );
        }
        let parents = (options.schema.parents || []).slice();
        (options.versionedSchema.parents || []).forEach(parent => {
            if (!parents.includes(parent)) {
                parents.push(parent);
            }
        });
        if (!parents.includes('versioned')) {
            parents.push('versioned');
        }
        let schema = _.merge(_.merge({}, options.versionedSchema), options.schema);
        schema.versioned = true;
        schema.parents = parents;
        return schema;
    },

    /**
     * Resolves one schema and its parent chain.
     *
     * @param {Object} options Resolution request.
     * @param {Object} options.mergedSchema Accumulator for resolved schemas.
     * @param {Object} options.rawSchema Raw schema definitions in the current module.
     * @param {string} options.schemaName Schema code being resolved.
     * @param {Object} options.schema Raw schema definition.
     * @returns {Object} Effective schema definition with inherited fields and `parents`.
     * @throws {CLASSES.NodicsError} When a parent schema cannot be found.
     */
    resolveSchemaDependancy: function (options) {
        let _self = this;
        if (options.schema.super) {
            const ancestors = options.ancestors || new Set();
            if (ancestors.has(options.schemaName)) {
                throw new CLASSES.NodicsError('ERR_DBS_00000', 'Circular schema inheritance at: ' + options.schemaName);
            }
            ancestors.add(options.schemaName);
            let superSchemaName = options.schema.super;
            let superSchema = options.rawSchema[superSchemaName];
            if (superSchema) {
                let finalSchema = {};
                let parents = [];
                if (options.mergedSchema[superSchemaName]) {
                    finalSchema = options.mergedSchema[superSchemaName];
                } else {
                    finalSchema = _self.resolveSchemaDependancy({
                        mergedSchema: options.mergedSchema,
                        rawSchema: options.rawSchema,
                        ancestors: ancestors,
                        schemaName: superSchemaName,
                        schema: superSchema
                    });
                }
                if (finalSchema.parents && finalSchema.parents.length > 0) {
                    finalSchema.parents.forEach(element => {
                        parents.push(element);
                    });
                }
                if (!parents.includes(superSchemaName)) {
                    parents.push(superSchemaName);
                }
                options.mergedSchema[options.schemaName] = _.merge(_.merge({}, finalSchema), options.schema);
                options.mergedSchema[options.schemaName].parents = parents;
                return options.mergedSchema[options.schemaName];
            } else {
                throw new CLASSES.NodicsError('ERR_DBS_00000', 'Invalid super schema definition for: ' + options.schemaName);
            }
        } else {
            options.mergedSchema[options.schemaName] = options.schema;
            return options.mergedSchema[options.schemaName];
        }
    }
};
