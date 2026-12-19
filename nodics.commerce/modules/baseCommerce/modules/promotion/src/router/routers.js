/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

/**
 * @module promotion/src/router/routers
 * @description Promotion preview, apply, lifecycle, coupon, budget, and analytics routes.
 * @layer router
 * @owner promotion
 * @override A later active module can extend the router declaration at src/router/routers.js. Route exposure and permission checks still apply.
 */
module.exports = {
  promotion: {
    customer: {
      preview: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["customerUserGroup"],
        permission: "commerce.promotion.own",
        apiExposure: "commerceCustomer",
        key: "/promotions/preview",
        method: "POST",
        controller: "DefaultPromotionController",
        operation: "preview",
      },
      apply: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["customerUserGroup"],
        permission: "commerce.promotion.own",
        apiExposure: "commerceCustomer",
        key: "/promotions/apply",
        method: "POST",
        controller: "DefaultPromotionController",
        operation: "apply",
      },
    },
    internal: {
      reverse: {
        secured: true,
        authTokenTypes: ["internal"],
        accessGroups: ["serviceAccountUserGroup"],
        permission: "commerce.promotion.redeem",
        apiExposure: "internal",
        key: "/internal/promotions/redemptions/:redemptionCode/reverse",
        method: "POST",
        controller: "DefaultPromotionController",
        operation: "reverse",
      },
      restoreOperational: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["employeeUserGroup"],
        permission: "commerce.product.publish",
        apiExposure: "commercePublicationIngestion",
        key: "/internal/promotions/publication/operational/restore",
        method: "POST",
        controller: "DefaultPromotionController",
        operation: "restoreOperational",
      },
    },
    backoffice: {
      administrativeRead: {
        secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'],
        permission: 'commerce.promotion.read', apiExposure: 'commerceManagement',
        key: '/business/promotions/administrative/read', method: 'POST', controller: 'DefaultPromotionBusinessWorkbenchController',
        operation: 'administrativeRead', cache: { enabled: false },
      },
      administrativeCreate: {
        secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'],
        permission: 'commerce.promotion.draft.write', apiExposure: 'commerceManagement',
        key: '/business/promotions/administrative/create', method: 'POST', controller: 'DefaultPromotionBusinessWorkbenchController',
        operation: 'administrativeCreate', cache: { enabled: false },
      },
      administrativeUpdate: {
        secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'],
        permission: 'commerce.promotion.draft.write', apiExposure: 'commerceManagement',
        key: '/business/promotions/administrative/update', method: 'POST', controller: 'DefaultPromotionBusinessWorkbenchController',
        operation: 'administrativeUpdate', cache: { enabled: false },
      },
      administrativeSubmit: {
        secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'],
        permission: 'commerce.promotion.manage', apiExposure: 'commerceManagement',
        key: '/business/promotions/administrative/submit', method: 'POST', controller: 'DefaultPromotionBusinessWorkbenchController',
        operation: 'administrativeSubmit', cache: { enabled: false },
      },
      administrativeSchedule: {
        secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'],
        permission: 'commerce.promotion.manage', apiExposure: 'commerceManagement',
        key: '/business/promotions/administrative/schedule', method: 'POST', controller: 'DefaultPromotionBusinessWorkbenchController',
        operation: 'administrativeSchedule', cache: { enabled: false },
      },
      administrativeReviewCapabilities: {
        secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'],
        permission: 'commerce.promotion.approve', apiExposure: 'commerceManagement',
        key: '/promotions/administrative-review/capabilities', method: 'POST', controller: 'DefaultPromotionController',
        operation: 'administrativeReviewCapabilities', cache: { enabled: false },
      },
      administrativeReview: {
        secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'],
        permission: 'commerce.promotion.approve', apiExposure: 'commerceManagement',
        key: '/promotions/:promotionCode/administrative-review', method: 'POST', controller: 'DefaultPromotionController',
        operation: 'administrativeReview', cache: { enabled: false },
      },
      administrativeApprove: {
        secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'],
        permission: 'commerce.promotion.approve', apiExposure: 'commerceManagement',
        key: '/promotions/:promotionCode/administrative-approve', method: 'POST', controller: 'DefaultPromotionController',
        operation: 'administrativeApprove', cache: { enabled: false },
      },
      couponWorkspace: {
        secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'],
        permission: 'commerce.promotion.read', apiExposure: 'commerceManagement',
        key: '/promotions/coupon-offers/workspace', method: 'GET', controller: 'DefaultPromotionController',
        operation: 'couponWorkspace', cache: { enabled: false },
      },
      inspectCouponOffer: {
        secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'],
        permission: 'commerce.promotion.read', apiExposure: 'commerceManagement',
        key: '/promotions/:promotionCode/coupon-offer', method: 'GET', controller: 'DefaultPromotionController',
        operation: 'inspectCouponOffer', cache: { enabled: false },
      },
      inspectSellers: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["employeeUserGroup"],
        permission: "commerce.coupon.seller.manage",
        apiExposure: { category: "commerceSellerAuthorizationManagement", requireAdmission: true },
        key: "/promotions/:promotionCode/seller-authorization",
        method: "GET",
        controller: "DefaultPromotionController",
        operation: "inspectSellers",
        cache: { enabled: false },
      },
      manageSeller: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["employeeUserGroup"],
        permission: "commerce.coupon.seller.manage",
        apiExposure: { category: "commerceSellerAuthorizationManagement", requireAdmission: true },
        key: "/promotions/:promotionCode/seller-authorization",
        method: "POST",
        controller: "DefaultPromotionController",
        operation: "manageSeller",
        cache: { enabled: false },
      },
      saveDraft: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["employeeUserGroup"],
        permission: "commerce.promotion.draft.write",
        apiExposure: "commerceManagement",
        key: "/promotions/drafts",
        method: "PUT",
        controller: "DefaultPromotionController",
        operation: "saveDraft",
      },
      updateDraft: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["employeeUserGroup"],
        permission: "commerce.promotion.draft.write",
        apiExposure: "commerceManagement",
        key: "/promotions/drafts/:promotionCode",
        method: "PATCH",
        controller: "DefaultPromotionController",
        operation: "saveDraft",
      },
      submit: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["employeeUserGroup"],
        permission: "commerce.promotion.manage",
        apiExposure: "commerceManagement",
        key: "/promotions/:promotionCode/submit",
        method: "POST",
        controller: "DefaultPromotionController",
        operation: "submitPromotion",
      },
      approve: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["employeeUserGroup"],
        permission: "commerce.promotion.approve",
        apiExposure: "commerceManagement",
        key: "/promotions/:promotionCode/approve",
        method: "POST",
        controller: "DefaultPromotionController",
        operation: "approvePromotion",
      },
      schedule: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["employeeUserGroup"],
        permission: "commerce.promotion.manage",
        apiExposure: "commerceManagement",
        key: "/promotions/:promotionCode/schedule",
        method: "POST",
        controller: "DefaultPromotionController",
        operation: "schedulePromotion",
      },
      suspend: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["employeeUserGroup"],
        permission: "commerce.promotion.manage",
        apiExposure: "commerceManagement",
        key: "/promotions/:promotionCode/suspend",
        method: "POST",
        controller: "DefaultPromotionController",
        operation: "suspendPromotion",
      },
      archive: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["employeeUserGroup"],
        permission: "commerce.promotion.manage",
        apiExposure: "commerceManagement",
        key: "/promotions/:promotionCode/archive",
        method: "POST",
        controller: "DefaultPromotionController",
        operation: "archivePromotion",
      },
      createCouponBatch: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["employeeUserGroup"],
        permission: "commerce.promotion.manage",
        apiExposure: "commerceManagement",
        key: "/promotions/:promotionCode/coupon-batches",
        method: "POST",
        controller: "DefaultPromotionController",
        operation: "createCouponBatch",
      },
      reserveCouponBatch: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["employeeUserGroup"],
        permission: "commerce.promotion.manage",
        apiExposure: "commerceManagement",
        key: "/promotions/coupon-batches/:batchCode/reserve",
        method: "POST",
        controller: "DefaultPromotionController",
        operation: "reserveCouponBatch",
      },
      releaseCouponBatch: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["employeeUserGroup"],
        permission: "commerce.promotion.manage",
        apiExposure: "commerceManagement",
        key: "/promotions/coupon-batches/:batchCode/release",
        method: "POST",
        controller: "DefaultPromotionController",
        operation: "releaseCouponBatch",
      },
      budgetLedger: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["employeeUserGroup"],
        permission: "commerce.promotion.read",
        apiExposure: "commerceManagement",
        key: "/promotions/:promotionCode/budget-ledger",
        method: "GET",
        controller: "DefaultPromotionController",
        operation: "budgetLedger",
      },
      analytics: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["employeeUserGroup"],
        permission: "commerce.promotion.read",
        apiExposure: "commerceManagement",
        key: "/promotions/:promotionCode/analytics",
        method: "GET",
        controller: "DefaultPromotionController",
        operation: "analytics",
      },
      couponParticipation: {
        secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'],
        permission: 'commerce.coupon.seller.manage', apiExposure: 'commerceManagement',
        key: '/promotions/:promotionCode/redeemer-participation', method: 'POST',
        controller: 'DefaultPromotionController', operation: 'couponParticipation',
      },
      acquisitionReportChannels: {
        secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'],
        permission: 'commerce.promotion.read', apiExposure: 'commerceManagement',
        key: '/promotions/:promotionCode/acquisition-report/channels', method: 'POST',
        controller: 'DefaultPromotionController', operation: 'acquisitionReportChannels',
      },
      acquisitionReport: {
        secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'],
        permission: 'commerce.promotion.read', apiExposure: 'commerceManagement',
        key: '/promotions/:promotionCode/acquisition-report', method: 'POST',
        controller: 'DefaultPromotionController', operation: 'acquisitionReport',
      },
      couponPrefill: {
        secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'],
        permission: 'commerce.promotion.draft.write', apiExposure: 'commerceManagement',
        key: '/promotions/:promotionCode/prefill', method: 'GET',
        controller: 'DefaultPromotionController', operation: 'couponPrefill',
      },
    },
  },
};

