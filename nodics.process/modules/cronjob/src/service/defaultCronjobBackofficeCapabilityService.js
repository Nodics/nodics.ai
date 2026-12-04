/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cronjob/service/DefaultCronjobBackofficeCapabilityService
 * @description Publishes the concrete cronjob-owned BackOffice capability projection.
 * @layer service
 * @owner cronjob
 * @override A later active module can extend DefaultCronjobBackofficeCapabilityService through the service loader using the same artifact name.
 */
const capability = {
    "enabled": true,
    "capabilityId": "job-scheduling",
    "displayName": "Cron Jobs",
    "category": "operations",
    "icon": "schedule",
    "contractVersion": 0,
    "minimumClientContractVersion": 0,
    "roles": [
        "FUNCTIONAL_CAPABILITY_PROVIDER"
    ],
    "discovery": {
        "openApiPath": "/nodics/system/v0/contract/openapi/internal",
        "contractVersion": 0
    },
    "requiredPermissions": [
        "cronjob.backoffice.view"
    ],
    "navigation": [
        {
            "id": "cronjob",
            "label": "Cron jobs",
            "route": "/cron",
            "help": {
                "summary": "Review scheduled jobs, their triggers and recent results.",
                "documentationRoute": "/docs/framework/cron-operations"
            },
            "icon": "cronjob",
            "order": 1530,
            "group": {
                "id": "process-and-automations",
                "label": "Process and Automations",
                "order": 1500
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant"
            ],
            "featureState": "ACTIVE",
            "requiredPermissions": [
                "cronjob.backoffice.view"
            ]
        },
        {
            "id": "job-triggers",
            "parentId": "triggers-relationships",
            "parentModuleName": "workflow",
            "label": "Scheduled triggers",
            "route": "/cron/triggers",
            "icon": "cronjob",
            "order": 540,
            "group": {
                "id": "process-and-automations",
                "label": "Process and Automations",
                "order": 1500
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant"
            ],
            "featureState": "PREVIEW",
            "requiredPermissions": [
                "cronjob.backoffice.view"
            ]
        }
    ]
};

module.exports = {
    /** Registers this module BackOffice capability provider. */
    init: function () {
        SERVICE.DefaultModuleRegistrationAgentService.registerBackofficeCapabilityProvider('cronjob', this);
        return Promise.resolve(true);
    },
    /** Completes provider lifecycle initialization. */
    postInit: function () { return Promise.resolve(true); },
    /** Returns this module owned BackOffice capability contract. */
    getCapability: function () {
        const result = JSON.parse(JSON.stringify(capability));
        const labels = { create: 'Create in scheduler', run: 'Run now', start: 'Start', stop: 'Stop', pause: 'Pause', resume: 'Resume' };
        const actions = Object.keys(labels).map((id, index) => ({ id: id, order: (index + 1) * 10, label: labels[id], intent: 'UPDATE', ownerModule: 'cronjob',
            permission: 'cronjob.lifecycle.manage', httpMethod: 'POST', operationRoute: '/job/' + id + '/:jobCode', featureState: 'ACTIVE' }));
        // Metadata advertises existing human routes; BackOffice filters each permission independently.
        result.navigation.find(item => item.id === 'cronjob').lifecycleActions = actions;
        return result;
    }
};
