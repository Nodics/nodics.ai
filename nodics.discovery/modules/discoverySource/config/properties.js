/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module discoverySource/config/properties
 * @description Defines Discovery source-provider access policies.
 * @layer config
 * @owner discoverySource
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The discoverySource defaults remain the base.
 * @property {Object} dataResetProvider Lists discoverySource resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} schemaPolicies Supplies named discoverySource policy fragments that nDatabase merges before schema inheritance.
 */
module.exports = {
    // Inert inventory; an allowed local server must explicitly select this capability.
    dataResetProvider: {
        "contributions": {
            "discoverySource": {
                "serviceNames": {
                    "DefaultDiscoverySourceProviderService": true
                }
            }
        }
    },
 schemaPolicies: { discoverySource: { tenantOwned: { accessGroups: { adminGroup: 10, runtimeConfigAdminUserGroup: 10, serviceAccountUserGroup: 10 } } } } };
