/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
/**
 * @module fulfillmentCore/interceptors
 * @description Protects private physical Checkout destination reads and insert-only owner writes.
 * @owner fulfillmentCore
 * @layer interceptor
 * @override Preserve generated model guards for delivery evidence, including generic administration and import.
 */
module.exports = Object.fromEntries([
    ['preGet', 'guardRead'], ['preSave', 'guardSave'], ['preUpdate', 'denyMutation'], ['preRemove', 'denyMutation'],
].map(([trigger, method]) => ['fulfillmentCheckoutDelivery_' + trigger, {
    type: 'schema', item: 'fulfillmentCheckoutDeliveryRecord', active: 'true', index: -40, trigger,
    handler: 'DefaultFulfillmentCheckoutDeliveryService.' + method,
}]));
