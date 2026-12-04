/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

/**
 * @module checkoutCore/src/service/defaultCheckoutPaymentAvailabilityService
 * @description Projects the available methods for the customer's current Cart.
 * @layer service
 * @owner checkoutCore
 * @override A later active module can extend DefaultCheckoutPaymentAvailabilityService through the service loader using the same artifact name.
 */
module.exports = {
  /**
   * Reads an owner calculation for these exact active lines and this Cart revision. An absent or
   * ambiguous calculation is handled by the existing non-reserving Cart availability port.
   * @returns {Promise<Array|undefined>} Matching retained availability decisions in original line order.
   */
  retainedAvailability: async function (request, cart, entries) {
    const calculations = SERVICE.DefaultCartCalculationService, carts = SERVICE.DefaultCartOperationService;
    if (!calculations?.get) return undefined;
    const query = { tenant: cart.tenant, enterpriseCode: cart.enterpriseCode, ownerId: cart.ownerId, cartCode: cart.code,
      cartRevision: cart.revision, active: true, status: "CURRENT" };
    const rows = await UTILS.readScopedGeneratedRows(calculations,
      { tenant: cart.tenant, authData: carts.persistenceAuthData(request), query }, 2, 1);
    const [snapshot] = rows;
    if (rows.length !== 1 || snapshot.currency !== cart.currency || !Array.isArray(snapshot.entries) ||
        snapshot.entries.length !== entries.length) return undefined;
    const byCode = new Map(snapshot.entries.map(line => [line.code, line]));
    if (byCode.size !== entries.length) return undefined;
    const decisions = [];
    for (const line of entries) {
      const retained = byCode.get(line.code);
      if (!retained || ["productCode", "variantCode", "sku", "quantity"].some(key => line[key] !== retained[key]) ||
          retained.priceDecision?.tenant !== cart.tenant || retained.priceDecision.storeCode !== cart.storeCode ||
          retained.priceDecision.currency !== cart.currency || retained.priceDecision.productCode !== line.productCode ||
          typeof retained.availability?.available !== "boolean") return undefined;
      decisions.push(retained.availability);
    }
    return decisions;
  },
  /**
   * Uses the same bound Cart lines, non-reserving domain reads and delivery classifier as placement.
   * A missing or changed fact cannot justify skipping shipping or offering payment on delivery.
   * @returns {Promise<Object|undefined>} Delivery and coupon flags for the complete unchanged Cart.
   */
  cartRequirements: async function (request, cart) {
    const carts = SERVICE.DefaultCartOperationService, placement = SERVICE.DefaultCheckoutPlacementPortsService;
    if (!carts?.loadEntries || !placement?.digitalReservationEntry) return undefined;
    const entries = await carts.loadEntries(request, true);
    if (!entries.length || new Set(entries.map(line => line.code)).size !== entries.length ||
        entries.some(line => !line.code || !line.sku || !line.productCode || !line.quantity ||
          line.cartCode !== cart.code || line.tenant !== cart.tenant || line.enterpriseCode !== cart.enterpriseCode ||
          line.ownerId !== cart.ownerId)) return undefined;
    let decisions;
    try { decisions = await this.retainedAvailability(request, cart, entries); } catch {
      // The exact owner port can qualify current lines independently of an unreadable calculation.
    }
    if (!decisions) {
      const ports = SERVICE.DefaultCommerceCalculationPortsService?.create(cart, request);
      if (!ports?.inventory) return undefined;
      decisions = [];
      for (const line of entries) {
        decisions.push(await ports.inventory({ tenant: cart.tenant, enterpriseCode: cart.enterpriseCode, ownerId: cart.ownerId,
          cartCode: cart.code, storeCode: cart.storeCode, entryCode: line.code, productCode: line.productCode,
          variantCode: line.variantCode, sku: line.sku, quantity: line.quantity }));
      }
    }
    let requiresPhysicalDelivery = false, containsCoupon = false;
    for (const availability of decisions) {
      const entry = { availability };
      if (typeof availability?.available !== "boolean") return undefined;
      const digital = SERVICE.DefaultDigitalCommerceCheckoutService;
      if (placement.digitalReservationEntry(entry)) {
        if (!digital?.isCouponCodePoolEntry) return undefined;
        if (digital.isCouponCodePoolEntry(entry)) containsCoupon = true;
      } else {
        if (availability.inventoryStrategy !== "PHYSICAL_STOCK") return undefined;
        requiresPhysicalDelivery = true;
      }
    }
    const confirmed = await carts.loadCart({ ...request });
    if (["code", "tenant", "enterpriseCode", "ownerId", "storeCode", "currency", "status", "revision"]
      .some(key => confirmed[key] !== cart[key])) return undefined;
    return { requiresPhysicalDelivery, containsCoupon };
  },
  /** Reads the Cart and applies the same fresh authorization selection used by placement. */
  read: async function (request) {
    const cart = await SERVICE.DefaultCartOperationService.loadCart({ ...request });
    if (cart.code !== request.cartCode || cart.tenant !== request.tenant ||
        cart.enterpriseCode !== request.enterpriseCode || cart.ownerId !== request.ownerId ||
        cart.storeCode !== request.storeCode || !Number.isSafeInteger(cart.revision) || cart.revision < 0) {
      throw new CLASSES.NodicsError("ERR_AUTH_00003");
    }
    const methods = [];
    let requirements;
    if (cart.active !== false && ["ACTIVE", "CALCULATED"].includes(cart.status) && !request.auctionFunds) {
      try { requirements = await this.cartRequirements(request, cart); } catch {
        // Unavailable owner evidence cannot waive delivery or admit a deferred payment.
      }
      const selection = SERVICE.DefaultPaymentProviderSelectionService;
      if (typeof selection?.newIntent === "function" &&
          typeof SERVICE.DefaultCardPaymentMethodService?.prepare === "function") {
        try {
          const intent = await selection.newIntent("CARD", "AUTHORIZE");
          if (intent.paymentMode === "LOCAL_SANDBOX_DEMO")
            methods.push({ code: "CARD", label: "Card", collectionMode: "OFFLINE_CARD_TEST" });
        } catch (error) {
          // Unavailable or unqualified cards have no customer preparation flow.
        }
      }
      if (requirements?.containsCoupon === false && typeof SERVICE.DefaultCashOnDeliveryPaymentMethodService?.prepare === "function")
        methods.push({ code: "CASH_ON_DELIVERY", label: "Cash on Delivery", collectionMode: "NONE" });
    }
    return { cartCode: cart.code, cartRevision: cart.revision, methods,
      ...(requirements ? { requiresPhysicalDelivery: requirements.requiresPhysicalDelivery } : {}) };
  },
};
