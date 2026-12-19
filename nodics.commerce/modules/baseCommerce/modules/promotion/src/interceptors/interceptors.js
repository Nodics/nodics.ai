/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module promotion/src/interceptors/interceptors
 * @description Separates Staged policy authoring from operational mutations.
 * @layer interceptor
 * @owner promotion
 * @override A later active module can contribute interceptor declarations at src/interceptors/interceptors.js and retain their pipeline ordering.
 */
module.exports = {
  reportChannelCatalogueSave: {
    type: 'schema', item: 'promotionReportChannelCatalogue', trigger: 'preSave', active: 'true', index: -70,
    handler: 'DefaultPromotionReportChannelContributionService.guardSave',
  },
  reportChannelCatalogueUpdate: {
    type: 'schema', item: 'promotionReportChannelCatalogue', trigger: 'preUpdate', active: 'true', index: -70,
    handler: 'DefaultPromotionReportChannelContributionService.fail',
  },
  reportChannelCatalogueRemove: {
    type: 'schema', item: 'promotionReportChannelCatalogue', trigger: 'preRemove', active: 'true', index: -70,
    handler: 'DefaultPromotionReportChannelContributionService.fail',
  },
  couponOfferSave: {
    type: 'schema', item: 'promotion', trigger: 'preSave', active: 'true', index: -70,
    handler: 'DefaultCouponOfferService.protect',
  },
  couponOfferUpdate: {
    type: 'schema', item: 'promotion', trigger: 'preUpdate', active: 'true', index: -70,
    handler: 'DefaultCouponOfferService.protect',
  },
  couponOfferRemove: {
    type: 'schema', item: 'promotion', trigger: 'preRemove', active: 'true', index: -70,
    handler: 'DefaultCouponOfferService.protectRemove',
  },
  promotionBudgetReceiptSave: {
    type: 'schema', item: 'promotionBudgetLedger', trigger: 'preSave', active: 'true', index: -60,
    handler: 'DefaultPromotionBudgetMutationService.protectSave',
  },
  promotionBudgetReceiptUpdate: {
    type: 'schema', item: 'promotionBudgetLedger', trigger: 'preUpdate', active: 'true', index: -60,
    handler: 'DefaultPromotionBudgetMutationService.protect',
  },
  promotionBudgetReceiptRemove: {
    type: 'schema', item: 'promotionBudgetLedger', trigger: 'preRemove', active: 'true', index: -60,
    handler: 'DefaultPromotionBudgetMutationService.protectRemove',
  },
  couponSecretSave: {
    type: 'schema', item: 'coupon', trigger: 'preSave', active: 'true', index: -60,
    handler: 'DefaultCouponSecureIssuanceService.protectSave',
  },
  couponSecretUpdate: {
    type: 'schema', item: 'coupon', trigger: 'preUpdate', active: 'true', index: -60,
    handler: 'DefaultCouponSecureIssuanceService.protect',
  },
  couponSecretRemove: {
    type: 'schema', item: 'coupon', trigger: 'preRemove', active: 'true', index: -60,
    handler: 'DefaultCouponSecureIssuanceService.protectRemove',
  },
  couponPurchasedRightsSave: {
    type: 'schema', item: 'coupon', trigger: 'preSave', active: 'true', index: -55,
    handler: 'DefaultPromotionOperationService.protectPurchasedRights',
  },
  couponPurchasedRightsUpdate: {
    type: 'schema', item: 'coupon', trigger: 'preUpdate', active: 'true', index: -55,
    handler: 'DefaultPromotionOperationService.protectPurchasedRights',
  },
  couponPurchasedRightsRemove: {
    type: 'schema', item: 'coupon', trigger: 'preRemove', active: 'true', index: -55,
    handler: 'DefaultPromotionOperationService.protectPurchasedRights',
  },
  couponIssuanceSave: {
    type: 'schema', item: 'couponBatch', trigger: 'preSave', active: 'true', index: -60,
    handler: 'DefaultCouponSecureIssuanceService.protectSave',
  },
  couponIssuanceUpdate: {
    type: 'schema', item: 'couponBatch', trigger: 'preUpdate', active: 'true', index: -60,
    handler: 'DefaultCouponSecureIssuanceService.protect',
  },
  couponIssuanceRemove: {
    type: 'schema', item: 'couponBatch', trigger: 'preRemove', active: 'true', index: -60,
    handler: 'DefaultCouponSecureIssuanceService.protectRemove',
  },
  promotionBudgetAdmissionSave: {
    type: "schema", item: "promotion", trigger: "preSave", active: "true", index: -50,
    handler: "DefaultPromotionBudgetAdmissionService.protectSave",
  },
  promotionBudgetAdmissionUpdate: {
    type: "schema", item: "promotion", trigger: "preUpdate", active: "true", index: -50,
    handler: "DefaultPromotionBudgetAdmissionService.protect",
  },
  promotionBudgetAdmissionRemove: {
    type: "schema", item: "promotion", trigger: "preRemove", active: "true", index: -50,
    handler: "DefaultPromotionBudgetAdmissionService.protectRemoval",
  },
  couponSellerProofSave: {
    type: "schema",
    item: "coupon",
    trigger: "preSave",
    active: "true",
    index: -40,
    handler: "DefaultCouponSellerAuthorizationService.protectCoupon",
  },
  couponSellerProofUpdate: {
    type: "schema",
    item: "coupon",
    trigger: "preUpdate",
    active: "true",
    index: -40,
    handler: "DefaultCouponSellerAuthorizationService.protectCoupon",
  },
  couponSellerProofRemove: {
    type: "schema",
    item: "coupon",
    trigger: "preRemove",
    active: "true",
    index: -40,
    handler: "DefaultCouponSellerAuthorizationService.protectCoupon",
  },
  couponSellerConsentSave: {
    type: "schema",
    item: "promotion",
    trigger: "preSave",
    active: "true",
    index: -40,
    handler: "DefaultCouponSellerAuthorizationService.protect",
  },
  couponSellerConsentUpdate: {
    type: "schema",
    item: "promotion",
    trigger: "preUpdate",
    active: "true",
    index: -40,
    handler: "DefaultCouponSellerAuthorizationService.protect",
  },
  couponSellerConsentRemove: {
    type: "schema",
    item: "promotion",
    trigger: "preRemove",
    active: "true",
    index: -40,
    handler: "DefaultCouponSellerAuthorizationService.protectRemove",
  },
  promotionPublicationpreSave: {
    type: "schema",
    item: "promotion",
    trigger: "preSave",
    active: "true",
    index: -30,
    handler: "DefaultPromotionPublicationService.validateSourceAuthoring",
  },
  promotionPublicationpreUpdate: {
    type: "schema",
    item: "promotion",
    trigger: "preUpdate",
    active: "true",
    index: -30,
    handler: "DefaultPromotionPublicationService.validateSourceAuthoring",
  },
  promotionpreSave: {
    type: "schema",
    item: "promotion",
    trigger: "preSave",
    active: "true",
    index: -20,
    handler: "DefaultPromotionOperationService.validatePolicyAuthoring",
  },
  promotionpreUpdate: {
    type: "schema",
    item: "promotion",
    trigger: "preUpdate",
    active: "true",
    index: -20,
    handler: "DefaultPromotionOperationService.validatePolicyAuthoring",
  },
  couponBatchpreSave: {
    type: "schema",
    item: "couponBatch",
    trigger: "preSave",
    active: "true",
    index: -20,
    handler: "DefaultPromotionOperationService.requireOperationalRuntime",
  },
  couponBatchpreUpdate: {
    type: "schema",
    item: "couponBatch",
    trigger: "preUpdate",
    active: "true",
    index: -20,
    handler: "DefaultPromotionOperationService.requireOperationalRuntime",
  },
  couponBatchpreRemove: {
    type: "schema",
    item: "couponBatch",
    trigger: "preRemove",
    active: "true",
    index: -20,
    handler: "DefaultPromotionOperationService.requireOperationalRuntime",
  },
  couponpreSave: {
    type: "schema",
    item: "coupon",
    trigger: "preSave",
    active: "true",
    index: -20,
    handler: "DefaultPromotionOperationService.requireOperationalRuntime",
  },
  couponpreUpdate: {
    type: "schema",
    item: "coupon",
    trigger: "preUpdate",
    active: "true",
    index: -20,
    handler: "DefaultPromotionOperationService.requireOperationalRuntime",
  },
  couponpreRemove: {
    type: "schema",
    item: "coupon",
    trigger: "preRemove",
    active: "true",
    index: -20,
    handler: "DefaultPromotionOperationService.requireOperationalRuntime",
  },
  promotionBudgetLedgerpreSave: {
    type: "schema",
    item: "promotionBudgetLedger",
    trigger: "preSave",
    active: "true",
    index: -20,
    handler: "DefaultPromotionOperationService.requireOperationalRuntime",
  },
  promotionBudgetLedgerpreUpdate: {
    type: "schema",
    item: "promotionBudgetLedger",
    trigger: "preUpdate",
    active: "true",
    index: -20,
    handler: "DefaultPromotionOperationService.requireOperationalRuntime",
  },
  promotionBudgetLedgerpreRemove: {
    type: "schema",
    item: "promotionBudgetLedger",
    trigger: "preRemove",
    active: "true",
    index: -20,
    handler: "DefaultPromotionOperationService.requireOperationalRuntime",
  },
  promotionRedemptionpreSave: {
    type: "schema",
    item: "promotionRedemption",
    trigger: "preSave",
    active: "true",
    index: -20,
    handler: "DefaultPromotionOperationService.requireOperationalRuntime",
  },
  promotionRedemptionpreUpdate: {
    type: "schema",
    item: "promotionRedemption",
    trigger: "preUpdate",
    active: "true",
    index: -20,
    handler: "DefaultPromotionOperationService.requireOperationalRuntime",
  },
  promotionRedemptionpreRemove: {
    type: "schema",
    item: "promotionRedemption",
    trigger: "preRemove",
    active: "true",
    index: -20,
    handler: "DefaultPromotionOperationService.requireOperationalRuntime",
  },
  discountDecisionpreSave: {
    type: "schema",
    item: "discountDecision",
    trigger: "preSave",
    active: "true",
    index: -20,
    handler: "DefaultPromotionOperationService.requireOperationalRuntime",
  },
  discountDecisionpreUpdate: {
    type: "schema",
    item: "discountDecision",
    trigger: "preUpdate",
    active: "true",
    index: -20,
    handler: "DefaultPromotionOperationService.requireOperationalRuntime",
  },
  discountDecisionpreRemove: {
    type: "schema",
    item: "discountDecision",
    trigger: "preRemove",
    active: "true",
    index: -20,
    handler: "DefaultPromotionOperationService.requireOperationalRuntime",
  },
};
for (const item of ['couponOfferSupply', 'couponOwnerAllowance', 'couponAcquisitionReservation',
  'couponRedeemerAgreement', 'couponAcquisitionProjection']) {
  for (const trigger of ['preSave', 'preUpdate', 'preRemove']) module.exports[item + trigger] = {
    type: 'schema', item, trigger, active: 'true', index: -70,
    handler: 'DefaultCouponAcquisitionPersistenceService.protect',
  };
}

for (const [trigger, guard] of [
    ['preGet', 'guardRead'], ['preSave', 'guardSave'], ['preUpdate', 'guardUpdate'], ['preRemove', 'fail'],
]) {
    module.exports['promotionRuntimeReceiverApproval' + trigger] = {
        type: 'schema', item: 'promotionRuntimeReceiverApproval', trigger, active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.' + guard,
    };
}

for (const [trigger, guard] of [
    ['preGet', 'guardRead'], ['preSave', 'guardSave'], ['preUpdate', 'guardUpdate'], ['preRemove', 'fail'],
]) {
    module.exports['promotionDelegationControl' + trigger] = {
        type: 'schema', item: 'promotionDelegationControl', trigger, active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.' + guard,
    };
}
