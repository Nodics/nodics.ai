/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/** @module wasteCore/src/service/defaultWasteBackofficeCapabilityService @description Publishes Waste-owned BackOffice capability metadata for Axis discovery. @layer service @owner wasteCore @override Partner projects may add later capability providers without moving Waste framework ownership. */
module.exports = {
    /** Registers Waste as a concrete BackOffice capability provider. */
    init: function () {
        SERVICE.DefaultModuleRegistrationAgentService.registerBackofficeCapabilityProvider('wasteCore', this);
        return Promise.resolve(true);
    },
    /** Completes provider lifecycle initialization. */
    postInit: function () { return Promise.resolve(true); },
    /** Returns the module-owned declarative BackOffice capability data. */
    capabilityData: function () {
        return require('../../data/backoffice/wasteCoreBackofficeCapabilityData');
    },
    /** Returns the effective shared BackOffice capability data builder. */
    capabilityDataService: function () {
        return typeof SERVICE !== 'undefined' && SERVICE.DefaultBackofficeCapabilityDataService ?
            SERVICE.DefaultBackofficeCapabilityDataService :
            require('../../../../../nodics.foundation/modules/nService/src/service/module/defaultBackofficeCapabilityDataService');
    },
    /** Builds the Waste capability from module-owned data. */
    buildCapability: function (data) {
        const owner = typeof SERVICE !== 'undefined' && SERVICE.DefaultWasteBusinessWorkbenchService || require('./defaultWasteBusinessWorkbenchService');
        const projected = { ...data, navigation: data.navigation.map(entry => owner.supports(entry.schemaName) ? {
            ...entry, moduleName: 'wasteApi', presentation: { ...entry.presentation,
                defaultColumns: (entry.presentation?.defaultColumns || []).filter(field => owner.readFields(entry.schemaName).includes(field)),
                schemaDiscovery: { path: '/business/waste/schemas', apiVersion: 'v0' }, editableFields: [] },
        } : entry) };
        return this.capabilityDataService().capability(projected);
    },
    /** Returns the Waste BackOffice capability contract. */
    getCapability: function () {
        const capability = this.buildCapability(this.capabilityData());
        const role = typeof CONFIG !== 'undefined' && CONFIG.get('runtimeRole');
        if (role?.code && role.publication === 'OPERATIONAL' && CONFIG.get('environment')?.class === 'LOCAL' &&
            CONFIG.get('apiExposure')?.categories?.wasteInternal?.enabled === true &&
            SERVICE.DefaultModuleService?.isLocalModuleActive?.('wasteApi')) {
            if (SERVICE.DefaultModuleService.isLocalModuleActive('wasteCarbon'))
                capability.navigation.push(SERVICE.DefaultBackofficeCapabilityDefinitionService.nativeWorkspace({
                    id: 'carbon-local-access', label: 'Carbon simulation', route: '/waste/carbon-access', order: 1820,
                    moduleName: 'wasteApi', permission: 'waste.review.approve', summary: 'Review and change local demonstration access.',
                    backendWorkspace: { contractVersion: 1, renderer: 'axis.workspace.native',
                        workspaceCode: 'wasteCore.localAccess', viewCode: 'carbon', title: 'Carbon simulation',
                        ownerSelector: { runtimeRoleCode: role.code, publicationRole: role.publication } },
                }));
            if (SERVICE.DefaultModuleService.isLocalModuleActive('wasteReward'))
                capability.navigation.push(SERVICE.DefaultBackofficeCapabilityDefinitionService.nativeWorkspace({
                    id: 'material-local-access', label: 'Material value simulation', route: '/waste/material-access', order: 1821,
                    moduleName: 'wasteApi', permission: 'waste.review.approve', summary: 'Review and change local demonstration access.',
                    backendWorkspace: { contractVersion: 1, renderer: 'axis.workspace.native',
                        workspaceCode: 'wasteCore.localAccess', viewCode: 'material', title: 'Material value simulation',
                        ownerSelector: { runtimeRoleCode: role.code, publicationRole: role.publication } },
                }));
        }
        return capability;
    }
};
