/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module modules/nexus.web/data/sample-v001/content/records/wcms/corporate/nexusSlotData
 * @description Defines Nexus-owned corporate CMS reference data.
 * @layer data
 * @owner nexus.web
 * @override Customer projects may extend or replace this artifact in their own project layer.
 */

/** @lifecycle PUBLISHABLE @destination WCMS_STAGED @owner nexus.web */

/** @description Nexus corporate page slot. */
module.exports = {
  "record0": {
    authoringScope: {"enterpriseCode":"default","catalogCode":"nexusContentCatalog"},
    "code": "nexusCorporateMainSlot",
    "template": "nexusCorporatePageTemplate",
    "name": "main",
    "minItems": 1,
    "maxItems": 20,
    "allowedComponentTypeGroups": [
      "nexusCorporateSectionGroup"
    ],
    "active": true
  },
  "record1": {
    authoringScope: {"enterpriseCode":"default","catalogCode":"nexusContentCatalog"},
    "code": "nexusCorporateShellSlot",
    "template": "nexusCorporatePageTemplate",
    "name": "shell",
    "allowedComponentTypes": ["nexusCorporateSiteHeaderType", "nexusCorporateSiteFooterType"],
    "active": true
  }
};
