/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module profile/test/fixtures/dedicatedDeploymentGrant/init-v001/headers/deployment/acceptanceBusinessGrantHeader
 * @description Maps the private disposable Enterprise release to Profile’s deployment-assignment adopter for the single declared tenant.
 * @owner profile
 * @layer test
 * @override Use the owner fixture and its original scope when changing this scenario.
 */
/** @module profile/test/fixtures/dedicatedDeploymentGrant/header @description Explicit single-tenant approval for the disposable Copilot enterprise test. @owner profile @layer test */
module.exports = {
  "profile": {
    "acceptanceBusinessGrant": {
      "options": {
        "enabled": true,
        "schemaName": "principalScopeAssignment",
        "operation": "ensureDeploymentAll",
        "dataFilePrefix": "acceptanceBusinessGrantData",
        "tenants": [
          "acceptance_business"
        ],
        "userGroups": [
          "adminGroup"
        ]
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
