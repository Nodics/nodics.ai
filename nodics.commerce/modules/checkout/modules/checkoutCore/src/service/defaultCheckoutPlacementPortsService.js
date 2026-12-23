/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
const { isDeepStrictEqual } = require("node:util");
const privateDestinations = new WeakMap();

const checkoutDeliveryAccess = Symbol('checkoutDeliveryAccess');


const { isCompleteGeneratedFind, confirmedGeneratedInsertRow, isConfirmedGeneratedRevisionUpdate } = require("../../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");
/**
 * @module checkoutCore/src/service/defaultCheckoutPlacementPortsService
 * @description Binds placement orchestration to generated domain repositories and owner services.
 * @layer service
 * @owner checkoutCore
 * @remarks Checkout's placement ports coordinate existing owners. CERTIFICATES means canonical
 * persisted zero-money consideration, not merely a zero calculation; Payment remains mandatory for
 * other baskets.
 * Inputs and outputs are specified on each exported member below.
 * Effects and failures remain in the existing owner flow; missing evidence is never synthetic success.
 * Exported members: certificateOnly, digitalReservationEntry, serviceAuthData,
 * persistenceModel, get, save, update, closeCart, digitalOwnerRequest, selectedPaymentMethod, preparePaymentMethod, paymentOperationScope, retainedPaymentIntent,
 * requiresProviderAuthorization, paymentRepository, recordOfflineAuthorization, create.
 * @override Customize through the existing loader-visible module members, preserving private
 * authority.
 */
