/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module bidding/config/properties.js
 * @description Defines deployment-owned bidding eligibility and exact negotiation policy.
 * @layer config
 * @owner bidding
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The bidding defaults remain the base.
 * @property {Object} tooling Registers commands supplied by this module for the Nodics CLI.
 * @property {Object} communication Contributes dispatch eligibility, message resources or provider settings for communications.
 * @property {Object} dataResetProvider Lists bidding resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} bidding Bounds auction bids and identifies the services used to verify participants and offers.
 * @property {Object} schemaPolicies Supplies named bidding policy fragments that nDatabase merges before schema inheritance.
 * @property {Object} backofficeApplicationInitialization Identifies bidding releases used by guided preparation before application activation.
 * @property {Object} data Registers bidding installation handlers and selectable release sections.
 */
module.exports = {
  tooling: {
    commands: {
      "acceptance:bidding-auction": {
        acceptanceContract: true,
        projectHome: true,
        handler: "@nTooling/node-script",
        script: "src/service/acceptance/defaultBiddingAuctionAcceptanceService.mjs",
      },
    },
  },
  communication: {
    dispatchEligibilityOwners: { bidding: {
      AUCTION_SELECTED: "DefaultBiddingAuctionNotificationService",
      AUCTION_CANCELLED: "DefaultBiddingAuctionNotificationService",
      AUCTION_UNSELECTED_RELEASED: "DefaultBiddingAuctionNotificationService",
      AUCTION_WINNER_PENDING: "DefaultBiddingAuctionNotificationService",
      AUCTION_UNSOLD: "DefaultBiddingAuctionNotificationService",
    } },
  },
  // Inert inventory; an allowed local server must explicitly select this capability.
  dataResetProvider: {
    contributions: {
      bidding: {
        serviceNames: {
          DefaultCheckoutBidService: true,
          DefaultBiddingAuctionRoundService: true,
        },
      },
    },
  },

  bidding: {
    policyVersion: "bid-v2",
    holdTiming: "CHECKOUT_AFTER_ACCEPTANCE",
    validitySeconds: 86400,
    amountScale: 2,
    maximumAmount: "1000000",
    stores: {},
    identityService: "DefaultBiddingIdentityService",
    offerService: "DefaultBiddingOfferService",
    locale: "en",
    orderCodePrefix: "BID_ORDER_",
    profileTransport: { moduleName: "profile", targetAuthority: { publication: "OPERATIONAL" },
      apiVersion: "v0", timeoutMs: 10000, maxAttempts: 1, followRedirects: false, rejectUnauthorized: true },
    acceptance: { requestTimeoutMs: 30000, maximumDuePages: 100, deadlineSafetyMs: 25 },
    auction: {
      holdTiming: "RESERVE_ON_BID",
      graceHours: 24,
      maximumBids: 1000,
      maximumCommands: 10000,
      duePageSize: 100,
      scheduler: { enabled: false, startNode: "DefaultBiddingCloseService.sweep", maximumPages: 10,
        target: { moduleName: "bidding", targetAuthority: { publication: "OPERATIONAL" },
          apiVersion: "v0", timeoutMs: 60000, maxAttempts: 1 } },
      notifications: {
        enabled: false, qualified: false, maximumRecipients: 100, maximumEventsPerRun: 50, timeoutMs: 15000,
        allowInsecureLoopback: false, locale: "en",
        templates: { SELECTED: "bidding.auction.selected", CANCELLED: "bidding.auction.cancelled", UNSOLD: "bidding.auction.unsold",
          UNSELECTED_RELEASED: "bidding.auction.unselectedReleased", WINNER_PENDING: "bidding.auction.winnerPending" },
      },
      portsService: "DefaultBiddingAuctionPortsService",
      spendService: "DefaultCommerceParticipantSpendService",
      checkoutService: "DefaultCheckoutAuctionService",
      listingService: "DefaultDigitalCommerceAuctionService",
      loyaltyTarget: {
        moduleName: "loyaltyApi",
        targetAuthority: { publication: "OPERATIONAL" },
        apiVersion: "v0",
        timeoutMs: 10000,
        maxAttempts: 1,
      },
      fundsPaths: {
        qualify: "/auction-funds/qualify",
        inspect: "/auction-funds/inspect",
        reserve: "/auction-funds/reserve",
        adjust: "/auction-funds/adjust",
        release: "/auction-funds/release",
      },
    },
  },
  schemaPolicies: {
    bidding: {
      operational: {
        accessGroups: {
          adminGroup: 10,
          commerceOperatorUserGroup: 10,
          serviceAccountUserGroup: 10,
        },
      },
    },
  },

  backofficeApplicationInitialization: {
    preparationReleases: {
      bidding: {
        "bidding:permissionCatalogue": {
          "kind": "Enterprise role definition prerequisite",
          "required": true,
          "trigger": "USER"
        },
        "bidding:participantTransactionAccess": {
          "kind": "Enterprise role definition prerequisite",
          "required": true,
          "trigger": "USER"
        }
      },
    },
  },
  data: {
    dataReleases: {
      installers: { BIDDING_AUCTION_STORE_POLICY: "DefaultBiddingStorePolicyService" },
      contributionDefaults: {
        bidding: {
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
