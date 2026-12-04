/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
'use strict';
/**
 * @module fulfillmentCore/utils/statusDefinitions
 * @description Stable physical and ITEM evidence owner rejection responses.
 * @layer config
 * @owner fulfillmentCore
 * @override A later active module can add status definitions at src/utils/statusDefinitions.js. Preserve the meaning of existing status codes.
 */
module.exports = {
    ERR_FULFILLMENT_CHECKOUT_DELIVERY_UNCONFIRMED: { code: '409', message: 'The physical delivery selection could not be confirmed for this purchase.' },
    ERR_FULFILLMENT_CUSTOMER_METHODS_UNAVAILABLE: { code: '503', message: 'Customer fulfillment methods are unavailable.' },
    ERR_FULFILLMENT_PHYSICAL_UNCONFIRMED: { code: '409', message: 'Physical operation requires qualified original owner evidence or reconciliation' },
    ERR_FULFILLMENT_ITEM_DELIVERY_UNCONFIRMED: { code: '409', message: 'Authenticated original Shipment allocation evidence is unavailable or invalid' }
};
