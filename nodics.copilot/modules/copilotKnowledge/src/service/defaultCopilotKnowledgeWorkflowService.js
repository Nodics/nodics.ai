/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const { isDeepStrictEqual } = require('node:util');
const ownerModule = 'copilotKnowledge';
const groupSelections = new WeakSet();
const claimedIngestions = new WeakMap();
const approvalScope = 'workflowSourceRefresh';
const managePermission = 'copilot.knowledge.source.manage';

/** @module copilotKnowledge/service/DefaultCopilotKnowledgeWorkflowService
 * @description Performs one approved source refresh behind an existing Process single-use remote action; Process/Cronjob retain schedules, claims, history and recovery.
 * @layer service @owner copilotKnowledge
 * @override Preserve runtime identity, published definition selection, exact source fingerprint, service source authorization and no blind retry.
 */
const { confirmedModuleResponsePayload } = require('../../../../../nodics.foundation/modules/nService/src/utils/utils');

const refreshDefinition = 'knowledgeSourceRefresh';
module.exports = {
    /** Raises a safe failure without returning provider or claim payloads. @returns {never} Throws. */
    fail: function () {
        throw new CLASSES.NodicsError('ERR_CPK_00017');
    },
    /** Bind source consent to the administrator's Enterprise and one explicit workflow version. */
    reviewSourceRefresh: async function (request, scope, sourceCode, version) {
        if (scope !== approvalScope || !Number.isSafeInteger(version) || version < 1) this.fail();
        const definitions = SERVICE.DefaultCopilotKnowledgeDefinitionService;
        const { enterpriseCode } = await definitions.scope(request, managePermission);
        const configuration = await definitions.migratedConfiguration(request, CONFIG.get('copilot', request.tenant));
        const runtime = SERVICE.DefaultCopilotKnowledgeRuntimeService;
        const context = runtime.securityContext(request, configuration);
        const matches = runtime.registry(configuration).sources.filter(item => item.enabled && item.code === sourceCode);
        if (matches.length !== 1 || context.enterprise !== enterpriseCode || context.tenant !== request.tenant) this.fail();
        const definitionCode = refreshDefinition;
        const target = this.processTarget(configuration.knowledge?.workflowRefresh?.actionAuthority, ownerModule);
        const placement = SERVICE.DefaultDeploymentModuleOwnershipService.runtimeTopology().filter(item =>
            item.projectCode === NODICS.getEnvironmentName() && item.environmentCode === NODICS.getSelectedEnvironmentName() &&
            item.serverCode === target.authority?.server && item.runtimeRole?.publication === target.publication &&
            item.modules.includes('workflow') && !item.remoteModules.includes('workflow'));
        if (placement.length !== 1) this.fail();
        const { serverCode, instanceCode } = placement[0];
        const entry = { enterpriseCode, serverCode, instanceCode, definitionCode, version, sourceCode };
        this.ownedAssignments({ entries: [entry] }, { runtimeScope: placement[0] }, context);
        const expectedPolicyDigest = matches[0].sourcePolicyDigest;
        this.source({ instance: { definitionCode, version, context: { sourceCode, expectedPolicyDigest } } },
            context, configuration, ownerModule, [entry]);
        return { entry, evidence: expectedPolicyDigest };
    },
    /** Keeps historical API definitions on their original attempt key. */
    actionModule: function (definitionCode) {
        return definitionCode === refreshDefinition ? 'copilotKnowledge' : 'copilotApi';
    },
    /** Resolves the Process owner for a Knowledge-owned action using standard deployment metadata. */
    processTarget: function (target, moduleName) {
        if (target?.publication !== 'OPERATIONAL' ||
            !Number.isSafeInteger(target.timeoutMs) || target.timeoutMs < 1 || target.timeoutMs > 30000)
            this.fail();
        const authority = { publication: target.publication };
        if (target.connectionName == null && moduleName === 'copilotKnowledge') {
            const owner = SERVICE.DefaultDeploymentModuleOwnershipService?.staticModuleReceiver('workflow', authority);
            if (!owner) this.fail();
            return {
                publication: target.publication, connectionName: owner.connectionName, timeoutMs: target.timeoutMs,
                authority: { ...authority, server: owner.server, environment: owner.environment },
                sourceModule: moduleName,
            };
        }
        if (!/^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(target.connectionName || '') ||
            target.connectionName === 'default' || (moduleName === 'copilotKnowledge' && target.connectionName === 'options'))
            this.fail();
        return moduleName === 'copilotKnowledge' ? { ...target, authority, sourceModule: moduleName } : { ...target };
    },
    /** Pins a Knowledge claim to the signed Process instance that owns the selected Workflow connection. */
    ownedProcessTarget: function (request, target) {
        const credentials = SERVICE.DefaultServiceTokenService;
        const auth = credentials.requireRuntimePrincipal(request, 'workflow');
        const { projectCode, environmentCode, serverCode, instanceCode, assignmentCode } = auth.runtimeScope;
        const topology = SERVICE.DefaultDeploymentModuleOwnershipService;
        const authority = { publication: target.authority.publication, server: serverCode, environment: environmentCode };
        const owner = topology?.staticModuleReceiver('workflow', authority, { connectionName: target.connectionName });
        const placements = topology?.runtimeTopology?.() || [];
        const exact = placements.filter(placement =>
            placement.projectCode === projectCode && placement.environmentCode === environmentCode &&
            placement.serverCode === serverCode && placement.instanceCode === instanceCode &&
            placement.modules?.includes('workflow') && !placement.remoteModules?.includes('workflow'));
        if (!owner || owner.projectCode !== projectCode || owner.server !== serverCode ||
            owner.environment !== environmentCode || owner.connectionName !== target.connectionName ||
            (target.authority.server !== undefined && target.authority.server !== serverCode) ||
            (target.authority.environment !== undefined && target.authority.environment !== environmentCode) ||
            exact.length !== 1 || assignmentCode !== credentials.runtimeDeploymentGrantCode(environmentCode, serverCode))
            this.fail();
        return { ...target, authority };
    },
    /** Validates source intent plus inert Process/Cron provenance; transport metadata never grants source authority. @param {Object} input Persisted Process context. @param {Object} context Verified scope. @returns {void} Throws for arbitrary fields or foreign schedule metadata. */
    validateContext: function (input, context) {
        const metadata = [
            'triggerCode',
            'cronJobCode',
            'correlationId',
            'source',
            'cronJobTenant',
            'scheduledExpression',
            'firedAt',
        ];
        if (
            !input ||
            typeof input !== 'object' ||
            Array.isArray(input) ||
            Object.keys(input).some(
                (key) =>
                    ![
                        'sourceCode',
                        'expectedPolicyDigest',
                        ...metadata,
                    ].includes(key),
            ) ||
            typeof input.sourceCode !== 'string' ||
            !/^[a-f0-9]{64}$/.test(input.expectedPolicyDigest || '') ||
            metadata.some(
                (key) =>
                    input[key] !== undefined &&
                    (typeof input[key] !== 'string' ||
                        !input[key].trim() ||
                        input[key].length > 256),
            ) ||
            (input.source !== undefined && input.source !== 'cronjob') ||
            (input.cronJobTenant !== undefined &&
                input.cronJobTenant !== context.tenant) ||
            (input.firedAt !== undefined &&
                !Number.isFinite(Date.parse(input.firedAt)))
        )
            this.fail();
    },
    /** Derives source authority exclusively from a router-verified workflow runtime. @param {Object} request Trusted callback. @returns {Object} Runtime principal and policy context. */
    identity: function (request, moduleName = 'copilotApi') {
        const auth = SERVICE.DefaultServiceTokenService.requireRuntimePrincipal(
            request,
            'workflow',
        );
        const context =
            SERVICE.DefaultCopilotPolicyService.normalizeSecurityContext(
                {
                    channel: 'SYSTEM',
                    principalType: 'SERVICE',
                    actor: auth.serviceId,
                    tenant: request.tenant,
                    enterprise: auth.entCode,
                    customerProject: auth.runtimeScope.projectCode,
                    environment: auth.runtimeScope.environmentCode,
                    permissions: auth.permissions,
                    roles: auth.roles,
                    groups: auth.groups,
                },
                CONFIG.get('copilot', request.tenant)?.policy,
            );
        const permission = moduleName === ownerModule
            ? CONFIG.get('authSecurity')?.internalToken?.routePermission
            : managePermission;
        if (!permission || !SERVICE.DefaultCopilotPolicyService.hasPermission(context, permission)) this.fail();
        return { auth, context };
    },
    /** Narrows the receiver's active approval to this signed Process instance and Enterprise. */
    ownedAssignments: function (proof, auth, context) {
        const code = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/;
        const fields = ['definitionCode', 'enterpriseCode', 'instanceCode', 'serverCode', 'sourceCode'];
        if (!Array.isArray(proof?.entries) || !proof.entries.length || proof.entries.length > 100 ||
            proof.entries.some(entry => !entry ||
                Object.keys(entry).sort().join(',') !== [...fields, 'version'].join(',') ||
                fields.some(key => typeof entry[key] !== 'string' || !code.test(entry[key])) ||
                this.actionModule(entry.definitionCode) !== ownerModule ||
                !Number.isSafeInteger(entry.version) || entry.version < 1)) this.fail();
        const assignments = proof.entries.filter(entry => entry.enterpriseCode === context.enterprise &&
            entry.serverCode === auth.runtimeScope.serverCode && entry.instanceCode === auth.runtimeScope.instanceCode);
        if (!assignments.length) this.fail();
        return assignments;
    },
    /** Group selection is confined to the exact source evaluation, without changing the actor's permissions. */
    selectingAssignedSource: function (context) {
        return groupSelections.has(context);
    },
    /** Consume a single claimed input by object identity. Copied fields cannot create a duty. */
    consumeClaimedIngestion: function (input) {
        const digest = claimedIngestions.get(input);
        claimedIngestions.delete(input);
        return digest;
    },
    /** Validates approved source/definition scope and fresh source visibility, independently of Process start permission. @param {Object} execution Claimed authoritative execution. @param {Object} context Verified service context. @returns {Object} Current source. */
    source: function (execution, context, configuration = CONFIG.get('copilot', context.tenant) || {}, moduleName = 'copilotApi', ownerAssignments) {
        const settings = configuration.knowledge?.workflowRefresh;
        const instance = execution?.instance;
        const input = instance?.context;
        const assignments = moduleName === ownerModule ? ownerAssignments : settings?.assignments;
        if (
            (moduleName === 'copilotApi' && (configuration.api?.enabled !== true || settings?.enabled !== true)) ||
            this.actionModule(instance?.definitionCode) !== moduleName ||
            !require('../utils/utils').hasRefreshEntries(assignments) ||
            !input
        )
            this.fail();
        this.validateContext(input, context);
        const matches = assignments.filter(
            (item) =>
                (moduleName === ownerModule || (item.tenantCode === context.tenant &&
                    item.enterpriseCode === context.enterprise &&
                    item.projectCode === context.customerProject &&
                    item.environmentCode === context.environment)) &&
                item.definitionCode === instance.definitionCode &&
                item.version === instance.version &&
                item.sourceCode === input.sourceCode,
        );
        if (
            matches.length !== 1 ||
            !Number.isSafeInteger(matches[0].version) ||
            matches[0].version < 1
        )
            this.fail();
        const runtime = SERVICE.DefaultCopilotKnowledgeRuntimeService;
        const registry = runtime.registry(configuration);
        const groups = configuration.knowledge.groups;
        let scope = registry;
        if (groups?.enabled === true) {
            if (moduleName === ownerModule) groupSelections.add(context);
            try {
                scope = SERVICE.DefaultCopilotKnowledgeGroupService.resolve(
                    registry, groups, context, SERVICE.DefaultCopilotPolicyService,
                    configuration.policy, undefined, true,
                ).registry;
            } finally {
                groupSelections.delete(context);
            }
        }
        const source = scope.sources.find(
            (item) => item.code === input.sourceCode && item.enabled,
        );
        if (
            !source ||
            ['DATABASE', 'EXTERNAL_LOG'].includes(source.sourceType) ||
            source.sourcePolicyDigest !== input.expectedPolicyDigest ||
            !SERVICE.DefaultCopilotPolicyService.decideSourceAccess(
                source,
                context,
                configuration.policy,
            ).allowed
        )
            this.fail();
        return source;
    },
    /** Executes the new owner action without requiring employee Copilot API activation. */
    refreshOwned: function (request) {
        return this.refresh(request, 'copilotKnowledge');
    },
    /** Claims one opaque published action and refreshes its exact source once; an uncertain claim or write never retries. @param {Object} request Verified runtime callback with two opaque handles. @returns {Promise<Object>} Minimized Process result. */
    refresh: async function (request, moduleName = 'copilotApi') {
        try {
            const owned = moduleName === ownerModule;
            if (!owned && moduleName !== 'copilotApi') this.fail();
            const { auth, context } = this.identity(request, moduleName);
            const input = request.body || {};
            const settings = CONFIG.get('copilot', request.tenant)?.knowledge?.workflowRefresh;
            if (
                (!owned && settings?.enabled !== true) ||
                Object.keys(input).length !== 2 ||
                Object.keys(input).some(
                    (key) => !['instanceCode', 'executionCode'].includes(key),
                ) ||
                typeof input.instanceCode !== 'string' ||
                !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,191}$/.test(
                    input.instanceCode,
                ) ||
                !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(
                    input.executionCode || '',
                )
            )
                this.fail();
            const qualifiedTarget = () => {
                const current = CONFIG.get('copilot', request.tenant)?.knowledge?.workflowRefresh;
                if (!owned && current?.enabled !== true) this.fail();
                const selected = this.processTarget(current?.actionAuthority, moduleName);
                return owned ? this.ownedProcessTarget(request, selected) : selected;
            };
            const target = qualifiedTarget();
            const grants = SERVICE.DefaultRuntimeReceiverApprovalService;
            const proof = owned && await grants.open(request, ownerModule, approvalScope);
            if (owned) {
                this.ownedAssignments(proof, auth, context);
                await grants.assertCurrent(proof, request, ownerModule, approvalScope);
            }
            const actionKey = moduleName + '.refreshKnowledge';
            const response = await SERVICE.DefaultModuleService.invokeModule({
                requireInternalAuth: true,
                moduleName: 'workflow',
                connectionName: target.connectionName,
                targetAuthority: target.authority || { publication: target.publication },
                secureTransport: { required: true }, followRedirects: false,
                local: false,
                tenant: request.tenant,
                header: { tenant: request.tenant },
                methodName: 'POST',
                apiName: require('../../../../../nodics.process/modules/workflow/src/utils/utils').workflowActionClaim()
                    .apiName.replace(':instanceCode', encodeURIComponent(input.instanceCode)),
                requestBody: {
                    executionCode: input.executionCode,
                    actionKey,
                    sourceRuntimeInstanceId: auth.runtimeInstanceId,
                },
                timeoutMs: target.timeoutMs,
                maxAttempts: 1,
            });
            if (
                response?.code !== 'SUC_PROCESS_00000' || !response.data ||
                confirmedModuleResponsePayload(response, 1) !== response.data ||
                response.data?.executionCode !== input.executionCode ||
                response.data?.attemptRecorded !== true ||
                response.data?.instance?.code !== input.instanceCode
            )
                this.fail();
            const execution = response.data;
            const sourceFor = async () => {
                const current = this.identity(request, moduleName);
                let assignments;
                if (owned) {
                    if (!isDeepStrictEqual(qualifiedTarget(), target)) this.fail();
                    await grants.assertCurrent(proof, request, ownerModule, approvalScope);
                    assignments = this.ownedAssignments(proof, current.auth, current.context);
                }
                const base = CONFIG.get('copilot', request.tenant) || {};
                const owner = SERVICE.DefaultCopilotKnowledgeDefinitionService;
                const configuration = owner ? await owner.migratedConfiguration(request, base) : base;
                return this.source(execution, current.context, configuration, moduleName, assignments);
            };
            const source = await sourceFor();
            const instruction = {
                sourceCode: source.code,
                indexTenant: context.tenant,
                indexVersion: source.version,
                securityContext: context,
                authData: request.authData,
                assertCurrent: async () => {
                    const current = await sourceFor();
                    if (current.code !== source.code || current.version !== source.version ||
                        current.sourcePolicyDigest !== source.sourcePolicyDigest) this.fail();
                },
            };
            if (owned) claimedIngestions.set(instruction, source.sourcePolicyDigest);
            let report;
            try {
                report = await SERVICE.DefaultCopilotKnowledgeRuntimeService.ingest(instruction);
            } finally {
                claimedIngestions.delete(instruction);
            }
            if (
                (await sourceFor()).sourcePolicyDigest !==
                    source.sourcePolicyDigest ||
                report.state !== 'PROJECTED' ||
                report.sourceCode !== source.code ||
                report.sourcePolicyDigest !== source.sourcePolicyDigest
            )
                this.fail();
            return {
                status: 'COMPLETED',
                adapter: actionKey,
                output: {
                    sourceCode: source.code,
                    sourceVersion: source.version,
                    sourcePolicyDigest: source.sourcePolicyDigest,
                    filesRead: report.filesRead,
                    filesAccepted: report.filesAccepted,
                    filesRejected: report.filesRejected,
                    chunksProjected: report.chunksProjected,
                },
            };
        } catch {
            this.fail();
        }
    },
};
