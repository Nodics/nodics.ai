/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module discoveryRanking/config/properties
 * @description Defines Discovery ranking defaults.
 * @layer config
 * @owner discoveryRanking
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The discoveryRanking defaults remain the base.
 * @property {Object} dataResetProvider Lists discoveryRanking resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} discovery Configures discovery projections, publication, queries and result ranking.
 * @property {Object} schemaPolicies Supplies named discoveryRanking policy fragments that nDatabase merges before schema inheritance.
 */
module.exports = {
    // Inert inventory; an allowed local server must explicitly select this capability.
    dataResetProvider: {
        "contributions": {
            "discoveryRanking": {
                "serviceNames": {
                    "DefaultDiscoveryRankingActionService": true
                }
            }
        }
    },

    discovery: { ranking: { boostScore: 1000, buryScore: -1000 } },
    schemaPolicies: {
        discoveryRanking: {
            tenantOwned: { accessGroups: { adminGroup: 10, runtimeConfigAdminUserGroup: 10, serviceAccountUserGroup: 10 } }
        }
    }
};
