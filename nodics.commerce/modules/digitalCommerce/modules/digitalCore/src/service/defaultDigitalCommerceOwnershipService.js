/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
const { confirmedModuleResponsePayload } = require("../../../../../../../nodics.foundation/modules/nService/src/utils/utils");
const { isDeepStrictEqual } = require("node:util");
/** Fixed request identifiers shared by dispatch and service discovery. */
const salePolicy = ["digitalCore", "digitalOwnership"];

/**
 * @module digitalCore/service/defaultDigitalCommerceOwnershipService
 * @description Adapts exact retained Product/binding evidence to a configured secured persisted
 * ownership owner, without owning transfer or settlement state.
 * @layer service
 * @owner digitalCore
 * @override Later layers select a qualified owner through digitalCore.digitalOwnership; source
 * defaults remain absent/off.
 * @remarks Digital ownership retains original binding and private cross-owner transport. New bundles
 * use settlement; historical source identity is retained. Completed bundles are final-sale and legacy
 * owners cannot be inferred from availability or caller flags.
 * Inputs and outputs are specified on each exported member below.
 * Effects and failures remain in the existing owner flow; missing evidence is never synthetic success.
 * Exported members: timestamp, isEntry, validCode, validAuthority, selected, transportSelected, receiver, settings, remote, resolveCompensation, availability, command,
 * verify, reserve, phase, verifyRecord, record, release, refund.
 * @override Customize through the existing loader-visible module members, preserving private
 * authority.
 */
