/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module store/config/properties
 * @description Defines Commerce capability and schema access policies.
 * @layer config
 * @owner store
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The store defaults remain the base.
 * @property {Object} data Contributes release definitions and selection rules to the import catalogue.
 * @property {Object} dataResetProvider Lists store resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} apiExposure Defines route categories for store. The router checks exposure separately from caller permissions.
 * @property {Object} schemaPolicies Supplies named store policy fragments that nDatabase merges before schema inheritance.
 * @property {Object} backofficeApplicationInitialization Identifies store releases used by guided preparation before application activation.
 */
module.exports = {
  data: {
    "dataReleases": {
      "targetValidators": {
        "store": "DefaultStoreContextService"
      },
      "contributionDefaults": {
        "store": {
          "accessDefinitions": {
            "$config": "replace",
            "value": [
              "permissionCatalogue",
              "salesChannelManagementPermission",
              "accessGroups"
            ]
          }
        }
      }
    }
  },
  // Inert inventory; an allowed local server must explicitly select this capability.
  dataResetProvider: {
    contributions: {
      store: {
        serviceNames: {
          DefaultPointOfServiceService: true,
          DefaultSalesChannelService: true,
          DefaultStoreService: true,
        },
      },
    },
  },

  apiExposure: { categories: { storePlacementRead: { receiverSelectable: true } } },
  schemaPolicies: {
    store: {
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
      store: {
        "store:accessGroups": {
          "kind": "Store operator access",
          "required": true,
          "trigger": "USER"
        }
      },
    },
  },
};
