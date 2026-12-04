/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/**
 * @module checkoutCore/utils/statusDefinitions
 * @description Customer-safe Checkout payment outcome failures.
 * @layer config
 * @owner checkoutCore
 * @override A later active module can add status definitions at src/utils/statusDefinitions.js. Preserve the meaning of existing status codes.
 */
module.exports = {
  ERR_CHECKOUT_COMPENSATION_REQUIRED: {
    code: "409",
    message: "The original checkout requires explicit compensation recovery. Do not place it again.",
  },
  ERR_CHECKOUT_COMPENSATION_UNCONFIRMED: {
    code: "409",
    message: "Original checkout compensation evidence or recovery confirmation is unavailable.",
  },
  ERR_CHECKOUT_PAYMENT_DECLINED: {
    code: "402",
    message:
      "The payment was declined. Choose another payment method and try again.",
  },
  ERR_CHECKOUT_PAYMENT_CANCELLED: {
    code: "409",
    message:
      "The payment was cancelled. Your cart is available when you are ready to try again.",
  },
  ERR_CHECKOUT_PAYMENT_CAPTURE_UNCONFIRMED: {
    code: "409",
    message: "Payment capture could not be confirmed. Check the original checkout status before taking further action.",
  },
  ERR_CHECKOUT_PAYMENT_UNCONFIRMED: {
    code: "409",
    message:
      "Payment authorization could not be confirmed. No order was placed. Check the payment status before trying again.",
  },
};
