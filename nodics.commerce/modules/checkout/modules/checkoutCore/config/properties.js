/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module checkoutCore/config/properties
 * @description Defines Commerce capability and schema access policies.
 * @layer config
 * @owner checkoutCore
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The checkoutCore defaults remain the base.
 * @property {Object} tooling Registers commands supplied by this module for the Nodics CLI.
 * @property {Object} dataResetProvider Lists checkoutCore resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} checkoutCore Governs coupon acceptance, bidding, bundle recovery and participant spending at checkout.
 * @property {Object} schemaPolicies Supplies named checkoutCore policy fragments that nDatabase merges before schema inheritance.
 * @property {Object} backofficeApplicationInitialization Identifies checkoutCore releases used by guided preparation before application activation.
 * @property {Object} data Describes the release sections that other modules can select for checkoutCore.
 */
module.exports = {
  tooling: {
    commands: {
      'acceptance:commerce-journey': {
        acceptanceContract: true,
        projectHome: true,
        handler: '@nTooling/node-script',
        script: 'src/service/acceptance/defaultCommerceJourneyAcceptanceService.mjs',
      },
      'acceptance:coupon-acquisition': {
        acceptanceContract: true,
        projectHome: true,
        handler: '@nTooling/node-script',
        script: 'src/service/acceptance/defaultCouponJourneyHttpAcceptanceService.mjs',
        arguments: ['--journey=ACQUISITION'],
      },
      'acceptance:coupon-redemption': {
        acceptanceContract: true,
        projectHome: true,
        handler: '@nTooling/node-script',
        script: 'src/service/acceptance/defaultCouponJourneyHttpAcceptanceService.mjs',
        arguments: ['--journey=REDEMPTION'],
      },
    },
  },
  // Inert inventory; an allowed local server must explicitly select this capability.
  dataResetProvider: {
    contributions: {
      checkoutCore: {
        serviceNames: {
          DefaultCheckoutCheckpointService: true,
          DefaultCheckoutSessionService: true,
          DefaultCommerceCapacityEvidenceService: true,
          DefaultCommerceCompatibilityRecordService: true,
          DefaultCommerceMigrationRecordService: true,
          DefaultCommerceRecoveryCheckpointService: true,
        },
      },
    },
  },

  checkoutCore: {
    couponAcceptance: { requestTimeoutMs: 30000, maximumCases: 12 },
    auction: { purchaseValiditySeconds: 86400, cartContexts: {},
    validation: { purchaseValiditySeconds: { minimum: 1, maximum: 31536000 } } },
    bundleRecovery: { leaseMs: 60000 },
    participantSpend: { perPurchaseLimit: null,
      profile: { targetAuthority: { publication: "OPERATIONAL" }, timeoutMs: 10000 } } },
  schemaPolicies: {
    checkoutCore: {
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
      checkoutCore: {
        "checkoutCore:permissionCatalogue": {
          "kind": "Enterprise role definition prerequisite",
          "required": true,
          "trigger": "USER"
        },
        "checkoutCore:participantTransactionAccess": {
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
        checkoutCore: {
          accessDefinitions: {
            "$config": "replace",
            "value": [
              "permissionCatalogue",
              "participantTransactionAccess",
              "enterpriseSpendingAccessRoles"
            ]
          },
        },
      },
    },
  },
};
