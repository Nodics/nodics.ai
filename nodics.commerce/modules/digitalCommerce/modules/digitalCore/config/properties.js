/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module digitalCore/config/properties
 * @description Defines Digital Commerce capability and schema access policies.
 * @layer config
 * @owner digitalCore
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The digitalCore defaults remain the base.
 * @property {Object} tooling Registers commands supplied by this module for the Nodics CLI.
 * @property {Object} communication Contributes dispatch eligibility, message resources or provider settings for communications.
 * @property {Object} process Registers owner actions available to workflow definitions.
 * @property {Object} dataResetProvider Lists digitalCore resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} digitalCore Governs entitlement issuance, settlement and access to digital purchases.
 * @property {Object} schemaPolicies Supplies named digitalCore policy fragments that nDatabase merges before schema inheritance.
 * @property {Object} apiExposure Defines route categories for digitalCore. The router checks exposure separately from caller permissions.
 * @property {Object} backofficeApplicationInitialization Identifies digitalCore releases used by guided preparation before application activation.
 * @property {Object} backofficeFunctionalModuleActivationData Lists data prerequisites for activating a functional module through BackOffice.
 * @property {Object} data Describes the release sections that other modules can select for digitalCore.
 */
module.exports = {
  tooling: {
    commands: {
      "acceptance:digital-whole-bundle-gift": {
        acceptanceContract: true,
        projectHome: true,
        handler: "@nTooling/node-script",
        script: "src/service/acceptance/defaultDigitalWholeBundleGiftAcceptanceService.mjs",
      },
      "acceptance:digital-fixed-bundle-sale": {
        acceptanceContract: true,
        projectHome: true,
        handler: "@nTooling/node-script",
        script: "src/service/acceptance/defaultDigitalFixedBundleSaleAcceptanceService.mjs",
        policy: { requestTimeoutMs: 30000 },
      },
      "acceptance:digital-bundle-publication": {
        acceptanceContract: true,
        projectHome: true,
        handler: "@nTooling/node-script",
        script: "src/service/acceptance/defaultDigitalBundlePublicationAcceptanceService.mjs",
        policy: { requestTimeoutMs: 30000 },
      },
      "acceptance:digital-coupon-reminder-source": {
        acceptanceContract: true,
        projectHome: true,
        handler: "@nTooling/node-script",
        script: "src/service/acceptance/defaultDigitalCouponReminderSourceAcceptanceService.mjs",
        policy: { requestTimeoutMs: 30000, maximumSources: 100 },
      },
    },
  },
  communication: {
    dispatchEligibilityOwners: {
      digitalCore: { DIGITAL_COUPON_EXPIRING: {
        moduleName: "digitalCore", serviceName: "DefaultDigitalCouponReminderDeliveryService",
        targetAuthority: { publication: "OPERATIONAL" }, apiName: "/internal/coupons/reminder-dispatch-eligibility",
      },
        DIGITAL_BUNDLE_GIFT_PENDING: "DefaultDigitalBundleGiftNotificationService",
        DIGITAL_BUNDLE_GIFT_CANCELLED: "DefaultDigitalBundleGiftNotificationService",
        DIGITAL_BUNDLE_GIFT_ACCEPTED: "DefaultDigitalBundleGiftNotificationService",
        DIGITAL_BUNDLE_GIFT_DECLINED: "DefaultDigitalBundleGiftNotificationService",
        DIGITAL_BUNDLE_GIFT_EXPIRED: "DefaultDigitalBundleGiftNotificationService" },
    },
  },
  process: {
    actionAdapters: {
      definitions: {
        "digitalCore.couponExpirySweep": {
          requiresScheduledTrigger: true,
          remote: { target: "digitalCore", targetAuthority: { publication: "OPERATIONAL" },
            apiName: "/workflow/actions/couponExpirySweep" },
        },
      },
    },
  },
  // Inert inventory; an allowed local server must explicitly select this capability.
  dataResetProvider: {
    contributions: {
      digitalCore: {
        serviceNames: {
          DefaultDigitalDeliveryService: true,
          DefaultDigitalEntitlementService: true,
          DefaultDigitalProductBindingService: true,
          DefaultDigitalReversalService: true,
        },
      },
    },
  },

  digitalCore: {
    couponAccess: {
      maximumOwnEntitlements: 100,
      profile: { targetAuthority: { publication: "OPERATIONAL" }, timeoutMilliseconds: 15000 },
    },
    bundleListings: {
      // Active listing contexts select business destinations. Deployment metadata identifies admitted owners.
      productTarget: { moduleName: "product", targetAuthority: { publication: "STAGED" },
        apiVersion: "v0", timeoutMs: 15000, maxAttempts: 1 },
      pricingService: "DefaultPricingBundleListingService",
      // Read-only composition projects governed bindings, never configured business IDs.
      contexts: {
        maximumRecords: 100, maximumCategories: 100, maximumConfiguredBound: 10000,
        validation: { identifierPattern: '^[A-Za-z0-9][A-Za-z0-9_.:@-]{0,191}$', maximumNameLength: 180 },
      },
    },
    couponReminders: {
      validation: {
        leadTimeSeconds: { minimum: 1, maximum: 31536000 }, maximumCandidates: { minimum: 1, maximum: 1000 },
        maximumTriggerAgeSeconds: { minimum: 1, maximum: 3600 },
        claimResponseBytes: { minimum: 1, maximum: 1048576 },
      },
      leadTimeSeconds: 86400,
      maximumCandidates: 200,
      maximumTriggerAgeSeconds: 300,
      actionAuthority: { targetAuthority: { publication: "OPERATIONAL" }, timeoutMs: 10000, maxResponseBytes: 32768 },
      delivery: {
        validation: { timeoutMs: { minimum: 1, maximum: 60000 }, maximumRecipients: { minimum: 1, maximum: 100 } },
        communicationConnectionName: null,
        timeoutMs: 10000, maximumRecipients: 20,
        channel: "IN_APP", locale: "en", templateCode: "DIGITAL_COUPON_EXPIRING_IN_APP",
      },
    },
    bundleSettlement: {
      loyalty: { targetAuthority: { publication: "OPERATIONAL" }, timeoutMs: 15000 },
      maximumPaymentRecords: 16,
    },
    giftNotifications: {
      enabled: false, qualified: false, sourceCallers: [],
      validation: { timeoutMs: { minimum: 1, maximum: 60000 }, maximumRecipients: { minimum: 1, maximum: 100 } },
      timeoutMs: 10000, maximumRecipients: 20,
      locale: "en", channel: "IN_APP",
      templates: {
        PENDING: "DIGITAL_BUNDLE_GIFT_PENDING_IN_APP", CANCELLED: "DIGITAL_BUNDLE_GIFT_CANCELLED_IN_APP",
        ACCEPTED: "DIGITAL_BUNDLE_GIFT_ACCEPTED_IN_APP", DECLINED: "DIGITAL_BUNDLE_GIFT_DECLINED_IN_APP",
        EXPIRED: "DIGITAL_BUNDLE_GIFT_EXPIRED_IN_APP",
      },
    },
    couponAcquisition: {
      maximumCertificates: 100,
      sourcePageSize: 200,
      maximumSourcePages: 100,
      maximumSnapshotAgeSeconds: 300,
    },
    enterpriseParticipation: {
      validation: { length: { minimum: 1, maximum: 10000 }, readPageSize: { minimum: 2, maximum: 100 } },
      couponPurchasingEnabled: true,
      maximumReasonLength: 500,
      maximumCommandKeyLength: 200,
      exactReadPageSize: 2,
      maximumCopyLength: 1000,
    },
    bundles: {
      validation: {
        giftExpirySeconds: { minimum: 1, maximum: 31536000 }, capacity: { minimum: 1, maximum: 100000 },
        timeoutMs: { minimum: 1, maximum: 60000 },
      },
      maximumComponents: 100,
      commandRecovery: { maximumKeyLength: 200, exactReadPageSize: 2 },
      giftPageSize: 24,
      maximumGiftPageSize: 100,
      giftExpirySeconds: 259200,
      giftExpirySweep: { maximumOperations: 100, pageSize: 50 },
      giftExpiryScheduler: {
        enabled: false, maximumBatches: 10,
        target: { moduleName: "digitalCore", targetAuthority: { publication: "OPERATIONAL" },
          apiVersion: "v0", apiName: "/internal/bundles/gifts/expire", timeoutMs: 60000, maxAttempts: 1 },
      },
      ownerAuthorityService: "DefaultDigitalBundleAuthorityService",
      certificatePageSize: 25,
      profile: { targetAuthority: { publication: "OPERATIONAL" }, timeoutMilliseconds: 15000 },
      componentProviders: { CERTIFICATE: "DefaultDigitalCertificateComponentService", REALIZED_CARBON: "DefaultDigitalCarbonComponentService" },
      carbon: {
        qualified: null,
        targetAuthority: { publication: "OPERATIONAL" },
        timeoutMilliseconds: 15000,
        maximumHoldingPages: 100,
      },
      enterpriseGiftingEnabled: true,
      enterpriseReceivingEnabled: true,
    },
    maximumCouponUnitsPerCheckout: 100,
    digitalOwnership: {
      enabled: null,
      qualified: false,
      timeoutMilliseconds: 15000,
    },
    notifications: {
      presentation: { noExpiry: "No expiry" },
      allowInsecureLoopback: false,
      enabled: false,
      qualified: false,
      workspaceQualified: false,
      timeoutMilliseconds: 10000,
      recipientService: "DefaultDigitalCommerceNotificationRecipientService",
      recipientResolution: {
        qualified: false,
        timeoutMilliseconds: 10000,
        allowInsecureLoopback: false,
      },
      events: { PURCHASED: [], REFUNDED: [] },
    },
    merchantRedemption: {
      enabled: null,
      providerService: "DefaultDigitalCommerceMerchantScreenProviderService",
      pricedProvider: { qualified: false },
      storeScope: { enabled: null, qualified: null },
    },
  },
  schemaPolicies: {
    digitalCore: {
      listingContext: { accessGroups: { adminGroup: 10, serviceAccountUserGroup: 10 } },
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

  apiExposure: {
    categories: {
      commerceBundleMaintenance: { enabled: false },
      commerceOwnershipEvidence: { receiverSelectable: true },
      commerceCouponAcquisitionEvidence: { receiverSelectable: true },
      commerceNotificationManagement: { enabled: false },
      commerceNotificationSources: { enabled: false },
    },
  },
  backofficeApplicationInitialization: {
    preparationReleases: {
      digitalCore: {
        "digitalCore:bundleParticipantPermissions": {
          "kind": "Digital bundle participant permissions",
          "required": true,
          "trigger": "USER"
        },
        "digitalCore:participantAccessGroups": {
          "kind": "Digital bundle customer participation access",
          "required": true,
          "trigger": "USER"
        },
        "digitalCore:enterpriseParticipationAccess": {
          "kind": "Internal capability definition prerequisite",
          "required": true,
          "trigger": "USER"
        },
        "digitalCore:enterpriseRoles": {
          "kind": "Enterprise role definition prerequisite",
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
              "code": "digitalCore:couponReminderWorkflow",
              "targetModule": "workflow"
            },
            {
              "code": "digitalCore:couponReminderTrigger",
              "targetModule": "workflow"
            },
            {
              "code": "digitalCore:couponReminderSchedule",
              "targetModule": "cronjob"
            }
          ]
        }
      }
    }
  },
  data: {
    dataReleases: {
      contributionDefaults: {
        digitalCore: {
          accessDefinitions: {
            "$config": "replace",
            "value": [
              "bundleParticipantPermissions",
              "participantAccessGroups",
              "enterpriseParticipationAccess",
              "enterpriseRoles",
              "permissionCatalogue",
              "participantReadAccess",
              "participantTransactionAccess",
              "enterpriseParticipationPermissions",
              "accessGroups"
            ]
          },
        },
      },
    },
  },
};