module.exports = {
  /** Reads exact timestamp milliseconds without Date-to-string precision loss or non-date coercion. */
  timestamp: function (value) {
    return value instanceof Date ? value.getTime() : typeof value === "string" ? Date.parse(value) : NaN;
  },
  /** Recognizes only the complete ownership classification; contradictions never route to physical stock or coupon pools. */
  isEntry: function (entry) {
    const a = entry?.availability || {};
    if (a.digitalDeliveryType !== "DIGITAL_OWNERSHIP") return false;
    if (a.productType !== "DIGITAL" || a.inventoryStrategy !== "DIGITAL_COMMERCE") throw new Error("Contradictory digital ownership classification");
    return true;
  },
  /** Validates a configured deployment coordinate or logical connection identifier. */
  validCode: function (value) {
    return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(value);
  },
  /** Allows only Operational publication and exact optional server/environment pins. */
  validAuthority: function (value) {
    return value?.publication === "OPERATIONAL" &&
      Object.entries(value).every(([key, pin]) => ["publication", "server", "environment"].includes(key) && this.validCode(pin));
  },
  /** Uses a declared sender contribution for receiver-qualified selection and retains explicit overrides. */
  selected: function (policy, contributions) {
    if (policy.enabled === true) return true;
    if (policy.enabled !== null || policy.qualified !== null || !this.validCode(policy.owner?.moduleName)) return false;
    const selected = contributions ?? (typeof NODICS !== "undefined" &&
      NODICS.getRawModule?.(NODICS.getServerName?.())?.metaData?.nodics?.runtimeConfigurationContributions);
    return Array.isArray(selected) && selected.some(selection =>
      selection?.moduleName === policy.owner.moduleName && selection.namespace === "digitalCore" &&
      (selection.path === undefined || (Array.isArray(selection.path) &&
        selection.path.length === 1 && selection.path[0] === "digitalOwnership")));
  },
  /** Check the effective transport without consulting a different runtime during graph projection. */
  transportSelected: function (p, contributions) {
    return !!p && this.selected(p, contributions) && (p.qualified === true || p.qualified === null) &&
      this.validCode(p.owner?.moduleName) && this.validAuthority(p.owner.targetAuthority) &&
      !!p.owner.apiPrefix && Number.isSafeInteger(p.timeoutMilliseconds) && p.timeoutMilliseconds > 0;
  },
  /** Resolves the declared owner only where the sender actually owns Operational Digital execution. */
  receiver: function (p) {
    if (p.qualified !== null || !this.validCode(p.owner?.moduleName) || !p.owner.apiPrefix || !this.validAuthority(p.owner.targetAuthority) ||
        CONFIG.get("runtimeRole")?.publication !== "OPERATIONAL" ||
        SERVICE.DefaultModuleService?.isLocalModuleActive?.("digitalCore") !== true) return undefined;
    const { moduleName, apiPrefix, targetAuthority, connectionName } = p.owner;
    const peer = SERVICE.DefaultDeploymentModuleOwnershipService?.staticModuleReceiver?.(moduleName, targetAuthority, {
      connectionName,
      ownerContribution: {
        path: salePolicy,
        expected: { qualified: null, owner: { moduleName, apiPrefix, targetAuthority: { publication: targetAuthority.publication } } },
      },
    });
    if (!this.validCode(peer?.server) || !this.validCode(peer.environment) || !this.validCode(peer.connectionName) ||
        ["default", "options"].includes(peer.connectionName) || peer.runtimeRole?.publication !== targetAuthority.publication ||
        (targetAuthority.server && targetAuthority.server !== peer.server) ||
        (targetAuthority.environment && targetAuthority.environment !== peer.environment)) return undefined;
    return peer;
  },
  /**
   * Resolves an explicitly selected server-owned integration, never body-selected providers or
   * qualification inferred from availability. A receiver-owned contract uses the exact deployment
   * selected by owner metadata and independently admits each signed lifecycle operation.
   * @param {string} tenant Admitted tenant whose Digital ownership policy applies.
   * @returns {Object} Validated effective Digital ownership integration policy.
   * @remarks Effects: Reads framework configuration; registration is not qualification.
   * Failure behavior: Rejects incomplete/malformed provider or deployment policy.
   * @override Override through the effective module member; retain the original owner, scope and
   * evidence checks described above.
   */
  settings: function (tenant) {
    const p = (CONFIG.get("digitalCore", tenant) || {}).digitalOwnership || {};
    if (!this.transportSelected(p))
      throw new Error("Digital ownership owner is not qualified");
    const peer = this.receiver(p);
    const connectionName = p.qualified === null ? peer?.connectionName : p.owner.connectionName ??
      SERVICE.DefaultDeploymentModuleOwnershipService?.staticModuleReceiver?.(p.owner.moduleName, p.owner.targetAuthority)?.connectionName;
    if (!this.validCode(connectionName) || ["default", "options"].includes(connectionName))
      throw new Error("Digital ownership owner is not qualified");
    const targetAuthority = peer
      ? { ...p.owner.targetAuthority, server: peer.server, environment: peer.environment }
      : p.owner.targetAuthority;
    return structuredClone({ ...p, enabled: true, owner: { ...p.owner, connectionName, targetAuthority } });
  },
  /**
   * Executes one secured owner invocation and rejects failed or malformed envelopes; uncertain mutations
   * are not automatically retried.
   * @param {Object} r Original admitted tenant/Enterprise request, preserving authData and private owner
   * context.
   * @param {string} phase Fixed owner lifecycle phase; never arbitrary executable input.
   * @param {Object} payload Bounded original owner command selectors.
   * @returns {Promise<Object>} Validated response from one fixed qualified owner phase.
   * @remarks Effects: Performs one original scoped owner call; uncertain mutations are not automatically
   * retried.
   * Failure behavior: Rejects failed/malformed envelopes and propagates transport uncertainty.
   * @override Override through the effective module member; retain the original owner, scope and
   * evidence checks described above.
   */
  remote: async function (r, phase, payload) {
    const scope = { tenant: r.tenant, enterpriseCode: r.enterpriseCode };
    const p = this.settings(scope.tenant);
    if (typeof r.enterpriseCode !== "string" || !/^[A-Za-z0-9_.:@-]{1,128}$/.test(r.enterpriseCode) ||
        payload.enterpriseCode !== undefined && payload.enterpriseCode !== r.enterpriseCode)
      throw new Error("Digital ownership business scope changed");
    const response = await SERVICE.DefaultModuleService.invokeModule({ requireInternalAuth: true, local: false,
      ...require("../utils/utils").digitalOwnershipRequest(p.owner, phase),
      connectionName: p.owner.connectionName, targetAuthority: p.owner.targetAuthority, methodName: "POST", tenant: r.tenant, request: { tenant: r.tenant },
      requestBody: { ...payload, enterpriseCode: r.enterpriseCode }, header: {
        "Idempotency-Key": payload.idempotencyKey || payload.checkoutIdempotencyKey,
        "X-Correlation-Id": r.correlationId || payload.idempotencyKey || payload.checkoutIdempotencyKey },
      timeoutMs: p.timeoutMilliseconds, maxAttempts: 1,
      followRedirects: false, secureTransport: { required: true } });
    if (scope.tenant !== r.tenant || scope.enterpriseCode !== r.enterpriseCode ||
        !isDeepStrictEqual(this.settings(scope.tenant), p))
      throw new Error("Digital ownership owner changed");
    const value = confirmedModuleResponsePayload(response, 6);
    if (!value) throw new Error("Digital ownership owner failed");
    if (phase === "compensation-resolve") {
      // Compensation requires every reported envelope code to acknowledge the original operation.
      for (let envelope = response; envelope !== value; envelope = envelope.data ?? envelope.result) {
        if (envelope.code !== undefined && (typeof envelope.code !== "string" || !/^SUC_/.test(envelope.code)))
          throw new Error("Digital ownership owner failed");
      }
    }
    if (Array.isArray(value)) throw new Error("Digital ownership evidence is unavailable");
    return value;
  },
  /**
   * Resolves the original reserved command through the private domain owner, never mutable Cart/Product
   * or caller unit fields.
   * @param {Object} r Original admitted tenant/Enterprise request, preserving authData and private owner
   * context.
   * @param {Object} selector Exact original command selectors, not replacement financial instructions.
   * @returns {Promise<Object>} Original reserved unit resolved by its canonical owner.
   * @remarks Effects: Reads original command evidence; no current Cart/Product repricing or new
   * reservation.
   * Failure behavior: Rejects missing, foreign or mismatched retained selector binding.
   * @override Override through the effective module member; retain the original owner, scope and
   * evidence checks described above.
   */
  resolveCompensation: async function (r, selector) {
    if (/^bundle-operation:[a-f0-9]{64}$/.test(selector?.code || ""))
      return SERVICE.DefaultDigitalBundleSettlementService.resolve(r, selector);
    if (![r.tenant, r.enterpriseCode, r.ownerId, selector?.orderCode, selector?.checkoutIdempotencyKey].every(v => typeof v === "string" && v.trim()) ||
        selector.ownerId !== r.ownerId || !/^TRANSFER_[A-F0-9]{32}$/.test(selector.code || ""))
      throw new Error("Original compensation scope is required");
    const unit = await this.remote(r, "compensation-resolve", { contractVersion: 1, enterpriseCode: r.enterpriseCode,
      code: selector.code, ownerId: r.ownerId, orderCode: selector.orderCode, checkoutIdempotencyKey: selector.checkoutIdempotencyKey });
    if (unit.code !== selector.code || unit.tenant !== r.tenant || unit.enterpriseCode !== r.enterpriseCode ||
        unit.ownerId !== r.ownerId || unit.orderCode !== selector.orderCode || unit.checkoutIdempotencyKey !== selector.checkoutIdempotencyKey ||
        (unit.contractVersion !== undefined && unit.contractVersion !== 1) ||
        [unit.bindingCode, unit.entryCode, unit.productCode, unit.sku, unit.storeCode, unit.locale, unit.assetCode].some(v => typeof v !== "string" || !v.trim()) ||
        unit.idempotencyKey !== selector.checkoutIdempotencyKey + ":digital:" + unit.entryCode + ":0" ||
        !Number.isSafeInteger(unit.eventRevision) || unit.eventRevision < 0 || !/^[a-f0-9]{64}$/.test(unit.commandDigest || "") ||
        !Number.isFinite(this.timestamp(unit.expiresAt))) throw new Error("Original digital compensation command is unconfirmed");
    this.command({ ...r, payload: { orderCode: selector.orderCode } }, unit);
    return unit;
  },
  /**
   * Returns bounded unavailable supply for an unselected integration; selected reads require exact
   * retained binding pins and persisted owner evidence.
   * @param {Object} r Original admitted tenant/Enterprise request, preserving authData and private owner
   * context.
   * @param {Object} projection Canonical Product/owner projection.
   * @returns {Promise<Object>} Non-guaranteed supply projection or explicit unavailable state.
   * @remarks Effects: Reads canonical binding and live owner supply; never reserves or qualifies an
   * unselected provider.
   * Failure behavior: Rejects selected-provider proof failures or retained binding drift.
   * @override Override through the effective module member; retain the original owner, scope and
   * evidence checks described above.
   */
  availability: async function (r, projection) {
    if (projection.payload?.localizedAttributes?.bundleRef)
      return SERVICE.DefaultDigitalBundleSettlementService.availability(r, projection);
    const p = (CONFIG.get("digitalCore", r.tenant) || {}).digitalOwnership || {};
    const selected = this.selected(p);
    if (!selected || (p.qualified !== true && !this.receiver(p))) {
      const reasons = ENUMS.DigitalOwnershipAvailabilityReason;
      return { available: false, status: "UNAVAILABLE", guaranteed: false, reservableAt: "CHECKOUT_BEFORE_PAYMENT",
        inventoryStrategy: "DIGITAL_COMMERCE", productType: "DIGITAL", digitalDeliveryType: "DIGITAL_OWNERSHIP",
        reasonCode: !selected ? reasons.DIGITAL_OWNERSHIP_NOT_SELECTED.key : reasons.DIGITAL_OWNERSHIP_NOT_QUALIFIED.key };
    }
    this.settings(r.tenant);
    const payload = projection.payload, map = payload.variantSkuMap || {}, variants = payload.variantCodes || [];
    const candidates = variants.filter(code => typeof map[code] === "string" && (!r.sku || map[code] === r.sku) && (!r.variantCode || code === r.variantCode));
    if (candidates.length !== 1 || Number(r.quantity) !== 1) throw new Error("Digital ownership requires one exact retained asset unit");
    const variantCode = candidates[0], sku = map[variantCode];
    const reader = SERVICE.DefaultDigitalCommerceEntitlementService;
    const rows = await reader.readRecords(SERVICE.DefaultDigitalProductBindingService, r, {
      tenant: r.tenant, enterpriseCode: r.enterpriseCode, productCode: r.productCode, variantCode, sku, status: "ACTIVE",
    });
    if (rows.length === 0) {
      const reasons = ENUMS.DigitalOwnershipAvailabilityReason;
      return { available: false, status: "UNAVAILABLE", guaranteed: false,
        reservableAt: "CHECKOUT_BEFORE_PAYMENT", inventoryStrategy: "DIGITAL_COMMERCE",
        productType: "DIGITAL", digitalDeliveryType: "DIGITAL_OWNERSHIP",
        reasonCode: reasons.DIGITAL_OWNERSHIP_BINDING_UNAVAILABLE.key };
    }
    const b = rows[0], ref = b?.providerReference, pins = b?.evidence?.retainedProducts;
    if (!Array.isArray(pins) || !pins.length || pins.length > 20 || new Set(pins.map(pin => pin.locale)).size !== pins.length)
      throw new Error("Retained digital ownership locale pins are unavailable");
    const pin = pins.find(value => value.locale === r.locale);
    if (rows.length !== 1 || b.active !== true || b.tenant !== r.tenant || b.enterpriseCode !== r.enterpriseCode ||
        b.productCode !== r.productCode || b.variantCode !== variantCode || b.sku !== sku || b.status !== "ACTIVE" ||
        b.providerOwner !== "wasteCore" || b.digitalDeliveryType !== "DIGITAL_OWNERSHIP" || b.inventoryStrategy !== "DIGITAL_COMMERCE" ||
        !b.code || !Number.isSafeInteger(b.revision) || ref?.storeCode !== r.storeCode ||
        !ref.assetCode || ref.assetCode !== payload.localizedAttributes?.assetCode || !pin?.code || !pin.sourceHash || !pin.publicationVersion)
      throw new Error("Retained digital ownership binding is unavailable");
    const retainedRows = await reader.readRecords(SERVICE.DefaultProductSearchProjectionService, r, {
      tenant: r.tenant, enterpriseCode: r.enterpriseCode, code: pin.code, productCode: r.productCode,
      storeCode: r.storeCode, locale: r.locale,
    });
    const retained = retainedRows[0], retainedPayload = retained?.payload, retainedAttributes = retainedPayload?.localizedAttributes;
    if (retainedRows.length !== 1 || !["CURRENT", "STALE"].includes(retained.status) ||
        retained.sourceHash !== pin.sourceHash || retained.publicationVersion !== pin.publicationVersion ||
        retainedPayload?.variantCodes?.length !== 1 || retainedPayload.variantCodes[0] !== variantCode ||
        retainedPayload?.variantSkuMap?.[variantCode] !== sku || retainedAttributes?.assetCode !== ref.assetCode ||
        retainedAttributes.productType !== "DIGITAL" || retainedAttributes.digitalDeliveryType !== "DIGITAL_OWNERSHIP" ||
        retainedAttributes.inventoryStrategy !== "DIGITAL_COMMERCE")
      throw new Error("Retained digital ownership binding is unavailable");
    const response = await this.remote(r, "availability", { bindingCode: b.code, productCode: r.productCode, sku, storeCode: r.storeCode, locale: r.locale });
    if (typeof response.available !== "boolean" || response.assetCode !== ref.assetCode || response.status !== "OWNER_CHECKED")
      throw new Error("Digital asset availability is unconfirmed");
    return { available: response.available, status: response.available ? "AVAILABLE" : "UNAVAILABLE", guaranteed: false,
      reservableAt: "CHECKOUT_BEFORE_PAYMENT", inventoryStrategy: "DIGITAL_COMMERCE", productType: "DIGITAL",
      digitalDeliveryType: "DIGITAL_OWNERSHIP", assetCode: ref.assetCode, bindingCode: b.code, sku, variantCode, locale: r.locale };
  },
  /** Derives the fixed owner command from original checkout identity; never forwards arbitrary payload or caller asset/policy selection. */
  command: function (r, unit) {
    if (!r.ownerId || !r.enterpriseCode || !r.tenant || !r.payload?.orderCode || !unit.entryCode || !unit.productCode || !unit.sku || !unit.idempotencyKey || !unit.storeCode || !unit.locale || !unit.checkoutIdempotencyKey)
      throw new Error("Stable digital ownership purchase identity is required");
    return { code: unit.code, bindingCode: unit.bindingCode, ownerId: r.ownerId, orderCode: r.payload.orderCode,
      entryCode: unit.entryCode, productCode: unit.productCode, sku: unit.sku, storeCode: unit.storeCode,
      locale: unit.locale, checkoutIdempotencyKey: unit.checkoutIdempotencyKey, idempotencyKey: unit.idempotencyKey };
  },
  /** Verifies the full persisted owner response; no missing field is supplied locally as presumed delivery. */
  verify: function (r, command, result, status) {
    if (result.status !== status || result.digitalDeliveryType !== "DIGITAL_OWNERSHIP" || result.providerOwner !== "wasteCore" ||
        !result.code || !result.assetCode || result.tenant !== r.tenant || result.enterpriseCode !== r.enterpriseCode ||
        ["ownerId", "orderCode", "entryCode", "productCode", "sku", "storeCode", "locale", "idempotencyKey", "checkoutIdempotencyKey", "bindingCode"].some(key => result[key] !== command[key]) ||
        (command.code && result.code !== command.code) || !Number.isFinite(this.timestamp(result.expiresAt)) ||
        (["SOLD", "DELIVERED"].includes(status) && (!Number.isFinite(this.timestamp(result.soldAt)) ||
          result.evidence?.transferCode !== result.code || !result.evidence.capture?.paymentRef?.code || !result.evidence.settlement ||
          result.evidence.physicalCustodyTransferred !== false)) ||
        (status === "DELIVERED" && this.timestamp(result.deliveredAt) !== this.timestamp(result.soldAt))) throw new Error("Persisted digital ownership evidence is unconfirmed");
    return result;
  },
  /**
   * Re-resolves pinned Product and binding before acquisition, ignoring calculation-carried owner
   * selectors.
   * @param {Object} r Original admitted tenant/Enterprise request, preserving authData and private owner
   * context.
   * @param {Object} entry Original scoped Cart/Order entry.
   * @returns {Promise<Object>} Canonical original reservation unit.
   * @remarks Effects: Re-reads pinned Product/binding before invoking qualified reserve; never trusts
   * calculation-carried owner selectors.
   * Failure behavior: Rejects stale binding, unavailable supply or uncertain owner acknowledgement.
   * @override Override through the effective module member; retain the original owner, scope and
   * evidence checks described above.
   */
  reserve: async function (r, entry) {
    if (String(entry.quantity) !== "1") throw new Error("Digital ownership quantity must be one");
    const availability = await SERVICE.DefaultDigitalCommerceCheckoutService.availability({
      tenant: r.tenant, enterpriseCode: r.enterpriseCode, storeCode: r.storeCode, locale: r.locale,
      productCode: entry.productCode, sku: entry.sku, variantCode: entry.variantCode, quantity: 1, ownerId: r.ownerId, authData: r.authData,
    });
    // Unavailable supply may be this command's existing lock; only the persisted owner may distinguish replay from a competing buyer.
    if (!this.isEntry({ availability })) throw new Error("Digital asset is unavailable");
    if (availability.providerOwner === "digitalCore")
      return SERVICE.DefaultDigitalBundleSettlementService.reserve(r, entry, availability);
    const command = this.command(r, { entryCode: entry.code, productCode: entry.productCode, sku: entry.sku,
      storeCode: r.storeCode, locale: r.locale, bindingCode: availability.bindingCode, checkoutIdempotencyKey: r.idempotencyKey,
      idempotencyKey: r.idempotencyKey + ":digital:" + entry.code + ":0" });
    const result = this.verify(r, command, await this.remote(r, "reserve", command), "RESERVED");
    if (result.assetCode !== availability.assetCode) throw new Error("Reserved asset binding changed");
    return result;
  },
  /**
   * Confirms or delivers only the original persisted sale; eWaste independently re-reads Commerce
   * capture and original transfer evidence.
   * @param {Object} r Original admitted tenant/Enterprise request, preserving authData and private owner
   * context.
   * @param {Object} order Persisted original Order and owner binding.
   * @param {Object} unit Retained original Digital reservation/delivery unit.
   * @param {string} phase Fixed owner lifecycle phase; never arbitrary executable input.
   * @returns {Promise<Object>} Original confirmed/delivered sale result.
   * @remarks Effects: Delegates original bundle or legacy owner's phase after persisted payment/transfer
   * proof.
   * Failure behavior: Rejects phase mismatch, foreign unit or incomplete owner proof.
   * @override Override through the effective module member; retain the original owner, scope and
   * evidence checks described above.
   */
  phase: async function (r, order, unit, phase) {
    if (unit.providerOwner === "digitalCore") {
      const request = { ...r, payload: { ...r.payload, orderCode: order.code } };
      const sale = await SERVICE.DefaultDigitalBundleSettlementService.confirm(request, unit);
      if (phase !== "confirm" && phase !== "deliver") throw new Error("Unsupported bundle purchase phase");
      await SERVICE.DefaultDigitalBundleSettlementService.record(request, order, sale, phase === "deliver");
      return phase === "deliver" ? { ...sale, status: "DELIVERED" } : sale;
    }
    const request = { ...r, payload: { ...r.payload, orderCode: order.code } };
    if (unit.tenant !== r.tenant || unit.enterpriseCode !== r.enterpriseCode || unit.ownerId !== r.ownerId || unit.orderCode !== order.code)
      throw new Error("Digital ownership purchase scope changed");
    const command = this.command(request, unit), status = phase === "confirm" ? "SOLD" : "DELIVERED";
    const result = this.verify(request, command, await this.remote(request, phase, command), status);
    if (result.assetCode !== unit.assetCode) throw new Error("Original asset changed");
    await this.record(request, order, result, phase === "deliver");
    return result;
  },
  /** Requires a fresh exact ownership record, not the generic save helper's lifecycle-tolerant replay subset. */
  verifyRecord: async function (service, r, model) {
    const rows = await SERVICE.DefaultDigitalCommerceEntitlementService.readRecords(service, r, {
      code: model.code, tenant: r.tenant, enterpriseCode: r.enterpriseCode,
    });
    const saved = rows[0];
    if (rows.length !== 1 || saved.active !== true || Object.keys(model).some(key => {
      if (["revision", "correlationId"].includes(key)) return false;
      if (["purchasedAt", "deliveredAt"].includes(key))
        return !Number.isFinite(this.timestamp(saved[key])) || this.timestamp(saved[key]) !== this.timestamp(model[key]);
      return !isDeepStrictEqual(saved[key], model[key]);
    })) throw new Error("Original digital ownership record evidence changed");
    return saved;
  },
  /** Records entitlement/delivery evidence through the existing Digital owner after authoritative transfer confirmation. */
  record: async function (r, order, sale, delivered) {
    const owner = SERVICE.DefaultDigitalCommerceEntitlementService;
    const model = { code: owner.entitlementCode(r, { orderCode: order.code, providerCode: sale.code }),
      tenant: r.tenant, enterpriseCode: r.enterpriseCode, ownerId: r.ownerId, orderCode: order.code, orderEntryCode: sale.entryCode,
      productCode: sale.productCode, sku: sale.sku, providerOwner: "wasteCore", providerCode: sale.code,
      digitalDeliveryType: "DIGITAL_OWNERSHIP", status: "ACTIVE", revision: 0, purchasedAt: sale.soldAt,
      idempotencyKey: sale.idempotencyKey + ":entitlement", correlationId: r.correlationId || sale.idempotencyKey,
      evidence: { ...sale.evidence, assetCode: sale.assetCode, bindingCode: sale.bindingCode } };
    await owner.save(SERVICE.DefaultDigitalEntitlementService, r, model);
    const entitlement = await this.verifyRecord(SERVICE.DefaultDigitalEntitlementService, r, model);
    if (delivered) {
      const delivery = {
      code: "digitalDelivery:" + sale.code, tenant: r.tenant, enterpriseCode: r.enterpriseCode, ownerId: r.ownerId,
      entitlementCode: entitlement.code, orderCode: order.code, deliveryType: "DIGITAL_OWNERSHIP", providerOwner: "wasteCore",
      providerCode: sale.code, status: "DELIVERED", revision: 0, deliveredAt: sale.deliveredAt,
      idempotencyKey: sale.idempotencyKey + ":delivery", correlationId: r.correlationId || sale.idempotencyKey, evidence: model.evidence,
      };
      await owner.save(SERVICE.DefaultDigitalDeliveryService, r, delivery);
      await this.verifyRecord(SERVICE.DefaultDigitalDeliveryService, r, delivery);
    }
    return entitlement;
  },
  /**
   * Releases only original reservations whose owner proves durable terminal payment and persisted
   * cancellation; uncertainty remains failed.
   * @param {Object} r Original admitted tenant/Enterprise request, preserving authData and private owner
   * context.
   * @param {Object} unit Retained original Digital reservation/delivery unit.
   * @returns {Promise<Object>} Confirmed original release or explicit FAILED recovery-required result.
   * @remarks Effects: Invokes only canonical release after terminal original payment/cancellation proof;
   * retains uncertainty.
   * Failure behavior: Unavailable or uncertain owner release returns failure rather than fabricated
   * cleanup.
   * @override Override through the effective module member; retain the original owner, scope and
   * evidence checks described above.
   */
  release: async function (r, unit) {
    try {
      if (unit.providerOwner === "digitalCore") return await SERVICE.DefaultDigitalBundleSettlementService.release(r, unit);
      const command = this.command({ ...r, payload: { ...r.payload, orderCode: unit.orderCode } }, unit);
      const result = await this.remote(r, "cancel", command);
      if (!["CANCELLED", "EXPIRED"].includes(result.status)) throw new Error("Digital release is unconfirmed");
      this.verify(r, command, result, result.status);
      return { type: "DIGITAL_OWNERSHIP_RELEASE", code: unit.code, status: "COMPLETED" };
    } catch {
      return { type: "DIGITAL_OWNERSHIP_RELEASE", code: unit.code, status: "FAILED", errorCode: "DIGITAL_OWNERSHIP_RECOVERY_REQUIRED" };
    }
  },
  /**
   * Preserves completed-bundle finality and existing qualified legacy-owner refund dispatch without
   * inventing replacement authority.
   * @param {Object} r Original admitted tenant/Enterprise request, preserving authData and private owner
   * context.
   * @param {Object[]} items Original persisted purchased items.
   * @param {string} phase Fixed owner lifecycle phase; never arbitrary executable input.
   * @returns {Promise<Object>} Final-sale ineligibility or existing qualified historical-owner result.
   * @remarks Effects: Completed bundles refuse mutation; other admitted legacy phases remain delegated
   * to their canonical owner.
   * Failure behavior: Rejects final-sale mutation, unsupported phase or missing current Order
   * approval/owner proof.
   * @override Override through the effective module member; retain the original owner, scope and
   * evidence checks described above.
   */
  refund: async function (r, items, phase) {
    if (items.some(item => item.evidence?.finalSale === true || item.providerOwner === "digitalCore" && item.digitalDeliveryType === "DIGITAL_OWNERSHIP")) {
      if (phase === "preview") return { eligible: false, reason: "COMPLETED_BUNDLE_FINAL_SALE" };
      throw new Error("Completed bundle purchases are final sales");
    }
    const item = items[0], entry = r.entries?.[0], owner = SERVICE.DefaultDigitalCommerceEntitlementService;
    const exact = items.length === 1 && r.entries?.length === 1 && entry &&
      ["string", "number"].includes(typeof entry.quantity) && String(entry.quantity) === "1" &&
      [r.tenant, r.enterpriseCode, r.ownerId, r.orderCode, r.refundCode].every(v => typeof v === "string" && v) &&
      item?.active === true && item.tenant === r.tenant && item.enterpriseCode === r.enterpriseCode &&
      item.ownerId === r.ownerId && item.orderCode === r.orderCode && item.providerOwner === "wasteCore" &&
      item.digitalDeliveryType === "DIGITAL_OWNERSHIP" && item.productCode === entry.productCode && item.sku === entry.sku &&
      entry.code === r.orderCode + ":" + item.orderEntryCode && item.code && item.providerCode &&
      item.evidence?.transferCode === item.providerCode && item.evidence.assetCode &&
      item.evidence.physicalCustodyTransferred === false;
    if (!exact) {
      if (phase === "preview") return { eligible: false, reason: "MIXED_OR_INCOMPLETE_DIGITAL_ORDER" };
      throw new Error("Exact original one-asset digital order is required");
    }
    if (!["preview", "prepare", "settle", "complete"].includes(phase)) throw new Error("Unsupported ownership refund phase");
    const authority = await SERVICE.DefaultOrderRefundRecoveryService.paymentAuthority(r,
      phase === "preview" ? false : phase === "complete" ? true : "PREFLIGHT");
    if (["tenant", "enterpriseCode", "ownerId", "orderCode", "refundCode"].some(key => authority[key] !== r[key]) ||
        (phase !== "preview" && authority.allowExecution !== true)) throw new Error("Original Order refund authority changed");
    if (phase !== "preview") {
      const row = await SERVICE.DefaultOrderRefundRecoveryService.record(r), plan = row?.evidence?.plan;
      if (plan?.provider !== "digitalCore" || plan.domain?.kind !== "DIGITAL_OWNERSHIP" ||
          plan.domain.saleCode !== item.providerCode || plan.domain.assetCode !== item.evidence.assetCode ||
          !isDeepStrictEqual(plan.domain.entitlementCodes, [item.code])) throw new Error("Original approved ownership refund plan changed");
    }
    if (item.evidence.refundCode && item.evidence.refundCode !== r.refundCode) throw new Error("Entitlement belongs to another refund");
    if (!["ACTIVE", "REFUND_PENDING", "REVOKED"].includes(item.status) ||
        (phase === "preview" && item.status !== "ACTIVE") ||
        (phase === "settle" && item.status !== "REFUND_PENDING") ||
        (phase === "complete" && !["REFUND_PENDING", "REVOKED"].includes(item.status)) ||
        (phase === "prepare" && item.status === "ACTIVE" && item.evidence.refundCode) ||
        (item.status !== "ACTIVE" && item.evidence.refundCode !== r.refundCode) ||
        (["settle", "complete"].includes(phase) && item.evidence.refundCode !== r.refundCode))
      throw new Error("Original ownership entitlement refund lock is unavailable");
    if (phase === "prepare" && !item.evidence.refundCode)
      await owner.update(SERVICE.DefaultDigitalEntitlementService, r, item, {
        status: "REFUND_PENDING", evidence: { ...item.evidence, refundCode: r.refundCode },
      });
    const result = await this.remote(r, "refund-" + phase, {
      code: item.providerCode, entitlementCode: item.code, orderCode: r.orderCode,
      ownerId: r.ownerId, refundCode: r.refundCode, idempotencyKey: r.refundCode,
    });
    if (phase === "preview" && result.eligible === false) return result;
    if (result.saleCode !== item.providerCode || result.assetCode !== item.evidence.assetCode ||
        result.refundCode !== r.refundCode || !isDeepStrictEqual(result.entitlementCodes, [item.code]) ||
        (phase === "preview" ? result.eligible !== true || result.kind !== "DIGITAL_OWNERSHIP" :
          result.status !== (phase === "prepare" ? "PREPARED" : "COMPLETED")) ||
        (["settle", "complete"].includes(phase) && (!/^REVERSAL_[A-F0-9]{28}$/.test(result.eventCode || "") ||
          result.sellerReversalRef?.module !== "loyaltyLedger" || result.sellerReversalRef.schema !== "rewardLedgerEntry" ||
          !result.sellerReversalRef.code || result.sellerReversalRef.originalEntryCode !== item.evidence.settlement?.rewardSettlementRefs?.[0]?.code)))
      throw new Error("Original ownership refund owner evidence is unconfirmed");
    if (phase === "complete") {
      if (item.status !== "REVOKED") await owner.update(SERVICE.DefaultDigitalEntitlementService, r, item, {
        status: "REVOKED", revokedAt: new Date(),
      });
      const reversal = await owner.save(SERVICE.DefaultDigitalReversalService, r, {
        code: "refund:" + item.code, tenant: r.tenant, enterpriseCode: r.enterpriseCode, ownerId: r.ownerId,
        entitlementCode: item.code, orderCode: r.orderCode, requestType: "REFUND", policyDecision: "REVOKE_AND_REFUND",
        reasonCode: "APPROVED_ORIGINAL_ASSET_REFUND", status: "COMPLETED", revision: 0,
        idempotencyKey: r.refundCode, correlationId: r.correlationId || r.refundCode, decidedAt: new Date(),
        evidence: { refundCode: r.refundCode, saleCode: item.providerCode, assetCode: item.evidence.assetCode,
          ownershipReversalCode: result.eventCode, sellerReversalRef: result.sellerReversalRef },
      });
      if (reversal.status !== "COMPLETED" || !isDeepStrictEqual(reversal.evidence, {
        refundCode: r.refundCode, saleCode: item.providerCode, assetCode: item.evidence.assetCode,
        ownershipReversalCode: result.eventCode, sellerReversalRef: result.sellerReversalRef,
      })) throw new Error("Digital ownership reversal readback is unconfirmed");
    }
    return result;
  },
};
