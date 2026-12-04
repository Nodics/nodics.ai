/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationNavigationData
 * @owner nodics.docs
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Generated Nodics framework documentation navigation catalogue metadata. */
module.exports = {
  "record0": {
    "code": "nodicsDocumentationNavigation",
    "product": "nodicsDocumentationProduct",
    "name": "Nodics Documentation Navigation",
    "renderer": "documentation.component.navigation",
    "searchLabel": "Search framework documentation",
    "searchPlaceholder": "Search documentation",
    "emptyMessage": "No framework documentation matches your search.",
    "expandable": true,
    "accessMode": "PUBLIC",
    "lifecycleState": "ONLINE",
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