// Runtime service grants and explicit Online role are required; no customer authoring route.
module.exports.promotion.policyPublicationAuthoring = {
  createGoverned: {
    active: true,
    secured: true,
    authTokenTypes: ["access"],
    accessGroups: ["runtimeConfigAdminUserGroup"],
    permission: "publish.lifecycle.create",
    apiExposure: { category: "promotionPublicationAuthoring", requireAdmission: true },
    key: "/publication/policy",
    method: "POST",
    controller: "DefaultPromotionPublicationTargetController",
    operation: "createGoverned",
  },
};
module.exports.promotion.acquisitionRefresh = {
  refresh: {
    secured: true, authTokenTypes: ["service"], accessGroups: ["userGroup"],
    permission: "commerce.promotion.analytics", apiExposure: "commerceManagement",
    key: "/internal/acquisition-report/refresh", method: "POST",
    controller: "DefaultCouponAcquisitionRefreshController", operation: "refresh",
  },
};
module.exports.promotion.policyPublicationTarget = {
  prepare: {
    secured: true,
    authTokenTypes: ["service"],
    accessGroups: ["userGroup"],
    permissionConfig: "authSecurity.internalToken.routePermission",
    apiExposure: "commercePublicationIngestion",
    key: "/publication/policy/prepare",
    method: "POST",
    controller: "DefaultPromotionPublicationTargetController",
    operation: "prepare",
  },
  status: {
    secured: true,
    authTokenTypes: ["service"],
    accessGroups: ["userGroup"],
    permissionConfig: "authSecurity.internalToken.routePermission",
    apiExposure: "commercePublicationIngestion",
    key: "/publication/policy/status",
    method: "POST",
    controller: "DefaultPromotionPublicationTargetController",
    operation: "status",
  },
  activate: {
    secured: true,
    authTokenTypes: ["service"],
    accessGroups: ["userGroup"],
    permissionConfig: "authSecurity.internalToken.routePermission",
    apiExposure: "commercePublicationIngestion",
    key: "/publication/policy/activate",
    method: "POST",
    controller: "DefaultPromotionPublicationTargetController",
    operation: "activate",
  },
  reconcile: {
    secured: true,
    authTokenTypes: ["service"],
    accessGroups: ["userGroup"],
    permissionConfig: "authSecurity.internalToken.routePermission",
    apiExposure: "commercePublicationIngestion",
    key: "/publication/policy/reconcile",
    method: "POST",
    controller: "DefaultPromotionPublicationTargetController",
    operation: "reconcile",
  },
};

