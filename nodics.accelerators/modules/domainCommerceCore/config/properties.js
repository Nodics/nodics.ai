/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module domainCommerceCore/config/properties
 * @description Defines reusable storefront preparation and presentation.
 * @layer config
 * @owner domainCommerceCore
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 */
module.exports = { backofficeApplicationInitialization: {
  presentationDefaults: {
    commerceStorefront: {
      "requiredServers": [
        "Platform",
        "WCMS Staged",
        "WCMS Online",
        "Process",
        "Commerce",
        "Discovery"
      ],
      "requiredFunctionalModules": [
        {
          "code": "nodics.commerce",
          "label": "Commerce capability"
        },
        {
          "code": "nodics.discovery",
          "label": "Discovery capability"
        }
      ],
      "activationPolicy": {
        "requiredDataTrigger": "USER"
      }
    },
  },
  preparationTemplates: {
    "storefrontContent": {
      "kind": "Storefront content",
      "required": true,
      "trigger": "USER",
      "dataType": "sample",
      "targetRuntimeRole": "WCMS_STAGED"
    },
    "storefrontMedia": {
      "kind": "Storefront media files",
      "required": true,
      "trigger": "USER",
      "type": "MEDIA_ASSET_MANIFEST",
      "targetRuntimeRole": "WCMS_STAGED"
    },
    "storeMaster": {
      "kind": "Canonical Store master",
      "required": true,
      "trigger": "USER",
      "dataType": "sample",
      "targetRuntimeRole": "COMMERCE"
    },
    "customerDelivery": {
      "kind": "Store delivery and returns",
      "required": true,
      "trigger": "USER",
      "dataType": "sample",
      "targetRuntimeRole": "COMMERCE"
    },
    "commerceCatalog": {
      "kind": "Commerce catalog",
      "required": true,
      "trigger": "USER",
      "dataType": "sample",
      "targetRuntimeRole": "COMMERCE_STAGED"
    },
    "commercePublication": {
      "kind": "Complete governed Commerce publication",
      "required": true,
      "trigger": "USER",
      "dataType": "sample",
      "type": "GOVERNED_PUBLICATIONS",
      "phase": "AFTER_PUBLICATION",
      "targetRuntimeRole": "COMMERCE_STAGED"
    },
    "openingStock": {
      "kind": "Sample opening stock intake",
      "required": true,
      "trigger": "USER",
      "dataType": "sample",
      "phase": "AFTER_PUBLICATION",
      "targetRuntimeRole": "COMMERCE"
    },
    "promotionSetup": {
      "kind": "Sample campaign budget and coupon issuance",
      "required": true,
      "trigger": "USER",
      "dataType": "sample",
      "phase": "AFTER_PUBLICATION",
      "targetRuntimeRole": "COMMERCE"
    }
  },
} };
