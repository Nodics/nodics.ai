/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/service/migration/defaultCmsMigrationService
 * @description Provides tenant-scoped preview, versioned apply, audit, idempotency, and rollback for CMS contract upgrades.
 * @layer service
 * @owner cms
 * @override Later modules may replace policy or transformation members while preserving preview safety and audited rollback.
 */
const { defaults, integer } = require('../../utils/cmsRuntimeSettings');
const { randomUUID } = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');

module.exports = {
    /** Returns effective layered CMS migration policy. */
    getPolicy: function (tenant) { return CONFIG.get('cms', tenant)?.migration || {}; },
    /** Resolves the migration tenant without crossing request authorization. */
    getTenant: function (request) {
        const tenant = request?.tenant;
        if (typeof tenant !== 'string' || !tenant.trim() || tenant !== tenant.trim() ||
            (request.authData?.tenant !== undefined && request.authData.tenant !== tenant)) throw new CLASSES.NodicsError('ERR_CMS_00120');
        return tenant;
    },
    /** Resolves the authenticated migration actor. */
    getActor: function (request) {
        let auth = request.authData || {};
        return auth.loginId || auth.serviceId || auth.code || auth.userId;
    },
    /** Builds a generated-service request preserving tenant and authenticated actor context. */
    serviceRequest: function (request, additions) {
        return Object.assign({ tenant: this.getTenant(request), authData: request.authData, options: { recursive: false } }, additions || {});
    },
    /** Checks the generated owner's acknowledgement before interpreting result or count. */
    acknowledged: function (response, code) {
        if (response?.code !== code || response.success === false || response.acknowledged === false ||
            response.error || (response.errors != null && (!Array.isArray(response.errors) || response.errors.length))) {
            throw new CLASSES.NodicsError('ERR_CMS_00120');
        }
        return response.result;
    },
    /** Reads stable ordered pages of each owner collection under the original tenant and configured database page size. */
    readCollection: async function (request, service) {
        const tenant = this.getTenant(request);
        const pageSize = CONFIG.get('defaultPageSize', tenant);
        if (!Number.isSafeInteger(pageSize) || pageSize < 1) throw new CLASSES.NodicsError('ERR_CMS_00120');
        const rows = [], seen = new Set();
        let total;
        for (let pageNumber = 1; ; pageNumber++) {
            const response = await service.get(this.serviceRequest(request, { query: {},
                options: { recursive: false, skipItemCache: true }, searchOptions: { pageNumber, pageSize, sort: { code: 1 } } }));
            const page = this.acknowledged(response, 'SUC_FIND_00000');
            if (this.getTenant(request) !== tenant || !Number.isSafeInteger(response.count) || response.count < 0 ||
                (total !== undefined && response.count !== total) || !Array.isArray(page) ||
                page.length !== Math.min(pageSize, response.count - rows.length)) throw new CLASSES.NodicsError('ERR_CMS_00120');
            total = response.count;
            for (const row of page) {
                if (typeof row?.code !== 'string' || !row.code.trim() || seen.has(row.code) ||
                    (row.tenant !== undefined && row.tenant !== tenant)) throw new CLASSES.NodicsError('ERR_CMS_00120');
                rows.push(row);
                seen.add(row.code);
            }
            if (rows.length === total) return rows;
        }
    },
    /** Reads all six CMS owner collections before calculating or applying a migration. */
    loadState: async function (request) {
        const owners = { types: SERVICE.DefaultCmsTypeCodeService, renderers: SERVICE.DefaultCmsTypeCode2RendererService,
            pages: SERVICE.DefaultCmsPageService, components: SERVICE.DefaultCmsComponentService,
            associations: SERVICE.DefaultCmsComponentDetailService, routes: SERVICE.DefaultCmsPageRouteService };
        return Object.fromEntries(await Promise.all(Object.entries(owners).map(async ([name, service]) =>
            [name, await this.readCollection(request, service)])));
    },
    /** Normalizes a populated or scalar reference into its code. */
    codeOf: function (value) { return value && typeof value === 'object' ? value.code : value; },
    /** Builds deterministic type-authority backfill changes and reports conflicting usage. */
    buildTypeChanges: function (state, manualActions, policy = this.getPolicy()) {
        let pageTypes = new Set(state.pages.map(page => this.codeOf(page.typeCode)).filter(Boolean));
        let componentTypes = new Set(state.components.map(component => this.codeOf(component.typeCode)).filter(Boolean));
        return state.types.reduce((changes, type) => {
            let inPages = pageTypes.has(type.code), inComponents = componentTypes.has(type.code);
            if (inPages && inComponents) {
                manualActions.push({ reason: 'TYPE_AUTHORITY_CONFLICT', schema: 'cmsTypeCode', code: type.code });
                return changes;
            }
            let kind = inPages ? 'PAGE' : 'COMPONENT';
            let version = policy.targetContractVersion !== undefined ? Number(policy.targetContractVersion) : 0;
            if (type.kind !== kind || type.contractVersion !== version) changes.push({ schema: 'cmsTypeCode', operation: 'UPDATE', code: type.code, from: { kind: type.kind, contractVersion: type.contractVersion }, to: { kind: kind, contractVersion: version } });
            return changes;
        }, []);
    },
    /** Builds logical renderer-key migrations from explicit layered mappings. */
    buildRendererChanges: function (state, manualActions, policy = this.getPolicy()) {
        let mappings = policy.rendererMappings || {};
        return state.renderers.reduce((changes, renderer) => {
            let target = mappings[renderer.renderer];
            let looksExecutable = /[\\/]|^(https?|javascript|data|file):/i.test(renderer.renderer || '');
            if (!target && looksExecutable) manualActions.push({ reason: 'RENDERER_MAPPING_REQUIRED', schema: 'cmsTypeCode2Renderer', code: renderer.code, renderer: renderer.renderer });
            if (target && target !== renderer.renderer) changes.push({ schema: 'cmsTypeCode2Renderer', operation: 'UPDATE', code: renderer.code, from: { renderer: renderer.renderer, contractVersion: renderer.contractVersion }, to: { renderer: target, contractVersion: 0 } });
            return changes;
        }, []);
    },
    /** Builds slot defaults and deterministic per-source/slot ordering changes. */
    buildAssociationChanges: function (state) {
        let grouped = {};
        state.associations.forEach(item => {
            let slot = item.slot || 'default';
            let key = item.source + '|' + slot;
            (grouped[key] = grouped[key] || []).push(item);
        });
        let changes = [];
        Object.keys(grouped).sort().forEach(key => grouped[key].sort((a, b) => (a.index || 0) - (b.index || 0) || String(a.code).localeCompare(String(b.code))).forEach((item, index) => {
            let slot = item.slot || 'default';
            if (item.slot !== slot || item.index !== index) changes.push({ schema: 'cmsComponentDetail', operation: 'UPDATE', code: item.code, from: { slot: item.slot, index: item.index }, to: { slot: slot, index: index } });
        }));
        return changes;
    },
    /** Builds route creation changes only from explicit project-owned mappings. */
    buildRouteChanges: function (state, manualActions, policy = this.getPolicy()) {
        let existing = new Set(state.routes.map(route => [route.site, route.path, route.locale, route.channel].join('|')));
        let mappings = policy.routeMappings || [];
        let changes = mappings.filter(route => !existing.has([route.site, route.path, route.locale || 'default', route.channel || 'web'].join('|'))).map(route => ({ schema: 'cmsPageRoute', operation: 'CREATE', code: route.code, from: null, to: Object.assign({ active: true, locale: 'default', channel: 'web', deliveryState: 'DRAFT', accessMode: 'AUTHENTICATED' }, route) }));
        let routedPages = new Set(state.routes.map(route => this.codeOf(route.page)).concat(mappings.map(route => this.codeOf(route.page))));
        state.pages.filter(page => !routedPages.has(page.code)).forEach(page => manualActions.push({ reason: 'ROUTE_MAPPING_REQUIRED', schema: 'cmsPage', code: page.code }));
        (policy.identifierMappings || []).forEach(mapping => manualActions.push({ reason: 'IDENTIFIER_CASCADE_REVIEW_REQUIRED', mapping: mapping }));
        return changes;
    },
    /** Computes the complete safe and idempotent CMS migration preview. */
    buildPreview: function (state, tenant) {
        const policy = this.getPolicy(tenant);
        let manualActions = [];
        let changes = [].concat(this.buildTypeChanges(state, manualActions, policy), this.buildRendererChanges(state, manualActions, policy), this.buildAssociationChanges(state), this.buildRouteChanges(state, manualActions, policy));
        return { migrationVersion: integer(policy, defaults.migration, 'version'), changes: changes, changeCount: changes.length, manualActions: manualActions, manualActionCount: manualActions.length, idempotent: changes.length === 0 };
    },
    /** Returns a non-mutating CMS migration preview. */
    previewMigration: async function (request) { return { code: 'SUC_SYS_00000', data: this.buildPreview(await this.loadState(request), this.getTenant(request)) }; },
    /** Resolves the generated service authoritative for one migration schema. */
    serviceFor: function (schema) {
        return { cmsTypeCode: SERVICE.DefaultCmsTypeCodeService, cmsTypeCode2Renderer: SERVICE.DefaultCmsTypeCode2RendererService, cmsComponentDetail: SERVICE.DefaultCmsComponentDetailService, cmsPageRoute: SERVICE.DefaultCmsPageRouteService }[schema];
    },
    /** Builds exact prior-field conditions, including absent historical values, for a migration update. */
    matchFields: function (fields) {
        return Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, value === undefined ? { $exists: false } : value]));
    },
    /** Validates a generated mutation changed exactly one record. */
    changed: function (response, remove = false, versioned = false) {
        const result = this.acknowledged(response, remove ? 'SUC_DEL_00000' : 'SUC_UPD_00000');
        const count = remove ? result?.deletedCount ?? result?.n ?? result?.result?.n
            : result?.modifiedCount ?? result?.nModified ?? result?.result?.nModified ?? (versioned ? result?.insertedCount : undefined) ?? result?.n ?? result?.result?.n;
        if (result?.acknowledged === false || count !== 1) throw new CLASSES.NodicsError('ERR_CMS_00120');
    },
    /** Applies one previewed change through its existing generated schema service. */
    applyChange: async function (request, change) {
        let service = this.serviceFor(change.schema);
        if (!service) return Promise.reject(new CLASSES.NodicsError('CMS_MIGRATION_SCHEMA_UNSUPPORTED', 'Unsupported migration schema'));
        if (change.operation === 'CREATE') {
            const saved = this.acknowledged(await service.save(this.serviceRequest(request, { model: change.to, options: { recursive: false, insertOnly: true } })), 'SUC_SAVE_00000');
            if (saved?.code !== change.code) throw new CLASSES.NodicsError('ERR_CMS_00120');
            return;
        }
        const update = this.serviceRequest(request, { query: { code: change.code, ...this.matchFields(change.from) },
            options: { recursive: false, upsert: false }, model: { $set: change.to } });
        const response = await service.update(update);
        this.changed(response, false, update.schemaModel?.versioned === true);
    },
    /** Persists a redacted CMS migration audit record. */
    saveAudit: function (request, model) { return SERVICE.DefaultCmsMigrationAuditService.save(this.serviceRequest(request, { model: model })); },
    /** Applies the current migration change set and records success or failure. */
    applyMigration: async function (request) {
        let preview = this.buildPreview(await this.loadState(request), this.getTenant(request));
        let auditCode = 'cmsMigration_' + this.getTenant(request) + '_' + randomUUID();
        let audit = { code: auditCode, active: true, migrationVersion: preview.migrationVersion, status: 'APPLYING', tenant: this.getTenant(request), requestedBy: this.getActor(request), preview: preview, snapshot: { changes: preview.changes.map(change => ({ schema: change.schema, operation: change.operation, code: change.code, from: change.from })) }, correlationId: request.correlationId };
        const saved = this.acknowledged(await this.saveAudit(request, audit), 'SUC_SAVE_00000');
        if (saved?.code !== auditCode) throw new CLASSES.NodicsError('ERR_CMS_00120');
        try {
            for (let change of preview.changes) await this.applyChange(request, change);
            audit.status = preview.idempotent ? 'NO_CHANGES' : 'APPLIED';
            audit.result = { changed: preview.changeCount, manualActions: preview.manualActionCount };
            this.changed(await SERVICE.DefaultCmsMigrationAuditService.update(this.serviceRequest(request, { query: { code: auditCode, status: 'APPLYING' }, model: { $set: { status: audit.status, result: audit.result } } })));
            return { code: 'SUC_SYS_00000', data: audit };
        } catch (error) {
            await SERVICE.DefaultCmsMigrationAuditService.update(this.serviceRequest(request, { query: { code: auditCode, status: 'APPLYING' }, model: { $set: { status: 'FAILED', result: { failure: { code: error.code || 'CMS_MIGRATION_FAILED', message: 'CMS migration failed; inspect correlated diagnostics' } } } } })).catch(() => false);
            throw error;
        }
    },
    /** Restores audited update values and removes route records created by the migration. */
    rollbackMigration: async function (request) {
        let auditCode = request.cmsMigration && request.cmsMigration.auditCode;
        if (!auditCode) throw new CLASSES.NodicsError('CMS_MIGRATION_AUDIT_REQUIRED', 'auditCode is required');
        const tenant = this.getTenant(request);
        const result = await SERVICE.DefaultCmsMigrationAuditService.get(this.serviceRequest(request, {
            query: { code: auditCode, tenant }, searchOptions: { pageNumber: 1, pageSize: 2 } }));
        const rows = this.acknowledged(result, 'SUC_FIND_00000');
        if (!Array.isArray(rows) || rows.length > 1 || (result.count !== undefined && result.count !== rows.length))
            throw new CLASSES.NodicsError('ERR_CMS_00120');
        const audit = rows[0];
        if (audit && (audit.code !== auditCode || audit.tenant !== tenant)) throw new CLASSES.NodicsError('ERR_CMS_00120');
        if (!audit || !audit.snapshot || !Array.isArray(audit.snapshot.changes)) throw new CLASSES.NodicsError('CMS_MIGRATION_AUDIT_NOT_FOUND', 'Migration audit snapshot was not found');
        if (audit.status === 'ROLLED_BACK') return { code: 'SUC_SYS_00000', data: { auditCode: auditCode, status: 'ROLLED_BACK', idempotent: true } };
        if (!['APPLIED', 'NO_CHANGES'].includes(audit.status) || !Array.isArray(audit.preview?.changes) ||
            audit.preview.changes.length !== audit.snapshot.changes.length) throw new CLASSES.NodicsError('ERR_CMS_00120');
        const steps = audit.snapshot.changes.map((change, index) => {
            const original = audit.preview.changes[index];
            if (!original || !this.serviceFor(change.schema) || original.schema !== change.schema || original.code !== change.code ||
                original.operation !== change.operation || !original.to || typeof original.to !== 'object' ||
                !['UPDATE', 'CREATE'].includes(change.operation) || !isDeepStrictEqual(original.from, change.from) ||
                (change.operation === 'UPDATE' && (!change.from || typeof change.from !== 'object'))) throw new CLASSES.NodicsError('ERR_CMS_00120');
            return { change, original };
        });
        for (const { change, original } of steps.reverse()) {
            const service = this.serviceFor(change.schema);
            const query = { ...original.to, code: change.code };
            const live = await service.get(this.serviceRequest(request, { query: { code: change.code },
                options: { recursive: false, skipItemCache: true }, searchOptions: { pageNumber: 1, pageSize: 2, sort: { versionId: -1 } } }));
            const rows = this.acknowledged(live, 'SUC_FIND_00000');
            if (!Array.isArray(rows) || rows.length > 1 || (live.count !== undefined && live.count !== rows.length) ||
                rows.some(row => row?.code !== change.code || (row.tenant !== undefined && row.tenant !== tenant)))
                throw new CLASSES.NodicsError('ERR_CMS_00120');
            if (!rows.length && change.operation === 'CREATE') continue;
            if (!rows.length) throw new CLASSES.NodicsError('ERR_CMS_00120');
            if (change.operation === 'UPDATE' && Object.keys(original.to).every(key =>
                isDeepStrictEqual(rows[0][key], change.from?.[key]))) continue;
            if (!Object.entries(original.to).every(([key, value]) =>
                isDeepStrictEqual(rows[0][key], value))) throw new CLASSES.NodicsError('ERR_CMS_00120');
            if (change.operation === 'CREATE') {
                this.changed(await service.remove(this.serviceRequest(request, { query })), true);
            } else {
                const fields = Object.keys(original.to);
                const restore = Object.fromEntries(fields.filter(key => Object.hasOwn(change.from, key) && change.from[key] !== undefined)
                    .map(key => [key, change.from[key]]));
                const unset = Object.fromEntries(fields.filter(key => !Object.hasOwn(restore, key)).map(key => [key, '']));
                const model = { ...(Object.keys(restore).length ? { $set: restore } : {}),
                    ...(Object.keys(unset).length ? { $unset: unset } : {}) };
                const update = this.serviceRequest(request, { query, model, options: { recursive: false, upsert: false } });
                const response = await service.update(update);
                this.changed(response, false, update.schemaModel?.versioned === true);
            }
        }
        this.changed(await SERVICE.DefaultCmsMigrationAuditService.update(this.serviceRequest(request, {
            query: { code: auditCode, tenant, status: audit.status }, model: { $set: {
                status: 'ROLLED_BACK', result: { restored: audit.snapshot.changes.length } } } })));
        return { code: 'SUC_SYS_00000', data: { auditCode: auditCode, status: 'ROLLED_BACK', restored: audit.snapshot.changes.length } };
    }
};
