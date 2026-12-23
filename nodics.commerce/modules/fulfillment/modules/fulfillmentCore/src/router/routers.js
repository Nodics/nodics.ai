/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
/**
 * @module fulfillmentCore/src/router/routers
 * @description Declares customer shipping and return method reads and operational dispatch, receipt and inspection commands.
 * @layer router
 * @owner fulfillmentCore
 * @override A later active module can extend the router declaration at src/router/routers.js. Route exposure and permission checks still apply.
 */
module.exports = { fulfillmentCore: { customer: {
    shippingMethods: { secured: false, publicAccess: true, accessGroups: ['userGroup'], permission: 'commerce.shipping.methods.read', apiExposure: 'commerceCustomer', key: '/shipping/methods', method: 'GET', controller: 'DefaultFulfillmentCustomerController', operation: 'shippingMethods' },
    returnMethods: { secured: false, publicAccess: true, accessGroups: ['userGroup'], permission: 'commerce.return.methods.read', apiExposure: 'commerceCustomer', key: '/returns/methods', method: 'GET', controller: 'DefaultFulfillmentCustomerController', operation: 'returnMethods' }
} } };

module.exports.fulfillmentCore.physical = {
    physicalDispatch: { secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'], permission: 'commerce.fulfillment.return', apiExposure: 'commerceManagement', key: '/physical/orders/:code/dispatch', method: 'POST', controller: 'DefaultPhysicalFulfillmentController', operation: 'dispatch' },
    physicalReturnReceipt: { secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'], permission: 'commerce.fulfillment.return', apiExposure: 'commerceManagement', key: '/physical/reviews/:code/receipt', method: 'POST', controller: 'DefaultPhysicalFulfillmentController', operation: 'recordReceipt' },
    physicalReturnInspection: { secured: true, authTokenTypes: ['access'], accessGroups: ['employeeUserGroup'], permission: 'commerce.fulfillment.return', apiExposure: 'commerceManagement', key: '/physical/reviews/:code/inspection', method: 'POST', controller: 'DefaultPhysicalFulfillmentController', operation: 'recordInspection' }
};

/** Review the owner selection independently of access to downstream operations. */
module.exports.fulfillmentCore.reviewSettings = {
    delivery: {
        active: true, secured: true, authTokenTypes: ['access'], accessGroups: ['adminGroup', 'platformAdministratorUserGroup'],
        permission: 'commerce.fulfillment.method.manage', apiExposure: 'commerceManagement', cache: { enabled: false }, requestPrivacy: { sensitive: true },
        key: '/administration/review/delivery', method: 'POST', controller: 'DefaultFulfillmentCoreReviewSettingsController', operation: 'delivery',
    },
};
