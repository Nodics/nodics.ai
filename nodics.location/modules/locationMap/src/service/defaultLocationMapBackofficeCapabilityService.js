/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module locationMap/src/service/defaultLocationMapBackofficeCapabilityService
 * @description Publishes Location Map BackOffice metadata for Axis discovery.
 * @layer service
 * @owner locationMap
 * @override A later active module can extend DefaultLocationMapBackofficeCapabilityService through the service loader using the same artifact name.
 */
module.exports = {
    /** Registers Location Map as a concrete BackOffice capability provider. */
    init: function () {
        SERVICE.DefaultModuleRegistrationAgentService.registerBackofficeCapabilityProvider('locationMap', this);
        return Promise.resolve(true);
    },

    /** Completes provider lifecycle initialization. */
    postInit: function () { return Promise.resolve(true); },

    /** Returns the module-owned declarative BackOffice capability data. */
    capabilityData: function () {
        return require('../../data/core-v001/records/backoffice/locationMapBackofficeCapabilityData');
    },
    /** Returns the effective shared BackOffice capability data builder. */
    capabilityDataService: function () {
        return typeof SERVICE !== 'undefined' && SERVICE.DefaultBackofficeCapabilityDataService ?
            SERVICE.DefaultBackofficeCapabilityDataService :
            require('../../../../../nodics.foundation/modules/nService/src/service/module/defaultBackofficeCapabilityDataService');
    },

    /** Builds the Location Map capability from module-owned data. */
    buildCapability: function (data) {
        // The retained Core release supplies presentation. Use the secured owner route for the live grant.
        const route = require('../router/routers').locationMap.internal.getMapConfiguration;
        if (route.secured !== true || route.publicAccess === true || route.operation !== 'getConfiguration' ||
            typeof route.permission !== 'string' || !route.permission.startsWith('location.map.') || route.permission.includes('*'))
            throw new Error('Map configuration read authority is unavailable');
        const permissions = new Set(data.capability.requiredPermissions);
        permissions.delete('system.schema.view');
        permissions.add(route.permission);
        const permission = data.defaults.permission === 'system.schema.view' ? route.permission : data.defaults.permission;
        return this.capabilityDataService().capability({
            ...data, capability: { ...data.capability, requiredPermissions: [...permissions] },
            defaults: { ...data.defaults, permission }
        });
    },

    /** Returns the Location Map BackOffice capability contract. */
    getCapability: function () {
        const capability = this.buildCapability(this.capabilityData());
        capability.navigation.push(...this.reviewSettings());
        return capability;
    }
};

/** Show only the choices owned on this active receiver. */
module.exports.reviewSettings = function () {
    if (typeof SERVICE === 'undefined' || !SERVICE.DefaultBackofficeCapabilityDefinitionService?.reviewWorkspaces) return [];
    const routes = require('../router/routers').locationMap.reviewSettings;
    return SERVICE.DefaultBackofficeCapabilityDefinitionService.reviewWorkspaces('locationMap', routes, [
        ['surface', 'Public maps', ['OPERATIONAL']],
    ], 1870);
};
