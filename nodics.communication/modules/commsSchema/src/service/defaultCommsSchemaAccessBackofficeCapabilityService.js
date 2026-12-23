/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module commsSchema/service/defaultCommsSchemaAccessBackofficeCapabilityService
 * @description Register the active owner's signed administration workspace.
 * @owner commsSchema
 * @layer service
 * @override Retain the deployment selector and the owner's permission.
 */
module.exports = {
    /** Register with the existing BackOffice discovery service. */
    init: function () {
        SERVICE.DefaultModuleRegistrationAgentService.registerBackofficeCapabilityProvider('commsSchema', this);
        return Promise.resolve(true);
    },
    /** Publish only active, explicitly exposed owner controls. */
    getCapability: function () {
        const navigation = SERVICE.DefaultRuntimeDelegationService.navigation('commsSchema');
        const role = CONFIG.get('runtimeRole');
        if (role?.code && role.publication === 'OPERATIONAL' && CONFIG.get('apiExposure')?.categories?.communicationManagement?.enabled === true &&
            SERVICE.DefaultModuleService?.isLocalModuleActive?.('commsApi') === true) {
            const routes = require('../../../commsApi/src/router/routers').commsApi;
            if (SERVICE.DefaultBackofficeCapabilityDefinitionService.reviewWorkspaces) {
                navigation.push(...SERVICE.DefaultBackofficeCapabilityDefinitionService.reviewWorkspaces(
                    'commsSchema', routes.reviewSettings, [['templates', 'Notification templates', ['OPERATIONAL']]], 1880));
            }
            navigation.push(SERVICE.DefaultBackofficeCapabilityDefinitionService.nativeWorkspace({
                id: 'delivery-participation', label: 'Outbound delivery', route: '/administration/delivery-participation',
                moduleName: 'commsSchema', order: 1870,
                permission: routes.commsSchemaParticipation.read.permission,
                summary: 'Manage outbound delivery for this receiver.',
                group: { id: 'runtime-delegations', label: 'Service access', order: 1850 },
                backendWorkspace: { contractVersion: 1, renderer: 'axis.workspace.native',
                    workspaceCode: 'commsSchema.localAccess', viewCode: 'delivery', title: 'Outbound delivery',
                    ownerSelector: { runtimeRoleCode: role.code, publicationRole: role.publication } },
            }));
        }
        return SERVICE.DefaultBackofficeCapabilityDefinitionService.capability({
            enabled: navigation.length > 0, capabilityId: 'commsSchema-access', displayName: 'Communication access',
            category: 'operations', icon: 'settings', navigation,
        });
    },
};
