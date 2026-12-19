/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
/**
 * @module order/src/router/routers
 * @description Declares secured Order lifecycle intent APIs with access enforced by token/session permissions.
 * @layer router
 * @owner order
 * @override A later active module can extend the router declaration at src/router/routers.js. Route exposure and permission checks still apply.
 */
module.exports = {
  order: {
    customer: {
      read: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["customerUserGroup", "employeeUserGroup"],
        permission: "commerce.order.own.read",
        apiExposure: "commerceCustomer",
        restrictedPurpose: "PHYSICAL_PURCHASE",
        key: "/orders/:orderCode",
        method: "GET",
        controller: "DefaultOrderCustomerController",
        operation: "read",
      },
      listOwnOrders: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["customerUserGroup", "employeeUserGroup"],
        permission: "commerce.order.own.read",
        apiExposure: "commerceCustomer",
        restrictedPurpose: "PHYSICAL_PURCHASE",
        key: "/orders",
        method: "GET",
        controller: "DefaultOrderCustomerController",
        operation: "listOwn",
      },
      preview: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["customerUserGroup", "employeeUserGroup"],
        permission: "commerce.lifecycle.own.create",
        apiExposure: "commerceCustomer",
        key: "/orders/:orderCode/lifecycle/preview",
        method: "POST",
        controller: "DefaultOrderLifecycleController",
        operation: "preview",
      },
      create: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["customerUserGroup", "employeeUserGroup"],
        permission: "commerce.lifecycle.own.create",
        apiExposure: "commerceCustomer",
        key: "/orders/:orderCode/lifecycle",
        method: "POST",
        controller: "DefaultOrderLifecycleController",
        operation: "create",
      },
      listOwn: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["customerUserGroup"],
        permission: "commerce.order.own.read",
        apiExposure: "commerceCustomer",
        key: "/orders/:orderCode/lifecycle",
        method: "GET",
        controller: "DefaultOrderLifecycleController",
        operation: "listOwn",
      },
    },
    operator: {
      list: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["employeeUserGroup"],
        permission: "commerce.lifecycle.read",
        apiExposure: "commerceManagement",
        key: "/order-lifecycle",
        method: "GET",
        controller: "DefaultOrderLifecycleController",
        operation: "list",
      },
      action: {
        secured: true,
        authTokenTypes: ["access"],
        accessGroups: ["employeeUserGroup"],
        permission: "commerce.lifecycle.act",
        apiExposure: "commerceManagement",
        key: "/order-lifecycle/:requestCode/actions/:actionCode",
        method: "POST",
        controller: "DefaultOrderLifecycleController",
        operation: "action",
      },
    },
  },
};

/** Manual order review keeps money and ownership unchanged. */
module.exports.order.disputes = {};
module.exports.order.disputes.listOwnDisputes = {
  secured: true,
  authTokenTypes: ["access"],
  accessGroups: ["customerUserGroup"],
  permission: "commerce.lifecycle.own.create",
  apiExposure: "commerceCustomer",
  key: "/orders/:code/disputes",
  method: "GET",
  controller: "DefaultOrderDisputeController",
  operation: "listOwn",
};
module.exports.order.disputes.createDispute = {
  secured: true,
  authTokenTypes: ["access"],
  accessGroups: ["customerUserGroup"],
  permission: "commerce.lifecycle.own.create",
  apiExposure: "commerceCustomer",
  key: "/orders/:code/disputes",
  method: "POST",
  controller: "DefaultOrderDisputeController",
  operation: "create",
};
module.exports.order.disputes.queue = {
  secured: true,
  authTokenTypes: ["access"],
  accessGroups: ["employeeUserGroup"],
  permission: "commerce.dispute.review",
  apiExposure: "commerceManagement",
  key: "/disputes",
  method: "GET",
  controller: "DefaultOrderDisputeController",
  operation: "queue",
};
module.exports.order.disputes.resolve = {
  secured: true,
  authTokenTypes: ["access"],
  accessGroups: ["employeeUserGroup"],
  permission: "commerce.dispute.review",
  apiExposure: "commerceManagement",
  key: "/disputes/:code/resolve",
  method: "POST",
  controller: "DefaultOrderDisputeController",
  operation: "resolve",
};

