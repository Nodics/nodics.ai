/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module profile/test/fixtures/dedicatedDeploymentGrant/init-v001/records/deployment/acceptanceBusinessGrantData
 * @description Approves the disposable service principal to request a Profile-only internal token in its single named Enterprise deployment.
 * @owner profile
 * @layer test
 * @override Use the owner fixture and its original scope when changing this scenario.
 */
/** @module profile/test/fixtures/dedicatedDeploymentGrant/records @description Explicit single-tenant approval for the disposable Copilot enterprise test. @owner profile @layer test */
module.exports = {
  "acceptanceBusiness": {
    "code": "copilot-acceptance-local-repository-build-runtime-deployment",
    "scopeCode": "copilot-acceptance-local-repository-build-runtime-deployment",
    "scopeType": "RUNTIME_DEPLOYMENT",
    "principalType": "service",
    "principalCode": "apiAdmin",
    "tenantCode": "acceptance_business",
    "enterpriseCode": "acceptance_business",
    "status": "ACTIVE",
    "active": true,
    "effect": "ALLOW",
    "inheritanceMode": "DIRECT",
    "runtimeScope": {
      "projectCode": "nodics.repository-build",
      "environmentCode": "copilotAcceptanceLocal",
      "serverCode": "repositoryBuildServer",
      "instanceCode": "copilot-acceptance",
      "modules": ["profile"],
      "permissions": [
        "auth.internal.token.read"
      ]
    }
  }
};
