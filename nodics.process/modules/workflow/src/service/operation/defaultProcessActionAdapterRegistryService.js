/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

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
        return { ...action, moduleName: resolve(action.moduleName),
            ...(action.remote && typeof action.remote === 'object'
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
                Object.hasOwn(definitions, key) ? definitions[key]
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

    /** Reads the corresponding source declaration without activating the owner or merging its configuration. */
    declaredOwnerAction: function (key) {
        const match = /^([A-Za-z][A-Za-z0-9_-]*)\.([A-Za-z][A-Za-z0-9_]*)$/.exec(key);
        if (!match || typeof NODICS === 'undefined' || typeof NODICS.getRawModule !== 'function') return undefined;
        const owner = NODICS.getRawModule(match[1]);
        if (!owner || !owner.path) return undefined;
        const path = require('node:path');
        const file = path.join(owner.path, 'config', 'properties.js');
        if (!require('node:fs').existsSync(file)) return undefined;
        const properties = require(file);
        const definitions = properties && properties.process && properties.process.actionAdapters && properties.process.actionAdapters.definitions;
        return definitions && Object.hasOwn(definitions, key) ? definitions[key] : undefined;
    },

    /** Validates a selected declaration as a remote operation owned by the named module. */
    ownerDefinition: function (key, definition = this.declaredOwnerAction(key)) {
        if (definition === undefined) return undefined;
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
        if (owner?.open && key !== 'nodics.process.noop' && this.declaredOwnerAction(key)?.remote?.governedOnly !== true) {
            deployed = await owner.open(request, 'workflow', 'deployedActionAdapters');
            allowed = this.findDeployedAction(action, deployed);
        } else {
            allowed = this.findAllowedAction(action);
        }
        if (!allowed && owner?.open) {
            approval = await owner.open(request, 'workflow', 'additionalActionAdapters');
            allowed = this.approvedRemoteAction(action, approval);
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
        if (allowed.requiresCompletedTask === true || allowed.remote?.requiresCompletedTask === true)
            execution = await SERVICE.DefaultProcessRuntimeLifecycleService.completedDecisionExecution(request, execution);
        if (deployed) await owner.assertCurrent(deployed, request, 'workflow', 'deployedActionAdapters');
        if (allowed.remote)
            return SERVICE.DefaultProcessRemoteActionAdapterService.execute(
                request,
                execution,
                Object.assign({}, allowed.remote, { actionKey: this.actionKey(action) }),
                approval,
                deployed,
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
