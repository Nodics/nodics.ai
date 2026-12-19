/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module bidding/service/defaultBiddingBackofficeCapabilityService
 * @description Review exact Bidding choices with their owner and signed operator.
 * @owner bidding
 * @layer service
 * @override Preserve native access, role, receiver, and the original operation permission.
 */
module.exports = {
    /** Use the normal BackOffice discovery mechanism. */
    init: function () {
        SERVICE.DefaultModuleRegistrationAgentService.registerBackofficeCapabilityProvider('bidding', this);
        return Promise.resolve(true);
    },
    /** Register only for an exposed local receiver. */
    getCapability: function () {
        const navigation = this.reviewSettings();
        return SERVICE.DefaultBackofficeCapabilityDefinitionService.capability({
            enabled: navigation.length > 0, capabilityId: 'commerce-bidding', displayName: 'Bidding',
            category: 'commerce', icon: 'commerce', navigation,
        });
    },
};

/** Show only the choices owned on this active receiver. */
module.exports.reviewSettings = function () {
    if (typeof SERVICE === 'undefined' || !SERVICE.DefaultBackofficeCapabilityDefinitionService?.reviewWorkspaces) return [];
    const routes = require('../router/routers').bidding.reviewSettings;
    return SERVICE.DefaultBackofficeCapabilityDefinitionService.reviewWorkspaces('bidding', routes, [
        ['bids', 'Store bidding terms', ['OPERATIONAL', 'STAGED'], ['import.sample.run']],
    ], 1900);
};
