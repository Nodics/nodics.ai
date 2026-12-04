/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
/**
 * @module inventory/src/facade/defaultInventoryOperationFacade
 * @description Enforces trusted operator context before Inventory-owned stock operations.
 * @layer facade
 * @owner inventory
 * @override A later active module can extend DefaultInventoryOperationFacade through the facade loader using the same artifact name.
 */
module.exports = {
    /** Adds authenticated tenant/operator context for BackOffice Inventory operations. @param {Object} request Request. @returns {Object} Contextual request. */
    applyOperatorContext: function (request) {
        return SERVICE.DefaultInventoryOperationService.operatorContext(request);
    },
    /** Executes a bounded stock operation against a selected balance. @param {Object} request Request. @returns {Promise<Object>} Operation result. */
    balanceAction: function (request) {
        return Promise.resolve().then(() => SERVICE.DefaultInventoryOperationService.balanceAction(this.applyOperatorContext(request)));
    }
};
