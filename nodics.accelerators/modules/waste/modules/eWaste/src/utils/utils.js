/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module eWaste/utils/utils
 * @description Resolves the application identity used to scope durable Waste records.
 * @layer module
 * @owner eWaste
 * @override Project modules may add or replace eWaste utility helpers when shared content behavior is needed outside services.
 */
const journeyDefaults = require('../../config/properties').eWaste.journey;

const { serviceClient, servicePost } = require("../../../../../../../nodics.foundation/modules/nService/src/utils/utils");
const commerce = 'eWaste.targetAuthorities.commerce';
const outcomeRead = {
  authority: 'eWaste.targetAuthorities.engagement',
  when: d => d.available('commsApi'),
};
const outcomeSend = {
  authority: outcomeRead.authority,
  when: d => outcomeRead.when(d) && [true, null].includes(d.setting('eWaste', 'eWaste', 'outcomeCommunication.enabled')),
};

module.exports = {
  /** Reuse the marketplace ownership settings for selection and evidence. */
  wasteSaleSettings: function (discovery) {
    return discovery.setting('eWaste', 'eWaste', 'marketplace.digitalOwnership');
  },
  /** Select the active listing operation from the application router. */
  canListWaste: function (discovery) {
    return discovery.accepts('eWaste', require('../router/routers').eWaste.internalDigitalListing.internalDigitalListingInvoke);
  },
  /** Require both the selected sale and its active API. */
  canTransferWaste: function (discovery) {
    return require('../service/defaultEWasteDigitalSaleService').saleSelected(module.exports.wasteSaleSettings(discovery)) &&
      discovery.accepts('eWaste', require('../router/routers').eWaste.internalDigitalSale.internalDigitalSaleInvoke);
  },
  /** Resolve the internal Communication method and bind its original intent. */
  wasteOutcomeRequest: function (method, intentCode) {
    const route = require("../../../../../../../nodics.communication/modules/commsApi/src/router/routers").commsApi.internal[method];
    if (route?.method !== 'POST' || route.controller !== 'DefaultCommunicationApiController')
      throw new Error('Invalid communication operation');
    return { moduleName: 'commsApi', apiName: intentCode === undefined ? route.key :
      route.key.replace(':intentCode', encodeURIComponent(intentCode)) };
  },
  /** The submitted photo must be resolvable by the selected Staged Media receiver. */
  wastePhotoReference: serviceClient(() => ({ ...servicePost("media",
      require("../../../../../../../nodics.wcms/modules/media/src/router/routers").media.referenceLookup.validate), publication: 'STAGED' }), {
    authority: 'eWaste.targetAuthorities.wcms',
  }),
  /** Transfer checks the wallet before consulting the ledger. */
  saleWallet: serviceClient(() => servicePost("loyaltyApi",
      require("../../../../../../../nodics.loyalty/modules/loyaltyApi/src/router/routers").loyaltyApi.internal.walletEvidence), { when: d => module.exports.canTransferWaste(d) }),
  /** A wallet balance alone cannot prove a prior reward. */
  saleLedger: serviceClient(() => servicePost("loyaltyApi",
      require("../../../../../../../nodics.loyalty/modules/loyaltyApi/src/router/routers").loyaltyApi.internal.ledgerEvidence), { when: d => module.exports.canTransferWaste(d) }),
  /** Both sale and listing can require ownership proof. */
  saleOwnership: serviceClient(() => servicePost("digitalCore",
      require("../../../../../../../nodics.commerce/modules/digitalCommerce/modules/digitalCore/src/router/routers").digitalCore.ownershipEvidence.queryOwnershipEvidence), {
    authority: commerce, when: d => module.exports.canListWaste(d) || module.exports.canTransferWaste(d),
  }),
  /** Refuse an incompatible evidence route at discovery and at the time of the call. */
  saleCustomer: serviceClient(settings => {
    const request = servicePost("profile",
        require("../../../../../../../nodics.platform/modules/profile/src/router/routers").profile.references.customerEvidence);
    if (settings && (!Object.hasOwn(settings, 'customerEvidenceApiName') ||
        settings.customerEvidenceApiName === request.apiName)) return request;
  }, {
    when: d => (module.exports.canListWaste(d) || module.exports.canTransferWaste(d)) && d.receiverEnabled('profile', 'profileCustomerEvidence.enabled'),
    inputs: d => [module.exports.wasteSaleSettings(d)],
  }),
  /** Listing checks the approved price row separately from ownership. */
  listingPriceRow: serviceClient(() => servicePost("pricing",
      require("../../../../../../../nodics.commerce/modules/baseCommerce/modules/pricing/src/router/routers").pricing.policyPublicationTarget.rowEvidence), { authority: commerce, when: d => module.exports.canListWaste(d) }),
  /** Browse a published auction using its public projection. */
  auctionPointer: serviceClient(() => servicePost("bidding",
      require("../../../../../../../nodics.commerce/modules/bidding/src/router/routers").bidding.auctions.publicPublication), { authority: commerce }),
  /** Store terms are resolved separately from the publication pointer. */
  auctionStoreTerms: serviceClient(() => servicePost("bidding",
      require("../../../../../../../nodics.commerce/modules/bidding/src/router/routers").bidding.auctions.publicStoreTerms), { authority: commerce }),
  /** Check an existing outcome without sending. */
  diagnoseCommunication: serviceClient(intent => module.exports.wasteOutcomeRequest('diagnoseCommunication', intent), outcomeRead),
  /** Resolve an uncertain outcome using the original intent. */
  resolveCommunication: serviceClient(intent => module.exports.wasteOutcomeRequest('resolveCommunication', intent), outcomeRead),
  /** Send an enabled outcome. */
  requestCommunication: serviceClient(intent => module.exports.wasteOutcomeRequest('requestCommunication', intent), outcomeSend),
  /** Retry only the original intent. */
  retryCommunication: serviceClient(intent => module.exports.wasteOutcomeRequest('retryCommunication', intent), outcomeSend),
  /** Each employee entry can reach settlement. Both owner pins must select the same Loyalty receiver. */
  reviewRewards: serviceClient(() => require("../../../../../../../nodics.waste/modules/wasteReward/src/utils/utils").rewardSettlementCommands(), {
    when: d => {
      if (!d.available('loyaltyApi')) return false;
      const { experience, reviewWorkspace } = require('../router/routers').eWaste;
      if (![experience.review, reviewWorkspace.recover, reviewWorkspace.settlement]
        .some(route => d.acceptsEmployee('eWaste', route))) return false;
      const allowed = pin => pin === undefined || (pin?.publication === 'OPERATIONAL' &&
        Object.keys(pin).every(key => ['publication', 'server', 'environment'].includes(key)) &&
        d.available('loyaltyApi', 'OPERATIONAL', pin));
      return allowed(d.setting('eWaste', 'eWaste', 'targetAuthorities.loyalty')) &&
        allowed(d.setting('wasteReward', 'wasteMaterialValue', 'loyalty')?.targetAuthority);
    },
  }),
  /** Returns the effective customer message bound, including earlier deployments with no explicit selection. */
  conversationMessageLimit: function (journey) {
    const ceiling = journeyDefaults.conversationMaximumCharacters;
    const selected = journey?.conversationMaximumCharacters;
    if (selected === undefined) return ceiling;
    if (!Number.isSafeInteger(selected) || selected < 1 || selected > ceiling)
      throw Object.assign(new Error("Invalid customer guidance message limit"), { code: "ERR_EWASTE_JOURNEY_UNAVAILABLE" });
    return selected;
  },
  /** Preserves explicit application scopes on older deployments. */
  applicationCode: function (settings) {
    if (settings && Object.hasOwn(settings, "applicationCode")) return settings.applicationCode;
    return settings?.application?.code;
  },
};
