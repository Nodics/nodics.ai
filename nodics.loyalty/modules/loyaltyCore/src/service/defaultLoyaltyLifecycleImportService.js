/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module loyaltyCore/service/defaultLoyaltyLifecycleImportService
 * @description Reconciles independently selected Sample movement records through the generated, tenant-bound owner.
 * @layer service
 * @owner loyaltyCore
 * @override Preserve owner source identity, exact replay and all receiver authorization gates.
 */
const { isDeepStrictEqual: same } = require('node:util');

module.exports = {
    /** Uses the real save gates for read-only acknowledgement of an exact already-posted row. */
    authorizeExisting: async function (request, schemaModel, model) {
        const write = {
            tenant: request.tenant, model, schemaModel,
            authData: { userGroups: request.header.options.userGroups },
        };
        const initializer = SERVICE.DefaultModelSaveInitializerService;
        await new Promise((resolve, reject) => initializer.checkAccess(write, {}, {
            nextSuccess: resolve, error: (_q, _r, error) => reject(error),
        }));
        await SERVICE.DefaultSchemaWriteAccessPolicyService.enforceCreatePolicies(write, {});
    },

    /** Reads exactly zero or one persisted row, using the original tenant and header's approved groups. */
    readRow: async function (service, request, code) {
        const reply = await service.get({
            tenant: request.tenant, authData: { userGroups: request.header.options.userGroups }, query: { code },
            options: { recursive: false, skipItemCache: true }, searchOptions: { pageSize: 2, pageNumber: 1 },
        });
        if (!UTILS.isCompleteGeneratedFind(reply, 1) || reply.count !== reply.result.length ||
            (reply.totalCount !== undefined && reply.totalCount !== reply.result.length) ||
            reply.result.some(row => !row._id || row.code !== code ||
                (row.tenant !== undefined && row.tenant !== request.tenant))) this.refuse();
        return reply.result[0];
    },

    /** Compares all business fields. The base schema's generated audit columns and default access groups are storage evidence. */
    verifyExisting: function (row, expected, header) {
        const fields = { ...row };
        delete fields._id;
        for (const name of ['created', 'updated', 'createdBy', 'updatedBy']) {
            if (!Object.hasOwn(expected, name)) delete fields[name];
        }
        if (!Object.hasOwn(expected, 'accessGroups') &&
            same(fields.accessGroups, header.rawSchema.definition?.accessGroups?.default)) delete fields.accessGroups;
        if (!same(fields, expected)) this.refuse();
    },

    /** Refuses unresolved source identity, partial lookup or changed owner evidence before acknowledging the file. */
    refuse: function () {
        throw new CLASSES.DataImportError('ERR_IMP_00003', 'Loyalty Sample lifecycle evidence requires reconciliation');
    },

    /** Reconciles a selected immutable owner sample, or delegates an ordinary import unchanged. */
    reconcileSelected: async function (request) {
        const header = request.header, options = header?.options;
        if (!options?.schemaName || !this.lifecycleSamples || !header.localSchemaAvailable ||
            !NODICS.isModuleActive(options.moduleName)) return undefined;
        const owner = NODICS.getModule(options.moduleName);
        const sources = owner && Object.hasOwn(this.lifecycleSamples, owner.name) && this.lifecycleSamples[owner.name];
        if (!sources || !Object.hasOwn(sources, options.dataFilePrefix)) return undefined;
        const selection = sources[options.dataFilePrefix]();
        const importer = SERVICE.DefaultModelImportProcessService;
        const { definition, rows } = selection;
        if (!request.tenant || options.enterpriseCode !== undefined || options.enabled !== definition.options.enabled ||
            options.schemaName !== definition.options.schemaName ||
            options.operation !== definition.options.operation || !same(header.query, definition.query) ||
            (options.owningModule && NODICS.getModule(options.owningModule) !== owner) ||
            header.rawSchema !== owner.rawSchema[options.schemaName]) this.refuse();
        const incoming = Array.isArray(request.dataModel) ? request.dataModel : [request.dataModel];
        const models = importer.normalizeModelsForSchema(header, incoming);
        const canonical = importer.normalizeModelsForSchema(header, Object.values(rows));
        if (!models.length || new Set(models.map(row => row?.code)).size !== models.length ||
            models.some(model => !model?.code || !canonical.some(row => same(row, model)))) this.refuse();
        const service = await importer.ensureLocalSchemaService(request);
        const schema = importer.requireRuntimeSchemaModel(owner.name, UTILS.createModelName(options.schemaName), request);
        const installed = await SERVICE.DefaultDatabaseModelHandlerService.inspectIndexes(schema);
        if (installed?.versioned !== false || !installed.indexes?.some(index => index.unique === true &&
            !index.sparse && !index.partialFilterExpression && (!index.collation || index.collation.locale === 'simple') &&
            same(index.key, { code: 1 }))) this.refuse();
        const missing = [];
        for (const model of models) {
            const existing = await this.readRow(service, request, model.code);
            if (!existing) missing.push(model);
            else {
                await this.authorizeExisting(request, schema, model);
                this.verifyExisting(existing, model, header);
            }
        }
        if (missing.length) {
            // Keep source and finalized header objects unchanged across concurrent tenants or retry.
            const guarded = { ...request, header: { ...header, options: { ...options, insertOnly: true } } };
            await importer.insertLocalSchemaModel(guarded, missing);
        }
        const verified = [];
        for (const model of models) {
            const current = await this.readRow(service, request, model.code);
            if (!current) this.refuse();
            this.verifyExisting(current, model, header);
            verified.push(current);
        }
        return verified;
    },

    /** Completes the registered pipeline step once after the owner has resolved the data. */
    reconcile: function (request, response, process) {
        return this.reconcileSelected(request).then(
            rows => rows === undefined ? process.nextSuccess(request, response) : process.stop(request, response, rows),
            error => process.error(request, response, error)
        );
    },
};
