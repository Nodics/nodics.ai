/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/**
 * @module pricing/src/router/routers
 * @description Declares administrative Pricing authoring, merchant row evidence and governed pricing publication routes.
 * @layer router
 * @owner pricing
 * @override A later active module can extend the router declaration at src/router/routers.js. Route exposure and permission checks still apply.
 */
module.exports = {
  pricing: {
    administrativeAuthoring: {
      publication: {
        active: true, secured: true, authTokenTypes: ["access"], accessGroups: ["userGroup"],
        permissionConfig: "pricing.administrativeAuthoring.publishPermission", apiExposure: { category: "pricingPublicationAuthoring", requireAdmission: true },
        key: "/publication/policy/administrative", method: "POST",
        controller: "DefaultPricingAdministrativeAuthoringController", operation: "publication",
        cache: { enabled: false }, requestPrivacy: { sensitive: true },
      },
      create: {
        active: true, secured: true, authTokenTypes: ["access"], accessGroups: ["userGroup"],
        permissionConfig: "pricing.administrativeAuthoring.writePermission", apiExposure: "pricingAdministrativeAuthoring",
        key: "/business/price-rows/administrative/create", method: "POST",
        controller: "DefaultPricingAdministrativeAuthoringController", operation: "create",
        cache: { enabled: false }, requestPrivacy: { sensitive: true },
      },
      read: {
        active: true, secured: true, authTokenTypes: ["access"], accessGroups: ["userGroup"],
        permissionConfig: "pricing.administrativeAuthoring.readPermission", apiExposure: "pricingAdministrativeAuthoring",
        key: "/business/price-rows/administrative/read", method: "POST",
        controller: "DefaultPricingAdministrativeAuthoringController", operation: "read",
        cache: { enabled: false }, requestPrivacy: { sensitive: true },
      },
    },
    merchantEvidence: {
      evaluate: {
        secured: true,
        authTokenTypes: ["service"],
        accessGroups: ["serviceAccountUserGroup"],
        permission: "commerce.pricing.merchant.evidence",
        apiExposure: { category: "commerceMerchantPricing", requireAdmission: true },
        key: "/internal/merchant/priced-transaction",
        method: "POST",
        controller: "DefaultPricingMerchantEvidenceController",
        operation: "evaluate",
        cache: { enabled: false },
        requestPrivacy: { sensitive: true },
      },
    },
    // Selective schema APIs reuse generated controllers; broad CRUD remains disabled.

    operator: {
      restoreOperational: {
        secured: true,
        authTokenTypes: ["access", "service"],
        accessGroups: ["employeeUserGroup", "serviceAccountUserGroup"],
        permission: "commerce.product.publish",
        apiExposure: "commercePublicationIngestion",
        key: "/internal/pricing/publication/operational/restore",
        method: "POST",
        controller: "DefaultPricingPublicationController",
        operation: "restoreOperational",
        help: {
          requestType: "secured",
          message:
            "Restores evidenced Pricing operational records into the Online Pricing boundary.",
        },
      },
    },
  },
};

// Runtime service grants and explicit Online role are required; no customer authoring route.
module.exports.pricing.policyPublicationAuthoring = {
  createGoverned: {
    active: true,
    secured: true,
    authTokenTypes: ["access"],
    accessGroups: ["runtimeConfigAdminUserGroup"],
    permission: "publish.lifecycle.create",
    apiExposure: { category: "pricingPublicationAuthoring", requireAdmission: true },
    key: "/publication/policy",
    method: "POST",
    controller: "DefaultPricingPublicationTargetController",
    operation: "createGoverned",
  },
};
module.exports.pricing.policyPublicationTarget = {
  rowEvidence: {
    active: true, secured: true, authTokenTypes: ['service'], accessGroups: ['userGroup'],
    permissionConfig: 'authSecurity.internalToken.routePermission', apiExposure: 'commercePublicationIngestion',
    requestPrivacy: { sensitive: true }, cache: { enabled: false }, key: '/publication/policy/row-evidence', method: 'POST',
    controller: 'DefaultPricingPublicationTargetController', operation: 'rowEvidence',
  },
  prepare: {
    secured: true,
    authTokenTypes: ["service"],
    accessGroups: ["userGroup"],
    permissionConfig: "authSecurity.internalToken.routePermission",
    apiExposure: "commercePublicationIngestion",
    key: "/publication/policy/prepare",
    method: "POST",
    controller: "DefaultPricingPublicationTargetController",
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
    controller: "DefaultPricingPublicationTargetController",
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
    controller: "DefaultPricingPublicationTargetController",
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
    controller: "DefaultPricingPublicationTargetController",
    operation: "reconcile",
  },
};

module.exports.pricing.policyPublicationTarget.authorize = {
  secured: true,
  authTokenTypes: ["service"],
  accessGroups: ["userGroup"],
  permissionConfig: "authSecurity.internalToken.routePermission",
  apiExposure: "commercePublicationIngestion",
  key: "/publication/policy/authorize",
  method: "POST",
  controller: "DefaultPricingPublicationTargetController",
  operation: "authorize",
};
module.exports.pricing.policyPublicationTarget.applyPublicationDecision = {
  secured: true,
  authTokenTypes: ["service"],
  accessGroups: ["userGroup"],
  permissionConfig: "authSecurity.internalToken.routePermission",
  apiExposure: "commercePublicationIngestion",
  key: "/workflow/actions/applyPublicationDecision",
  method: "POST",
  controller: "DefaultPricingPublicationTargetController",
  operation: "applyPublicationDecision",
};

module.exports.pricing.delegations = {
    reviewDelegation: {
        active: true, secured: true, authTokenTypes: ['access'], accessGroups: ['adminGroup', 'platformAdministratorUserGroup'],
        permission: 'commerce.pricing.publish', apiExposure: 'commerceManagement', cache: { enabled: false }, requestPrivacy: { sensitive: true },
        key: '/administration/delegations', method: 'POST', controller: 'DefaultPricingDelegationController', operation: 'review',
    },
};
