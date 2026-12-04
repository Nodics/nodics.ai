/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module order/config/properties
 * @description Defines Commerce capability and schema access policies.
 * @layer config
 * @owner order
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The order defaults remain the base.
 */
module.exports = {
  // Inert inventory; an allowed local server must explicitly select this capability.
  dataResetProvider: {
    contributions: {
      order: {
        serviceNames: {
          DefaultCommerceOrderEntryService: true,
          DefaultCommerceOrderService: true,
          DefaultOrderHistoryService: true,
          DefaultOrderLifecycleCheckpointService: true,
          DefaultOrderLifecycleRequestService: true,
          DefaultOrderLifecycleVersionService: true,
          DefaultOrderReversalCalculationService: true,
        },
      },
    },
  },

  order: {
    disputes: { orderCodePrefixes: [], storeCodes: {} },
    refunds: { orderCodePrefixes: [], storeCodes: {}, ownerByStore: {}, ownerPorts: {} },
  },
  schemaPolicies: {
    order: {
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
      order: {
        "order:permissionCatalogue": {
          "kind": "Enterprise role definition prerequisite",
          "required": true,
          "trigger": "USER",
          "dataType": "init"
        },
        "order:participantTransactionAccess": {
          "kind": "Enterprise role definition prerequisite",
          "required": true,
          "trigger": "USER",
          "dataType": "init"
        },
        "order:participantReadAccess": {
          "kind": "Enterprise role definition prerequisite",
          "required": true,
          "trigger": "USER",
          "dataType": "init"
        },
        "order:businessAccessRoles": {
          "kind": "Order business access levels",
          "required": true,
          "trigger": "USER",
          "dataType": "init"
        },
        "order:enterpriseRoles": {
          "kind": "Enterprise role definition prerequisite",
          "required": true,
          "trigger": "USER",
          "dataType": "init"
        },
        "order:accessGroups": {
          "kind": "Axis access and refund review for predefined demo staff",
          "required": true,
          "trigger": "USER",
          "dataType": "init"
        }
      },
    },
  },
  data: {
    dataReleases: {
      installers: { ORDER_REVIEW_ADMISSION_POLICY: "DefaultOrderReviewPolicyService" },
      contributionDefaults: {
        order: {
          accessDefinitions: {
            "$config": "replace",
            "value": [
              "accessGroups",
              "permissionCatalogue",
              "refundExceptionApprovalPermission",
              "participantTransactionAccess",
              "participantReadAccess",
              "enterpriseRoles",
              "specialAccessGroups",
              "specialAccessRoles",
              "businessAccessRoles",
              "businessAccessGroups"
            ]
          },
        },
      },
    },
  },
};
