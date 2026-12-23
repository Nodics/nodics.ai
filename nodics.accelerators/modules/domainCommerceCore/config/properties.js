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
 * @property {Object} backofficeApplicationInitialization Contributes preparation steps and selections for guided application setup.
 */
module.exports = { backofficeApplicationInitialization: {
  presentationDefaults: {
    commerceStorefront: {
      "requiredFunctionalModules": [
        {
          "code": "nodics.commerce"
        },
        {
          "code": "nodics.discovery"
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
      "trigger": "USER"
    },
    "storefrontMedia": {
      "kind": "Storefront media files",
      "required": true,
      "trigger": "USER",
      "type": "MEDIA_ASSET_MANIFEST"
    },
    "storeMaster": {
      "kind": "Canonical Store master",
      "required": true,
      "trigger": "USER"
    },
    "customerDelivery": {
      "kind": "Store delivery and returns",
      "required": true,
      "trigger": "USER"
    },
    "commerceCatalog": {
      "kind": "Commerce catalog",
      "required": true,
      "trigger": "USER"
    },
    "commercePublication": {
      "kind": "Complete governed Commerce publication",
      "required": true,
      "trigger": "USER",
      "type": "GOVERNED_PUBLICATIONS",
      "phase": "AFTER_PUBLICATION"
    },
    "openingStock": {
      "kind": "Sample opening stock intake",
      "required": true,
      "trigger": "USER",
      "phase": "AFTER_PUBLICATION"
    },
    "promotionSetup": {
      "kind": "Sample campaign budget and coupon issuance",
      "required": true,
      "trigger": "USER",
      "phase": "AFTER_PUBLICATION"
    }
  },
} };
