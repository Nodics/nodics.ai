/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
"use strict";

const { isDeepStrictEqual: equal } = require("node:util");
const { createHash } = require("node:crypto");
const code = "auctionStores";
const negotiationCode = "auctionStores:negotiation";
const installer = "BIDDING_AUCTION_STORE_POLICY";
const writes = new WeakMap();
const observed = new Set();
const decisions = new WeakSet();

/**
 * @module bidding/service/defaultBiddingStorePolicyService
 * @description Owns the private tenant Store policy and its explicit, immutable adoption.
 * @layer service
 * @owner bidding
 * @override Preserve exact Store and published Tax evidence, original human adoption and no-overwrite replay.
 */
const storeSelection = require('../../../baseCommerce/modules/store/src/utils/reviewedStoreSelection');
const selections = storeSelection.repository('DefaultBiddingStoreSelectionService');
const review = require('../../../../../nodics.foundation/modules/nAuth/src/utils/reviewedCommand');

const { serviceRoutePermission } = require('../../../../../nodics.foundation/modules/nAuth/src/utils/utils');
const publicRoute = require('../router/routers').bidding.auctions.publicStoreTerms;

module.exports = {
  /** Allow only the exact private generated request during an owner operation. */
  selectionRead: function (request) { return selections.guard(request, 'get'); },
  /** Guard first insert. */
  selectionSave: function (request) { return selections.guard(request, 'save'); },
  /** Guard conditional replacement. */
  selectionUpdate: function (request) { return selections.guard(request, 'update'); },

  /** Refuses unavailable or changed Store policy without exposing retained rows. */
  fail: function () { SERVICE.DefaultBiddingService.fail("Auction Store policy is unavailable or changed"); },

  /** Validates a canonical literal identifier. @param {*} value Identifier. @returns {boolean} Whether it is bounded. */
  identifier: function (value) {
    return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9_.:@-]{0,127}$/.test(value) &&
      !["__proto__", "prototype", "constructor"].includes(value);
  },

  /** Validates optional amount policy on an exact admitted Operational Store. */
  negotiationTerms: function (terms) {
    const amount = SERVICE.DefaultExactAmountService;
    if (!terms || Object.keys(terms).sort().join(",") !== "amountScale,maximumAmount,policyVersion" ||
        !Number.isSafeInteger(terms.amountScale) || terms.amountScale < 0 || terms.amountScale > 30 ||
        !this.identifier(terms.policyVersion) || typeof terms.maximumAmount !== "string" ||
        terms.maximumAmount.length > 32 || !/^(0|[1-9][0-9]*)(\.[0-9]*[1-9])?$/.test(terms.maximumAmount)) this.fail();
    if (amount.compare(terms.maximumAmount, "0") <= 0 || amount.parse(terms.maximumAmount).scale > terms.amountScale) this.fail();
    return terms;
  },

  /** Validates the complete reviewed policy. @param {Array} entries Exact Store decisions. @returns {Object} Detached map without inferred Stores. */
  entries: function (entries) {
    if (!Array.isArray(entries) || entries.length > 100) this.fail();
    const seen = new Set();
    return Object.fromEntries(entries.map(entry => {
      if (!entry || Object.keys(entry).filter(key => !["locale", "negotiation"].includes(key)).sort().join(",") !==
          "allowOwnerReference,currency,enterpriseCode,orderCodePrefix,storeCode,taxRootCode" ||
          !["currency", "enterpriseCode", "orderCodePrefix", "storeCode", "taxRootCode"].every(key => this.identifier(entry[key])) ||
          (entry.locale !== undefined && (typeof entry.locale !== "string" || entry.locale.length > 64 ||
            !/^[A-Za-z]{2,8}(-[A-Za-z0-9]{1,8})*$/.test(entry.locale))) ||
          typeof entry.allowOwnerReference !== "boolean" || seen.has(entry.storeCode)) this.fail();
      if (Object.hasOwn(entry, "negotiation")) this.negotiationTerms(entry.negotiation);
      seen.add(entry.storeCode);
      return [entry.storeCode, structuredClone(entry)];
    }));
  },

  /** Validates the narrower Staged publication decisions without granting Operational owner fallback. */
  publicationEntries: function (entries) {
    if (!Array.isArray(entries) || entries.length > 100) this.fail();
    const seen = new Set();
    return Object.fromEntries(entries.map(entry => {
      if (!entry || Object.keys(entry).filter(key => key !== "locale").sort().join(",") !==
          "currency,enterpriseCode,storeCode" ||
          !["currency", "enterpriseCode", "storeCode"].every(key => this.identifier(entry[key])) ||
          (entry.locale !== undefined && (typeof entry.locale !== "string" || entry.locale.length > 64 ||
            !/^[A-Za-z]{2,8}(-[A-Za-z0-9]{1,8})*$/.test(entry.locale))) ||
          seen.has(entry.storeCode)) this.fail();
      seen.add(entry.storeCode);
      return [entry.storeCode, structuredClone(entry)];
    }));
  },

  /** Resolves the exact Staged deployment that owns a publication-reader adoption. */
  publicationPlacement: function () {
    const placement = {
      projectCode: NODICS.getEnvironmentName(),
      environmentCode: NODICS.getSelectedEnvironmentName(),
      serverCode: NODICS.getServerName(),
    };
    if (CONFIG.get("runtimeRole")?.publication !== "STAGED" ||
        SERVICE.DefaultModuleService?.isLocalModuleActive?.("bidding") !== true ||
        !Object.values(placement).every(value => this.identifier(value))) this.fail();
    return placement;
  },

  /** Keeps the existing Operational singleton and derives a separate identity for each Staged receiver. */
  policyCode: function (placement) {
    return placement
      ? "auctionPublicationStores:" + createHash("sha256").update(JSON.stringify(placement)).digest("hex")
      : code;
  },

  /** Uses private owner authority only for fixed persistence and owner reads. @returns {Object} Detached owner credentials. */
  persistenceAuth: function () {
    const auth = SERVICE.DefaultIdentityGovernanceService?.getSystemAuthData?.();
    if (!auth) this.fail();
    return structuredClone(auth);
  },

  /** Reads one fixed tenant policy identity and validates acknowledged immutable evidence. */
  readRecord: async function (tenant, identity) {
    const repository = SERVICE.DefaultBiddingAuctionStorePolicyService;
    if (!this.identifier(tenant) || typeof repository?.get !== "function") this.fail();
    const observedKey = JSON.stringify([tenant, identity]);
    const response = await repository.get({ tenant, authData: this.persistenceAuth(),
      query: { code: identity, tenant }, options: { recursive: false, skipItemCache: true },
      searchOptions: { pageSize: 2, pageNumber: 1 } });
    if (!UTILS.isCompleteGeneratedFind(response, 1) || response.count !== response.result.length) this.fail();
    if (!response.result.length) {
      if (observed.has(observedKey)) this.fail();
      return null;
    }
    const row = response.result[0];
    if (!row || row.code !== identity || row.tenant !== tenant || row.active !== true ||
        !row.source || Object.keys(row.source).sort().join(",") !== "checksum,moduleName,releaseCode,version" ||
        !this.identifier(row.source.moduleName) || !/^[A-Za-z0-9_.-]+:[A-Za-z0-9_.-]+$/.test(row.source.releaseCode || "") ||
        !row.source.releaseCode.startsWith(row.source.moduleName + ":") ||
        !/^\d+\.\d+\.\d+$/.test(row.source.version || "") || !/^[a-f0-9]{64}$/.test(row.source.checksum || "")) this.fail();
    observed.add(observedKey);
    return row;
  },

  /** Reads the exact tenant's original Store policy, or its independent Staged placement. */
  read: async function (tenant, placement) {
    const identity = this.policyCode(placement), row = await this.readRecord(tenant, identity);
    if (placement && !equal(placement, this.publicationPlacement())) this.fail();
    if (!row) return null;
    if (placement ? !equal(row.placement, placement) : row.placement != null) this.fail();
    const stores = placement ? this.publicationEntries(row.stores) : this.entries(row.stores);
    return { code: identity, tenant, active: true, stores: Object.values(stores), source: structuredClone(row.source),
      ...(placement ? { placement } : {}) };
  },

  /** Validates a reviewed terms addition against the exact original Store membership. */
  negotiationEntries: function (entries, base) {
    if (!Array.isArray(entries) || !entries.length || entries.length > base.stores.length) this.fail();
    const admitted = new Map(base.stores.map(store => [store.storeCode, store]));
    const seen = new Set();
    for (const entry of entries) {
      const store = admitted.get(entry?.storeCode);
      if (!entry || Object.keys(entry).sort().join(",") !== "negotiation,storeCode" ||
          !store || store.negotiation !== undefined || seen.has(entry.storeCode)) this.fail();
      this.negotiationTerms(entry.negotiation);
      seen.add(entry.storeCode);
    }
    return structuredClone(entries);
  },

  /** The append-only terms decision is usable only alongside its exact still-current original. */
  readNegotiation: async function (tenant, original) {
    const row = await this.readRecord(tenant, negotiationCode);
    if (!row) return null;
    if (row.placement != null || !original || row.baseChecksum !== original.source.checksum) this.fail();
    const stores = this.negotiationEntries(row.stores, original);
    return { code: negotiationCode, tenant, active: true, baseChecksum: row.baseChecksum, stores, source: structuredClone(row.source) };
  },

  /** Returns owner decisions when adopted, keeping legacy scope until exact adoption. @param {Object} request Admitted tenant context. @returns {Promise<Object>} Store map. */
  stores: async function (request) {
    const original = await this.originalStores(request);
    if (!SERVICE.DefaultBiddingStoreSelectionService && !(typeof NODICS !== 'undefined' &&
        NODICS.getModule?.('bidding')?.rawSchema?.biddingStoreSelection)) return original;
    const current = await selections.load(request.tenant, 'bids', original);
    if (!current.revision) return original;
    if (CONFIG.get('runtimeRole').publication === 'STAGED') return this.publicationEntries(current.entries);
    const stores = this.entries(current.entries);
    for (const entry of Object.values(stores)) decisions.add(entry);
    return stores;
  },

  /** Read immutable predecessor terms separately from any later administrator change. */
  originalStores: async function (request) {
    const publication = CONFIG.get("runtimeRole")?.publication;
    if (publication === "OPERATIONAL" || publication === "STAGED") {
      const placement = publication === "STAGED" ? this.publicationPlacement() : undefined;
      const retained = await this.read(request.tenant, placement);
      if (retained) {
        if (placement) return this.publicationEntries(retained.stores);
        const stores = this.entries(retained.stores);
        const addition = retained.source && await this.readNegotiation(request.tenant, retained);
        for (const entry of addition?.stores || []) stores[entry.storeCode].negotiation = entry.negotiation;
        for (const entry of Object.values(stores)) decisions.add(entry);
        return stores;
      }
    }
    return CONFIG.get("bidding", request.tenant)?.stores || {};
  },

  /** Recheck Store placement, tax qualification and independent negotiation terms for a single Store. */
  reviewStore: async function (request) {
    const scope = this.reviewScope(request);
    const staged = !!scope.placement;
    const input = review.input(request, ['storeCode', 'currency', ...(staged ? [] :
      ['taxRootCode', 'allowOwnerReference', 'policyVersion', 'maximumAmount', 'amountScale'])]);
    const { storeCode, currency, taxRootCode, policyVersion, maximumAmount, amountScale } = input;
    if (!this.identifier(storeCode)) this.fail();
    const check = () => {
      if (!equal(scope, this.reviewScope(request)) || !equal(input, request.httpRequest?.body)) this.fail();
    };
    const original = await this.originalStores(request);
    const current = await selections.load(scope.tenant, 'bids', original);
    const entries = current.revision ? current.entries : Object.values(original);
    const existing = entries.find(row => row.storeCode === storeCode);
    const next = entries.filter(row => row.storeCode !== storeCode);
    let store, entry, jurisdiction;
    if (input.action === 'enable') {
      store = await storeSelection.resolve(request, storeCode, check);
      if (existing && existing.enterpriseCode !== store.enterpriseCode) this.fail();
      entry = { storeCode, currency, enterpriseCode: store.enterpriseCode, ...(existing?.locale && { locale: existing.locale }) };
      if (!staged) {
        entry.allowOwnerReference = input.allowOwnerReference === true;
        entry.taxRootCode = taxRootCode;
        entry.orderCodePrefix = existing?.orderCodePrefix ?? CONFIG.get('bidding', scope.tenant)?.orderCodePrefix;
        if (policyVersion || maximumAmount || amountScale) {
          if (typeof amountScale !== 'string' || !/^(0|[1-9][0-9]?)$/.test(amountScale)) this.fail();
          entry.negotiation = this.negotiationTerms({ policyVersion, amountScale: Number(amountScale), maximumAmount });
          if (existing?.negotiation?.policyVersion === policyVersion && !equal(existing.negotiation, entry.negotiation)) this.fail();
        }
        this.entries([entry]);
        jurisdiction = await this.jurisdiction(scope.tenant, entry);
      }
      next.push(entry);
    }
    if (staged) this.publicationEntries(next);
    else this.entries(next);
    check();
    const describe = row => row ? [row.enterpriseCode, row.currency, row.taxRootCode, row.allowOwnerReference ?
      'Owner reference permitted' : '', row.negotiation?.policyVersion, row.negotiation?.maximumAmount,
      row.negotiation && ('Decimals ' + row.negotiation.amountScale)].filter(Boolean).join(' · ') : 'None';
    const view = review.check(request, 'bids', input, { current, store, next, jurisdiction },
      { Store: storeCode, Current: describe(existing), ...(input.action !== 'inspect' && { Proposed: describe(entry) }) },
      input.action === 'enable' ? !equal(existing, entry) : !!existing);
    if (view) return view;
    if (!equal(original, await this.originalStores(request)) ||
        store && !equal(store, await storeSelection.resolve(request, storeCode, check)) ||
        entry && !staged && jurisdiction !== await this.jurisdiction(scope.tenant, entry)) this.fail();
    return selections.save(current, original, next, scope.auth.loginId, input.action + ' bids ' + storeCode, check);
  },

  /** Gets a selected Store without accepting prototype or missing selectors. @param {Object} request Admitted tenant context. @param {string} storeCode Exact Store. @returns {Promise<Object|undefined>} Store policy. */
  selected: async function (request, storeCode) {
    if (!this.identifier(storeCode)) return undefined;
    const stores = await this.stores(request);
    if (!Object.hasOwn(stores, storeCode)) return undefined;
    const store = stores[storeCode];
    if (this.isGoverned(store)) await this.requireStore(request.tenant, store);
    return store;
  },

  /** Distinguishes durable policy evidence from compatibility values. @param {Object} entry Exact decision. @returns {boolean} Whether the owner projected it. */
  isGoverned: function (entry) { return decisions.has(entry); },

  /** Projects the exact governed Store's public checkout terms for an admitted runtime reader. */
  publicTerms: async function (request) {
    const auth = SERVICE.DefaultServiceTokenService.requireRuntimePrincipal(request, "bidding");
    const payload = request.httpRequest?.body ?? request.payload;
    if (auth.principalType !== "service" || auth.tenant !== request.tenant ||
        !Array.isArray(auth.permissions) ||
        !auth.permissions.includes(serviceRoutePermission(publicRoute, CONFIG.get('authSecurity')?.internalToken?.routePermission)) || auth.isSystem ||
        (auth.enterpriseCode !== undefined && auth.enterpriseCode !== auth.entCode) ||
        !payload || Object.keys(payload).join(",") !== "storeCode") this.fail();
    return this.customerTerms(request.tenant, payload.storeCode);
  },

  /** Reads current customer checkout terms under the local Bidding owner. */
  customerTerms: async function (tenant, storeCode) {
    if (!this.identifier(tenant) || !this.identifier(storeCode) ||
        CONFIG.get("runtimeRole")?.publication !== "OPERATIONAL" ||
        SERVICE.DefaultModuleService?.isLocalModuleActive?.("bidding") !== true) this.fail();
    const entry = (await this.stores({ tenant }))[storeCode];
    if (!this.isGoverned(entry)) this.fail();
    const jurisdiction = await this.jurisdiction(tenant, entry);
    return { tenant, storeCode: entry.storeCode, currency: entry.currency, jurisdiction };
  },

  /** Rechecks the Store owner and expected merchant. @param {string} tenant Trusted tenant. @param {Object} entry Exact approved decision. @returns {Promise<void>} Completes only for active Store. */
  requireStore: async function (tenant, entry) {
    const owner = SERVICE.DefaultStoreContextService;
    if (SERVICE.DefaultModuleService?.isLocalModuleActive?.("store") !== true ||
        typeof owner?.resolveMerchantStore !== "function") this.fail();
    const store = await owner.resolveMerchantStore({ tenant, storeCode: entry.storeCode, authData: this.persistenceAuth() }, entry.enterpriseCode);
    if (store?.code !== entry.storeCode || store.enterpriseCode !== entry.enterpriseCode ||
        !Number.isSafeInteger(store.revision) || store.revision < 1) this.fail();
  },

  /** Returns only the approved active Tax root's jurisdiction for the exact Store. @param {string} tenant Trusted tenant. @param {Object} entry Exact approved decision. @returns {Promise<string>} Owner-derived jurisdiction. */
  jurisdiction: async function (tenant, entry) {
    await this.requireStore(tenant, entry);
    const owner = SERVICE.DefaultTaxPublicationService;
    if (typeof owner?.readConfigured !== "function") this.fail();
    const records = await owner.readConfigured({ tenant, storeCode: entry.storeCode,
      enterpriseCode: entry.enterpriseCode, authData: this.persistenceAuth() });
    if (!Array.isArray(records)) this.fail();
    const matches = records.filter(item => item.schema === "taxPolicy" && item.policy?.code === entry.taxRootCode);
    const policy = matches.length === 1 && matches[0].policy;
    if (!policy || policy.tenant !== tenant || policy.enterpriseCode !== entry.enterpriseCode ||
        policy.active !== true || policy.status !== "ACTIVE" || !this.identifier(policy.jurisdiction)) this.fail();
    if (records.filter(item => item.schema === "taxPolicy" && item.policy?.status === "ACTIVE" &&
      item.policy.jurisdiction === policy.jurisdiction).length !== 1) this.fail();
    return policy.jurisdiction;
  },

  /** First adoption preserves the existing exact Store selection and negotiation identities. @param {Array} entries Reviewed decisions. @returns {Object} Detached compatibility inputs. */
  migration: function (entries, tenant) {
    const bidding = CONFIG.get("bidding", tenant) || {};
    const legacy = bidding.stores || {};
    const carts = CONFIG.get("checkoutCore", tenant)?.auction?.cartContexts || {};
    const names = Object.keys(legacy);
    if (names.length && (!equal(names.sort(), entries.map(entry => entry.storeCode).sort()) || entries.some(entry => {
      const old = legacy[entry.storeCode];
      return !old || old.enterpriseCode !== entry.enterpriseCode || old.currency !== entry.currency ||
        (old.orderCodePrefix || bidding.orderCodePrefix) !== entry.orderCodePrefix ||
        (old.allowOwnerReference === true) !== entry.allowOwnerReference ||
        (old.locale || bidding.locale) !== (entry.locale || bidding.locale);
    }))) this.fail();
    return structuredClone({ legacy, carts, locale: bidding.locale, orderCodePrefix: bidding.orderCodePrefix });
  },

  /** Preserves Staged admission and exact offer terms while rejecting Operational-only fallback. */
  publicationMigration: function (entries, tenant) {
    const bidding = CONFIG.get("bidding", tenant) || {};
    const legacy = bidding.stores || {};
    const names = Object.keys(legacy).sort();
    if (names.length && (!equal(names, entries.map(entry => entry.storeCode).sort()) || entries.some(entry => {
      const old = legacy[entry.storeCode];
      return !old || !Object.keys(old).every(key => ["currency", "enterpriseCode", "locale", "allowOwnerReference"].includes(key)) ||
        old.enterpriseCode !== entry.enterpriseCode || old.currency !== entry.currency ||
        (old.locale || bidding.locale) !== (entry.locale || bidding.locale) ||
        old.allowOwnerReference === true;
    }))) this.fail();
    return structuredClone({ legacy, locale: bidding.locale });
  },

  /** Requires the original signed operator and both existing permissions. @param {Object} request Installer context. @returns {Object} Active receiver and auth snapshot. */
  scope: function (request) {
    const security = SERVICE.DefaultSecuredRequestPipelineService;
    if (!security.isPermissionGranted("import.sample.run", security.getGrantedPermissions(request), {})) this.fail();
    return this.reviewScope(request);
  },

  /** Store terms use the signed Platform administrator and Bidding permission on the current receiver. */
  reviewScope: function (request) {
    const auth = request.authData, role = CONFIG.get("runtimeRole");
    const security = SERVICE.DefaultSecuredRequestPipelineService;
    if (auth?.principalType !== "human" || auth.tokenType !== "access" || auth.isSystem || auth.runtimeScope ||
        !this.identifier(auth.principalId || auth.loginId || auth.code) || !this.identifier(request.tenant) ||
        !this.identifier(auth.enterpriseCode || auth.entCode) || auth.tenant !== request.tenant ||
        [auth.tenantCode, request.tenantCode].some(value => value !== undefined && value !== auth.tenant) ||
        [auth.enterpriseCode, auth.entCode, request.enterpriseCode, request.entCode].some(value =>
          value !== undefined && value !== (auth.enterpriseCode || auth.entCode)) ||
        !["OPERATIONAL", "STAGED"].includes(role?.publication) || !this.identifier(role.code) ||
        SERVICE.DefaultModuleService?.isLocalModuleActive?.("bidding") !== true ||
        auth.accessRestriction !== undefined || auth.apiKeyScopes !== undefined) this.fail();
    const access = security?.getAuthorizationView?.(request);
    if (!access?.platform || !security.isPermissionGranted("commerce.bid.manage", access.permissions, {})) this.fail();
    return { tenant: request.tenant, role: role.code, auth: structuredClone(auth),
      ...(role.publication === "STAGED" ? { placement: this.publicationPlacement() } : {}) };
  },

  /** Requalifies immutable release bytes and every exact Store/Tax selection. @param {Object} request Installer context. @returns {Promise<Object>} Model and retained state. */
  prepare: async function (request) {
    const scope = this.scope(request), contribution = structuredClone(request.contribution);
    if (contribution?.installer !== installer || contribution.owningDomain !== "bidding" ||
        contribution.dataType !== "sample" || contribution.selectionPolicy !== "EXPLICIT" ||
        contribution.lifecycle !== "REFERENCE" || contribution.destinationRole !== scope.role ||
        !this.identifier(contribution.moduleName) || !/^\d+\.\d+\.\d+$/.test(contribution.version || "") ||
        !/^[a-f0-9]{64}$/.test(contribution.checksum || "") ||
        !/^[A-Za-z0-9_.-]+:[A-Za-z0-9_.-]+$/.test(contribution.releaseCode || "") ||
        !contribution.releaseCode.startsWith(contribution.moduleName + ":")) this.fail();
    const { placement } = scope;
    const data = await SERVICE.DefaultDataReleaseService.readContributionPayload(contribution, installer,
      placement ? "auctionPublicationStorePolicy.json" : "auctionStorePolicy.json");
    const source = Object.fromEntries(["moduleName", "releaseCode", "version", "checksum"].map(key => [key, contribution[key]]));
    if (!placement && data?.contractVersion === 2) {
      if (Object.keys(data).sort().join(",") !== "baseChecksum,contractVersion,stores,tenant" ||
          data.tenant !== scope.tenant || !/^[a-f0-9]{64}$/.test(data.baseChecksum || "")) this.fail();
      const original = await this.read(scope.tenant);
      if (!original || original.source.checksum !== data.baseChecksum) this.fail();
      const model = {
        code: negotiationCode, tenant: scope.tenant, active: true, baseChecksum: data.baseChecksum,
        stores: this.negotiationEntries(data.stores, original), source,
      };
      const check = () => {
        if (!equal(scope, this.scope(request)) || !equal(contribution, request.contribution)) this.fail();
      };
      const retained = await this.readNegotiation(scope.tenant, original);
      if (retained && !equal(retained, model)) this.fail();
      if (!retained) {
        for (const { storeCode } of model.stores) {
          await this.requireStore(scope.tenant, original.stores.find(store => store.storeCode === storeCode));
          check();
        }
        if (!equal(original, await this.read(scope.tenant))) this.fail();
      }
      check();
      return { model, retained, check };
    }
    const portable = Boolean(placement) && data?.contractVersion === 3;
    const checkPlacement = () => {
      if (portable && SERVICE.DefaultRuntimeReceiverApprovalService?.matchesDeploymentReceiver?.(
        contribution.destinationRole, ["bidding"], {
          project: placement.projectCode, environment: placement.environmentCode, server: placement.serverCode,
        }) !== true) this.fail();
    };
    if (!data || Object.keys(data).sort().join(",") !==
        (placement && !portable ? "contractVersion,placement,stores,tenant" : "contractVersion,stores,tenant") ||
        (!portable && (data.contractVersion !== 1 || !equal(data.placement, placement))) ||
        data.tenant !== scope.tenant) this.fail();
    checkPlacement();
    const model = {
      code: this.policyCode(placement),
      tenant: scope.tenant, active: true,
      stores: Object.values(placement ? this.publicationEntries(data.stores) : this.entries(data.stores)),
      source,
      ...(placement ? { placement } : {}),
    };
    let publicationMigration;
    const check = () => {
      if (!equal(scope, this.scope(request)) || !equal(contribution, request.contribution)) this.fail();
      checkPlacement();
      if (publicationMigration && !equal(publicationMigration, this.publicationMigration(model.stores, scope.tenant))) this.fail();
    };
    check();
    const retained = await this.read(scope.tenant, placement);
    if (retained && !equal(retained, model)) this.fail();
    let migration;
    if (!retained && placement) {
      publicationMigration = this.publicationMigration(model.stores, scope.tenant);
    } else if (!retained) {
      migration = this.migration(model.stores, scope.tenant);
      for (const entry of model.stores) {
        const jurisdiction = await this.jurisdiction(scope.tenant, entry);
        const previous = migration.carts[entry.storeCode];
        if (previous !== undefined && (!previous || jurisdiction !== previous.jurisdiction ||
            (previous.tenant !== undefined && previous.tenant !== scope.tenant) ||
            (previous.enterpriseCode !== undefined && previous.enterpriseCode !== entry.enterpriseCode) ||
            (previous.currency !== undefined && previous.currency !== entry.currency))) this.fail();
      }
      if (!equal(migration, this.migration(model.stores, scope.tenant))) this.fail();
    }
    check();
    return { model, retained, check };
  },

  /** Checks one reviewed contribution without writing. @param {Object} request Installer context. @returns {Promise<Object>} Readiness with exact retained status. */
  preflightContribution: async function (request) {
    const { retained } = await this.prepare(request);
    return { ready: true, data: { status: retained ? "CURRENT" : "READY" } };
  },

  /** Creates one policy and requires durable exact readback. @param {Object} request Installer context. @returns {Promise<Object>} Replay-safe status. */
  installContribution: async function (request) {
    const { model, retained, check } = await this.prepare(request);
    check();
    if (retained) return { data: { status: "CURRENT" } };
    const input = { tenant: model.tenant, authData: this.persistenceAuth(), model: structuredClone(model),
      options: { recursive: false, insertOnly: true } };
    writes.set(input, { model, check, authData: structuredClone(input.authData) });
    try {
      const inserted = UTILS.confirmedGeneratedInsertRow(await SERVICE.DefaultBiddingAuctionStorePolicyService.save(input));
      if (!inserted || Object.keys(model).some(key => !equal(inserted[key], model[key]))) this.fail();
    } finally { writes.delete(input); }
    const saved = model.code === negotiationCode
      ? await this.readNegotiation(model.tenant, await this.read(model.tenant))
      : await this.read(model.tenant, model.placement);
    check();
    if (!equal(saved, model)) this.fail();
    return { data: { status: "INSTALLED" } };
  },

  /** Fences generated persistence to the exact installer object. @param {Object} request Generated write. @returns {boolean} True after exact private admission. */
  guardSave: function (request) {
    const evidence = writes.get(request);
    if (!evidence) this.fail();
    const { model, authData, check } = evidence;
    check();
    if (request.tenant !== model.tenant || !equal(request.authData, authData) || request.options?.insertOnly !== true || !request.model ||
        !equal(model, Object.fromEntries(Object.keys(model).map(key => [key, request.model[key]])))) this.fail();
    return true;
  },
};
