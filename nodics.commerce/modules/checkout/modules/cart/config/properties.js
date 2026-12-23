/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cart/config/properties
 * @description Defines Commerce capability and schema access policies.
 * @layer config
 * @owner cart
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The cart defaults remain the base.
 * @property {Object} dataResetProvider Lists cart resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} cart Defines shopper cart limits, merchant scope and customer API behavior.
 * @property {Object} schemaPolicies Supplies named cart policy fragments that nDatabase merges before schema inheritance.
 * @property {Object} backofficeApplicationInitialization Identifies cart releases used by guided preparation before application activation.
 * @property {Object} data Describes the release sections that other modules can select for cart.
 */
module.exports = {
  // Inert inventory; an allowed local server must explicitly select this capability.
  dataResetProvider: {
    contributions: {
      cart: {
        serviceNames: {
          DefaultCartCalculationService: true,
          DefaultCartDiagnosticService: true,
          DefaultCartEntryService: true,
          DefaultCartService: true,
          DefaultCartWriteClaimRecordService: true,
        },
      },
    },
  },

  cart: {
    participation: {
      profile: { targetAuthority: { publication: "OPERATIONAL" }, timeoutMilliseconds: 15000 },
    },
    merchantScope: {
      storeTarget: { targetAuthority: { publication: "OPERATIONAL" }, timeoutMs: 15000 },
    },
    customerApi: {
      defaultChannelCode: "web",
      defaultLocale: "en",
      defaultJurisdiction: "US",
      defaultCurrency: "USD",
    },

    limits: { maximumCartEntries: 500 },
  },
  schemaPolicies: {
    cart: {
      operational: {
        accessGroups: {
          adminGroup: 10,
          commerceOperatorUserGroup: 10,
          serviceAccountUserGroup: 10,
        },
      },
      tenantOwned: {
        accessGroups: {
          adminGroup: 10,
          commerceOperatorUserGroup: 10,
          serviceAccountUserGroup: 10,
        },
      },
      customerOwned: {
        accessGroups: {
          adminGroup: 10,
          commerceOperatorUserGroup: 10,
          serviceAccountUserGroup: 10,
          customerUserGroup: 10,
        },
        ownership: {
          enabled: true,
          ownerProperty: "ownerId",
          bypassGroups: {
            adminGroup: true,
            commerceOperatorUserGroup: true,
            serviceAccountUserGroup: true,
          },
          subjectGroups: { customerUserGroup: true },
          principalTypes: { customer: true },
        },
      },
    },
  },
  backofficeApplicationInitialization: {
    preparationReleases: {
      cart: {
        "cart:permissionCatalogue": {
          "kind": "Enterprise role definition prerequisite",
          "required": true,
          "trigger": "USER"
        },
        "cart:participantTransactionAccess": {
          "kind": "Enterprise role definition prerequisite",
          "required": true,
          "trigger": "USER"
        }
      },
    },
  },
  data: {
    dataReleases: {
      contributionDefaults: {
        cart: {
          accessDefinitions: {
            "$config": "replace",
            "value": [
              "permissionCatalogue",
              "participantTransactionAccess"
            ]
          },
        },
      },
    },
  },
};
