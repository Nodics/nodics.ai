/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
const { isDeepStrictEqual: equal } = require('node:util');
const { NativeRuntimePrincipal } = require('../../utils/enums');

/**
 * @module auth/service/identity/defaultRuntimeDelegationService
 * @description Reviews one owner-defined effect at a time. Active metadata supplies candidates only.
 * @layer service
 * @owner auth
 * @override Keep private receiver storage, conditional writes and owner evidence checks on every change.
 */
module.exports = {
    /** Validate a bounded delegation target before calling its resolver. */
    identifier: function (value) {
        return typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:@-]{0,191}$/.test(value);
    },

    /** Return only operations actually implemented for this publication role. */
    definition: function (name) {
        const schema = NODICS.getModule(name)?.rawSchema?.[name + 'DelegationControl'];
        const role = CONFIG.get('runtimeRole');
        const info = schema?.delegationWorkspace;
        if (!info || !role?.code || CONFIG.get('apiExposure')?.categories?.[info.category]?.enabled !== true ||
            SERVICE.DefaultModuleService?.isLocalModuleActive?.(name) !== true) return;
        const actions = Object.entries(schema.delegationActions).filter(([, spec]) => spec.receiver === role.publication)
            .flatMap(([scope, spec]) => spec.choices.map((choice, index) => ({ ...choice, scope, id: scope + '-' + index })));
        if (actions.length) return { info, role, actions };
    },

    /** Each peer gets its own selector even when a module runs on both sides of publication. */
    navigation: function (name) {
        const context = this.definition(name);
        if (!context) return [];
        const { info, role } = context;
        const staged = role.publication === 'STAGED';
        const id = name + '-delegations-' + (info.perRole ? role.code : role.publication).toLowerCase();
        const label = info.label + ' access' + (info.perRole ? ' (' + role.code + ')' : staged ? ' (Staged)' : '');
        return [SERVICE.DefaultBackofficeCapabilityDefinitionService.nativeWorkspace({
            id, label, route: '/administration/' + id, order: info.order + Number(staged),
            group: { id: 'runtime-delegations', label: 'Service access', order: 1850 },
            moduleName: name, permission: info.permission, summary: 'Review or withdraw individual service responsibilities.',
            backendWorkspace: { contractVersion: 1, renderer: 'axis.workspace.native', workspaceCode: name + '.delegations',
                viewCode: 'administration', title: label,
                ownerSelector: { runtimeRoleCode: role.code, publicationRole: role.publication } },
        })];
    },

    /** Resolve a unique active caller. Neither the client nor a role label supplies a signed identity. */
    caller: function (tenant, action) {
        const auth = SERVICE.DefaultRuntimeReceiverApprovalService;
        const candidates = SERVICE.DefaultDeploymentModuleOwnershipService.runtimeTopology().filter(row =>
            row.projectCode === NODICS.getEnvironmentName() && row.environmentCode === NODICS.getSelectedEnvironmentName() &&
            row.runtimeRole?.publication === action.publication && row.modules.includes(action.callerModule) &&
            !row.remoteModules.includes(action.callerModule));
        if (candidates.length !== 1) auth.fail();
        const caller = auth.nativeCaller(tenant, candidates[0].runtimeRole.code);
        if (action.principalField === 'entCode') {
            caller.entCode = caller.principalEnterpriseCode;
            delete caller.principalEnterpriseCode;
        }
        return caller;
    },

    /** Project an exact subject using a trusted owner resolver, never a caller-supplied list or phase. */
    candidate: async function (request, action, target, check) {
        const auth = SERVICE.DefaultRuntimeReceiverApprovalService;
        const { tenant } = request;
        if (action.nativePrincipal) return NativeRuntimePrincipal.definition[0];
        const entry = action.callerModule ? this.caller(tenant, action) : { tenant };
        if (action.resolve) {
            const [service, method] = action.resolve.split('.');
            if (!this.identifier(target)) auth.fail();
            Object.assign(entry, await SERVICE[service][method](request, target, check));
        } else if (action.enterprise) {
            if (!this.identifier(target)) auth.fail();
            entry.enterpriseCode = target;
        }
        if (entry.enterpriseCode && await SERVICE.DefaultEnterpriseProviderService.resolveEnterpriseTenant(entry.enterpriseCode) !== tenant)
            auth.fail();
        for (const key of ['permissions', 'phases', 'kinds']) if (action[key]) entry[key] = [...action[key]];
        check();
        return entry;
    },

    /** Resolve a signed administrator's selection through a fixed owner method, repeating it on confirmation. */
    proposal: async function (request, action, body, check) {
        check();
        if (!action.resolver) return { entry: await this.candidate(request, action, body.target, check) };
        const auth = SERVICE.DefaultRuntimeReceiverApprovalService;
        if ((action.field && !this.identifier(body.target)) ||
            (action.versioned && (!Number.isSafeInteger(body.version) || body.version < 1))) auth.fail();
        const [service, method] = action.resolver.split('.');
        const result = await SERVICE[service][method](request, action.scope, body.target, body.version);
        check();
        if (!result?.entry) auth.fail();
        return result;
    },

    /** A receipt can contain multiple effects for a caller. Keep unrelated effects intact when one is withdrawn. */
    units: function (entries) {
        return entries.flatMap(entry => {
            const field = ['permissions', 'phases', 'kinds'].find(key => Array.isArray(entry?.[key]));
            if (!field) return [entry];
            if (!entry[field].length) SERVICE.DefaultRuntimeReceiverApprovalService.fail();
            return entry[field].map(value => ({ ...entry, [field]: [value] }));
        });
    },

    /** Combine only identical callers and business subjects. Duplicate effects are refused. */
    combine: function (units) {
        const auth = SERVICE.DefaultRuntimeReceiverApprovalService;
        const rows = [];
        for (const entry of structuredClone(units)) {
            const field = ['permissions', 'phases', 'kinds'].find(key => Array.isArray(entry?.[key]));
            if (!field) {
                if (rows.some(row => equal(row, entry))) auth.fail();
                rows.push(entry);
                continue;
            }
            const match = rows.find(row => Array.isArray(row?.[field]) && equal({ ...row, [field]: [] }, { ...entry, [field]: [] }));
            if (!match) rows.push(entry);
            else if (match[field].includes(entry[field][0])) auth.fail();
            else match[field].push(entry[field][0]);
        }
        return rows;
    },

    /** Pin both prior receipt and mutable decision. A revoked historical scope can never be reopened here. */
    state: async function (request, name, action) {
        const auth = SERVICE.DefaultRuntimeReceiverApprovalService;
        const scope = auth.scope(request.tenant, name, action.scope);
        const prior = await auth.read(scope);
        if (prior?.status === 'REVOKED') auth.fail();
        const base = prior?.entries ?? auth.legacy(scope);
        // An explicit deployment override is not an adopted decision. Never sign its siblings implicitly.
        if (!prior && base.length) auth.fail();
        const sourceDigest = auth.digest(prior || base);
        const current = await auth.operationControl(request, name, action.scope, null);
        if (current.revision && current.sourceDigest !== sourceDigest) auth.fail();
        const entries = current.grants ?? base;
        if (!auth.validEntries(entries)) auth.fail();
        return { code: current.code, sourceDigest, revision: current.revision, entries: structuredClone(entries) };
    },

    /** Issue an inert preview and require the same exact candidate and prior state for one conditional update. */
    review: async function (request, name) {
        const auth = SERVICE.DefaultRuntimeReceiverApprovalService;
        const actor = auth.operator(request);
        const body = structuredClone(request.httpRequest?.body);
        const context = structuredClone(this.definition(name));
        const check = () => {
            const security = SERVICE.DefaultSecuredRequestPipelineService;
            if (!context || !equal(actor, auth.operator(request)) || !equal(body, request.httpRequest?.body) ||
                !equal(context, this.definition(name)) || !security.isPermissionGranted(context.info.permission,
                    security.getGrantedPermissions(request), {})) auth.fail();
        };
        check();
        if (!body || typeof body !== 'object' || Array.isArray(body)) auth.fail();
        if (equal(body, { list: true })) {
            const actions = context.actions.map(({ id, label, resolve, enterprise, scope, field, versioned, options }) => {
                const item = { id, label, scope, field: field || (resolve ? 'Store' : enterprise ? 'Enterprise' : null) };
                if (versioned) item.versioned = true;
                if (options) {
                    const [service, method] = options.split('.');
                    item.options = SERVICE[service][method](request, scope);
                }
                return item;
            });
            check();
            return { actions };
        }
        const action = context.actions.find(row => row.id === body.action);
        if (!action) auth.fail();
        const state = await this.state(request, name, action);
        check();
        const units = this.units(state.entries);
        // The underlying revision covers the whole partition. Do not expose or withdraw a sibling Enterprise's grants.
        const visible = entry => !action.currentEnterprise || entry?.enterpriseCode === actor.entCode;
        const describe = entry => ({ id: auth.digest(entry), entry });
        if (equal(body, { action: action.id })) return { grants: units.filter(visible).map(describe), revision: state.revision };
        const remove = Object.hasOwn(body, 'withdraw');
        const keys = ['action', ...(remove ? ['withdraw'] : ['add', ...(action.enterprise || action.resolve || action.field ? ['target'] : []),
            ...(action.versioned ? ['version'] : [])])];
        const commit = Object.hasOwn(body, 'preview');
        if (commit) keys.push('preview', 'reason');
        if ((!remove && body.add !== true) || !equal(keys.sort(), Object.keys(body).sort())) auth.fail();
        const resolve = async () => {
            check();
            if (!equal(state, await this.state(request, name, action))) auth.fail();
            if (!remove && action.singleton && units.length) auth.fail();
            const proposed = remove ? undefined : await this.proposal(request, action, body, check);
            const selected = remove ? units.filter(row => auth.digest(row) === body.withdraw) : this.units([proposed.entry]);
            if ((remove && selected.length !== 1) || !selected.every(visible)) auth.fail();
            const next = remove ? units.filter(row => auth.digest(row) !== body.withdraw) :
                [...units, ...selected.filter(entry => !units.some(row => equal(row, entry)))];
            if (next.length === units.length) auth.fail();
            const grants = this.combine(next);
            if (!auth.validEntries(grants)) auth.fail();
            if (!remove) await auth.validateNewApproval(auth.scope(request.tenant, name, action.scope), grants, actor.entCode);
            check();
            return { grants, selected, preview: auth.digest({ actor: actor.loginId, state, action, remove, grants, evidence: proposed?.evidence }) };
        };
        const result = await resolve();
        if (!commit) return { preview: result.preview, selected: result.selected };
        if (result.preview !== body.preview) auth.fail();
        const saved = await auth.changeOperationControl(request, name, action.scope, null, {
            expectedRevision: state.revision, reason: body.reason, enabled: result.grants.length > 0,
            grants: result.grants, sourceDigest: state.sourceDigest,
        }, async () => { if (!equal(result, await resolve())) auth.fail(); });
        const updated = await this.state(request, name, action);
        check();
        if (updated.revision !== saved.revision || !equal(updated.entries, result.grants)) auth.fail();
        return { grants: this.units(updated.entries).filter(visible).map(describe), revision: updated.revision };
    },
};
