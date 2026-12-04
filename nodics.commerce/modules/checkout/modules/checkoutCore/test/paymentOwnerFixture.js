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
 * @module checkoutCore/test/paymentOwnerFixture
 * @description Projects Payment owner selection and retained receipts for isolated Checkout tests.
 * @layer test
 * @owner checkoutCore
 * @override Place a project-specific fixture in the project test tree and import it from the tests that require it.
 */
const core = require('../../../../payment/modules/paymentCore/config/properties').commerce.payment;
const stripe = require('../../../../payment/modules/paymentProviders/modules/stripeProvider/config/properties').commerce.payment;
const loyalty = require('../../../../payment/modules/paymentProviders/modules/loyaltyRewardProvider/config/properties').commerce.payment;

module.exports = {
  selection: {
    ...require('../../../../payment/modules/paymentCore/src/service/defaultPaymentProviderSelectionService'),
    configuration: () => ({
      providerSelection: { ...core.providerSelection, CARD: 'stripe-sandbox' },
      providerBindings: { ...stripe.providerBindings, ...loyalty.providerBindings },
    }),
  },
  /** Builds the persisted fields expected of a test double for Payment execution. */
  receipt: (request, status, reference) => ({
    code: request.orderCode + ':' + request.operation.toLowerCase(),
    tenant: request.tenant, enterpriseCode: request.enterpriseCode, ownerId: request.ownerId,
    orderCode: request.orderCode, cartCode: request.cartCode, idempotencyKey: request.idempotencyKey,
    status, providerReference: reference,
    evidence: {
      providerStatus: status, providerReference: reference,
      paymentIntent: {
        operation: request.operation, methodCode: request.methodCode, providerCode: request.providerCode,
        amount: String(request.amount), currency: request.currency,
        ...(request.paymentMode ? { mode: request.paymentMode } : {}),
      },
      walletCode: request.walletCode, programCode: request.programCode, rewardTypeCode: request.rewardTypeCode,
    },
  }),
};
