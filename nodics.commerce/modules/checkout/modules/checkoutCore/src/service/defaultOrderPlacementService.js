/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
const { matchesPhysicalPurchaseScope } = require('../../../cart/src/utils/utils');
/**
 * @module checkoutCore/src/service/defaultOrderPlacementService
 * @description Coordinates idempotent placement checkpoints and compensations through domain ports.
 * @layer service
 * @owner checkoutCore
 * @override A later active module can extend DefaultOrderPlacementService through the service loader using the same artifact name.
 */
module.exports = {
  /** Requests post-commit owner notifications without changing financial placement or entering compensation. @param {Object} request Owner context. @param {Object} ports Owner ports. @param {Object} result Committed checkpoint. @returns {Promise<Object>} Original placement result. */
  notifyCommitted: async function (request, ports, result) {
    try {
      if (typeof ports.notifyCommitted === "function")
        await ports.notifyCommitted(request, result);
    } catch (_) {
      /* Notification recovery is independent of committed financial effects. */
    }
    return result;
  },
  /** Runs existing placement ports; notification failure is outside financial compensation. @param {Object} request Context. @param {Object} ports Owner ports. @returns {Promise<Object>} Placement evidence. */
  place: async function (request, ports) {
    if (!request || !request.tenant || !request.idempotencyKey || !ports)
      throw new Error("Tenant, idempotency key, and ports are required");
    const existing = await ports.findPlacement(request);
    if (existing) return this.notifyCommitted(request, ports, existing);
    const placementOrigin = await ports.preparePlacementOrigin?.(request);
    const checkpoint = {
      tenant: request.tenant,
      enterpriseCode: request.enterpriseCode,
      ownerId: request.ownerId,
      ownerRef: request.ownerRef,
      actorRef: request.actorRef,
      participantEnterpriseCode: request.participantEnterpriseCode,
      merchantScope: request.merchantScope,
      placementOrigin,
      auctionFunds: request.auctionFunds,
      authData: request.authData,
      idempotencyKey: request.idempotencyKey,
      correlationId: request.correlationId,
      completed: [],
      results: {},
    };
    // The normal receiver always supplies its Cart owner. Selected auctions retain their phase journal.
    const guarded = !request.auctionFunds && Object.hasOwn(ports, "cartWrites");
    const cart = guarded ? ports.cartWrites : undefined;
    if (guarded) {
      checkpoint.cartWriteClaim = await cart.acquireCheckoutClaim(request, request.payload.orderCode);
      if (!checkpoint.cartWriteClaim || checkpoint.cartWriteClaim.closed) {
        throw new CLASSES.NodicsError("ERR_CART_WRITE_CONFLICT");
      }
    }
    let claimStage = "PREPARED";
    try {
      const validation = ports.validateCart
        ? await ports.validateCart(request)
        : { status: "SKIPPED" };
      checkpoint.results.validation = validation;
      if (ports.validateCart && (!["VALID", "BLOCKED"].includes(validation?.status) || validation.success === false || validation.error))
        throw new Error("Cart validation failed");
      checkpoint.completed.push("VALIDATED");
      if (validation.status === "BLOCKED") throw new Error("Cart validation failed");
      const calculation = await ports.calculateCart(request);
      checkpoint.results.calculation = calculation;
      checkpoint.completed.push("CALCULATED");
      if (guarded && (calculation.cartCode !== checkpoint.cartWriteClaim.cartCode ||
          calculation.cartRevision !== checkpoint.cartWriteClaim.cartRevision)) {
        throw new CLASSES.NodicsError("ERR_CART_WRITE_CONFLICT");
      }
      if (request.authData?.accessRestriction !== undefined) {
        if (!matchesPhysicalPurchaseScope(request, request.merchantScope?.storeCode || request.storeCode) ||
            !guarded || !ports.preparePhysicalDelivery || request.auctionFunds || request.payload?.couponCode ||
            calculation.decisions?.discount?.couponCode || !calculation.entries?.length ||
            calculation.entries.some(({availability:a})=>a?.inventoryStrategy!=="PHYSICAL_STOCK" ||
              a.productType==="DIGITAL" || a.digitalDeliveryType))
          throw Error("Guest checkout requires a physical basket at the original Store");
      }
      if (ports.preparePhysicalDelivery) {
        checkpoint.deliverySelection = await ports.preparePhysicalDelivery(request, calculation);
      }
      if (request.authData?.accessRestriction && !checkpoint.deliverySelection)
        throw Error("The original guest delivery is required");
      if (request.ownerRef?.schema === "enterprise") {
        if (typeof ports.enforceParticipantSpend !== "function")
          throw new Error("Enterprise spending admission is unavailable");
        const spending = await ports.enforceParticipantSpend(request, calculation);
        if (spending?.confirmed !== true)
          throw new Error("Enterprise spending admission was not confirmed");
        checkpoint.results.spending = spending;
        checkpoint.completed.push("SPENDING_ADMITTED");
      }
      if (guarded) {
        // A lost dispatch acknowledgement cannot grant a second attempt authority to acquire stock or charge.
        claimStage = "STARTING";
        await cart.startCheckoutEffects(request, checkpoint.cartWriteClaim);
        claimStage = "EXECUTING";
      }
      const reservation = await ports.reserveInventory(request, calculation);
      checkpoint.results.reservation = reservation;
      checkpoint.completed.push("RESERVED");
      const digitalReservation = ports.reserveDigitalUnits
        ? await ports.reserveDigitalUnits(request, calculation)
        : [];
      checkpoint.results.digitalReservation = digitalReservation;
      checkpoint.completed.push("DIGITAL_RESERVED");
      const paymentRequired = ports.requiresPayment ? await ports.requiresPayment(request, calculation, digitalReservation) : true;
      if (typeof paymentRequired !== "boolean") throw new Error("Payment requirement was not confirmed");
      checkpoint.results.paymentAttempted = paymentRequired;
      const authorization = paymentRequired ? await ports.authorizePayment(request, calculation, digitalReservation, checkpoint) : undefined;
      if (paymentRequired && authorization?.status !== "AUTHORIZED")
        throw new Error("Payment authorization was not confirmed");
      checkpoint.results.authorization = authorization;
      if (authorization) checkpoint.completed.push("AUTHORIZED");
      const requiresCapture = authorization
        ? (ports.requiresProviderCapture ? await ports.requiresProviderCapture(authorization) : Boolean(ports.capturePayment))
        : false;
      if (typeof requiresCapture !== "boolean") throw new Error("Payment capture requirement was not confirmed");
      const order = await ports.createOrder(
        request,
        calculation,
        reservation,
        authorization,
        digitalReservation,
        checkpoint.deliverySelection,
      );
      checkpoint.results.order = order;
      checkpoint.completed.push("ORDERED");
      let capture;
      if (requiresCapture) {
        checkpoint.results.paymentCaptureUnconfirmed = true;
        capture = await ports.capturePayment(request, order, authorization);
        if (capture?.status !== "CAPTURED")
          throw new Error("Payment capture was not confirmed");
        checkpoint.results.capture = capture;
        checkpoint.results.paymentCaptureUnconfirmed = false;
        checkpoint.completed.push("PAYMENT_CAPTURED");
      }
      const promotionCommit = ports.commitPromotions
        ? await ports.commitPromotions(request, calculation, order)
        : undefined;
      checkpoint.results.promotionCommit = promotionCommit;
      if (promotionCommit) checkpoint.completed.push("PROMOTION_COMMITTED");
      const digitalSale = ports.confirmDigitalSale
        ? await ports.confirmDigitalSale(request, order, digitalReservation)
        : digitalReservation;
      checkpoint.results.digitalSale = digitalSale;
      checkpoint.completed.push("DIGITAL_SOLD");
      const release = await ports.releaseFulfillment(request, order);
      checkpoint.results.release = release;
      checkpoint.completed.push("RELEASED");
      const digitalDelivery = ports.deliverDigitalUnits
        ? await ports.deliverDigitalUnits(request, order, digitalSale)
        : digitalSale;
      checkpoint.results.digitalDelivery = digitalDelivery;
      checkpoint.completed.push("DIGITAL_DELIVERED");
      const completed = await ports.complete(checkpoint, {
        order,
        calculation,
        reservation,
        digitalReservation,
        authorization,
        capture,
        promotionCommit,
        digitalSale,
        release,
        digitalDelivery,
      });
      return this.notifyCommitted(request, ports, completed);
    } catch (error) {
      if (guarded && claimStage === "PREPARED") {
        await cart.releaseCheckoutClaim(request, checkpoint.cartWriteClaim);
        throw error;
      }
      if (guarded && (claimStage === "STARTING" || checkpoint.cartFinalizationStarted)) throw error;
      if (Array.isArray(error.inventoryReservations)) {
        checkpoint.results.reservation = error.inventoryReservations;
        checkpoint.results.inventoryReservationRecoveryRequired = error.inventoryReservationRecoveryRequired === true;
      }
      if (Array.isArray(error.digitalReservations)) {
        checkpoint.results.digitalReservation = error.digitalReservations;
        checkpoint.results.digitalReservationRecoveryRequired =
          error.digitalReservationRecoveryRequired === true;
        checkpoint.results.digitalReservationUncertainKey =
          error.digitalReservationUncertainKey;
      }
      const compensated = await ports.compensate(checkpoint, error, request);
      if (guarded && compensated?.status === "COMPENSATED") {
        await SERVICE.DefaultCheckoutOperationService.releaseCompensatedCart(request);
      }
      throw error;
    }
  },
};
