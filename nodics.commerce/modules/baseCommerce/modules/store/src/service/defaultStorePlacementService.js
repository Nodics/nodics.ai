/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
/** @module store/service/defaultStorePlacementService @description Projects exact operational Store placement for a privately admitted signed deployment without granting generic persistence authority. @layer service @owner store @override Preserve exact deployment bindings, private admission and generated read protection. */
const { isDeepStrictEqual: equal } = require('node:util');
const operations = new WeakSet(), reads = new WeakMap(), localIdentities = new WeakSet();
const callerKeys = ['tenant', 'principalEnterpriseCode', 'serviceId', 'projectCode', 'environmentCode', 'serverCode', 'instanceCode', 'assignmentCode'];
module.exports = {
    /** Uses canonical safe HTTP errors for refused placement evidence; provider failures retain their original error. */
    error: function (message, code = 'ERR_AUTH_00003') {
        return new CLASSES.NodicsError(code, message);
    },
    /** Validates a bounded literal identity; later layers may tighten but never accept wildcards. */
    isIdentifier: function (value) {
        return typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:@-]{0,191}$/.test(value);
    },
    /** Use the original scoped service claims, never role or server names supplied with the Store code. */
    signedCaller: function (auth) {
        const { projectCode, environmentCode, serverCode, instanceCode, assignmentCode } = auth.runtimeScope || {};
        const caller = { tenant: auth.tenant, principalEnterpriseCode: auth.entCode, serviceId: auth.serviceId,
            projectCode, environmentCode, serverCode, instanceCode, assignmentCode };
        if (instanceCode !== auth.runtimeInstanceId || callerKeys.some(key => !this.isIdentifier(caller[key])))
            throw this.error('Exact Store deployment placement binding is required');
        return caller;
    },
    /** Resolve the two consumer types only on unique eligible runtime placements. */
    placementCaller: function (tenant, purpose) {
        const topology = SERVICE.DefaultDeploymentModuleOwnershipService.runtimeTopology();
        const moduleName = purpose === 'cart' ? 'cart' : purpose === 'listing' ? 'product' : undefined;
        const publication = purpose === 'cart' ? 'OPERATIONAL' : 'STAGED';
        const routes = topology.filter(row => moduleName && row.projectCode === NODICS.getEnvironmentName() &&
            row.environmentCode === NODICS.getSelectedEnvironmentName() && row.runtimeRole?.publication === publication &&
            row.modules.includes(moduleName) && !row.remoteModules.includes(moduleName));
        if (routes.length !== 1) throw this.error('A unique Store caller is required');
        return SERVICE.DefaultRuntimeReceiverApprovalService.nativeCaller(tenant, routes[0].runtimeRole.code);
    },
    /** Preserve existing exact caller pairs. A revisioned withdrawal overrides any matching historical grant. */
    placementDecision: async function (request, caller, storeCode) {
        const decision = await SERVICE.DefaultRuntimeReceiverApprovalService.selectionDecision(
            request, 'store', 'placementRead', { caller, storeCode });
        const { entries, current } = decision;
        const policy = CONFIG.get('store', request.tenant)?.placementRead;
        if (policy?.enabled !== undefined && policy.enabled !== true) throw this.error('Store placement disabled');
        if (!Array.isArray(entries) || entries.length > 100) throw this.error('Invalid Store deployment binding');
        for (const row of entries) {
            if (!row || Object.keys(row).sort().join(',') !== [...callerKeys, 'placements'].sort().join(',') ||
                callerKeys.some(key => !this.isIdentifier(row[key])) || !Array.isArray(row.placements) ||
                !row.placements.length || row.placements.length > 100 || row.placements.some(pair => !pair ||
                    Object.keys(pair).sort().join(',') !== 'enterpriseCode,storeCode' ||
                    !this.isIdentifier(pair.storeCode) || !this.isIdentifier(pair.enterpriseCode)))
                throw this.error('Exact Store deployment placement binding is required');
        }
        if (decision.adopted && !entries.length) throw this.error('Exact Store deployment placement binding is required');
        const matches = entries.filter(row => callerKeys.every(key => row[key] === caller[key]));
        const pairs = matches[0]?.placements.filter(pair => pair.storeCode === storeCode) || [];
        if (matches.length > 1 || pairs.length > 1) throw this.error('Ambiguous Store placement');
        const prior = decision.adopted ? pairs[0]?.enterpriseCode : undefined;
        const selection = current.selection ?? prior;
        const authorized = current.enabled ?? !!prior;
        const owner = SERVICE.DefaultRuntimeReceiverApprovalService;
        // The merchant can pause only this already admitted caller and Store. A new
        // owner never inherits the old merchant's choice or the old caller binding.
        const participation = () => owner.operationControl(request, 'store', 'placementRead',
            { caller, storeCode, enterpriseCode: selection });
        const local = authorized ? await participation() : undefined;
        if (local?.revision && local.selection !== selection) throw this.error('Store participation changed');
        const verify = async () => {
            if (authorized && (owner !== SERVICE.DefaultRuntimeReceiverApprovalService || !equal(local, await participation())))
                throw this.error('Store participation changed');
            if (current.enabled && !['cart', 'listing'].some(purpose => {
                try { return equal(caller, this.placementCaller(request.tenant, purpose)); } catch { return false; }
            })) throw this.error('Store caller placement changed');
            await decision.verify();
        };
        return { current, verify, authorized, local, enabled: authorized && local?.enabled !== false, selection };
    },
    /** Inspect a single active Store under the administrator. Owner changes invalidate the earlier pin. */
    managePlacement: function (request, change) {
        const approvals = SERVICE.DefaultRuntimeReceiverApprovalService;
        const security = SERVICE.DefaultSecuredRequestPipelineService;
        const merchant = !security.hasPlatformFullAccess(request);
        const manages = () => security.isPermissionGranted('commerce.salesChannel.manage', security.getGrantedPermissions(request));
        return approvals.manageSelection(request, change, 'store', 'placementRead', 'commerceManagement',
            'commerce.store.read', async (actor, { purpose, storeCode }) => {
                const tenant = actor.tenant;
                if (!this.isIdentifier(storeCode)) throw this.error('Exact Store required');
                const caller = this.placementCaller(tenant, purpose);
                const decision = await this.placementDecision(request, caller, storeCode);
                const inspect = async () => {
                    const response = await SERVICE.DefaultStoreService.get({ tenant, authData: actor,
                        query: { tenant, code: storeCode, status: 'ACTIVE' }, options: { recursive: false, skipItemCache: true },
                        searchOptions: { pageSize: 2, pageNumber: 1, limit: 2 } });
                    const ref = response?.result?.[0]?.enterpriseRef;
                    return this.project(response, tenant, storeCode, typeof ref === 'string' ? ref : ref?.code);
                };
                const store = await inspect();
                const verify = async () => {
                    if (merchant !== !security.hasPlatformFullAccess(request) ||
                        (merchant && (store.enterpriseCode !== actor.entCode || (change && !manages()))) ||
                        !equal(store, await inspect()) ||
                        await SERVICE.DefaultEnterpriseProviderService.resolveEnterpriseTenant(
                            store.enterpriseCode, store.enterpriseCode === actor.entCode ? request : undefined) !== tenant ||
                        !equal(caller, this.placementCaller(tenant, purpose)) ||
                        CONFIG.get('runtimeRole')?.publication !== 'OPERATIONAL' ||
                        CONFIG.get('apiExposure')?.categories?.storePlacementRead?.receiverSelected !== true ||
                        CONFIG.get('store', tenant)?.placementRead?.enabled === false) throw this.error('Store placement changed');
                    await decision.verify();
                };
                const admitted = decision.authorized && decision.selection === store.enterpriseCode;
                if (merchant) {
                    const canChange = admitted && manages();
                    if (change && !canChange) throw this.error('Store caller is unavailable');
                    return { current: decision.local ?? decision.current, verify, canChange, participation: true, enterpriseCode: store.enterpriseCode,
                        expectedCode: 'operation-' + approvals.digest([decision.current, decision.local?.code ?? null, store]),
                        enabled: admitted && decision.enabled, selection: store.enterpriseCode,
                        accepts: value => canChange && value === store.enterpriseCode };
                }
                return { ...decision, verify, enterpriseCode: store.enterpriseCode, enabled: admitted,
                    accepts: value => value === store.enterpriseCode };
            }, merchant ? request.authData?.entCode : undefined);
    },
    /** Reads one fixed tenant/Store twice under an exact in-flight deployment admission; never resolves a fallback Store. */
    placement: async function (request) {
        const identifier = value => this.isIdentifier(value);
        if (operations.has(request)) throw this.error('Store placement operation is already admitted');
        const originalAuth = request.authData, originalRouter = request.router;
        const state = () => structuredClone({ auth: request.authData, tenant: request.tenant, tenantCode: request.tenantCode,
            enterpriseCode: request.enterpriseCode, entCode: request.entCode, payload: request.payload, query: request.query,
            body: request.httpRequest?.body, headers: Object.fromEntries(['tenant', 'x-tenant-code', 'X-Tenant-Code', 'entCode',
                'x-enterprise-code', 'X-Enterprise-Code'].map(key => [key, request.httpRequest?.headers?.[key]])),
            policy: CONFIG.get('store', originalAuth?.tenant)?.placementRead, role: CONFIG.get('runtimeRole') });
        const initial = state(), input = structuredClone(request.payload || {});
        if (Object.keys(input).sort().join(',') !== 'contractVersion,storeCode' || ![1, 2].includes(input.contractVersion) || !identifier(input.storeCode))
            throw this.error('Exact Store placement selectors are required', 'ERR_SYS_00001');
        const checkRuntime = () => {
            const auth = SERVICE.DefaultServiceTokenService.requireRuntimePrincipal(request, 'store');
            const policy = CONFIG.get('store', originalAuth?.tenant)?.placementRead;
            if (auth !== originalAuth || request.router !== originalRouter || !equal(state(), initial) ||
                auth.principalType !== 'service' || auth.isSystem || !auth.permissions?.includes('commerce.store.read') ||
                SERVICE.DefaultLoggerService?.hasPrivateCaptureProtection?.(request) !== true ||
                !identifier(auth.tenant) || !identifier(auth.entCode) || request.tenant !== auth.tenant ||
                [auth.tenantCode, request.tenantCode, request.httpRequest?.headers?.tenant,
                    request.httpRequest?.headers?.['x-tenant-code'], request.httpRequest?.headers?.['X-Tenant-Code']]
                    .some(value => value !== undefined && value !== auth.tenant) ||
                [auth.enterpriseCode, request.entCode, request.enterpriseCode, request.httpRequest?.headers?.entCode,
                    request.httpRequest?.headers?.['x-enterprise-code'], request.httpRequest?.headers?.['X-Enterprise-Code']]
                    .some(value => value !== undefined && value !== auth.entCode) ||
                (policy?.enabled !== undefined && policy.enabled !== true) || SERVICE.DefaultModuleService?.isLocalModuleActive?.('store') !== true || CONFIG.get('runtimeRole')?.publication !== 'OPERATIONAL')
                throw this.error('Original qualified Store placement caller is required');
            return auth;
        };
        const caller = this.signedCaller(checkRuntime());
        const check = decision => {
            if (!equal(caller, this.signedCaller(checkRuntime())) || !decision.enabled || !identifier(decision.selection))
                throw this.error('Store placement is not bound to this deployment');
            return decision.selection;
        };
        checkRuntime();
        operations.add(request);
        try {
            const decision = await this.placementDecision(request, caller, input.storeCode);
            const enterpriseCode = check(decision);
            const checkPlacement = () => {
                if (check(decision) !== enterpriseCode) throw this.error('Store placement approval changed');
            };
            const assertCurrent = async () => {
                checkPlacement();
                await decision.verify();
                checkPlacement();
            };
            // Canonical identity exists only for these fixed generated reads; it never replaces the caller or escapes the operation.
            const read = async () => {
                await assertCurrent();
                const authData = structuredClone(SERVICE.DefaultIdentityGovernanceService.getSystemAuthData());
                const context = { tenant: originalAuth.tenant, authData, query: { tenant: originalAuth.tenant, code: input.storeCode, status: 'ACTIVE' },
                    options: { recursive: false, skipItemCache: true }, searchOptions: { pageSize: 2, limit: 2, pageNumber: 1 } };
                const grant = { check: checkPlacement, auth: structuredClone(authData), query: context.query, queryValue: structuredClone(context.query), options: context.options, search: context.searchOptions };
                localIdentities.add(authData); reads.set(context, grant);
                try {
                    const result = await SERVICE.DefaultStoreService.get(context);
                    this.checkPersistenceRead(context);
                    await assertCurrent();
                    return this.project(result, originalAuth.tenant, input.storeCode, enterpriseCode, input.contractVersion);
                } finally { reads.delete(context); }
            };
            const first = await read(), fresh = await read();
            await assertCurrent();
            if (!equal(first, fresh)) throw this.error('Store placement changed during readback');
            return { contractVersion: input.contractVersion, tenant: originalAuth.tenant, store: first };
        } finally { operations.delete(request); }
    },
    /** Rejects copies, expired contexts and drift before generated provider work; ordinary Store callers are unchanged. */
    checkPersistenceRead: function (request, model) {
        if (!localIdentities.has(request.authData)) return;
        const grant = reads.get(request);
        if (!grant) throw this.error('Private Store placement read admission is required');
        grant.check();
        if (!equal(request.authData, grant.auth) || request.query !== grant.query || request.options !== grant.options ||
            request.searchOptions !== grant.search || request.tenant !== grant.queryValue.tenant ||
            !equal(request.query, grant.queryValue) ||
            request.options.recursive !== false || request.options.skipItemCache !== true ||
            request.searchOptions.pageSize !== 2 || request.searchOptions.limit !== 2 || request.searchOptions.pageNumber !== 1 ||
            model && (model.tenant !== grant.queryValue.tenant || model.moduleName !== 'store' || model.schemaName !== 'store' || request.schemaModel !== model))
            throw this.error('Store placement persistence context changed');
    },
    /** Validates the generated success envelope and schema-bound enterprise reference, then returns only public placement fields. */
    project: function (response, tenant, storeCode, enterpriseCode, contractVersion = 1) {
        const row = response?.result?.[0], owner = row?.enterpriseRef;
        const ref = owner && typeof owner === 'object' && !Array.isArray(owner) ? owner : null;
        const enterprise = typeof owner === 'string' ? owner : ref?.code;
        if (!UTILS.isCompleteGeneratedFind(response, 1) || response.result.length !== 1 || response.count !== 1 ||
            (response.totalCount !== undefined && response.totalCount !== 1) ||
            row?.tenant !== tenant || row.code !== storeCode || row.active !== true || row.status !== 'ACTIVE' ||
            !Number.isSafeInteger(row.revision) || row.revision < 1 || !this.isIdentifier(enterprise) || enterprise !== enterpriseCode ||
            ['moduleName', 'module'].some(key => ref && Object.hasOwn(ref, key) && ref[key] !== 'profile') ||
            ['schemaName', 'schema'].some(key => ref && Object.hasOwn(ref, key) && ref[key] !== 'enterprise'))
            throw this.error('Exact active Store placement is unavailable');
        const projected = { code: row.code, enterpriseCode: enterprise, revision: row.revision, active: true, status: 'ACTIVE' };
        if (contractVersion === 2) {
            const catalogVersion = row.marketplaceCatalogVersion;
            if (catalogVersion !== undefined && !this.isIdentifier(catalogVersion))
                throw this.error('Exact Store marketplace catalogue is invalid');
            projected.catalogVersion = catalogVersion ?? null;
        }
        return projected;
    }
};
