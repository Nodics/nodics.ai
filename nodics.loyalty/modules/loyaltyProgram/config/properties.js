/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module loyaltyProgram/config/properties
 * @description Defines loyaltyProgram schema access policy.
 * @layer config
 * @owner loyaltyProgram
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The loyaltyProgram defaults remain the base.
 * @property {Object} loyalty Contributes reward amount, eligibility, reservation or wallet rules to loyalty operations.
 * @property {Object} schemaPolicies Supplies named loyaltyProgram policy fragments that nDatabase merges before schema inheritance.
 * @property {Object} dataResetProvider Lists loyaltyProgram resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} backofficeFunctionalModuleActivationData Lists data prerequisites for activating a functional module through BackOffice.
 */
module.exports = {
  loyalty: {
    programEligibilityAdministration: {
      maximumRewardTypes: 100,
      maximumReasonLength: 500,
      platformAdministratorEvidencePath: { $config: "ref", definition: {
        path: "loyalty.transfers.platformAdministratorEvidencePath", fallbackModule: "loyaltyWallet",
      } },
    },
  },
  schemaPolicies: {
    loyaltyProgram: {
      operational: {
        accessGroups: {
          adminGroup: 10,
          serviceAccountUserGroup: 10,
          employeeUserGroup: 10,
        },
      },
    },
  },
  dataResetProvider: {
    contributions: {
      loyaltyProgram: {
        serviceNames: {
          DefaultLoyaltyProgramService: true,
        },
      },
    },
  },
  backofficeFunctionalModuleActivationData: {
    "modules": {
      "nodics.loyalty": {
        "dataPackages": {
          "$config": "keyed",
          "key": "code",
          "entries": [
            {
              "code": "loyaltyProgram:partnerEligibilityAdministrationPermission",
              "targetModule": "profile"
            }
          ]
        }
      }
    }
  },
};
