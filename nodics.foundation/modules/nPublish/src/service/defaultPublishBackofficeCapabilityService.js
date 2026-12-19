/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module publish/service/DefaultPublishBackofficeCapabilityService
 * @description Publishes the concrete publish-owned BackOffice capability projection.
 * @layer service
 * @owner publish
 * @override A later active module can extend DefaultPublishBackofficeCapabilityService through the service loader using the same artifact name.
 */
const capability = {
    "enabled": true,
    "capabilityId": "content-management-publish",
    "displayName": "Publishing",
    "category": "content",
    "icon": "content",
    "contractVersion": 0,
    "minimumClientContractVersion": 0,
    "roles": [
        "UI_COMPOSITION_PROVIDER",
        "FUNCTIONAL_CAPABILITY_PROVIDER"
    ],
    "requiredPermissions": [
        "cms.backoffice.view"
    ],
    "navigation": [
        {
            "id": "publishing",
            "label": "Publishing Workspace",
            "route": "/publishing",
            "icon": "workflow",
            "order": 280,
            "group": {
                "id": "publishing",
                "label": "Publishing",
                "order": 1700
            },
            "perspectives": [
                "operations",
                "content"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise",
                "site",
                "catalog"
            ],
            "workbenchTarget": {
                "moduleName": "publish",
                "schemaName": "publicationRequest"
            },
            "help": {
                "summary": "Review ready-for-review changes, validation/approval required, scheduled/publishing, failed/partial, live-with-new-changes, recently completed, withdrawn, and rollback states.",
                "documentationRoute": "/docs/framework/wcms-publishing-lifecycle",
                "documentationFragment": "wcmsPublishingLifecycle-1-why-separate-staged-and-online"
            },
            "featureState": "ACTIVE",
            "requiredPermissions": [
                "cms.backoffice.view"
            ]
        },
        {
            "id": "publishing-requests",
            "label": "Publication Requests",
            "route": "/publishing/requests",
            "icon": "workflow",
            "order": 290,
            "group": {
                "id": "publishing",
                "label": "Publishing",
                "order": 1700
            },
            "perspectives": [
                "operations",
                "content"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise",
                "site",
                "catalog"
            ],
            "workbenchTarget": {
                "moduleName": "publish",
                "schemaName": "publicationRequest"
            },
            "help": {
                "summary": "Create and inspect publication requests that move approved content toward online delivery.",
                "documentationRoute": "/docs/framework/wcms-publishing-lifecycle",
                "documentationFragment": "wcmsPublishingLifecycle-1-why-separate-staged-and-online"
            },
            "featureState": "ACTIVE",
            "requiredPermissions": [
                "cms.backoffice.view"
            ]
        },
        {
            "id": "publishing-approval-tasks",
            "label": "Approval Queue",
            "route": "/process/tasks",
            "icon": "tasks",
            "order": 295,
            "group": {
                "id": "publishing",
                "label": "Publishing",
                "order": 1700
            },
            "perspectives": [
                "operations",
                "content"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "help": {
                "summary": "Review human workflow tasks that approve or reject governed publication requests.",
                "documentationRoute": "/docs/framework/wcms-publishing-lifecycle",
                "documentationFragment": "wcmsPublishingLifecycle-1-why-separate-staged-and-online"
            },
            "featureState": "ACTIVE",
            "requiredPermissions": [
                "process.backoffice.view"
            ]
        },
        {
            "id": "publishing-audit",
            "label": "Publishing Audit",
            "route": "/publishing/audit",
            "icon": "workflow",
            "order": 320,
            "group": {
                "id": "publishing",
                "label": "Publishing",
                "order": 1700
            },
            "perspectives": [
                "operations",
                "content"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise",
                "site",
                "catalog"
            ],
            "workbenchTarget": {
                "moduleName": "publish",
                "schemaName": "publicationAudit"
            },
            "help": {
                "summary": "Review publishing audit records for operational traceability and content governance evidence.",
                "documentationRoute": "/docs/framework/wcms-publishing-lifecycle",
                "documentationFragment": "wcmsPublishingLifecycle-1-why-separate-staged-and-online"
            },
            "featureState": "ACTIVE",
            "requiredPermissions": [
                "cms.backoffice.view"
            ]
        },
        {
            "id": "scheduled-publications",
            "label": "Scheduled Publications",
            "route": "/publishing/scheduled",
            "icon": "workflow",
            "order": 340,
            "group": {
                "id": "publishing",
                "label": "Publishing",
                "order": 1700
            },
            "perspectives": [
                "operations",
                "content"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise",
                "site",
                "catalog"
            ],
            "help": {
                "summary": "Planned upcoming, approval, paused, missed, executing, completed, and cancelled scheduled-publication workspace."
            },
            "featureState": "DISABLED",
            "requiredPermissions": [
                "cms.backoffice.view"
            ]
        },
        {
            "id": "online-publications",
            "label": "Online Publications",
            "route": "/publishing/online",
            "icon": "workflow",
            "order": 350,
            "group": {
                "id": "publishing",
                "label": "Publishing",
                "order": 1700
            },
            "perspectives": [
                "operations",
                "content"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise",
                "site",
                "catalog"
            ],
            "help": {
                "summary": "Planned live, live-with-changes, scheduled replacement, expiring, withdrawn, superseded, receipt, comparison, and dependency workspace."
            },
            "featureState": "DISABLED",
            "requiredPermissions": [
                "cms.backoffice.view"
            ]
        },
        {
            "id": "publication-dependencies",
            "label": "Publication Dependencies",
            "route": "/publishing/dependencies",
            "icon": "workflow",
            "order": 360,
            "group": {
                "id": "publishing",
                "label": "Publishing",
                "order": 1700
            },
            "perspectives": [
                "operations",
                "content"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise",
                "site",
                "catalog"
            ],
            "help": {
                "summary": "Planned satisfied, missing, invalid, conflict, unavailable, manifest, and follow-up dependency workspace."
            },
            "featureState": "DISABLED",
            "requiredPermissions": [
                "cms.backoffice.view"
            ]
        },
        {
            "id": "publishing-failures-recovery",
            "label": "Failures & Recovery",
            "route": "/publishing/failures",
            "icon": "workflow",
            "order": 370,
            "group": {
                "id": "publishing",
                "label": "Publishing",
                "order": 1700
            },
            "perspectives": [
                "operations",
                "content"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise",
                "site",
                "catalog"
            ],
            "help": {
                "summary": "Planned validation, approval, transfer, verification, partial deployment, projection, reconciliation, retry, rollback, and acknowledgement workspace."
            },
            "featureState": "DISABLED",
            "requiredPermissions": [
                "cms.backoffice.view"
            ]
        },
        {
            "id": "withdrawals-rollbacks",
            "label": "Withdrawals & Rollbacks",
            "route": "/publishing/withdrawals-rollbacks",
            "icon": "workflow",
            "order": 380,
            "group": {
                "id": "publishing",
                "label": "Publishing",
                "order": 1700
            },
            "perspectives": [
                "operations",
                "content"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise",
                "site",
                "catalog"
            ],
            "help": {
                "summary": "Planned withdrawal request, approval, scheduling, history, rollback candidate, execution, and verification workspace."
            },
            "featureState": "DISABLED",
            "requiredPermissions": [
                "cms.backoffice.view"
            ]
        },
        {
            "id": "publishing-configuration",
            "label": "Publishing Configuration",
            "route": "/publishing/configuration",
            "icon": "workflow",
            "order": 390,
            "group": {
                "id": "publishing",
                "label": "Publishing",
                "order": 1700
            },
            "perspectives": [
                "operations",
                "content"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise",
                "site",
                "catalog"
            ],
            "help": {
                "summary": "Planned restricted publishable-domain, adapter, version-provider, target, approval, scheduling, dependency, retry, recovery, retention, verification, event, and projection policy workspace."
            },
            "featureState": "DISABLED",
            "requiredPermissions": [
                "cms.backoffice.view"
            ]
        }
    ]
};

module.exports = {
    /** Registers this module BackOffice capability provider. */
    init: function () {
        SERVICE.DefaultModuleRegistrationAgentService.registerBackofficeCapabilityProvider('publish', this);
        return Promise.resolve(true);
    },
    /** Completes provider lifecycle initialization. */
    postInit: function () { return Promise.resolve(true); },
    /** Selects the declared receiver role only when Axis can address one logical publishing server for it. */
    rolloutWorkspace: function () {
        if (typeof CONFIG === 'undefined' || typeof SERVICE === 'undefined' ||
            CONFIG.get('apiExposure')?.categories?.publicationLifecycle?.enabled !== true ||
            !SERVICE.DefaultPublicationDeliverySelectionService?.eligibleOwners?.().length) return;
        const role = CONFIG.get('runtimeRole');
        const graph = SERVICE.DefaultDeploymentModuleOwnershipService;
        const placements = graph.runtimeTopology().filter(row =>
            ['OPERATIONAL', 'ONLINE'].includes(row.runtimeRole.publication) &&
            row.modules.includes('publish') && !row.remoteModules.includes('publish'));
        const roles = new Set();
        for (const publication of ['OPERATIONAL', 'ONLINE']) {
            const modules = graph.selectedModuleMetadata('publicationDeliveryPolicy', publication).map(row => row.moduleName);
            for (const row of placements.filter(item => item.runtimeRole.publication === publication)) {
                if (modules.some(name => row.modules.includes(name) && !row.remoteModules.includes(name)))
                    roles.add(row.runtimeRole.code + '.' + publication);
            }
        }
        const matching = placements.filter(row => row.runtimeRole.code === role.code && row.runtimeRole.publication === role.publication);
        if (!roles.has(role.code + '.' + role.publication) ||
            new Set(matching.map(row => row.serverCode)).size !== 1) return;
        const split = roles.size > 1;
        const suffix = role.code.toLowerCase() + '-' + role.publication.toLowerCase();
        const title = split ? 'Store rollouts (' + role.code + ', ' + role.publication + ')' : 'Store rollouts';
        return SERVICE.DefaultBackofficeCapabilityDefinitionService.nativeWorkspace({
            id: split ? 'store-rollouts-' + suffix : 'store-rollouts',
            route: '/publishing/store-rollouts' + (split ? '/' + suffix : ''),
            group: { id: 'publishing', label: 'Publishing', order: 1700 },
            moduleName: 'publish', label: title, icon: 'workflow', order: 291,
            perspectives: ['business', 'operations', 'content'],
            permission: 'publish.lifecycle.withdraw',
            summary: 'Review and manage which stores can receive published items.',
            backendWorkspace: { contractVersion: 1, renderer: 'axis.workspace.native',
                workspaceCode: 'publish.storeRollout', viewCode: 'administration', title,
                ownerSelector: { runtimeRoleCode: role.code, publicationRole: role.publication } },
        });
    },

    /** Advertises each unambiguous publication role independently, including source-only receivers. */
    enterpriseWorkspace: function () {
        if (typeof CONFIG === 'undefined' || typeof SERVICE === 'undefined' ||
            CONFIG.get('apiExposure')?.categories?.publicationLifecycle?.enabled !== true) return;
        const role = SERVICE.DefaultPublicationApprovalWorkflowService?.enterpriseReceiver?.();
        if (!role) return;
        const suffix = role.code.toLowerCase() + '-' + role.publication.toLowerCase();
        const title = 'Enterprise publishing access (' + role.code + ', ' + role.publication + ')';
        return SERVICE.DefaultBackofficeCapabilityDefinitionService.nativeWorkspace({
            id: 'enterprise-publishing-' + suffix, route: '/publishing/enterprise-access/' + suffix,
            group: { id: 'publishing', label: 'Publishing', order: 1700 },
            moduleName: 'publish', label: title, icon: 'workflow', order: 292,
            perspectives: ['operations', 'content'], permission: 'publish.lifecycle.withdraw',
            summary: 'Manage service access for one Enterprise on this publishing server.',
            backendWorkspace: { contractVersion: 1, renderer: 'axis.workspace.native',
                workspaceCode: 'publish.enterpriseAccess', viewCode: 'administration', title,
                ownerSelector: { runtimeRoleCode: role.code, publicationRole: role.publication } },
        });
    },

    /** Returns this module owned BackOffice capability contract. */
    getCapability: function () {
        const result = JSON.parse(JSON.stringify(capability));
        result.navigation.find(item => item.id === 'publishing-requests').lifecycleActions = [
            { id: 'retry', label: 'Retry original operation', intent: 'RETRY', permission: 'publish.lifecycle.retry', ownerModule: 'publish',
                operationRoute: '/publications/:publicationCode/retry', httpMethod: 'POST', targetStatuses: ['FAILED'], featureState: 'ACTIVE', order: 10 },
            { id: 'rollback', label: 'Restore previous version', intent: 'UPDATE', permission: 'publish.lifecycle.rollback', ownerModule: 'publish',
                operationRoute: '/publications/:publicationCode/rollback', httpMethod: 'POST', targetStatuses: ['ONLINE', 'ROLLING_BACK'], featureState: 'ACTIVE', order: 20 },
            { id: 'withdraw', label: 'Resume original withdrawal', intent: 'UPDATE', permission: 'publish.lifecycle.withdraw', ownerModule: 'publish',
                operationRoute: '/publications/:publicationCode/withdraw', httpMethod: 'POST', targetStatuses: ['WITHDRAWING'], featureState: 'ACTIVE', order: 30 }
        ];
        const workspace = this.rolloutWorkspace();
        if (workspace) result.navigation.push(workspace);
        const access = this.enterpriseWorkspace();
        if (access) result.navigation.push(access);
        return result;
    }
};
