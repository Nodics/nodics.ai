/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module pricing/controller/defaultPricingPublicationTargetController
 * @description Maps internal-service policy transport to owner operations without accepting body-supplied authentication/scope.
 * @layer controller
 * @owner pricing
 * @override A later active module can extend DefaultPricingPublicationTargetController through the controller loader using the same artifact name.
 */
module.exports = {
    /** Reads one exact individual-row release; preserves original private runtime and standard response envelope. */
    rowEvidence: function (request, callback) {
        request.payload = request.httpRequest?.body || {};
        const promise = SERVICE.DefaultPricingPublicationService.rowEvidence(request).then(result => ({ code: 'SUC_SYS_00000', result }));
        if (!callback) return promise;
        return promise.then(value => callback(null, value), callback);
    },
    /** Starts a governed capture; approval remains exclusively in nPublish and Process. */
    createGoverned: function (request, callback) {
        const promise = Promise.resolve().then(() => FACADE.DefaultPricingPublicationFacade.createGoverned(request))
            .then(result => ({ code: 'SUC_SYS_00000', result }));
        if (!callback) return promise;
        return promise.then(result => callback(null, result), callback);
    },
    /** Fixed owner callback; the shared bridge claims Process execution and decides transitions. */
    applyPublicationDecision: function (request, callback) {
        const promise = SERVICE.DefaultPublicationApprovalCallbackService.applyDecision(request,
            { domain: 'pricing', actionKey: 'pricing.applyPublicationDecision' });
        if (!callback) return promise;
        return promise.then(result => callback(null, result), callback);
    },
    /** Dispatches one fixed route operation and preserves Promise/callback envelopes. */
    invoke: function (operation, request, callback) {
        // One detached payload is validated, authorized and executed across awaits.
        const input = structuredClone(request.httpRequest && request.httpRequest.body || {});
        const context = { ...request, tenant: request.tenant || request.authData && request.authData.tenant };
        const service = SERVICE.DefaultPricingPublicationService;
        const promise = Promise.resolve().then(async () => {
            const principal = SERVICE.DefaultServiceTokenService.requireRuntimePrincipal(context, 'pricing');
            if ([context.enterpriseCode, context.entCode, principal.enterpriseCode].some(value =>
                value !== undefined && value !== principal.entCode)) throw new Error('Target runtime scope mismatch');
            const checkCaller = ['prepare', 'activate', 'reconcile', 'authorize'].includes(operation)
                ? await service.requirePublicationCaller(request, operation) : undefined;
            const enterpriseCode = operation === 'authorize' ? input.enterpriseCode : input.publication?.enterpriseCode;
            let checkEnterprise;
            if (enterpriseCode !== undefined) {
                if (enterpriseCode !== principal.entCode) {
                    const workflow = SERVICE.DefaultPublicationApprovalWorkflowService;
                    if (!workflow?.openRuntimeEnterprise) throw new Error('Cross-enterprise publication is not selected');
                    checkEnterprise = await workflow.openRuntimeEnterprise(request, enterpriseCode);
                }
                context.enterpriseCode = enterpriseCode;
            }
            service.scope(context);
            if (principal.tenant !== context.tenant) throw new Error('Target runtime scope mismatch');
            const persistenceAuth = structuredClone(context.authData);
            let recoveryAuthorization;
            if (operation === 'authorize') {
                const approved = await service.authorizeTarget(input, context);
                await checkCaller();
                return approved;
            }
            if (!['prepare', 'status', 'activate', 'reconcile'].includes(operation)) throw new Error('Unknown policy transport operation');
            service.requireTarget(context.tenant);
            service.pointerCode(input.publication, context);
            const scope = service.scope(context);
            if ((input.publication.tenantCode && input.publication.tenantCode !== scope.tenant) ||
                (input.publication.enterpriseCode && input.publication.enterpriseCode !== scope.enterpriseCode)) throw new Error('Target publication scope mismatch');
            if (operation !== 'status') {
                const publication = input.publication || {};
                if (operation === 'prepare') {
                    const release = input.release;
                    if (!release || !release.payload || typeof release.code !== 'string' || !release.code ||
                        release.code !== publication.sourceVersion || release.fingerprint !== release.code ||
                        service.fingerprint(release.payload) !== release.code ||
                        (input.targetVersion !== undefined && input.targetVersion !== release.code) ||
                        release.rootType !== publication.rootType || release.rootCode !== publication.rootCode ||
                        release.payload.rootType !== publication.rootType || release.payload.rootCode !== publication.rootCode ||
                        release.tenant !== scope.tenant || release.enterpriseCode !== scope.enterpriseCode ||
                        release.payload.tenant !== scope.tenant || release.payload.enterpriseCode !== scope.enterpriseCode) {
                        throw new Error('Prepared release does not match publication authority');
                    }
                }
                const command = { operation, enterpriseCode: scope.enterpriseCode, publicationCode: publication.code, sourceVersion: publication.sourceVersion,
                    rootType: publication.rootType, rootCode: publication.rootCode,
                    operationKey: input.operationKey || publication.activationOperation && publication.activationOperation.key,
                    targetVersion: operation === 'prepare' ? input.release.code : input.targetVersion,
                    expectedVersion: input.expectedVersion, expectedRevision: input.expectedRevision };
                const approved = await SERVICE.DefaultPricingPublicationTransportService.authorizeTarget(command, context);
                await checkCaller();
                if (!approved || approved.authorized !== true || approved.fingerprint !== service.fingerprint(command)) throw new Error('Independent publication source authority missing');
                recoveryAuthorization = approved.legacyCasRecovery;
            }
            // Router/runtime checks and independent source authority precede private persistence.
            await checkEnterprise?.();
            const local = { ...context, legacyCasRecoveryAuthorization: recoveryAuthorization, authData: Object.assign({}, persistenceAuth,
                SERVICE.DefaultIdentityGovernanceService.getSystemAuthData()) };
            if (operation === 'status') return service.getTargetStatus(input.publication, local);
            await checkCaller();
            if (['prepare', 'activate', 'reconcile'].includes(operation))
                return service.executePublicationTarget(operation, input, local, request);
            throw new Error('Unknown policy transport operation');
        });
        if (!callback) return promise.then(result => ({ code: 'SUC_SYS_00000', result }));
        return promise.then(result => callback(null, { code: 'SUC_SYS_00000', result }), callback);
    },
    /** Prepares hidden policy content. */
    prepare: function (request, callback) { return this.invoke('prepare', request, callback); },
    /** Returns Online pointer status. */
    status: function (request, callback) { return this.invoke('status', request, callback); },
    /** Applies an authenticated publisher target command. */
    activate: function (request, callback) { return this.invoke('activate', request, callback); },
    /** Reconciles a known operation receipt. */
    reconcile: function (request, callback) { return this.invoke('reconcile', request, callback); },
    /** Answers an Online runtime from retained Staged lifecycle evidence. */
    authorize: function (request, callback) { return this.invoke('authorize', request, callback); }
};
