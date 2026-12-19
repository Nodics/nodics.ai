/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.commerce/config/properties
 * @description Composes standard Commerce receiver, identity and workflow source selections.
 * @layer config
 * @owner nodics.commerce
 * @override Project, environment, server, node, and tenant layers may override
 * intentional configuration deltas while concrete child modules retain all
 * business behavior and schema ownership.
 */

module.exports = {
  backofficeFunctionalModuleActivationData: {
    modules: {
      "nodics.commerce": {
        dataPackages: {
          $config: "keyed",
          key: "code",
          entries: [
            { code: "store:accessGroups", required: true, trigger: "ACTIVATION", targetModule: "profile" },
            { code: "product:enterpriseRoles", required: true, trigger: "ACTIVATION", targetModule: "profile" },
            { code: "product:businessAccessRoles", required: true, trigger: "ACTIVATION", targetModule: "profile" },
            { code: "promotion:enterpriseRoles", required: true, trigger: "ACTIVATION", targetModule: "profile" },
            { code: "promotion:businessAccessRoles", required: true, trigger: "ACTIVATION", targetModule: "profile" },
            { code: "order:enterpriseRoles", required: true, trigger: "ACTIVATION", targetModule: "profile" },
            { code: "order:businessAccessRoles", required: true, trigger: "ACTIVATION", targetModule: "profile" },
            { code: "digitalCore:enterpriseRoles", required: true, trigger: "ACTIVATION", targetModule: "profile" },
          ],
        },
      },
    },
  },
  data: {
    dataReleases: {
      "contributions": {
        "$config": "keyed",
        "key": "moduleName",
        "entries": [
          {
            "moduleName": "product",
            "sections": {
              "$config": "replace",
              "value": [
                "accessGroups",
                "enterpriseRoles",
                {
                  "$config": "ref",
                  "module": "product",
                  "path": "data.dataReleases.contributionDefaults.product.processDefinitions",
                  "spread": true
                }
              ]
            }
          },
          {
            "moduleName": "promotion",
            "sections": {
              "$config": "replace",
              "value": [
                "accessGroups",
                "enterpriseRoles",
                "businessAccessRoles",
                "permissionCatalogue",
                {
                  "$config": "ref",
                  "module": "promotion",
                  "path": "data.dataReleases.contributionDefaults.promotion.processDefinitions",
                  "spread": true
                }
              ]
            }
          },
          {
            "moduleName": "order",
            "sections": {
              "$config": "replace",
              "value": [
                "accessGroups",
                "specialAccessGroups",
                "specialAccessRoles",
                "participantReadAccess",
                "participantTransactionAccess",
                "permissionCatalogue",
                "enterpriseRoles"
              ]
            }
          },
          {
            "moduleName": "cart",
            "sections": {
              "$config": "replace",
              "value": [
                "participantTransactionAccess",
                "permissionCatalogue"
              ]
            }
          },
          {
            "moduleName": "checkoutCore",
            "sections": {
              "$config": "replace",
              "value": [
                "participantTransactionAccess",
                "permissionCatalogue"
              ]
            }
          },
          {
            "moduleName": "bidding",
            "sections": {
              "$config": "replace",
              "value": [
                "participantTransactionAccess",
                "permissionCatalogue"
              ]
            }
          },
          {
            "moduleName": "inventory",
            "sections": {
              "$config": "replace",
              "value": [
                "specialAccessGroups",
                "specialAccessRoles",
                {
                  "$config": "ref",
                  "module": "inventory",
                  "path": "data.dataReleases.contributionDefaults.inventory.processDefinitions",
                  "spread": true
                }
              ]
            }
          },
          {
            "moduleName": "digitalCore",
            "sections": {
              "$config": "replace",
              "value": [
                "permissionCatalogue",
                "bundleParticipantPermissions",
                "participantAccessGroups",
                "participantReadAccess",
                "participantTransactionAccess",
                "enterpriseParticipationAccess",
                "enterpriseRoles"
              ]
            }
          },
          {
            "moduleName": "pricing",
            "sections": {
              "$config": "replace",
              "value": {
                "$config": "ref",
                "module": "pricing",
                "path": "data.dataReleases.contributionDefaults.pricing.processDefinitions"
              }
            }
          },
          {
            "moduleName": "tax",
            "sections": {
              "$config": "replace",
              "value": {
                "$config": "ref",
                "module": "tax",
                "path": "data.dataReleases.contributionDefaults.tax.processDefinitions"
              }
            }
          }
        ],
        "remove": []
      },
    },
  },
  apiExposure: {
    categories: {
      commerceCustomer: { enabled: true },
      commerceManagement: { enabled: true },
      commercePublicationIngestion: { enabled: true },
      productPublicationTarget: {
        receiverSelected: { $config: "context", name: "publication", cases: { OPERATIONAL: true, STAGED: false, ONLINE: false } },
      },
      storePlacementRead: {
        receiverSelected: { $config: "context", name: "publication", cases: { OPERATIONAL: true, STAGED: false, ONLINE: false } },
      },
      commerceSellerAuthorizationManagement: {
        receiverSelected: { $config: "context", name: "publication", cases: { OPERATIONAL: true, STAGED: false, ONLINE: false } },
      },
      commerceMerchantPricing: {
        receiverSelected: { $config: "context", name: "publication", cases: { OPERATIONAL: true, STAGED: false, ONLINE: false } },
      },
      commerceOwnershipEvidence: {
        receiverSelected: { $config: "context", name: "publication", cases: { OPERATIONAL: true, STAGED: false, ONLINE: false } },
      },
      commerceCouponAcquisitionEvidence: {
        receiverSelected: { $config: "context", name: "publication", cases: { OPERATIONAL: true, STAGED: false, ONLINE: false } },
      },
    },
  },
};
