/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module axis/data/docs-v001/records/documentation/axisDocumentationProductData
 * @owner axis
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Generated Nodics Axis documentation product catalogue metadata. */
module.exports = {
  "record0": {
    "code": "axisDocumentationProduct",
    "name": "Nodics Axis Documentation",
    "description": "Business and developer documentation for the Axis BackOffice application, managed through the shared documentation content catalog.",
    "contentCatalog": "documentationContentCatalog",
    "site": "axisDocumentationSite",
    "publicRootPath": "/docs/nodics-axis",
    "defaultLocale": "en",
    "channels": [
      "axis",
      "nexus",
      "web"
    ],
    "ownerFunctionalModule": "nodics.platform.axis",
    "audience": [
      "business-user",
      "administrator",
      "developer",
      "operator",
      "ai-tool"
    ],
    "accessMode": "PUBLIC",
    "lifecycleState": "STAGED",
    "maturityState": "IMPLEMENTED",
    "active": true
  }
};
