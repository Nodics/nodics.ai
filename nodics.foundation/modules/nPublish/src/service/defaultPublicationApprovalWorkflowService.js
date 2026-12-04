/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const { isDeepStrictEqual: equal } = require('node:util');
const { confirmedModuleResponsePayload } = require('../../../nService/src/utils/utils');
const runtimeEnterpriseProofs = new WeakMap();

/** @module nPublish/service/DefaultPublicationApprovalWorkflowService @description Binds a publication approval to a configured Process definition using existing module transport. @layer service @owner publish @override Select domain policy and Process connection; preserve immutable scope, deterministic identity and fail-closed authority. */
module.exports = {
    /** A domain may attest a private fresh native admission; payload flags never authorize business scope. */
    administrativeScope: function (publication, request) {
        if (!publication.enterpriseCode || publication.enterpriseCode === (request.authData?.entCode || request.authData?.enterpriseCode)) return undefined;
        const adapter = typeof SERVICE !== 'undefined' && SERVICE.DefaultPublicationLifecycleService?.getDomainAdapter?.(publication.domain);
        const scope = adapter?.administrativeApprovalScope?.(publication, request);
        if (scope && (scope.tenant !== request.tenant || scope.enterpriseCode !== publication.enterpriseCode))
            throw new Error('Native publication approval scope changed');
        return scope;
    },
    /** Resolves the explicit domain policy without falling back to another approval owner. */
    policy: function (domain) {
        const settings = (CONFIG.get('publish') || {}).approvalWorkflow || {};
        const policy = (settings.domains || {})[domain];
        if (!policy || !/^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(policy.definitionCode || '') ||
            !/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(policy.ownerModule || '') ||
            policy.actionKey !== policy.ownerModule + '.applyPublicationDecision' ||
            policy.sourcePublication !== 'STAGED' || Object.hasOwn(policy, 'sourceRuntimeRole') ||
            (policy.requesterBinding !== undefined && policy.requesterBinding !== 'NATIVE_ACTOR') ||
            (policy.requesterBinding === 'NATIVE_ACTOR' &&
                (!/^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(policy.reviewNodeCode || '') ||
                    !/^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(policy.reviewPermission || '')))) {
            throw new CLASSES.NodicsError('ERR_PUB_00001', 'Publication approval domain policy is unavailable');
        }
        return policy;
    },

    /** Rejects execution outside the explicitly selected Staged authority. */
    assertSource: function (policy) {
        const role = CONFIG.get('runtimeRole') || {};
        const agent = SERVICE.DefaultModuleRegistrationAgentService;
        if (role.publication !== policy.sourcePublication || policy.sourcePublication !== 'STAGED' ||
            !agent?.getLocalModules?.().includes(policy.ownerModule) ||
            !agent.isOwningRegistration(agent.buildOwnershipEvidence(policy.ownerModule, {
                ...NODICS.getRawModule(policy.ownerModule), rawSchema: NODICS.getModule(policy.ownerModule)?.rawSchema
            }))) {
            throw new CLASSES.NodicsError('ERR_PUB_00002', 'Publication approval requires its configured Staged runtime');
        }
    },

    /** Uses the configured Process pin or resolves the unique Operational Workflow receiver. */
    target: function () {
        const target = ((CONFIG.get('publish') || {}).approvalWorkflow || {}).target || {};
        if (!target.connectionType || Object.hasOwn(target, 'runtimeRole') ||
            !target.targetAuthority || target.targetAuthority.publication !== 'OPERATIONAL' ||
            Object.keys(target.targetAuthority).some(key => !['publication', 'server', 'environment'].includes(key)) ||
            ['server', 'environment'].some(key => Object.hasOwn(target.targetAuthority, key) &&
                (typeof target.targetAuthority[key] !== 'string' || !target.targetAuthority[key].trim() || target.targetAuthority[key] !== target.targetAuthority[key].trim()))) {
            throw new CLASSES.NodicsError('ERR_PUB_00001', 'Publication Process authority is unavailable');
        }
        if (target.connectionName != null) {
            if (typeof target.connectionName !== 'string' || !target.connectionName.trim() ||
                target.connectionName !== target.connectionName.trim() ||
                ['default', 'options'].includes(target.connectionName))
                throw new CLASSES.NodicsError('ERR_PUB_00001', 'Publication Process connection is invalid');
            return target;
        }
        const peer = SERVICE.DefaultDeploymentModuleOwnershipService?.staticModuleReceiver?.(
            'workflow', target.targetAuthority);
        if (!peer)
            throw new CLASSES.NodicsError('ERR_PUB_00001', 'Publication Process authority is unavailable');
        return { ...target, connectionName: peer.connectionName, targetAuthority: {
            ...target.targetAuthority, server: peer.server, environment: peer.environment,
        } };
    },

    /** Reads an acknowledged Workflow reply before interpreting its signed-scope evidence. */
    processReply: function (response, ...codes) {
        return this.processPayload(response, codes, false);
    },

    /** Checks the expected Process reply shape before examining its original scoped evidence. */
    processPayload: function (response, codes, expectList) {
        const payload = confirmedModuleResponsePayload(response, 1);
        const status = response?.responseCode;
        if (!payload || Array.isArray(payload) !== expectList || payload === response || !codes.includes(response.code) ||
            (status !== undefined && !((typeof status === 'string' || Number.isInteger(status)) && /^2[0-9]{2}$/.test(status)))) {
            throw new CLASSES.NodicsError('ERR_PUB_00004', 'Process operation was not confirmed');
        }
        return payload;
    },

    /** Rejects missing or oversized identity values before transport or persistence. */
    requireText: function (value, label) {
        if (typeof value !== 'string' || !value.trim() || value !== value.trim() || value.length > 128) {
            throw new CLASSES.NodicsError('ERR_PUB_00000', 'Publication approval ' + label + ' is invalid');
        }
        return value;
    },

    /** Captures only the stored candidate's authenticated native requester before the pending CAS. */
    approvalEvidence: async function (publication, request) {
        if (this.policy(publication.domain).requesterBinding !== 'NATIVE_ACTOR') return {};
        const auth = request.authData || {};
        const requester = this.requireText(auth.loginId, 'requester');
        const actor = this.requireText(SERVICE.DefaultPublicationLifecycleService.getActor(request), 'actor');
        const native = this.administrativeScope(publication, request);
        if (auth.tokenType !== 'access' || auth.principalType !== 'human' || auth.isSystem ||
            auth.tenant !== request.tenant || publication.requestedBy !== actor ||
            typeof auth.entCode !== 'string' || !auth.entCode ||
            (publication.tenantCode && publication.tenantCode !== request.tenant) ||
            (publication.enterpriseCode && publication.enterpriseCode !== (native?.enterpriseCode || auth.entCode)) ||
            (publication.entCode && publication.entCode !== (native?.enterpriseCode || auth.entCode))) {
            throw new CLASSES.NodicsError('ERR_PUB_00002', 'Publication requires its authenticated native requester');
        }
        const policy = this.policy(publication.domain);
        const target = this.target();
        this.assertSource(policy);
        const headers = request.httpRequest && request.httpRequest.headers || {};
        const authorization = headers.authorization || headers.Authorization;
        if (typeof authorization !== 'string' || !/^Bearer \S+$/.test(authorization)) {
            throw new CLASSES.NodicsError('ERR_PUB_00001', 'Publication requires its authenticated Process reader');
        }
        const read = suffix => SERVICE.DefaultModuleService.invokeModule({
            moduleName: 'workflow', connectionName: target.connectionName,
            connectionType: target.connectionType, targetAuthority: { ...target.targetAuthority },
            local: false, tenant: request.tenant, followRedirects: false, secureTransport: { required: true },
            header: { Authorization: authorization, tenant: request.tenant, 'x-enterprise-code': auth.entCode },
            methodName: 'GET', apiName: '/definitions/' + encodeURIComponent(policy.definitionCode) + suffix,
            timeoutMs: target.timeoutMs, maxAttempts: 1,
            responseSelector: response => this.processPayload(response, ['SUC_PROCESS_00000'], suffix === '/versions')
        });
        const definition = await read('');
        const versions = await read('/versions');
        const selected = Array.isArray(versions) && versions.length <= 100 ? versions.filter(version =>
            version.definitionCode === policy.definitionCode && version.version === (definition && definition.currentVersion)) : [];
        const candidate = selected.length === 1 && selected[0];
        const nodes = candidate && candidate.graph && candidate.graph.nodes;
        const review = Array.isArray(nodes) && nodes.length <= 100 ? nodes.filter(node => node.code === policy.reviewNodeCode) : [];
        const actorPolicy = candidate && candidate.policy && candidate.policy.actorPolicy;
        const decision = review.length === 1 && review[0].policy && review[0].policy.decisionContract;
        const expectedActor = { permission: policy.reviewPermission, enterpriseContextField: 'enterpriseCode', requesterContextField: 'requestedBy' };
        const keys = ['contractVersion', 'kind', 'approveLabel', 'rejectLabel', 'reasonLabel', 'rejectionReasonRequired', 'maximumReasonLength'];
        if (!definition || definition.code !== policy.definitionCode || definition.ownerModule !== policy.ownerModule ||
            definition.active !== true || definition.status !== 'PUBLISHED' ||
            !Number.isSafeInteger(definition.currentVersion) || definition.currentVersion < 1 ||
            !candidate || candidate.active !== true || candidate.status !== 'PUBLISHED' ||
            !policy.reviewPermission || !policy.reviewNodeCode ||
            !require('node:util').isDeepStrictEqual(actorPolicy, expectedActor) ||
            !decision || Object.keys(decision).length !== keys.length || Object.keys(decision).some(key => !keys.includes(key)) ||
            decision.contractVersion !== 1 || decision.kind !== 'APPROVAL' ||
            decision.rejectionReasonRequired !== true || decision.maximumReasonLength !== 1000 ||
            ['approveLabel', 'rejectLabel', 'reasonLabel'].some(key => typeof decision[key] !== 'string' || !decision[key].trim() || decision[key].length > 200) ||
            (review[0].policy.actorPolicy !== undefined && !require('node:util').isDeepStrictEqual(review[0].policy.actorPolicy, actorPolicy))) {
            throw new CLASSES.NodicsError('ERR_PUB_00004', 'Publication requires its published requester-bound decision candidate');
        }
        const fresh = await read('');
        if (!fresh || fresh.code !== definition.code || fresh.ownerModule !== definition.ownerModule ||
            fresh.status !== 'PUBLISHED' || fresh.active !== true || fresh.currentVersion !== definition.currentVersion) {
            throw new CLASSES.NodicsError('ERR_PUB_00004', 'Publication Process candidate changed during inspection');
        }
        return { requesterBinding: 'NATIVE_ACTOR', requestedBy: requester, requestedActor: actor,
            workflowVersion: candidate.version };
    },

    /** Reads the exact pending-revision journal marker; legacy instances keep their original context. */
    requesterEvidence: function (publication) {
        const journal = publication.auditTrail || [];
        if (!Array.isArray(journal) || journal.length > 10000) {
            throw new CLASSES.NodicsError('ERR_PUB_00004', 'Publication requester journal exceeds its boundary');
        }
        const entries = journal.filter(entry => entry &&
            entry.toState === 'PENDING_APPROVAL' && entry.revision === publication.revision);
        if (entries.length > 1) throw new CLASSES.NodicsError('ERR_PUB_00004', 'Publication requester journal is ambiguous');
        const proof = entries[0] && entries[0].details && entries[0].details.workflow;
        if (!proof || proof.requesterBinding === undefined) return undefined;
        if (proof.requesterBinding !== 'NATIVE_ACTOR' ||
            proof.instanceCode !== publication.workflowRef || proof.requestedActor !== publication.requestedBy) {
            throw new CLASSES.NodicsError('ERR_PUB_00004', 'Publication requester journal does not match');
        }
        if (!Number.isSafeInteger(proof.workflowVersion) || proof.workflowVersion < 1) {
            throw new CLASSES.NodicsError('ERR_PUB_00004', 'Publication Process version journal is invalid');
        }
        return { requestedBy: this.requireText(proof.requestedBy, 'requester'), workflowVersion: proof.workflowVersion };
    },

    /** Derives a stable reference for the pending revision, including its immutable source and domain. */
    reference: function (publication) {
        const policy = this.policy(publication.domain);
        const values = ['code', 'domain', 'rootType', 'rootCode', 'sourceVersion', 'correlationId']
            .map(key => this.requireText(publication[key], key));
        if (!Number.isSafeInteger(publication.revision) || publication.revision < 1) {
            throw new CLASSES.NodicsError('ERR_PUB_00004', 'Publication approval revision is invalid');
        }
        return 'publicationApproval-' + require('node:crypto').createHash('sha256')
            .update(JSON.stringify([policy.definitionCode, policy.actionKey, ...values, publication.revision]))
            .digest('hex');
    },

    /** Opens the receiving publisher's exact tenant approval and returns a request-bound recheck. */
    openRuntimeEnterprise: async function (request, enterpriseCode) {
        if (typeof enterpriseCode !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,191}$/.test(enterpriseCode)) {
            throw new CLASSES.NodicsError('ERR_PUB_00004', 'Publication business enterprise is invalid');
        }
        const auth = structuredClone(request.authData || {});
        const tenant = request.tenant;
        const fail = () => { throw new CLASSES.NodicsError('ERR_PUB_00004', 'Publication business enterprise is not selected for this deployment'); };
        const selection = () => CONFIG.get('publish', tenant)?.approvalWorkflow?.runtimeEnterpriseScope?.enabled;
        const enabled = selection();
        if (!tenant || auth.tenant !== tenant) fail();
        let approval;
        const owner = SERVICE.DefaultRuntimeReceiverApprovalService;
        if (enterpriseCode !== auth.entCode) {
            if (auth.tokenType !== 'service' || auth.principalType !== 'service' || auth.isSystem ||
                !auth.runtimeScope || (enabled !== undefined && enabled !== true) ||
                !owner?.open || !owner?.assertCurrent) fail();
            approval = await owner.open(request, 'publish', 'runtimeEnterprises', { requireAdopted: enabled !== true });
            const entries = approval?.entries;
            if (!Array.isArray(entries) || entries.length > 100 || new Set(entries).size !== entries.length ||
                entries.some(code => typeof code !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,191}$/.test(code)) ||
                !entries.includes(enterpriseCode)) fail();
        }
        const assertCurrent = async () => {
            if (approval) {
                if (selection() !== enabled || SERVICE.DefaultRuntimeReceiverApprovalService !== owner) fail();
                if (await owner.assertCurrent(approval, request, 'publish', 'runtimeEnterprises') !== true) fail();
                if (selection() !== enabled || SERVICE.DefaultRuntimeReceiverApprovalService !== owner) fail();
            }
            if (request.tenant !== tenant || !equal(request.authData, auth)) fail();
        };
        await assertCurrent();
        runtimeEnterpriseProofs.set(assertCurrent, { tenant, enterpriseCode, auth });
        return assertCurrent;
    },

    /** Builds bounded context from stored source and human scope, or a previously claimed private callback scope. */
    context: function (publication, request, claimedEnterprise, assertRuntimeEnterprise) {
        const policy = this.policy(publication.domain);
        const auth = request.authData || {};
        const tenant = this.requireText(request.tenant, 'tenant');
        if (claimedEnterprise !== undefined) {
            const proof = runtimeEnterpriseProofs.get(assertRuntimeEnterprise);
            if (auth.isSystem !== true || !proof || proof.tenant !== tenant || proof.enterpriseCode !== claimedEnterprise ||
                ['entCode', 'tenant', 'serviceId', 'runtimeInstanceId', 'runtimeScope'].some(
                    key => !equal(auth[key], proof.auth[key]))) {
                throw new CLASSES.NodicsError('ERR_PUB_00004', 'Claimed enterprise requires private owner persistence');
            }
        }
        const native = claimedEnterprise === undefined ? this.administrativeScope(publication, request) : undefined;
        const enterprise = claimedEnterprise === undefined
            ? this.requireText(native?.enterpriseCode || auth.entCode || auth.enterpriseCode, 'enterprise')
            : claimedEnterprise;
        if ((auth.tenant && auth.tenant !== tenant) ||
            (auth.entCode && auth.enterpriseCode && auth.entCode !== auth.enterpriseCode) ||
            (publication.tenantCode && publication.tenantCode !== tenant) ||
            (publication.enterpriseCode && publication.enterpriseCode !== enterprise) ||
            (publication.entCode && publication.entCode !== enterprise)) {
            throw new CLASSES.NodicsError('ERR_PUB_00000', 'Publication approval scope does not match');
        }
        const reference = this.reference(publication);
        if (publication.workflowRef !== reference) {
            throw new CLASSES.NodicsError('ERR_PUB_00004', 'Publication approval workflow reference does not match');
        }
        const context = {
            ownerModule: policy.ownerModule, domain: publication.domain,
            definitionCode: policy.definitionCode, actionKey: policy.actionKey,
            publicationCode: publication.code, publicationRevision: publication.revision,
            rootType: publication.rootType, rootCode: publication.rootCode,
            sourceVersion: publication.sourceVersion, workflowRef: reference,
            tenantCode: tenant, enterpriseCode: enterprise, correlationId: publication.correlationId,
        };
        const requester = this.requesterEvidence(publication);
        if (requester !== undefined) Object.assign(context, requester);
        return context;
    },

    /** Starts the configured definition through the existing human-authorized Process API. */
    requestApproval: async function (publication, request) {
        const policy = this.policy(publication.domain);
        this.assertSource(policy);
        if (publication.state !== 'PENDING_APPROVAL') {
            throw new CLASSES.NodicsError('ERR_PUB_00005', 'Publication is not pending approval');
        }
        const context = this.context(publication, request);
        if (policy.requesterBinding === 'NATIVE_ACTOR') {
            const auth = request.authData || {};
            if (auth.tokenType !== 'access' || auth.principalType !== 'human' || auth.isSystem ||
                auth.tenant !== request.tenant || context.requestedBy !== auth.loginId ||
                publication.requestedBy !== SERVICE.DefaultPublicationLifecycleService.getActor(request) ||
                !Number.isSafeInteger(context.workflowVersion)) {
                throw new CLASSES.NodicsError('ERR_PUB_00004', 'Publication requires a newly governed requester-bound approval cycle');
            }
        }
        const target = this.target();
        const headers = request.httpRequest && request.httpRequest.headers || {};
        const authorization = headers.authorization || headers.Authorization;
        if (typeof authorization !== 'string' || !/^Bearer \S+$/.test(authorization)) {
            throw new CLASSES.NodicsError('ERR_PUB_00001', 'Publication approval requires the authenticated Process starter');
        }
        const result = await SERVICE.DefaultModuleService.invokeModule({
            moduleName: 'workflow', connectionName: target.connectionName,
            connectionType: target.connectionType, targetAuthority: { ...target.targetAuthority },
            local: false, tenant: request.tenant, followRedirects: false, secureTransport: { required: true },
            header: { Authorization: authorization, tenant: request.tenant, 'x-enterprise-code': request.authData.entCode || request.authData.enterpriseCode },
            methodName: 'POST', apiName: '/instances', timeoutMs: target.timeoutMs,
            // Process owns replay through the exact instance identity and start fingerprint.
            // A transport key would opt into its separate, deployment-gated command receipts.
            maxAttempts: 1,
            requestBody: { definitionCode: policy.definitionCode, instanceCode: context.workflowRef,
                ...(context.workflowVersion === undefined ? {} : { version: context.workflowVersion }),
                name: 'Publication review: ' + publication.code, context },
            responseSelector: response => this.processReply(response, 'SUC_PROCESS_00007', 'SUC_PROCESS_00000'),
        });
        const instance = result && result.instance;
        if (!instance || instance.code !== context.workflowRef || instance.definitionCode !== policy.definitionCode ||
            !Number.isSafeInteger(instance.version) || instance.version < 1 ||
            (context.workflowVersion !== undefined && instance.version !== context.workflowVersion) ||
            Object.keys(context).some(key => !instance.context || instance.context[key] !== context[key])) {
            throw new CLASSES.NodicsError('ERR_PUB_00004', 'Process approval instance identity does not match');
        }
        return result;
    },
};
