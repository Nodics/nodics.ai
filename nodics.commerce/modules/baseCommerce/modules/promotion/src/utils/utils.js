/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module promotion/utils/utils
 * @description Shared time-window checks for Promotion authoring and first use.
 * @layer module
 * @owner promotion
 * @override Later modules may contribute definitions through the standard module hierarchy.
 */
const { serviceClient } = require("../../../../../../../nodics.foundation/modules/nService/src/utils/utils");

module.exports = {
    /** Seller verification reads the authorized Enterprise projection only. */
    promotionEnterprise: serviceClient(() => require("../../../../../../../nodics.platform/modules/profile/src/utils/utils").profileReferenceOperation('enterprise')),
    /** Check the published window before new work. Scheduling alone can precede the start. */
    promotionWindowOpen: function (policy, now = Date.now(), allowFuture = false) {
        const instant = value => value == null ? null :
            typeof value === 'string' || value instanceof Date ? new Date(value).getTime() : NaN;
        const from = instant(policy.validFrom), until = instant(policy.validTo);
        const expiry = policy.couponOffer?.expiry;
        return Number.isFinite(now) &&
            (from === null || Number.isFinite(from) && (allowFuture || from <= now)) &&
            (until === null || Number.isFinite(until) && until > now && (from === null || from < until)) &&
            (expiry?.mode !== 'FIXED' || Number.isFinite(instant(expiry.at)) &&
                instant(expiry.at) > Math.max(now, from ?? now));
    }
};
