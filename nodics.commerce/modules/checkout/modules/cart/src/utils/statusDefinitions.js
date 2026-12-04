/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
/**
 * @module cart/utils/statusDefinitions
 * @description Customer-safe Cart inventory rejection.
 * @layer config
 * @owner cart
 * @override A later active module can add status definitions at src/utils/statusDefinitions.js. Preserve the meaning of existing status codes.
 */
module.exports = {
    ERR_CART_WRITE_CONFLICT: { code: '409', message: 'This basket is being updated. Refresh the basket and retry the original action.' },
    ERR_CART_CLOSED: { code: '409', message: 'This basket is closed. Start a new basket to continue shopping.' },
    ERR_CART_PRODUCT_UNAVAILABLE: { code: '409', message: 'Product SKU is unavailable in the selected catalogue' },
    ERR_CART_INVENTORY_UNAVAILABLE: { code: '409', message: 'Inventory unavailable' },
    ERR_CART_VALIDATION_FAILED: { code: '422', message: 'Cart validation failed' }
};