module.exports.order.disputes.refundPreview = {
  ...module.exports.order.disputes.resolve,
  key: "/disputes/:code/refund-preview",
  operation: "refundPreview",
};
module.exports.order.disputes.refundExecute = {
  ...module.exports.order.disputes.resolve,
  permission: "commerce.refund.execute",
  key: "/disputes/:code/refund",
  operation: "refundExecute",
};
module.exports.order.disputes.refundException = {
  ...module.exports.order.disputes.resolve,
  permission: "commerce.refund.exception.adjudicate",
  requestPrivacy: { sensitive: true }, cache: { enabled: false },
  key: "/disputes/:code/refund-exception",
  operation: "refundException",
};
module.exports.order.disputes.approveRefundException = {
  ...module.exports.order.disputes.refundException,
  permission: "commerce.refund.exception.approve",
  key: "/disputes/:code/refund-exception-approval",
  operation: "approveRefundException",
};
module.exports.order.disputes.revokeRefundException = {
  ...module.exports.order.disputes.approveRefundException,
  key: "/disputes/:code/refund-exception-approval/revoke",
  operation: "revokeRefundException",
};

module.exports.order.disputes.approveReviewAdmission = {
  ...module.exports.order.disputes.resolve,
  requestPrivacy: { sensitive: true }, cache: { enabled: false },
  key: "/orders/:code/review-admission/:kind",
  operation: "approveReviewAdmission",
};
module.exports.order.disputes.revokeReviewAdmission = {
  ...module.exports.order.disputes.approveReviewAdmission,
  key: "/orders/:code/review-admission/:kind/revoke",
  operation: "revokeReviewAdmission",
};
module.exports.order.disputes.preflightReviewAdmission = {
  ...module.exports.order.disputes.approveReviewAdmission,
  method: "GET",
  operation: "preflightReviewAdmission",
};

module.exports.order.disputes.preflightPolicySelectorTransition = {
  ...module.exports.order.disputes.approveReviewAdmission,
  key: "/review-policy/selector-transition/validate",
  operation: "preflightPolicySelectorTransition",
};
module.exports.order.disputes.adoptPolicySelectorTransition = {
  ...module.exports.order.disputes.approveReviewAdmission,
  key: "/review-policy/selector-transition/adopt",
  operation: "adoptPolicySelectorTransition",
};

/** Ordinary employee reads use fixed Order projections, not schema administration. */
module.exports.order.business = Object.fromEntries([
  ["schemas", "GET", "/business/orders/schemas", ["commerce.order.read", "commerce.lifecycle.read"]],
  ["orderCapabilities", "GET", "/business/orders/capabilities", "commerce.order.read"],
  ["orderSearch", "POST", "/business/orders/search", "commerce.order.read"],
  ["lifecycleCapabilities", "GET", "/business/order-lifecycle/capabilities", "commerce.lifecycle.read"],
  ["lifecycleSearch", "POST", "/business/order-lifecycle/search", "commerce.lifecycle.read"],
].map(([operation, method, key, permission]) => ["business" + operation, {
  secured: true, authTokenTypes: ["access"], accessGroups: ["employeeUserGroup"],
  apiExposure: "commerceManagement", controller: "DefaultOrderBusinessWorkbenchController",
  cache: { enabled: false }, operation, method, key, permission,
}]));

module.exports.order.reviewSettings = {
    dispute: {
        active: true, secured: true, authTokenTypes: ['access'], accessGroups: ['adminGroup', 'platformAdministratorUserGroup'],
        permission: 'commerce.dispute.review', apiExposure: 'commerceManagement', cache: { enabled: false }, requestPrivacy: { sensitive: true },
        key: '/administration/review/dispute', method: 'POST', controller: 'DefaultOrderReviewSettingsController', operation: 'dispute',
    },
    refund: {
        active: true, secured: true, authTokenTypes: ['access'], accessGroups: ['adminGroup', 'platformAdministratorUserGroup'],
        permission: 'commerce.refund.execute', apiExposure: 'commerceManagement', cache: { enabled: false }, requestPrivacy: { sensitive: true },
        key: '/administration/review/refund', method: 'POST', controller: 'DefaultOrderReviewSettingsController', operation: 'refund',
    },
};