module.exports = {
  /** Reattaches the submitted address only to the fixed private Fulfillment invocation. */
  deliveryRequest: function (access, request) {
    if (access !== checkoutDeliveryAccess) throw new Error('Operation requires its verified owner call');
    const destination = privateDestinations.get(request.httpRequest || request);
    if (!destination) return request;
    if (Object.hasOwn(request.payload, "shippingAddress") && !isDeepStrictEqual(destination, request.payload.shippingAddress))
      throw new Error("Conflicting original delivery destination");
    return { ...request, payload: { ...request.payload, shippingAddress: destination } };
  },

  /**
   * Checks priced coupon payment against the retained offer before authorizing funds. Only a complete zero-total certificate basket omits Payment.
   * @param {Object} request Original owner request with tenant, authData and operation selectors;
   * payload is not authority.
   * @param {Object} calculation Persisted current Cart calculation with price decisions and exact total.
   * @param {Object[]} reservations Original digital reservation receipts, not supplied success claims.
   * @returns {Promise<boolean>} True only when every retained allocation proves certificate-only
   * consideration.
   * @remarks Effects: Reads original reservation/acquisition proofs without executing Payment or
   * consuming inputs.
   * Failure behavior: Rejects malformed, inconsistent or unavailable original consideration evidence.
   * @override Override through the effective module member; retain the original owner, scope and
   * evidence checks described above.
   */
  certificateOnly: async function (request, calculation, reservations) {
    if (!Array.isArray(reservations)) return false;
    const allocations = reservations.filter(unit => unit.offerAllocationCode);
    if (!allocations.length) return false;
    const acquisition = SERVICE.DefaultDigitalCommerceCouponAcquisitionService;
    if (!acquisition?.commandForCoupon || !acquisition.allocation) throw new Error('Coupon consideration owner is unavailable');
    const entries = calculation.entries;
    if (!Array.isArray(entries) || !entries.length || new Set(entries.map(entry => entry.code)).size !== entries.length ||
        new Set(reservations.map(unit => unit.code)).size !== reservations.length) throw new Error('Coupon consideration is incomplete');
    let cart;
    const modes = new Set();
    const counts = new Map();
    const pricedEntries = new Set();
    for (const unit of allocations) {
      const command = await acquisition.commandForCoupon(request, unit);
      if (!command) throw new Error('Original coupon allocation is unavailable');
      const retained = await acquisition.allocation(command), identity = retained.identity;
      const entry = entries.find(value => value.code === identity.entryCode);
      if (!entry || entry.productCode !== identity.productCode || entry.sku !== command.payload.sku ||
          identity.orderCode !== request.payload.orderCode || retained.coupon.code !== unit.code)
        throw new Error('Coupon consideration does not match the original calculation');
      counts.set(entry.code, (counts.get(entry.code) || 0) + 1);
      const requirements = retained.offer.requirements;
      modes.add(requirements.type);
      if (requirements.type === 'PAYMENT') {
        cart ??= await this.deliveryCart(request);
        await acquisition.assertPricedCouponPayment(requirements, entry, calculation, this.selectedPaymentMethod(request), {
          tenant: request.tenant,
          storeCode: cart.storeCode,
        });
        pricedEntries.add(entry);
      }
    }
    if (pricedEntries.size) {
      if (modes.size !== 1) throw new Error('These coupons require different payment methods. Place separate orders.');
      for (const entry of pricedEntries) {
        if (SERVICE.DefaultExactAmountService.compare(String(entry.quantity), String(counts.get(entry.code))) !== 0)
          throw new Error('Priced coupon quantity does not match the reserved units');
      }
      return false;
    }
    if (!modes.has('CERTIFICATES') || modes.size !== 1 || allocations.length !== reservations.length) return false;
    if (entries.some(entry => SERVICE.DefaultExactAmountService.compare(String(entry.quantity), String(counts.get(entry.code) || 0)) !== 0) ||
        SERVICE.DefaultExactAmountService.compare(calculation.totalAmount, '0') !== 0)
      throw new Error('Certificate-only consideration requires complete allocations and exact zero total');
    return true;
  },
  /** Routes only exact calculated domain strategies to Digital Core; incomplete ownership metadata never becomes physical stock. @param {Object} entry Canonical calculated entry. @returns {boolean} Digital domain reservation required. */
  digitalReservationEntry: function (entry) {
    const a = entry?.availability || {};
    if (a.inventoryStrategy === "COUPON_CODE_POOL") return true;
    if (a.inventoryStrategy === "DIGITAL_COMMERCE" || a.digitalDeliveryType === "DIGITAL_OWNERSHIP") {
      if (a.inventoryStrategy !== "DIGITAL_COMMERCE" || a.digitalDeliveryType !== "DIGITAL_OWNERSHIP" ||
          a.productType !== "DIGITAL") throw new Error("Unsupported digital reservation classification");
      return true;
    }
    if (a.productType === "DIGITAL") throw new Error("Unsupported digital reservation classification");
    return false;
  },
  /**
   * Executes `serviceAuthData` as a loader-visible operation owned by this module.
   * @param {*} request Value defined by the owning module contract.
   * @returns {*} Result defined by the owning module contract.
   * @override Later-loaded modules may replace this member through the standard merge contract.
   */
  serviceAuthData: function (request) {
    return {
      tenant: request.tenant ?? request.authData?.tenant,
      enterpriseCode: request.enterpriseCode,
      entCode: request.enterpriseCode,
      principalId: "commerceCheckoutPlacementService",
      code: "commerceCheckoutPlacementService",
      loginId: "commerceCheckoutPlacementService",
      principalType: "service",
      userGroups: ["serviceAccountUserGroup"],
      groups: ["serviceAccountUserGroup"],
    };
  },
  /** Projects the admitted purchasing owner into Digital operations without replacing the signed actor. */
  digitalOwnerRequest: function (request) {
    const owner = request?.ownerRef;
    if (!owner || Object.keys(owner).sort().join(",") !== "code,module,schema" ||
        owner.module !== "profile" || !["customer", "enterprise"].includes(owner.schema) ||
        typeof owner.code !== "string" || !/^[A-Za-z0-9][A-Za-z0-9_.:@-]{0,255}$/.test(owner.code))
      throw new Error("Canonical Digital purchasing owner is required");
    return { ...request, ownerId: owner.code };
  },
  /**
   * Executes `persistenceModel` as a loader-visible operation owned by this module.
   * @param {*} model Value defined by the owning module contract.
   * @returns {*} Result defined by the owning module contract.
   * @override Later-loaded modules may replace this member through the standard merge contract.
   */
  persistenceModel: function (model) {
    const now = new Date();
    return Object.assign({}, model, {
      active: model.active !== undefined ? model.active : true,
      created: model.created instanceof Date ? model.created : now,
      updated: now,
      occurredAt: model.occurredAt instanceof Date ? model.occurredAt : now,
    });
  },
  /** Reads a bounded generated projection. @param {Object} service Service. @param {string} tenant Tenant. @param {Object} query Query. @param {Object} authData Auth context. @param {number} limit Limit. @returns {Promise<Array>} Records. */
  get: async function (service, tenant, query, authData, limit = 20) {
    if (!tenant || (authData?.tenant !== undefined && authData.tenant !== tenant))
      throw new Error("A matching checkout tenant is required");
    const selected = { ...query, tenant };
    const response = await service.get({ tenant, authData, query: { ...selected },
      options: { recursive: false, skipItemCache: true }, searchOptions: { pageSize: limit, pageNumber: 1 } });
    if (!isCompleteGeneratedFind(response, limit) || response.count !== response.result.length ||
        response.result.some(row => Object.entries(selected).some(([key, value]) => row[key] !== value)))
      throw new Error("Checkout recovery read is unconfirmed");
    return response.result;
  },
  /** Persists a generated model and checks that its acknowledgement belongs to this original operation. */
  save: async function (service, tenant, model, authData) {
    if (!tenant || model.tenant !== tenant || (authData?.tenant !== undefined && authData.tenant !== tenant))
      throw new Error("A matching checkout tenant is required");
    const submitted = this.persistenceModel(model);
    const scope = Object.fromEntries(["code", "tenant", "enterpriseCode", "ownerId", "orderCode", "cartCode",
      "participantEnterpriseCode", "idempotencyKey", "status"].filter(key => submitted[key] !== undefined)
      .map(key => [key, submitted[key]]));
    const saved = confirmedGeneratedInsertRow(await service.save({ tenant, authData, model: submitted }));
    if (!saved || !scope.code || Object.entries(scope).some(([key, value]) => saved[key] !== value))
      throw new Error("Checkout persistence is unconfirmed");
    return saved;
  },
  /** Retires a Cart row using its original owner and revision and reads back that exact successor. */
  update: async function (service, tenant, model, patch, authData) {
    if (!tenant || model.tenant !== tenant || (authData?.tenant !== undefined && authData.tenant !== tenant) ||
        !Number.isSafeInteger(model.revision) || !Number.isSafeInteger(model.revision + 1))
      throw new Error("Checkout Cart revision is unconfirmed");
    const selected = Object.fromEntries(["code", "tenant", "enterpriseCode", "ownerId", "cartCode"]
      .filter(key => model[key] !== undefined).map(key => [key, model[key]]));
    const successor = { ...patch, revision: model.revision + 1 };
    const changed = await service.update({ tenant, authData, query: { ...selected, revision: model.revision },
      model: { $set: successor }, options: { recursive: false, upsert: false } });
    if (!isConfirmedGeneratedRevisionUpdate(changed)) throw new Error("Checkout Cart change is unconfirmed");
    const [saved] = await this.get(service, tenant, selected, authData, 1);
    if (!saved || Object.entries(successor).some(([key, value]) => saved[key] !== value))
      throw new Error("Checkout Cart change readback is unconfirmed");
    return saved;
  },
  /** Closes a pre-claim auction or recovered purchase only against its persisted Order and exact original lines. */
  closeCart: async function (request) {
    const cartOwner = SERVICE.DefaultCartOperationService;
    const orderCode = request.payload?.orderCode, cartCode = request.payload?.cartCode;
    if (!orderCode || !cartCode || !request.idempotencyKey) throw new Error("Original Cart closure is unconfirmed");
    const order = await this.retainedOrder(request, request.merchantScope?.storeCode);
    if (order?.status !== 'PLACED' || order.cartCode !== cartCode || order.code !== orderCode ||
        ['ownerRef', 'actorRef', 'participantEnterpriseCode', 'merchantScope'].some(key =>
          order.evidence?.[key] !== undefined && !isDeepStrictEqual(order.evidence[key], request[key])))
      throw new Error("Original placed Order is unavailable for Cart closure");
    const auth = this.serviceAuthData(request);
    const scope = { tenant: request.tenant, ownerId: request.ownerId, enterpriseCode: request.enterpriseCode, cartCode };
    const [cart] = await this.get(SERVICE.DefaultCartService, request.tenant,
      { code: cartCode, ownerId: request.ownerId, enterpriseCode: request.enterpriseCode }, auth, 1);
    if (!cart || (request.merchantScope && !isDeepStrictEqual(cart.merchantScope, request.merchantScope)))
      throw new Error("Original Cart closure is unconfirmed");
    const { purchased, active } = await this.placedCartEntries(request, scope, auth);
    const existing = await cartOwner.retainedCheckoutClaim(request, orderCode);
    if (!existing && cart.status === 'PLACED' && cart.active === false && !active.length)
      return { cartCode, cartClosed: true, orderedEntryCount: purchased.size };
    const claim = existing || await cartOwner.adoptPlacedCheckoutClaim(request, orderCode, [...purchased]);
    // Claim acquisition fenced later writers. Recheck quantity and SKU after acquiring it too.
    const confirmed = await this.placedCartEntries(request, scope, auth);
    if (!isDeepStrictEqual(confirmed.purchased, purchased)) throw new Error("Original Order lines changed during Cart closure");
    const receipt = await cartOwner.finishCheckoutClaim(request, claim);
    if (receipt?.cartCode !== cartCode || receipt.cartClosed !== true || receipt.orderedEntryCount !== purchased.size)
      throw new Error("Original Cart closure is unconfirmed");
    return { cartCode, cartClosed: true, orderedEntryCount: purchased.size };
  },

  /** Matches the entire placed Order against owner-scoped Cart entries, including rows already retired on a prior attempt. */
  placedCartEntries: async function (request, scope, auth) {
    const orderCode = request.payload.orderCode;
    const orderLines = await this.get(SERVICE.DefaultCommerceOrderEntryService, request.tenant, { ...scope, orderCode }, auth, 500);
    const active = await this.get(SERVICE.DefaultCartEntryService, request.tenant, { ...scope, status: 'ACTIVE' }, auth, 500);
    const prefix = orderCode + ':', purchased = new Set();
    if (!orderLines.length) throw new Error("Original Order lines are unavailable for Cart closure");
    for (const line of orderLines) {
      const code = typeof line.code === 'string' && line.code.startsWith(prefix) && line.code.slice(prefix.length);
      if (!code || purchased.has(code) || line.status !== 'PLACED' || line.idempotencyKey !== request.idempotencyKey + ':order-entry:' + code)
        throw new Error("Original Order line identity changed");
      purchased.add(code);
      const [entry] = await this.get(SERVICE.DefaultCartEntryService, request.tenant, { ...scope, code }, auth, 1);
      if (!entry || !line.sku || !line.productCode || !line.quantity || entry.sku !== line.sku ||
          entry.productCode !== line.productCode || String(entry.quantity) !== String(line.quantity) ||
          !(entry.status === 'ACTIVE' && entry.active === true || entry.status === 'REMOVED' && entry.active === false))
        throw new Error("Original Cart and Order line evidence differs");
    }
    if (active.some(line => !purchased.has(line.code))) throw new Error("Cart contains an unordered entry");
    return { purchased, active };
  },

  /** Pins Cart's stable original claim without exposing its handle or storing a second mutation authority. */
  cartFinalizationDigest: function (request, claim) {
    if (!claim || claim.cartCode !== request.payload.cartCode || claim.orderCode !== request.payload.orderCode ||
        typeof claim.commandDigest !== 'string' || !/^[a-f0-9]{64}$/.test(claim.commandDigest) ||
        !Number.isSafeInteger(claim.epoch) || claim.epoch < 0 || !Number.isSafeInteger(claim.cartRevision) || claim.cartRevision < 0)
      throw new Error("Original Checkout Cart claim is unavailable");
    return require('node:crypto').createHash('sha256').update(JSON.stringify([
      claim.cartCode, claim.orderCode, claim.commandDigest, claim.epoch, claim.cartRevision
    ])).digest('hex');
  },
  /** Recognizes the original post-business boundary for read-only status and narrowly scoped continuation. */
  pendingCartFinalization: function (row) {
    const e = row?.evidence;
    if (row?.status !== 'FINALIZING_CART' || !Number.isSafeInteger(row.revision) || row.revision < 0 ||
        !row.idempotencyKey || !row.orderCode || !row.cartCode || e?.orderCode !== row.orderCode ||
        e.cartFinalization?.version !== 1 || !/^[a-f0-9]{64}$/.test(e.cartFinalization.claimDigest || '') ||
        e.cartClosure !== undefined || e.compensation !== undefined || !Array.isArray(e.completed)) return false;
    if (row.code !== row.orderCode && !(row.code === row.idempotencyKey && this.completedPaymentJournal({ ...row, status: 'COMPLETED' }))) return false;
    const required = ['VALIDATED','CALCULATED', ...(e.ownerRef?.schema === 'enterprise' ? ['SPENDING_ADMITTED'] : []),
      'RESERVED','DIGITAL_RESERVED', ...(e.completed.includes('AUTHORIZED') ? ['AUTHORIZED'] : []), 'ORDERED',
      ...(e.completed.includes('PAYMENT_CAPTURED') ? ['PAYMENT_CAPTURED'] : []),
      ...(e.completed.includes('PROMOTION_COMMITTED') ? ['PROMOTION_COMMITTED'] : []), 'DIGITAL_SOLD','RELEASED','DIGITAL_DELIVERED'];
    return isDeepStrictEqual(e.completed, required) && (!e.completed.includes('PAYMENT_CAPTURED') || e.completed.includes('AUTHORIZED'));
  },
  /** Reads the unique original command across Order-keyed and Loyalty command-keyed historical identities. */
  cartFinalizationRow: async function (request) {
    const rows = await this.get(SERVICE.DefaultCheckoutCheckpointService, request.tenant,
      { ownerId: request.ownerId, idempotencyKey: request.idempotencyKey }, this.serviceAuthData(request), 1);
    return rows[0];
  },
  /** Requires exact durable acknowledgement or an independently read identical successor after an uncertain write. */
  writeCartFinalization: async function (request, model, predecessor) {
    const service = SERVICE.DefaultCheckoutCheckpointService, authData = this.serviceAuthData(request);
    let failure;
    try {
      if (predecessor) {
        const query = Object.fromEntries(['code','tenant','ownerId','enterpriseCode','idempotencyKey','cartCode','orderCode','status','revision','evidence']
          .filter(k => predecessor[k] !== undefined).map(k => [k, predecessor[k]]));
        const response = await service.update({ tenant: request.tenant, authData, query,
          model: { $set: { evidence: model.evidence, revision: model.revision, status: model.status } },
          options: { recursive: false, upsert: false, returnModified: false } });
        if (!isConfirmedGeneratedRevisionUpdate(response)) throw new Error("Cart finalization transition is unconfirmed");
      } else {
        const response = await service.save({ tenant: request.tenant, authData, model: this.persistenceModel(model),
          options: { insertOnly: true, recursive: false } });
        const inserted = confirmedGeneratedInsertRow(response);
        if (inserted?.tenant !== model.tenant || inserted.code !== model.code) throw new Error("Cart finalization insert is unconfirmed");
      }
    } catch (error) { failure = error; }
    const saved = await this.cartFinalizationRow(request);
    if (!saved || ['code','tenant','enterpriseCode','ownerId','idempotencyKey','cartCode','orderCode','status','revision','evidence']
      .some(k => !isDeepStrictEqual(saved[k], model[k]))) throw failure || new Error("Cart finalization readback is unconfirmed");
    return saved;
  },
  /** Performs only the original Cart closure and the terminal checkpoint transition. All business effects precede this intent. */
  finishCartFinalization: async function (request, pending) {
    if (!this.pendingCartFinalization(pending) || !Number.isSafeInteger(pending.revision + 1) ||
        ['tenant','enterpriseCode','ownerId','idempotencyKey'].some(k => pending[k] !== request[k]) ||
        pending.cartCode !== request.payload.cartCode || pending.orderCode !== request.payload.orderCode ||
        ['ownerRef','actorRef','participantEnterpriseCode','merchantScope'].some(k => !isDeepStrictEqual(pending.evidence[k], request[k])))
      throw new Error("Original Cart finalization scope changed");
    const carts = SERVICE.DefaultCartOperationService, claim = await carts.retainedCheckoutClaim(request, pending.orderCode);
    if (this.cartFinalizationDigest(request, claim) !== pending.evidence.cartFinalization.claimDigest)
      throw new Error("Original Cart finalization claim changed");
    const receipt = await carts.finishCheckoutClaim(request, claim);
    if (receipt?.cartCode !== pending.cartCode || receipt.cartClosed !== true || !Number.isSafeInteger(receipt.orderedEntryCount) || receipt.orderedEntryCount < 1)
      throw new Error("Original Cart closure is unconfirmed");
    const { cartFinalization, ...evidence } = pending.evidence;
    return this.writeCartFinalization(request, { ...pending, status: 'COMPLETED', revision: pending.revision + 1,
      evidence: { ...evidence, cartClosure: { cartCode: pending.cartCode, cartClosed: true, orderedEntryCount: receipt.orderedEntryCount } } }, pending);
  },
  /** Qualifies the existing checkpoint's unique identity, insert-only capability and owner-managed revision CAS; never initializes storage. */
  paymentJournalPersistence: async function (request) {
    const model = NODICS.getModels('checkoutCore', request.tenant)?.[UTILS.createModelName('checkoutCheckpoint')];
    if (!model || model.versioned === true || model.primaryKey !== 'code' || typeof model.compareAndSetItem !== 'function' ||
        typeof model.updateItems !== 'function' || model.rawSchema?.definition?.revision?.type !== 'int' ||
        SERVICE.DefaultModelConcurrencyService.getField(model.rawSchema) || model.dataBase?.getOptions?.()?.modelUpdateOptions?.upsert === true) throw new Error('Checkout Payment journal CAS is unavailable');
    const indexes = await SERVICE.DefaultDatabaseModelHandlerService.inspectIndexes(model);
    if (indexes?.versioned !== false || !indexes.indexes?.some(index => index.unique === true && !index.sparse &&
        !index.partialFilterExpression && (!index.collation || index.collation.locale === 'simple') && index.key?.code === 1 &&
        Object.keys(index.key).every(key => ['code', 'tenant'].includes(key)))) throw new Error('Checkout Payment journal identity is unavailable');
  },
  /** Inserts and verifies the original pre-dispatch checkpoint. Only this successful insertion may dispatch; ambiguous acknowledgements never grant ownership. */
  claimPaymentDispatch: async function (request, checkpoint, method, reservations) {
    const same = require('node:util').isDeepStrictEqual;
    checkpoint.results.paymentJournalAttempted = true;
    const expectedPhases = ['VALIDATED', 'CALCULATED', ...(request.ownerRef?.schema === 'enterprise' ? ['SPENDING_ADMITTED'] : []), 'RESERVED', 'DIGITAL_RESERVED'];
    if (request.auctionFunds || !request.ownerRef || !request.actorRef || typeof request.ownerId !== 'string' || !request.ownerId ||
        method.methodCode !== 'LOYALTY_REWARD' ||
        !same(checkpoint.completed, expectedPhases) || method.idempotencyKey !== request.idempotencyKey + ':payment' ||
        method.orderCode !== request.payload.orderCode || method.cartCode !== request.payload.cartCode ||
        ['tenant', 'ownerId', 'ownerRef', 'actorRef', 'participantEnterpriseCode'].some(k => !same(method[k], request[k]) || !same(checkpoint[k], request[k])) ||
        checkpoint.enterpriseCode !== request.enterpriseCode || checkpoint.idempotencyKey !== request.idempotencyKey ||
        method.enterpriseCode !== (request.authData?.enterpriseCode || request.authData?.entCode || request.enterpriseCode) ||
        !same(checkpoint.merchantScope, request.merchantScope) ||
        !['walletCode', 'programCode', 'rewardTypeCode', 'amount', 'currency'].every(k => typeof method[k] === 'string' && method[k].trim()) ||
        !/^(0|[1-9]\d*)(\.\d+)?$/.test(method.amount) || !/[1-9]/.test(method.amount) ||
        !Array.isArray(reservations) || reservations.length > 256 || !Array.isArray(checkpoint.results.reservation) || checkpoint.results.reservation.length > 256)
      throw new Error('Original Payment journal scope is invalid');
    await this.paymentJournalPersistence(request);
    const units = reservations.map(unit => {
      if (!unit || typeof unit.code !== 'string' || !unit.code || typeof unit.idempotencyKey !== 'string' ||
          !unit.idempotencyKey.startsWith(request.idempotencyKey + ':digital:')) throw new Error('Original Digital reservation identity is required');
      return { code: unit.code, idempotencyKey: unit.idempotencyKey,
        ...(unit.offerAllocationCode ? { offerAllocationCode: unit.offerAllocationCode } : {}),
        ...(unit.digitalDeliveryType ? { digitalDeliveryType: unit.digitalDeliveryType } : {}) };
    });
    const inventory = checkpoint.results.reservation.map(unit => {
      if (typeof unit?.code !== 'string' || !unit.code) throw new Error('Original Inventory reservation identity is required');
      return { code: unit.code };
    });
    const intent = Object.fromEntries(['walletCode', 'programCode', 'rewardTypeCode', 'amount'].map(k => [k, method[k]]));
    const journal = { contractVersion: 1, claimId: require('node:crypto').randomUUID(), paymentKey: method.idempotencyKey,
      orderCode: method.orderCode, cartCode: method.cartCode, currency: method.currency,
      completed: structuredClone(checkpoint.completed), inventoryReservations: inventory, digitalReservations: units };
    const governed = units.length > 0 && units.every(unit => unit.offerAllocationCode || unit.digitalDeliveryType === 'DIGITAL_OWNERSHIP');
    const model = { code: request.idempotencyKey, idempotencyKey: request.idempotencyKey, tenant: request.tenant,
      enterpriseCode: request.enterpriseCode, ownerId: request.ownerId, cartCode: method.cartCode, orderCode: method.orderCode,
      revision: 0, status: 'COMPENSATION_REQUIRED', correlationId: checkpoint.correlationId || request.idempotencyKey,
      evidence: { ownerRef: request.ownerRef, actorRef: request.actorRef, participantEnterpriseCode: request.participantEnterpriseCode,
        ...(request.merchantScope ? { merchantScope: request.merchantScope } : {}),
        ...(checkpoint.placementOrigin ? { placementOrigin: checkpoint.placementOrigin } : {}), orderCode: method.orderCode,
        ...(checkpoint.deliverySelection ? { deliverySelection: checkpoint.deliverySelection } : {}),
        originalAuthorization: intent, originalPaymentDispatch: journal, completed: structuredClone(checkpoint.completed),
        inventoryReservationRecoveryRequired: false, digitalReservationRecoveryRequired: false,
        errorCode: 'ERR_CHECKOUT_PAYMENT_UNCONFIRMED',
        compensation: inventory.map(unit => ({ type: 'INVENTORY_RELEASE', code: unit.code, status: 'FAILED', errorCode: 'INVENTORY_RELEASE_UNCONFIRMED' })).concat(units.map(unit => ({ type: unit.digitalDeliveryType === 'DIGITAL_OWNERSHIP' ? 'DIGITAL_OWNERSHIP_RELEASE' : 'DIGITAL_COUPON_RELEASE',
          code: unit.code, status: 'FAILED', errorCode: 'DIGITAL_RELEASE_PENDING_PAYMENT_EVIDENCE' }))),
        ...(governed ? { couponAcquisitionRecovery: { status: 'READY', orderCode: method.orderCode, cartCode: method.cartCode,
          paymentMethod: 'LOYALTY_REWARD', paymentAttemptUnconfirmed: true, reservations: units } } : {}) } };
    const response = await SERVICE.DefaultCheckoutCheckpointService.save({ tenant: request.tenant,
      authData: this.serviceAuthData(request), model: this.persistenceModel(model), options: { insertOnly: true, recursive: false } });
    const inserted = confirmedGeneratedInsertRow(response);
    if (!inserted || inserted.code !== model.code || inserted.tenant !== model.tenant)
      throw new Error('Original Payment journal insertion is unconfirmed');
    const saved = await SERVICE.DefaultCheckoutCompensationRecoveryService.checkpoint({ ...request, commandCode: request.idempotencyKey });
    if (Object.keys(model).some(k => !same(saved[k], model[k]))) throw new Error('Original Payment journal readback is unconfirmed');
    checkpoint.results.originalAuthorization = structuredClone(intent);
    checkpoint.results.paymentJournal = structuredClone(saved);
    return saved;
  },
  /** Requires the still-owned checkpoint before any terminal effects; a competing recovery or uncertain readback fences this worker. */
  paymentDispatchCheckpoint: async function (request, checkpoint) {
    const prior = checkpoint.results.paymentJournal;
    if (!prior) throw new Error('Original Payment journal is unconfirmed');
    const same = require('node:util').isDeepStrictEqual;
    if (['tenant', 'enterpriseCode', 'ownerId'].some(k => !same(request[k], prior[k])) ||
        ['ownerRef', 'actorRef', 'participantEnterpriseCode', 'merchantScope'].some(k => !same(request[k], prior.evidence[k])))
      throw new Error('Original Payment claimant scope changed');
    const current = await SERVICE.DefaultCheckoutCompensationRecoveryService.checkpoint({ ...request, commandCode: checkpoint.idempotencyKey });
    if (['code', 'idempotencyKey', 'tenant', 'enterpriseCode', 'ownerId', 'cartCode', 'orderCode', 'revision', 'status', 'evidence']
        .some(k => !same(current[k], prior[k]))) throw new Error('Original Payment journal ownership changed');
    return current;
  },
  /** Recognizes a completed original pre-dispatch journal without changing its command identity. Owner/actor and merchant admission remain the caller's responsibility. */
  completedPaymentJournal: function (row) {
    const journal = row?.evidence?.originalPaymentDispatch;
    return row?.status === 'COMPLETED' && typeof row.code === 'string' && row.code.length > 0 &&
      row.code === row.idempotencyKey && typeof row.orderCode === 'string' && row.orderCode.length > 0 &&
      row.orderCode === row.evidence?.orderCode && typeof row.cartCode === 'string' && row.cartCode.length > 0 &&
      journal?.contractVersion === 1 && journal.paymentKey === row.code + ':payment' &&
      journal.orderCode === row.orderCode && journal.cartCode === row.cartCode;
  },
  /** Advances the original checkpoint by exact CAS, retaining original intent and dispatch evidence; never upserts a second terminal row. */
  persistPlacementCheckpoint: async function (checkpoint, request, model) {
    if (!checkpoint.results.paymentJournalAttempted) return this.save(SERVICE.DefaultCheckoutCheckpointService, checkpoint.tenant, model, this.serviceAuthData(request));
    const prior = await this.paymentDispatchCheckpoint(request, checkpoint);
    if (model.tenant !== prior.tenant || model.ownerId !== prior.ownerId || model.enterpriseCode !== prior.enterpriseCode ||
        model.cartCode !== prior.cartCode || model.orderCode !== prior.orderCode || model.idempotencyKey !== prior.idempotencyKey ||
        ['ownerRef', 'actorRef', 'participantEnterpriseCode', 'merchantScope', 'placementOrigin', 'deliverySelection']
          .some(k => !require('node:util').isDeepStrictEqual(model.evidence?.[k], prior.evidence[k])))
      throw new Error('Original Payment terminal scope changed');
    const saved = await SERVICE.DefaultCheckoutCompensationRecoveryService.transition({ ...request, commandCode: checkpoint.idempotencyKey }, prior,
      model.status, { ...Object.fromEntries(Object.entries(model.evidence).filter(([, value]) => value !== undefined)), originalAuthorization: prior.evidence.originalAuthorization,
        originalPaymentDispatch: prior.evidence.originalPaymentDispatch });
    checkpoint.results.paymentJournal = structuredClone(saved);
    return saved;
  },
  /** Resolves the same explicit or default Checkout method for offer admission and Payment dispatch. */
  selectedPaymentMethod: function (request) {
    const { paymentMethod = "CARD" } = request.payload || {};
    return paymentMethod;
  },
  /** Selects a Payment-owned customer payment method service. @param {Object} request Checkout request. @param {Object} calculation Cart calculation. @returns {Object} Prepared method. */
  preparePaymentMethod: function (request, calculation) {
    const payload = request.payload || {};
    const base = {
      tenant: request.tenant,
      authData: request.authData,
      ownerId: request.ownerId,
      ownerRef: request.ownerRef,
      actorRef: request.actorRef,
      enterpriseCode: request.authData?.enterpriseCode || request.authData?.entCode || request.enterpriseCode,
      participantEnterpriseCode: request.participantEnterpriseCode,
      orderCode: payload.orderCode,
      cartCode: payload.cartCode,
      providerToken: payload.providerToken,
      walletCode: payload.walletCode,
      programCode: payload.programCode,
      rewardTypeCode: payload.rewardTypeCode,
      rewardAmount: payload.rewardAmount,
      rewardCurrency: payload.rewardCurrency,
      amount: calculation.totalAmount,
      currency: calculation.currency,
      idempotencyKey: request.idempotencyKey + ":payment",
      correlationId: request.correlationId,
    };
    switch (this.selectedPaymentMethod(request)) {
      case "CARD":
        return SERVICE.DefaultCardPaymentMethodService.prepare(base);
      case "WALLET":
        return SERVICE.DefaultWalletPaymentMethodService.prepare(base);
      case "LOYALTY_REWARD":
        return SERVICE.DefaultLoyaltyRewardPaymentMethodService.prepare({
          ...base,
          authorization: request.httpRequest?.headers?.authorization || request.authorization,
        });
      case "CASH_ON_DELIVERY":
        return SERVICE.DefaultCashOnDeliveryPaymentMethodService.prepare({ ...base, acceptTerms: payload.acceptTerms });
      default:
        throw new Error("Unsupported checkout payment method");
    }
  },
  /** Preserves the signed Loyalty partition separately from the merchant Payment partition. */
  paymentEnterprise: function (request, methodCode) {
    return methodCode === "LOYALTY_REWARD"
      ? request.participantEnterpriseCode || request.authData?.enterpriseCode || request.authData?.entCode
      : request.enterpriseCode;
  },
  /** Projects the authenticated participant and operation scope without reading browser financial selectors. */
  paymentOperationScope: function (request, methodCode) {
    return {
      tenant: request.tenant,
      authData: methodCode === "LOYALTY_REWARD" ? request.authData : this.serviceAuthData(request),
      authorization: request.authorization || request.httpRequest?.headers?.authorization,
      enterpriseCode: this.paymentEnterprise(request, methodCode),
      ownerId: request.ownerId,
      ownerRef: request.ownerRef,
      actorRef: request.actorRef,
      participantEnterpriseCode: request.participantEnterpriseCode,
      orderCode: request.payload.orderCode,
      cartCode: request.payload.cartCode,
    };
  },
  /** Maps an unresolved Payment outcome to the Checkout-owned, customer-safe status. */
  paymentFailure: function (code) {
    const definition = require("../utils/statusDefinitions")[code];
    if (typeof CLASSES !== "undefined" && CLASSES.NodicsError)
      return new CLASSES.NodicsError(code);
    return Object.assign(new Error(definition.message), { code, responseCode: Number(definition.code) });
  },
  /** Qualifies the original Payment ledger result against the same Checkout scope and original phase key. */
  retainedPaymentIntent: function (request, row, operation) {
    if (!row || typeof row.code !== "string" || !row.code || row.error || row.success === false || row.acknowledged === false ||
        row.reconciliationRequired === true ||
        row.errors !== undefined && (!Array.isArray(row.errors) || row.errors.length))
      throw new Error("Original Payment evidence is unconfirmed");
    const intent = SERVICE.DefaultPaymentProviderSelectionService.originalIntent(row);
    const expected = {
      tenant: request.tenant, enterpriseCode: this.paymentEnterprise(request, intent.methodCode),
      ownerId: request.ownerId, orderCode: request.payload.orderCode, cartCode: request.payload.cartCode,
      operation, idempotencyKey: request.idempotencyKey + ":payment" + (operation === "CAPTURE" ? ":capture" : ""),
    };
    if (Object.entries(expected).some(([key, value]) => intent[key] !== value) ||
        ![intent.providerReference, intent.amount, intent.currency].every(value => typeof value === "string" && value))
      throw new Error("Original Payment scope changed");
    return intent;
  },
  /** Qualifies original wallet dimensions, never using mutable checkout input to replace them. */
  retainedRewardTerms: function (methodCode, row) {
    if (methodCode !== "LOYALTY_REWARD") return {};
    const keys = ["walletCode", "programCode", "rewardTypeCode"];
    if (keys.some(key => typeof row.evidence?.[key] !== "string" || !row.evidence[key]))
      throw new Error("Original Loyalty payment terms are unavailable");
    return Object.fromEntries(keys.map(key => [key, row.evidence[key]]));
  },
  /** Identifies the existing offline authorization by its owner-saved evidence. */
  requiresProviderAuthorization: function (method) {
    return method && (method.methodCode ?? method.evidence?.methodCode) !== "CASH_ON_DELIVERY";
  },
  /** Builds a generated Payment transaction repository for placement. @param {Object} request Checkout request. @param {string} codeSeed Stable code seed. @returns {Object} Repository adapter. */
  paymentRepository: function (request, codeSeed, methodCode) {
    const self = this;
    const enterpriseCode = this.paymentEnterprise(request, methodCode);
    const persistence = { ...request, enterpriseCode };
    return {
      find: async (tenant, key) => {
        const query = { tenant, idempotencyKey: key, ...(enterpriseCode ? { enterpriseCode } : {}), ownerId: request.ownerId };
        const lookup = await SERVICE.DefaultPaymentTransactionEntryService.get({
          tenant, authData: self.serviceAuthData(persistence), query,
          options: { recursive: false, skipItemCache: true }, searchOptions: { pageSize: 2, pageNumber: 1 },
        });
        const rows = lookup?.result;
        if (!isCompleteGeneratedFind(lookup, 1) || lookup.count !== rows.length ||
            (lookup.totalCount !== undefined && lookup.totalCount !== rows.length) ||
            rows.some(row => !row || Object.entries(query).some(([name, value]) => row[name] !== value)))
          throw new Error("Original Payment lookup is unconfirmed");
        return rows[0];
      },
      record: (model) =>
        self.save(
          SERVICE.DefaultPaymentTransactionEntryService,
          request.tenant,
          Object.assign(
            {
              code: codeSeed,
              ownerId: request.ownerId,
              orderCode: request.payload.orderCode,
              cartCode: request.payload.cartCode,
              revision: 0,
            },
            model,
          ),
          self.serviceAuthData(persistence),
        ),
    };
  },
  /** Records a non-provider payment authorization for methods that do not expose external credentials. @param {Object} request Checkout request. @param {Object} method Prepared method. @returns {Promise<Object>} Transaction entry. */
  recordOfflineAuthorization: function (request, method) {
    return this.save(
      SERVICE.DefaultPaymentTransactionEntryService,
      request.tenant,
      {
        code: request.payload.orderCode + ":authorization",
        tenant: request.tenant,
        ownerId: request.ownerId,
        orderCode: request.payload.orderCode,
        cartCode: request.payload.cartCode,
        status: "AUTHORIZED",
        revision: 0,
        operation: "AUTHORIZE",
        amount: method.amount,
        currency: method.currency,
        idempotencyKey: method.idempotencyKey,
        correlationId: method.correlationId,
        evidence: { methodCode: method.methodCode, providerRequired: false },
      },
      this.serviceAuthData(request),
    );
  },
  /** Reads a previously placed Order by exact owner scope before qualifying new placement. */
  retainedOrder: async function (request, storeCode) {
    const service = SERVICE.DefaultCommerceOrderService;
    if (typeof service?.get !== "function") return undefined;
    const rows = await SERVICE.DefaultCheckoutCompensationRecoveryService.rows(service, request, {
      code: request.payload.orderCode,
    });
    if (rows.length > 1) throw new Error("Original Order evidence is ambiguous");
    const [order] = rows;
    if (order && (["enterpriseCode", "ownerId", "idempotencyKey"].some(key => request[key] !== order[key]) ||
        order.cartCode !== request.payload.cartCode ||
        storeCode !== undefined && order.evidence?.storeCode !== undefined && order.evidence.storeCode !== storeCode ||
        order.evidence?.ownerRef !== undefined && !require("node:util").isDeepStrictEqual(order.evidence.ownerRef, request.ownerRef)))
      throw new Error("Original Order authority changed");
    return order;
  },
  /**
   * Consumes a submitted private address at Checkout ingress before requesting Profile, Cart or Payment.
   * @param {Object} request Original admitted envelope with the shopper's parsed placement command.
   * @param {Function} operation Existing placement continuation receiving the scrubbed signed request.
   * @returns {Promise<*>} Result of that placement. Any error clears the request-bound destination.
   */
  withPrivateDeliveryInput: async function (request, operation) {
    const payload = request.payload;
    if (!Object.hasOwn(payload || {}, "shippingAddress")) return operation(request);
    const logger = SERVICE.DefaultLoggerService;
    const source = request.httpRequest || request;
    logger.assertSensitiveRequest(source);
    if (privateDestinations.has(source) || !payload.shippingAddress ||
        typeof payload.shippingAddress !== "object" || Array.isArray(payload.shippingAddress))
      throw new Error("Invalid original delivery destination");
    const destination = structuredClone(payload.shippingAddress);
    // Derived Cart/Checkout envelopes retain the original HTTP identity even when the payload is replaced.
    const capture = request.httpRequest || {};
    if (!request.httpRequest) logger.inheritRequestPrivacy(capture, source);
    for (const body of [payload, request.body, capture.body]) {
      if (body && Object.hasOwn(body, "shippingAddress") && !isDeepStrictEqual(body.shippingAddress, destination))
        throw new Error("Conflicting original delivery destination");
    }
    for (const body of [payload, request.body, capture.body]) {
      if (body && Object.hasOwn(body, "shippingAddress")) delete body.shippingAddress;
    }
    privateDestinations.set(capture, destination);
    try {
      return await operation(request.httpRequest ? request : { ...request, httpRequest: capture });
    } finally {
      privateDestinations.delete(capture);
    }
  },
  /** Reads the original Cart and checks its signed participant and merchant partition. */
  deliveryCart: async function (request) {
    const cart = await SERVICE.DefaultCartOperationService.cartSnapshot({ ...request, cartCode: request.payload.cartCode });
    if (!cart?.storeCode || cart.code !== request.payload.cartCode || cart.ownerId !== request.ownerId ||
        cart.enterpriseCode !== request.enterpriseCode || cart.tenant !== request.tenant ||
        request.merchantScope?.storeCode !== undefined && request.merchantScope.storeCode !== cart.storeCode) {
      throw new Error("Order requires its authoritative persisted Cart Store");
    }
    return cart;
  },
  /** Retains only the two public-safe Fulfillment identifiers; historical Orders have neither. */
  deliverySelection: function (row) {
    if (row?.shippingMethod === undefined && row?.deliveryReference === undefined) return undefined;
    if (!this.originIdentifier(row?.shippingMethod) || !this.originIdentifier(row?.deliveryReference))
      throw new Error("Original physical delivery evidence is incomplete");
    return { shippingMethod: row.shippingMethod, deliveryReference: row.deliveryReference };
  },
  /** Checks original Fulfillment evidence without authorizing a fresh selection on replay. */
  verifyDelivery: async function (request, order) {
    const selected = this.deliverySelection(order);
    if (!selected) return undefined;
    const scope = { orderCode: order.code, cartCode: order.cartCode, storeCode: order.evidence?.storeCode };
    const confirmed = await SERVICE.DefaultFulfillmentCheckoutDeliveryService.retained(this.deliveryRequest(checkoutDeliveryAccess, request), scope, selected);
    if (!require("node:util").isDeepStrictEqual(confirmed, selected)) throw new Error("Original physical delivery changed");
    return selected;
  },
  /** Resolves selection for a physical basket before inventory or financial effects. */
  preparePhysicalDelivery: async function (request, calculation) {
    if (!Array.isArray(calculation?.entries)) throw new Error("Calculated Cart entries are required");
    if (!calculation.entries.some(entry => !this.digitalReservationEntry(entry))) return undefined;
    const cart = await this.deliveryCart(request);
    const original = await this.retainedOrder(request, cart.storeCode);
    if (original) return this.verifyDelivery(request, original);
    const selected = await SERVICE.DefaultFulfillmentCheckoutDeliveryService.select(this.deliveryRequest(checkoutDeliveryAccess, request), cart);
    const safe = this.deliverySelection(selected);
    if (!safe || !require("node:util").isDeepStrictEqual(safe, selected)) throw new Error("Fulfillment did not confirm the original delivery");
    return safe;
  },
  /** Projects the persisted verified tuple. A legacy channel alone supplies no application proof. */
  retainedPlacementOrigin: function (order) {
    if (!order || order.applicationCode === undefined) return null;
    const { applicationCode, channelCode, salesChannelCode } = order;
    if (!this.originIdentifier(applicationCode) || !this.originIdentifier(channelCode) ||
        salesChannelCode !== undefined && !this.originIdentifier(salesChannelCode))
      throw new Error("Original Order placement origin is unconfirmed");
    return Object.freeze({ applicationCode, channelCode, ...(salesChannelCode && { salesChannelCode }) });
  },
  /** Uses the Store owner's bounded, case-sensitive identity format. */
  originIdentifier: function (value) {
    return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(value);
  },
  /** Resolves each original purchase's application and channel through the Store owner. */
  resolvePlacementOrigin: async function (request, storeCode, order = undefined) {
    if (order === undefined) order = await this.retainedOrder(request, storeCode);
    if (order) return this.retainedPlacementOrigin(order);
    const source = await SERVICE.DefaultCheckoutSalesChannelIngressService?.resolve(request, storeCode);
    const owner = SERVICE.DefaultStoreSalesChannelService;
    if (typeof owner?.resolveForCheckout !== "function") {
      if (source !== undefined || SERVICE.DefaultModuleService?.isLocalModuleActive?.("store") === true)
        throw new Error("Store sales channel authority is unavailable");
      return null;
    }
    const selected = await owner.resolveForCheckout(request, storeCode, source);
    if (selected === undefined && source === undefined) return null;
    if (!selected || selected.storeCode !== storeCode || !this.originIdentifier(selected.code))
      throw new Error("The Store sales channel is unconfirmed");
    const { applicationCode, channelCode } = selected;
    if (source === undefined && applicationCode === undefined && channelCode === undefined) return null;
    if (!this.originIdentifier(applicationCode) || !this.originIdentifier(channelCode) ||
        source?.applicationCode !== undefined && source.applicationCode !== applicationCode)
      throw new Error("The Store placement origin is unconfirmed");
    return Object.freeze({ applicationCode, channelCode, salesChannelCode: selected.code });
  },
  /** Creates a channel-bound Order once and accepts only exact original readback on retry. */
  insertChannelOrder: async function (request, model) {
    let error;
    try {
      const response = await SERVICE.DefaultCommerceOrderService.save({
        tenant: request.tenant,
        authData: this.serviceAuthData(request),
        model: this.persistenceModel(model),
        options: { insertOnly: true, recursive: false },
      });
      const inserted = confirmedGeneratedInsertRow(response);
      if (!inserted || inserted.code !== model.code || inserted.tenant !== model.tenant)
        throw new Error("Channel-bound Order insertion is unconfirmed");
    } catch (failure) {
      error = failure;
    }
    const retained = await this.retainedOrder(request, model.evidence.storeCode);
    if (!retained) throw error || new Error("Channel-bound Order insertion is unconfirmed");
    if (["applicationCode", "channelCode", "salesChannelCode", "currency", "totalAmount", "shippingMethod", "deliveryReference"]
        .some(key => retained[key] !== model[key]))
      throw new Error("Original channel-bound Order changed");
    return retained;
  },
  /** Keeps original Checkout inputs fenced when an authorized provider capture has no terminal readback. */
  retainUnconfirmedCapture: async function (request, checkpoint) {
    const authorization = checkpoint.results.authorization;
    const original = this.retainedPaymentIntent(request, authorization, "AUTHORIZE");
    const evidence = {
      ...Object.fromEntries(["ownerRef", "actorRef", "participantEnterpriseCode", "merchantScope", "placementOrigin", "deliverySelection"]
        .filter(key => checkpoint[key] !== undefined).map(key => [key, checkpoint[key]])),
      orderCode: original.orderCode, completed: checkpoint.completed, compensation: [],
      errorCode: "ERR_CHECKOUT_PAYMENT_CAPTURE_UNCONFIRMED",
      paymentCaptureIntent: {
        authorizationCode: authorization.code, providerReference: original.providerReference,
        providerCode: original.providerCode, methodCode: original.methodCode,
        amount: original.amount, currency: original.currency,
        ...(original.paymentMode ? { paymentMode: original.paymentMode } : {}),
        idempotencyKey: checkpoint.idempotencyKey + ":payment:capture",
      },
    };
    const model = {
      code: checkpoint.idempotencyKey, idempotencyKey: checkpoint.idempotencyKey,
      tenant: checkpoint.tenant, enterpriseCode: checkpoint.enterpriseCode, ownerId: checkpoint.ownerId,
      orderCode: original.orderCode, cartCode: original.cartCode, correlationId: checkpoint.correlationId,
      status: "COMPENSATION_REQUIRED", revision: 0, evidence,
    };
    const recovery = SERVICE.DefaultCheckoutCompensationRecoveryService;
    const scope = { ...request, commandCode: model.code };
    const same = require("node:util").isDeepStrictEqual;
    if (checkpoint.results.paymentJournalAttempted) {
      const saved = await this.persistPlacementCheckpoint(checkpoint, request, model);
      const current = await recovery.checkpoint(scope);
      if (current.status === model.status && same(current.evidence, saved?.evidence)) return current;
    } else {
      const checkpointService = SERVICE.DefaultCheckoutCheckpointService;
      const rows = await recovery.rows(checkpointService, scope, {
        code: model.code, idempotencyKey: model.idempotencyKey, ownerId: model.ownerId,
      });
      if (rows.length === 0) {
        try {
          await checkpointService.save({ tenant: model.tenant, authData: this.serviceAuthData(request),
            model: this.persistenceModel(model), options: { insertOnly: true, recursive: false } });
        } catch (_) {
          // A lost acknowledgement may still have committed the matching original recovery record.
        }
      }
      const current = await recovery.checkpoint(scope);
      if (Object.entries(model).every(([key, value]) => same(current[key], value))) return current;
    }
    throw new Error("Original Checkout capture recovery persistence is unconfirmed");
  },
  /** Creates placement and compensation ports. @returns {Object} Owner-delegating placement ports. */
  create: function () {
    const self = this;
    const placementOrigins = new WeakMap();
    const pinPlacementOrigin = (request, storeCode, origin) => {
      const retained = self.retainedPlacementOrigin(origin);
      if (origin != null && !retained) throw new Error("Original Checkout placement origin is unconfirmed");
      placementOrigins.set(request, { storeCode, origin: retained });
      return retained;
    };
    return {
      get cartWrites() {
        if (!SERVICE.DefaultCartOperationService) throw new Error("Cart placement authority is unavailable");
        return SERVICE.DefaultCartOperationService;
      },
      preparePhysicalDelivery: (request, calculation) => self.preparePhysicalDelivery(request, calculation),
      resolvePlacementOrigin: (request, storeCode) => self.resolvePlacementOrigin(request, storeCode),
      pinPlacementOrigin,
      preparePlacementOrigin: async (request) => {
        const storeCode = request.storeCode || request.merchantScope?.storeCode;
        return pinPlacementOrigin(request, storeCode, await self.resolvePlacementOrigin(request, storeCode));
      },
      findPlacement: async (request) => {
        const pending = await SERVICE.DefaultCheckoutCompensationRecoveryService.assertPlacementAllowed(request, true);
        const row = pending || (
          await self.get(
            SERVICE.DefaultCheckoutCheckpointService,
            request.tenant,
            Object.assign(
              {
                ownerId: request.ownerId,
                idempotencyKey: request.idempotencyKey,
                status: "COMPLETED",
              },
              request.enterpriseCode
                ? { enterpriseCode: request.enterpriseCode }
                : {},
            ),
            self.serviceAuthData(request),
            1,
          )
        )[0];
        if (row) {
          if (pending && (['tenant', 'enterpriseCode', 'ownerId', 'idempotencyKey'].some(key => row[key] !== request[key]) ||
              ['ownerRef', 'actorRef', 'participantEnterpriseCode', 'merchantScope'].some(key => !isDeepStrictEqual(row.evidence?.[key], request[key]))))
            throw new Error("Original Cart finalization scope changed");
          if (row.cartCode !== request.payload.cartCode || row.orderCode !== request.payload.orderCode ||
              (row.evidence?.orderCode !== undefined && row.evidence.orderCode !== row.orderCode))
            throw new Error("Checkout replay does not match its original Cart and Order");
          const original = await self.retainedOrder(request, request.merchantScope?.storeCode);
          if (pending && (!original || original.code !== pending.orderCode || original.cartCode !== pending.cartCode ||
              !isDeepStrictEqual(self.retainedPlacementOrigin(original) || undefined, pending.evidence.placementOrigin) ||
              !isDeepStrictEqual(self.deliverySelection(original) || undefined, pending.evidence.deliverySelection)))
            throw new Error("Original Cart finalization Order changed");
          if (row.evidence?.deliverySelection || self.deliverySelection(original)) {
            const same = require("node:util").isDeepStrictEqual;
            if (row.cartCode !== request.payload.cartCode || row.orderCode !== request.payload.orderCode ||
                !same(await self.verifyDelivery(request, original), row.evidence.deliverySelection))
              throw new Error("Completed Checkout delivery does not match its Order");
            const consignment = await SERVICE.DefaultCheckoutCompensationRecoveryService.one(SERVICE.DefaultConsignmentService,
              request, { code: original.code + ":1", ownerId: request.ownerId, enterpriseCode: request.enterpriseCode });
            SERVICE.DefaultCheckoutBundleRecoveryService.assertFulfillment(request, original, consignment);
          }
        }
        return pending ? self.finishCartFinalization(request, pending) : row;
      },
      validateCart: async (request) => {
        if (SERVICE.DefaultNegotiatedPriceService) {
          const cart = await SERVICE.DefaultCartOperationService.cartSnapshot({
            ...request,
            cartCode: request.payload.cartCode,
          });
          await SERVICE.DefaultNegotiatedPriceService.validateCheckout(
            request,
            cart,
          );
        }
        return SERVICE.DefaultCartOperationService.validateDirect(
          Object.assign({}, request, {
            internalUse: true,
            cartCode: request.payload.cartCode,
            ownerId: request.ownerId,
            payload: {
              expectedRevision: request.payload.expectedCartRevision,
              couponCode: request.payload.couponCode,
              customerGroup: request.payload.customerGroup,
              idempotencyKey: request.idempotencyKey,
            },
          }),
        );
      },
      calculateCart: async (request) => {
        const calculation = await SERVICE.DefaultCartOperationService.calculate(
          Object.assign({}, request, {
            internalUse: true,
            cartCode: request.payload.cartCode,
            ownerId: request.ownerId,
            payload: {
              expectedRevision: request.payload.expectedCartRevision,
              calculationCode: request.payload.calculationCode,
              couponCode: request.payload.couponCode,
              customerGroup: request.payload.customerGroup,
              idempotencyKey: request.idempotencyKey,
            },
          }),
        );
        if (!Array.isArray(calculation?.entries) || calculation.entries.length === 0)
          throw new CLASSES.NodicsError("ERR_CART_VALIDATION_FAILED");
        return calculation;
      },
      enforceParticipantSpend: async (request, calculation) => {
        const owner = SERVICE.DefaultCommerceParticipantSpendService;
        if (!owner || typeof owner.enforce !== "function")
          throw new Error("Commerce spending policy owner is unavailable");
        return owner.enforce(request, {
          ownerRef: request.ownerRef,
          actorRef: request.actorRef,
          amount: calculation.totalAmount,
          currency: calculation.currency,
        });
      },
      reserveInventory: async (request, calculation) => {
        const reservations = [];
        for (const entry of calculation.entries) {
          if (self.digitalReservationEntry(entry)) continue;
          const candidate = (entry.availability.candidates || [])[0];
          if (!candidate) throw new Error("No warehouse candidate");
          const model =
            SERVICE.DefaultInventoryReservationPolicyService.prepare(
              {
                tenant: request.tenant,
                enterpriseCode: request.enterpriseCode,
                quantity: entry.quantity,
                ownerType: "ORDER",
                ownerCode: request.payload.orderCode,
                idempotencyKey:
                  request.idempotencyKey + ":inventory:" + entry.code,
                correlationId: request.correlationId,
              },
              {
                tenant: request.tenant,
                enterpriseCode: request.enterpriseCode,
                warehouseCode: candidate.warehouseCode,
                sku: entry.sku,
                revision: candidate.revision,
              },
              SERVICE.DefaultExactAmountService,
            );
          reservations.push({ ...model, code: request.payload.orderCode + ':' + entry.code });
        }
        if (!reservations.length) return [];
        const inventory = SERVICE.DefaultInventoryReservationOperationService;
        if (!inventory?.reserveAll) throw new Error('Inventory reservation owner unavailable');
        return inventory.reserveAll(request, reservations);
      },
      reserveDigitalUnits: async (request, calculation) => {
        const digital = SERVICE.DefaultDigitalCommerceCheckoutService;
        if (!digital?.reserveForCheckout) {
          if ((calculation.entries || []).some(entry => self.digitalReservationEntry(entry)))
            throw new Error("Digital reservation owner unavailable");
          return [];
        }
        const cart = await SERVICE.DefaultCartOperationService.cartSnapshot({
          ...request, cartCode: request.payload.cartCode,
        });
        if (cart?.code !== request.payload.cartCode ||
            typeof cart.storeCode !== "string" || !cart.storeCode.trim())
          throw new Error("Persisted Cart Store is required for digital reservation");
        const digitalEntries = (calculation.entries || []).filter(entry => self.digitalReservationEntry(entry));
        if (digitalEntries.length && (typeof cart.locale !== "string" || !cart.locale.trim()))
          throw new Error("Persisted Cart locale is required for digital reservation");
        let digitalCalculation = calculation;
        if (request.auctionFunds) {
          const entries = (calculation.entries || []).map(entry => {
            const matches = (cart.entries || []).filter(value => value.code === entry.code);
            const retained = matches[0], quote = entry.priceDecision?.priceQuoteCode;
            if (matches.length !== 1 || retained.productCode !== entry.productCode || retained.variantCode !== entry.variantCode ||
                retained.sku !== entry.sku || String(retained.quantity) !== String(entry.quantity) ||
                typeof retained.priceQuoteCode !== "string" || !retained.priceQuoteCode || quote !== retained.priceQuoteCode ||
                entry.priceDecision?.quoteOrderCode !== request.payload.orderCode ||
                entry.priceQuoteCode !== undefined && entry.priceQuoteCode !== retained.priceQuoteCode)
              throw new Error("Original auction Cart and calculated quote binding changed");
            return { ...entry, priceQuoteCode: retained.priceQuoteCode };
          });
          digitalCalculation = { ...calculation, entries };
        }
        return digital.reserveForCheckout(self.digitalOwnerRequest({ ...request, storeCode: cart.storeCode,
          ...(digitalEntries.length ? { locale: cart.locale } : {}) }), digitalCalculation);
      },
      requiresPayment: async (request, calculation, digitalReservations) => !(await self.certificateOnly(request, calculation, digitalReservations)),
      requiresProviderCapture: authorization => self.requiresProviderAuthorization(authorization),
      authorizePayment: async (request, calculation, digitalReservations, placementCheckpoint) => {
        if (await self.certificateOnly(request, calculation, digitalReservations)) return undefined;
        let preparation = request, auctionBinding;
        if (request.auctionFunds) {
          const proof = await SERVICE.DefaultCheckoutAuctionService.rewardPaymentTerms(request, calculation);
          preparation = { ...request, payload: { ...request.payload,
            walletCode: proof.walletCode, programCode: proof.programCode,
            rewardTypeCode: proof.rewardTypeCode, rewardAmount: proof.amount, rewardCurrency: proof.currency } };
          auctionBinding = { commitmentCode: proof.commitmentCode };
        }
        const prepared = self.preparePaymentMethod(preparation, calculation);
        const method = auctionBinding ? Object.freeze({ ...prepared, auctionFunds: auctionBinding }) : prepared;
        if (method.methodCode === "CASH_ON_DELIVERY")
          return self.recordOfflineAuthorization(request, method);
        const repository = self.paymentRepository(request, request.payload.orderCode + ":authorization", method.methodCode);
        const retained = await repository.find(request.tenant, method.idempotencyKey);
        let intent, authorization = retained;
        if (!retained) {
          const payment = SERVICE.DefaultPaymentProviderSelectionService;
          if (auctionBinding) {
            const providerCode = SERVICE.DefaultLoyaltyRewardPaymentProviderService?.code;
            intent = { providerCode, adapter: payment.resolveOriginal(method.methodCode, providerCode, "AUTHORIZE") };
          } else {
            intent = payment.newIntent(method.methodCode, "AUTHORIZE");
          }
          if (method.methodCode === "LOYALTY_REWARD" && !auctionBinding) {
            if (!placementCheckpoint) throw new Error("Original Payment checkpoint is required");
            await self.claimPaymentDispatch(request, placementCheckpoint, method, digitalReservations);
          }
          authorization = await SERVICE.DefaultPaymentExecutionService.execute(
            { ...method, ...self.paymentOperationScope(request, method.methodCode), operation: "AUTHORIZE",
              providerCode: intent.providerCode, ...(intent.paymentMode ? { paymentMode: intent.paymentMode } : {}) },
            intent.adapter,
            repository,
          );
        }
        if (authorization?.status !== "AUTHORIZED" ||
            authorization.evidence?.providerStatus !== undefined && authorization.evidence.providerStatus !== "AUTHORIZED") {
          const code = authorization?.status === "DECLINED" ? "ERR_CHECKOUT_PAYMENT_DECLINED" :
            authorization?.status === "CANCELLED" ? "ERR_CHECKOUT_PAYMENT_CANCELLED" :
              "ERR_CHECKOUT_PAYMENT_UNCONFIRMED";
          throw self.paymentFailure(code);
        }
        const saved = self.retainedPaymentIntent(request, authorization, "AUTHORIZE");
        if (saved.methodCode !== method.methodCode ||
            intent && (saved.providerCode !== intent.providerCode || saved.paymentMode !== intent.paymentMode) ||
            saved.amount !== String(method.amount) ||
            saved.currency !== method.currency)
          throw self.paymentFailure("ERR_CHECKOUT_PAYMENT_UNCONFIRMED");
        const retainedTerms = self.retainedRewardTerms(method.methodCode, authorization);
        if (Object.entries(retainedTerms).some(([key, value]) => method[key] !== value))
          throw self.paymentFailure("ERR_CHECKOUT_PAYMENT_UNCONFIRMED");
        return authorization;
      },
      createOrder: async (
        request,
        calculation,
        reservations,
        authorization,
        digitalReservations,
        deliverySelection,
      ) => {
        const cart = await self.deliveryCart(request);
        const certificatesOnly = !authorization && await self.certificateOnly(request, calculation, digitalReservations);
        if (!authorization && !certificatesOnly) throw new Error('Order consideration is unconfirmed');
        const pin = placementOrigins.get(request);
        if (pin?.storeCode !== undefined && pin.storeCode !== cart.storeCode)
          throw new Error("Checkout Store changed after sales channel admission");
        const original = await self.retainedOrder(request, cart.storeCode);
        if (original && !require("node:util").isDeepStrictEqual(self.deliverySelection(original), deliverySelection))
          throw new Error("Original Order physical delivery changed");
        const origin = original ? self.retainedPlacementOrigin(original) :
          pin ? pin.origin : await self.resolvePlacementOrigin(request, cart.storeCode, null);
        if (pin?.origin && original && !require("node:util").isDeepStrictEqual(pin.origin, origin))
          throw new Error("Original Order placement origin changed");
        const discount =
          (calculation.decisions && calculation.decisions.discount) || {};
        if (original && !require("node:util").isDeepStrictEqual(original.evidence?.promotionAllocation,discount.allocation))
          throw Error("Original promotion allocation changed");
        const correlationId = request.auctionFunds ? authorization?.correlationId : request.correlationId;
        if (request.auctionFunds && (typeof correlationId !== "string" || !correlationId ||
            authorization.orderCode !== request.payload.orderCode || authorization.cartCode !== request.payload.cartCode ||
            authorization.idempotencyKey !== request.idempotencyKey + ":payment"))
          throw new Error("Original auction authorization correlation is unavailable");
        const model = {
          code: request.payload.orderCode,
          tenant: request.tenant,
          enterpriseCode: request.enterpriseCode || calculation.enterpriseCode,
          ownerId: request.ownerId,
          cartCode: request.payload.cartCode,
          ...origin,
          ...self.deliverySelection(deliverySelection),
          status: "PLACED",
          revision: 0,
          idempotencyKey: request.idempotencyKey,
          correlationId,
          currency: calculation.currency,
          subtotalAmount: calculation.subtotal,
          promotionDiscountAmount:
            calculation.discountAmount || discount.discountAmount,
          taxAmount: calculation.taxAmount,
          totalAmount: calculation.totalAmount,
          promotionCode: discount.promotionCode,
          couponCode: discount.couponCode,
          evidence: {
            ...(discount.allocation ? {promotionAllocation:structuredClone(discount.allocation)} : {}),
            ownerRef: request.ownerRef,
            actorRef: request.actorRef,
            participantEnterpriseCode: request.participantEnterpriseCode,
            merchantScope: request.merchantScope,
            ...(certificatesOnly ? { considerationType: 'CERTIFICATES' } : {}),
            storeCode: cart.storeCode,
            calculationCode: calculation.code,
            reservationCodes: reservations.map((value) => value.code),
            digitalReservationCodes: (digitalReservations || []).map(
              (value) => value.code,
            ),
            ...(authorization ? { paymentReference: authorization.providerReference,
              paymentMethod: authorization.methodCode, paymentProvider: authorization.providerCode } : {}),
          },
        };
        const serviceAuthData = self.serviceAuthData(request);
        const order = request.auctionFunds
          ? await SERVICE.DefaultCheckoutAuctionService.insert(request, SERVICE.DefaultCommerceOrderService, { ...model, active: true })
          : original || (origin || deliverySelection
            ? await self.insertChannelOrder(request, model)
            : await self.save(SERVICE.DefaultCommerceOrderService, request.tenant, model, serviceAuthData));
        for (const entry of calculation.entries) {
          const entryModel = {
              code: order.code + ":" + entry.code,
              tenant: request.tenant,
              enterpriseCode:
                request.enterpriseCode || calculation.enterpriseCode,
              ownerId: request.ownerId,
              orderCode: order.code,
              cartCode: request.payload.cartCode,
              status: "PLACED",
              revision: 0,
              idempotencyKey:
                request.idempotencyKey + ":order-entry:" + entry.code,
              correlationId: request.auctionFunds ? order.correlationId : request.correlationId,
              productCode: entry.productCode,
              sku: entry.sku,
              quantity: entry.quantity,
              unitAmount: entry.priceDecision?.unitAmount,
              evidence: {
                ownerRef: request.ownerRef,
                actorRef: request.actorRef,
                participantEnterpriseCode: request.participantEnterpriseCode,
                ...(discount.allocation ? {promotionAllocation:structuredClone(
                  discount.allocation.lines.find(line=>line.code===entry.code))} : {}),
                lineAmount: entry.priceDecision?.totalAmount,
                priceDecision: entry.priceDecision,
                promotionDecisionCode: entry.promotionDecisionCode,
                taxDecisionCode: entry.taxDecisionCode,
                digitalReservationCodes: (digitalReservations || [])
                  .filter((value) => value.entryCode === entry.code)
                  .map((value) => value.code),
              },
            };
          if (request.auctionFunds) await SERVICE.DefaultCheckoutAuctionService.insert(request,
            SERVICE.DefaultCommerceOrderEntryService, { ...entryModel, active: true });
          else await self.save(SERVICE.DefaultCommerceOrderEntryService, request.tenant, entryModel, serviceAuthData);
        }
        return order;
      },
      capturePayment: async (request, order, authorization) => {
        if (!self.requiresProviderAuthorization(authorization)) return authorization;
        const original = self.retainedPaymentIntent(request, authorization, "AUTHORIZE");
        if (authorization.status !== "AUTHORIZED" || order.code !== original.orderCode ||
            order.cartCode !== undefined && order.cartCode !== original.cartCode)
          throw self.paymentFailure("ERR_CHECKOUT_PAYMENT_CAPTURE_UNCONFIRMED");
        const { methodCode, providerCode, paymentMode, providerReference, amount, currency } = original;
        const repository = self.paymentRepository(request, request.payload.orderCode + ":capture", methodCode);
        const idempotencyKey = request.idempotencyKey + ":payment:capture";
        let captured = await repository.find(request.tenant, idempotencyKey);
        if (!captured) {
          const adapter = SERVICE.DefaultPaymentProviderSelectionService.resolveOriginal(methodCode, providerCode, "CAPTURE", original);
          captured = await SERVICE.DefaultPaymentExecutionService.execute(
            {
              ...self.paymentOperationScope(request, methodCode),
              operation: "CAPTURE", methodCode, providerCode, providerReference, amount, currency,
              ...(paymentMode ? { paymentMode } : {}),
              ...(paymentMode === "LOCAL_SANDBOX_DEMO" && methodCode === "CARD" ? { sandboxMode: paymentMode } : {}),
              ...(request.auctionFunds ? { auctionFunds: request.auctionFunds } : {}),
              ...self.retainedRewardTerms(methodCode, authorization),
              providerToken: request.payload.providerToken,
              idempotencyKey,
              correlationId: request.correlationId,
            },
            adapter,
            repository,
          );
        }
        if (captured?.status !== "CAPTURED" ||
            captured.evidence?.providerStatus !== undefined && captured.evidence.providerStatus !== "CAPTURED")
          throw self.paymentFailure("ERR_CHECKOUT_PAYMENT_CAPTURE_UNCONFIRMED");
        const saved = self.retainedPaymentIntent(request, captured, "CAPTURE");
        if (saved.methodCode !== methodCode || saved.providerCode !== providerCode ||
            saved.paymentMode !== paymentMode || saved.amount !== amount || saved.currency !== currency)
          throw self.paymentFailure("ERR_CHECKOUT_PAYMENT_CAPTURE_UNCONFIRMED");
        return captured;
      },
      commitPromotions: async (request, calculation, order) => {
        const discount =
          (calculation.decisions && calculation.decisions.discount) || {};
        const exact = require("../../../../../../../nodics.foundation/modules/nCommon/src/utils/exactAmount");
        const amount = discount.discountAmount ?? "0";
        if (exact.compare(amount,"0") === 0 && exact.compare(calculation.discountAmount ?? "0","0") === 0)
          return undefined;
        if (exact.compare(amount,"0") <= 0 || !SERVICE.DefaultPromotionOperationService?.apply)
          throw new Error("The reviewed Promotion quote cannot be committed");
        const cart = await SERVICE.DefaultCartOperationService.cartSnapshot({
          ...request,
          cartCode: request.payload.cartCode,
        });
        if (cart?.code !== request.payload.cartCode ||
            typeof cart.storeCode !== "string" || !cart.storeCode.trim())
          throw new Error("Persisted Cart Store is required for promotion commitment");
        if (discount.mode !== "QUOTE" || !discount.sourceHash || discount.targetCode !== cart.code ||
            discount.currency !== calculation.currency || discount.tenant !== request.tenant ||
            exact.compare(discount.discountAmount,calculation.discountAmount) !== 0)
          throw new Error("The reviewed Promotion quote is required for checkout");
        const result = await SERVICE.DefaultPromotionOperationService.apply({
          pricedEntries: structuredClone(calculation.entries),
          checkoutDecision: structuredClone(discount),
          tenant: request.tenant,
          enterpriseCode: request.enterpriseCode || calculation.enterpriseCode,
          storeCode: cart.storeCode,
          ownerId: request.ownerId,
          authData: self.serviceAuthData(request),
          correlationId: request.correlationId,
          idempotencyKey: request.idempotencyKey + ":promotion",
          payload: {
            cartCode: request.payload.cartCode,
            storeCode: cart.storeCode,
            orderCode: (order && order.code) || request.payload.orderCode,
            couponCode: request.payload.couponCode,
            customerGroup: request.payload.customerGroup,
            subtotal: calculation.subtotal,
            productCodes: (calculation.entries || []).map(
              (entry) => entry.productCode,
            ),
            currency: calculation.currency,
            idempotencyKey: request.idempotencyKey + ":promotion",
          },
        });
        if (!result?.redemption?.code || result.applied !== true || result.redemptionStateMutation !== "COMMITTED")
          throw new Error("The reviewed Promotion commitment was not confirmed");
        return result;
      },
      confirmDigitalSale: async (request, order, reservations) => {
        if (!reservations?.length) return reservations;
        const digital = SERVICE.DefaultDigitalCommerceCheckoutService;
        if (!digital?.confirmSale) throw new Error("Digital sale owner is required");
        const cart = await SERVICE.DefaultCartOperationService.cartSnapshot({
          ...request, cartCode: request.payload.cartCode,
        });
        if (cart?.code !== request.payload.cartCode ||
            typeof cart.storeCode !== "string" || !cart.storeCode.trim())
          throw new Error("Persisted Cart Store is required for digital confirmation");
        if (typeof cart.locale !== "string" || !cart.locale.trim())
          throw new Error("Persisted Cart locale is required for digital confirmation");
        return digital.confirmSale(self.digitalOwnerRequest({ ...request, storeCode: cart.storeCode,
          locale: cart.locale }), order, reservations);
      },
      releaseFulfillment: (request, order) => {
        if (self.deliverySelection(order)) {
          return SERVICE.DefaultCheckoutBundleRecoveryService.fulfillment(
            request.auctionFunds ? { ...request, correlationId: order.correlationId } : request, order);
        }
        const model = {
            code: order.code + ":1",
            tenant: request.tenant,
            enterpriseCode: request.enterpriseCode || order.enterpriseCode,
            orderCode: order.code,
            ownerId: request.ownerId,
            status: "READY",
            revision: 0,
            idempotencyKey: request.idempotencyKey + ":fulfillment",
            correlationId: request.auctionFunds ? order.correlationId : request.correlationId,
            currency: order.currency,
            totalAmount: order.totalAmount,
          };
        if (request.auctionFunds) return SERVICE.DefaultCheckoutAuctionService.insert(request,
          SERVICE.DefaultConsignmentService, { ...model, active: true });
        return self.save(SERVICE.DefaultConsignmentService, request.tenant, model, self.serviceAuthData(request));
      },
      deliverDigitalUnits: (request, order, sales) =>
        SERVICE.DefaultDigitalCommerceCheckoutService &&
        SERVICE.DefaultDigitalCommerceCheckoutService.deliver
          ? SERVICE.DefaultDigitalCommerceCheckoutService.deliver(
              self.digitalOwnerRequest(request),
              order,
              sales,
            )
          : sales,
      complete: async (checkpoint, result) => {
        if (!checkpoint.auctionFunds) checkpoint.cartFinalizationStarted = true;
        const scope = { ...checkpoint, payload: { cartCode: result.order.cartCode, orderCode: result.order.code } };
        if (checkpoint.results.paymentJournalAttempted) await self.paymentDispatchCheckpoint(scope, checkpoint);
        const placementOrigin = self.retainedPlacementOrigin(result.order);
        const model = {
            code: result.order.code,
            tenant: checkpoint.tenant,
            enterpriseCode: checkpoint.enterpriseCode,
            ownerId: checkpoint.ownerId,
            cartCode: result.order.cartCode,
            orderCode: result.order.code,
            status: "COMPLETED",
            revision: 0,
            idempotencyKey: checkpoint.idempotencyKey,
            correlationId: checkpoint.auctionFunds ? result.order.correlationId : checkpoint.correlationId,
            evidence: {
              ownerRef: checkpoint.ownerRef, actorRef: checkpoint.actorRef,
              participantEnterpriseCode: checkpoint.participantEnterpriseCode,
              merchantScope: checkpoint.merchantScope,
              ...(placementOrigin ? { placementOrigin } : {}),
              ...(checkpoint.deliverySelection ? { deliverySelection: checkpoint.deliverySelection } : {}),
              ...(checkpoint.results.originalAuthorization ? { originalAuthorization: structuredClone(checkpoint.results.originalAuthorization) } : {}),
              completed: checkpoint.completed,
              orderCode: result.order.code,
              promotionRedemptionCode:
                result.promotionCommit &&
                result.promotionCommit.redemption &&
                result.promotionCommit.redemption.code,
              promotionCode:
                result.promotionCommit &&
                result.promotionCommit.redemption &&
                result.promotionCommit.redemption.promotionCode,
              couponCode:
                result.promotionCommit &&
                result.promotionCommit.redemption &&
                result.promotionCommit.redemption.couponCode,
              digitalReservationCodes: (result.digitalReservation || []).map(
                (value) => value.code,
              ),
              digitalSaleCodes: (result.digitalSale || []).map(
                (value) => value.code,
              ),
              digitalDeliveryCodes: (result.digitalDelivery || []).map(
                (value) => value.code,
              ),
            },
          };
        if (checkpoint.auctionFunds) {
          const closure = await self.closeCart(scope);
          if (closure?.cartClosed !== true || closure.cartCode !== result.order.cartCode)
            throw new Error("Original Cart closure is unconfirmed");
          model.evidence.cartClosure = closure;
          // Closing the already placed Cart is idempotent; retain its first confirmed receipt on retry.
          const owner = SERVICE.DefaultCheckoutAuctionService;
          const existing = await owner.read(checkpoint, SERVICE.DefaultCheckoutCheckpointService, model.code);
          if (existing) {
            owner.assertFields(existing, { tenant: model.tenant, enterpriseCode: model.enterpriseCode,
              ownerId: model.ownerId, cartCode: model.cartCode, idempotencyKey: model.idempotencyKey, status: model.status });
            owner.assertFields(existing.evidence, { ownerRef: checkpoint.ownerRef, actorRef: checkpoint.actorRef,
              orderCode: model.code, completed: checkpoint.completed, placementOrigin: placementOrigin ?? undefined });
            return existing;
          }
          return owner.insert(checkpoint, SERVICE.DefaultCheckoutCheckpointService, { ...model, active: true });
        }
        const claimDigest = self.cartFinalizationDigest(scope, checkpoint.cartWriteClaim);
        const prior = checkpoint.results.paymentJournal;
        const evidence = Object.fromEntries(Object.entries(model.evidence).filter(([, value]) => value !== undefined));
        const pendingModel = { ...model, status: 'FINALIZING_CART', evidence: { ...evidence, cartFinalization: { version: 1, claimDigest } } };
        if (prior) {
          if (['tenant', 'ownerId', 'enterpriseCode', 'cartCode', 'orderCode', 'idempotencyKey'].some(key => prior[key] !== model[key]) ||
              ['ownerRef', 'actorRef', 'participantEnterpriseCode', 'merchantScope', 'placementOrigin', 'deliverySelection']
                .some(key => !isDeepStrictEqual(prior.evidence[key], evidence[key])))
            throw new Error("Original Payment terminal scope changed");
          pendingModel.code = prior.code;
          pendingModel.revision = prior.revision + 1;
          pendingModel.evidence.originalAuthorization = prior.evidence.originalAuthorization;
          pendingModel.evidence.originalPaymentDispatch = prior.evidence.originalPaymentDispatch;
        }
        if (!self.pendingCartFinalization(pendingModel)) throw new Error("Completed Checkout business phases are unconfirmed");
        const pending = await self.writeCartFinalization(scope, pendingModel, prior);
        return self.finishCartFinalization(scope, pending);
      },
      notifyCommitted: (request, result) =>
        SERVICE.DefaultDigitalCommerceNotificationService?.request(
          {
            ...request,
            orderCode: result?.evidence?.orderCode || result?.code,
          },
          "PURCHASED",
        ),
      compensate: async (checkpoint, error, request) => {
        if (checkpoint.results.paymentJournalAttempted) await self.paymentDispatchCheckpoint(request, checkpoint);
        if (checkpoint.results.paymentCaptureUnconfirmed === true)
          return self.retainUnconfirmedCapture(request, checkpoint);
        const outcomes = [];
        const bundleUnits = (checkpoint.results.digitalReservation || []).filter(unit =>
          unit.providerOwner === 'digitalCore' && unit.digitalDeliveryType === 'DIGITAL_OWNERSHIP' && unit.manifestCode);
        if (bundleUnits.length) {
          if (!SERVICE.DefaultCheckoutBundleRecoveryService) throw new Error('Bundle recovery owner is unavailable');
          try {
            for (const unit of bundleUnits) {
              const fence = await SERVICE.DefaultDigitalBundleSettlementService.fenceCompensation(request, unit);
              if (fence?.confirmed !== true || fence.compensationAllowed !== true || fence.code !== unit.code)
                throw new Error('Original bundle cancellation fence is unconfirmed');
            }
          } catch (_) {
            return SERVICE.DefaultCheckoutBundleRecoveryService.retain(request, checkpoint, bundleUnits, 'BUNDLE');
          }
        }
        const couponAcquisitions = (checkpoint.results.digitalReservation || []).filter(unit => unit.offerAllocationCode);
        if (couponAcquisitions.length) {
          if (!SERVICE.DefaultCheckoutBundleRecoveryService) throw new Error('Coupon forward recovery owner is unavailable');
          try {
            const decision = await SERVICE.DefaultDigitalCommerceCheckoutService.couponCompensationDisposition(request, couponAcquisitions);
            if (decision?.disposition !== 'RELEASE_ALLOWED' || !Array.isArray(decision.outcomes) ||
                decision.outcomes.length !== couponAcquisitions.length ||
                new Set(decision.outcomes.map(value => value.code)).size !== couponAcquisitions.length ||
                decision.outcomes.some(value => value.disposition !== 'RELEASE_ALLOWED' || !couponAcquisitions.some(unit => unit.code === value.code)))
              throw new Error('Original coupon inputs require forward recovery');
          } catch (_) {
            return SERVICE.DefaultCheckoutBundleRecoveryService.retain(request, checkpoint, couponAcquisitions, 'COUPON');
          }
        }
        const governedAcquisition = couponAcquisitions.length > 0 || bundleUnits.length > 0;
        const paymentReversalTarget = checkpoint.results.capture || checkpoint.results.authorization;
        const reversalOperation = checkpoint.results.capture ? "REFUND" : "VOID";
        const paymentRequired = paymentReversalTarget && self.requiresProviderAuthorization(paymentReversalTarget);
        const paymentCompensationIntent = paymentRequired ? JSON.parse(JSON.stringify({
          tenant: checkpoint.tenant, enterpriseCode: checkpoint.enterpriseCode, ownerId: checkpoint.ownerId,
          ownerRef: checkpoint.ownerRef, actorRef: checkpoint.actorRef,
          participantEnterpriseCode: checkpoint.participantEnterpriseCode,
          orderCode: paymentReversalTarget.orderCode || checkpoint.results.order?.code || request?.payload?.orderCode,
          cartCode: paymentReversalTarget.cartCode || request?.payload?.cartCode,
          operation: reversalOperation, idempotencyKey: checkpoint.idempotencyKey + ":payment:" + reversalOperation.toLowerCase(),
          originalPaymentTransactionCode: paymentReversalTarget.code,
          originalIdempotencyKey: paymentReversalTarget.idempotencyKey,
          originalProviderReference: paymentReversalTarget.providerReference || paymentReversalTarget.evidence?.providerReference,
          providerCode: paymentReversalTarget.providerCode || paymentReversalTarget.evidence?.providerCode,
          methodCode: paymentReversalTarget.methodCode || paymentReversalTarget.evidence?.methodCode,
          amount: paymentReversalTarget.amount || paymentReversalTarget.totalAmount ||
            paymentReversalTarget.evidence?.paymentIntent?.amount || paymentReversalTarget.evidence?.originalCaptureReceipt?.amount,
          currency: paymentReversalTarget.currency || paymentReversalTarget.evidence?.paymentIntent?.currency ||
            paymentReversalTarget.evidence?.originalCaptureReceipt?.currency,
          sandboxMode: paymentReversalTarget.evidence?.sandboxMode, maturity: paymentReversalTarget.evidence?.maturity,
        })) : undefined;
        if (paymentRequired) {
          const owner = SERVICE.DefaultCheckoutCheckpointService;
          if (typeof owner?.get !== "function") throw new Error("Checkout payment recovery read owner is unavailable");
          const retained = await self.get(owner, checkpoint.tenant, {
            code: checkpoint.idempotencyKey, ownerId: checkpoint.ownerId, idempotencyKey: checkpoint.idempotencyKey,
          }, self.serviceAuthData(request || checkpoint), 1);
          if (retained[0] && !checkpoint.results.paymentJournal) {
            const row = retained[0];
            if (row.tenant !== checkpoint.tenant || row.ownerId !== checkpoint.ownerId || row.code !== checkpoint.idempotencyKey ||
              row.idempotencyKey !== checkpoint.idempotencyKey || !["COMPENSATED", "COMPENSATION_REQUIRED"].includes(row.status) ||
              !require("node:util").isDeepStrictEqual(row.evidence?.paymentCompensationIntent, paymentCompensationIntent))
              throw new Error("Retained Checkout payment recovery intent requires manual reconciliation");
            if (row.status === "COMPENSATED") {
              const payment = row.evidence.compensation?.filter(value => value.type === "PAYMENT_" + reversalOperation);
              if (payment?.length !== 1 || payment[0].status !== "COMPLETED" ||
                typeof payment[0].providerReference !== "string" || !payment[0].providerReference.trim() ||
                payment[0].idempotencyKey !== paymentCompensationIntent.idempotencyKey ||
                !(reversalOperation === "VOID" ? ["VOIDED"] : ["REFUNDED", "REFUND_SUCCEEDED"]).includes(payment[0].paymentStatus))
                throw new Error("Retained Checkout compensation lacks terminal Payment confirmation; reconcile manually");
            }
            return row;
          }
        }
        const promotionCommit = checkpoint.results.promotionCommit;
        const redemptionCode =
          promotionCommit &&
          promotionCommit.redemption &&
          promotionCommit.redemption.code;
        if (
          redemptionCode &&
          SERVICE.DefaultPromotionOperationService &&
          SERVICE.DefaultPromotionOperationService.reverse
        ) {
          try {
            await SERVICE.DefaultPromotionOperationService.reverse({
              tenant: checkpoint.tenant,
              enterpriseCode: checkpoint.enterpriseCode,
              ownerId: checkpoint.ownerId,
              authData: self.serviceAuthData(request || checkpoint),
              correlationId: checkpoint.correlationId,
              redemptionCode,
              originalRedemption: structuredClone(promotionCommit.redemption),
              payload: { reasonCode: "CHECKOUT_COMPENSATION" },
            });
            outcomes.push({
              type: "PROMOTION_REVERSAL",
              code: redemptionCode,
              status: "COMPLETED",
            });
          } catch (reverseError) {
            outcomes.push({
              type: "PROMOTION_REVERSAL",
              code: redemptionCode,
              status: "FAILED",
              errorCode: reverseError.code || "PROMOTION_REVERSAL_FAILED",
            });
          }
        }
        if (
          SERVICE.DefaultDigitalCommerceCheckoutService &&
          SERVICE.DefaultDigitalCommerceCheckoutService.releaseReservations && !governedAcquisition
        ) {
          outcomes.push(
            ...(await SERVICE.DefaultDigitalCommerceCheckoutService.releaseReservations(
              self.digitalOwnerRequest(request || checkpoint),
              checkpoint.results.digitalReservation || [],
            )),
          );
        }
        for (const reservation of checkpoint.results.reservation || []) {
          try {
            const inventory = SERVICE.DefaultInventoryReservationOperationService;
            if (!inventory?.release) throw new Error('Inventory release owner unavailable');
            await inventory.release(request || checkpoint, reservation.code);
            outcomes.push({
              type: "INVENTORY_RELEASE",
              code: reservation.code,
              status: "COMPLETED",
            });
          } catch (releaseError) {
            outcomes.push({
              type: "INVENTORY_RELEASE",
              code: reservation.code,
              status: "FAILED",
              errorCode: releaseError.code || "RELEASE_FAILED",
            });
          }
        }
        if (paymentRequired) {
          let reversal;
          try {
            if (!request?.payload || request.payload.orderCode !== paymentCompensationIntent.orderCode ||
              request.payload.cartCode !== paymentCompensationIntent.cartCode)
              throw new Error("Original Checkout payment reversal context is unavailable");
            const original = self.retainedPaymentIntent(request, paymentReversalTarget,
              reversalOperation === "REFUND" ? "CAPTURE" : "AUTHORIZE");
            if (paymentReversalTarget.status !== (reversalOperation === "REFUND" ? "CAPTURED" : "AUTHORIZED"))
              throw new Error("Original Payment reversal evidence is unconfirmed");
            const { methodCode, providerCode, providerReference, amount, currency, paymentMode } = original;
            if (reversalOperation === "REFUND" && paymentMode === "LOCAL_SANDBOX_DEMO")
              throw new Error("Bound offline captures require guarded original-capture refund");
            const adapter = SERVICE.DefaultPaymentProviderSelectionService.resolveOriginal(methodCode, providerCode, reversalOperation);
            reversal = await SERVICE.DefaultPaymentExecutionService.execute(
              {
                ...self.paymentOperationScope(request, methodCode),
                operation: reversalOperation,
                methodCode, providerCode, providerReference, amount, currency,
                ...(paymentMode ? { paymentMode } : {}),
                ...self.retainedRewardTerms(methodCode, paymentReversalTarget),
                providerToken: request.payload.providerToken,
                idempotencyKey: paymentCompensationIntent.idempotencyKey,
                correlationId: checkpoint.correlationId,
              },
              adapter,
              self.paymentRepository(request, checkpoint.idempotencyKey + ":" + reversalOperation.toLowerCase(), methodCode),
            );
            for (let n = 0; n < 8; n++) {
              if (!reversal || reversal.error || reversal.failed === true || reversal.success === false || reversal.acknowledged === false ||
                (Object.hasOwn(reversal, "data") && Object.hasOwn(reversal, "result")) ||
                (reversal.errors && (!Array.isArray(reversal.errors) || reversal.errors.length)) ||
                (typeof reversal.code === "string" && reversal.code.startsWith("ERR_")) ||
                ((reversal.result !== undefined || reversal.data !== undefined || !reversal.status) && reversal.code !== undefined &&
                  (typeof reversal.code !== "string" || !/^SUC_/.test(reversal.code))))
                throw new Error("Payment reversal response is unconfirmed");
              if (reversal.result !== undefined) reversal = reversal.result;
              else if (reversal.data !== undefined) reversal = reversal.data;
              else break;
            }
            const reference = reversal?.providerReference || reversal?.evidence?.providerReference;
            if (!(reversalOperation === "VOID" ? ["VOIDED"] : ["REFUNDED", "REFUND_SUCCEEDED"]).includes(reversal?.status) ||
              reversal.reconciliationRequired === true || typeof reference !== "string" || !reference.trim() ||
              reversal.tenant !== checkpoint.tenant || reversal.ownerId !== checkpoint.ownerId ||
              reversal.orderCode !== paymentCompensationIntent.orderCode || reversal.idempotencyKey !== paymentCompensationIntent.idempotencyKey ||
              (reversal.evidence?.providerStatus !== undefined &&
                !(reversalOperation === "VOID" ? ["VOIDED"] : ["REFUNDED", "REFUND_SUCCEEDED"]).includes(reversal.evidence.providerStatus)) ||
              (reversal.totalAmount !== undefined && reversal.totalAmount !== paymentCompensationIntent.amount) ||
              (reversal.currency !== undefined && reversal.currency !== paymentCompensationIntent.currency))
              throw new Error("Payment reversal lacks terminal original-intent confirmation");
            outcomes.push({
              type: "PAYMENT_" + reversalOperation,
              status: "COMPLETED",
              paymentStatus: reversal.status, providerReference: reference,
              paymentTransactionCode: reversal.code, idempotencyKey: paymentCompensationIntent.idempotencyKey,
              ...(reversal.evidence?.sandbox === true ? { sandbox: true, maturity: reversal.evidence.maturity, sandboxMode: reversal.evidence.sandboxMode } : {}),
            });
          } catch (voidError) {
            outcomes.push({
              type: "PAYMENT_" + reversalOperation,
              status: "FAILED",
              errorCode: voidError.code || reversalOperation + "_UNCONFIRMED",
              idempotencyKey: paymentCompensationIntent.idempotencyKey,
              paymentStatus: ["VOIDED", "REFUNDED", "REFUND_SUCCEEDED", "REFUND_PENDING", "REFUND_DELAYED", "REFUND_FAILED",
                "REFUND_RECONCILIATION_REQUIRED", "SUBMITTED"].includes(reversal?.status) ? reversal.status : "UNCONFIRMED",
              reconciliationRequired: true,
            });
          }
        }
        if (checkpoint.results.digitalReservationRecoveryRequired === true) {
          outcomes.push({
            type: "DIGITAL_COUPON_RELEASE",
            status: "FAILED",
            errorCode: "DIGITAL_RESERVATION_UNCERTAIN",
          });
        }
        if (checkpoint.results.inventoryReservationRecoveryRequired === true) {
          outcomes.push({ type: 'INVENTORY_RELEASE', status: 'FAILED', errorCode: 'INVENTORY_RESERVATION_UNCERTAIN' });
        }
        if (governedAcquisition) for (const unit of checkpoint.results.digitalReservation) outcomes.push({
          type: unit.digitalDeliveryType === 'DIGITAL_OWNERSHIP' ? 'DIGITAL_OWNERSHIP_RELEASE' : 'DIGITAL_COUPON_RELEASE',
          code: unit.code, status: 'FAILED', errorCode: 'DIGITAL_RELEASE_PENDING_PAYMENT_EVIDENCE' });
        const saved = await self.persistPlacementCheckpoint(checkpoint, request || checkpoint,
          {
            code: checkpoint.idempotencyKey,
            tenant: checkpoint.tenant,
            enterpriseCode: checkpoint.enterpriseCode,
            ownerId: checkpoint.ownerId,
            cartCode: request?.payload?.cartCode,
            orderCode: request?.payload?.orderCode,
            status: outcomes.every((value) => value.status === "COMPLETED")
              ? "COMPENSATED"
              : "COMPENSATION_REQUIRED",
            revision: 0,
            idempotencyKey: checkpoint.idempotencyKey,
            correlationId: checkpoint.correlationId,
            evidence: {
              ownerRef: checkpoint.ownerRef, actorRef: checkpoint.actorRef,
              participantEnterpriseCode: checkpoint.participantEnterpriseCode,
              merchantScope: checkpoint.merchantScope,
              ...(checkpoint.placementOrigin ? { placementOrigin: checkpoint.placementOrigin } : {}),
              ...(checkpoint.deliverySelection ? { deliverySelection: checkpoint.deliverySelection } : {}),
              orderCode: request?.payload?.orderCode,
              ...(governedAcquisition ? {
                couponAcquisitionRecovery: { status: 'READY', orderCode: request.payload.orderCode, cartCode: request.payload.cartCode,
                  paymentMethod: request.payload.paymentMethod,
                  paymentAttemptUnconfirmed: checkpoint.results.paymentAttempted === true && !checkpoint.results.authorization,
                  reservations: checkpoint.results.digitalReservation.map(unit => ({ code: unit.code,
                    idempotencyKey: unit.idempotencyKey,
                    ...(unit.offerAllocationCode ? { offerAllocationCode: unit.offerAllocationCode } : {}),
                    ...(unit.digitalDeliveryType ? { digitalDeliveryType: unit.digitalDeliveryType } : {}) })) }
              } : {}),
              ...(checkpoint.results.originalAuthorization ? { originalAuthorization: structuredClone(checkpoint.results.originalAuthorization) } : {}),
              completed: checkpoint.completed,
              compensation: JSON.parse(JSON.stringify(outcomes)),
              ...(paymentCompensationIntent ? { paymentCompensationIntent } : {}),
              inventoryReservationRecoveryRequired: checkpoint.results.inventoryReservationRecoveryRequired === true,
              digitalReservationRecoveryRequired:
                checkpoint.results.digitalReservationRecoveryRequired === true,
              digitalReservationUncertainKey:
                checkpoint.results.digitalReservationUncertainKey,
              errorCode: error.code || "PLACEMENT_FAILED",
            },
          },
        );
        if (governedAcquisition) {
          const recovery = SERVICE.DefaultCheckoutCompensationRecoveryService;
          const scope = { ...request, commandCode: checkpoint.idempotencyKey };
          const retained = await recovery.checkpoint(scope);
          if (!require('node:util').isDeepStrictEqual(retained.evidence, saved.evidence))
            throw new Error('Coupon compensation persistence is unconfirmed');
          if (retained.evidence.couponAcquisitionRecovery.paymentAttemptUnconfirmed) return retained;
          return recovery.recoverAcquisitions(scope, retained);
        }
        if (!paymentRequired) return saved;
        const readback = await self.get(SERVICE.DefaultCheckoutCheckpointService, checkpoint.tenant, {
          code: checkpoint.idempotencyKey, ownerId: checkpoint.ownerId, idempotencyKey: checkpoint.idempotencyKey,
        }, self.serviceAuthData(request || checkpoint), 1);
        const expectedStatus = outcomes.every(value => value.status === "COMPLETED") ? "COMPENSATED" : "COMPENSATION_REQUIRED";
        if (!Array.isArray(readback) || readback.length !== 1 || readback[0].tenant !== checkpoint.tenant ||
          readback[0].ownerId !== checkpoint.ownerId || readback[0].code !== checkpoint.idempotencyKey ||
          readback[0].idempotencyKey !== checkpoint.idempotencyKey || readback[0].status !== expectedStatus ||
          !require("node:util").isDeepStrictEqual(readback[0].evidence?.paymentCompensationIntent, paymentCompensationIntent) ||
          !require("node:util").isDeepStrictEqual(readback[0].evidence?.compensation, JSON.parse(JSON.stringify(outcomes))))
          throw new Error("Checkout payment recovery persistence is unconfirmed");
        return readback[0];
      },
    };
  },
};
