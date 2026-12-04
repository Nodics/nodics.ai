/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module eWaste/data/docs-v001/records/documentation/circaDocumentationProductData
 * @owner eWaste
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Generated Circa documentation product catalogue metadata. */
module.exports = {
  "record0": {
    "code": "circaDocumentationProduct",
    "name": "Circa Documentation",
    "description": "Canonical eWaste accelerator guides for catalogue, customer journeys, optional reference data and customer knowledge, with links to shared Framework capabilities.",
    "contentCatalog": "documentationContentCatalog",
    "site": "circaDocumentationSite",
    "publicRootPath": "/docs/circa-ewaste",
    "defaultLocale": "en",
    "channels": [
      "web"
    ],
    "ownerFunctionalModule": "nodics.accelerators",
    "audience": [
      "business",
      "architect",
      "administrator",
      "developer",
      "operator",
      "qa",
      "ai-tool"
    ],
    "accessMode": "PUBLIC",
    "lifecycleState": "STAGED",
    "maturityState": "IMPLEMENTED",
    "active": true
  }
};
