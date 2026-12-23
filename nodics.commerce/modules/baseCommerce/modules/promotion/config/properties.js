/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module promotion/config/properties
 * @description Defines Commerce capability and schema access policies.
 * @layer config
 * @owner promotion
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The promotion defaults remain the base.
 * @property {Object} tooling Registers commands supplied by this module for the Nodics CLI.
 * @property {Object} secretProtection Identifies the purposes for which Promotion may protect sensitive values.
 * @property {Object} data Contributes release definitions and selection rules to the import catalogue.
 * @property {Object} publish Supplies publication workflow, delivery and reconciliation settings to the publication service.
 * @property {Object} process Registers owner actions available to workflow definitions.
 * @property {Object} dataResetProvider Lists promotion resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} promotion Defines offer review, acquisition, issuance and reporting constraints.
 * @property {Object} schemaPolicies Supplies named promotion policy fragments that nDatabase merges before schema inheritance.
 * @property {Object} apiExposure Defines route categories for promotion. The router checks exposure separately from caller permissions.
 * @property {Object} backofficeApplicationInitialization Identifies promotion releases used by guided preparation before application activation.
 */
module.exports = {
  tooling: {
    commands: {
      "acceptance:coupon-acquisition-report": {
        acceptanceContract: true,
        projectHome: true,
        handler: "@nTooling/node-script",
        script: "src/service/acceptance/defaultCouponAcquisitionReportAcceptanceService.mjs",
      },
      "acceptance:coupon-offer-lifecycle": {
        acceptanceContract: true,
        projectHome: true,
        handler: "@nTooling/node-script",
        script: "src/service/acceptance/defaultCouponOfferLifecycleAcceptanceService.mjs",
      },
    },
  },
  secretProtection: {
    purposes: {
      PROMOTION_COUPON_TOKEN: {
        activeKeyId: "primary",
        keys: {
          primary: {
            encryptionKey: {
              $config: "env",
              name: "NODICS_PROMOTION_COUPON_TOKEN_KEY",
              type: "string",
              fallback: null,
            },
          },
        },
      },
    },
  },
  data: {
    dataReleases: {
      installers: {
        PROMOTION_CAMPAIGN_ISSUANCE: "DefaultPromotionSetupContributionService",
        PROMOTION_REPORT_CHANNEL_CATALOGUE: "DefaultPromotionReportChannelContributionService",
      },
      targetValidators: {
        promotion: "DefaultPromotionOperationService",
      },
    },
  },
  publish: {
    "setup": {
      "permissions": {
        "promotion": "publish.lifecycle.create"
      },
      "observation": {
        "targetObservers": {
          "promotion": {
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
        "promotion": {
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
        "promotion": {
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
        "promotion": {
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
        "promotion": {
          "definitionCode": "promotionPublicationApproval",
          "employeeReview": {
            "definitionCode": "promotionEmployeePublicationApproval",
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
        "promotion.applyPublicationDecision": {
          remote: {
            target: "promotion",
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
      promotion: {
        serviceNames: {
          DefaultCouponBatchService: { $config: "context", name: "publication", cases: { STAGED: false, ONLINE: true, OPERATIONAL: true } },
          DefaultCouponService: { $config: "context", name: "publication", cases: { STAGED: false, ONLINE: true, OPERATIONAL: true } },
          DefaultDiscountDecisionService: { $config: "context", name: "publication", cases: { STAGED: false, ONLINE: true, OPERATIONAL: true } },
          DefaultPromotionBudgetLedgerService: { $config: "context", name: "publication", cases: { STAGED: false, ONLINE: true, OPERATIONAL: true } },
          DefaultPromotionRedemptionService: { $config: "context", name: "publication", cases: { STAGED: false, ONLINE: true, OPERATIONAL: true } },
          DefaultPromotionService: true,
        },
      },
    },
  },

  promotion: {
    "administrativeReview": {
      "evidencePath": "/identity/platform-administrator/evidence",
      "recipientPath": "/participants/resolve",
      "identityTarget": {
        "moduleName": "profile",
        "targetAuthority": {
          "publication": "OPERATIONAL"
        },
        "apiVersion": "v0"
      },
      "timeoutMs": 10000
    },
    "acceptance": {
      "couponOfferLifecycle": {
        "requestTimeoutMs": 30000,
        "maximumOperations": 32
      }
    },
    "couponIssuerMembership": {
      "maximumProducts": 1000
    },
    "couponOffers": {
      "maximumCertificates": 100,
      "maximumTerms": 30,
      "maximumTermLength": 1000,
      "maximumPolicyBytes": 65536,
      "maximumParticipants": 100,
      "maximumStores": 100,
      "reservationSeconds": 900,
      "maximumReservationSeconds": 3600
    },
    "acquisitionReporting": {
      "pageSize": 200,
      "maximumPages": 100,
      "minimumDistinctOwners": 5,
      "refreshIntervalSeconds": 3600,
      "maximumProjectionBytes": 8388608,
      "enabled": null,
      "acceptance": {
        "requestTimeoutMs": 30000
      },
      "refresh": {
        "startNode": "DefaultCouponAcquisitionRefreshService.run",
        "maximumCallers": 100,
        "target": {
          "moduleName": "promotion",
          "targetAuthority": {
            "publication": "OPERATIONAL"
          },
          "apiVersion": "v0",
          "apiName": "/internal/acquisition-report/refresh",
          "timeoutMs": 60000,
          "maxAttempts": 1
        },
        "validation": {
          "pageSize": {
            "minimum": 1,
            "maximum": 1000
          },
          "maximumPages": {
            "minimum": 1,
            "maximum": 1000
          },
          "minimumDistinctOwners": {
            "minimum": 2,
            "maximum": 100000
          },
          "refreshIntervalSeconds": {
            "minimum": 1,
            "maximum": 31536000
          },
          "maximumProjectionBytes": {
            "minimum": 1,
            "maximum": 67108864
          },
          "timeoutMs": {
            "minimum": 1,
            "maximum": 300000
          },
          "maximumCallers": {
            "minimum": 1,
            "maximum": 1000
          }
        }
      }
    },
    "acquisitionReportQuery": {
      "maximumDays": 3660,
      "maximumBreakdownRows": 1000,
      "maximumScopeMembers": 1000,
      "rateScale": 4,
      "defaultView": "ISSUER",
      "defaultScope": "ENTERPRISE",
      "defaultBreakdown": "NONE",
      "validation": {
        "maximumDays": {
          "minimum": 1,
          "maximum": 36600
        },
        "maximumBreakdownRows": {
          "minimum": 1,
          "maximum": 10000
        },
        "maximumScopeMembers": {
          "minimum": 1,
          "maximum": 10000
        },
        "rateScale": {
          "minimum": 0,
          "maximum": 12
        }
      }
    },
    "legacyTokenHashPolicies": ["TENANT_COLON_UPPERCASE_SHA256"],
    "budgetAdmission": {
      "maximumCampaignsPerContribution": 50
    },
    "setupPacing": {
      "preflightDelayMs": 0,
      "issuanceDelayMs": 0
    },
    "sellerAuthorization": {
      "maximumSellers": 100
    },
    "merchantBenefits": {
      "enabled": false,
      "qualified": false,
      "evidenceService": "DefaultPromotionPricedTransactionAdapterService",
      "itemEvidenceService": null,
      "itemEvidenceMode": "VERIFIED",
      "pricedSource": {
        "qualified": false,
        "timeoutMilliseconds": 10000,
        "allowInsecureLoopback": false
      }
    },
    "purchasedRights": {
      "maximumValidityDays": 3650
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
      "targetTransportProvider": "DefaultPromotionPublicationTransportService",
      "maxDependencies": 1000,
      "target": {
        "moduleName": "promotion",
        "connectionName": null,
        "publication": "OPERATIONAL"
      },
      "sourceAuthority": {
        "moduleName": "promotion",
        "connectionName": null,
        "publication": "STAGED"
      }
    }
  },
  schemaPolicies: {
    "promotion": {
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
      commerceSellerAuthorizationManagement: { receiverSelectable: true },
      promotionPublicationAuthoring: { receiverSelectable: true },
      internal: {
        enabled: true,
      },
    },
  },
  backofficeApplicationInitialization: {
    preparationReleases: {
      promotion: {
        "promotion:enterpriseRoles": {
          "kind": "Enterprise role definition prerequisite",
          "required": true,
          "trigger": "USER"
        },
        "promotion:businessAccessRoles": {
          "kind": "Enterprise role definition prerequisite",
          "required": true,
          "trigger": "USER"
        },
        "promotion:promotionPublicationWorkflow": {
          "kind": "Promotion publication approval workflow",
          "required": true,
          "trigger": "USER"
        },
        "promotion:accessGroups": {
          "kind": "Enterprise-scoped coupon issuer role",
          "required": true,
          "trigger": "USER"
        }
      },
    },
  },
};
