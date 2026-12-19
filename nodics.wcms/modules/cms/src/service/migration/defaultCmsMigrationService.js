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
const { createHash, randomUUID } = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');

module.exports = {
    /** Canonical digest includes source fields without persisting page bodies in the journal. */
    digest: function (value) {
        return createHash('sha256').update(JSON.stringify(value, (_, item) =>
            item && typeof item === 'object' && !Array.isArray(item)
                ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) : item)).digest('hex');
    },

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
    readCollection: async function (request, service, query = {}) {
        const tenant = this.getTenant(request);
        const pageSize = CONFIG.get('defaultPageSize', tenant);
        if (!Number.isSafeInteger(pageSize) || pageSize < 1) throw new CLASSES.NodicsError('ERR_CMS_00120');
        const rows = [], seen = new Set();
        let total;
        for (let pageNumber = 1; ; pageNumber++) {
            const response = await service.get(this.serviceRequest(request, { query,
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
    /** Bind each step to the selected Staged site, catalogue, employee and deployment. */
    documentationContext: async function (request, operation) {
        const input = request.cmsMigration, access = SERVICE.DefaultCmsDesignerAccessService;
        const headers = request.httpRequest?.headers || {};
        const scoped = { ...request, authorization: request.authorization || headers.authorization || headers.Authorization,
            cmsDesigner: { siteCode: input.siteCode, catalogCode: input.catalogCode } };
        const permission = 'cms.migration.' + operation;
        const scope = await access.scope(scoped, permission);
        const tenant = this.getTenant(scoped), employee = this.getActor(scoped);
        const { projectCode, environmentCode, serverCode } = CONFIG.get('runtimeIdentity', tenant) || {};
        if (![projectCode, environmentCode, serverCode, employee].every(v => typeof v === 'string' && v.trim()) ||
            [headers.authorization, headers.Authorization].some(v => v !== undefined && v !== scoped.authorization))
            throw new CLASSES.NodicsError('ERR_CMS_00120');
        const query = { site: scope.siteCode, contentCatalog: scope.catalogCode, active: true };
        const products = await this.readCollection(scoped, SERVICE.DefaultCmsDocumentationProductService, query);
        if (products.length !== 1 || Object.entries(query).some(([key, v]) => products[0][key] !== v) ||
            products[0].enterpriseCode !== undefined && products[0].enterpriseCode !== scope.enterpriseCode)
            throw new CLASSES.NodicsError('ERR_CMS_00120');
        const context = { ...scope, tenant, employee, projectCode, environmentCode, serverCode, product: products[0].code };
        return { scoped, context, check: () => access.authorize(scoped, permission) };
    },

    /** Read immutable evidence from the owner. Never accept an update model or page list from Axis. */
    documentationRows: async function (scoped, context) {
        const rows = await this.readCollection(scoped, SERVICE.DefaultCmsDocumentationPageService, { product: context.product });
        return rows.map(page => {
            if (page.product !== context.product || page.enterpriseCode !== undefined && page.enterpriseCode !== context.enterpriseCode ||
                typeof page.managedInAxis !== 'boolean') throw new CLASSES.NodicsError('ERR_CMS_00120');
            const fields = ['code', 'product', 'documentId', 'sourcePath', 'sourceChecksum', 'sourceRepository',
                'ownerFunctionalModule', 'targetPage', 'targetRoute', 'template', 'accessPolicy', 'accessMode',
                'lifecycleState', 'workflowRequired', 'workflowTriggers', 'active', 'versionId', 'revision'];
            const evidence = Object.fromEntries(fields.filter(key => page[key] !== undefined).map(key => [key, page[key]]));
            const { managedInAxis, managementReceipt, updated, updatedBy, _id, ...source } = page;
            return { evidence, fingerprint: this.digest(source), managed: managedInAxis, receipt: managementReceipt, updated };
        });
    },

    /** Preview, adopt or reverse an exact set of generated metadata. The CMS audit is the only mutation journal. */
    migrateDocumentation: async function (request, operation) {
        const fail = () => { throw new CLASSES.NodicsError('ERR_CMS_00120'); };
        const { scoped, context, check } = await this.documentationContext(request, operation);
        const input = request.cmsMigration, tenant = context.tenant;
        const auditService = SERVICE.DefaultCmsMigrationAuditService;
        if (!['preview', 'apply', 'rollback'].includes(operation) ||
            Object.keys(input).some(key => !['kind', 'siteCode', 'catalogCode', 'confirmed', 'checksum', 'auditCode'].includes(key))) fail();
        const rows = await this.documentationRows(scoped, context);
        const query = { tenant, requestedBy: context.employee, 'preview.kind': 'documentation',
            'preview.binding': this.digest(context), status: { $in: ['APPLYING', 'APPLIED', 'ROLLING_BACK'] } };
        const audits = await this.readCollection(scoped, auditService, query);
        // Resume interrupted work first. A previous completed set must not hide newly generated pages.
        const pending = audits.filter(item => item.status !== 'APPLIED');
        if (pending.length > 1) fail();
        const completed = audits.filter(item => item.status === 'APPLIED').sort((left, right) =>
            String(right.created).localeCompare(String(left.created)) || left.code.localeCompare(right.code));
        const audit = pending[0] || (operation === 'rollback' ? completed.find(item => item.code === input.auditCode) :
            rows.some(row => !row.managed) ? undefined : completed[0]);
        const version = integer(this.getPolicy(tenant), defaults.migration, 'version');
        const plan = audit?.preview || { kind: 'documentation', binding: this.digest(context), version,
            changes: rows.filter(row => !row.managed).map(row => ({ ...row.evidence, fingerprint: row.fingerprint, prior: row.receipt || null })) };
        const checksum = this.digest(plan), auditCode = 'cmsDocs_' + checksum;
        if (audit && (audit.code !== auditCode || audit.tenant !== tenant || audit.requestedBy !== context.employee ||
            plan.kind !== 'documentation' || plan.binding !== this.digest(context) || plan.version !== version ||
            !query.status.$in.includes(audit.status) || !isDeepStrictEqual(audit.snapshot?.changes, plan.changes))) fail();
        const lookup = new Map(rows.map(row => [row.evidence.code, row]));
        const rollback = operation === 'rollback';
        const steps = plan.changes.map(({ prior, fingerprint, ...evidence }) => {
            const row = lookup.get(evidence.code);
            if (!row || fingerprint !== row.fingerprint || !isDeepStrictEqual(row.evidence, evidence) || evidence.active !== true ||
                evidence.lifecycleState !== 'STAGED' || evidence.workflowRequired !== true ||
                !['CONTENT_CHANGE', 'SOURCE_EVIDENCE_CHANGE', 'ACCESS_POLICY_CHANGE'].every(t => Array.isArray(evidence.workflowTriggers) &&
                    evidence.workflowTriggers.includes(t)) || !/^[a-f0-9]{64}$/.test(evidence.sourceChecksum) ||
                !['documentId', 'sourcePath', 'ownerFunctionalModule', 'targetRoute', 'targetPage'].every(k =>
                    typeof evidence[k] === 'string' && evidence[k].trim()) ||
                prior !== null && !/^reversed:[a-f0-9]{64}$/.test(prior)) fail();
            const status = audit && row.managed && row.receipt === checksum ? 'APPLIED' :
                audit?.status === 'ROLLING_BACK' && !row.managed && row.receipt === 'reversed:' + checksum ? 'REVERSED' :
                !row.managed && (row.receipt ?? null) === prior ? 'PENDING' : fail();
            if (audit?.status === 'APPLIED' && status !== 'APPLIED' ||
                audit?.status === 'ROLLING_BACK' && status === 'PENDING') fail();
            return { evidence, status, prior, updated: row.updated };
        });
        check();
        const result = status => ({ code: 'SUC_SYS_00000', data: { status, checksum, auditCode,
            product: context.product, items: steps.map(({ evidence, status: state }) => ({
                code: evidence.code, sourceChecksum: evidence.sourceChecksum, documentId: evidence.documentId, status: state })) } });
        if (operation === 'preview') return result(audit?.status || (steps.length ? 'PREVIEW' : 'NO_CHANGES'));
        if (input.confirmed !== true || input.checksum !== checksum || input.auditCode !== auditCode || !steps.length) fail();
        if (rollback ? !['APPLIED', 'ROLLING_BACK'].includes(audit?.status) : audit && audit.status !== 'APPLYING') fail();
        const transition = async (from, status) => {
            check();
            this.changed(await auditService.update(this.serviceRequest(scoped, { query: { code: auditCode, tenant,
                requestedBy: context.employee, status: from, 'preview.binding': plan.binding },
                options: { recursive: false, upsert: false }, model: { $set: { status, result: result(status).data } } })));
        };
        if (!audit) {
            const saved = await auditService.save(this.serviceRequest(scoped, { options: { recursive: false, insertOnly: true },
                model: { code: auditCode, tenant, active: true, requestedBy: context.employee, migrationVersion: version,
                    status: 'APPLYING', preview: plan, snapshot: { changes: plan.changes } } }));
            if (this.acknowledged(saved, 'SUC_SAVE_00000')?.code !== auditCode) fail();
        } else if (rollback && audit.status === 'APPLIED') await transition('APPLIED', 'ROLLING_BACK');
        for (const step of steps) {
            if (step.status !== (rollback ? 'APPLIED' : 'PENDING')) continue;
            check();
            await this.applyChange(scoped, { schema: 'cmsDocumentationPage', operation: 'UPDATE', code: step.evidence.code,
                from: { ...step.evidence, updated: step.updated, managedInAxis: rollback, managementReceipt: rollback ? checksum : step.prior ?? undefined },
                to: { managedInAxis: !rollback, managementReceipt: rollback ? 'reversed:' + checksum : checksum } });
            step.status = rollback ? 'REVERSED' : 'APPLIED';
        }
        const status = rollback ? 'ROLLED_BACK' : 'APPLIED';
        await transition(rollback ? 'ROLLING_BACK' : 'APPLYING', status);
        return result(status);
    },

    /** Export route references only. The receiving Staged owner resolves pages and rebuilds its own scope. */
    routePackage: async function (request, operation) {
        const input = structuredClone(request.cmsMigration);
        const access = SERVICE.DefaultCmsDesignerAccessService;
        const permission = 'cms.migration.' + operation;
        const scoped = { ...request, cmsDesigner: { siteCode: input.siteCode, catalogCode: input.catalogCode } };
        const scope = await access.scope(scoped, permission);
        const fail = () => { throw new CLASSES.NodicsError('ERR_CMS_00120'); };
        const exporting = Array.isArray(input.routeCodes);
        const rows = exporting ? input.routeCodes : input.routes;
        if (!Array.isArray(rows) || !rows.length || rows.length > CONFIG.get('defaultPageSize', request.tenant) ||
            (exporting && (operation !== 'preview' || input.routes !== undefined))) fail();
        const routes = [], changes = [], collisions = [], seen = new Set(), paths = new Set();
        for (const row of rows) {
            const code = exporting ? row : row?.code;
            if (typeof code !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(code) || seen.has(code)) fail();
            seen.add(code);
            const existing = await access.assertIdentity('DefaultCmsPageRouteService', scoped, code, scope);
            if (exporting && (existing.length !== 1 || !existing[0].active || existing[0].site !== scope.siteCode ||
                existing[0].routeType !== 'PAGE' || existing[0].navigationEntry)) fail();
            const source = exporting ? existing[0] : row;
            const { path, page, locale, channel, accessMode } = source;
            const portable = { code, path, page, locale, channel, accessMode };
            if ((!exporting && !isDeepStrictEqual(portable, row)) ||
                ![page, locale, channel].every(value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(value)) ||
                !['PUBLIC', 'AUTHENTICATED'].includes(accessMode) || typeof path !== 'string' ||
                !/^\/(?!\/)[A-Za-z0-9/_-]*$/.test(path)) fail();
            const key = JSON.stringify([path, locale, channel]);
            if (paths.has(key)) fail();
            paths.add(key);
            const pages = await access.assertIdentity('DefaultCmsPageService', scoped, page, scope, true);
            if (SERVICE.DefaultCmsDesignerReadService.heads(pages)[0]?.active !== true) fail();
            routes.push(portable);
            if (exporting) continue;
            const model = { ...portable, site: scope.siteCode, authoringScope: scope, active: true, routeType: 'PAGE', deliveryState: 'DRAFT' };
            await SERVICE.DefaultCmsContractValidationService.validateRoute({ model });
            const occupied = await this.readCollection(scoped, SERVICE.DefaultCmsPageRouteService, { site: scope.siteCode, path, locale, channel });
            if (existing.length || occupied.length) {
                if (existing.length !== 1 || occupied.length !== 1 || occupied[0].code !== code ||
                    !Object.entries(model).every(([k, v]) => isDeepStrictEqual(existing[0][k], v))) collisions.push(code);
            } else changes.push({ schema: 'cmsPageRoute', operation: 'CREATE', code, from: null, to: model });
        }
        access.authorize(scoped, permission);
        if (exporting) return { kind: 'routes', routes };
        const review = this.digest({ scope, tenant: request.tenant, routes, changes, collisions });
        if (operation === 'apply' && (review !== input.review || collisions.length)) fail();
        return { kind: 'routes', scope, review, collisions, changes, changeCount: changes.length,
            manualActionCount: collisions.length, idempotent: !changes.length && !collisions.length,
            migrationVersion: integer(this.getPolicy(request.tenant), defaults.migration, 'version') };
    },

    /** Returns a non-mutating CMS migration preview. */
    previewMigration: async function (request) {
        if (request.cmsMigration?.kind === 'routes') return { code: 'SUC_SYS_00000', data: await this.routePackage(request, 'preview') };
        if (request.cmsMigration?.kind === 'documentation') return this.migrateDocumentation(request, 'preview');
        if (request.cmsMigration?.kind !== undefined) throw new CLASSES.NodicsError('ERR_CMS_00120');
        return { code: 'SUC_SYS_00000', data: this.buildPreview(await this.loadState(request), this.getTenant(request)) };
    },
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
        let service = change.schema === 'cmsDocumentationPage' ? SERVICE.DefaultCmsDocumentationPageService : this.serviceFor(change.schema);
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
        if (request.cmsMigration?.kind === 'documentation') return this.migrateDocumentation(request, 'apply');
        if (![undefined, 'routes'].includes(request.cmsMigration?.kind)) throw new CLASSES.NodicsError('ERR_CMS_00120');
        let preview = request.cmsMigration?.kind === 'routes' ? await this.routePackage(request, 'apply') :
            this.buildPreview(await this.loadState(request), this.getTenant(request));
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
        if (request.cmsMigration?.kind === 'documentation') return this.migrateDocumentation(request, 'rollback');
        if (request.cmsMigration?.kind !== undefined) throw new CLASSES.NodicsError('ERR_CMS_00120');
        let auditCode = request.cmsMigration && request.cmsMigration.auditCode;
        if (!auditCode) throw new CLASSES.NodicsError('CMS_MIGRATION_AUDIT_REQUIRED', 'auditCode is required');
        const tenant = this.getTenant(request);
        const result = await SERVICE.DefaultCmsMigrationAuditService.get(this.serviceRequest(request, {
            query: { code: auditCode, tenant }, searchOptions: { pageNumber: 1, pageSize: 2 } }));
        const rows = this.acknowledged(result, 'SUC_FIND_00000');
        if (!Array.isArray(rows) || rows.length > 1 || (result.count !== undefined && result.count !== rows.length))
            throw new CLASSES.NodicsError('ERR_CMS_00120');
        const audit = rows[0];
        if (audit && (audit.preview?.kind === 'documentation' || audit.code !== auditCode || audit.tenant !== tenant)) throw new CLASSES.NodicsError('ERR_CMS_00120');
        if (!audit || !audit.snapshot || !Array.isArray(audit.snapshot.changes)) throw new CLASSES.NodicsError('CMS_MIGRATION_AUDIT_NOT_FOUND', 'Migration audit snapshot was not found');
        if (audit.preview?.kind === 'routes') {
            const { siteCode, catalogCode } = audit.preview.scope;
            const scope = await SERVICE.DefaultCmsDesignerAccessService.scope({ ...request, cmsDesigner: { siteCode, catalogCode } }, 'cms.migration.rollback');
            if (!isDeepStrictEqual(scope, audit.preview.scope)) throw new CLASSES.NodicsError('ERR_CMS_00120');
        }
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
