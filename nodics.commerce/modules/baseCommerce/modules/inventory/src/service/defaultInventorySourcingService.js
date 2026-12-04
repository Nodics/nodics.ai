/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
const exact = require('../../../../../../../nodics.foundation/modules/nCommon/src/utils/exactAmount');
/**
 * @module inventory/src/service/defaultInventorySourcingService
 * @description Selects tenant-safe warehouse candidates without mutating stock.
 * @layer service
 * @owner inventory
 * @override A later active module can extend DefaultInventorySourcingService through the service loader using the same artifact name.
 */
module.exports = {
    /** Returns scoped warehouses with strictly positive stock, ordered by source priority. */
    source: function (request, balances) {
        if (!request || !Array.isArray(balances)) throw new Error('Request and balances are required');
        const candidates = balances.filter(item => item.tenant === request.tenant &&
            (!request.enterpriseCode || item.enterpriseCode === request.enterpriseCode) && item.sku === request.sku &&
            exact.compare(String(item.available), '0') > 0);
        candidates.sort((a, b) => Number(a.priority || 0) - Number(b.priority || 0));
        return Object.freeze(candidates.map(({ warehouseCode, sku, available, revision }) =>
            Object.freeze({ warehouseCode, sku, available, revision })));
    }
};
