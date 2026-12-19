/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');
const crypto = require('crypto');

/**
 * @module nodics.foundation/modules/nSystem/src/service/config/defaultRuntimeConfigurationSchemaService
 * @description Exposes module-declared runtime configuration contracts and masked effective values for admin control planes.
 * @layer service
 * @owner system
 * @override Project modules may extend `runtimeConfigurationSchemas` through layered properties; they must not create a parallel configuration authority.
 */
const { confirmedGeneratedInsertRow, generatedRevisionUpdateCount, isCompleteGeneratedFind } = require('../../../../nDatabase/database/src/utils/utils');

// Process-local evidence is rebuilt from committed records on every startup.
const nodeStates = new WeakMap();
module.exports = {
    /** Recover only committed state on an admitted replica. Never execute an activation or trust event values. */
    reconcileNode: async function (authorize) {
        const inventory = () => {
            const active = NODICS.getActiveTenants();
            if (!Array.isArray(active) || active.some(tenant => typeof tenant !== 'string' || !tenant.trim()))
                throw new CLASSES.NodicsError('ERR_SYS_00002', 'Active tenant inventory is invalid');
            return [...active].sort();
        };
        const tenants = inventory();
        if (!tenants.length || new Set(tenants).size !== tenants.length)
            throw new CLASSES.NodicsError('ERR_SYS_00002', 'Active tenant inventory is required');
        const expected = [], applied = [];
        let state = 'CURRENT', incomplete = false;
        for (const tenant of tenants) {
            try {
                const confirmAdmission = async () => {
                    const authData = await authorize(tenant);
                    if (!authData || authData.tenant !== tenant || !NODICS.getActiveTenants().includes(tenant))
                        throw new Error('Tenant unavailable');
                    return authData;
                };
                const request = { tenant, authData: await confirmAdmission() };
                const properties = SERVICE.DefaultRuntimePropertyPersistenceService;
                if (properties?.policy().enabled) {
                    let ack = await properties.acknowledgement(request);
                    if (['NOT_APPLIED', 'STALE'].includes(ack.state)) {
                        await properties.refresh(request, confirmAdmission);
                        ack = await properties.acknowledgement(request);
                    }
                    expected.push([tenant, 'properties', ack.expectedSequence, ack.expectedRevision]);
                    applied.push([tenant, 'properties', ack.appliedSequence, ack.appliedRevision]);
                    if (!['CURRENT', 'NOT_CONFIGURED'].includes(ack.state)) state = 'STALE';
                }
                const rows = await this.schemaAcknowledgements(request, confirmAdmission);
                for (const row of rows) {
                    expected.push([tenant, 'schema', row.schemaCode, row.expectedRevision]);
                    applied.push([tenant, 'schema', row.schemaCode, row.appliedRevision]);
                    if (row.state === 'RESTART_REQUIRED') state = 'RESTART_REQUIRED';
                    else if (!['CURRENT', 'NOT_CONFIGURED'].includes(row.state) && state === 'CURRENT') state = 'STALE';
                }
            } catch {
                // Keep other tenants eligible for independent recovery, but withhold incomplete receipts.
                incomplete = true;
            }
        }
        if (incomplete || !_.isEqual(tenants, inventory())) return { state: 'UNAVAILABLE' };
        if (![...expected, ...applied].some(row => row.at(-1) !== null))
            return { state: 'NOT_CONFIGURED' };
        const digest = rows => crypto.createHash('sha256').update(JSON.stringify(rows)).digest('hex');
        return { state, expected: digest(expected), applied: digest(applied) };
    },

    /** Isolate queued reads and effective revision receipts by runtime service instance. */
    configurationNodeState: function () {
        if (!nodeStates.has(this)) nodeStates.set(this, { active: new Map(), pending: new Map() });
        return nodeStates.get(this);
    },

    /** Serialize the authoritative read and effective write, never a bus event or another key. */
    withRecord: async function (code, work) {
        const queue = this.configurationNodeState().pending;
        const next = (queue.get(code) || Promise.resolve()).catch(() => undefined).then(work);
        queue.set(code, next);
        try { return await next; }
        finally { if (queue.get(code) === next) queue.delete(code); }
    },

    /** Compare original tenant records with this process, without exposing field names or contents. */
    schemaAcknowledgements: async function (request, confirmAdmission) {
        const tenant = this.getTenant(request);
        const store = SERVICE.DefaultRuntimeConfigurationValueService;
        const result = [];
        for (const schemaCode of Object.keys(this.getSchemaRegistry(tenant)).sort()) {
            const code = this.runtimeRecordCode({ tenant }, schemaCode);
            result.push(await this.withRecord(code, async () => {
                const record = await this.readRuntimeConfigurationRecord(store, request, code);
                const current = record && record.active !== false;
                if (current && (record.schemaCode !== schemaCode || record.scope.level !== 'tenant' ||
                    record.scope.code !== tenant || !this.validRevision(record.revision) ||
                    record.ownerModule !== this.getSchemaRegistry(tenant)[schemaCode].ownerModule))
                    throw new CLASSES.NodicsError('ERR_SYS_00002', 'Runtime configuration scope mismatch');
                const active = this.configurationNodeState().active;
                if (confirmAdmission && current && active.get(code) !== record.revision) {
                    await this.applyRuntimeConfigurationRecord(request, record, confirmAdmission);
                    const latest = await this.readRuntimeConfigurationRecord(store, request, code);
                    if (!latest || latest.active === false || latest.ownerModule !== record.ownerModule ||
                        latest.revision !== record.revision)
                        throw new CLASSES.NodicsError('ERR_SYS_00002', 'Runtime configuration changed during acknowledgement');
                }
                const expectedRevision = current ? record.revision : null;
                const appliedRevision = active.get(code) || null;
                const state = !current ? (appliedRevision ? 'MISSING' : 'NOT_CONFIGURED') :
                    expectedRevision === appliedRevision ? 'CURRENT' :
                    this.requiresRestart(this.getSchemaRegistry(tenant)[schemaCode], record) ? 'RESTART_REQUIRED' :
                    appliedRevision ? 'STALE' : 'NOT_APPLIED';
                return { schemaCode, expectedRevision, appliedRevision, state };
            }));
        }
        return result;
    },

    /** Accept opaque revision identifiers, never a field or arbitrary event content. */
    validRevision: function (value) {
        return typeof value === 'string' && /^[a-zA-Z0-9._-]{1,128}$/.test(value);
    },

    /** A missed predecessor may have touched any persisted restart-only field. */
    requiresRestart: function (schema, record) {
        return schema.refreshBehavior === 'restart' || schema.refreshBehavior === 'restartRequired' ||
            schema.fields.some(field => field.restartRequired === true && Object.hasOwn(record.fields, field.code));
    },

    /** Initializes the runtime configuration schema service. */
    init: function () {
        return Promise.resolve(true);
    },

    /** Completes runtime configuration schema service startup. */
    postInit: function () {
        return Promise.resolve(true);
    },

    /** Restores active tenant-default schema records through their generated owner before readiness. Storage/decryption failures propagate; no events or writes are issued. @returns {Promise<boolean>} True after restoration. */
    restorePersistedConfiguration: async function () {
        const store = SERVICE.DefaultRuntimeConfigurationValueService;
        if (!store || typeof store.get !== 'function') return true;
        this.configurationNodeState().active.clear();
        const tenants = NODICS.getActiveTenants();
        if (!Array.isArray(tenants)) {
            throw new CLASSES.NodicsError('ERR_SYS_00001', 'Active tenant inventory is required');
        }
        for (const tenant of tenants) {
            const schemas = CONFIG.get('runtimeConfigurationSchemas', tenant) || {};
            for (const schemaCode of Object.keys(schemas).sort()) {
                const declaration = schemas[schemaCode];
                const validated = await this.resolveSchemaCredentials(schemaCode, declaration, tenant, { declarationsOnly: true });
                const request = { tenant };
                const code = this.runtimeRecordCode(request, schemaCode);
                const record = await this.readRuntimeConfigurationRecord(store, request, code);
                if (!record) continue;
                if (record.code !== code || record.tenant !== tenant || record.schemaCode !== schemaCode ||
                    record.ownerModule !== validated.ownerModule ||
                    record.scope?.level !== 'tenant' || record.scope?.code !== tenant) {
                    throw new CLASSES.NodicsError('ERR_SYS_00002', 'Runtime configuration scope mismatch');
                }
                if (record.active === false) continue;
                const schema = await this.resolveSchemaCredentials(schemaCode, declaration, tenant, { record });
                this.installRuntimeRecord(record, schema, true);
            }
        }
        return true;
    },

    /**
     * Lists runtime configuration schemas declared by active modules.
     *
     * @param {Object} request Nodics request context.
     * @returns {Promise<Object>} Runtime configuration schema response.
     */
    listSchemas: async function (request) {
        const tenant = this.getTenant(request);
        const schemas = this.getSchemaRegistry(tenant);
        const data = await Promise.all(Object.keys(schemas).sort().map(async code =>
            this.describeSchema(code, await this.resolveSchemaCredentials(code, schemas[code], tenant))
        ));
        return Promise.resolve({
            code: 'SUC_SYS_00000',
            message: 'Runtime configuration schemas fetched successfully',
            data: data,
            metadata: {
                count: data.length,
                tenant: this.getTenant(request)
            }
        });
    },

    /**
     * Returns one module-declared runtime configuration schema.
     *
     * @param {Object} request Nodics request context.
     * @returns {Promise<Object>} Runtime configuration schema response.
     */
    getSchema: async function (request) {
        const tenant = this.getTenant(request);
        let schemaCode = this.getSchemaCode(request);
        let schema = await this.resolveSchema(schemaCode, tenant);
        return Promise.resolve({
            code: 'SUC_SYS_00000',
            message: 'Runtime configuration schema fetched successfully',
            data: this.describeSchema(schemaCode, schema),
            metadata: {
                tenant: this.getTenant(request)
            }
        });
    },

    /**
     * Returns masked effective runtime configuration values for one schema.
     *
     * @param {Object} request Nodics request context.
     * @returns {Promise<Object>} Masked effective configuration response.
     */
    getEffectiveConfiguration: async function (request) {
        const tenant = this.getTenant(request);
        let schemaCode = this.getSchemaCode(request);
        let schema = await this.resolveSchema(schemaCode, tenant);
        let values = {};
        let missingRequired = [];
        const declaration = this.getSchemaRegistry(tenant)[schemaCode];
        for (const field of schema.fields || []) {
            let value = this.resolveFieldValue(field, tenant);
            if (value === undefined && field.sensitive === true && field.credentialReference &&
                field.sources === undefined) {
                const fieldDeclaration = declaration.fields.find(entry => entry.code === field.code);
                const selector = fieldDeclaration?.credentialReferenceResolver;
                const owner = selector && typeof SERVICE !== 'undefined' ? SERVICE[selector] : undefined;
                value = await owner?.resolveRuntimeCredentialLaunchValue?.(
                    schemaCode, field.code, field.credentialReference, tenant
                );
            }
            let configured = this.isConfigured(field, value);
            values[field.code] = {
                configured: configured,
                value: configured ? this.maskValue(value, field) : undefined,
                sensitive: field.sensitive === true,
                sourcePath: this.resolveFieldPath(field),
                restartRequired: field.restartRequired === true
            };
            if (field.required === true && !configured) {
                missingRequired.push(field.code);
            }
        }
        return Promise.resolve({
            code: 'SUC_SYS_00000',
            message: 'Runtime configuration effective values fetched successfully',
            data: {
                code: schemaCode,
                ownerModule: schema.ownerModule,
                status: missingRequired.length > 0 ? 'UNCONFIGURED' : 'CONFIGURED',
                missingRequired: missingRequired,
                secretPersistence: this.getSecretPersistenceReadiness(schema),
                values: values
            },
            metadata: {
                tenant: this.getTenant(request)
            }
        });
    },

    /**
     * Validates a proposed operator update against the declared schema without persisting it.
     *
     * @param {Object} request Nodics request context.
     * @returns {Promise<Object>} Validation response.
     */
    validateUpdate: async function (request) {
        const tenant = this.getTenant(request);
        let payload = this.getPayload(request);
        let schemaCode = payload.schemaCode || payload.code || this.getSchemaCode(request);
        let schema = await this.resolveSchema(schemaCode, tenant);
        let values = payload.values || payload.configuration || {};
        let validation = this.validateValues(schema, values);
        return Promise.resolve({
            // A completed validation is an observation, not a save or an outage.
            // Preserve unavailable secret-persistence prerequisites separately.
            code: validation.secretPersistence.ready ? 'SUC_SYS_00000' : 'ERR_SYS_00002',
            message: validation.valid ? 'Runtime configuration update is valid' : 'Runtime configuration update is invalid',
            data: validation
        });
    },

    /**
     * Saves a runtime configuration update through the dedicated secret-safe path.
     *
     * @param {Object} request Nodics request context.
     * @returns {Promise<Object>} Save response with masked values only.
     */
    saveUpdate: async function (request) {
        const payload = this.getPayload(request);
        const schemaCode = payload.schemaCode || payload.code || this.getSchemaCode(request);
        const schema = await this.resolveSchema(schemaCode, this.getTenant(request));
        const values = payload.values || payload.configuration || {};
        const validation = this.validateValues(schema, values, { allowSensitivePlainValue: true });
        if (!validation.valid) {
            throw new CLASSES.NodicsError('ERR_SYS_00002', validation.errors.join('; '));
        }
        const record = this.createRuntimeConfigurationRecord(request, schemaCode, schema, values);
        const result = await this.withRecord(record.code, async () => {
            const response = await this.persistRuntimeConfigurationRecord(request, record);
            await this.applyRuntimeConfigurationRecord(request, record);
            return response;
        });
        const eventResult = await this.publishRuntimeConfigurationChanged(request, record);
        return {
            code: 'SUC_SYS_00000',
            message: 'Runtime configuration saved successfully',
            data: this.describeRuntimeConfigurationRecord(record),
            result: { code: result.code, result: this.describeRuntimeConfigurationRecord(record) },
            event: eventResult,
            clusterAcknowledged: false,
            restartRequired: this.requiresRestart(schema, record)
        };
    },

    /** Reloads one persisted runtime configuration record in the event's trusted tenant. */
    reloadRuntimeConfigurationRecord: async function (request) {
        const payload = request?.event?.data || request?.data || {};
        const code = payload.code;
        if (!code) return 'Runtime configuration reload skipped; event has no record code';
        const service = SERVICE.DefaultRuntimeConfigurationValueService;
        if (!service || typeof service.get !== 'function') {
            return 'Runtime configuration value service is not available; reload skipped';
        }
        return this.withRecord(code, async () => {
            const record = await this.readRuntimeConfigurationRecord(service, request, code);
            if (!record || record.active === false) return 'Runtime configuration record not found; reload skipped: ' + code;
            if ((payload.schemaCode && payload.schemaCode !== record.schemaCode) ||
                (payload.ownerModule && payload.ownerModule !== record.ownerModule))
                throw new CLASSES.NodicsError('ERR_SYS_00002', 'Runtime configuration scope mismatch');
            await this.applyRuntimeConfigurationRecord(request, record);
            return this.configurationNodeState().active.get(code) === record.revision
                ? 'Runtime configuration reloaded: ' + code : 'Runtime configuration not applied: ' + code;
        });
    },

    /** Reads one original runtime value from the trusted tenant without using a cached row. */
    readRuntimeConfigurationRecord: async function (service, request, code) {
        const tenant = this.getTenant(request);
        const response = await service.get({ tenant, authData: request.authData, query: { code, tenant },
            searchOptions: { pageSize: 2, pageNumber: 1 }, options: { recursive: false, skipItemCache: true } });
        if (!isCompleteGeneratedFind(response, 1)) throw new CLASSES.NodicsError('ERR_SYS_00002', 'Ambiguous runtime configuration record');
        const record = response.result[0];
        if (record && (record.code !== code || record.tenant !== tenant || !record.schemaCode || !record.scope?.level ||
            !record.scope.code || [tenant, record.scope.level, record.scope.code, record.schemaCode].join(':') !== code)) {
            throw new CLASSES.NodicsError('ERR_SYS_00002', 'Runtime configuration scope mismatch');
        }
        return record;
    },

    /** Returns the effective active schema registry from layered configuration. */
    getSchemaRegistry: function (tenant) {
        return (CONFIG && typeof CONFIG.get === 'function' && CONFIG.get('runtimeConfigurationSchemas', tenant)) || {};
    },

    /** Rejects incomplete owner declarations before metadata, values or persisted records can be consumed. */
    assertSchemaContract: function (schemaCode, schema) {
        const invalid = () => { throw new CLASSES.NodicsError('ERR_SYS_00002', 'Runtime configuration schema contract is invalid'); };
        const identity = value => typeof value === 'string' && /^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(value) &&
            !['__proto__', 'prototype', 'constructor'].includes(value);
        if (!identity(schemaCode) || !_.isPlainObject(schema) || !identity(schema.ownerModule) ||
            schema.code !== undefined && schema.code !== schemaCode ||
            !Array.isArray(schema.fields) || schema.fields.length === 0) invalid();
        const codes = new Set();
        for (const field of schema.fields) {
            if (!_.isPlainObject(field) || !identity(field.code) || codes.has(field.code) ||
                !['string', 'number', 'boolean'].includes(field.type) ||
                ['required', 'sensitive', 'restartRequired'].some(key => field[key] !== undefined && typeof field[key] !== 'boolean')) invalid();
            codes.add(field.code);
            const path = this.resolveFieldPath(field);
            const parts = Array.isArray(path) ? path : typeof path === 'string' ? path.split('.') : [];
            if (parts.length === 0 || parts.some(part => typeof part !== 'string' || !part ||
                ['__proto__', 'prototype', 'constructor'].includes(part))) invalid();
            this.assertCredentialSensitivity(field);
            if (field.pattern !== undefined) {
                if (typeof field.pattern !== 'string') invalid();
                try { new RegExp(field.pattern); } catch (error) { invalid(); }
            }
        }
        return schema;
    },

    /** Credential selectors and explicit credential sources cannot lose masking through a partial override. */
    assertCredentialSensitivity: function (field) {
        const path = this.resolveFieldPath(field);
        const first = Array.isArray(path) ? path[0] : typeof path === 'string' ? path.split('.')[0] : undefined;
        const credential = field.credentialReference !== undefined || first === 'credentials' ||
            Array.isArray(field.sources) && field.sources.some(source => source && source.root === 'credentials');
        if (credential && field.sensitive !== true) {
            throw new CLASSES.NodicsError('ERR_SYS_00002', 'Runtime credential fields require explicit sensitivity');
        }
    },

    /** Applies the declared owner’s credential selector while preserving explicit field paths and references. */
    resolveSchemaCredentials: async function (schemaCode, schema, tenant, { record, declarationsOnly = false } = {}) {
        if (!Array.isArray(schema?.fields) || !schema.fields.some(field => field?.credentialReferenceResolver !== undefined))
            return this.assertSchemaContract(schemaCode, schema);
        const fields = await Promise.all(schema.fields.map(async field => {
            if (field?.credentialReferenceResolver === undefined) return field;
            const { credentialReferenceResolver, defaultCredentialReference, ...resolved } = field;
            if (resolved.credentialReference !== undefined || resolved.path !== undefined) return resolved;
            if (typeof credentialReferenceResolver !== "string" || !/^Default[A-Za-z0-9]+Service$/.test(credentialReferenceResolver))
                throw new CLASSES.NodicsError("ERR_SYS_00002", "Runtime credential selector is invalid");
            const owner = typeof SERVICE !== "undefined" && SERVICE[credentialReferenceResolver];
            if (typeof owner?.resolveRuntimeCredentialReference !== "function")
                throw new CLASSES.NodicsError("ERR_SYS_00002", "Runtime credential selector is unavailable");
            if (declarationsOnly) return { ...resolved, credentialReference: defaultCredentialReference };
            const selectedReference = record?.fields?.[resolved.code]?.credentialReference;
            const selected = await owner.resolveRuntimeCredentialReference(schemaCode, resolved.code, tenant, { selectedReference });
            return { ...resolved, credentialReference: selected === undefined ? defaultCredentialReference : selected };
        }));
        return this.assertSchemaContract(schemaCode, { ...schema, fields });
    },

    /** Resolves one schema or raises the stable system error. */
    resolveSchema: function (schemaCode, tenant, record) {
        let schemas = this.getSchemaRegistry(tenant);
        let schema = schemaCode ? schemas[schemaCode] : undefined;
        if (!schema) {
            throw new CLASSES.NodicsError('ERR_SYS_00001', 'Runtime configuration schema is not available: ' + (schemaCode || 'unknown'));
        }
        return this.resolveSchemaCredentials(schemaCode, schema, tenant, { record });
    },

    /** Projects a schema for API output without sample or placeholder values. */
    describeSchema: function (schemaCode, schema) {
        schema = this.assertSchemaContract(schemaCode, schema);
        let described = _.cloneDeep(schema || {});
        described.code = described.code || schemaCode;
        described.fields = (described.fields || []).map(field => {
            let copy = _.cloneDeep(field);
            copy.path = this.resolveFieldPath(field);
            delete copy.placeholderValue;
            delete copy.sampleValue;
            return copy;
        });
        described.secretPersistence = this.getSecretPersistenceReadiness(schema);
        return described;
    },

    /**
     * Projects encryption readiness for this runtime without exposing key material.
     * @param {Object} schema Owner-declared configuration schema.
     * @param {Object} [values] Submitted fields; omitted for schema-wide readiness.
     * @returns {Object} Content-free prerequisite status, not an authorization grant.
     */
    getSecretPersistenceReadiness: function (schema, values) {
        (schema.fields || []).forEach(field => this.assertCredentialSensitivity(field));
        let required = (schema.fields || []).some(field =>
            field.sensitive === true &&
            (values === undefined || Object.prototype.hasOwnProperty.call(values || {}, field.code))
        );
        let ready = !required || Boolean(this.resolveEncryptionKey());
        return {
            required: required,
            ready: ready,
            reason: !required ? 'NOT_REQUIRED' : ready ? 'READY' : 'ENCRYPTION_KEY_REQUIRED'
        };
    },

    /** Derives the wrapped path from a logical credential selector without reading its value. Conflicting declarations fail closed. */
    resolveFieldPath: function (field) {
        if (field.credentialReference === undefined) return field.path;
        const reference = field.credentialReference;
        if (typeof reference !== 'string' || !/^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(reference) ||
            reference.split('.').some(part => ['__proto__', 'prototype', 'constructor'].includes(part))) {
            throw new CLASSES.NodicsError('ERR_SYS_00002', 'Invalid runtime credential selector');
        }
        const path = ['credentials', reference, 'value'];
        if (field.path !== undefined && !_.isEqual(field.path, path)) {
            throw new CLASSES.NodicsError('ERR_SYS_00002', 'Conflicting runtime credential path');
        }
        return path;
    },

    /** Resolves one field from runtime, secure, or credential configuration sources. */
    resolveFieldValue: function (field, tenant) {
        this.assertCredentialSensitivity(field);
        const fieldPath = this.resolveFieldPath(field);
        let runtime = CONFIG.get('runtimeConfiguration', tenant) || {};
        let secure = CONFIG.get('secureConfiguration', tenant) || {};
        let generic = CONFIG.get('credentials', tenant) || {};
        let candidates = field.sources || [
            { root: 'runtimeConfiguration', path: fieldPath },
            { root: 'secureConfiguration', path: fieldPath },
            { root: 'credentials', path: field.credentialReference ? [field.credentialReference] : fieldPath }
        ];
        let roots = {
            runtimeConfiguration: runtime,
            secureConfiguration: secure,
            credentials: generic
        };
        for (let index = 0; index < candidates.length; index++) {
            let candidate = candidates[index];
            let value = _.get(roots[candidate.root] || {}, candidate.path);
            if (this.isPresent(value)) {
                return this.unwrapValue(value);
            }
        }
        return undefined;
    },

    /** Extracts the operator-facing scalar value from wrapped configuration entries. */
    unwrapValue: function (value) {
        if (value && typeof value === 'object') {
            if (['string', 'number', 'boolean'].includes(typeof value.value)) return value.value;
            if (typeof value.token === 'string') return value.token;
            if (typeof value.secretReference === 'string') return value.secretReference;
            return undefined;
        }
        return value;
    },

    /** Determines whether a field value is usable under its declared contract. */
    isConfigured: function (field, value) {
        if (!this.isPresent(value)) {
            return false;
        }
        if (['string', 'number', 'boolean'].includes(field.type) && typeof value !== field.type) {
            return false;
        }
        let unconfiguredValues = field.unconfiguredValues || ['', 'changeme', 'sample', 'placeholder'];
        if (typeof value === 'string' && unconfiguredValues.includes(value.trim())) {
            return false;
        }
        if (field.pattern && (typeof value !== 'string' || !(new RegExp(field.pattern).test(value)))) {
            return false;
        }
        return true;
    },

    /** Checks whether a candidate value is present before placeholder validation. */
    isPresent: function (value) {
        return value !== undefined && value !== null && value !== '';
    },

    /** Masks sensitive values for operator responses. */
    maskValue: function (value, field) {
        if (field.sensitive !== true) {
            return value;
        }
        let text = String(value);
        if (text.length <= 4) {
            return '****';
        }
        return text.slice(0, 2) + '****' + text.slice(-2);
    },

    /** Validates submitted values against the declared field types and patterns. */
    validateValues: function (schema, values, options) {
        options = options || {};
        let errors = [];
        let secretPersistence = this.getSecretPersistenceReadiness(schema, values);
        if (!secretPersistence.ready) {
            errors.push('Runtime configuration encryption key is required for sensitive values');
        }
        let fieldMap = {};
        (schema.fields || []).forEach(field => {
            fieldMap[field.code] = field;
        });
        Object.keys(values || {}).forEach(code => {
            let field = fieldMap[code];
            if (!field) {
                errors.push('Unknown runtime configuration field: ' + code);
                return;
            }
            let value = values[code];
            if (field.sensitive === true && typeof value === 'string' && options.allowSensitivePlainValue !== true) {
                errors.push('Sensitive runtime configuration field must not be submitted as a plain value: ' + code);
                return;
            }
            if (field.type === 'boolean' && typeof value !== 'boolean') {
                errors.push('Runtime configuration field must be boolean: ' + code);
            } else if (field.type === 'number' && typeof value !== 'number') {
                errors.push('Runtime configuration field must be number: ' + code);
            } else if (field.type === 'string' && typeof value !== 'string') {
                errors.push('Runtime configuration field must be string: ' + code);
            } else if (field.pattern && typeof value === 'string' && !(new RegExp(field.pattern).test(value))) {
                errors.push('Runtime configuration field does not match required pattern: ' + code);
            }
        });
        return {
            valid: errors.length === 0,
            errors: errors,
            secretPersistence: secretPersistence,
            maskedValues: this.maskUpdateValues(schema, values)
        };
    },

    /** Builds the persisted runtime configuration record for one schema update. */
    createRuntimeConfigurationRecord: function (request, schemaCode, schema, values) {
        let fields = {};
        (schema.fields || []).forEach(field => {
            if (!Object.prototype.hasOwnProperty.call(values || {}, field.code)) {
                return;
            }
            fields[field.code] = this.createFieldRecord(field, values[field.code]);
        });
        return {
            code: this.runtimeRecordCode(request, schemaCode),
            active: true,
            ownerModule: schema.ownerModule,
            schemaCode: schemaCode,
            capabilityGroup: schema.capabilityGroup,
            category: schema.category,
            scope: this.resolveScope(request),
            tenant: this.getTenant(request),
            fields: fields,
            status: 'CONFIGURED',
            revision: this.createRevision(),
            requestedBy: this.resolveRuntimeActor(request),
            updatedAt: new Date().toISOString(),
            changedFieldCodes: Object.keys(fields),
            refreshBehavior: schema.refreshBehavior || 'runtime'
        };
    },

    /** Builds one persisted field record, encrypting sensitive values. */
    createFieldRecord: function (field, value) {
        let record = {
            sensitive: field.sensitive === true,
            restartRequired: field.restartRequired === true,
            updatedAt: new Date().toISOString()
        };
        if (field.credentialReference !== undefined) record.credentialReference = field.credentialReference;
        if (field.sensitive === true) {
            record.encryptedValue = this.encryptSensitiveValue(String(value));
            record.maskedValue = this.maskValue(value, field);
        } else {
            record.value = value;
        }
        return record;
    },

    /** Encrypts a sensitive configuration value for persisted storage. */
    encryptSensitiveValue: function (value) {
        let key = this.resolveEncryptionKey();
        if (!key) {
            throw new CLASSES.NodicsError('ERR_SYS_00002', 'Runtime configuration encryption key is required for sensitive values');
        }
        let iv = crypto.randomBytes(12);
        let cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
        let encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
        return {
            algorithm: 'aes-256-gcm',
            iv: iv.toString('base64'),
            value: encrypted.toString('base64'),
            authTag: cipher.getAuthTag().toString('base64')
        };
    },

    /** Decrypts a sensitive configuration envelope for effective runtime application. */
    decryptSensitiveValue: function (envelope, tenant) {
        if (!envelope) {
            return undefined;
        }
        let key = this.resolveEncryptionKey(tenant);
        if (!key) {
            throw new CLASSES.NodicsError('ERR_SYS_00002', 'Runtime configuration encryption key is required for sensitive values');
        }
        let decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(envelope.iv, 'base64'));
        decipher.setAuthTag(Buffer.from(envelope.authTag, 'base64'));
        return Buffer.concat([
            decipher.update(Buffer.from(envelope.value, 'base64')),
            decipher.final()
        ]).toString('utf8');
    },

    /** Resolves the configured AES key material for runtime configuration secrets. */
    resolveEncryptionKey: function (tenant) {
        let security = CONFIG.get('runtimeConfigurationSecurity', tenant) || {};
        let configured = security.encryptionKey;
        if (!configured || typeof configured !== 'string') {
            return undefined;
        }
        if (/^[a-f0-9]{64}$/i.test(configured)) {
            return Buffer.from(configured, 'hex');
        }
        return crypto.createHash('sha256').update(configured).digest();
    },

    /** Persists the runtime configuration record through the generated value service. */
    persistRuntimeConfigurationRecord: async function (request, record) {
        let service = SERVICE.DefaultRuntimeConfigurationValueService;
        if (!service || typeof service.get !== 'function' || typeof service.save !== 'function') {
            return Promise.reject(new CLASSES.NodicsError('ERR_SYS_00001', 'Runtime configuration value service is not available'));
        }
        const tenant = this.getTenant(request);
        const current = await this.readRuntimeConfigurationRecord(service, request, record.code);
        if (current) {
            if (current.ownerModule !== record.ownerModule || current.schemaCode !== record.schemaCode ||
                !_.isEqual(current.scope, record.scope) || !current.revision || !_.isPlainObject(current.fields) ||
                typeof service.update !== 'function') {
                throw new CLASSES.NodicsError('ERR_SYS_00002', 'Runtime configuration scope or revision is unavailable');
            }
            const merged = { ...record, fields: { ...current.fields, ...record.fields } };
            const response = await service.update({ tenant, authData: request.authData,
                query: { code: record.code, tenant, ownerModule: record.ownerModule, schemaCode: record.schemaCode, revision: current.revision },
                model: merged, options: { upsert: false, recursive: false } });
            if (generatedRevisionUpdateCount(response) !== 1) {
                throw new CLASSES.NodicsError('ERR_SYS_00002', 'Runtime configuration update was not acknowledged; reload before retrying');
            }
            // Only a replica that applied the exact predecessor can reuse unchanged protected values.
            if (this.configurationNodeState().active.get(record.code) !== current.revision)
                record.fields = merged.fields;
            return response;
        }
        const response = await service.save({ tenant, authData: request.authData, model: record,
            options: { insertOnly: true, recursive: false } });
        const saved = confirmedGeneratedInsertRow(response);
        if (!saved || ['code', 'tenant', 'ownerModule', 'schemaCode', 'scope', 'revision', 'fields', 'active'].some(
            key => !_.isEqual(saved[key], record[key]))) {
            throw new CLASSES.NodicsError('ERR_SYS_00002', 'Runtime configuration save was not acknowledged');
        }
        return response;
    },

    /** Applies a persisted record into the effective tenant runtime configuration layer. */
    applyRuntimeConfigurationRecord: async function (request, record, confirmAdmission) {
        const tenant = this.getTenant(request);
        if (record.tenant !== tenant) {
            throw new CLASSES.NodicsError('ERR_SYS_00002', 'Runtime configuration scope mismatch');
        }
        const schema = await this.resolveSchema(record.schemaCode, tenant, record);
        if (record.ownerModule !== schema.ownerModule) {
            throw new CLASSES.NodicsError('ERR_SYS_00002', 'Runtime configuration scope mismatch');
        }
        // The effective writer operates at tenant scope. Other selections retain their own persisted records.
        if (record.scope?.level !== 'tenant' || record.scope.code !== tenant) return {};
        if (confirmAdmission) await confirmAdmission();
        return this.installRuntimeRecord(record, schema, false);
    },

    /** Issue a local receipt only after the effective configuration owner accepts the patch. */
    installRuntimeRecord: function (record, schema, startup) {
        const active = this.configurationNodeState().active;
        if (!this.validRevision(record.revision))
            throw new CLASSES.NodicsError('ERR_SYS_00002', 'Runtime configuration revision is missing');
        if (active.get(record.code) === record.revision) return {};
        const patch = this.createEffectiveRuntimePatch(record, schema);
        if (!startup && this.requiresRestart(schema, record)) return {};
        if (!Object.keys(patch).length || typeof CONFIG.changeTenantProperties !== 'function')
            throw new CLASSES.NodicsError('ERR_SYS_00002', 'Runtime configuration application unavailable');
        CONFIG.changeTenantProperties({ runtimeConfiguration: patch }, record.tenant);
        active.set(record.code, record.revision);
        return patch;
    },

    /** Creates the effective runtime configuration patch represented by a record. */
    createEffectiveRuntimePatch: function (record, schema) {
        let patch = {};
        (schema.fields || []).forEach(field => {
            let fieldRecord = record.fields && record.fields[field.code];
            if (!fieldRecord) {
                return;
            }
            if (fieldRecord.credentialReference !== undefined && fieldRecord.credentialReference !== field.credentialReference)
                throw new CLASSES.NodicsError("ERR_SYS_00002", "Stored runtime credential slot changed");
            if ((field.sensitive === true) !== (fieldRecord.sensitive === true) ||
                (field.sensitive === true && (Object.hasOwn(fieldRecord, 'value') || !fieldRecord.encryptedValue))) {
                throw new CLASSES.NodicsError('ERR_SYS_00002', 'Stored runtime field protection does not match its schema');
            }
            let value = field.sensitive ? this.decryptSensitiveValue(fieldRecord.encryptedValue, record.tenant) : fieldRecord.value;
            if (field.sensitive && field.type === 'boolean' && (value === 'true' || value === 'false')) value = value === 'true';
            if (field.sensitive && field.type === 'number' && typeof value === 'string' && value.trim()) value = Number(value);
            if (typeof value !== field.type || (field.type === 'number' && !Number.isFinite(value))) {
                throw new CLASSES.NodicsError('ERR_SYS_00002', 'Stored runtime field type does not match its schema');
            }
            const fieldPath = this.resolveFieldPath(field);
            if (fieldPath) {
                if (this.fieldPathTargetsValue(fieldPath)) {
                    _.set(patch, fieldPath, value);
                } else {
                    _.set(patch, fieldPath, { value: value });
                }
            }
        });
        return patch;
    },

    /** Identifies schema paths that target an existing wrapped credential value. */
    fieldPathTargetsValue: function (path) {
        if (Array.isArray(path)) {
            return path[path.length - 1] === 'value';
        }
        return typeof path === 'string' && path.split('.').pop() === 'value';
    },

    /** Publishes the cluster/runtime refresh event for a saved configuration record. */
    publishRuntimeConfigurationChanged: function (request, record) {
        if (!SERVICE.DefaultEventService || typeof SERVICE.DefaultEventService.publish !== 'function') {
            return Promise.resolve({ skipped: true, reason: 'event_service_unavailable' });
        }
        return SERVICE.DefaultEventService.publish({
            tenant: this.getTenant(request),
            event: 'runtimeConfigurationChanged',
            data: {
                code: record.code,
                ownerModule: record.ownerModule,
                schemaCode: record.schemaCode,
                scope: record.scope,
                revision: record.revision,
                changedFieldCodes: record.changedFieldCodes,
                refreshBehavior: record.refreshBehavior,
                restartRequired: this.requiresRestart(this.getSchemaRegistry(record.tenant)[record.schemaCode], record)
            },
            correlationId: request && request.correlationId
        }).catch(error => ({ skipped: true, reason: 'event_publish_failed', errorCode: error.code }));
    },

    /** Projects a persisted record for API output with encrypted values removed. */
    describeRuntimeConfigurationRecord: function (record) {
        let copy = _.cloneDeep(record);
        Object.keys(copy.fields || {}).forEach(fieldCode => {
            delete copy.fields[fieldCode].credentialReference;
            if (copy.fields[fieldCode].sensitive) {
                delete copy.fields[fieldCode].encryptedValue;
                copy.fields[fieldCode].value = copy.fields[fieldCode].maskedValue;
            }
        });
        return copy;
    },

    /** Creates the deterministic persisted record code for tenant, scope, and schema. */
    runtimeRecordCode: function (request, schemaCode) {
        let scope = this.resolveScope(request);
        return [this.getTenant(request), scope.level, scope.code, schemaCode].filter(Boolean).join(':');
    },

    /** Resolves the update scope declared by the request payload. */
    resolveScope: function (request) {
        let payload = this.getPayload(request);
        return {
            level: payload.scopeLevel || 'tenant',
            code: payload.scopeCode || this.getTenant(request)
        };
    },

    /** Creates an opaque revision token for runtime configuration records. */
    createRevision: function () {
        return Date.now().toString(36) + crypto.randomBytes(4).toString('hex');
    },

    /** Resolves the authenticated actor recorded on the configuration update. */
    resolveRuntimeActor: function (request) {
        let authData = request && (request.authData || request.autData) || {};
        return authData.loginId || authData.serviceId || authData.sub || authData.code || authData.userId || authData.uid || authData.email;
    },

    /** Masks submitted values for validation responses. */
    maskUpdateValues: function (schema, values) {
        let masked = {};
        (schema.fields || []).forEach(field => {
            if (Object.prototype.hasOwnProperty.call(values || {}, field.code)) {
                masked[field.code] = this.maskValue(values[field.code], field);
            }
        });
        return masked;
    },

    /** Extracts the schema code from params, query, or body payload. */
    getSchemaCode: function (request) {
        let payload = this.getPayload(request);
        return request.schemaCode || payload.schemaCode || payload.code || payload.configurationCode;
    },

    /** Merges supported HTTP request payload locations into one object. */
    getPayload: function (request) {
        let httpRequest = request && request.httpRequest ? request.httpRequest : {};
        return _.merge({}, request && request.query || {}, httpRequest.params || {}, httpRequest.query || {}, httpRequest.body || {});
    },

    /** Resolves the active tenant for runtime configuration operations. */
    getTenant: function (request) {
        return request && request.tenant || CONFIG.get('defaultTenant') || 'default';
    }
};
