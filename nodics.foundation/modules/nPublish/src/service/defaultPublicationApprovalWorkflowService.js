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
    /** Selects the owner's employee graph without changing the signed domain, callback or source publication. */
    nativeReviewPolicy: function (domain) {
        if (!domain || !Object.hasOwn(domain, 'employeeReview')) return domain;
        const review = domain.employeeReview;
        const fields = ['definitionCode', 'reviewNodeCode', 'reviewPermission'];
        if (domain.requesterBinding !== undefined || !review || typeof review !== 'object' || Array.isArray(review) ||
            Object.keys(review).length !== fields.length || fields.some(field => !Object.hasOwn(review, field) ||
                typeof review[field] !== 'string' || !/^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(review[field])) ||
            review.definitionCode === domain.definitionCode)
            throw new CLASSES.NodicsError('ERR_PUB_00001', 'Employee publication review declaration is invalid');
        return { ...domain, ...review, requesterBinding: 'NATIVE_ACTOR' };
    },

    /** Complete a selected domain only from the same Staged capability and its completed-task callback. */
    selectedDomain: function (code, configured) {
        if (!configured || ['ownerModule', 'actionKey', 'sourcePublication'].every(key => Object.hasOwn(configured, key)))
            return configured;
        const graph = typeof SERVICE !== 'undefined' && SERVICE.DefaultDeploymentModuleOwnershipService;
        if (!graph?.readSelectedModuleProperty || !graph.selectedModuleMetadata?.('kind', 'STAGED')
            .some(row => row.moduleName === code && row.value === 'capability')) return undefined;
        const read = parts => graph.readSelectedModuleProperty(code, parts, 'STAGED', { optionalProperty: true });
        return this.completeDomain(code, configured, read);
    },

    /** Complete a selected capability from its own domain and completed-task action, even before startup. */
    completeDomain: function (code, configured, read) {
        const domains = read(['publish', 'approvalWorkflow', 'domains']);
        const key = code + '.applyPublicationDecision';
        const actions = read(['process', 'actionAdapters', 'definitions']);
        const action = actions && Object.hasOwn(actions, key) && actions[key];
        const remote = action?.remote;
        if (!domains || !Object.hasOwn(domains, code) || !domains[code]?.definitionCode ||
            !remote || remote.requiresCompletedTask !== true || remote.governedOnly === true ||
            remote.targetAuthority?.publication !== 'STAGED' || remote.apiName !== '/workflow/actions/applyPublicationDecision' ||
            (action.moduleName !== undefined && action.moduleName !== code) ||
            (action.operation !== undefined && action.operation !== 'applyPublicationDecision') ||
            (remote.moduleName !== undefined && remote.moduleName !== code)) return undefined;
        const policy = { ownerModule: code, actionKey: key, sourcePublication: remote.targetAuthority.publication, ...configured };
        if (policy.ownerModule !== code || policy.actionKey !== key || policy.sourcePublication !== 'STAGED') return undefined;
        return policy;
    },

    /** Share the domain checks with first use without reading a live request or starting a workflow. */
    validDomain: function (policy) {
        if (!policy || !/^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(policy.definitionCode || '') ||
            !/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(policy.ownerModule || '') ||
            policy.actionKey !== policy.ownerModule + '.applyPublicationDecision' ||
            policy.sourcePublication !== 'STAGED' || Object.hasOwn(policy, 'sourceRuntimeRole')) return false;
        return policy.requesterBinding === undefined || (policy.requesterBinding === 'NATIVE_ACTOR' &&
            /^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(policy.reviewNodeCode || '') &&
            /^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(policy.reviewPermission || ''));
    },

    /** Resolves the explicit domain policy without falling back to another approval owner. */
    policy: function (domain, employee = false) {
        const settings = (CONFIG.get('publish') || {}).approvalWorkflow || {};
        const configured = this.selectedDomain(domain, (settings.domains || {})[domain]);
        const policy = employee ? this.nativeReviewPolicy(configured) : configured;
        if (!this.validDomain(policy)) {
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
        const auth = request.authData || {};
        const configured = this.policy(publication.domain);
        const split = configured.employeeReview !== undefined;
        if (split && auth.principalType !== 'human' &&
            (auth.principalType !== 'service' || auth.tokenType !== 'service' || auth.isSystem || auth.tenant !== request.tenant))
            throw new CLASSES.NodicsError('ERR_PUB_00002', 'Publication requires its authenticated employee or service');
        const policy = this.policy(publication.domain, split && auth.principalType === 'human');
        if (policy.requesterBinding !== 'NATIVE_ACTOR') return {};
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
            workflowVersion: candidate.version, ...(split ? { definitionCode: policy.definitionCode } : {}) };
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
        return { requestedBy: this.requireText(proof.requestedBy, 'requester'), workflowVersion: proof.workflowVersion,
            ...(proof.definitionCode === undefined ? {} : { definitionCode: this.requireText(proof.definitionCode, 'definition') }) };
    },

    /** Derives a stable reference for the pending revision, including its immutable source and domain. */
    reference: function (publication, admission) {
        const recorded = admission === undefined ? this.requesterEvidence(publication) : admission;
        const employee = recorded?.requesterBinding === 'NATIVE_ACTOR' || recorded?.workflowVersion !== undefined;
        const policy = this.policy(publication.domain, employee);
        if (employee && policy.employeeReview && recorded.definitionCode !== policy.definitionCode)
            throw new CLASSES.NodicsError('ERR_PUB_00004', 'The recorded employee publication definition does not match');
        return this.referenceForPolicy(publication, policy);
    },

    /** Computes the same pending-source reference from an owner declaration selected in its publication context. */
    referenceForPolicy: function (publication, policy) {
        const values = ['code', 'domain', 'rootType', 'rootCode', 'sourceVersion', 'correlationId']
            .map(key => this.requireText(publication[key], key));
        if (!Number.isSafeInteger(publication.revision) || publication.revision < 1) {
            throw new CLASSES.NodicsError('ERR_PUB_00004', 'Publication approval revision is invalid');
        }
        return 'publicationApproval-' + require('node:crypto').createHash('sha256')
            .update(JSON.stringify([policy.definitionCode, policy.actionKey, ...values, publication.revision]))
            .digest('hex');
    },

    /** Resolves one local source or delivery receiver without granting its callers any authority. */
    enterpriseReceiver: function () {
        const role = CONFIG.get('runtimeRole');
        const graph = SERVICE.DefaultDeploymentModuleOwnershipService;
        if (!role?.code || !graph?.runtimeTopology || !SERVICE.DefaultModuleService?.isLocalModuleActive?.('publish')) return;
        const matching = graph.runtimeTopology().filter(row => row.runtimeRole.code === role.code &&
            row.runtimeRole.publication === role.publication && row.modules.includes('publish') && !row.remoteModules.includes('publish'));
        if (new Set(matching.map(row => row.serverCode)).size !== 1 || matching[0].serverCode !== NODICS.getServerName()) return;
        const source = role.publication === 'STAGED' && Object.entries(CONFIG.get('publish')?.approvalWorkflow?.domains || {})
            .map(([code, policy]) => this.selectedDomain(code, policy))
            .some(domain => domain?.sourcePublication === role.publication && domain.ownerModule &&
                domain.actionKey === domain.ownerModule + '.applyPublicationDecision' &&
                SERVICE.DefaultModuleService.isLocalModuleActive(domain.ownerModule));
        if (source || SERVICE.DefaultPublicationDeliverySelectionService?.eligibleOwners?.().length) return role;
    },

    /** Only Profile determines placement. A list of eligible Enterprises is never a grant. */
    placedEnterprise: function (tenant, code) {
        return typeof code === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,191}$/.test(code) &&
            NODICS.getActiveEnterprises().includes(code) && NODICS.getTenantForEnterprise(code) === tenant;
    },

    /** Pins the current nAuth evidence and the independent control for one receiver and business Enterprise. */
    enterpriseDecision: async function (request, enterpriseCode, inspect = false) {
        const fail = () => { throw new CLASSES.NodicsError('ERR_PUB_00004', 'Publication business enterprise is not selected for this deployment'); };
        const tenant = request.tenant, auth = structuredClone(request.authData);
        const owner = SERVICE.DefaultRuntimeReceiverApprovalService;
        const selection = () => CONFIG.get('publish', tenant)?.approvalWorkflow?.runtimeEnterpriseScope?.enabled;
        const enabled = selection();
        if ((enabled !== undefined && enabled !== true) || !owner?.open || !owner.assertCurrent || !owner.operationControl) fail();
        const scope = [request, 'publish', 'runtimeEnterprises'];
        const target = { enterpriseCode };
        const control = await owner.operationControl(...scope, target);
        const requireAdopted = !inspect && control.enabled !== true;
        const proof = await owner.open(...scope, { requireAdopted });
        const entries = proof?.entries;
        if (!Array.isArray(entries) || entries.length > 100 || new Set(entries).size !== entries.length ||
            entries.some(code => typeof code !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,191}$/.test(code))) fail();
        const bounded = entries.length > 0 || enabled === true;
        if (bounded && !entries.includes(enterpriseCode)) fail();
        const admitted = control.enabled ?? bounded;
        if (!inspect && !admitted) fail();
        const verify = async () => {
            if (selection() !== enabled || SERVICE.DefaultRuntimeReceiverApprovalService !== owner ||
                await owner.assertCurrent(proof, ...scope) !== true ||
                !equal(control, await owner.operationControl(...scope, target)) ||
                selection() !== enabled || SERVICE.DefaultRuntimeReceiverApprovalService !== owner ||
                request.tenant !== tenant || !equal(request.authData, auth)) fail();
            if ((!bounded || inspect) && (!this.enterpriseReceiver() || !this.placedEnterprise(tenant, enterpriseCode))) fail();
        };
        await verify();
        return { admitted, control, verify };
    },

    /** Lists, inspects or changes only the signed administrator's current publication receiver. */
    manageEnterprise: async function (request, operation) {
        const owner = SERVICE.DefaultRuntimeReceiverApprovalService;
        const tenant = request.tenant, command = structuredClone(request.httpRequest?.body);
        const fail = () => { throw new CLASSES.NodicsError('ERR_PUB_00004', 'Publication delegation could not be confirmed'); };
        if (!['list', 'inspect', 'change'].includes(operation)) fail();
        // A lifecycle administrator can change only their own Enterprise with both duties.
        const authorize = () => owner.administration(request, 'publicationLifecycle', 'publish.lifecycle.withdraw',
            operation === 'change', { moduleName: 'publish', scopeCode: 'runtimeEnterprises' },
            { enterprise: 'publish.lifecycle.activate' });
        const access = authorize();
        const receiver = structuredClone(this.enterpriseReceiver());
        const verify = () => {
            if (!receiver || tenant !== request.tenant || owner !== SERVICE.DefaultRuntimeReceiverApprovalService ||
                !equal(command, request.httpRequest?.body) || !equal(access, authorize()) ||
                !equal(receiver, this.enterpriseReceiver())) fail();
        };
        verify();
        if (operation === 'list') {
            const enabled = CONFIG.get('publish', tenant)?.approvalWorkflow?.runtimeEnterpriseScope?.enabled;
            if (enabled !== true && enabled !== undefined) fail();
            const scope = [request, 'publish', 'runtimeEnterprises'];
            const proof = await owner.open(...scope);
            const eligible = () => NODICS.getActiveEnterprises().filter(code => owner.visibleEnterprise(access, code) &&
                (proof.entries.length || enabled === true ? proof.entries.includes(code) : true)).sort();
            const enterprises = eligible();
            if (await owner.assertCurrent(proof, ...scope) !== true ||
                enabled !== CONFIG.get('publish', tenant)?.approvalWorkflow?.runtimeEnterpriseScope?.enabled) fail();
            verify();
            if (!equal(enterprises, eligible())) fail();
            return enterprises;
        }
        const enterpriseCode = request.httpRequest?.params?.enterpriseCode;
        if (!this.placedEnterprise(tenant, enterpriseCode) || !owner.visibleEnterprise(access, enterpriseCode)) fail();
        const decision = await this.enterpriseDecision(request, enterpriseCode, true);
        const check = () => {
            verify();
            if (enterpriseCode !== request.httpRequest?.params?.enterpriseCode || !owner.visibleEnterprise(access, enterpriseCode)) fail();
        };
        check();
        let result = decision.control;
        if (operation === 'change') {
            if (!command || Object.keys(command).length !== 4 ||
                !['enabled', 'expectedCode', 'expectedRevision', 'reason'].every(key => Object.hasOwn(command, key)) ||
                command.expectedCode !== result.code || command.enabled === decision.admitted) fail();
            const { enabled, expectedRevision, reason } = command;
            result = await owner.changeOperationControl(request, 'publish', 'runtimeEnterprises', { enterpriseCode },
                { enabled, expectedRevision, reason }, async () => { await decision.verify(); check(); }, access);
            check();
            const saved = await this.enterpriseDecision(request, enterpriseCode, true);
            if (!equal(result, saved.control) || saved.admitted !== enabled) fail();
            check();
        }
        return { enterpriseCode, canChange: access.canChange, expectedCode: result.code, revision: result.revision, enabled: result.enabled ?? decision.admitted };
    },

    /** Keeps same-Enterprise requests independent of any standing service delegation. */
    openRuntimeEnterprise: async function (request, enterpriseCode) {
        if (typeof enterpriseCode !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,191}$/.test(enterpriseCode)) {
            throw new CLASSES.NodicsError('ERR_PUB_00004', 'Publication business enterprise is invalid');
        }
        const auth = structuredClone(request.authData || {});
        const tenant = request.tenant;
        const fail = () => { throw new CLASSES.NodicsError('ERR_PUB_00004', 'Publication business enterprise is not selected for this deployment'); };
        if (!tenant || auth.tenant !== tenant) fail();
        let decision;
        if (enterpriseCode !== auth.entCode) {
            if (!auth.entCode || auth.tokenType !== 'service' || auth.principalType !== 'service' || auth.isSystem || !auth.runtimeScope) fail();
            decision = await this.enterpriseDecision(request, enterpriseCode);
        }
        const assertCurrent = async () => {
            if (decision) await decision.verify();
            if (request.tenant !== tenant || !equal(request.authData, auth)) fail();
        };
        if (request.tenant !== tenant || !equal(request.authData, auth)) fail();
        runtimeEnterpriseProofs.set(assertCurrent, { tenant, enterpriseCode, auth });
        return assertCurrent;
    },

    /** Builds bounded context from stored source and human scope, or a previously claimed private callback scope. */
    context: function (publication, request, claimedEnterprise, assertRuntimeEnterprise) {
        const requester = this.requesterEvidence(publication);
        const policy = this.policy(publication.domain, !!requester);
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
        if (requester !== undefined) Object.assign(context, requester);
        return context;
    },

    /** Verify the current employee's single open review against the exact journaled publication. No task is claimed. */
    canReviewPublication: async function (publication, request) {
        const auth = request.authData, security = SERVICE.DefaultSecuredRequestPipelineService;
        if (publication.state !== 'PENDING_APPROVAL' || !publication.workflowRef || !auth?.loginId ||
            auth.principalType !== 'human' || auth.tokenType !== 'access' || auth.isSystem || auth.runtimeScope ||
            auth.accessRestriction || auth.tenant !== request.tenant || !auth.entCode ||
            !this.requesterEvidence(publication)) return false;
        const policy = this.policy(publication.domain, true);
        const grants = security.getGrantedPermissions(request);
        if (![policy.reviewPermission, 'process.backoffice.view', 'process.task.complete'].every(permission =>
            permission && security.isPermissionGranted(permission, grants))) return false;
        this.assertSource(policy);
        const context = this.context(publication, request);
        if (context.enterpriseCode !== auth.entCode || !Number.isSafeInteger(context.workflowVersion)) return false;
        const instanceCode = context.workflowRef;
        const modules = SERVICE.DefaultModuleService;
        let detail;
        if (modules.isLocalModuleActive('workflow')) {
            const reader = SERVICE.DefaultProcessCommandCapabilityService;
            if (await reader.routeAuthorization(request, 'getInstanceDetail') !== 'AUTHORIZED') return false;
            const reply = await SERVICE.DefaultProcessRuntimeLifecycleService.getInstanceDetail({
                tenant: request.tenant, authData: auth, instanceCode,
            });
            detail = this.processPayload(reply, ['SUC_PROCESS_00000'], false);
        } else {
            const target = this.target();
            if (!/^Bearer \S+$/.test(request.authorization || '')) return false;
            detail = await modules.invokeModule({
                moduleName: 'workflow', connectionName: target.connectionName, connectionType: target.connectionType,
                targetAuthority: { ...target.targetAuthority }, secureTransport: { required: true },
                local: false, followRedirects: false, tenant: request.tenant, timeoutMs: target.timeoutMs, maxAttempts: 1,
                methodName: 'GET', apiName: '/instances/' + encodeURIComponent(instanceCode) + '/detail',
                header: { Authorization: request.authorization, tenant: request.tenant, 'x-enterprise-code': auth.entCode },
                responseSelector: response => this.processPayload(response, ['SUC_PROCESS_00000'], false),
            });
        }
        const instance = detail?.instance;
        if (instance?.code !== instanceCode || instance.definitionCode !== policy.definitionCode ||
            instance.version !== context.workflowVersion || !['RUNNING', 'WAITING'].includes(instance.status) ||
            !Object.entries(context).every(([key, value]) => instance.context?.[key] === value) ||
            !Array.isArray(detail.tasks) || detail.tasks.length >= 100) return false;
        const tasks = detail.tasks.filter(task => task.instanceCode === instanceCode && task.nodeCode === policy.reviewNodeCode &&
            ['OPEN', 'CLAIMED', 'ESCALATED'].includes(task.status));
        const task = tasks[0], subject = task?.reviewContext;
        return tasks.length === 1 && !!task.code && task.reviewerEligibility?.eligible === true &&
            (!task.assignee || task.assignee === auth.loginId) && (task.status !== 'CLAIMED' || task.assignee === auth.loginId) &&
            subject?.contractVersion === 1 && subject.owner === policy.ownerModule &&
            subject.publicationCode === publication.code && subject.sourceVersion === publication.sourceVersion &&
            subject.rootType === publication.rootType && subject.rootCode === publication.rootCode;
    },

    /** Starts the configured definition through the existing human-authorized Process API. */
    requestApproval: async function (publication, request) {
        const policy = this.policy(publication.domain, !!this.requesterEvidence(publication));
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
