/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module product/config/properties
 * @description Defines Commerce capability and schema access policies.
 * @layer config
 * @owner product
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The product defaults remain the base.
 * @property {Object} search Configures search participation for the product module.
 * @property {Object} publish Supplies publication workflow, delivery and reconciliation settings to the publication service.
 * @property {Object} process Registers owner actions available to workflow definitions.
 * @property {Object} tooling Registers commands supplied by this module for the Nodics CLI.
 * @property {Object} dataResetProvider Lists product resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} product Controls product authoring, catalogue discovery and publication.
 * @property {Object} schemaPolicies Supplies named product policy fragments that nDatabase merges before schema inheritance.
 * @property {Object} apiExposure Defines route categories for product. The router checks exposure separately from caller permissions.
 * @property {Object} backofficeApplicationInitialization Identifies product releases used by guided preparation before application activation.
 */
module.exports = {
  // Search participation follows this capability, independently of runtime role labels.
  search: { product: { options: { enabled: true } } },
  publish: {
    "setup": {
      "permissions": {
        "product": "commerce.product.publish"
      },
      "observation": {
        "targetObservers": {
          "product": {
            "$config": "context",
            "name": "publication",
            "cases": {
              "STAGED": undefined,
              "ONLINE": require("../package.json").nodics.publicationDeliveryPolicy.versionProvider,
              "OPERATIONAL": require("../package.json").nodics.publicationDeliveryPolicy.versionProvider
            }
          }
        }
      }
    },
    "providers": {
      "domainAdapters": {
        "product": {
          "$config": "context",
          "name": "publication",
          "cases": {
            "STAGED": "DefaultProductPublicationAdapterService",
            "ONLINE": null,
            "OPERATIONAL": null
          }
        }
      },
      "versionProviders": {
        "product": {
          "$config": "context",
          "name": "publication",
          "cases": {
            "STAGED": require("../package.json").nodics.publicationDeliveryPolicy.versionProvider,
            "ONLINE": null,
            "OPERATIONAL": null
          }
        }
      },
      "workflowProviders": {
        "product": {
          "$config": "context",
          "name": "publication",
          "cases": {
            "STAGED": "DefaultPublicationApprovalWorkflowService",
            "ONLINE": null,
            "OPERATIONAL": null
          }
        }
      }
    },
    "approvalWorkflow": {
      "domains": {
        "product": {
          "definitionCode": "productPublicationApproval",
          "employeeReview": {
            "definitionCode": "productEmployeePublicationApproval",
            "reviewNodeCode": "productReview",
            "reviewPermission": "publish.lifecycle.approve"
          }
        }
      }
    }
  },
  process: {
    actionAdapters: {
      definitions: {
        "product.applyPublicationDecision": {
          remote: {
            target: "product",
            targetAuthority: { publication: "STAGED" },
            apiName: "/workflow/actions/applyPublicationDecision",
            requiresCompletedTask: true,
          },
        },
      },
    },
  },
  tooling: {
    commands: {
      "acceptance:commerce-publication": {
        acceptanceContract: true,
        projectHome: true,
        handler: "@nTooling/node-script",
        script:
          "src/service/acceptance/defaultCommercePublicationAcceptanceService.mjs",
      },
      "acceptance:coupon-catalogue-availability": {
        acceptanceContract: true,
        projectHome: true,
        handler: "@nTooling/node-script",
        script:
          "src/service/acceptance/defaultCouponCatalogueAvailabilityAcceptanceService.mjs",
      },
    },
  },
  // Inert inventory; an allowed local server must explicitly select this capability.
  dataResetProvider: {
    contributions: {
      product: {
        serviceNames: {
          DefaultCategoryLocalizationService: true,
          DefaultCategoryService: true,
          DefaultProductLocalizationService: true,
          DefaultProductPublicationService: true,
          DefaultProductSearchProjectionService: true,
          DefaultProductService: true,
          DefaultProductVariantLocalizationService: true,
          DefaultProductVariantService: true,
        },
      },
    },
  },

  product: {
    "acceptance": {
      "couponCatalogueAvailability": {
        "requestTimeoutMs": 30000,
        "pageSize": 50,
        "maximumPages": 20
      }
    },
    "businessAuthoring": {
      "readPermission": "commerce.product.read",
      "writePermission": "commerce.product.write",
      "archivePermission": "commerce.product.archive",
      "maximumTextLength": 500,
      "maximumPageNumber": 10000
    },
    "administrativeAuthoring": {
      "evidencePath": "/identity/platform-administrator/evidence",
      "recipientPath": "/participants/resolve",
      "identityTarget": {
        "moduleName": "profile",
        "targetAuthority": {
          "publication": "OPERATIONAL"
        },
        "apiVersion": "v0"
      },
      "timeoutMs": 10000,
      "maximumGraphRecords": 100,
      "maximumGraphBytes": 262144,
      "maximumDepth": 12,
      "labels": {
        "title": "Cross-enterprise Product management",
        "targetEnterpriseCode": "Product owner Enterprise",
        "createGraph": "Create catalogue graph"
      }
    },
    "marketplaceAuthoring": {
      "catalogVersion": null,
      "bundlePublication": {
        "enabled": null,
        "source": {
          "moduleName": "digitalCore",
          "targetAuthority": {
            "publication": "OPERATIONAL"
          },
          "timeoutMs": 15000
        }
      },
      "intentSource": {
        "moduleName": null,
        "targetAuthority": null,
        "connectionName": null,
        "connectionType": "abstract",
        "timeoutMs": 15000
      },
      "storeSource": {
        "moduleName": "store",
        "connectionName": null,
        "connectionType": "abstract",
        "targetAuthority": { "publication": "OPERATIONAL" },
        "timeoutMs": 15000
      }
    },
    "localization": {
      "supportedLocales": [
        "en",
        "ar"
      ],
      "defaultLocale": "en",
      "fallbackLocales": [
        "en"
      ],
      "requiredLocales": [
        "en",
        "ar"
      ],
      "requiredProductFields": [
        "name"
      ],
      "requiredCategoryFields": [
        "name"
      ],
      "requiredVariantFields": [],
      "maximumLocalizedFields": 100,
      "maximumBatchSize": 100,
      "searchIndexName": "productLocalized",
      "analyzerByLocale": {
        "en": "standard",
        "ar": "arabic"
      }
    },
    "discovery": {
      "activationService": {
        "$config": "context",
        "name": "publication",
        "cases": {
          "STAGED": null,
          "ONLINE": "DefaultProductPublicationTargetService",
          "OPERATIONAL": "DefaultProductPublicationTargetService"
        }
      },
      "activationScopes": null,
      "catalogue": {
        "enabled": {
          "$config": "context",
          "name": "publication",
          "cases": {
            "STAGED": false,
            "ONLINE": true,
            "OPERATIONAL": true
          }
        },
        "maximumCandidates": 1000,
        "readPageSize": 100,
        "dimensions": {
          "brands": {
            "paths": [
              "brand",
              "localizedAttributes.brand"
            ]
          },
          "categories": {
            "paths": [
              "categoryCodes"
            ]
          },
          "kinds": {
            "paths": [
              "localizedAttributes.kind"
            ]
          },
          "issuers": {
            "paths": [
              "localizedAttributes.issuerRef.code"
            ]
          },
          "conditions": {
            "paths": [
              "localizedAttributes.condition"
            ]
          },
          "collections": {
            "paths": [
              "collectionCodes",
              "localizedAttributes.collection"
            ]
          },
          "availability": {
            "paths": [
              "availability.status"
            ],
            "labels": {
              "IN_STOCK": "Available",
              "OUT_OF_STOCK": "Not available",
              "PREORDER": "Pre-order"
            }
          }
        },
        "saleCollectionCodes": []
      },
      "defaultStoreCode": "defaultStore",
      "maximumPageSize": 100,
      "defaultPageSize": 24,
      "allowTenantQuery": false,
      "mediaDeliveryBaseUrl": "/nodics/media/v0/content",
      "rankingFailureBehavior": "omit"
    },
    "publication": {
      "targetTransportProvider": "DefaultProductPublicationTransportService",
      "target": {
        "moduleName": "product",
        "connectionName": null,
        "connectionType": "abstract",
        "publication": "OPERATIONAL"
      },
      "source": {
        "moduleName": "product",
        "connectionName": null,
        "connectionType": "abstract",
        "publication": "STAGED"
      },
      "defaultStoreCode": "defaultStore",
      "maximumBatchSize": 100,
      "maximumDependencies": 1000,
      "maximumActivationReceipts": 1000,
      "maximumActiveProducts": 1000,
      "searchEnrichment": {
        "pricing": {
          "enabled": true,
          "serviceName": "DefaultCustomerPriceSummaryService",
          "defaultCurrency": "USD",
          "defaultQuantity": "1",
          "missingBehavior": "omit"
        },
        "inventory": {
          "enabled": true,
          "serviceName": "DefaultCustomerAvailabilitySummaryService",
          "missingBehavior": "omit"
        },
        "domains": {
          "enabled": true,
          "contributors": {},
          "missingBehavior": "error"
        }
      }
    }
  },
  schemaPolicies: {
    "product": {
      "catalogueVersioned": {
        "isVersionedEnabled": true,
        "versionedReadMode": "CURRENT"
      },
      "operational": {
        "accessGroups": {
          "adminGroup": 10,
          "commerceOperatorUserGroup": 10,
          "serviceAccountUserGroup": 10
        }
      },
      "tenantOwned": {
        "accessGroups": {
          "adminGroup": 10,
          "commerceOperatorUserGroup": 10,
          "serviceAccountUserGroup": 10
        }
      },
      "customerOwned": {
        "accessGroups": {
          "adminGroup": 10,
          "commerceOperatorUserGroup": 10,
          "serviceAccountUserGroup": 10,
          "customerUserGroup": 10
        },
        "ownership": {
          "enabled": true,
          "ownerProperty": "ownerId",
          "bypassGroups": {
            "adminGroup": true,
            "commerceOperatorUserGroup": true,
            "serviceAccountUserGroup": true
          },
          "subjectGroups": {
            "customerUserGroup": true
          },
          "principalTypes": {
            "customer": true
          }
        }
      }
    }
  },

  apiExposure: {
    categories: {
      productPublicationSource: { receiverSelectable: true },
      productPublicationTarget: { receiverSelectable: true },
    },
  },
  backofficeApplicationInitialization: {
    preparationReleases: {
      product: {
        "product:businessAccessRoles": {
          "kind": "Product business access levels",
          "required": true,
          "trigger": "USER"
        },
        "product:enterpriseRoles": {
          "kind": "Enterprise role definition prerequisite",
          "required": true,
          "trigger": "USER"
        },
        "product:productPublicationWorkflow": {
          "kind": "Product publication approval workflow",
          "required": true,
          "trigger": "USER"
        },
        "product:accessGroups": {
          "kind": "Enterprise-scoped Commerce setup publisher role",
          "required": true,
          "trigger": "USER"
        }
      },
    },
  },
};
