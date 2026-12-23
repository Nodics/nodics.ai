/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module pricing/config/properties
 * @description Defines Commerce capability and schema access policies.
 * @layer config
 * @owner pricing
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The pricing defaults remain the base.
 * @property {Object} publish Supplies publication workflow, delivery and reconciliation settings to the publication service.
 * @property {Object} process Registers owner actions available to workflow definitions.
 * @property {Object} dataResetProvider Lists pricing resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} pricing Controls price authoring, bundle inspection, published prices and customer summaries.
 * @property {Object} schemaPolicies Supplies named pricing policy fragments that nDatabase merges before schema inheritance.
 * @property {Object} apiExposure Defines route categories for pricing. The router checks exposure separately from caller permissions.
 * @property {Object} backofficeApplicationInitialization Identifies pricing releases used by guided preparation before application activation.
 * @property {Object} backofficeFunctionalModuleActivationData Lists data prerequisites for activating a functional module through BackOffice.
 */
module.exports = {
  publish: {
    "setup": {
      "permissions": {
        "pricing": "publish.lifecycle.create"
      },
      "observation": {
        "targetObservers": {
          "pricing": {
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
        "pricing": {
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
        "pricing": {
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
        "pricing": {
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
        "pricing": {
          "definitionCode": "pricingPublicationApproval",
          "employeeReview": {
            "definitionCode": "pricingEmployeePublicationApproval",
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
        "pricing.applyPublicationDecision": {
          remote: {
            target: "pricing",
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
      pricing: {
        serviceNames: {
          DefaultPriceBookService: true,
          DefaultPriceDecisionService: true,
          DefaultPriceQuoteService: true,
          DefaultPriceRowService: true,
        },
      },
    },
  },

  pricing: {
    "enabled": true,
    "administrativeAuthoring": {
      "readPermission": "commerce.pricing.read",
      "writePermission": "commerce.pricing.write",
      "publishPermission": "commerce.pricing.publish",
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
      "maximumDecimalLength": 64
    },
    "bundleListings": {
      "enabled": null,
      "qualified": null,
      "maximumRecords": 1000,
      "maximumConfiguredBound": 10000
    },
    "customerSummary": {
      "enabled": true,
      "defaultCurrency": "USD",
      "defaultQuantity": "1",
      "maximumProductsPerRequest": 100,
      "includeEvidence": false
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
      "targetTransportProvider": "DefaultPricingPublicationTransportService",
      "sourceAuthority": {
        "moduleName": "pricing",
        "connectionName": null,
        "publication": "STAGED"
      },
      "target": {
        "moduleName": "pricing",
        "connectionName": null,
        "publication": "OPERATIONAL"
      },
      "maxDependencies": 1000
    }
  },
  schemaPolicies: {
    "pricing": {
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
      }
    }
  },
  apiExposure: {
    categories: {
      pricingAdministrativeAuthoring: { enabled: true },
      commerceMerchantPricing: { receiverSelectable: true },
      pricingPublicationAuthoring: { receiverSelectable: true },
    },
  },
  backofficeApplicationInitialization: {
    preparationReleases: {
      pricing: {
        "pricing:pricingPublicationWorkflow": {
          "kind": "Pricing publication approval workflow",
          "required": true,
          "trigger": "USER"
        }
      },
    },
  },
  backofficeFunctionalModuleActivationData: {
    "modules": {
      "nodics.commerce": {
        "dataPackages": {
          "$config": "keyed",
          "key": "code",
          "entries": [
            {
              "code": "pricing:administrativeAuthoringPermission",
              "targetModule": "profile"
            },
            {
              "code": "pricing:administrativePublicationPermission",
              "targetModule": "profile"
            }
          ]
        }
      }
    }
  },
};
