/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module fulfillmentCore/config/properties
 * @description Defines Commerce capability and schema access policies.
 * @layer config
 * @owner fulfillmentCore
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The fulfillmentCore defaults remain the base.
 * @property {Object} dataResetProvider Lists fulfillmentCore resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} fulfillmentCore Configures item simulation, physical operations, shipping options and carrier integration.
 * @property {Object} schemaPolicies Supplies named fulfillmentCore policy fragments that nDatabase merges before schema inheritance.
 */
module.exports = {
  // Inert inventory; an allowed local server must explicitly select this capability.
  dataResetProvider: {
    contributions: {
      fulfillmentCore: {
        serviceNames: {
          DefaultConsignmentService: true,
          DefaultFulfillmentExceptionService: true,
          DefaultFulfillmentReturnService: true,
          DefaultReturnInspectionService: true,
          DefaultReturnReceiptService: true,
          DefaultShipmentService: true,
          DefaultTrackingEventService: true,
          DefaultWarehouseTaskService: true,
        },
      },
    },
  },

  fulfillmentCore: {
    itemSimulation: {
      // Later config layers must select exact canonical environments; class alone grants nothing.
      enabled: false,
      environmentAllowlist: [],
    },
    physicalOperations: {
      evidenceMode: "MANUAL_ATTESTATION",
      maximumLines: 100,
      maximumReceipts: 100,
    },
    customerShipping: {
      methods: [],
      returnMethods: [],
    },
    carrierProvider: {
      enabled: false,
      sandboxOnly: true,
      liveQualified: false,
      endpoint: "",
      credentialReference: "",
      accountReference: "",
      timeoutMilliseconds: 5000,
    },
  },
  schemaPolicies: {
    fulfillmentCore: {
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
};
