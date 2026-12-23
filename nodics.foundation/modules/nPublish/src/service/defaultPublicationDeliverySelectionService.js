/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
const { createHash } = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');
const { isCompleteGeneratedFind, confirmedGeneratedInsertRow, isConfirmedGeneratedRevisionUpdate } = require('../../../nDatabase/database/src/utils/utils');
const writes = new WeakMap();
const observed = new Set();
const approvalPermission = 'publish.lifecycle.withdraw';
const installer = 'PUBLICATION_DELIVERY_POLICY_DRAFTS';

/** @module publish/service/defaultPublicationDeliverySelectionService
 * @description Owns independent rollout admission and the revision-controlled approval of draft delivery policy.
 * @layer service @owner publish
 * @override A later active module can extend DefaultPublicationDeliverySelectionService through the service loader using the same artifact name.
 */
module.exports = {
    /** Refuses uncertain, revoked or invalid delivery before a consumer can fall back. */
    fail: function () { throw new Error('Publication delivery policy is unavailable'); },
    /** Recognizes a bounded, existing policy coordinate. */
    key: function (value) { return typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:@-]{0,191}$/.test(value); },
    /** Admits only an installed local implementation with an explicit delivery role and Store authority. */
    owner: function (moduleName) {
        const raw = this.key(moduleName) && NODICS.getRawModule?.(moduleName);
        const selection = raw?.metaData?.nodics?.publicationDeliveryPolicy;
        const metadata = selection && { storeAuthority: 'DefaultStoreContextService', ...selection };
        if (!metadata || typeof metadata.rootCodesRequired !== 'boolean' ||
            !/^Default[A-Za-z0-9]+Service$/.test(metadata.storeAuthority || '') ||
            SERVICE.DefaultModuleService?.isLocalModuleActive?.(moduleName) !== true ||
            !['OPERATIONAL', 'ONLINE'].includes(CONFIG.get('runtimeRole')?.publication)) this.fail();
        return metadata;
    },
    /** Lists effective local owners for the current delivery receiver using their registered metadata. */
    eligibleOwners: function () {
        if (!['OPERATIONAL', 'ONLINE'].includes(CONFIG.get('runtimeRole')?.publication)) return [];
        return [...new Set(NODICS.getActiveModules())].sort().flatMap(ownerModule => {
            const metadata = NODICS.getRawModule(ownerModule)?.metaData?.nodics;
            if (!metadata?.publicationDeliveryPolicy || SERVICE.DefaultModuleService.isLocalModuleActive(ownerModule) !== true) return [];
            const { rootCodesRequired } = this.owner(ownerModule);
            return [{ ownerModule, rootCodesRequired,
                ...(typeof metadata.displayName === 'string' && metadata.displayName ? { displayName: metadata.displayName } : {}) }];
        });
    },
    /** Normalizes one bounded, exact Store list including dormant composition selections and permanent tombstones. */
    stores: function (values, owner) {
        if (!Array.isArray(values) || values.length > 100 ||
            new Set(values.map(value => value?.storeCode)).size !== values.length) this.fail();
        const stores = values.map(value => {
            if (!value || Object.keys(value).some(key => !['storeCode', 'enterpriseCode', 'status', 'rootCodes', 'composition'].includes(key)) ||
                !this.key(value.storeCode) || !this.key(value.enterpriseCode) || !['ACTIVE', 'REVOKED'].includes(value.status) ||
                !Array.isArray(value.rootCodes) || value.rootCodes.length > 1000 ||
                (owner.rootCodesRequired ? value.rootCodes.length === 0 : value.rootCodes.length !== 0) ||
                value.rootCodes.some(code => !this.key(code)) || new Set(value.rootCodes).size !== value.rootCodes.length) this.fail();
            if (value.composition !== undefined && (!value.composition ||
                Object.keys(value.composition).sort().join(',') !== 'member,name' ||
                !this.key(value.composition.name) || !this.key(value.composition.member))) this.fail();
            return { storeCode: value.storeCode, enterpriseCode: value.enterpriseCode, status: value.status,
                rootCodes: [...value.rootCodes], ...(value.composition === undefined ? {} : { composition: { ...value.composition } }) };
        });
        if (Buffer.byteLength(JSON.stringify(stores)) > 524288) this.fail();
        return stores;
    },
    /** Binds the approved revision to its exact scope and ordered selections. */
    digest: function (tenant, moduleName, revision, stores) {
        return createHash('sha256').update(JSON.stringify([tenant, moduleName, revision, stores])).digest('hex');
    },
    /** Reads the exact snapshot using private, uncached owner persistence. */
    read: async function (tenant, moduleName, expectedRecordId) {
        if (!this.key(tenant)) this.fail();
        const owner = this.owner(moduleName), code = 'publicationDeliveryPolicy:' + moduleName;
        const authData = SERVICE.DefaultIdentityGovernanceService?.getSystemAuthData?.();
        const repository = SERVICE.DefaultPublicationDeliveryPolicyService;
        if (!authData || !repository?.get) this.fail();
        const response = await repository.get({ tenant, authData, query: { tenant, ownerModule: moduleName },
            options: { recursive: false, skipItemCache: true }, searchOptions: { pageSize: 2, pageNumber: 1 } });
        if (!isCompleteGeneratedFind(response, 1) || response.count !== response.result.length) this.fail();
        const rows = response.result;
        const observation = JSON.stringify([tenant, moduleName]);
        const row = rows[0];
        if (!row) {
            if (observed.has(observation)) this.fail();
            return null;
        }
        const recordId = typeof row._id?.toHexString === 'function' ? row._id.toHexString() : row._id;
        if (expectedRecordId !== undefined && !isDeepStrictEqual(expectedRecordId, recordId)) this.fail();
        if (row.tenant !== tenant || row.ownerModule !== moduleName || row.code !== code || row.active === false ||
            !Number.isSafeInteger(row.revision) || row.revision < 0) this.fail();
        const stores = this.stores(row.stores, owner);
        if (row.status === 'DRAFT' && row.approval == null) {
            if (observed.has(observation)) this.fail();
        } else {
            if (row.status !== 'ACTIVE' || row.revision < 1 || !this.key(row.approval?.actorCode) ||
                !Number.isFinite(Date.parse(row.approval?.confirmedAt)) ||
                row.approval.digest !== this.digest(tenant, moduleName, row.revision, stores)) this.fail();
            observed.add(observation);
        }
        return { code, tenant, ownerModule: moduleName, status: row.status, revision: row.revision, stores,
            ...(row.approval ? { approval: structuredClone(row.approval) } : {}) };
    },
    /** Resolves optional deployment composition through the same owner that evaluates configuration bindings. */
    included: function (entry) {
        if (!entry.composition) return true;
        const { name, member } = entry.composition;
        const composition = CONFIG.get('activeModules')?.compositions?.[name];
        const bindings = SERVICE.DefaultConfigurationBindingService;
        if (!composition || !bindings?.resolveDomainComposition) this.fail();
        return bindings.resolveDomainComposition(composition).domains.includes(member);
    },
    /** Rechecks active Store and Enterprise identity through the implementing owner's declared authority. */
    confirmStore: async function (request, moduleName, entry) {
        const service = SERVICE[this.owner(moduleName).storeAuthority];
        const authData = SERVICE.DefaultIdentityGovernanceService?.getSystemAuthData?.();
        if (!authData || !service?.resolveMerchantStore) this.fail();
        const store = await service.resolveMerchantStore({ tenant: request.tenant, storeCode: entry.storeCode, authData }, entry.enterpriseCode);
        if (store?.code !== entry.storeCode || store?.enterpriseCode !== entry.enterpriseCode ||
            !Number.isSafeInteger(store.revision) || store.revision < 1) this.fail();
    },
    /** Returns authoritative selection, explicit nonselection, or an unadopted snapshot; revoked or unavailable states refuse. */
    resolve: async function (request, moduleName) {
        const { tenant, storeCode } = request || {};
        if (!this.key(tenant)) this.fail();
        const checkScope = () => {
            if (request.tenant !== tenant || request.storeCode !== storeCode) this.fail();
        };
        const policy = await this.read(tenant, moduleName);
        checkScope();
        if (policy?.status !== 'ACTIVE') return { adopted: false };
        if (!this.key(storeCode)) this.fail();
        const entry = policy.stores.find(item => item.storeCode === storeCode);
        if (!entry) return { adopted: true, selected: false };
        if (entry.status === 'REVOKED') this.fail();
        if (!this.included(entry)) return { adopted: true, selected: false };
        await this.confirmStore({ tenant }, moduleName, entry);
        checkScope();
        const checked = await this.read(tenant, moduleName);
        checkScope();
        if (!checked || checked.revision !== policy.revision || !isDeepStrictEqual(checked.approval, policy.approval) ||
            !this.included(entry)) this.fail();
        return { adopted: true, selected: true, rootCodes: [...entry.rootCodes], revision: policy.revision };
    },
    /** Fences generated save/update/remove, including ordinary nImport and schema CRUD. */
    protect: function (request) {
        const admitted = writes.get(request);
        admitted?.verify?.();
        if (!admitted || !isDeepStrictEqual(admitted.command, { tenant: request.tenant, authData: request.authData, query: request.query, model: request.model })) this.fail();
        return true;
    },
    /** Performs the single exact guarded write and verifies fresh durable readback. */
    persist: async function (model, previous, verify) {
        const repository = SERVICE.DefaultPublicationDeliveryPolicyService;
        const authData = SERVICE.DefaultIdentityGovernanceService?.getSystemAuthData?.();
        if (!repository || !authData) this.fail();
        const query = { tenant: model.tenant, code: model.code, ownerModule: model.ownerModule,
            ...(previous ? { status: previous.status, revision: previous.revision } : {}) };
        const request = { tenant: model.tenant, authData, query, model: structuredClone(model), options: {
            recursive: false, upsert: false, insertOnly: !previous, returnModified: false } };
        if (!previous) {
            // Generated save normalizes schema defaults before invoking the private preSave guard.
            request.schemaModel = NODICS.getModels('publish', model.tenant)?.[UTILS.createModelName('publicationDeliveryPolicy')];
            const initializer = SERVICE.DefaultModelSaveInitializerService;
            if (!request.schemaModel || !initializer?.applyDefaultValues) this.fail();
            await new Promise((resolve, reject) => initializer.applyDefaultValues(request, {}, {
                nextSuccess: resolve, error: (_request, _response, error) => reject(error),
            }));
        }
        verify?.();
        writes.set(request, { command: structuredClone({ tenant: request.tenant, authData, query: request.query, model: request.model }), verify });
        let recordId;
        try {
            if (previous) {
                if (!isConfirmedGeneratedRevisionUpdate(await repository.update(request))) this.fail();
            } else {
                const row = confirmedGeneratedInsertRow(await repository.save(request));
                if (!row || !Object.entries(model).every(([key, value]) => isDeepStrictEqual(row[key], value))) this.fail();
                recordId = typeof row._id?.toHexString === 'function' ? row._id.toHexString() : row._id;
            }
        } finally { writes.delete(request); }
        const saved = await this.read(model.tenant, model.ownerModule, recordId);
        verify?.();
        if (!isDeepStrictEqual(saved, model)) this.fail();
        return saved;
    },
    /** Loads reviewed source only as DRAFT; installation never supplies approval or replaces existing policy. */
    draftRecords: async function (request) {
        const contribution = request.contribution;
        if (!this.key(request.tenant) || contribution?.installer !== installer || contribution.dataType !== 'sample' ||
            contribution.selectionPolicy !== 'EXPLICIT') this.fail();
        const payload = await SERVICE.DefaultDataReleaseService.readContributionPayload(contribution, installer, 'publicationDeliveryPolicies.json');
        const legacy = payload?.contractVersion === 1;
        const expectedKeys = legacy ? 'contractVersion,policies' : 'contractVersion,policies,tenant';
        if (!payload || Object.keys(payload).sort().join(',') !== expectedKeys ||
            (!legacy && (payload.contractVersion !== 2 || payload.tenant !== request.tenant)) ||
            !Array.isArray(payload.policies) || !payload.policies.length || payload.policies.length > 32 ||
            new Set(payload.policies.map(row => row?.ownerModule)).size !== payload.policies.length) this.fail();
        return payload.policies.map(row => {
            const rowKeys = legacy ? 'code,ownerModule,revision,status,stores,tenant' : 'ownerModule,stores';
            if (!row || Object.keys(row).sort().join(',') !== rowKeys) this.fail();
            const ownerModule = row.ownerModule;
            const metadata = this.owner(ownerModule);
            const code = 'publicationDeliveryPolicy:' + ownerModule;
            if (legacy && (row.code !== code || row.tenant !== request.tenant ||
                row.revision !== 0 || row.status !== 'DRAFT')) this.fail();
            return { code, tenant: request.tenant, ownerModule, status: 'DRAFT', revision: 0,
                stores: this.stores(row.stores, metadata) };
        });
    },
    /** Validates the draft data shape and reserves no publication or assignment authority. */
    preflightContribution: async function (request) {
        const drafts = await this.draftRecords(request);
        for (const row of drafts) await this.read(row.tenant, row.ownerModule);
        return { ready: true, plan: { ownerModules: drafts.map(row => row.ownerModule) } };
    },
    /** Inserts absent reviewed drafts while preserving existing drafts, approval and tombstones on every replay. */
    installContribution: async function (request) {
        const drafts = await this.draftRecords(request), policyCodes = [];
        for (const row of drafts) {
            const current = await this.read(row.tenant, row.ownerModule);
            if (!current) await this.persist(row);
            policyCodes.push(row.code);
        }
        return { code: 'SUC_PUB_00000', data: { policyCodes } };
    },
    /** Requires the original access-token operator and the existing scoped publication revocation permission. */
    operator: function (request) {
        const auth = request?.authData, actorCode = auth?.loginId || auth?.principalId || auth?.code;
        const security = SERVICE.DefaultSecuredRequestPipelineService;
        if (auth?.principalType !== 'human' || auth.tokenType !== 'access' || auth.isSystem || !this.key(actorCode) ||
            !this.key(request.tenant) || auth.tenant !== request.tenant) this.fail();
        const access = security?.getAuthorizationView?.(request);
        if (!access?.platform || !security.isPermissionGranted(approvalPermission, access.permissions, {})) this.fail();
        return actorCode;
    },
    /** Pins the authenticated operator, scoped tenant and exact input across owner lookups and the guarded write. */
    operatorCommand: function (request, input) {
        const actorCode = this.operator(request), tenant = request.tenant, authData = structuredClone(request.authData);
        const command = structuredClone(input);
        const verify = () => {
            if (request.tenant !== tenant || !isDeepStrictEqual(authData, request.authData) ||
                !isDeepStrictEqual(input, command) || this.operator(request) !== actorCode) this.fail();
        };
        return { actorCode, tenant, command, verify };
    },
    /** Creates an inert, tenant-scoped draft, or corrects a reviewed draft under its current revision. */
    saveDraft: async function (request, moduleName, input) {
        const { tenant, command, verify } = this.operatorCommand(request, input);
        const metadata = this.owner(moduleName);
        if (!command || Object.keys(command).some(key => !['stores', 'expectedRevision'].includes(key)) ||
            !Array.isArray(command.stores) || !command.stores.length) this.fail();
        const edit = Object.hasOwn(command, 'expectedRevision');
        if (edit && (!Number.isSafeInteger(command.expectedRevision) || command.expectedRevision < 0)) this.fail();
        const stores = this.stores(command.stores, metadata);
        const prior = await this.read(tenant, moduleName);
        if ((prior && prior.status !== 'DRAFT') || (edit && prior?.revision !== command.expectedRevision)) this.fail();
        if (!edit && prior && (prior.revision !== 0 || !isDeepStrictEqual(prior.stores, stores))) this.fail();
        for (const row of stores) {
            const old = prior?.stores.find(entry => entry.storeCode === row.storeCode);
            if (row.status === 'REVOKED' && !isDeepStrictEqual(row, old)) this.fail();
            if (old && !isDeepStrictEqual(row.composition, old.composition)) this.fail();
            if (row.composition && !isDeepStrictEqual(row, old)) this.fail();
            if (row.status === 'ACTIVE' && this.included(row)) await this.confirmStore(request, moduleName, row);
        }
        if (prior?.stores.some(old => old.status === 'REVOKED' && !stores.some(row => isDeepStrictEqual(row, old)))) this.fail();
        verify();
        if (prior && isDeepStrictEqual(prior.stores, stores)) {
            const retained = await this.read(tenant, moduleName);
            verify();
            if (!isDeepStrictEqual(retained, prior)) this.fail();
            return retained;
        }
        const revision = prior ? prior.revision + 1 : 0;
        if (!Number.isSafeInteger(revision)) this.fail();
        return this.persist({ code: 'publicationDeliveryPolicy:' + moduleName, tenant, ownerModule: moduleName,
            status: 'DRAFT', revision, stores }, prior, verify);
    },
    /** Approves a reviewed exact draft or changes an active policy by retaining explicit revocation entries. */
    approve: async function (request, moduleName, input) {
        const { actorCode, tenant, command, verify } = this.operatorCommand(request, input);
        const metadata = this.owner(moduleName);
        if (!input || Object.keys(input).some(key => !['confirmed', 'expectedRevision', 'stores'].includes(key)) || input.confirmed !== true ||
            !Number.isSafeInteger(input.expectedRevision) || input.expectedRevision < 0) this.fail();
        const previous = await this.read(tenant, moduleName);
        if (!previous || previous.revision !== command.expectedRevision || !Number.isSafeInteger(previous.revision + 1)) this.fail();
        const stores = command.stores === undefined ? previous.stores : this.stores(command.stores, metadata);
        if (previous.status === 'DRAFT' && !isDeepStrictEqual(stores, previous.stores)) this.fail();
        if (previous.status === 'ACTIVE') {
            for (const old of previous.stores) {
                const row = stores.find(entry => entry.storeCode === old.storeCode);
                if (!row || row.enterpriseCode !== old.enterpriseCode ||
                    (old.status === 'REVOKED' && row.status !== 'REVOKED') ||
                    (row.status === 'REVOKED' && !isDeepStrictEqual(row, { ...old, status: 'REVOKED' }))) this.fail();
            }
            for (const row of stores) {
                const old = previous.stores.find(entry => entry.storeCode === row.storeCode);
                if ((row.status === 'REVOKED' && !old) || !isDeepStrictEqual(row.composition, old?.composition)) this.fail();
                if (row.composition && row.status === 'ACTIVE' && !this.included(row) && !isDeepStrictEqual(row, old)) this.fail();
            }
        }
        for (const row of stores) if (row.status === 'ACTIVE' && this.included(row)) await this.confirmStore(request, moduleName, row);
        verify();
        const revision = previous.revision + 1;
        return this.persist({ ...previous, status: 'ACTIVE', revision, stores, approval: {
            actorCode, confirmedAt: new Date().toISOString(), digest: this.digest(tenant, moduleName, revision, stores),
        } }, previous, verify);
    },
};
