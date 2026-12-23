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
            .flatMap(([scope, spec]) => spec.choices.map((choice, index) => ({ ...choice, receiverModule: name, scope, id: scope + '-' + index })));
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
        const item = SERVICE.DefaultBackofficeCapabilityDefinitionService.nativeWorkspace({
            id, label, route: '/administration/' + id, order: info.order + Number(staged),
            group: { id: 'runtime-delegations', label: 'Service access', order: 1850 },
            moduleName: name, permission: info.permission, summary: 'Review or withdraw individual service responsibilities.',
            backendWorkspace: { contractVersion: 1, renderer: 'axis.workspace.native', workspaceCode: name + '.delegations',
                viewCode: 'administration', title: label,
                ownerSelector: { runtimeRoleCode: role.code, publicationRole: role.publication } },
        });
        // The catalogue runs on a peer without this owner's schemas. Only shared-only
        // workspaces need a narrower audience than their existing permission.
        const audiences = context.actions.map(action => this.inspectionAudience(info, action));
        if (info.permission !== '*' && audiences.every(Boolean))
            item.delegationAudience = audiences.includes('receiver') ? 'receiver' : 'platform';
        return [item];
    },

    /** Derive the minimum shared inspection scope. Business choices keep their own visibility checks. */
    inspectionAudience: function (info, action) {
        if (action.resolve || action.enterprise || action.currentEnterprise) return;
        return action.resolver && info.subject !== 'module' ? 'platform' : 'receiver';
    },

    /** Resolve a unique active caller. Neither the client nor a role label supplies a signed identity. */
    caller: function (tenant, action) {
        const auth = SERVICE.DefaultRuntimeReceiverApprovalService;
        const ownership = SERVICE.DefaultDeploymentModuleOwnershipService;
        if (action.callerOperation && action.callerModule) auth.fail();
        const selected = action.callerOperation && ownership.operationCaller(action.receiverModule,
            action.callerOperation, action.publication);
        const candidates = action.callerOperation ? (selected ? [selected.placement] : []) : ownership.runtimeTopology().filter(row =>
            row.projectCode === NODICS.getEnvironmentName() && row.environmentCode === NODICS.getSelectedEnvironmentName() &&
            row.runtimeRole?.publication === action.publication && row.modules.includes(action.callerModule) &&
            !row.remoteModules.includes(action.callerModule));
        if (candidates.length !== 1) auth.fail();
        const caller = auth.nativeCaller(tenant, candidates[0].runtimeRole.code);
        if (['projectCode', 'environmentCode', 'serverCode', 'instanceCode'].some(key => caller[key] !== candidates[0][key]))
            auth.fail();
        if (action.principalField === 'entCode') {
            caller.entCode = caller.principalEnterpriseCode;
            delete caller.principalEnterpriseCode;
        }
        return caller;
    },

    /** Project an exact subject using a trusted owner resolver, never a caller-supplied list or phase. */
    candidate: async function (request, action, target, check, participant) {
        const auth = SERVICE.DefaultRuntimeReceiverApprovalService;
        const { tenant } = request;
        if (action.nativePrincipal) return { entry: NativeRuntimePrincipal.definition[0] };
        const entry = action.callerModule || action.callerOperation ? this.caller(tenant, action) : { tenant };
        let evidence;
        if (action.resolve) {
            const [service, method] = action.resolve.split('.');
            if (!this.identifier(target)) auth.fail();
            const reviewed = await SERVICE[service][method](request, target, check);
            if (!reviewed?.entry || reviewed.evidence === undefined ||
                Object.keys(reviewed.entry).some(key => Object.hasOwn(entry, key))) auth.fail();
            Object.assign(entry, reviewed.entry);
            evidence = reviewed.evidence;
        } else if (action.enterprise) {
            if (!this.identifier(target)) auth.fail();
            entry.enterpriseCode = target;
        }
        // Only a participant confirming an existing effect uses employee placement.
        if (participant && entry.enterpriseCode !== participant.entCode) auth.fail();
        if (entry.enterpriseCode && await SERVICE.DefaultEnterpriseProviderService.resolveEnterpriseTenant(
            entry.enterpriseCode, participant ? request : undefined) !== tenant) auth.fail();
        for (const key of ['permissions', 'phases', 'kinds']) if (action[key]) entry[key] = [...action[key]];
        check();
        return { entry, evidence };
    },

    /** Resolve a signed administrator's selection through a fixed owner method, repeating it on confirmation. */
    proposal: async function (request, action, body, check) {
        check();
        if (!action.resolver) return this.candidate(request, action, body.target, check);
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
        const base = prior?.entries ?? [];
        const sourceDigest = auth.digest(prior ?? base);
        const current = await auth.operationControl(request, name, action.scope, null);
        if (current.revision && current.sourceDigest !== sourceDigest) auth.fail();
        const entries = current.grants ?? base;
        if (!auth.validEntries(entries)) auth.fail();
        return { code: current.code, sourceDigest, revision: current.revision,
            entries: structuredClone(entries), suspended: current.suspended ?? [] };
    },

    /** Custom resolvers expose assignment inputs. Also require the actor's exact Enterprise or receiver authority. */
    mayReview: function (access, info, action) {
        const audience = this.inspectionAudience(info, action);
        if (audience) return access[audience] === true;
        if ((action.resolve || (action.resolver && info.subject !== 'module')) && !access.canChange) return false;
        return SERVICE.DefaultRuntimeReceiverApprovalService.visibleEnterprise(access, access.actor.entCode);
    },

    /** Separate each caller, Enterprise and effect before returning a grant or accepting a withdrawal. */
    visibility: function (access, info, action) {
        const auth = SERVICE.DefaultRuntimeReceiverApprovalService;
        if (action.currentEnterprise) return entry => entry?.enterpriseCode === access.actor.entCode &&
            auth.visibleEnterprise(access, entry.enterpriseCode);
        if (action.resolve) {
            const caller = action.callerModule || action.callerOperation ? this.caller(access.actor.tenant, action) : { tenant: access.actor.tenant };
            return entry => entry && auth.visibleEnterprise(access, entry.enterpriseCode) &&
                Object.keys(caller).every(key => entry[key] === caller[key]);
        }
        if (action.resolver && info.subject !== 'module') return () => access.receiver && access.canChange;
        if (action.nativePrincipal) return entry => entry === NativeRuntimePrincipal.definition[0];
        if (info.subject === 'module') return entry => this.identifier(entry);
        const caller = this.caller(access.actor.tenant, action);
        const fields = ['permissions', 'phases', 'kinds'];
        return entry => entry && Object.keys(caller).every(key => entry[key] === caller[key]) &&
            (!action.enterprise || auth.visibleEnterprise(access, entry.enterpriseCode)) &&
            fields.every(key => equal(entry[key], action[key]));
    },

    /** A read-only operator sees the business subject without the private assignment or instance details. */
    describe: function (entry, canChange) {
        const id = SERVICE.DefaultRuntimeReceiverApprovalService.digest(entry);
        if (canChange || typeof entry === 'string') return { id, entry };
        const fields = ['enterpriseCode', 'serviceId', 'serverCode', 'permissions', 'phases', 'kinds'];
        return { id, entry: Object.fromEntries(fields.filter(key => Object.hasOwn(entry, key)).map(key => [key, entry[key]])) };
    },

    /** Restrict an already authorized effect to the signed Enterprise. Never replace the service grant. */
    participation: async function (request, name, action, body, state, access, visible, check) {
        const auth = SERVICE.DefaultRuntimeReceiverApprovalService;
        const { actor } = access;
        const verify = async () => {
            check();
            if (!equal(state, await this.state(request, name, action)) ||
                !auth.visibleEnterprise(access, actor.entCode)) auth.fail();
            check();
        };
        const current = async entry => {
            if (entry.enterpriseCode !== actor.entCode || !visible(entry)) auth.fail();
            const candidate = await this.candidate(request, action, action.resolve ? entry.storeCode : actor.entCode, check, actor);
            return equal(candidate.entry, entry) ? candidate : undefined;
        };
        const units = this.units(state.entries).filter(entry => entry.enterpriseCode === actor.entCode && visible(entry));
        const describe = entry => {
            const id = auth.digest(entry);
            return { id, paused: state.suspended.includes(id), entry: {
                enterpriseCode: entry.enterpriseCode,
                ...Object.fromEntries(['permissions', 'phases', 'kinds'].filter(key => action[key]).map(key => [key, entry[key]])),
                ...(action.resolve && { storeCode: entry.storeCode, phase: entry.phase,
                    ...(entry.priceBookCode && { priceBookCode: entry.priceBookCode }),
                    ...(entry.catalogVersion && { catalogVersion: entry.catalogVersion }) }),
            } };
        };
        const view = async () => {
            const grants = [];
            // A historical phase or a former Store assignment is never selectable.
            for (const entry of units) if (await current(entry)) grants.push(describe(entry));
            await verify();
            return { grants, revision: state.revision, canChange: false, canParticipate: true };
        };
        if (equal(body, { action: action.id })) return view();
        const commit = Object.hasOwn(body, 'preview');
        const keys = ['action', 'effect', 'paused', ...(commit ? ['preview', 'reason'] : [])];
        const { effect: id, paused, reason } = body;
        if (!equal(Object.keys(body).sort(), keys.sort()) || typeof paused !== 'boolean' ||
            paused === state.suspended.includes(id)) auth.fail();
        const matches = units.filter(entry => auth.digest(entry) === id);
        if (matches.length !== 1) auth.fail();
        const entry = matches[0];
        const review = async () => {
            const resolved = await current(entry);
            if (!resolved) auth.fail();
            await verify();
            return auth.digest({ actor, state, action, id, paused, evidence: resolved.evidence });
        };
        const preview = await review();
        if (!commit) return { preview, selected: [describe(entry).entry] };
        if (preview !== body.preview) auth.fail();
        const saved = await auth.changeOperationControl(request, name, action.scope, null, {
            enabled: true, expectedRevision: state.revision, reason, participation: { id, paused },
        }, async () => { if (await review() !== preview) auth.fail(); }, access);
        check();
        if (!saved.suspended || saved.suspended.includes(id) !== paused) auth.fail();
        state.suspended = saved.suspended;
        state.revision = saved.revision;
        return view();
    },

    /** Issue an inert preview and require the same exact candidate and prior state for one conditional update. */
    review: async function (request, name) {
        const auth = SERVICE.DefaultRuntimeReceiverApprovalService;
        const body = structuredClone(request.httpRequest?.body);
        const context = structuredClone(this.definition(name));
        if (!context || !body || typeof body !== 'object' || Array.isArray(body)) auth.fail();
        const list = equal(body, { list: true });
        const action = context.actions.find(row => row.id === body.action);
        if (!list && !action) auth.fail();
        const change = !list && !equal(body, { action: action.id });
        // A source-specific workspace never confers authority over a shared receiver.
        const subject = { moduleName: name, scopeCode: action?.scope };
        if (context.actions.length && context.actions.every(row => row.currentEnterprise === true))
            subject.enterpriseCode = request.authData?.entCode;
        const security = SERVICE.DefaultSecuredRequestPipelineService;
        const local = row => (row.enterprise === true || Boolean(row.resolve)) &&
            !row.currentEnterprise && !security.hasPlatformFullAccess(request);
        const participation = action && local(action);
        if (participation) {
            subject.enterpriseCode = request.authData?.entCode;
            subject.participation = true;
        }
        const authorize = () => auth.administration(request, context.info.category, action?.permission ?? context.info.permission, change, subject);
        const access = authorize();
        const { actor, canChange } = access;
        const check = () => {
            if (auth !== SERVICE.DefaultRuntimeReceiverApprovalService || !equal(access, authorize()) ||
                !equal(body, request.httpRequest?.body) || !equal(context, this.definition(name))) auth.fail();
        };
        const allowed = row => (!row.permission || security.isPermissionGranted(row.permission,
            security.getGrantedPermissions(request))) && (local(row) ? auth.visibleEnterprise(access, actor.entCode) :
            this.mayReview(access, context.info, row));
        if (list) {
            const actions = context.actions.filter(allowed).map(({ id, label, resolve, enterprise, scope, field, versioned, options }) => {
                const item = { id, label, scope, field: field || (resolve ? 'Store' : enterprise ? 'Enterprise' : null) };
                if (versioned) item.versioned = true;
                // Sender choices depend on the current scoped grants, only known on the action read.
                if (options && canChange && context.info.subject !== 'module') {
                    const [service, method] = options.split('.');
                    item.options = SERVICE[service][method](request, scope);
                }
                return item;
            });
            check();
            if (!actions.length) auth.fail();
            return { actions };
        }
        if (!allowed(action)) auth.fail();
        const state = await this.state(request, name, action);
        check();
        const units = this.units(state.entries);
        const visible = this.visibility(access, context.info, action);
        if (participation) return this.participation(request, name, action, body, state, access, visible, check);
        const view = (entries, revision) => {
            const grants = entries.filter(visible).map(entry => {
                const row = this.describe(entry, canChange);
                if (state.suspended.includes(row.id)) row.paused = true;
                return row;
            });
            const result = { grants, revision, canChange };
            if (!canChange) return result;
            if (context.info.subject === 'module' && action.options) {
                const [service, method] = action.options.split('.');
                const granted = new Set(entries);
                result.options = SERVICE[service][method](request, action.scope).filter(name => !granted.has(name));
                check();
            } else if (action.nativePrincipal || (action.callerModule && !action.field && !action.resolver &&
                this.inspectionAudience(context.info, action) === 'receiver' &&
                !action.permissions && !action.phases && !action.kinds)) {
                // Visibility already matched the fixed identity or the complete signed caller assignment.
                result.canAdd = !grants.length && !(action.singleton && entries.length);
            }
            return result;
        };
        if (!change) {
            if (!equal(state, await this.state(request, name, action))) auth.fail();
            check();
            if (!allowed(action)) auth.fail();
            return view(units, state.revision);
        }
        const remove = Object.hasOwn(body, 'withdraw');
        const keys = ['action', ...(remove ? ['withdraw'] : ['add', ...(action.enterprise || action.resolve || action.field ? ['target'] : []),
            ...(action.versioned ? ['version'] : [])])];
        const commit = Object.hasOwn(body, 'preview');
        if (commit) keys.push('preview', 'reason');
        if ((!remove && body.add !== true) || !equal(keys.sort(), Object.keys(body).sort())) auth.fail();
        const resolve = async () => {
            check();
            if (!remove && action.enterprise && !auth.visibleEnterprise(access, body.target)) auth.fail();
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
            if (!allowed(action) || !selected.every(this.visibility(access, context.info, action))) auth.fail();
            return { grants, selected, preview: auth.digest({
                actor: actor.loginId, enterprise: actor.entCode, tenant: actor.tenant,
                state, action, remove, grants, evidence: proposed?.evidence,
            }) };
        };
        const result = await resolve();
        if (!commit) return { preview: result.preview, selected: result.selected };
        if (result.preview !== body.preview) auth.fail();
        const saved = await auth.changeOperationControl(request, name, action.scope, null, {
            expectedRevision: state.revision, reason: body.reason, enabled: result.grants.length > 0,
            grants: result.grants, sourceDigest: state.sourceDigest,
        }, async () => { if (!equal(result, await resolve())) auth.fail(); }, access);
        const updated = await this.state(request, name, action);
        check();
        if (updated.revision !== saved.revision || !equal(updated.entries, result.grants)) auth.fail();
        return view(this.units(updated.entries), updated.revision);
    },
};
