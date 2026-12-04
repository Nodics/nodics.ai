/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nodics.docs/test/fixtures/historicalOwnerReleases/nodics.docs/predecessor/docs-v001/records/documentation/nodicsDocumentationAccessPolicyData
 * @layer test
 * @owner nodics.docs
 * @override Add new reviewed data in a successor fixture and retain this historical source for exact replay.
 *  @description Generated Nodics framework documentation access policies. */
module.exports = {
  "record0": {
    "code": "nodicsDocsAccessPublic",
    "name": "Public documentation access",
    "targetType": "PRODUCT",
    "targetCode": "nodicsDocumentationProduct",
    "accessMode": "PUBLIC",
    "publiclyAvailable": true,
    "requiresAuthentication": false,
    "allowedRoles": [],
    "allowedGroups": [],
    "allowedPermissions": [],
    "lifecycleVisibility": [
      "ONLINE"
    ],
    "managedInAxis": true,
    "axisAuthoringPermissions": [
      "documentation.accessPolicy.update"
    ],
    "workflowRequired": true,
    "workflowTriggers": [
      "ACCESS_POLICY_CHANGE"
    ],
    "priority": 10,
    "active": true
  },
  "record1": {
    "code": "nodicsDocsAccessAuthenticated",
    "name": "Authenticated documentation access",
    "targetType": "PRODUCT",
    "targetCode": "nodicsDocumentationProduct",
    "accessMode": "AUTHENTICATED",
    "publiclyAvailable": false,
    "requiresAuthentication": true,
    "allowedRoles": [],
    "allowedGroups": [],
    "allowedPermissions": [],
    "lifecycleVisibility": [
      "ONLINE"
    ],
    "managedInAxis": true,
    "axisAuthoringPermissions": [
      "documentation.accessPolicy.update"
    ],
    "workflowRequired": true,
    "workflowTriggers": [
      "ACCESS_POLICY_CHANGE"
    ],
    "priority": 20,
    "active": true
  }
};
