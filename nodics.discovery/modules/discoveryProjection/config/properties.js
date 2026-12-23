/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module discoveryProjection/config/properties
 * @description Defines Discovery projection access policies.
 * @layer config
 * @owner discoveryProjection
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The discoveryProjection defaults remain the base.
 * @property {Object} discovery Configures discovery projections, publication, queries and result ranking.
 * @property {Object} search Configures search participation for the discoveryProjection module.
 * @property {Object} dataResetProvider Lists discoveryProjection resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} schemaPolicies Supplies named discoveryProjection policy fragments that nDatabase merges before schema inheritance.
 */
module.exports = {
  // Declare ownership without overriding existing unknown-category exposure policy.
    discovery: { projection: { retirement: { authorityDefaults: { operationName: 'validateRetirementAuthority', apiName: '/internal/discovery/retirement-authority', targetAuthority: { publication: {$config: 'context', name: 'publication'} } }, receiptTargetAuthority: { publication: {$config: 'context', name: 'publication'} } }, targetAuthority: { publication: {$config: 'context', name: 'publication'} } } },
  // Search participation follows this capability, independently of runtime role labels.
  search: { discoveryProjection: { options: { enabled: true } } },
    // Inert inventory; an allowed local server must explicitly select this capability.
    dataResetProvider: {
        "contributions": {
            "discoveryProjection": {
                "serviceNames": {
                    "DefaultDiscoveryDocumentProjectionService": true
                }
            }
        }
    },
 schemaPolicies: { discoveryProjection: { operational: { accessGroups: { adminGroup: 10, runtimeConfigAdminUserGroup: 10, serviceAccountUserGroup: 10 } } } } };
