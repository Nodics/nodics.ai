/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
'use strict';

const { createHash } = require('node:crypto');
const { isDeepStrictEqual: equal } = require('node:util');
const { isCompleteGeneratedFind, isConfirmedGeneratedRevisionUpdate, confirmedGeneratedInsertRow } = require('../../../../nDatabase/database/src/utils/utils');
const { NativeHumanAdministratorGroup, NativeRuntimePrincipal } = require('../../utils/enums');
const installer = 'RUNTIME_RECEIVER_APPROVALS';
const scopes = new WeakSet(), reads = new WeakSet(), inserts = new WeakSet(), revocations = new WeakSet(), proofs = new WeakMap();

/**
 * @module auth/service/identity/DefaultRuntimeReceiverApprovalService
 * @description Governs complete caller-selection snapshots in the receiving domain's private schema.
 * @layer service
 * @owner auth
 * @override Keep the original signed principal and each domain's own operation checks independent of data adoption.
 */
module.exports = {
    /** Refuses malformed, unavailable, changed or revoked approval evidence. */
    fail: function () { throw new CLASSES.NodicsError('ERR_AUTH_00003'); },

    /** Computes a stable checksum without changing array order or scope contents. */
    digest: function (value) {
        const normalize = input => Array.isArray(input) ? input.map(normalize) :
            input && typeof input === 'object' ? Object.fromEntries(Object.keys(input).sort()
                .map(key => [key, normalize(input[key])])) : input;
        return createHash('sha256').update(JSON.stringify(normalize(value))).digest('hex');
    },

    /** Selects only a schema-defined capability and operation on the current receiver. */
    scope: function (tenant, moduleName, scopeCode) {
        const valid = code => typeof code === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(code);
        if (!valid(tenant) || !valid(moduleName) || !valid(scopeCode) ||
            SERVICE.DefaultModuleService?.isLocalModuleActive?.(moduleName) !== true) this.fail();
        const schemaName = moduleName + 'RuntimeReceiverApproval';
        const definitions = NODICS.getModule(moduleName)?.rawSchema?.[schemaName]?.runtimeReceiverApprovalScopes;
        if (!definitions || !Object.hasOwn(definitions, scopeCode)) this.fail();
        const path = definitions[scopeCode];
        if (path !== null && (!Array.isArray(path) || !path.length || !path.every(valid))) this.fail();
        const role = CONFIG.get('runtimeRole');
        const receiver = {
            project: NODICS.getEnvironmentName(), environment: NODICS.getSelectedEnvironmentName(), server: NODICS.getServerName(),
            moduleName, publication: role?.publication, role: role?.code,
        };
        if (!Object.values(receiver).every(valid) || !['OPERATIONAL', 'STAGED', 'ONLINE'].includes(receiver.publication)) this.fail();
        const serviceName = 'Default' + schemaName[0].toUpperCase() + schemaName.slice(1) + 'Service';
        const store = SERVICE[serviceName];
        if (!store || typeof store.get !== 'function') this.fail();
        const code = 'receiver-approval-' + this.digest([tenant, receiver, scopeCode]);
        const scope = Object.freeze({ tenant, receiver: Object.freeze(receiver), scopeCode,
            path: path === null ? null : Object.freeze([...path]), store, code });
        scopes.add(scope);
        return scope;
    },

    /** Reads one fixed private record in its exact tenant. Acknowledged absence is the only legacy fallback. */
    read: async function (scope) {
        if (!scopes.has(scope)) this.fail();
        const { code, tenant, receiver, scopeCode, store } = scope;
        const input = { tenant, authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
            query: { code, tenant }, options: { recursive: false, skipItemCache: true }, searchOptions: { pageNumber: 1, pageSize: 2 } };
        reads.add(input);
        let response;
        try { response = await store.get(input); } finally { reads.delete(input); }
        if (!isCompleteGeneratedFind(response, 1) || response.count !== response.result.length ||
            Object.hasOwn(response, 'data')) this.fail();
        if (!response.result.length) return undefined;
        const [row] = response.result;
        if (!row || row.code !== code || row.tenant !== tenant || row.scopeCode !== scopeCode || !equal(row.receiver, receiver) ||
            !['APPROVED', 'REVOKED'].includes(row.status) || row.active !== (row.status === 'APPROVED') ||
            !this.validEntries(row.entries) || !row.entries.length || row.digest !== this.digest(row.entries) ||
            typeof row.adoptedBy !== 'string' || !row.adoptedBy || !this.validSource(row.adoptionSource) ||
            (row.status === 'REVOKED' ? typeof row.revokedBy !== 'string' || !row.revokedBy || !this.validSource(row.revocationSource) :
                row.revokedBy != null || row.revocationSource != null)) this.fail();
        // Keep the persistent record identity stable across detached proof snapshots.
        return typeof row._id?.toHexString === 'function' ? { ...row, _id: row._id.toHexString() } : row;
    },

    /** Verifies the generated insert returned the complete approved private record. */
    assertInserted: function (response, model) {
        const row = confirmedGeneratedInsertRow(response);
        if (!row || !Object.entries(model).every(([key, value]) => equal(row[key], value))) this.fail();
        return typeof row._id?.toHexString === 'function' ? row._id.toHexString() : row._id;
    },

    /** Validates immutable nImport provenance independently of a current source file. */
    validSource: function (source) {
        return source && Object.keys(source).sort().join(',') === 'checksum,moduleName,releaseCode,version' &&
            /^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(source.moduleName || '') &&
            /^[A-Za-z][A-Za-z0-9_.-]{0,127}:[A-Za-z][A-Za-z0-9_-]{0,127}$/.test(source.releaseCode || '') &&
            source.releaseCode.startsWith(source.moduleName + ':') && /^\d+\.\d+\.\d+$/.test(source.version || '') &&
            /^[a-f0-9]{64}$/.test(source.checksum || '');
    },

    /** Bounds the existing selection without giving the shared service business-match authority. */
    validEntries: function (entries) {
        return Array.isArray(entries) && entries.length <= 100 && Buffer.byteLength(JSON.stringify(entries)) <= 262144;
    },

    /** Reads an owner-declared compatibility path through existing effective configuration. */
    legacy: function (scope) {
        if (scope.path === null) return [];
        const [root, ...rest] = scope.path;
        const entries = rest.reduce((value, key) => value?.[key], CONFIG.get(root, scope.tenant)) ?? [];
        if (!this.validEntries(entries)) this.fail();
        return entries;
    },

    /** Pins the signed context and current owner selection. Owners may require persisted adoption. */
    open: async function (request, moduleName, scopeCode, { requireAdopted = false, controlTarget } = {}) {
        const auth = structuredClone(request.authData);
        const tenant = request.tenant ?? auth?.tenant;
        if (!auth || auth.tenant !== tenant) this.fail();
        const scope = this.scope(tenant, moduleName, scopeCode);
        const row = await this.read(scope);
        const managed = this.delegationDefinition(moduleName, scopeCode);
        const delegation = managed ? await this.operationControl(request, moduleName, scopeCode, null) : undefined;
        if ((requireAdopted && !row && !delegation?.enabled) || row?.status === 'REVOKED' || !equal(auth, request.authData) || (request.tenant ?? auth.tenant) !== tenant ||
            this.scope(tenant, moduleName, scopeCode).code !== scope.code) this.fail();
        const baseline = structuredClone(row ? row.entries : this.legacy(scope));
        // Optional action lists still have to prove the empty set after the last withdrawal.
        // This never satisfies a required adoption or falls back to a historical grant.
        if (delegation?.revision && (delegation.sourceDigest !== this.digest(row || baseline) ||
            (!delegation.enabled && (requireAdopted || managed?.optionalCollection !== true ||
                delegation.grants.length !== 0)))) this.fail();
        const entries = structuredClone(delegation?.grants ?? baseline);
        // An owner may pin a private switch alongside the original decision. Absence is pinned too.
        const control = controlTarget === undefined ? undefined :
            await this.operationControl(request, moduleName, scopeCode, controlTarget);
        const proof = control ? { entries, control: structuredClone(control) } : { entries };
        proofs.set(proof, { request, auth, scope, control, delegation, baseline, row: row && structuredClone(row), entries: structuredClone(entries) });
        return proof;
    },

    /** Refuses drift, a new adoption or revocation before returning or mutating. */
    assertCurrent: async function (proof, expectedRequest, expectedModule, expectedScope) {
        const saved = proofs.get(proof);
        if (!saved || !equal(saved.entries, proof.entries) || expectedRequest &&
            (saved.request !== expectedRequest || saved.scope.receiver.moduleName !== expectedModule || saved.scope.scopeCode !== expectedScope)) this.fail();
        const { request, auth, scope } = saved;
        const tenant = request.tenant ?? auth.tenant;
        const current = this.scope(tenant, scope.receiver.moduleName, scope.scopeCode);
        if (current.code !== scope.code || !equal(request.authData, auth)) this.fail();
        if (saved.delegation && !equal(saved.delegation,
            await this.operationControl(request, scope.receiver.moduleName, scope.scopeCode, null))) this.fail();
        if (saved.control && (!equal(proof.control, saved.control) ||
            !equal(saved.control, await this.operationControl(request, scope.receiver.moduleName, scope.scopeCode, saved.control.subject.target)))) this.fail();
        const row = await this.read(current);
        if (!equal(row, saved.row) || !equal(request.authData, auth) || (request.tenant ?? auth.tenant) !== tenant ||
            this.scope(tenant, scope.receiver.moduleName, scope.scopeCode).code !== scope.code ||
            (!row && !equal(saved.baseline, this.legacy(current)))) this.fail();
        return true;
    },

    /** Only a declared owner scope can maintain a set of exact service decisions. */
    delegationDefinition: function (moduleName, scopeCode) {
        const schema = NODICS.getModule(moduleName)?.rawSchema?.[moduleName + 'DelegationControl'];
        const definitions = schema?.delegationActions;
        return definitions && Object.hasOwn(definitions, scopeCode) ? definitions[scopeCode] : undefined;
    },

    /** Reads a private owner switch independently of permanent approval and revocation history. */
    operationControl: async function (request, moduleName, scopeCode, target) {
        const scope = this.scope(request.tenant ?? request.authData?.tenant, moduleName, scopeCode);
        const delegated = target === null;
        if (delegated && !this.delegationDefinition(moduleName, scopeCode)) this.fail();
        const name = moduleName + (delegated ? 'DelegationControl' : 'OperationControl');
        const store = SERVICE['Default' + name[0].toUpperCase() + name.slice(1) + 'Service'];
        if (!store || request.authData?.tenant !== scope.tenant) this.fail();
        const subject = { receiver: scope.receiver, scopeCode, target: structuredClone(target) };
        const code = 'operation-' + this.digest([scope.code, target]);
        const input = { tenant: scope.tenant, authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
            query: { code }, options: { recursive: false, skipItemCache: true }, searchOptions: { pageNumber: 1, pageSize: 2 } };
        reads.add(input);
        let response;
        try { response = await store.get(input); } finally { reads.delete(input); }
        if (!isCompleteGeneratedFind(response, 1) || response.count !== response.result.length ||
            Object.hasOwn(response, 'data') || request.authData?.tenant !== scope.tenant ||
            this.scope(request.tenant ?? request.authData.tenant, moduleName, scopeCode).code !== scope.code) this.fail();
        const [row] = response.result;
        if (row && (row.code !== code || !equal(row.subject, subject) || row.active !== true ||
            typeof row.enabled !== 'boolean' || !Number.isSafeInteger(row.revision) || row.revision < 1 ||
            typeof row.reason !== 'string' || !row.reason.trim() || typeof row.changedBy !== 'string' || !row.changedBy ||
            row.tenant !== undefined && row.tenant !== scope.tenant)) this.fail();
        const control = { code, subject, revision: row?.revision ?? 0, enabled: row?.enabled };
        if (row && delegated) {
            if (!this.validEntries(row.grants) || row.enabled !== Boolean(row.grants.length) ||
                !/^[a-f0-9]{64}$/.test(row.sourceDigest) || this.digest(row.grants) !== row.grantDigest) this.fail();
            control.grants = structuredClone(row.grants);
            control.sourceDigest = row.sourceDigest;
        }
        if (row && Object.hasOwn(row, 'selection')) {
            if (!this.validSelection(moduleName, scopeCode, row.selection)) this.fail();
            control.selection = row.selection;
        }
        return control;
    },

    /** A domain may store one bounded choice with its existing private, revisioned control. */
    validSelection: function (moduleName, scopeCode, value) {
        const schema = NODICS.getModule(moduleName)?.rawSchema?.[moduleName + 'OperationControl'];
        const admitted = schema?.selectionScope;
        return (Array.isArray(admitted) ? admitted.includes(scopeCode) : admitted === scopeCode) && typeof value === 'string' &&
            /^[A-Za-z0-9][A-Za-z0-9_.:@-]{0,191}$/.test(value);
    },

    /** Retain the exact legacy decision, including revocation, while the owner manages individual subjects. */
    selectionDecision: async function (request, moduleName, scopeCode, target) {
        const args = [request, moduleName, scopeCode];
        const proof = await this.open(...args);
        const adopted = !!proofs.get(proof)?.row;
        const current = await this.operationControl(...args, target);
        if (current.revision && NODICS.getModule(moduleName)?.rawSchema?.[moduleName + 'OperationControl']?.selectionScope &&
            !this.validSelection(moduleName, scopeCode, current.selection)) this.fail();
        const verify = async () => {
            if (SERVICE.DefaultRuntimeReceiverApprovalService !== this ||
                !equal(current, await this.operationControl(...args, target)) ||
                await this.assertCurrent(proof, ...args) !== true) this.fail();
        };
        return { entries: proof.entries, adopted, current, verify };
    },

    /** Only an owner service supplies the scope, permission and resolver. HTTP inputs cannot select a module or a receiver. */
    manageSelection: async function (request, change, moduleName, scopeCode, category, permission, resolve) {
        const actor = this.operator(request);
        const body = structuredClone(request.httpRequest?.body);
        const params = structuredClone(request.httpRequest?.params);
        const security = SERVICE.DefaultSecuredRequestPipelineService;
        const check = () => {
            if (!equal(actor, this.operator(request)) || !equal(body, request.httpRequest?.body) ||
                !equal(params, request.httpRequest?.params) ||
                CONFIG.get('apiExposure')?.categories?.[category]?.enabled !== true ||
                !security.isPermissionGranted(permission, security.getGrantedPermissions(request))) this.fail();
        };
        const read = async () => {
            check();
            const view = await resolve(actor, params);
            await view.verify();
            check();
            return view;
        };
        let view = await read();
        if (change) {
            const fields = ['enabled', 'expectedCode', 'expectedRevision', 'reason'];
            if (view.selection !== undefined || view.accepts) fields.push('selection');
            if (!body || !equal(Object.keys(body).sort(), fields) ||
                body.expectedCode !== view.current.code || body.expectedRevision !== view.current.revision ||
                (body.enabled ? (view.accepts ? !view.accepts(body.selection) : !view.eligible) : !view.enabled || body.selection !== view.selection) ||
                (body.enabled === view.enabled && body.selection === view.selection)) this.fail();
            const saved = await this.changeOperationControl(request, moduleName, scopeCode, view.current.subject.target,
                body, async () => { await view.verify(); check(); });
            view = await read();
            if (!equal(view.current, saved) || view.enabled !== saved.enabled || view.selection !== saved.selection) this.fail();
        }
        return { enterpriseCode: view.enterpriseCode, enabled: view.enabled, selection: view.selection ?? null,
            expectedCode: view.current.code, revision: view.current.revision };
    },

    /** Persists one owner-selected change under the original administrator, receiver and observed revision. */
    changeOperationControl: async function (request, moduleName, scopeCode, target, command, authorize) {
        const actor = this.operator(request);
        const { expectedRevision, enabled } = command;
        const reason = typeof command.reason === 'string' && command.reason.trim();
        if (typeof enabled !== 'boolean' || !reason || reason.length > 1000 ||
            !Number.isSafeInteger(expectedRevision) || expectedRevision < 0 || expectedRevision >= Number.MAX_SAFE_INTEGER) this.fail();
        const current = await this.operationControl(request, moduleName, scopeCode, target);
        if (current.revision !== expectedRevision || !equal(actor, this.operator(request))) this.fail();
        const delegated = target === null;
        if (delegated && !this.delegationDefinition(moduleName, scopeCode)) this.fail();
        const name = moduleName + (delegated ? 'DelegationControl' : 'OperationControl');
        const store = SERVICE['Default' + name[0].toUpperCase() + name.slice(1) + 'Service'];
        const values = { enabled, reason, changedBy: actor.loginId, revision: expectedRevision + 1 };
        if (delegated) {
            if (!this.validEntries(command.grants) || enabled !== Boolean(command.grants.length) ||
                !/^[a-f0-9]{64}$/.test(command.sourceDigest)) this.fail();
            values.grants = structuredClone(command.grants);
            values.grantDigest = this.digest(values.grants);
            values.sourceDigest = command.sourceDigest;
        }
        if (command.selection !== undefined) {
            if (!this.validSelection(moduleName, scopeCode, command.selection)) this.fail();
            values.selection = command.selection;
        } else if (current.selection !== undefined) this.fail();
        const input = { tenant: request.tenant, authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
            options: { recursive: false } };
        await authorize();
        if (!equal(actor, this.operator(request)) ||
            !equal(current.subject.receiver, this.scope(request.tenant, moduleName, scopeCode).receiver)) this.fail();
        if (!expectedRevision) {
            input.model = { code: current.code, active: true, subject: current.subject, ...values };
            input.options.insertOnly = true;
            inserts.add(input);
            try {
                if (confirmedGeneratedInsertRow(await store.save(input))?.code !== current.code) this.fail();
            } finally { inserts.delete(input); }
        } else {
            input.query = { code: current.code, active: true, revision: expectedRevision };
            input.model = { $set: values };
            revocations.add(input);
            try {
                if (!isConfirmedGeneratedRevisionUpdate(await store.update(input))) this.fail();
            } finally { revocations.delete(input); }
        }
        const result = await this.operationControl(request, moduleName, scopeCode, target);
        if (result.code !== current.code || result.revision !== values.revision || result.enabled !== enabled ||
            result.selection !== values.selection || !equal(result.grants, values.grants) ||
            result.sourceDigest !== values.sourceDigest) this.fail();
        return result;
    },

    /** Guards generated reads to a call-scoped exact owner request. */
    guardRead: function (request) { if (!reads.has(request)) this.fail(); return true; },
    /** Guards the installer insert without allowing generic imports to mint approvals. */
    guardSave: function (request) { if (!inserts.has(request)) this.fail(); return true; },
    /** Guards only the retained record revocation operation. */
    guardUpdate: function (request) { if (!revocations.has(request)) this.fail(); return true; },

    /** Applies exact human, permission and tenant admission to reviewed adoption and revocation. */
    operator: function (request) {
        const auth = request.authData;
        const security = SERVICE.DefaultSecuredRequestPipelineService;
        if (!auth || auth.principalType !== 'human' || auth.tokenType !== 'access' || auth.isSystem || auth.runtimeScope ||
            typeof request.tenant !== 'string' || !request.tenant || auth.tenant !== request.tenant || !auth.entCode ||
            [auth.tenantCode, request.tenantCode].some(value => value !== undefined && value !== auth.tenant) ||
            [auth.enterpriseCode, request.entCode, request.enterpriseCode].some(value => value !== undefined && value !== auth.entCode) ||
            typeof auth.loginId !== 'string' || !auth.loginId ||
            (!security.getEffectiveUserGroupCodes(auth.userGroups || []).some(group => NativeHumanAdministratorGroup.definition.includes(group)) &&
                !security.hasPlatformFullAccess(request)) ||
            !['import.sample.run', 'profile.enterpriseAccess.assign'].every(permission =>
                security.isPermissionGranted(permission, security.getGrantedPermissions(request), {}))) this.fail();
        return structuredClone(auth);
    },

    /** Validates new decisions through the receiver schema's optional owner handler before permanent adoption. */
    validateNewApproval: async function (scope, entries, enterpriseCode) {
        const { moduleName } = scope.receiver;
        const schema = NODICS.getModule(moduleName)?.rawSchema?.[moduleName + 'RuntimeReceiverApproval'];
        if (!schema) this.fail();
        const validators = schema.runtimeReceiverApprovalValidators;
        if (validators === undefined) return;
        if (!validators || typeof validators !== 'object' || Array.isArray(validators)) this.fail();
        if (!Object.hasOwn(validators, scope.scopeCode)) return;
        const handler = validators[scope.scopeCode];
        const match = typeof handler === 'string' && /^([A-Z][A-Za-z0-9]*Service)\.([a-z][A-Za-z0-9]*)$/.exec(handler);
        const owner = match && SERVICE[match[1]];
        if (!owner || typeof owner[match[2]] !== 'function' ||
            new Set(entries.map(entry => this.digest(entry))).size !== entries.length) this.fail();
        if (await owner[match[2]]({ tenant: scope.tenant, entries: structuredClone(entries), ...(enterpriseCode && { enterpriseCode }) }) !== true) this.fail();
    },

    /** Resolves each policy owner to one logical receiver in the manifest role. Replicas share the persisted server scope. */
    matchesDeploymentReceiver: function (destinationRole, moduleNames, receiver) {
        const role = CONFIG.get('runtimeRole');
        const current = { project: NODICS.getEnvironmentName(), environment: NODICS.getSelectedEnvironmentName(), server: NODICS.getServerName() };
        if (!equal(receiver, current) || !Object.values(current).every(value => typeof value === 'string' && value.length) ||
            !destinationRole || role?.code !== destinationRole || !['OPERATIONAL', 'STAGED', 'ONLINE'].includes(role.publication) ||
            !Array.isArray(moduleNames) || !moduleNames.length) return false;
        const topology = SERVICE.DefaultDeploymentModuleOwnershipService?.runtimeTopology?.();
        if (!Array.isArray(topology)) return false;
        const placements = topology.filter(runtime => runtime.projectCode === current.project &&
            runtime.environmentCode === current.environment && runtime.runtimeRole?.code === destinationRole);
        return [...new Set(moduleNames)].every(moduleName => {
            if (typeof moduleName !== 'string' || SERVICE.DefaultModuleService?.isLocalModuleActive?.(moduleName) !== true) return false;
            const owners = placements.filter(runtime => runtime.modules.includes(moduleName) && !runtime.remoteModules.includes(moduleName));
            return owners.length > 0 && owners.every(owner => owner.serverCode === current.server && owner.runtimeRole.publication === role.publication);
        });
    },

    /** Project the native caller subject for owner review. Only the signed runtime token authorizes use. */
    nativeCaller: function (tenant, callerRole) {
        const principalEnterpriseCode = CONFIG.get('defaultAuthDetail', tenant)?.entCode;
        if (!principalEnterpriseCode) this.fail();
        const rows = this.resolveCallerEntries([{ tenant, callerRole, principalEnterpriseCode,
            serviceId: NativeRuntimePrincipal.definition[0] }], {
            project: NODICS.getEnvironmentName(), environment: NODICS.getSelectedEnvironmentName(),
        });
        if (rows?.length !== 1) this.fail();
        return rows[0];
    },

    /** Expands a reviewed caller role only when it identifies one enrolled placement in this deployment. */
    resolveCallerEntries: function (entries, receiver) {
        if (!this.validEntries(entries) || !entries.length) return undefined;
        const topology = SERVICE.DefaultDeploymentModuleOwnershipService?.runtimeTopology?.();
        if (!Array.isArray(topology)) return undefined;
        const coordinates = ['projectCode', 'environmentCode', 'serverCode', 'instanceCode', 'assignmentCode'];
        const resolved = [];
        for (const entry of entries) {
            if (!entry || typeof entry !== 'object' || Array.isArray(entry) ||
                !Object.hasOwn(entry, 'callerRole') || typeof entry.callerRole !== 'string' ||
                !/^[A-Z][A-Z0-9_]{1,63}$/.test(entry.callerRole) || coordinates.some(key => Object.hasOwn(entry, key))) return undefined;
            const matches = topology.filter(row => row.projectCode === receiver.project && row.environmentCode === receiver.environment &&
                row.runtimeRole?.code === entry.callerRole);
            if (matches.length !== 1) return undefined;
            const { projectCode, environmentCode, serverCode, instanceCode } = matches[0];
            if (![projectCode, environmentCode, serverCode, instanceCode].every(value =>
                typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(value))) return undefined;
            const { callerRole, ...businessScope } = entry;
            const assignmentCode = SERVICE.DefaultServiceTokenService.runtimeDeploymentGrantCode(environmentCode, serverCode);
            resolved.push({ projectCode, environmentCode, serverCode, instanceCode, assignmentCode, ...businessScope });
        }
        return resolved;
    },

    /** Validates the immutable source envelope and policy digests without asserting installation or granting authority. */
    sourcePolicies: function (payload, tenant, receiver, releases, destinationRole) {
        if (!payload || !Array.isArray(payload.policies) || !payload.policies.length || payload.policies.length > 32) return [];
        const bound = payload.contractVersion === 4;
        const portable = bound || payload.contractVersion === 3;
        const fields = ['contractVersion', 'policies', ...(portable ? [] : ['receiver']), Object.hasOwn(payload, 'tenants') ? 'tenants' : 'tenant'];
        if (!equal(Object.keys(payload).sort(), fields) || !releases.matchesContributionTenant(payload, tenant, { portable }) ||
            (!portable && !equal(payload.receiver, receiver))) return [];
        const seen = new Set(), policies = [];
        for (const entry of payload.policies) {
            const keys = entry?.action === 'ADOPT' ? 'action,digest,entries,moduleName,scopeCode' : 'action,digest,moduleName,scopeCode';
            if (!entry || Object.keys(entry).sort().join(',') !== keys || !['ADOPT', 'REVOKE'].includes(entry.action) ||
                !/^[a-f0-9]{64}$/.test(entry.digest || '') || ![entry.moduleName, entry.scopeCode].every(value =>
                    typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(value))) return [];
            const key = JSON.stringify([entry.moduleName, entry.scopeCode]);
            const entries = bound && entry.action === 'ADOPT' ? this.resolveCallerEntries(entry.entries, receiver) : entry.entries;
            if (seen.has(key) || (entry.action === 'ADOPT' && (!this.validEntries(entries) ||
                !entries.length || this.digest(entries) !== entry.digest))) return [];
            policies.push(bound && entry.action === 'ADOPT' ? { ...entry, entries } : entry);
            seen.add(key);
        }
        if (portable && !this.matchesDeploymentReceiver(destinationRole, payload.policies.map(entry => entry.moduleName), receiver)) return [];
        return policies;
    },

    /** Resolves bounded immutable Sample inputs against enrolled receiver scopes and existing approvals. */
    preparation: async function (request) {
        const auth = this.operator(request), contribution = structuredClone(request.contribution);
        const role = CONFIG.get('runtimeRole');
        if (contribution?.installer !== installer || contribution.dataType !== 'sample' || contribution.selectionPolicy !== 'EXPLICIT' ||
            contribution.destinationRole !== role?.code || contribution.lifecycle !== 'REFERENCE') this.fail();
        const source = Object.fromEntries(['moduleName', 'releaseCode', 'version', 'checksum'].map(key => [key, contribution[key]]));
        if (!this.validSource(source)) this.fail();
        const releases = SERVICE.DefaultDataReleaseService;
        const payload = await releases.readContributionPayload(contribution, installer, 'runtimeReceiverApprovals.json');
        const receiver = { project: NODICS.getEnvironmentName(), environment: NODICS.getSelectedEnvironmentName(), server: NODICS.getServerName() };
        const policies = this.sourcePolicies(payload, auth.tenant, receiver, releases, contribution.destinationRole);
        if (!policies.length) this.fail();
        const confirmReceiver = () => {
            if (payload.contractVersion === 4 && !equal(policies,
                this.sourcePolicies(payload, auth.tenant, receiver, releases, contribution.destinationRole))) this.fail();
            if (payload.contractVersion === 3 && !this.matchesDeploymentReceiver(contribution.destinationRole,
                policies.map(entry => entry.moduleName), receiver)) this.fail();
        };
        const plans = [], seen = new Set();
        for (const entry of policies) {
            const scope = this.scope(request.tenant, entry.moduleName, entry.scopeCode);
            if (seen.has(scope.code)) this.fail();
            seen.add(scope.code);
            const retained = await this.read(scope);
            const entries = entry.action === 'ADOPT' ? entry.entries : retained?.entries;
            const legacy = retained ? undefined : this.legacy(scope);
            if (!this.validEntries(entries) || !entries.length || this.digest(entries) !== entry.digest ||
                (retained && !equal(entries, retained.entries)) || (legacy?.length && !equal(entries, legacy)) ||
                (entry.action === 'REVOKE' && !retained)) this.fail();
            const reviewed = structuredClone(entries);
            if (!retained && entry.action === 'ADOPT') await this.validateNewApproval(scope, reviewed, auth.entCode);
            plans.push({ scope, entry, retained, entries: reviewed, legacy: structuredClone(legacy), source });
        }
        if (!equal(auth, this.operator(request)) || !equal(contribution, request.contribution)) this.fail();
        confirmReceiver();
        return { plans, auth, contribution, confirmReceiver };
    },

    /** Reports the verified durable state of each selected scope without returning caller claims. */
    preflightContribution: async function (request) {
        const { plans } = await this.preparation(request);
        return {
            ready: !plans.some(({ entry, retained }) => entry.action === 'ADOPT' && retained?.status === 'REVOKED'),
            policies: plans.length,
            approvalStates: plans.map(({ entry, retained }) => ({
                moduleName: entry.moduleName,
                scopeCode: entry.scopeCode,
                status: retained?.status ?? 'ABSENT',
                digest: retained?.digest ?? null,
            })),
        };
    },

    /** Applies insert-only adoption or permanent exact revocation and confirms durable readback. */
    installContribution: async function (request) {
        const { plans, auth, contribution, confirmReceiver } = await this.preparation(request);
        if (plans.some(({ entry, retained }) => entry.action === 'ADOPT' && retained?.status === 'REVOKED')) this.fail();
        for (const { scope, entry, retained, entries, legacy, source } of plans) {
            if (!equal(auth, this.operator(request)) || !equal(contribution, request.contribution) ||
                this.scope(request.tenant, scope.receiver.moduleName, scope.scopeCode).code !== scope.code) this.fail();
            if (retained && (entry.action === 'ADOPT' || retained.status === 'REVOKED')) {
                const current = await this.read(scope);
                if (!equal(current, retained) || !equal(auth, this.operator(request)) || !equal(contribution, request.contribution) ||
                    this.scope(request.tenant, scope.receiver.moduleName, scope.scopeCode).code !== scope.code) this.fail();
                continue;
            }
            const { code, tenant, receiver, scopeCode, store } = scope;
            const input = { tenant, authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData() };
            const insert = entry.action === 'ADOPT';
            const authorized = insert ? inserts : revocations;
            if (insert) {
                if (!equal(legacy, this.legacy(scope))) this.fail();
                input.model = { code, tenant, receiver, scopeCode, entries, digest: entry.digest, status: 'APPROVED', active: true,
                    adoptedBy: auth.loginId, adoptionSource: source };
                input.options = { recursive: false, insertOnly: true };
            } else {
                input.query = { code, tenant, status: 'APPROVED', digest: entry.digest };
                input.model = { $set: { status: 'REVOKED', active: false, revokedBy: auth.loginId, revocationSource: source } };
                input.options = { upsert: false, recursive: false };
            }
            const expected = structuredClone(insert ? input.model : input.model.$set);
            let recordId = retained?._id;
            confirmReceiver();
            authorized.add(input);
            try {
                if (insert) recordId = this.assertInserted(await store.save(input), expected);
                else if (!isConfirmedGeneratedRevisionUpdate(await store.update(input))) this.fail();
            } finally { authorized.delete(input); }
            const confirmed = await this.read(scope);
            if (!confirmed || confirmed.digest !== entry.digest || !equal(confirmed.entries, entries) ||
                (recordId !== undefined && !equal(confirmed._id, recordId)) ||
                !Object.entries(expected).every(([key, value]) => equal(confirmed[key], value)) ||
                (!insert && (confirmed.adoptedBy !== retained.adoptedBy || !equal(confirmed.adoptionSource, retained.adoptionSource))) ||
                !equal(auth, this.operator(request)) || !equal(contribution, request.contribution) ||
                this.scope(request.tenant, scope.receiver.moduleName, scope.scopeCode).code !== scope.code) this.fail();
        }
        confirmReceiver();
        return { data: { policies: plans.length } };
    },
};
