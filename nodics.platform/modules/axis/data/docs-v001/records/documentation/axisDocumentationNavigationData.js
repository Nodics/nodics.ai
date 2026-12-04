/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module axis/data/docs-v001/records/documentation/axisDocumentationNavigationData
 * @owner axis
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Generated Nodics Axis documentation navigation catalogue metadata. */
module.exports = {
  "record0": {
    "code": "axisDocumentationNavigationMetadata",
    "product": "axisDocumentationProduct",
    "name": "Nodics Axis Documentation Navigation",
    "renderer": "documentation.component.navigation",
    "searchLabel": "Search Nodics Axis documentation",
    "searchPlaceholder": "Search setup, architecture, features, security, and troubleshooting",
    "emptyMessage": "No Nodics Axis documentation matches your search.",
    "expandable": true,
    "accessMode": "PUBLIC",
    "lifecycleState": "STAGED",
    "managedInAxis": true,
    "axisAuthoringPermissions": [
      "documentation.navigation.update"
    ],
    "workflowRequired": true,
    "workflowTriggers": [
      "NAVIGATION_CHANGE"
    ],
    "active": true
  }
};
