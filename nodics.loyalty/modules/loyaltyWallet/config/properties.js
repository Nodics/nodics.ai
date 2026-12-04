/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module loyaltyWallet/config/properties
 * @description Defines loyaltyWallet schema access policy.
 * @layer config
 * @owner loyaltyWallet
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The loyaltyWallet defaults remain the base.
 */
module.exports = {
  tooling: {
    acceptance: {
      loyaltyPartnerRewardMock: { timeoutMs: 15000, maximumResponseBytes: 262144, maximumSelectionBytes: 16384 },
    },
    commands: {
      "acceptance:loyalty-partner-reward-mock": {
        acceptanceContract: true,
        projectHome: true,
        handler: "@nTooling/node-script",
        script: "src/service/acceptance/defaultLoyaltyPartnerRewardMockAcceptanceService.mjs",
      },
      "acceptance:loyalty-participant-transfer": {
        acceptanceContract: true,
        projectHome: true,
        handler: "@nTooling/node-script",
        script: "src/service/acceptance/defaultLoyaltyParticipantTransferAcceptanceService.mjs",
      },
    },
  },
  loyalty: {
    reservationDecisions: { callers: [], maximumLedgerEntries: 10000 },
    transferNotifications: {
      enabled: false, qualified: false,
      timeoutMs: 5000, maxResponseBytes: 16384, allowInsecureLoopback: false, locale: "en", maximumRecipients: 20,
      sourcePermission: "loyalty.transfer.notification.source",
      templates: { SENDER: "LOYALTY_TRANSFER_SENT_IN_APP", RECIPIENT: "LOYALTY_TRANSFER_RECEIVED_IN_APP" },
    },
    auctions: {
      maximumCommands: 10000,
      biddingEvidence: {
        moduleName: "bidding",
        targetAuthority: { publication: "OPERATIONAL" }, apiVersion: "v0",
        apiName: "/auctions/funds-evidence", timeoutMs: 10000, maxAttempts: 1,
      },
      checkoutEvidence: {
        moduleName: "checkoutCore",
        targetAuthority: { publication: "OPERATIONAL" }, apiVersion: "v0",
        apiName: "/checkout/auction-funds/evidence", timeoutMs: 10000, maxAttempts: 1,
      },
    },
    participantWallet: { maximumBalances: 100, ledgerPageSize: 50 },
    enterpriseTestCredits: {
      enabled: null,
      provisioningEnabled: null,
      allowedEnvironments: null,
      maximumReasonLength: 500,
      platformAdministratorEvidencePath: { $config: "ref", path: "loyalty.transfers.platformAdministratorEvidencePath" },
    },
    partnerRewardConversion: {
      providers: { mock: "DefaultLoyaltyMockPartnerRewardProviderService" },
      mock: { enabled: null, outcome: "CREDITED", targetUnit: "SIMULATED_POINTS", quoteLifetimeMs: 60000 },
      selection: { maximumAccounts: 100, maximumRewardsPerIntegration: 100 },
    },
    transfers: {
      enabled: true,
      outgoingEnabled: true,
      incomingEnabled: true,
      feeAmount: "0",
      maximumAmount: null,
      maximumDailyAmount: null,
      maximumDailyCount: null,
      timeZone: "UTC",
      identityTimeoutMs: 10000,
      platformAdministratorEvidencePath: "/identity/platform-administrator/evidence",
      identityTarget: { moduleName: "profile", targetAuthority: { publication: "OPERATIONAL" }, apiVersion: "v0", maxAttempts: 1 },
      validation: { identityTimeoutMs: { minimum: 1, maximum: 60000 }, identityMaxAttempts: { minimum: 1, maximum: 1 } },
    },
    transactions: { enabled: null, moduleName: "loyaltyWallet" },
    sampleCredits: { maximumInstructions: 100 },
  },
  data: {
    dataReleases: {
      installers: {
        LOYALTY_SAMPLE_CREDITS: "DefaultLoyaltySampleCreditContributionService",
        LOYALTY_SAMPLE_CREDIT_APPROVALS: "DefaultLoyaltySampleCreditApprovalService",
      },
      contributionDefaults: {
        loyaltyWallet: {
          accessDefinitions: {
            "$config": "replace",
            "value": [
              "specialAccessRoles",
              "participantAccessGroups",
              "enterpriseParticipationAccess",
              "specialAccessGroups",
              "permissionCatalogue",
              "transferPermissions",
              "participantReadAccess",
              "participantTransactionAccess"
            ]
          },
        },
      },
    },
  },
  communication: {
    dispatchEligibilityOwners: {
      loyaltyWallet: { LOYALTY_TRANSFER_COMPLETED: "DefaultLoyaltyTransferNotificationService" },
    },
  },
  schemaPolicies: {
    loyaltyWallet: {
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
      loyaltyWallet: {
        serviceNames: {
          DefaultLoyaltyWalletRewardBalanceService: true,
          DefaultLoyaltyWalletService: true,
        },
      },
    },
  },
  backofficeApplicationInitialization: {
    preparationReleases: {
      loyaltyWallet: {
        "loyaltyWallet:participantAccessGroups": {
          "kind": "Loyalty customer participation access",
          "required": true,
          "trigger": "USER",
          "dataType": "init"
        },
        "loyaltyWallet:enterpriseParticipationAccess": {
          "kind": "Internal capability definition prerequisite",
          "required": true,
          "trigger": "USER",
          "dataType": "init"
        },
        "loyaltyWallet:specialAccessRoles": {
          "kind": "Circa Local demo credit role",
          "required": true,
          "trigger": "USER",
          "dataType": "init"
        }
      },
    },
  },
};
