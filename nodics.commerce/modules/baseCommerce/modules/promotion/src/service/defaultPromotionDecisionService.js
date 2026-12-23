/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
const crypto = require('node:crypto');
/**
 * @module promotion/src/service/defaultPromotionDecisionService
 * @description Produces bounded exact discount evidence after caller-owned eligibility evaluation.
 * @layer service
 * @owner promotion
 * @override A later active module can extend DefaultPromotionDecisionService through the service loader using the same artifact name.
 */
module.exports = {
    /**
     * Reject inactive or cross-tenant promotions and negative discounts before sealing decision evidence.
     * @param {Object} request Caller context with tenant, discountAmount, targetType, targetCode, currency.
     * @param {Object} promotion Active promotion record.
     * @param {Object} exact Exact decimal operations.
     * @returns {Object} Frozen promotion evidence for this target and revision.
     * @throws {Error} Active tenant promotion is required or Discount cannot be negative.
     */
    decide: function (request, promotion, exact) {
        if (!request || !promotion || request.tenant !== promotion.tenant || promotion.status !== 'ACTIVE')
            throw new Error('Active tenant promotion is required');
        const amount = exact.normalize(request.discountAmount);
        if (amount.startsWith('-')) throw new Error('Discount cannot be negative');
        const evidence = {
            tenant: request.tenant,
            promotionCode: promotion.code,
            targetType: request.targetType,
            targetCode: request.targetCode,
            discountAmount: amount,
            currency: request.currency,
            reasonCode: request.reasonCode,
            ruleVersion: String(promotion.revision),
            correlationId: request.correlationId,
        };
        if (request.allocation) evidence.allocation = structuredClone(request.allocation);
        return Object.freeze(
            Object.assign(evidence, {
                sourceHash: crypto.createHash('sha256').update(JSON.stringify(evidence)).digest('hex'),
            })
        );
    },
};
