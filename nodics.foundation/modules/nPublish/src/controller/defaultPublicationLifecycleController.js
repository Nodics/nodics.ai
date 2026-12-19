/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nPublish/controller/DefaultPublicationLifecycleController
 * @description Maps authorized administration requests to the provider-neutral publication lifecycle without exposing persistence operations.
 * @layer controller
 * @owner publish
 * @override Projects may replace request mapping while retaining lifecycle permissions, optimistic revision, tenant, and audit contracts.
 */
const { isDeepStrictEqual } = require('node:util');

module.exports = {
    /** Keeps receiver-local delegation reads and conditional writes private to this administrator. */
    enterpriseDelegation: function (operation, request, callback) {
        request.httpResponse?.setHeader?.('Cache-Control', 'no-store');
        const pending = SERVICE.DefaultPublicationApprovalWorkflowService.manageEnterprise(request, operation);
        if (!callback) return pending;
        return pending.then(result => callback(null, { code: 'SUC_PUB_00000', result }), callback);
    },
    /** Routes the list operation through the signed receiver. */
    listEnterpriseDelegations: function (request, callback) {
        return this.enterpriseDelegation('list', request, callback);
    },
    /** Routes the inspect operation through the signed receiver. */
    inspectEnterpriseDelegation: function (request, callback) {
        return this.enterpriseDelegation('inspect', request, callback);
    },
    /** Routes the change operation through the signed receiver. */
    changeEnterpriseDelegation: function (request, callback) {
        return this.enterpriseDelegation('change', request, callback);
    },
    /** Lists or confirms one owner rollout revision with the existing tenant administrator's authority. */
    deliveryPolicy: function (operation, request, callback) {
        const owner = SERVICE.DefaultPublicationDeliverySelectionService;
        const moduleName = request.httpRequest?.params?.ownerModule;
        const pending = Promise.resolve().then(() => {
            if (operation === 'confirm') return owner.approve(request, moduleName, request.httpRequest?.body);
            if (operation === 'draft') return owner.saveDraft(request, moduleName, request.httpRequest?.body);
            owner.operator(request);
            if (operation === 'owners') return owner.eligibleOwners();
            const { tenant, verify } = owner.operatorCommand(request);
            return owner.read(tenant, moduleName).then(policy => {
                verify();
                return policy;
            });
        });
        if (!callback) return pending;
        return pending.then(result => callback(null, { code: 'SUC_PUB_00000', result }), callback);
    },
    /** Lists active Stores via the selected domain's Store authority and rechecks the signed administrator on return. */
    deliveryPolicyStores: function (request, callback) {
        const pending = Promise.resolve().then(async () => {
            const owner = SERVICE.DefaultPublicationDeliverySelectionService;
            const actor = owner.operator(request);
            const tenant = request.tenant, authData = structuredClone(request.authData);
            const moduleName = request.httpRequest?.params?.ownerModule;
            const authority = owner.owner(moduleName).storeAuthority;
            const { pageNumber = '1', ...extra } = request.httpRequest?.query || {};
            if (Object.keys(extra).length || !/^[1-9][0-9]*$/.test(String(pageNumber)) ||
                !['number', 'string'].includes(typeof pageNumber)) owner.fail();
            const result = await SERVICE[authority].listActiveMerchantStores({ tenant, authData }, Number(pageNumber));
            if (request.tenant !== tenant || !isDeepStrictEqual(request.authData, authData) ||
                owner.operator(request) !== actor || owner.owner(moduleName).storeAuthority !== authority) owner.fail();
            return result;
        });
        if (!callback) return pending;
        return pending.then(result => callback(null, { code: 'SUC_PUB_00000', result }), callback);
    },
    /** Lists the delivery owners on this receiver for an authorized rollout operator. */
    deliveryPolicyOwners: function (request, callback) { return this.deliveryPolicy('owners', request, callback); },
    /** Creates or corrects an inert draft through the human owner command. */
    deliveryPolicyDraft: function (request, callback) { return this.deliveryPolicy('draft', request, callback); },
    /** Reads the draft or approved Store rollout to be reviewed. */
    deliveryPolicyRead: function (request, callback) { return this.deliveryPolicy('read', request, callback); },
    /** Applies a separately confirmed exact revision, never automatically during import. */
    deliveryPolicyConfirm: function (request, callback) { return this.deliveryPolicy('confirm', request, callback); },
    /** Maps an explicit bounded publication setup plan to its existing owner without approval authority. */
    setup: function (operation, request, callback) {
        const promise = Promise.resolve().then(() => SERVICE.DefaultPublicationSetupService[operation](request, request.httpRequest?.body));
        if (!callback) return promise;
        return promise.then(result => callback(null, { code: 'SUC_PUB_00000', result }), callback);
    },
    /** Reads setup readiness without publishing. */
    setupStatus: function (request, callback) { return this.setup('status', request, callback); },
    /** Requests normal domain approvals for missing setup roots. */
    setupSubmit: function (request, callback) { return this.setup('submit', request, callback); },
    /** Observes one reviewed exact stage with signed deployment authority, never human setup authority. */
    setupObserve: function (request, callback) {
        const promise = Promise.resolve().then(() => SERVICE.DefaultPublicationSetupObservationService.observe(request, request.httpRequest?.body));
        if (!callback) return promise;
        return promise.then(result => callback(null, { code: 'SUC_PUB_00000', result }), callback);
    },
    /** Rejects publication mutation on delivery-only runtimes and normalizes bounded request input. */
    prepare: function (request) {
        let body = request.httpRequest && request.httpRequest.body || {};
        let params = request.httpRequest && request.httpRequest.params || request.params || {};
        request.publication = body.publication || body;
        request.publicationCode = params.publicationCode !== undefined ? params.publicationCode :
            body.publicationCode !== undefined ? body.publicationCode : request.publicationCode;
        request.expectedRevision = body.expectedRevision === undefined ? request.expectedRevision : body.expectedRevision;
        request.reason = body.reason || request.reason;
        request.repairEvidence = body.repairEvidence === true;
        request.correlationId = body.correlationId || request.correlationId || request.requestId;
        return request;
    },
    /** Allows only fully registered domain administration on Staged when legacy global publishing is disabled. */
    assertAdministration: async function (operation, request) {
        if (CONFIG.get('publishEnabled') !== false) return;
        const deny = () => { throw new CLASSES.NodicsError('ERR_PUB_00003', 'Publication lifecycle administration is disabled on this runtime'); };
        if ((CONFIG.get('runtimeRole') || {}).publication !== 'STAGED') return deny();
        const lifecycle = SERVICE.DefaultPublicationLifecycleService;
        const publication = operation === 'create' ? request.publication :
            request.publicationCode ? await lifecycle.get(request) : null;
        const domain = publication && publication.domain;
        const providers = (CONFIG.get('publish') || {}).providers || {};
        for (const [map, methods] of [
            ['domainAdapters', ['validate']],
            ['versionProviders', ['getVersion', 'activate', 'rollback']],
            ['workflowProviders', ['requestApproval']]
        ]) {
            const entries = providers[map] || {};
            if (typeof domain !== 'string' || !Object.prototype.hasOwnProperty.call(entries, domain) || !entries[domain]) return deny();
            const provider = lifecycle.resolveProvider(entries[domain]);
            if (!provider || methods.some(method => typeof provider[method] !== 'function')) return deny();
        }
    },
    /** Adds exact domain scope for tenant administrators without expanding the previous operators' reach. */
    assertScopedOperator: async function (operation, request) {
        if (!['get', 'rollback'].includes(operation)) return;
        const denied = () => new CLASSES.NodicsError('ERR_AUTH_00003', 'Publication operation is unavailable in this enterprise scope');
        const accessGroups = (CONFIG.get('publish') || {}).lifecycle?.operatorAccessGroups?.[operation];
        if (!Array.isArray(accessGroups) || !accessGroups.length ||
            accessGroups.some(group => typeof group !== 'string' || !group.trim())) throw denied();
        const security = SERVICE.DefaultSecuredRequestPipelineService;
        if (security.hasAccessGroup({ ...request, router: { accessGroups } })) return;
        const lifecycle = SERVICE.DefaultPublicationLifecycleService;
        const publication = await lifecycle.get(request).catch(() => { throw denied(); });
        const adapter = lifecycle.getDomainAdapter(publication.domain);
        if (typeof adapter.authorizeScopedOperator !== 'function') throw denied();
        await adapter.authorizeScopedOperator(operation, publication, request);
    },
    /** Invokes one lifecycle operation and preserves the standard callback envelope. */
    invoke: function (operation, request, callback) {
        try { this.prepare(request); } catch (error) { if (callback) return callback(error); return Promise.reject(error); }
        let promise = this.assertScopedOperator(operation, request)
            .then(() => this.assertAdministration(operation, request))
            .then(() => operation === 'get'
                ? SERVICE.DefaultPublicationLifecycleService.inspect(request)
                : SERVICE.DefaultPublicationLifecycleService[operation](request));
        if (!callback) return promise;
        return promise.then(result => callback(null, { code: 'SUC_PUB_00000', result: result || null }), callback);
    },
    /** Invokes one bounded operator operation without exposing repository CRUD. */
    invokeOperations: function (operation, request, callback) {
        try { this.prepare(request); } catch (error) { if (callback) return callback(error); return Promise.reject(error); }
        let promise = this.assertAdministration(operation, request).then(() => SERVICE.DefaultPublicationOperationsService[operation](request));
        if (!callback) return promise;
        return promise.then(result => callback(null, { code: 'SUC_PUB_00000', result: result || null }), callback);
    },
    /** Creates a publication request. */
    create: function (request, callback) { return this.invoke('create', request, callback); },
    /** Gets a publication request. */
    get: function (request, callback) { return this.invoke('get', request, callback); },
    /** Validates a publication request. */
    validate: function (request, callback) { return this.invoke('validate', request, callback); },
    /** Requests workflow approval. */
    requestApproval: function (request, callback) { return this.invoke('requestApproval', request, callback); },
    /** Applies service-authorized approval. */
    approve: function (request, callback) { return this.invoke('approve', request, callback); },
    /** Applies service-authorized rejection. */
    reject: function (request, callback) { return this.invoke('reject', request, callback); },
    /** Activates an approved publication. */
    activate: function (request, callback) { return this.invoke('activate', request, callback); },
    /** Retries a recoverable publication. */
    retry: function (request, callback) { return this.invoke('retry', request, callback); },
    /** Rolls a publication back. */
    rollback: function (request, callback) { return this.invoke('rollback', request, callback); },
    /** Withdraws a publication. */
    withdraw: function (request, callback) { return this.invoke('withdraw', request, callback); },
    /** Returns sanitized operational diagnostics. */
    diagnostics: function (request, callback) { return this.invokeOperations('diagnostics', request, callback); },
    /** Searches bounded publication correlation evidence. */
    correlation: function (request, callback) { return this.invokeOperations('correlation', request, callback); },
    /** Reconciles derived publication evidence. */
    reconcile: function (request, callback) { return this.invokeOperations('reconcile', request, callback); },
    /** Performs governed publication recovery. */
    recover: function (request, callback) { return this.invokeOperations('recover', request, callback); }
};
