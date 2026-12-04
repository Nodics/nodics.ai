/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cart/utils/utils
 * @description Validates Cart decision evidence before calculation or non-mutating validation.
 * @layer module
 * @owner cart
 * @override Later modules may contribute definitions through the standard module hierarchy.
 */
module.exports = {
    /** Confirms a decision from a Cart owner port and any partition or currency it reported. */
    cartOwnerDecisionMatches: function (cart, decision) {
        return Boolean(decision && typeof decision === 'object' && !Array.isArray(decision) &&
            !decision.error && decision.failed !== true && decision.success !== false && decision.acknowledged !== false &&
            !(typeof decision.code === 'string' && decision.code.startsWith('ERR_')) &&
            (decision.errors === undefined || Array.isArray(decision.errors) && !decision.errors.length) &&
            (decision.tenant === undefined || decision.tenant === cart.tenant) &&
            (decision.currency === undefined || decision.currency === cart.currency));
    },
};
