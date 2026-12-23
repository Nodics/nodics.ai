/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/service/registry/DefaultBackofficeCapabilityRegistryService
 * @description Builds the effective, authorized BackOffice capability catalogue from active module leases without becoming capability or runtime authority.
 * @layer service
 * @owner backoffice
 * @override Projects may extend projection policy while preserving concrete-module ownership, validation, deduplication, authorization, and runtime gating.
 */
module.exports = {
    /** Initializes the capability registry. */
    init: function () { return Promise.resolve(true); },
    /** Completes capability-registry initialization. */
    postInit: function () { return Promise.resolve(true); },

    /**
     * Aligns role-owned items that are intentionally absent from other runtime roles.
     * Shared items, unrelated permissions, routes and lifecycle contracts retain their exact comparison.
     */
    alignRoleNavigation: function (moduleName, providers) {
        const contributions = providers.map(instance => instance.backoffice);
        if (providers.length < 2) return contributions;
        const entriesById = new Map();
        for (const instance of providers) {
            for (const item of instance.backoffice.navigation || []) {
                if (!entriesById.has(item.id)) entriesById.set(item.id, new Map());
                entriesById.get(item.id).set(instance, item);
            }
        }
        const roleRows = new Map();
        for (const [id, entries] of entriesById) {
            if (entries.size === providers.length) continue;
            const first = entries.values().next().value;
            const selector = first.workbenchPresentation?.ownerSelector || first.backendWorkspace?.ownerSelector;
            const keys = Object.keys(selector || {});
            const exactSelector = keys.length > 0 && keys.every(key =>
                ['runtimeRoleCode', 'publicationRole'].includes(key) && typeof selector[key] === 'string' && selector[key]);
            const verified = exactSelector && providers.every(instance => {
                const role = instance.runtimeRole;
                if (!role?.code || !role.publication) return false;
                const matches = (!selector.runtimeRoleCode || selector.runtimeRoleCode === role.code) &&
                    (!selector.publicationRole || selector.publicationRole === role.publication);
                const row = entries.get(instance);
                return matches ? row && JSON.stringify(row) === JSON.stringify(first) : !row;
            });
            if (!verified) throw new CLASSES.NodicsError('ERR_BOF_00000',
                'Inconsistent BackOffice capability providers for module ' + moduleName);
            roleRows.set(id, first);
        }
        if (!roleRows.size) return contributions;
        const scoped = [...roleRows.values()].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
        return contributions.map(metadata => ({
            ...metadata, navigation: [...(metadata.navigation || []).filter(item => !roleRows.has(item.id)), ...scoped],
        }));
    },

    /** Selects one deterministic contribution and rejects inconsistent providers for the same module. */
    selectMetadata: function (moduleName, instances) {
        const providers = (instances || []).filter(instance =>
            instance.backoffice && instance.backoffice.enabled !== false);
        const contributions = this.alignRoleNavigation(moduleName, providers);
        if (contributions.length === 0) return undefined;
        let comparable = metadata => structuredClone(metadata);
        let normalized = contributions.map(metadata => {
            let value = comparable(metadata);
            for (let item of value.navigation || []) {
                for (let action of item.lifecycleActions || []) delete action.featureState;
            }
            return value;
        });
        let canonical = JSON.stringify(normalized[0]);
        if (normalized.some(metadata => JSON.stringify(metadata) !== canonical)) {
            throw new CLASSES.NodicsError('ERR_BOF_00000',
                'Inconsistent BackOffice capability providers for module ' + moduleName);
        }
        // Registration is the fail-closed contract-validation boundary. Re-validating
        // projected leases here would create a second, potentially divergent authority.
        let selected = comparable(contributions[0]);
        for (let itemIndex = 0; itemIndex < (selected.navigation || []).length; itemIndex++) {
            for (let actionIndex = 0; actionIndex < (selected.navigation[itemIndex].lifecycleActions || []).length; actionIndex++) {
                // Omitted state is ACTIVE in the admitted contract, not an instruction to hide a permitted action.
                let states = contributions.map(metadata => metadata.navigation[itemIndex].lifecycleActions[actionIndex].featureState ?? 'ACTIVE');
                selected.navigation[itemIndex].lifecycleActions[actionIndex].featureState =
                    states.includes('ACTIVE') ? 'ACTIVE' : states.includes('PREVIEW') ? 'PREVIEW' : states.includes('DISABLED') ? 'DISABLED' : 'HIDDEN';
            }
        }
        return selected;
    },

    /** Resolve an owner read and its lifecycle actions against the same signed employee and current receivers. */
    projectReceiverNavigation: function (item, authData, moduleName, instances) {
        const { receiverOperation, ...view } = item;
        if (receiverOperation === undefined) return view;
        const [group, read] = receiverOperation.split('.');
        const security = SERVICE.DefaultSecuredRequestPipelineService;
        const request = { tenant: authData?.tenant, authData };
        const servers = new Set((instances || []).filter(instance =>
            instance.server && instance.backoffice?.enabled !== false &&
            instance.backoffice?.navigation?.some(entry => entry.id === item.id &&
                entry.receiverOperation === receiverOperation)).map(instance => instance.server));
        const eligibleServers = [...servers].filter(server =>
            security.allowsReceiverCommand(request, moduleName, group, read, server)).sort();
        if (!eligibleServers.length) return undefined;
        view.eligibleServers = eligibleServers;
        if (view.lifecycleActions) {
            view.lifecycleActions = view.lifecycleActions.flatMap(action => {
                const eligible = eligibleServers.filter(server =>
                    security.allowsReceiverCommand(request, moduleName, group, action.id, server, action));
                return eligible.length ? [{ ...action, eligibleServers: eligible }] : [];
            });
        }
        return view;
    },

    /** Permission-filters one navigation tree and removes newly orphaned descendants. */
    authorizeNavigation: function (navigation, permissions, authData, moduleName, instances) {
        const security = SERVICE.DefaultSecuredRequestPipelineService;
        const granted = permission => typeof permission === 'string' && permission.trim() &&
            security.isPermissionGranted(permission, permissions);
        let authorizedItems = (navigation || []).filter(item => {
            let required = [].concat(item.requiredPermissions || []);
            if (item.featureState === 'HIDDEN' ||
                !required.every(granted)) return false;
            if (item.delegationAudience === undefined) return true;
            const scope = SERVICE.DefaultRuntimeReceiverApprovalService?.administratorScope?.({ tenant: authData?.tenant, authData });
            if (item.delegationAudience === 'enterprise') return Boolean(scope && (scope.platform ||
                security.getEffectiveUserGroupCodes(authData.userGroups).includes('adminGroup')));
            return ['receiver', 'platform'].includes(item.delegationAudience) && scope?.[item.delegationAudience] === true;
        }).map(({ delegationAudience, ...item }) => {
            if (!Array.isArray(item.lifecycleActions)) return item;
            return Object.assign({}, item, { lifecycleActions: item.lifecycleActions.filter(action =>
                action.featureState !== 'HIDDEN' && granted(action.permission)) });
        }).map(item => this.projectReceiverNavigation(item, authData, moduleName, instances)).filter(Boolean);
        let ids = new Set(authorizedItems.map(item => item.id));
        let changed = true;
        while (changed) {
            changed = false;
            authorizedItems = authorizedItems.filter(item => {
                if (!item.parentId || item.parentModuleName || ids.has(item.parentId)) return true;
                ids.delete(item.id);
                changed = true;
                return false;
            });
        }
        return authorizedItems;
    },

    /** Aggregates active module-owned capability leases into one authorized deterministic catalogue. */
    buildCatalogue: function (modules, clientContractVersion, authData) {
        let catalogue = {};
        const permissions = SERVICE.DefaultSecuredRequestPipelineService.getGrantedPermissions({
            tenant: authData?.tenant, authData
        });
        const granted = permission => typeof permission === 'string' && permission.trim() &&
            SERVICE.DefaultSecuredRequestPipelineService.isPermissionGranted(permission, permissions);
        const inspect = granted('backoffice.registry.view');
        Object.keys(modules || {}).sort().forEach(moduleName => {
            let instances = modules[moduleName];
            let metadata = this.selectMetadata(moduleName, instances);
            if (!metadata) return;
            const snapshot = inspect ? SERVICE.DefaultBackofficeDiscoveryService?.getSnapshot(moduleName) : undefined;
            let authorizedMetadata = Object.assign({}, metadata);
            if (Array.isArray(metadata.navigation)) {
                authorizedMetadata.navigation = this.authorizeNavigation(metadata.navigation, permissions, authData, moduleName, instances);
            }
            if (Array.isArray(metadata.documentation)) {
                authorizedMetadata.documentation = metadata.documentation.filter(source =>
                    [].concat(source.requiredPermissions || []).every(granted));
            }
            catalogue[moduleName] = Object.assign(authorizedMetadata, {
                moduleName: moduleName,
                activeModuleLeases: instances.length,
                compatibility: SERVICE.DefaultBackofficeRegistryService.evaluateCompatibility(
                    metadata, clientContractVersion),
                contract: snapshot
            });
        });
        this.removeCrossModuleOrphans(catalogue);
        this.validateUniqueNavigation(catalogue);
        this.validateNavigationHierarchy(catalogue);
        this.inheritNavigationGroups(catalogue);
        return catalogue;
    },

    /** Removes governed technical modules whose functional module is not registered and active. */
    applyFunctionalModuleEligibility: function (modules, eligibility) {
        eligibility = eligibility || {};
        let governed = new Set(eligibility.governedModules || []);
        let eligible = new Set(eligibility.eligibleModules || []);
        return Object.keys(modules || {}).reduce((result, moduleName) => {
            let instances = modules[moduleName] || [];
            let owners = instances.map(instance => instance.functionalModuleIdentity).filter(Boolean);
            // A declared functional owner cannot become ungoverned when its durable record is missing.
            if (owners.length) {
                if (owners.every(owner => eligible.has(owner))) result[moduleName] = instances;
            } else if (!governed.has(moduleName) || eligible.has(moduleName)) {
                result[moduleName] = instances;
            }
            return result;
        }, {});
    },

    /** Removes descendants whose explicitly external parent is not in the effective catalogue. */
    removeCrossModuleOrphans: function (catalogue) {
        let changed = true;
        while (changed) {
            changed = false;
            let keys = new Set();
            Object.entries(catalogue).forEach(([moduleName, metadata]) =>
                (metadata.navigation || []).forEach(item => keys.add(moduleName + ':' + item.id)));
            Object.entries(catalogue).forEach(([moduleName, metadata]) => {
                if (!Array.isArray(metadata.navigation)) return;
                let filtered = metadata.navigation.filter(item => !item.parentId ||
                    keys.has((item.parentModuleName || moduleName) + ':' + item.parentId));
                if (filtered.length !== metadata.navigation.length) {
                    catalogue[moduleName] = Object.assign({}, metadata, { navigation: filtered });
                    changed = true;
                }
            });
        }
    },

    /** Rejects ambiguous effective navigation identities across concrete module providers. */
    validateUniqueNavigation: function (catalogue) {
        let owners = new Map();
        Object.entries(catalogue).forEach(([moduleName, metadata]) =>
            (metadata.navigation || []).forEach(item => {
                if (owners.has(item.id)) {
                    throw new CLASSES.NodicsError('ERR_BOF_00000',
                        'Duplicate BackOffice navigation id ' + item.id + ' from ' +
                        owners.get(item.id) + ' and ' + moduleName);
                }
                owners.set(item.id, moduleName);
            }));
        return true;
    },

    /** Rejects cycles that cross independently registered provider boundaries. */
    validateNavigationHierarchy: function (catalogue) {
        const parents = new Map();
        Object.entries(catalogue).forEach(([moduleName, metadata]) =>
            (metadata.navigation || []).forEach(item => parents.set(moduleName + ':' + item.id,
                item.parentId ? (item.parentModuleName || moduleName) + ':' + item.parentId : undefined)));
        const complete = new Set();
        for (const key of parents.keys()) {
            const visiting = new Set();
            let current = key;
            while (current && !complete.has(current)) {
                if (visiting.has(current)) throw new CLASSES.NodicsError('ERR_BOF_00000', 'Cyclic BackOffice navigation hierarchy');
                visiting.add(current);
                current = parents.get(current);
            }
            visiting.forEach(value => complete.add(value));
        }
        return true;
    },

    /** Projects the effective business group from an authorized parent onto children that intentionally inherit placement. */
    inheritNavigationGroups: function (catalogue) {
        let byId = new Map();
        let byModuleAndId = new Map();
        Object.entries(catalogue).forEach(([moduleName, metadata]) =>
            (metadata.navigation || []).forEach(item => {
                byId.set(item.id, item);
                byModuleAndId.set(moduleName + ':' + item.id, item);
            }));
        let resolveGroup = (moduleName, item, visiting) => {
            if (!item || item.group) return item && item.group;
            if (!item.parentId) return undefined;
            let key = moduleName + ':' + item.id;
            if (visiting.has(key)) return undefined;
            visiting.add(key);
            let parent = item.parentModuleName ?
                byModuleAndId.get(item.parentModuleName + ':' + item.parentId) :
                byModuleAndId.get(moduleName + ':' + item.parentId) || byId.get(item.parentId);
            return resolveGroup(item.parentModuleName || moduleName, parent, visiting);
        };
        Object.entries(catalogue).forEach(([moduleName, metadata]) => {
            if (!Array.isArray(metadata.navigation)) return;
            let changed = false;
            let navigation = metadata.navigation.map(item => {
                if (item.group || !item.parentId) return item;
                let group = resolveGroup(moduleName, item, new Set());
                if (!group) return item;
                changed = true;
                return Object.assign({}, item, { group: group });
            });
            if (changed) catalogue[moduleName] = Object.assign({}, metadata, { navigation: navigation });
        });
        return catalogue;
    }
};
