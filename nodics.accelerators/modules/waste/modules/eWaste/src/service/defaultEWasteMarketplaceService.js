/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
const { isCompleteGeneratedFind } = require("../../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");
const checkoutChannelRoute = require("../router/routers").eWaste.experience.checkoutChannelSource;
const { isDeepStrictEqual } = require("node:util");
const { applicationCode } = require("../utils/utils");
const marketplaceTerms = new WeakMap();
const marketplaceBindings = new WeakMap();
const auctionPublication = require("../utils/utils").auctionPointer();
const auctionTerms = require("../utils/utils").auctionStoreTerms();

/** @module eWaste/service/defaultEWasteMarketplaceService @description Composes Product discovery and customer Commerce checkout with Waste ownership and Loyalty references. @layer service @owner eWaste @override Configured stores and settlement policies remain in later layers. */
module.exports = {
  /** Rejects incomplete catalogue reads without exposing provider details. */
  catalogueFailure: function (message, status = 400) {
    const error = new Error(message);
    error.statusCode = status;
    throw error;
  },
  /** Calls only the configured store's published Product customer API. Caller store/runtime fields are never forwarded. */
  products: async function (request, path, selectors) {
    const { storeCode, locale } = await this.settingsFor(request);
    if (!this.bindingIdentifier(storeCode) || !this.bindingLocale(locale))
      this.catalogueFailure("Marketplace discovery binding is unavailable", 503);
    const query = new URLSearchParams({ storeCode, locale });
    for (const key of ["view", "filters", "q", "sortCode", "page", "pageSize"])
      if (selectors?.[key] !== undefined) {
        if (!["string", "number"].includes(typeof selectors[key])) this.catalogueFailure("Invalid Product query");
        query.set(key, String(selectors[key]));
      }
    return this.experience().remote(
      request,
      "product",
      "commerce",
      path,
      "GET",
      undefined,
      undefined,
      { params: query },
    );
  },
  /** Projects customer-facing copy only; arbitrary localized attributes are never serialized. */
  copyLines: function (value) {
    return (
      Array.isArray(value) ? value : typeof value === "string" ? [value] : []
    )
      .filter((item) => typeof item === "string" && item.trim())
      .slice(0, 30)
      .map((item) => item.slice(0, 4000));
  },
  /** Allows browser-safe public Product media URLs only. */
  mediaUrl: function (value) {
    return typeof value === "string" &&
      (/^https?:\/\//i.test(value) || /^\/(?!\/)/.test(value))
      ? value
      : null;
  },
  /** Checks only the public transport shape; Promotion remains the requirements authority and Product attributes are never consulted. */
  acquisitionRequirements: function (product) {
    const value = product.availability?.acquisitionRequirements;
    const record = (item, keys) => item && Object.getPrototypeOf(item) === Object.prototype &&
      Reflect.ownKeys(item).every(key => keys.includes(key) && Object.hasOwn(Object.getOwnPropertyDescriptor(item, key), 'value'));
    const identifier = item => typeof item === 'string' && /^[A-Za-z0-9_.:@-]{1,256}$/.test(item);
    if (!record(value, ['type', 'certificates']) || !['REWARDS', 'CERTIFICATES', 'BOTH'].includes(value.type)) return null;
    if (value.type === 'REWARDS') return Object.keys(value).length === 1 ? { type: value.type } : null;
    const c = value.certificates;
    if (!record(c, ['quantity', 'categoryCode', 'milestoneCode', 'brandCodes', 'modelCodes']) ||
        !Number.isSafeInteger(c.quantity) || c.quantity < 1 || !identifier(c.categoryCode) || !identifier(c.milestoneCode)) return null;
    for (const key of ['brandCodes', 'modelCodes']) if (Object.hasOwn(c, key) &&
        (!Array.isArray(c[key]) || !c[key].length || c[key].some(code => !identifier(code)) || new Set(c[key]).size !== c[key].length)) return null;
    return structuredClone(value);
  },
  /** Reads the bounded Product owner expiry DTO only. Missing/malformed transport is unknown, never NONE.
   * @param {Object} product Published Product card. @returns {Object|null} Detached fixed/NONE validity.
   * @override Preserve structured owner authority and unknown refusal; performs no reads or writes.
   */
  couponExpiry: function (product) {
    const value = product.availability?.expiry;
    if (!value || Object.getPrototypeOf(value) !== Object.prototype ||
        Reflect.ownKeys(value).some(key => !['mode', 'at'].includes(key) ||
          !Object.hasOwn(Object.getOwnPropertyDescriptor(value, key), 'value'))) return null;
    if (value.mode === 'NONE' && Object.keys(value).length === 1) return { mode: 'NONE' };
    if (value.mode !== 'FIXED' || typeof value.at !== 'string' || !Number.isFinite(Date.parse(value.at)) ||
        new Date(value.at).toISOString() !== value.at) return null;
    return { mode: 'FIXED', at: value.at };
  },
  /** Composes a published product with its current listed asset; private Waste evidence and customer details are excluded. */
  offer: async function (request, product, catalogue) {
    const attrs = product.localizedAttributes || {},
      price = product.price;
    const expiry = attrs.kind === 'COUPON' ? this.couponExpiry(product) : undefined;
    const expiresAt = attrs.kind === 'COUPON' ? (expiry?.mode === 'FIXED' ? expiry.at : undefined) : attrs.expiresAt;
    if (
      !["ASSET", "BUNDLE", "COUPON"].includes(attrs.kind) ||
      !price ||
      !/^(0|[1-9]\d*)(\.\d+)?$/.test(String(price.unitAmount)) ||
      (attrs.kind !== "COUPON" && !/[1-9]/.test(String(price.unitAmount)))
    )
      return null;
    if (
      expiresAt &&
      (!Number.isFinite(Date.parse(expiresAt)) ||
        Date.parse(expiresAt) <= Date.now())
    )
      return null;
    const binding = await this.checkoutTerms(request);
    const commerce = this.commerceBinding(product, binding);
    if (!commerce) return null;
    const acquisitionRequirements = attrs.kind === 'COUPON' ? this.acquisitionRequirements(product) : undefined;
    let asset, descriptor, auction;
    if (attrs.kind === 'BUNDLE' && (attrs.saleMode === 'AUCTION' || attrs.commerceBidding?.mode === 'AUCTION')) {
      const terms = attrs.commerceBidding;
      if (terms?.enabled !== true || terms.mode !== 'AUCTION' || typeof terms.publicationCode !== 'string')
        this.catalogueFailure('Published bundle auction terms are unavailable');
      const source = await this.experience().remote(request, auctionPublication.moduleName, 'commerce', auctionPublication.apiName, 'POST', {
        productCode: product.productCode, publicationCode: terms.publicationCode, storeCode: binding.storeCode,
      });
      if (source?.productCode !== product.productCode || source.publicationCode !== terms.publicationCode ||
          source.storeCode !== binding.storeCode || !(source.roundCode === null || /^AUCTION_[a-f0-9]{64}$/.test(source.roundCode)))
        this.catalogueFailure('Published bundle auction binding is unconfirmed');
      auction = { biddingMode: 'AUCTION', biddingAvailable: true,
        ...(source.roundCode ? { auction: { roundCode: source.roundCode, storeCode: source.storeCode } } : {}) };
    }
    if (attrs.kind === "ASSET") {
      if (
        typeof attrs.assetCode !== "string" ||
        !/^[A-Za-z0-9][A-Za-z0-9._-]{0,179}$/.test(attrs.assetCode)
      )
        return null;
      asset = await this.experience()
        .store()
        .one("wasteAsset", request, attrs.assetCode);
      if (
        !asset ||
        asset.active === false ||
        asset.assetStatus !== "LISTED" ||
        (asset.metadata?.marketProductCode &&
          asset.metadata.marketProductCode !== product.productCode)
      )
        return null;
      descriptor = {
        ...SERVICE.DefaultWasteItemDescriptorService.describe(asset, catalogue, request.tenant),
        photo: null,
      };
    }
    const media = [
        product.media?.primary,
        ...(product.media?.gallery || []),
        { url: attrs.imageUrl },
      ],
      gallery = [];
    for (const image of media) {
      const url = this.mediaUrl(
        typeof image === "string" ? image : image?.url || image?.deliveryUrl,
      );
      if (url && !gallery.some((item) => item.url === url))
        gallery.push({
          url,
          alt:
            typeof image?.altText === "string" ? image.altText : product.name,
        });
    }
    const categoryCode = product.categoryCodes?.[0];
    return {
      code: product.productCode,
      kind: attrs.kind === "BUNDLE" ? "ASSET" : attrs.kind,
      name: product.name,
      description: product.description || product.summary,
      issuer: attrs.issuer,
      rewardPrice: String(price.unitAmount),
      currency: price.currency,
      revision: asset ? asset.revision : product.version,
      variantCode: (product.variantCodes || [])[0],
      commerce,
      ...(attrs.ownerRef ? { ownerRef: attrs.ownerRef } : {}),
      imageUrl: gallery[0]?.url,
      gallery,
      expiresAt,
      category: categoryCode ? { code: categoryCode, label: product.categories?.find(c => c.code === categoryCode)?.name || categoryCode } : null,
      categoryCodes: product.categoryCodes || [],
      condition: descriptor?.condition?.value || null,
      available: product.availability?.available === true && (attrs.kind !== 'COUPON' || acquisitionRequirements !== null && expiry !== null),
      ...(attrs.kind === "BUNDLE" ? { bundleRef: attrs.bundleRef, listingWindow: attrs.listingWindow } : {}),
      ...auction,
      ...(attrs.kind === 'COUPON' ? { acquisitionRequirements, expiry } : {}),
      terms: this.copyLines(attrs.terms),
      eligibility: this.copyLines(attrs.eligibility),
      exclusions: this.copyLines(attrs.exclusions),
      redemptionInstructions: this.copyLines(attrs.redemptionInstructions),
      saleMode: attrs.saleMode,
      purchaseConditions: this.copyLines(attrs.purchaseConditions),
      ...(asset
        ? {
            assetCode: asset.code,
            descriptor,
            ownerCode: asset.ownerRef?.code,
            carbonUnits: Number(asset.metadata?.illustrativeCarbonUnits || 0),
            biddingAvailable:
              attrs.ownerRef?.module === "profile" &&
              attrs.ownerRef?.schema === "customer" &&
              attrs.ownerRef?.code === asset.ownerRef?.code &&
              attrs.sourceRef?.module === "wasteCore" &&
              attrs.sourceRef?.schema === "wasteAsset" &&
              attrs.sourceRef?.code === asset.code &&
              attrs.commerceBidding?.enabled !== false,
          }
        : {}),
    };
  },
  /** Composes safe published offers in bounded batches; trusted project layers may refine the DTO. */
  catalogueOffers: async function (
    request,
    products,
    projectOffer = this.offer.bind(this),
  ) {
    const catalogue = products.some(
      (product) => product.localizedAttributes?.kind === "ASSET",
    )
      ? await SERVICE.DefaultWasteItemDescriptorService.catalogue(request)
      : {};
    const output = { assets: [], coupons: [] };
    // Bounded batches avoid unbounded generated-repository reads for larger catalogues.
    for (let offset = 0; offset < products.length; offset += 10) {
      const offers = await Promise.all(
        products
          .slice(offset, offset + 10)
          .map((product) => projectOffer(request, product, catalogue)),
      );
      for (const offer of offers) {
        if (offer?.kind === "ASSET" || offer?.kind === "BUNDLE") output.assets.push(offer);
        else if (offer?.kind === "COUPON") output.coupons.push(offer);
      }
    }
    return output;
  },

  /** Returns the customer's manual Order review history through Commerce. */
  orderReviews: function (request) {
    return this.customerRemote(
      request,
      "order",
      "/orders/" + encodeURIComponent(request.code) + "/disputes",
      "GET",
    );
  },
  /** Submits reviewed order concerns; Order retains the case and no reversal is automatic. */
  requestOrderReview: function (request) {
    return this.customerRemote(
      request,
      "order",
      "/orders/" + encodeURIComponent(request.code) + "/disputes",
      "POST",
      {
        confirmed: request.confirmed,
        idempotencyKey: request.idempotencyKey,
        requestedResolution: request.payload.requestedResolution,
        comment: request.payload.comment,
      },
    );
  },
  /** Resolves the owning experience transport. */
  experience: function () {
    return SERVICE.DefaultEWasteExperienceService;
  },
  /** Resolves the configured marketplace binding. */
  settings: function (tenant) {
    return this.experience().settings(tenant).marketplace || {};
  },
  /** Reads one exact marketplace binding for the application and routed tenant. */
  readBinding: async function (request) {
    const tenant = request.tenant;
    const defaults = structuredClone(this.settings(tenant));
    const code = applicationCode(this.experience().settings(tenant));
    const matchesTenant = () => [request.tenant, request.tenantCode, request.authData?.tenant, request.authData?.tenantCode]
      .every(value => value === undefined || value === tenant);
    if (!this.bindingIdentifier(code) || !this.bindingIdentifier(tenant) || !matchesTenant())
      this.catalogueFailure("Marketplace binding is unavailable", 503);
    let response;
    try {
      const store = this.experience().store();
      response = await SERVICE.DefaultEWasteMarketplaceBindingService.get({
        ...store.context(request), tenant, query: { code, tenant }, skipcache: true,
        searchOptions: { pageNumber: 1, pageSize: 2 }, options: { recursive: false, skipItemCache: true },
      });
    } catch {
      this.catalogueFailure("Marketplace binding is unavailable", 503);
    }
    if (!isCompleteGeneratedFind(response, 1) || response.count !== response.result.length ||
        applicationCode(this.experience().settings(tenant)) !== code || !isDeepStrictEqual(defaults, this.settings(tenant)) ||
        request.tenant !== tenant || !matchesTenant())
      this.catalogueFailure("Marketplace binding is unavailable", 503);
    const [row] = response.result;
    if (!row) return defaults;
    const keys = ["storeCode", "programCode", "rewardTypeCode"];
    if (row.code !== code || row.tenant !== tenant || row.active !== true ||
        keys.some(key => !this.bindingIdentifier(row[key]) || (defaults[key] != null && defaults[key] !== row[key])))
      this.catalogueFailure("Marketplace binding is unavailable", 503);
    const binding = { ...defaults, ...Object.fromEntries(keys.map(key => [key, row[key]])) };
    if (Object.hasOwn(row, "listingHandoffEnabled")) {
      if (typeof row.listingHandoffEnabled !== "boolean") this.catalogueFailure("Marketplace binding is unavailable", 503);
      binding.listingHandoff = {
        ...defaults.listingHandoff,
        enabled: defaults.listingHandoff?.enabled === false ? false : row.listingHandoffEnabled,
      };
    }
    if (Object.hasOwn(row, "digitalOwnership")) {
      const policy = row.digitalOwnership;
      if (!policy || Object.getPrototypeOf(policy) !== Object.prototype ||
          Object.keys(policy).sort().join(",") !== "enabled,qualified" ||
          typeof policy.enabled !== "boolean" || typeof policy.qualified !== "boolean")
        this.catalogueFailure("Marketplace binding is unavailable", 503);
      binding.digitalOwnership = {
        ...defaults.digitalOwnership,
        enabled: defaults.digitalOwnership?.enabled === false ? false : policy.enabled,
        qualified: defaults.digitalOwnership?.qualified === false ? false : policy.qualified,
      };
    }
    return binding;
  },
  /** Keeps public Product discovery and its offer projections in one binding for this request. */
  settingsFor: function (request) {
    if (!marketplaceBindings.has(request)) marketplaceBindings.set(request, this.readBinding(request));
    return marketplaceBindings.get(request);
  },
  /** Runtime-specific identities are required selections, never implicit programmes or currencies. */
  bindingIdentifier: function (value) {
    return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9_.:@-]{0,191}$/.test(value);
  },
  /** Validates a bounded locale without selecting a replacement language. */
  bindingLocale: function (value) {
    return typeof value === "string" && value.length <= 64 && /^[A-Za-z]{2,8}(-[A-Za-z0-9]{1,8})*$/.test(value);
  },
  /** Resolves governed Commerce terms once per customer request when existing project terms are absent. */
  checkoutTerms: async function (request) {
    const settings = await this.settingsFor(request);
    if (settings.currency != null || settings.jurisdiction != null || !this.bindingIdentifier(settings.storeCode))
      return settings;
    if (!marketplaceTerms.has(request)) {
      const experience = this.experience();
      const moduleOwner = SERVICE.DefaultModuleService;
      const localOwner = moduleOwner.isLocalModuleActive("bidding") &&
        moduleOwner.isCurrentRuntimeAuthority(experience.targetAuthority("commerce", request.tenant));
      const terms = localOwner
        ? SERVICE.DefaultBiddingStorePolicyService.customerTerms(request.tenant, settings.storeCode)
        : experience.remote(request, auctionTerms.moduleName, "commerce", auctionTerms.apiName, "POST",
          { storeCode: settings.storeCode }, undefined, { secureTransport: { required: true } });
      marketplaceTerms.set(request, Promise.resolve(terms).then(terms => {
        if (terms?.tenant !== request.tenant || terms.storeCode !== settings.storeCode ||
            !this.bindingIdentifier(terms.currency) || !this.bindingIdentifier(terms.jurisdiction))
          this.catalogueFailure("Marketplace checkout terms are unavailable", 503);
        return { ...settings, currency: terms.currency, jurisdiction: terms.jurisdiction };
      }));
    }
    return marketplaceTerms.get(request);
  },
  /** Only complete configured bindings with a retained Product variant are actionable. */
  commerceBinding: function (product, settings = this.settings()) {
    const binding = Object.fromEntries(["storeCode", "currency", "jurisdiction", "programCode", "rewardTypeCode"]
      .map(key => [key, settings[key]]));
    const locale = product.locale ?? settings.locale, variantCode = product.variantCodes?.[0];
    if (!Object.values(binding).every(value => this.bindingIdentifier(value)) ||
        !this.bindingLocale(locale) || !this.bindingIdentifier(variantCode) || product.price?.currency !== binding.currency)
      return null;
    return { ...binding, locale, variantCode };
  },
  /** Calls a customer-scoped owner API using the original access token. */
  customerRemote: async function (request, moduleName, path, method, body, { secureTransport, params } = {}) {
    const auth = request.authData || {}, enterprise = auth.enterpriseCode ?? auth.entCode;
    if ([auth.enterpriseCode, auth.entCode].some(value => value !== undefined && value !== enterprise) ||
        (enterprise !== undefined && !this.bindingIdentifier(enterprise)) ||
        [auth.tenant, auth.tenantCode].some(value => value !== undefined && value !== request.tenant))
      this.catalogueFailure("Customer Commerce authority is unavailable", 403);
    const result = await SERVICE.DefaultModuleService.invokeModule({
      local: false,
      targetAuthority: this.experience().targetAuthority("commerce", request.tenant),
      moduleName: moduleName,
      connectionName: "commerce",
      apiName: path,
      ...(params ? { params } : {}),
      methodName: method,
      tenant: request.tenant,
      request: { tenant: request.tenant },
      requestBody: body || {},
      header: {
        Authorization: request.authorization,
        ...(enterprise ? { "X-Enterprise-Code": enterprise } : {}),
        "Idempotency-Key": request.idempotencyKey,
        "X-Correlation-Id": request.correlationId || request.idempotencyKey,
      },
      timeoutMs: 30000,
      maxAttempts: 1,
      secureTransport: secureTransport ?? { required: true },
      followRedirects: false,
    });
    return this.experience().unwrap(result);
  },
  /** Joins only currently listed Waste assets with published Product prices and safe offer fields. */
  list: async function (request) {
    const owner = SERVICE.DefaultEWasteCatalogueService;
    const assets = await owner.catalogue({ ...request, query: { ...request.query, kind: "ASSET" } });
    const coupons = await owner.catalogue({ ...request, query: { ...request.query, kind: "COUPON" } });
    return { assets: assets.items, coupons: coupons.items,
      pagination: { assets: assets.pagination, coupons: coupons.pagination } };
  },
  /** Retains the domain marketplace DTO while reusing the published-offer safety checks. */
  marketplaceOffer: async function (request, product, catalogue) {
    const offer = await this.offer(request, product, catalogue);
    if (!offer) return null;
    return {
      code: offer.code,
      name: offer.name,
      description: product.summary,
      kind: offer.kind,
      issuer: offer.issuer,
      imageUrl:
        this.mediaUrl(
          product.media?.primary?.url ||
            product.media?.primary?.deliveryUrl ||
            product.localizedAttributes?.imageUrl,
        ) || undefined,
      rewardPrice: offer.rewardPrice,
      biddingAvailable: offer.kind === "ASSET" && offer.biddingAvailable,
      currency: offer.currency,
      revision: offer.revision,
      variantCode: offer.variantCode,
      expiresAt: offer.expiresAt,
      commerce: offer.commerce,
      available: offer.available,
      saleMode: offer.saleMode,
      ...(offer.ownerRef ? { ownerRef: offer.ownerRef } : {}),
      ...(offer.bundleRef ? { bundleRef: offer.bundleRef, listingWindow: offer.listingWindow } : {}),
      ...(offer.biddingMode === 'AUCTION' ? { biddingMode: 'AUCTION', ...(offer.auction ? { auction: offer.auction } : {}) } : {}),
      ...(offer.kind === 'COUPON' ? { acquisitionRequirements: offer.acquisitionRequirements, expiry: offer.expiry } : {}),
      ...(offer.kind === "ASSET"
        ? {
            assetCode: offer.assetCode,
            descriptor: offer.descriptor,
            ownerCode: offer.ownerCode,
            carbonUnits: offer.carbonUnits,
          }
        : {}),
    };
  },
  /** Collects bounded complete Bidding pages with original signed participant identity and a governed Store. */
  bids: async function (request) {
    const same = isDeepStrictEqual;
    const p = this.settings(request.tenant).auctionHistory, auth = request.authData;
    const target = this.experience().settings(request.tenant).targetAuthorities?.commerce;
    const enterprise = auth?.enterpriseCode || auth?.entCode;
    if (!p || !Number.isSafeInteger(p.maximumPages) || p.maximumPages < 1 ||
        !Number.isSafeInteger(p.maximumRounds) || p.maximumRounds < 1 ||
        !Number.isSafeInteger(p.timeoutMs) || p.timeoutMs < 1 ||
        (target?.publication !== 'OPERATIONAL' || Object.entries(target).some(([key,value]) => !['publication','server','environment'].includes(key) || typeof value !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(value))) ||
        !auth || auth.isSystem || auth.tokenType !== 'access' ||
        !['customer', 'human'].includes(auth.principalType) || !auth.loginId || !enterprise ||
        !auth.tenant || auth.tenant !== request.tenant || typeof request.authorization !== 'string' ||
        !request.authorization.startsWith('Bearer ') ||
        [auth.entCode, auth.enterpriseCode, request.httpRequest?.headers?.['x-enterprise-code']]
          .some(value => value !== undefined && value !== enterprise) ||
        Object.keys(request.payload || {}).length || Object.keys(request.query || {}).length)
      this.catalogueFailure('Auction history authority or configuration is unavailable', 403);
    const scope = () => ({ auth: request.authData, authorization: request.authorization, tenant: request.tenant,
      policy: this.settings(request.tenant).auctionHistory, target: this.experience().settings(request.tenant).targetAuthorities?.commerce });
    const admitted = structuredClone(scope());
    const settings = await this.settingsFor(request);
    if (!this.bindingIdentifier(settings.storeCode) || !same(admitted, scope()))
      this.catalogueFailure('Auction history authority or configuration is unavailable', 403);
    const pin = { ...admitted, storeCode: settings.storeCode };
    const rounds = [], seen = new Set(); let cursor = null;
    for (let page = 0; page < p.maximumPages; page++) {
      const query = new URLSearchParams({ storeCode: pin.storeCode, ...(cursor ? { afterCode: cursor } : {}) });
      const result = this.experience().unwrap(await SERVICE.DefaultModuleService.invokeModule({
        secureTransport: { required: true },
        followRedirects: false,
        local: false, moduleName: 'bidding', connectionName: 'commerce', targetAuthority: pin.target,
        tenant: pin.tenant, request: { tenant: pin.tenant }, methodName: 'GET', apiName: '/auctions', params: query,
        header: { Authorization: pin.authorization, 'X-Enterprise-Code': enterprise },
        timeoutMs: p.timeoutMs, maxAttempts: 1,
      }));
      const currentStore = (await this.readBinding(request)).storeCode;
      if (!same(pin, { ...scope(), storeCode: currentStore }) ||
        !Array.isArray(result?.rounds) || result.afterCode !== null &&
        (typeof result.afterCode !== 'string' || !/^AUCTION_[a-f0-9]{64}$/.test(result.afterCode) ||
          cursor !== null && result.afterCode <= cursor))
        this.catalogueFailure('Auction history is incomplete');
      for (const round of result.rounds) {
        if (!round || !/^AUCTION_[a-f0-9]{64}$/.test(round.code) || round.storeCode !== pin.storeCode ||
            seen.has(round.code) || !['SELLER', 'BUYER'].includes(round.participantRole) ||
            rounds.length >= p.maximumRounds) this.catalogueFailure('Auction history is incomplete');
        seen.add(round.code); rounds.push(round);
      }
      cursor = result.afterCode;
      if (cursor === null) return { auctions: rounds };
    }
    this.catalogueFailure('Auction history exceeds its configured bound');
  },
  /** Verifies the original buyer's Telegram entry against this application's adopted Store. */
  checkoutChannelSource: async function (request) {
    this.experience().store().customer(request);
    const { storeCode, proof } = request.payload || {};
    const auth = request.authData;
    // Local service dispatch has no HTTP route pipeline. Use the same signed access rules.
    const admission = SERVICE.DefaultSecuredRequestPipelineService;
    const securedRequest = { ...request, router: checkoutChannelRoute };
    if (request.tenant !== auth?.tenant || !this.bindingIdentifier(storeCode) ||
        !admission.hasAcceptedTokenType(securedRequest) || !admission.hasAccessGroup(securedRequest) ||
        !admission.hasRoutePermission(securedRequest) ||
        (proof === undefined ? typeof auth.externalIdentityLinkCode !== "string" :
          typeof proof !== "string" || !proof.trim() || proof.length > 8192)) {
      this.catalogueFailure("Checkout channel verification is unavailable", 403);
    }
    const application = applicationCode(this.experience().settings(request.tenant));
    const binding = await this.readBinding(request);
    if (!this.bindingIdentifier(application) || binding.storeCode !== storeCode)
      this.catalogueFailure("Checkout channel verification is unavailable", 403);
    const origin = await SERVICE.DefaultEWasteChannelAuthenticationService.origin(proof, request, "TELEGRAM");
    if (origin?.channel !== "TELEGRAM" || (await this.readBinding(request)).storeCode !== storeCode ||
        applicationCode(this.experience().settings(request.tenant)) !== application)
      this.catalogueFailure("Checkout channel verification is unavailable", 403);
    return { tenant: request.tenant, storeCode, applicationCode: application, moduleName: "eWaste", code: "telegram" };
  },
  /** Returns purchase and entitlement history through the customer's owning Commerce APIs. */
  purchases: async function (request) {
    const customer = this.experience().store().customer(request);
    const customerCode = customer.code;
    const scope = () => ({ tenant: request.tenant, auth: request.authData, token: request.authorization,
      application: applicationCode(this.experience().settings(request.tenant)) });
    const admitted = structuredClone(scope());
    const unavailable = () => this.catalogueFailure("Marketplace purchase history is unavailable", 503);
    const check = () => {
      if (!isDeepStrictEqual(scope(), admitted)) unavailable();
    };
    if (typeof customerCode !== "string" || !customerCode.trim() || admitted.auth?.tenant !== admitted.tenant ||
        typeof admitted.token !== "string" || !/^Bearer\s+\S+$/i.test(admitted.token)) unavailable();
    const { storeCode } = await this.readBinding(request);
    check();
    if (!this.bindingIdentifier(storeCode)) unavailable();
    const read = async (moduleName, path, params) => {
      try {
        return await this.customerRemote(request, moduleName, path, "GET", undefined,
          { secureTransport: { required: true }, params });
      } finally {
        check();
      }
    };
    const orders = await read("order", "/orders", new URLSearchParams({ limit: "100" }));
    const issued = await read("digitalCore", "/entitlements");
    if (!Array.isArray(orders) || !Array.isArray(issued?.entitlements))
      this.catalogueFailure("Marketplace purchase history is unavailable", 503);

    // Commerce names the merchant on each sale. It can differ from the shopper's Enterprise.
    const owned = row => row?.ownerId === customerCode && this.bindingIdentifier(row.enterpriseCode) &&
      (row.tenant === undefined || row.tenant === admitted.tenant) &&
      (row.ownerRef === undefined || (row.ownerRef?.code === customerCode && row.ownerRef.type === "CUSTOMER"));
    const ownedOrder = order => owned(order) && order.tenant === admitted.tenant &&
      (order.evidence?.ownerRef === undefined || isDeepStrictEqual(order.evidence.ownerRef, customer));
    const byCode = new Map();
    for (const order of orders) {
      if (!this.bindingIdentifier(order?.code) || !ownedOrder(order) || byCode.has(order.code))
        this.catalogueFailure("Marketplace purchase history is unavailable", 503);
      byCode.set(order.code, order);
    }
    const entitlements = issued.entitlements.filter(owned);
    for (const entitlement of entitlements) {
      const code = entitlement?.orderCode;
      if (!this.bindingIdentifier(code) || byCode.has(code)) continue;
      let detail;
      try {
        detail = await read("order", "/orders/" + encodeURIComponent(code));
      } catch (error) {
        const failure = error?.metadata?.remoteHttpFailure;
        if (failure?.httpStatus !== 403 || failure.code !== "ERR_AUTH_00003") throw error;
        // Order uses the same signed denial for a missing or inaccessible Order.
        byCode.set(code, null);
        continue;
      }
      const order = detail?.order;
      if (order?.code !== code || !ownedOrder(order))
        this.catalogueFailure("Marketplace purchase history is unavailable", 503);
      byCode.set(code, order);
    }
    if ((await this.readBinding(request)).storeCode !== storeCode) unavailable();
    check();
    const matchesStore = order => order.evidence?.storeCode === storeCode;
    return {
      orders: orders.filter(matchesStore),
      entitlements: entitlements.filter(entitlement => {
        const order = byCode.get(entitlement?.orderCode);
        return order && matchesStore(order) && order.enterpriseCode === entitlement.enterpriseCode &&
          order.ownerId === entitlement.ownerId;
      }),
    };
  },
  /** Returns configured merchant choices for the customer's entitlement. */
  couponMerchants: function (request) {
    return this.customerRemote(
      request,
      "digitalCore",
      "/entitlements/" + encodeURIComponent(request.code) + "/merchants",
      "GET",
    );
  },
  /** Requests merchant redemption through the entitlement and Promotion owners. */
  claimCoupon: function (request) {
    return this.customerRemote(
      request,
      "digitalCore",
      "/entitlements/" + encodeURIComponent(request.code) + "/merchant-claim",
      "POST",
      {
        merchantCode: request.payload.merchantCode,
        confirmed: request.confirmed,
        idempotencyKey: request.idempotencyKey,
      },
    );
  },
  /** Reveals one entitlement through Commerce customer ownership checks. */
  reveal: async function (request) {
    const logger = SERVICE.DefaultLoggerService;
    logger.assertSensitiveRequest(request);
    const result = await this.customerRemote(
      request,
      "digitalCore",
      "/entitlements/" + encodeURIComponent(request.code) + "/reveal",
      "POST",
      {},
    );
    logger.assertSensitiveRequest(request);
    return result;
  },
};