module.exports.promotion.policyPublicationTarget.authorize = {
  secured: true,
  authTokenTypes: ["service"],
  accessGroups: ["userGroup"],
  permissionConfig: "authSecurity.internalToken.routePermission",
  apiExposure: "commercePublicationIngestion",
  key: "/publication/policy/authorize",
  method: "POST",
  controller: "DefaultPromotionPublicationTargetController",
  operation: "authorize",
};
module.exports.promotion.policyPublicationTarget.applyPublicationDecision = {
  secured: true,
  authTokenTypes: ["service"],
  accessGroups: ["userGroup"],
  permissionConfig: "authSecurity.internalToken.routePermission",
  apiExposure: "commercePublicationIngestion",
  key: "/workflow/actions/applyPublicationDecision",
  method: "POST",
  controller: "DefaultPromotionPublicationTargetController",
  operation: "applyPublicationDecision",
};

/** Fixed ordinary campaign reads and qualified owner draft commands; no generated schema grants. */
module.exports.promotion.business = Object.fromEntries([
  ["schemas", "GET", "/business/promotions/schemas"],
  ["capabilities", "GET", "/business/promotions/capabilities"],
  ["search", "POST", "/business/promotions/search"],
  ["create", "PUT", "/business/promotions/drafts"],
  ["update", "PATCH", "/business/promotions/drafts"],
].map(([operation, method, key]) => ["business" + operation, {
  secured: true, authTokenTypes: ["access"], accessGroups: ["employeeUserGroup"],
  permission: ["create", "update"].includes(operation) ? "commerce.promotion.draft.write" : "commerce.promotion.read",
  apiExposure: "commerceManagement", apiVersion: "v0",
  controller: "DefaultPromotionBusinessWorkbenchController", operation, method, key,
  cache: { enabled: false }, requestPrivacy: { sensitive: true },
}]));

module.exports.promotion.delegations = {
    reviewDelegation: {
        active: true, secured: true, authTokenTypes: ['access'], accessGroups: ['adminGroup', 'platformAdministratorUserGroup'],
        permission: 'commerce.promotion.manage', apiExposure: 'commerceManagement', cache: { enabled: false }, requestPrivacy: { sensitive: true },
        key: '/administration/delegations', method: 'POST', controller: 'DefaultPromotionDelegationController', operation: 'review',
    },
};
