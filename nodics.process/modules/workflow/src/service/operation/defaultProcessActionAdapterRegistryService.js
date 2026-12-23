/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const { isDeepStrictEqual } = require('node:util');
const defaults = require('../../../config/properties').process.actionAdapters;

/**
 * @module nodics.process/modules/workflow/src/service/operation/defaultProcessActionAdapterRegistryService
 * @description Executes only explicitly allowed declarative ACTION node adapters; domain modules own business behavior and Process owns orchestration evidence.
 * @layer service
 * @owner workflow
 * @override Customer process overlays may register additional action adapters through configuration or by overriding this registry without allowing arbitrary executable graph content.
 */
module.exports = {
    /**
     * Resolves Process action-adapter configuration from merged Nodics
     * properties. The standard framework ships with a safe no-op adapter for
     * demos and tests only.
     *
     * @returns {Object} Effective action-adapter policy.
     */
    getPolicy: function () {
        return (CONFIG.get('process') || {}).actionAdapters || {};
    },

    /**
     * Creates a stable lookup key for a declarative action reference.
     *
     * @param {Object} action Declarative process action reference.
     * @returns {string} Adapter lookup key.
     */
    actionKey: function (action) {
        return String((action && action.moduleName) || '') + '.' + String((action && action.operation) || '');
    },

    /** Resolves authored owner selectors while keeping incoming action references and keys exact. */
    resolveConfiguredAction: function (action) {
        if (!action || typeof action !== 'object' || typeof NODICS === 'undefined' ||
            typeof NODICS.resolveConfigurationModuleName !== 'function') return action;
        const resolve = name => typeof name === 'string' ? NODICS.resolveConfigurationModuleName(name) : name;
        return { ...action, ...(Object.hasOwn(action, 'moduleName') && { moduleName: resolve(action.moduleName) }),
            ...(action.remote && typeof action.remote === 'object' && Object.hasOwn(action.remote, 'moduleName')
                ? { remote: { ...action.remote, moduleName: resolve(action.remote.moduleName) } } : {}) };
    },

    /**
     * Lists framework-allowed action declarations. Configuration may add
     * project/domain adapters, but unregistered actions remain blocked.
     *
     * @returns {Object[]} Allowed action declarations.
     */
    allowedActions: function (approvedKeys) {
        const policy = this.getPolicy();
        const actions = approvedKeys ?? (Array.isArray(policy.allowedActions)
            ? policy.allowedActions
            : defaults.allowedActions);
        return actions.map((action) => {
            const selected = this.resolveConfiguredAction(action);
            const key = typeof selected === 'string' ? selected : this.actionKey(selected);
            const definitions = policy.definitions || {};
            const owner = this.declaredOwnerAction(key);
            const definition = typeof selected !== 'string' ? selected : this.resolveConfiguredAction(
                Object.hasOwn(definitions, key) ? (owner?.remote
                    ? this.selectedAction(key, owner.moduleName, definitions[key]) : definitions[key])
                    : defaults.allowedActions.includes(key) ? structuredClone(defaults.definitions[key])
                        : owner === undefined ? undefined : this.ownerDefinition(key, owner));
            if (owner?.remote?.governedOnly === true || definition?.remote?.governedOnly === true) {
                throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Process action requires a governed receiver approval: ' + key);
            }
            if (typeof action === 'string' && (!definition || this.actionKey(definition) !== key)) {
                throw new CLASSES.NodicsError(
                    'ERR_PROCESS_00019',
                    'Process action definition is unavailable: ' + key,
                );
            }
            return definition;
        });
    },

    /** Validates explicit DMS owner publication and optional exact deployment pins; retired roles never route. */
    validRemoteAuthority: function (remote) {
        const authority = remote && remote.targetAuthority;
        return !!authority && typeof authority === 'object' && !Array.isArray(authority) &&
            !Object.hasOwn(remote, 'runtimeRole') &&
            ['STAGED', 'ONLINE', 'OPERATIONAL'].includes(authority.publication) &&
            Object.keys(authority).every(key => ['publication', 'server', 'environment'].includes(key)) &&
            ['server', 'environment'].every(key => !Object.hasOwn(authority, key) ||
                (typeof authority[key] === 'string' && !!authority[key].trim() && authority[key] === authority[key].trim()));
    },

    /** Resolves an admitted action's typed receiver. Intentional deployment connections remain authoritative. */
    resolveRemoteTarget: function (declaration, target = {}) {
        if (!target || typeof target !== 'object' || Array.isArray(target) ||
            !declaration?.moduleName || !this.validRemoteAuthority(declaration))
            throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Remote Process target is unavailable');
        const { connectionName } = target;
        const targetAuthority = { ...declaration.targetAuthority };
        if (connectionName != null) {
            if (typeof connectionName !== 'string' || !connectionName.trim() ||
                connectionName !== connectionName.trim() || ['default', 'options'].includes(connectionName))
                throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Remote Process connection is invalid');
            return { ...target, connectionName, targetAuthority };
        }
        const peer = SERVICE.DefaultDeploymentModuleOwnershipService?.staticModuleReceiver?.(
            declaration.moduleName, targetAuthority);
        if (!peer)
            throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Remote Process target is unavailable');
        return { ...target, connectionName: peer.connectionName,
            targetAuthority: { ...targetAuthority, server: peer.server, environment: peer.environment } };
    },

    /** Complete adapter identities only after verifying the action owner. */
    selectedAction: function (key, owner, action) {
        if (!action?.remote) return action;
        const match = /^([A-Za-z][A-Za-z0-9_-]*)\.([A-Za-z][A-Za-z0-9_]*)$/.exec(key);
        const declared = this.resolveConfiguredAction(action);
        const fail = () => new CLASSES.NodicsError('ERR_PROCESS_00019', 'Conflicting selected Process identity: ' + key);
        if (!match || match[1] !== owner || typeof declared.remote !== 'object' || Array.isArray(declared.remote)) throw fail();
        const result = { moduleName: owner, operation: match[2], ...declared,
            remote: { moduleName: owner, ...declared.remote } };
        if (result.moduleName !== owner || result.operation !== match[2] || result.remote.moduleName !== owner) throw fail();
        return result;
    },

    /**
     * Visit the active receiver's own actions without using the registration sequence as signed order.
     * @param {Function} read Installed owner property reader.
     * @param {Object[]} placements Unambiguous active receivers in the caller's deployment.
     * @param {Function} [receivers] Effective configuration of each replica.
     * @param {boolean|string} [claim] Reverse lookup for a claim consumer, optionally for one operation.
     * @returns {Object[]} Selected technical requests, with no actor or business grant.
     */
    reviewedRemoteTargets: function (read, placements, receivers, claim) {
        const result = [];
        for (const placement of placements) {
            const { moduleName, publication } = placement;
            const definitions = read(moduleName, ['process', 'actionAdapters', 'definitions'],
                { optionalProperty: true }) || {};
            for (const [key, source] of Object.entries(definitions)) {
                if (!key.startsWith(moduleName + '.') || !source ||
                    (source.enabled !== undefined && source.enabled !== true) ||
                    (typeof claim === 'string' && key !== moduleName + '.' + claim)) continue;
                const bridge = this.isCmsDecisionBridge(source);
                const review = source.remote?.requiresCompletedTask === true;
                const scheduled = source.requiresScheduledTrigger === true && !!source.remote;
                if (!bridge && !review && !scheduled) continue;
                const operation = key.slice(moduleName.length + 1);
                // Non-adapter reviews use their own route and exact claim checks.
                if (review && !['applyDecision', 'applyPublicationDecision'].includes(operation)) continue;
                // A subject-bound firing can consume a claim, never enroll a forward destination.
                if (scheduled && Object.hasOwn(source, 'scheduledSubjectPermission') &&
                    (!claim || typeof source.scheduledSubjectPermission !== 'string' ||
                        !source.scheduledSubjectPermission.trim())) continue;
                const action = this.ownerDefinition(key, this.selectedAction(key, moduleName, source));
                const target = action.remote || action.callbackTarget;
                const authority = target.targetAuthority.publication;
                if (action.moduleName !== moduleName ||
                    !['STAGED', 'OPERATIONAL'].includes(authority) || Object.keys(target.targetAuthority).length !== 1 ||
                    (scheduled && review) ||
                    (operation === 'applyPublicationDecision' && ((!bridge && !review) || authority !== 'STAGED')) ||
                    (operation === 'applyDecision' && (!review || target.reviewedOwnerRecord !== true)) ||
                    (action.remote && (target.governedOnly || target.target !== moduleName ||
                        target.apiName !== '/workflow/actions/' + action.operation)))
                    throw new Error('Changed reviewed Workflow target: ' + key);
                if (authority !== publication || !this.actionSelected(key, action, receivers?.(placement))) continue;
                const apiName = bridge ? require('../../utils/utils').cmsDecisionRequest().apiName : target.apiName;
                result.push({ name: moduleName, operation, publication, caller: 'workflow', apiName });
            }
        }
        const compare = (a, b) => a === b ? 0 : a < b ? -1 : 1;
        return result.sort((a, b) => compare(a.name, b.name) || compare(a.operation, b.operation));
    },

    /** A reviewed employee task can require a reverse claim after new starts close.
     * Check the declared action and every replica without enrolling a forward Process target.
     */
    consumesReviewClaim: function (read, placement, peers, operation, route) {
        const { moduleName, publication } = placement;
        const key = moduleName + '.' + operation;
        const definitions = read(moduleName, ['process', 'actionAdapters', 'definitions'], { optionalProperty: true });
        const source = definitions && Object.hasOwn(definitions, key) && definitions[key];
        if (!peers?.length || !source?.remote || source.enabled === false || route.operation !== operation) return false;
        const action = this.ownerDefinition(key, this.selectedAction(key, moduleName, source));
        const remote = action.remote;
        return remote.requiresCompletedTask === true && remote.reviewedOwnerRecord === true &&
            !remote.governedOnly && !action.requiresScheduledTrigger && remote.target === moduleName &&
            remote.apiName === route.key && remote.targetAuthority.publication === publication &&
            Object.keys(remote.targetAuthority).length === 1 && this.actionSelected(key, action, peers);
    },

    /** An effective layer can disable an owner action. It cannot substitute a different callback or trigger. */
    actionSelected: function (key, action, peers) {
        if (!peers) return true;
        return peers.length > 0 && peers.every(peer => {
            const selected = peer.read('process.actionAdapters.definitions')?.[key];
            if (!selected || (selected.enabled !== undefined && selected.enabled !== true)) return false;
            const effective = this.selectedAction(key, action.moduleName, selected);
            if (!isDeepStrictEqual({ ...effective, enabled: true }, { ...action, enabled: true }))
                throw new Error('Changed reviewed Workflow action: ' + key);
            return true;
        });
    },

    /** Visits declarations only on selected capability owners in their actual publication context. */
    selectedOwnerDeclarations: function (visit, requestedOwner) {
        const graph = typeof SERVICE !== 'undefined' && SERVICE.DefaultDeploymentModuleOwnershipService;
        if (!graph?.selectedModuleMetadata || !graph.readSelectedModuleProperty) return;
        const selected = new Map();
        for (const publication of ['OPERATIONAL', 'STAGED', 'ONLINE']) {
            for (const { moduleName, value: kind } of graph.selectedModuleMetadata('kind', publication)) {
                if (kind !== 'capability' || (requestedOwner && moduleName !== requestedOwner)) continue;
                const definitions = graph.readSelectedModuleProperty(moduleName,
                    ['process', 'actionAdapters', 'definitions'], publication, { optionalProperty: true });
                if (!definitions) continue;
                for (const [key, source] of Object.entries(definitions)) {
                    if (!key.startsWith(moduleName + '.') || (!source?.remote &&
                        !(publication === 'STAGED' && this.isCmsDecisionBridge(source)))) continue;
                    const declaration = this.selectedAction(key, moduleName, source);
                    const prior = selected.get(key);
                    if (prior && !isDeepStrictEqual(prior.declaration, declaration))
                        throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Ambiguous Process action declaration: ' + key);
                    if (prior) prior.publications.add(publication);
                    else selected.set(key, { declaration, publications: new Set([publication]) });
                }
            }
        }
        for (const [key, { declaration, publications }] of selected) visit(key, declaration, publications);
    },

    /** Reads the selected owner's existing operation through the configuration loader. */
    declaredOwnerAction: function (key) {
        const match = /^([A-Za-z][A-Za-z0-9_-]*)\.([A-Za-z][A-Za-z0-9_]*)$/.exec(key);
        if (!match) return undefined;
        let definition;
        this.selectedOwnerDeclarations((name, declared) => {
            if (name === key) definition = declared;
        }, match[1]);
        return definition;
    },

    /** Recognizes only the completed-task transport implemented by Process for the Staged CMS owner. */
    isCmsDecisionBridge: function (action) {
        return action?.moduleName === 'cms' && action.operation === 'applyPublicationDecision' &&
            action.requiresCompletedTask === true && action.remote === undefined &&
            action.service === 'DefaultProcessPublicationDecisionCallbackService' && action.method === 'applyPublicationDecision' &&
            action.callbackTarget?.targetAuthority?.publication === 'STAGED' && this.validRemoteAuthority(action.callbackTarget);
    },

    /** Resolves CMS-owned callback defaults and the existing optional Process transport override. */
    cmsDecisionTarget: function (action = this.declaredOwnerAction('cms.applyPublicationDecision')) {
        if (!this.isCmsDecisionBridge(action)) return undefined;
        const override = CONFIG.get('process')?.publicationDecisionCallback?.target;
        if (override !== undefined && (!override || typeof override !== 'object' || Array.isArray(override))) return undefined;
        const target = { ...action.callbackTarget, moduleName: action.moduleName, ...override };
        return target.moduleName === action.moduleName && target.targetAuthority?.publication === 'STAGED' &&
            this.validRemoteAuthority(target) ? target : undefined;
    },

    /** Lists inert technical choices for recipe discovery. Execution still requires the owner's approval. */
    availableDeployedActions: function () {
        const policy = this.getPolicy();
        if (policy.enabled === false) return [];
        const graph = SERVICE.DefaultDeploymentModuleOwnershipService;
        const actions = new Map();
        const definitions = policy.definitions || {};
        this.selectedOwnerDeclarations((key, declared, publications) => {
            const effective = Object.hasOwn(definitions, key)
                ? this.selectedAction(key, declared.moduleName, definitions[key]) : declared;
            if (this.isCmsDecisionBridge(declared)) {
                const target = this.cmsDecisionTarget(effective);
                if (target && publications.has('STAGED') && isDeepStrictEqual(effective, declared) &&
                    graph.staticModuleReceiver(declared.moduleName, target.targetAuthority, { connectionName: target.connectionName }) &&
                    typeof SERVICE[declared.service]?.[declared.method] === 'function') actions.set(key, effective);
                return;
            }
            if (declared.remote.governedOnly === true || !publications.has(declared.remote.targetAuthority?.publication)) return;
            if (!effective?.remote || effective.remote.governedOnly === true) return;
            const definition = this.ownerDefinition(key, effective);
            const target = definition.remote;
            const override = CONFIG.get('process')?.remoteActions?.targets?.[target.target];
            if (publications.has(target.targetAuthority.publication) &&
                graph.staticModuleReceiver(definition.moduleName, target.targetAuthority, { connectionName: override?.connectionName }))
                actions.set(key, definition);
        });
        // Explicit co-resident actions use their local registry implementations.
        const local = new Set(typeof NODICS !== 'undefined' && NODICS.getActiveModules?.() || []);
        for (const action of this.allowedActions()) {
            const key = this.actionKey(action);
            if (key === 'nodics.process.noop' || (!action.remote && local.has(action.moduleName) &&
                typeof SERVICE[action.service]?.[action.method] === 'function')) actions.set(key, action);
        }
        return [...actions.values()];
    },

    /** Validates a selected declaration as a remote operation owned by the named module. */
    ownerDefinition: function (key, definition = this.declaredOwnerAction(key)) {
        if (definition === undefined) return undefined;
        if (this.isCmsDecisionBridge(definition) && this.actionKey(definition) === key) return structuredClone(definition);
        definition = this.resolveConfiguredAction(definition);
        const [moduleName, operation] = key.split('.');
        if (!definition || definition.moduleName !== moduleName || definition.operation !== operation ||
            !definition.remote || definition.remote.moduleName !== moduleName ||
            typeof definition.remote.target !== 'string' || !definition.remote.target ||
            (definition.remote.callerModule !== undefined &&
                (definition.remote.governedOnly !== true || definition.remote.callerModule !== 'workflow')) ||
            !this.validRemoteAuthority(definition.remote) ||
            typeof definition.remote.apiName !== 'string' || !definition.remote.apiName.startsWith('/') ||
            definition.service || definition.method) {
            throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Owner remote action declaration is invalid: ' + key);
        }
        return structuredClone(definition);
    },

    /**
     * Finds the allowed adapter declaration for an ACTION node.
     *
     * @param {Object} action Declarative process action reference.
     * @returns {Object|undefined} Matching allowed adapter declaration.
     */
    findAllowedAction: function (action) {
        let actionKey = this.actionKey(action);
        return this.allowedActions().find((item) => this.actionKey(item) === actionKey);
    },

    /** Match the selected publication domain before separating original and employee review definitions. */
    selectedPublicationReview: function (candidate) {
        const remote = candidate.remote;
        if (remote?.governedOnly || remote?.requiresCompletedTask !== true ||
            remote.targetAuthority.publication !== 'STAGED' || remote.apiName !== '/workflow/actions/applyPublicationDecision') return undefined;
        const domains = SERVICE.DefaultDeploymentModuleOwnershipService.readSelectedModuleProperty(candidate.moduleName,
            ['publish', 'approvalWorkflow', 'domains'], 'STAGED', { optionalProperty: true }) || {};
        const publish = SERVICE.DefaultPublicationApprovalWorkflowService;
        const matches = Object.entries(domains).map(([code, source]) => {
            const domain = publish?.selectedDomain ? publish.selectedDomain(code, source) : source;
            return [code, domain?.employeeReview ? publish?.nativeReviewPolicy(domain) : domain, domain?.definitionCode];
        })
            .filter(([, domain]) => domain?.ownerModule === candidate.moduleName &&
            domain.sourcePublication === 'STAGED' && domain.requesterBinding === 'NATIVE_ACTOR' &&
            domain.actionKey === this.actionKey(candidate) && domain.definitionCode && domain.reviewNodeCode && domain.reviewPermission);
        if (matches.length !== 1) return undefined;
        const [domainCode, policy, originalCode] = matches[0];
        return { domainCode, policy, originalCode };
    },

    /** Preserve the native callback contract without exposing another review branch to it. */
    nativePublicationBinding: function (candidate) {
        const match = this.selectedPublicationReview(candidate);
        if (match) return { domainCode: match.domainCode, policy: match.policy };
    },

    /** Bind the selected Staged bridge to the same Init release used for first installation. */
    reviewBindings: function (action) {
        if (!this.isCmsDecisionBridge(action)) {
            return this.reviewDefinitionCodes(action).map(definitionCode => ({ definitionCode }));
        }
        if (!this.cmsDecisionTarget(action) || !isDeepStrictEqual(action, this.declaredOwnerAction(this.actionKey(action)))) return [];
        return [SERVICE.DefaultProcessPublicationApprovalService.approvalIdentity()];
    },

    /** Return only review identities named independently by this selected receiver's owner. */
    reviewDefinitionCodes: function (action) {
        const remote = action.remote;
        if (!remote || remote.governedOnly || remote.requiresCompletedTask !== true) return [];
        if (action.operation === 'applyPublicationDecision') {
            const match = this.selectedPublicationReview(action);
            return match ? [...new Set([match.originalCode, match.policy.definitionCode])] : [];
        }
        if (action.moduleName !== CONFIG.get('profileModuleName') || action.operation !== 'applyEmployeeApplicationDecision' ||
            remote.reviewedOwnerRecord !== true || remote.targetAuthority?.publication !== 'OPERATIONAL' ||
            !isDeepStrictEqual(action, this.declaredOwnerAction(this.actionKey(action)))) return [];
        const code = SERVICE.DefaultDeploymentModuleOwnershipService.readSelectedModuleProperty(action.moduleName,
            ['enterpriseManagement', 'applications', 'review', 'definitionCode'], 'OPERATIONAL', { optionalProperty: true });
        return code === undefined ? [] : [code];
    },

    /** Resolves a fixed local or native requester-bound Staged callback under the inherited action selection. */
    publicationDecisionAction: function (action, approval) {
        if (action?.operation !== 'applyPublicationDecision' || approval?.entries?.length !== 0 ||
            !isDeepStrictEqual(this.getPolicy().allowedActions ?? defaults.allowedActions, defaults.allowedActions)) return undefined;
        const key = this.actionKey(action);
        return this.availableDeployedActions().find(candidate => this.actionKey(candidate) === key &&
            (candidate.remote ? !!this.nativePublicationBinding(candidate)
                : this.isCmsDecisionBridge(candidate) && isDeepStrictEqual(candidate, this.declaredOwnerAction(key))));
    },

    /** Restores the completed decision and rechecks its signed reviewer against the native owner contract. */
    reviewedPublicationDecision: async function (request, execution, allowed) {
        const lifecycle = SERVICE.DefaultProcessRuntimeLifecycleService;
        const review = await lifecycle.completedDecisionExecution(request, execution);
        const { instance, version, context, completedTask, node } = review;
        const auth = request.authData || {};
        const key = this.actionKey(allowed);
        const refuse = () => { throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Publication decision is outside the signed reviewer scope'); };
        if (auth.tokenType !== 'access' || auth.principalType !== 'human' || auth.isSystem ||
            !request.tenant || auth.tenant !== request.tenant || context.tenantCode !== request.tenant ||
            !auth.entCode || context.enterpriseCode !== auth.entCode || !auth.loginId ||
            completedTask.completedBy !== auth.loginId || version.contributionOwner !== allowed.moduleName ||
            !/^[a-f0-9]{64}$/.test(version.contributionChecksum || '') || this.actionKey(node.action) !== key ||
            !context.publicationCode || !Number.isSafeInteger(context.publicationRevision) || context.publicationRevision < 1) return refuse();
        const task = lifecycle.findNode(version.graph, completedTask.nodeCode);
        const policy = lifecycle.policyOf(version, task);
        const actor = policy.actorPolicy;
        if (actor?.enterpriseContextField !== 'enterpriseCode' || actor.requesterContextField !== 'requestedBy') return refuse();
        if (allowed.remote) {
            const binding = this.nativePublicationBinding(allowed);
            const domain = binding?.policy;
            if (!domain || context.domain !== binding.domainCode || context.ownerModule !== domain.ownerModule ||
                context.actionKey !== key || context.definitionCode !== version.definitionCode ||
                domain.definitionCode !== version.definitionCode || context.workflowRef !== instance.code ||
                task.code !== domain.reviewNodeCode || actor.permission !== domain.reviewPermission ||
                context.workflowVersion !== version.version) return refuse();
            const reference = SERVICE.DefaultPublicationApprovalWorkflowService.referenceForPolicy({
                code: context.publicationCode, domain: context.domain, rootType: context.rootType, rootCode: context.rootCode,
                sourceVersion: context.sourceVersion, correlationId: context.correlationId, revision: context.publicationRevision,
            }, domain);
            if (reference !== instance.code) return refuse();
        } else if (!SERVICE.DefaultProcessPublicationApprovalService.matchesEmployeeDecision(version, instance, actor)) {
            return refuse();
        }
        lifecycle.assertTaskActor(request, instance, policy);
        return review;
    },

    /** Selects an owner-declared action whose receiver verifies the original business record after claiming a human decision. */
    businessDecisionAction: function (action, approval) {
        if (approval?.entries?.length !== 0 || !isDeepStrictEqual(this.getPolicy().allowedActions ?? defaults.allowedActions, defaults.allowedActions))
            return undefined;
        return this.declaredBusinessReview(action);
    },

    /** Discovers an owner review without granting execution of its callback. */
    declaredBusinessReview: function (action) {
        const key = this.actionKey(action);
        return this.availableDeployedActions().find(candidate => this.actionKey(candidate) === key &&
            candidate.remote?.requiresCompletedTask === true && candidate.remote.reviewedOwnerRecord === true &&
            candidate.remote.governedOnly !== true && isDeepStrictEqual(candidate, this.declaredOwnerAction(key)));
    },

    /** Validates the immutable Process definition against the original domain Init contribution. */
    verifyOwnerContribution: function (version, moduleName) {
        const fail = () => { throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Workflow owner contribution could not be verified'); };
        if (!this.matchesOwnerContribution(version, moduleName)) fail();
    },

    /** Distinguish a nonmatching definition from an unavailable owner during read-only discovery. */
    matchesOwnerContribution: function (version, moduleName) {
        if (version.contributionOwner !== moduleName || !/^[a-f0-9]{64}$/.test(version.checksum || '')) return false;
        const [owner, sectionCode] = String(version.contributionCode).split(':');
        if (owner !== moduleName || !sectionCode) return false;
        const source = SERVICE.DefaultDataReleaseService.discoverManifestRelease({ moduleName: owner, sectionCode }, 'init');
        if (!source || source.invalidManifest || source.dataType !== 'init' || !['DEFAULT', 'EXPLICIT'].includes(source.selectionPolicy) ||
            source.moduleName !== owner || source.owningDomain !== owner || source.installer !== 'PROCESS_DEFINITION' ||
            source.destinationRole !== 'PROCESS' || source.releaseCode !== version.contributionCode ||
            source.version !== version.contributionVersion || source.checksum !== version.contributionChecksum ||
            !/^[a-f0-9]{64}$/.test(source.checksum)) return false;
        const contribution = SERVICE.DefaultProcessDefinitionContributionService;
        const definition = contribution.contributionDefinitions(source).find(row => row.code === version.definitionCode);
        return Boolean(definition && contribution.sameExecution(version, definition));
    },

    /** Re-reads the completed predecessor and installed owner graph, then verifies the employee's original bearer and reviewer permission. */
    reviewedBusinessDecision: async function (request, execution, allowed) {
        const fail = () => { throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Original business review could not be verified'); };
        const lifecycle = SERVICE.DefaultProcessRuntimeLifecycleService;
        const review = await lifecycle.completedDecisionExecution(request, execution);
        const { instance, version, node, context, completedTask } = review;
        const proof = request.authToken;
        const authorization = request.httpRequest?.headers?.authorization;
        if (typeof proof !== 'string' || !proof || SERVICE.DefaultRequestHandlerPipelineService.getBearerToken(authorization) !== proof) return fail();
        const verified = await SERVICE.DefaultAuthorizationProviderService.authorizeToken({ authToken: proof });
        const employee = verified?.result;
        if (verified?.code !== 'SUC_SYS_00000' || !employee || !isDeepStrictEqual(employee, request.authData) ||
            employee.principalType !== 'human' || employee.tokenType !== 'access' || employee.isSystem || employee.runtimeScope ||
            !employee.loginId || employee.loginId !== completedTask.completedBy || !employee.tenant || employee.tenant !== request.tenant ||
            !employee.entCode || employee.entCode !== context.enterpriseCode || !context.requestedBy ||
            version.status !== 'PUBLISHED' || !/^[a-f0-9]{64}$/.test(version.checksum || '') || version.contributionOwner !== allowed.moduleName ||
            node.action.moduleName !== allowed.moduleName || node.action.operation !== allowed.operation) return fail();
        this.verifyOwnerContribution(version, allowed.moduleName);
        const task = lifecycle.findNode(version.graph, completedTask.nodeCode);
        const policy = lifecycle.policyOf(version, task);
        const actor = policy.actorPolicy;
        if (actor?.enterpriseContextField !== 'enterpriseCode' || actor.requesterContextField !== 'requestedBy' ||
            typeof actor.permission !== 'string' || !actor.permission || !review.completedTask.code ||
            typeof review.decision?.approved !== 'boolean') return fail();
        lifecycle.assertTaskActor(request, instance, policy);
        if (typeof employee.jti !== 'string' || !employee.jti || !Number.isSafeInteger(employee.exp) ||
            employee.exp <= Math.floor(Date.now() / 1000)) return fail();
        const reviewerSession = Object.fromEntries(['jti', 'exp', 'tenant', 'loginId', 'tokenType', 'principalType', 'authVersion',
            'authorizationPolicyVersion', 'sessionContext', 'securityBindings'].filter(key => employee[key] !== undefined)
            .map(key => [key, structuredClone(employee[key])]));
        return { ...review, reviewerSession };
    },

    /** Resolves only the signed activation's owner-declared unattended operation under the inherited selection. */
    scheduledAction: function (action, approval) {
        if (approval?.entries?.length !== 0 ||
            !isDeepStrictEqual(this.getPolicy().allowedActions ?? defaults.allowedActions, defaults.allowedActions)) return undefined;
        const key = this.actionKey(action), declared = this.declaredOwnerAction(key);
        if (declared?.requiresScheduledTrigger !== true || !declared.remote || declared.remote.governedOnly) return undefined;
        return this.availableDeployedActions().find(item => this.actionKey(item) === key && isDeepStrictEqual(item, declared));
    },

    /** Checks a first adoption against available operations without enlarging the signed selection. */
    validateDeployedActionApproval: function ({ entries }) {
        const available = new Set(this.availableDeployedActions().map(action => this.actionKey(action)));
        return Array.isArray(entries) && entries.length > 0 && new Set(entries).size === entries.length &&
            entries.every(key => available.has(key));
    },

    /** Resolves only approved operation keys through the same static declarations as legacy admission. */
    deployedActions: function (approval) {
        const entries = approval?.entries;
        if (!Array.isArray(entries) ||
            new Set(entries).size !== entries.length ||
            entries.some(key => typeof key !== 'string' ||
                key !== 'nodics.process.noop' && !/^[A-Za-z][A-Za-z0-9_-]*\.[A-Za-z][A-Za-z0-9_]*$/.test(key))) {
            throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Deployed Process action scope is invalid');
        }
        return this.allowedActions(entries);
    },

    /** Selects one deployed action, retaining existing configuration before first adoption. */
    findDeployedAction: function (action, approval) {
        const actions = this.deployedActions(approval);
        return actions.length
            ? actions.find(candidate => this.actionKey(candidate) === this.actionKey(action))
            : this.findAllowedAction(action);
    },

    /** Returns exact deployed actions for request-bound definition discovery. */
    reviewDeployedActions: async function (request) {
        const owner = SERVICE.DefaultRuntimeReceiverApprovalService;
        const approval = await owner.open(request, 'workflow', 'deployedActionAdapters');
        const actions = this.deployedActions(approval);
        await owner.assertCurrent(approval, request, 'workflow', 'deployedActionAdapters');
        return actions;
    },

    /** List eligible destinations for the declared governed action, without granting permission to dispatch. */
    actionReceivers: function () {
        const graph = SERVICE.DefaultDeploymentModuleOwnershipService;
        const environment = NODICS.getSelectedEnvironmentName();
        const choices = new Set();
        this.selectedOwnerDeclarations((actionKey, declaration) => {
            if (!declaration.remote?.governedOnly || declaration.remote.callerModule !== 'workflow') return;
            const { remote } = this.ownerDefinition(actionKey, declaration);
            const authority = remote.targetAuthority;
            for (const row of graph.runtimeTopology()) {
                const server = row.serverCode;
                if (row.projectCode !== NODICS.getEnvironmentName() || row.environmentCode !== environment ||
                    row.runtimeRole?.publication !== authority.publication ||
                    !row.modules.includes(remote.moduleName) || row.remoteModules.includes(remote.moduleName) ||
                    (authority.server && authority.server !== server) || (authority.environment && authority.environment !== environment)) continue;
                const owner = graph.staticModuleReceiver(remote.moduleName, { ...authority, server, environment });
                if (owner?.server === server && owner.environment === environment && owner.projectCode === row.projectCode)
                    choices.add(actionKey + ':' + server);
            }
        });
        return [...choices].sort();
    },

    /** Rebind the operator selection from owner metadata before saving an exact action and target. */
    reviewActionReceiver: function (request, scope, selection) {
        if (scope !== 'additionalActionAdapters' || !this.actionReceivers().includes(selection))
            throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Select an active action receiver');
        const split = selection.indexOf(':');
        const actionKey = selection.slice(0, split), server = selection.slice(split + 1);
        const definition = this.ownerDefinition(actionKey);
        const targetAuthority = { ...definition.remote.targetAuthority, server, environment: NODICS.getSelectedEnvironmentName() };
        const entry = { actionKey, targetAuthority };
        return { entry, evidence: this.bindApprovedRemoteAction(entry) };
    },

    /** A single action cannot point at two receivers. Validate the complete proposed set before writing. */
    validateActionReceivers: function ({ entries }) {
        const choices = this.actionReceivers();
        return this.approvedRemoteActionSelections({ entries }).every(entry =>
            choices.includes(entry.actionKey + ':' + entry.targetAuthority.server) &&
            !!this.bindApprovedRemoteAction(entry));
    },

    /** Validates the entire private selection before resolving an approved action. */
    approvedRemoteActionSelections: function (approval) {
        const entries = approval.entries;
        const identifier = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/;
        if (!Array.isArray(entries) || entries.some(entry => !entry || Object.keys(entry).sort().join(',') !== 'actionKey,targetAuthority' ||
            typeof entry.actionKey !== 'string' ||
            !/^[A-Za-z][A-Za-z0-9_-]*\.[A-Za-z][A-Za-z0-9_]*$/.test(entry.actionKey) ||
            !this.validRemoteAuthority({ targetAuthority: entry.targetAuthority }) ||
            !identifier.test(entry.targetAuthority.server || '') ||
            entry.targetAuthority.environment !== NODICS.getSelectedEnvironmentName()) ||
            new Set(entries.map(entry => entry.actionKey)).size !== entries.length) {
            throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Governed Process action scope is invalid');
        }
        return entries;
    },

    /** Binds a reviewed action to the corresponding declared remote owner and exact receiver. */
    bindApprovedRemoteAction: function (selected) {
        const key = selected.actionKey;
        const definition = this.ownerDefinition(key);
        if (!definition || !Object.entries(definition.remote.targetAuthority)
            .every(([name, value]) => selected.targetAuthority[name] === value)) {
            throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Governed Process action owner does not match');
        }
        return { ...definition, remote: { ...definition.remote, targetAuthority: { ...selected.targetAuthority } } };
    },

    /** Finds one explicitly approved owner action for this request. */
    approvedRemoteAction: function (action, approval) {
        const key = this.actionKey(action);
        const selected = this.approvedRemoteActionSelections(approval).find(entry => entry.actionKey === key);
        return selected && this.bindApprovedRemoteAction(selected);
    },

    /** Returns only currently approved declarations for explicit request-bound release discovery. */
    reviewApprovedRemoteActions: async function (request) {
        if (this.getPolicy().enabled === false) return [];
        const owner = SERVICE.DefaultRuntimeReceiverApprovalService;
        const approval = await owner.open(request, 'workflow', 'additionalActionAdapters');
        const actions = this.approvedRemoteActionSelections(approval).map(entry => this.bindApprovedRemoteAction(entry));
        actions.forEach(action => this.resolveRemoteTarget(action.remote));
        await owner.assertCurrent(approval, request, 'workflow', 'additionalActionAdapters');
        return actions;
    },

    /**
     * Executes a safe demo action or delegates to an explicitly configured
     * service method. Unknown actions are denied so Process never becomes a
     * hidden place to execute domain business code.
     *
     * @param {Object} request Nodics request context.
     * @param {Object} execution Action execution context.
     * @returns {Promise<Object>} Bounded action execution result.
     * @throws {CLASSES.NodicsError} When action is missing, unknown, or blocked.
     */
    execute: async function (request, execution) {
        if (this.getPolicy().enabled === false)
            throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Process action adapters are disabled');
        let node = (execution && execution.node) || {};
        let action = node.action || {};
        const key = this.actionKey(action);
        const owner = SERVICE.DefaultRuntimeReceiverApprovalService;
        let allowed;
        let approval;
        let deployed;
        let reviewerRestrictions;
        let scheduledRestrictions;
        if (owner?.open && key !== 'nodics.process.noop' && this.declaredOwnerAction(key)?.remote?.governedOnly !== true) {
            deployed = await owner.open(request, 'workflow', 'deployedActionAdapters');
            allowed = this.findDeployedAction(action, deployed);
        } else {
            allowed = this.findAllowedAction(action);
        }
        if (!allowed && owner?.open) {
            approval = await owner.open(request, 'workflow', 'additionalActionAdapters');
            allowed = this.approvedRemoteAction(action, approval);
            if (!allowed && request.authData?.tokenType === 'access' &&
                request.authData.principalType === 'human' && !request.authData.isSystem) {
                allowed = this.publicationDecisionAction(action, deployed) || this.businessDecisionAction(action, deployed);
                if (allowed) {
                    execution = allowed.remote?.reviewedOwnerRecord === true
                        ? await this.reviewedBusinessDecision(request, execution, allowed)
                        : await this.reviewedPublicationDecision(request, execution, allowed);
                    reviewerRestrictions = approval;
                    approval = undefined;
                    await owner.assertCurrent(reviewerRestrictions, request, 'workflow', 'additionalActionAdapters');
                }
            }
        }
        if (!allowed && approval && execution.instance?.scheduledFiring) {
            allowed = this.scheduledAction(action, deployed);
            if (allowed) {
                execution = await SERVICE.DefaultProcessScheduledActionService.current(request, execution, allowed);
                scheduledRestrictions = approval;
                approval = undefined;
                await owner.assertCurrent(scheduledRestrictions, request, 'workflow', 'additionalActionAdapters');
            }
        }
        if (!allowed) {
            throw new CLASSES.NodicsError(
                'ERR_PROCESS_00019',
                'Process action adapter is not registered or allowed',
            );
        }
        if (action.moduleName === 'nodics.process' && action.operation === 'noop') {
            return {
                status: 'COMPLETED',
                adapter: this.actionKey(action),
                message: 'Safe no-op process action executed',
                output: {},
            };
        }
        if (execution.instance?.scheduledFiring && !scheduledRestrictions)
            execution = await SERVICE.DefaultProcessScheduledActionService.current(request, execution, allowed);
        if (!reviewerRestrictions && (allowed.requiresCompletedTask === true || allowed.remote?.requiresCompletedTask === true))
            execution = await SERVICE.DefaultProcessRuntimeLifecycleService.completedDecisionExecution(request, execution);
        if (deployed) await owner.assertCurrent(deployed, request, 'workflow', 'deployedActionAdapters');
        if (allowed.remote)
            return SERVICE.DefaultProcessRemoteActionAdapterService.execute(
                request,
                execution,
                Object.assign({}, allowed.remote, { actionKey: this.actionKey(action) }),
                approval,
                deployed,
                reviewerRestrictions,
                scheduledRestrictions,
            );
        if (
            !allowed.service ||
            !allowed.method ||
            !SERVICE[allowed.service] ||
            typeof SERVICE[allowed.service][allowed.method] !== 'function'
        ) {
            throw new CLASSES.NodicsError(
                'ERR_PROCESS_00019',
                'Process action adapter implementation is unavailable',
            );
        }
        return SERVICE[allowed.service][allowed.method](request, execution);
    },
};
