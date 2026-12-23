/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module discoveryConfig/config/properties
 * @description Defines generic Discovery configuration defaults and schema access policies.
 * @layer config
 * @owner discoveryConfig
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The discoveryConfig defaults remain the base.
 * @property {Object} dataResetProvider Lists discoveryConfig resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} discovery Configures discovery projections, publication, queries and result ranking.
 * @property {Object} schemaPolicies Supplies named discoveryConfig policy fragments that nDatabase merges before schema inheritance.
 */
module.exports = {
  // Declare ownership without overriding existing unknown-category exposure policy.
    // Inert inventory; an allowed local server must explicitly select this capability.
    dataResetProvider: {
        "contributions": {
            "discoveryConfig": {
                "serviceNames": {
                    "DefaultDiscoveryFacetProfileService": true,
                    "DefaultDiscoveryIndexConfigurationService": true,
                    "DefaultDiscoveryPublicationPolicyService": true,
                    "DefaultDiscoveryQueryProfileService": true,
                    "DefaultDiscoveryRankingProfileService": true,
                    "DefaultDiscoverySourceMixConfigurationService": true
                }
            }
        }
    },

    discovery: {
        config: {
            targetAuthority: { publication: { $config: 'context', name: 'publication' } }
        }
    },
    schemaPolicies: {
        discoveryConfig: {
            operational: { accessGroups: { adminGroup: 10, runtimeConfigAdminUserGroup: 10, serviceAccountUserGroup: 10 } },
            tenantOwned: { accessGroups: { adminGroup: 10, runtimeConfigAdminUserGroup: 10, serviceAccountUserGroup: 10 } }
        }
    }
};
