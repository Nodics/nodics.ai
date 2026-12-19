/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module commsSchema/service/defaultCommunicationTemplateImportScopeService
 * @description Keeps Communication template records in their authored tenant during direct import, finalized replay and generated saves.
 * @layer service
 * @owner commsSchema
 * @override Preserve the original template record, actual receiver and all nImport source, permission and receipt checks.
 */
'use strict';

module.exports = {
    /** Recognizes only the Communication-owned template schemas on the registered receiver. */
    owns: function (options) {
        if (!['commsTemplate', 'commsTemplateVersion'].includes(options?.schemaName)) return false;
        if (options.moduleName === 'commsSchema') return true;
        const owner = NODICS.getModule('commsSchema');
        return !!owner && !!options.moduleName && NODICS.getModule(options.moduleName) === owner;
    },

    /** Requires a complete, canonical persisted tenant value without manufacturing a destination. */
    tenant: function (row) {
        const tenant = row?.tenant;
        if (typeof tenant !== 'string' || !tenant || tenant !== tenant.trim())
            throw new CLASSES.NodicsError('ERR_IMP_00003', 'Communication template tenant is missing or invalid');
        return tenant;
    },

    /** Project a portable template only into the single signed destination already admitted by nImport. */
    selectedRow: function (request, header, row) {
        if (header.options.useRequestTenant !== true) return row;
        const auth = request.authData;
        const tenant = this.tenant(request);
        const security = SERVICE.DefaultSecuredRequestPipelineService;
        if (!row || typeof row !== 'object' || Array.isArray(row) || Object.hasOwn(row, 'tenant') ||
            auth?.tenant !== tenant || auth.principalType !== 'human' || auth.tokenType !== 'access' ||
            !auth.loginId || !auth.entCode || auth.isSystem || auth.runtimeScope ||
            [request.entCode, request.enterpriseCode, auth.enterpriseCode].some(value => value !== undefined && value !== auth.entCode) ||
            !security?.isPermissionGranted('import.sample.run', security.getGrantedPermissions(request), {})) {
            throw new CLASSES.NodicsError('ERR_AUTH_00003', 'A signed template destination is required');
        }
        return { ...row, tenant };
    },

    /** Narrows ordinary direct imports before the common handler counts or writes each source row. */
    selectDirect: function (request) {
        if (!this.owns(request.header?.options)) return;
        if (!Array.isArray(request.models)) throw new CLASSES.NodicsError('ERR_IMP_00003');
        const options = request.header.options;
        if (options.useRequestTenant && !options.finalizeData)
            request.models = request.models.map(row => this.selectedRow(request, request.header, row));
        if (!options.useRequestTenant || !options.finalizeData)
            for (const row of request.models) this.tenant(row);
        // Finalized input is partitioned after nImport resolves the allowed and active destination tenants.
        if (options.finalizeData) return;
        const tenant = this.tenant(request);
        const admitted = SERVICE.DefaultFileDataImportProcessService.resolveTargetTenants(request, request.header);
        const rows = request.models.filter(row => admitted.includes(tenant) && row.tenant === tenant);
        SERVICE.DefaultImportDiagnosticsService?.increment(request, 'recordsSkipped', request.models.length - rows.length);
        request.models = rows;
    },

    /** Delegates each exact admitted partition to the original nImport batch, retry, and receipt owner. */
    selectFinalized: async function (request, response, process) {
        const data = request.fileData;
        const file = SERVICE.DefaultFileDataImportProcessService;
        if (!this.owns(data?.header?.options)) return file.processModels(request, response, process);
        try {
            const source = Object.entries(data.models || {});
            const groups = new Map();
            for (const [key, original] of source) {
                const row = this.selectedRow(request, data.header, original);
                const tenant = this.tenant(row);
                if (!groups.has(tenant)) groups.set(tenant, []);
                groups.get(tenant).push([key, row]);
            }
            const tenants = file.resolveTargetTenants(request, data.header);
            const failures = [];
            for (const tenant of tenants) {
                const selected = groups.get(tenant) || [];
                SERVICE.DefaultImportDiagnosticsService?.increment(request, 'recordsSkipped', source.length - selected.length);
                if (!selected.length) continue;
                const scoped = { ...request, fileData: { ...data, models: Object.fromEntries(selected) } };
                try {
                    await file.processTenantModel(scoped, response, { tenants: [tenant], errors: [] });
                } catch (error) {
                    if (file.shouldStopImportOnFailure(request)) throw error;
                    failures.push(error);
                }
            }
            if (failures.length) throw file.createAggregateImportError(failures, 'Communication template import failed');
            return process.nextSuccess(request, response);
        } catch (error) {
            return process.error(request, response, error);
        }
    },

    /** Checks every generated save, including a previously staged or remote envelope, before storage. */
    guardSave: function (request) {
        if (!this.owns(request.schemaModel) || this.tenant(request.model) !== this.tenant(request) ||
            (request.query?.tenant !== undefined && request.query.tenant !== request.tenant)) {
            throw new CLASSES.NodicsError('ERR_AUTH_00003', 'Communication template does not belong to the selected tenant');
        }
    },
};
