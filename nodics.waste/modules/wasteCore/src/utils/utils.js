/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module wasteCore/src/utils/utils @description Provides shared Waste normalization helpers. @layer module @owner wasteCore @override Later modules may extend helpers while preserving source reference semantics. */
const { serviceClient, servicePost } = require("../../../../../nodics.foundation/modules/nService/src/utils/utils");

module.exports = {
    /** Request only the Commerce proof admitted by the certificate client. */
    couponAcquisition: serviceClient(() => servicePost("digitalCore",
        require("../../../../../nodics.commerce/modules/digitalCommerce/modules/digitalCore/src/router/routers").digitalCore.ownershipEvidence.couponAcquisitionProof), {
        authority: 'waste.certificateCoupons.commerce',
        when: d => require('../service/defaultWasteCertificateCouponService')
            .sourceAvailable(d.setting('wasteCore', 'waste', 'certificateCoupons.commerce')),
    }),
    /** Normalizes arbitrary input to a trimmed string. */
    normalizeString: function (value) {
        return value === undefined || value === null ? '' : String(value).trim();
    },

    /** Normalizes business codes to stable uppercase string form. */
    normalizeCode: function (value) {
        return this.normalizeString(value).toUpperCase();
    },

    /** Returns a shallow copy without request-only runtime fields. */
    persistenceModel: function (model) {
        let copy = Object.assign({}, model || {});
        ['tenant', 'enterpriseCode', 'authData', 'payload', 'httpRequest'].forEach(function (field) { delete copy[field]; });
        return copy;
    }
};
