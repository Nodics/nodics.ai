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
const { NativeHumanAdministratorGroup } = require('../../utils/enums');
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

    /** Returns only whether neutral Online fallback must close for an unadopted nondefault tenant. */
    requiresOwnOnlineDecision: async function (scope) {
        if (!scopes.has(scope) || scope.path !== null || scope.receiver.publication !== 'ONLINE') this.fail();
        const baselineTenant = CONFIG.get('defaultTenant') || 'default';
        if (scope.tenant === baselineTenant) return false;
        const baseline = this.scope(baselineTenant, scope.receiver.moduleName, scope.scopeCode);
        const row = await this.read(baseline);
        if (this.scope(scope.tenant, scope.receiver.moduleName, scope.scopeCode).code !== scope.code ||
            this.scope(baselineTenant, scope.receiver.moduleName, scope.scopeCode).code !== baseline.code) this.fail();
        // Both approved and revoked baseline decisions close legacy fallback. Neither grants the caller an operation.
        return row !== undefined;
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
    open: async function (request, moduleName, scopeCode, { requireAdopted = false } = {}) {
        const auth = structuredClone(request.authData);
        const tenant = request.tenant ?? auth?.tenant;
        if (!auth || auth.tenant !== tenant) this.fail();
        const scope = this.scope(tenant, moduleName, scopeCode);
        const row = await this.read(scope);
        if ((requireAdopted && !row) || row?.status === 'REVOKED' || !equal(auth, request.authData) || (request.tenant ?? auth.tenant) !== tenant ||
            this.scope(tenant, moduleName, scopeCode).code !== scope.code) this.fail();
        const entries = structuredClone(row ? row.entries : this.legacy(scope));
        const proof = { entries };
        proofs.set(proof, { request, auth, scope, row: row && structuredClone(row), entries: structuredClone(entries) });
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
        const row = await this.read(current);
        if (!equal(row, saved.row) || !equal(request.authData, auth) || (request.tenant ?? auth.tenant) !== tenant ||
            this.scope(tenant, scope.receiver.moduleName, scope.scopeCode).code !== scope.code ||
            (!row && !equal(saved.entries, this.legacy(current)))) this.fail();
        return true;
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
    validateNewApproval: async function (scope, entries) {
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
        if (await owner[match[2]]({ tenant: scope.tenant, entries: structuredClone(entries) }) !== true) this.fail();
    },

    /** Validates the immutable source envelope and policy digests without asserting installation or granting authority. */
    sourcePolicies: function (payload, tenant, receiver, releases) {
        const fields = payload?.contractVersion === 2 ? 'contractVersion,policies,receiver,tenants' : 'contractVersion,policies,receiver,tenant';
        if (!payload || Object.keys(payload).sort().join(',') !== fields || !releases.matchesContributionTenant(payload, tenant) ||
            !equal(payload.receiver, receiver) || !Array.isArray(payload.policies) || !payload.policies.length || payload.policies.length > 32) return [];
        const seen = new Set();
        for (const entry of payload.policies) {
            const keys = entry?.action === 'ADOPT' ? 'action,digest,entries,moduleName,scopeCode' : 'action,digest,moduleName,scopeCode';
            if (!entry || Object.keys(entry).sort().join(',') !== keys || !['ADOPT', 'REVOKE'].includes(entry.action) ||
                !/^[a-f0-9]{64}$/.test(entry.digest || '') || ![entry.moduleName, entry.scopeCode].every(value =>
                    typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(value))) return [];
            const key = JSON.stringify([entry.moduleName, entry.scopeCode]);
            if (seen.has(key) || (entry.action === 'ADOPT' && (!this.validEntries(entry.entries) ||
                !entry.entries.length || this.digest(entry.entries) !== entry.digest))) return [];
            seen.add(key);
        }
        return payload.policies;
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
        const policies = this.sourcePolicies(payload, auth.tenant, receiver, releases);
        if (!policies.length) this.fail();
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
            if (!retained && entry.action === 'ADOPT') await this.validateNewApproval(scope, reviewed);
            plans.push({ scope, entry, retained, entries: reviewed, legacy: structuredClone(legacy), source });
        }
        if (!equal(auth, this.operator(request)) || !equal(contribution, request.contribution)) this.fail();
        return { plans, auth, contribution };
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
        const { plans, auth, contribution } = await this.preparation(request);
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
        return { data: { policies: plans.length } };
    },
};
