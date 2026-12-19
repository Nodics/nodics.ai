/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
const { cartOwnerDecisionMatches } = require("../utils/utils");
/**
 * @module cart/src/service/defaultCartCalculationEngineService
 * @description Coordinates owner decisions into exact Cart evidence without taking ownership.
 * @layer service
 * @owner cart
 * @override A later active module can extend DefaultCartCalculationEngineService through the service loader using the same artifact name.
 */
module.exports = {
  /** Reads the exact monetary result and verifies the owner-supplied coordinates against this Cart. */
  ownerAmount: function (cart, decision, field) {
    if (decision?.[field] === undefined || !cartOwnerDecisionMatches(cart, decision)) {
      throw new Error('Cart requires a successful scoped owner decision for ' + field);
    }
    return decision[field];
  },

  /** Calculates a tenant cart using exact arithmetic and the Pricing, Tax, Promotion and Inventory ports; missing owner ports fail. */
  calculate: async function (cart, ports) {
    if (
      !cart ||
      !cart.tenant ||
      !Array.isArray(cart.entries) ||
      !ports ||
      !ports.pricing ||
      !ports.tax ||
      !ports.promotion ||
      !ports.inventory ||
      !ports.exact
    )
      throw new Error("Complete tenant cart and owner ports are required");
    let subtotal = "0";
    const entries = [];
    for (const entry of cart.entries) {
      const availability = await ports.inventory({
        tenant: cart.tenant,
        enterpriseCode: cart.enterpriseCode,
        ownerId: cart.ownerId,
        cartCode: cart.code,
        entryCode: entry.code,
        productCode: entry.productCode,
        variantCode: entry.variantCode,
        storeCode: cart.storeCode,
        sku: entry.sku,
        quantity: entry.quantity,
      });
      if (typeof availability?.available !== 'boolean' || !cartOwnerDecisionMatches(cart, availability))
        throw new Error('Inventory availability decision is unavailable');
      if (!availability.available)
        throw new CLASSES.NodicsError('ERR_CART_INVENTORY_UNAVAILABLE');
      const price = await ports.pricing({
        tenant: cart.tenant,
        enterpriseCode: cart.enterpriseCode,
        storeCode: cart.storeCode,
        ownerId: cart.ownerId,
        cartCode: cart.code,
        priceQuoteCode: entry.priceQuoteCode,
        productCode: entry.productCode,
        variantCode: entry.variantCode,
        sku: entry.sku,
        quantity: entry.quantity,
        currency: cart.currency,
      });
      subtotal = ports.exact.add(subtotal, this.ownerAmount(cart, price, 'totalAmount'));
      entries.push({
        code: entry.code,
        productCode: entry.productCode,
        variantCode: entry.variantCode,
        sku: entry.sku,
        quantity: entry.quantity,
        priceDecision: price,
        availability,
      });
    }
    if (entries.length === 0) {
      return Object.freeze({
        tenant: cart.tenant,
        enterpriseCode: cart.enterpriseCode,
        cartCode: cart.code,
        revision: cart.revision,
        entries,
        subtotal: ports.exact.normalize("0"),
        discountAmount: ports.exact.normalize("0"),
        taxAmount: ports.exact.normalize("0"),
        totalAmount: ports.exact.normalize("0"),
        currency: cart.currency,
        decisions: {
          discount: {
            discountAmount: ports.exact.normalize("0"),
            reasonCode: "EMPTY_CART",
            mutationPerformed: false,
          },
          tax: {
            taxAmount: ports.exact.normalize("0"),
            reasonCode: "EMPTY_CART",
          },
        },
        correlationId: cart.correlationId,
      });
    }
    const discount = await ports.promotion({
      tenant: cart.tenant,
      enterpriseCode: cart.enterpriseCode,
      ownerId: cart.ownerId,
      cartCode: cart.code,
      subtotal,
      currency: cart.currency,
      pricedEntries: structuredClone(entries),
      productCodes: entries.map((entry) => entry.productCode),
      customerGroup: cart.customerGroup,
      couponCode: cart.couponCode,
      idempotencyKey: cart.idempotencyKey,
    });
    const quotedDiscount = this.ownerAmount(cart, discount, 'discountAmount');
    const discountAmount = ports.exact.normalize(quotedDiscount === 0 ? '0' : quotedDiscount);
    if (discount.mode === "SIMULATION" || discount.allocation?.mode === "SIMULATION" ||
        discountAmount.startsWith("-") || ports.exact.compare(discountAmount,subtotal) > 0)
      throw new Error("Cart requires a bounded issued Promotion discount");
    const taxable = ports.exact.add(subtotal, "-" + discountAmount);
    const tax = await ports.tax({
      tenant: cart.tenant,
      taxableAmount: taxable,
      currency: cart.currency,
    });
    const taxAmount = this.ownerAmount(cart, tax, 'taxAmount');
    return Object.freeze({
      tenant: cart.tenant,
      enterpriseCode: cart.enterpriseCode,
      cartCode: cart.code,
      revision: cart.revision,
      entries,
      subtotal,
      discountAmount,
      taxAmount,
      totalAmount: ports.exact.add(taxable, taxAmount),
      currency: cart.currency,
      decisions: { discount, tax },
      correlationId: cart.correlationId,
    });
  },
};
