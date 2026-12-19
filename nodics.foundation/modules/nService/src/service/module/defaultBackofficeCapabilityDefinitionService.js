/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nService/service/module/DefaultBackofficeCapabilityDefinitionService
 * @description Provides bounded constructors for concrete module-owned BackOffice capability projections sent through runtime registration.
 * @layer service
 * @owner nService
 * @override Projects may extend safe optional fields while preserving non-executable registration metadata.
 */
module.exports = {
    /** Initializes the shared capability definition service. */
    init: function () { return Promise.resolve(true); },
    /** Completes shared capability definition lifecycle initialization. */
    postInit: function () { return Promise.resolve(true); },

    /** Creates one standard functional capability envelope. */
    capability: function (options) {
        return {
            enabled: options.enabled !== false,
            capabilityId: options.capabilityId,
            displayName: options.displayName,
            category: options.category,
            icon: options.icon,
            contractVersion: options.contractVersion === undefined ? 1 : options.contractVersion,
            minimumClientContractVersion: options.minimumClientContractVersion === undefined ? 1 : options.minimumClientContractVersion,
            roles: options.roles || ['FUNCTIONAL_CAPABILITY_PROVIDER'],
            navigation: options.navigation || []
        };
    },

    /** Creates a bounded native workspace contribution without inventing a schema target. */
    nativeWorkspace: function (options) {
        const item = this.workbench(options);
        delete item.workbenchTarget;
        delete item.workbenchPresentation;
        item.backendWorkspace = options.backendWorkspace;
        return item;
    },

    /** Bind active administrative views to the declared owner routes and exact receiving role. */
    reviewWorkspaces: function (moduleName, routes, views, order) {
        if (typeof CONFIG === 'undefined' || typeof SERVICE === 'undefined' ||
            SERVICE.DefaultModuleService?.isLocalModuleActive?.(moduleName) !== true) return [];
        const role = CONFIG.get('runtimeRole');
        if (!role?.code || !['OPERATIONAL', 'STAGED'].includes(role.publication)) return [];
        return views.flatMap(([view, title, publications, additional = []], index) => {
            const route = routes[view];
            if (!publications.includes(role.publication) || route?.active !== true || !route.secured ||
                !route.permission || CONFIG.get('apiExposure')?.categories?.[route.apiExposure]?.enabled !== true) return [];
            const id = moduleName + '-' + view + '-' + role.code.toLowerCase();
            const label = title + (role.publication === 'STAGED' ? ' (Staged)' : '');
            const item = this.nativeWorkspace({
                id, label, route: '/administration/' + id, order: order + index,
                group: { id: 'business-settings', label: 'Business settings', order: 1860 },
                moduleName, permission: route.permission, summary: 'Inspect the current selection before confirming a change.',
                backendWorkspace: { contractVersion: 1, renderer: 'axis.workspace.native', workspaceCode: moduleName + '.review.' + view,
                    viewCode: view, title: label, ownerSelector: { runtimeRoleCode: role.code, publicationRole: role.publication } },
            });
            item.requiredPermissions.push(...additional);
            return [item];
        });
    },

    /** Creates one schema-workbench navigation contribution owned by a concrete module. */
    workbench: function (options) {
        let item = {
            id: options.id,
            label: options.label,
            route: options.route,
            icon: options.icon || 'commerce',
            order: options.order,
            perspectives: options.perspectives || ['business', 'operations'],
            contexts: options.contexts || ['environment', 'tenant', 'enterprise'],
            featureState: options.featureState || 'ACTIVE',
            requiredPermissions: [options.permission],
            workbenchTarget: { moduleName: options.moduleName, schemaName: options.schemaName },
            workbenchPresentation: options.presentation || {
                defaultColumns: ['code', 'status', 'revision'],
                hiddenFields: ['evidence', 'idempotencyKey', 'correlationId']
            },
            help: { summary: options.summary }
        };
        if (options.documentationRoute) item.help.documentationRoute = options.documentationRoute;
        if (options.parentId) item.parentId = options.parentId;
        if (options.parentModuleName) item.parentModuleName = options.parentModuleName;
        if (options.group) item.group = options.group;
        if (options.lifecycleActions) item.lifecycleActions = options.lifecycleActions;
        if (options.readiness) item.readiness = options.readiness;
        return item;
    }
};
