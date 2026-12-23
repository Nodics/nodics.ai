/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module inventory/config/properties
 * @description Defines Commerce capability and schema access policies.
 * @layer config
 * @owner inventory
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The inventory defaults remain the base.
 * @property {Object} data Contributes release definitions and selection rules to the import catalogue.
 * @property {Object} publish Supplies publication workflow, delivery and reconciliation settings to the publication service.
 * @property {Object} process Registers owner actions available to workflow definitions.
 * @property {Object} dataResetProvider Lists inventory resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} inventory Governs opening receipts, customer stock summaries and stock publication.
 * @property {Object} schemaPolicies Supplies named inventory policy fragments that nDatabase merges before schema inheritance.
 * @property {Object} apiExposure Defines route categories for inventory. The router checks exposure separately from caller permissions.
 * @property {Object} backofficeApplicationInitialization Identifies inventory releases used by guided preparation before application activation.
 */
module.exports = {
  data: {
    dataReleases: {
      targetValidators: { inventory: "DefaultInventoryOperationService" },
      installers: {
        INVENTORY_OPENING_RECEIPTS:
          "DefaultInventoryOpeningContributionService",
      },
      contributionDefaults: {
        inventory: {
          accessDefinitions: {
            "$config": "replace",
            "value": [
              "specialAccessRoles",
              "specialAccessGroups",
              "permissionCatalogue"
            ]
          },
        },
      },
    },
  },
  publish: {
    "setup": {
      "permissions": {
        "inventory": "publish.lifecycle.create"
      },
      "observation": {
        "targetObservers": {
          "inventory": {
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
        "inventory": {
          "$config": "context",
          "name": "publication",
          "cases": {
            "STAGED": require("../package.json").nodics.publicationDeliveryPolicy.versionProvider,
            "ONLINE": null,
            "OPERATIONAL": null
          }
        }
      },
      "versionProviders": {
        "inventory": {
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
        "inventory": {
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
        "inventory": {
          "definitionCode": "inventoryPublicationApproval",
          "employeeReview": {
            "definitionCode": "inventoryEmployeePublicationApproval",
            "reviewNodeCode": "policyReview",
            "reviewPermission": "publish.lifecycle.approve"
          }
        }
      }
    }
  },
  process: {
    actionAdapters: {
      definitions: {
        "inventory.applyPublicationDecision": {
          remote: {
            target: "inventory",
            targetAuthority: { publication: "STAGED" },
            apiName: "/workflow/actions/applyPublicationDecision",
            requiresCompletedTask: true,
          },
        },
      },
    },
  },
  // Inert inventory; an allowed local server must explicitly select this capability.
  dataResetProvider: {
    contributions: {
      inventory: {
        serviceNames: {
          DefaultInventoryBalanceService: true,
          DefaultInventoryMovementService: true,
          DefaultInventoryReservationService: true,
          DefaultInventoryOpeningReceiptRecordService: true,
          DefaultWarehouseService: true,
        },
      },
    },
  },

  inventory: {
    "openingReceipts": {
      "maximumInstructions": 1000
    },
    "customerSummary": {
      "enabled": true,
      "maximumProductsPerRequest": 100,
      "includeQuantity": false,
      "inStockStatus": "IN_STOCK",
      "outOfStockStatus": "OUT_OF_STOCK"
    },
    "publication": {
      "runtimeRole": {
        "$config": "context",
        "name": "publication",
        "cases": {
          "STAGED": "STAGED",
          "ONLINE": "ONLINE",
          "OPERATIONAL": "ONLINE"
        }
      },
      "sourceVersioningQualified": null,
      "legacyCasRecovery": {
        "enabled": false,
        "operations": []
      },
      "targetTransportProvider": "DefaultInventoryPublicationTransportService",
      "maxDependencies": 1000,
      "target": {
        "moduleName": "inventory",
        "connectionName": null,
        "publication": "OPERATIONAL"
      },
      "sourceAuthority": {
        "moduleName": "inventory",
        "connectionName": null,
        "publication": "STAGED"
      }
    }
  },
  schemaPolicies: {
    "inventory": {
      "publicationVersioned": {
        "isVersionedEnabled": {
          "$config": "context",
          "name": "publication",
          "cases": {
            "STAGED": true,
            "ONLINE": false,
            "OPERATIONAL": false
          }
        },
        "versionedReadMode": {
          "$config": "context",
          "name": "publication",
          "cases": {
            "STAGED": "CURRENT",
            "ONLINE": undefined,
            "OPERATIONAL": undefined
          }
        }
      },
      "openingReceiptHuman": {
        "accessGroups": {
          "commerceInventoryOpeningUserGroup": 2
        }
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
      inventoryPublicationAuthoring: { receiverSelectable: true },
    },
  },
  backofficeApplicationInitialization: {
    preparationReleases: {
      inventory: {
        "inventory:inventoryPublicationWorkflow": {
          "kind": "Inventory publication approval workflow",
          "required": true,
          "trigger": "USER"
        },
        "inventory:specialAccessRoles": {
          "kind": "Circa Local opening Inventory role",
          "required": true,
          "trigger": "USER"
        }
      },
    },
  },
};
