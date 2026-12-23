/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
"use strict";

/**
 * @module eWaste/schemas/schemas
 * @description Tenant-owned journey policies and private runtime receiver approvals.
 * @layer schema
 * @owner eWaste
 * @override A later active module can extend the existing schema declarations at src/schemas/schemas.js through the schema loader.
 */
const { serviceOperation, serviceRoutePermission } = require('../../../../../../../nodics.foundation/modules/nAuth/src/utils/utils');
const evidenceRoutes = require('../router/routers').eWaste;

module.exports = {
  eWaste: {
    eWasteRuntimeReceiverApproval: {
      super: "runtimeReceiverApprovalRecord",
      model: true,
      service: { enabled: true },
      runtimeReceiverApprovalScopes: {
        digitalOwnership: null,
        digitalOwnershipServicePrincipals: null,
      },
    },
    eWasteJourneyPolicy: {
      super: "base",
      model: true,
      isVersionedEnabled: false,
      service: { enabled: true },
      router: { enabled: false },
      cache: { enabled: false },
      event: { enabled: false },
      search: { enabled: false },
      accessGroups: { adminGroup: 10, serviceAccountUserGroup: 10 },
      indexes: { individual: { journeyPolicyIdentity: { name: "code", enabled: true, options: { unique: true } } } },
      backoffice: {
        operations: ["search", "read"],
        description: "Arrival distance and review handoff adopted through the reviewed eWaste data release.",
      },
      definition: {
        code: { type: "string", required: true, description: "The configured application code inside this tenant." },
        tenant: { type: "string", required: true, description: "The tenant served by this policy." },
        arrivalRadiusMetres: { type: "int", required: false, description: "Positive fallback distance in metres for collection centres without a dedicated distance. An omitted value inherits the eWaste default." },
        reviewAssignment: { type: "object", required: false, description: "Queue code and display label for new submissions. An omitted value leaves the submission unassigned." },
        channelAuthentication: { type: "object", required: false, description: "Exact application and channel admission and sign-in modes for this tenant." },
        photoMetadataSuggestionEnabled: { type: "bool", required: false, description: "Allows this application to send an item photo to its separately selected metadata suggestion provider." },
        outcomeCommunication: { type: "object", required: false, description: "Exact application decision governing new and retried review notifications, with the public Telegram detail destination when selected." },
      },
    },
    eWasteMarketplaceBinding: {
      super: "base",
      model: true,
      isVersionedEnabled: false,
      service: { enabled: true },
      router: { enabled: false },
      cache: { enabled: false },
      event: { enabled: false },
      search: { enabled: false },
      accessGroups: { adminGroup: 10, serviceAccountUserGroup: 10 },
      indexes: { individual: { marketplaceBindingIdentity: { name: "code", enabled: true, options: { unique: true } } } },
      backoffice: {
        operations: ["search", "read"],
        description: "Store and reward programme for this tenant's explicitly adopted eWaste application.",
      },
      definition: {
        code: { type: "string", required: true, description: "The application code inside this tenant." },
        tenant: { type: "string", required: true, description: "The tenant served by this binding." },
        storeCode: { type: "string", required: true, description: "The exact Commerce Store serving the application." },
        programCode: { type: "string", required: true, description: "The Loyalty programme used by the application." },
        rewardTypeCode: { type: "string", required: true, description: "The Loyalty reward type used by the programme." },
        listingHandoffEnabled: { type: "bool", required: false, description: "Current application and Store listing admission." },
        digitalOwnership: { type: "object", required: false, description: "Independent application and Store transfer enablement and integration qualification." },
      },
    },
  },
};

/** Only these owner operations can be delegated. Resolve caller placement from the active graph. */
module.exports.eWaste.eWasteDelegationControl = {
    super: 'runtimeDelegationControl', model: true, service: { enabled: true }, router: { enabled: false },
    delegationWorkspace: { label: 'Marketplace', permission: 'waste.review.approve', category: 'wasteInternal', order: 1860 },
    delegationActions: {
        "digitalOwnershipServicePrincipals": {
            "receiver": "OPERATIONAL",
            "choices": [
                {
                    "label": "Admit the runtime service identity",
                    "nativePrincipal": true
                }
            ]
        },
        "digitalOwnership": {
            "receiver": "OPERATIONAL",
            "choices": [
                {
                    "label": "Project marketplace assets",
                    "callerOperation": serviceOperation(evidenceRoutes.internalDigitalListing.internalDigitalListingInvoke),
                    "publication": "OPERATIONAL",
                    "enterprise": true,
                    "permissions": [
                        serviceRoutePermission(evidenceRoutes.internalDigitalListing.internalDigitalListingInvoke)
                    ]
                },
                {
                    "label": "Transfer a sold asset",
                    "callerOperation": serviceOperation(evidenceRoutes.internalDigitalSale.internalDigitalSaleInvoke),
                    "publication": "OPERATIONAL",
                    "enterprise": true,
                    "permissions": [
                        serviceRoutePermission(evidenceRoutes.internalDigitalSale.internalDigitalSaleInvoke)
                    ]
                },
                {
                    "label": "Read listing intent",
                    "callerOperation": serviceOperation(evidenceRoutes.listingHandoff.listingRequestProof),
                    "publication": "STAGED",
                    "enterprise": true,
                    "permissions": [
                        serviceRoutePermission(evidenceRoutes.listingHandoff.listingRequestProof)
                    ]
                }
            ]
        }
    },
};
