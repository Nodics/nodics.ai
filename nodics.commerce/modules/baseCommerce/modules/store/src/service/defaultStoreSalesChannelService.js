/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";

const { createHash } = require("node:crypto");
const { isDeepStrictEqual } = require("node:util");

const readPermission = "commerce.store.read";
const managePermission = "commerce.salesChannel.manage";
const channelTypes = Object.freeze({ WEB: "Website", MOBILE: "Mobile", MARKETPLACE: "Marketplace", POS: "Point of sale" });
const presentation = Object.freeze({
  title: "Sales Channels",
  description: "Choose where customers can order from your stores.",
  empty: "There are no sales channels for this selection.",
  storesLabel: "Store",
  allStoresLabel: "All stores",
  applicationsLabel: "Application",
  manualChannelLabel: "No application",
  channelNameLabel: "Channel name",
  channelCodeLabel: "Channel",
  applicationUnavailable: "Application unavailable",
  checkoutDefaultLabel: "Use for web checkout",
  checkoutDefaultConflict: "Another channel is already selected for web checkout at this store.",
  channelTypeLabel: "Channel type",
  channelsLabel: "Sales channels",
  addChannel: "Add channel",
  editChannel: "Edit channel",
  assignChannel: "Assign application and channel",
  assignChannelConfirmation: "This keeps the current store and channel settings.",
  enableChannel: "Enable channel",
  disableChannel: "Disable channel",
  cancel: "Cancel",
  save: "Save changes",
  enableConfirmation: "Allow new purchases through this channel?",
  disableConfirmation: "Pause new purchases through this channel? Existing orders keep their original channel.",
  readOnly: "You can view channels. A channel manager can make changes.",
  active: "Active",
  inactive: "Inactive",
  channelTypes,
});

/** @module store/service/defaultStoreSalesChannelService @description Manages the original Store SalesChannel records and resolves verified checkout context. @layer service @owner store @override Deployment candidates never activate or authorize channels. */
module.exports = {
  /** Refuses with an owner-safe error. */
  fail: function (message = "Sales channel is unavailable", code = "ERR_AUTH_00003") {
    throw new CLASSES.NodicsError(code, message);
  },

  /** Validates an exact stored identifier. */
  identifier: function (value) {
    return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(value);
  },

  /** Validates only ordinary data objects and known fields. */
  object: function (value, fields) {
    return value && Object.getPrototypeOf(value) === Object.prototype &&
      Object.keys(value).every(key => fields.includes(key));
  },

  /** Validates a plain display label. */
  label: function (value, maximum = 120) {
    return typeof value === "string" && value.trim() === value && value.length > 0 &&
      value.length <= maximum && !/[\u0000-\u001f\u007f]/.test(value);
  },

  /** Verifies the current process owns the live Store collection. */
  assertOwner: function () {
    if (CONFIG.get("runtimeRole")?.publication !== "OPERATIONAL" ||
      SERVICE.DefaultModuleService?.isLocalModuleActive?.("store") !== true) this.fail();
  },

  /** Recognizes only a bounded reference to a module's declared channel source. */
  sourceReference: function (reference) {
    return this.object(reference, ["applicationCode", "moduleName", "code"]) &&
      this.identifier(reference.applicationCode) && this.identifier(reference.moduleName) && this.identifier(reference.code);
  },

  /** Resolves approved application candidates from the same active deployment and owner metadata. */
  discoverSources: function () {
    this.assertOwner();
    return this.applicationSources();
  },

  /** Read only active application metadata. This grants no Store access or channel membership. */
  applicationSources: function () {
    const publication = "OPERATIONAL";
    const deployment = SERVICE.DefaultDeploymentModuleOwnershipService;
    if (typeof deployment?.selectedModuleMetadata !== "function" ||
      typeof deployment?.runtimeTopology !== "function" ||
      typeof deployment?.readSelectedModuleProperty !== "function") this.fail();
    const metadata = key => deployment.selectedModuleMetadata(key, publication);
    const resolveConfigurationModule = name => typeof NODICS === "undefined"
      ? name : NODICS.resolveConfigurationModuleName?.(name) ?? name;
    const resolveExtension = selector => {
      if (typeof selector === "string") return resolveConfigurationModule(selector);
      if (typeof NODICS === "undefined" || typeof NODICS.resolveModuleExtension !== "function") this.fail();
      return NODICS.resolveModuleExtension(selector);
    };
    const labels = new Map(metadata("displayName").map(({ moduleName, value }) => [moduleName, value]));
    const extensions = new Map(metadata("extends").map(({ moduleName, value }) => [moduleName, value]));
    const sourceCatalog = new Map(metadata("salesChannelSources").map(({ moduleName, value }) =>
      [moduleName, this.validateSourceMetadata(moduleName, value)]));
    const placements = deployment.runtimeTopology().filter(runtime => runtime.runtimeRole?.publication === publication);
    const applications = new Set(), candidates = [];
    for (const { moduleName, value } of metadata("salesChannelApplication")) {
      const paths = ["applicationCodePath", "applicationProfilePath"];
      if (!this.identifier(moduleName) || !this.object(value, ["sourceModule", ...paths]) ||
        !this.identifier(value.sourceModule) || paths.filter(key => Object.hasOwn(value, key)).length > 1) this.fail();
      const path = value.applicationCodePath ?? value.applicationProfilePath;
      const fromRecipe = !paths.some(key => Object.hasOwn(value, key));
      if (!fromRecipe && (typeof path !== "string" || path.length > 192 ||
        !/^[A-Za-z][A-Za-z0-9_-]*(?:\.[A-Za-z][A-Za-z0-9_-]*)+$/.test(path))) this.fail();
      const sourceModule = resolveConfigurationModule(value.sourceModule);
      const ownExtensions = extensions.get(moduleName);
      if (ownExtensions !== undefined && (!Array.isArray(ownExtensions) ||
        !ownExtensions.map(resolveExtension).includes(sourceModule))) this.fail();
      const sources = sourceCatalog.get(sourceModule);
      const local = (runtime, name) => runtime.modules.includes(name) && !runtime.remoteModules.includes(name);
      const colocated = placements.some(runtime => local(runtime, moduleName) && local(runtime, sourceModule));
      const adoptedAcrossRuntimes = ownExtensions !== undefined &&
        placements.some(runtime => local(runtime, moduleName)) && placements.some(runtime => local(runtime, sourceModule));
      if (!sources || !(colocated || adoptedAcrossRuntimes)) continue;
      const read = (selectedPath, options) => deployment.readSelectedModuleProperty(moduleName, selectedPath, publication, options);
      const identity = fromRecipe
        ? SERVICE.DefaultDataReleaseService?.selectedStorefrontProfiles(moduleName,
          read("backofficeApplicationInitialization.profiles", { optionalProperty: true })) : read(path);
      if (fromRecipe && identity && Object.keys(identity).length === 0) continue;
      const keys = (fromRecipe || value.applicationProfilePath !== undefined) && this.object(identity, Object.keys(identity || {}))
        ? Object.keys(identity) : [];
      const applicationCode = value.applicationCodePath !== undefined ? identity : keys.length === 1 ? keys[0] : undefined;
      const customLabel = value.applicationCodePath !== undefined && path.endsWith(".code")
        ? read(path.slice(0, -4) + "displayName", { optionalProperty: true }) : undefined;
      const applicationDisplayName = customLabel ?? labels.get(moduleName);
      if (!this.identifier(applicationCode) || !this.label(applicationDisplayName) || applications.has(applicationCode) ||
        candidates.length + sources.length > 1000) this.fail();
      applications.add(applicationCode);
      for (const source of sources) {
        candidates.push({ ...source, applicationCode, applicationDisplayName, moduleName: sourceModule });
      }
    }
    return candidates.sort((a, b) => a.applicationCode.localeCompare(b.applicationCode) || a.channelCode.localeCompare(b.channelCode));
  },

  /** Validates the owner's original ingress and channel declarations. */
  validateSourceMetadata: function (moduleName, sources) {
    if (!this.identifier(moduleName) || !Array.isArray(sources) || !sources.length || sources.length > 32) this.fail();
    const roles = new Set(), channels = new Set();
    for (const source of sources) {
      if (!this.object(source, ["code", "displayName", "channelCode", "channelType", "verification"]) ||
        !this.identifier(source.code) || !this.identifier(source.channelCode) || !this.label(source.displayName) ||
        source.channelType !== undefined && !Object.hasOwn(channelTypes, source.channelType) ||
        roles.has(source.code) || channels.has(source.channelCode)) this.fail();
      roles.add(source.code);
      channels.add(source.channelCode);
      if (Object.hasOwn(source, "verification")) this.validateVerifier(source.verification);
    }
    return sources;
  },

  /** Admits only an explicit protected proof header and a bounded owning service/API pointer. */
  validateVerifier: function (verification) {
    if (!this.object(verification, ["header", "path", "serviceName", "operationName"]) ||
      typeof verification.header !== "string" ||
      !/^x-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(verification.header) || verification.header.length > 96 ||
      /^x-(?:authorization|cookie|host|origin|forwarded)(?:-|$)/.test(verification.header) ||
      typeof verification.serviceName !== "string" || !/^Default[A-Z][A-Za-z0-9]{1,95}Service$/.test(verification.serviceName) ||
      typeof verification.operationName !== "string" || !/^[a-z][A-Za-z0-9]{1,95}$/.test(verification.operationName) ||
      typeof verification.path !== "string" || verification.path.length > 192 ||
      !/^\/(?:[a-z][a-z0-9-]*\/)*[a-z][a-z0-9-]*$/.test(verification.path)) this.fail();
  },

  /** Returns an exact declaration for the Core ingress verifier. */
  ownsSource: function (reference, candidates = this.discoverSources()) {
    if (!this.sourceReference(reference)) this.fail();
    return candidates.find(candidate => candidate.applicationCode === reference.applicationCode &&
      candidate.moduleName === reference.moduleName && candidate.code === reference.code);
  },

  /** Resolves the single deployed application and business channel selection. */
  candidate: function (applicationCode, channelCode, candidates) {
    return candidates.find(candidate => candidate.applicationCode === applicationCode && candidate.channelCode === channelCode);
  },

  /** Returns only the ingress identity, without exposing its verifier. */
  sourceFor: function (candidate) {
    return { applicationCode: candidate.applicationCode, moduleName: candidate.moduleName, code: candidate.code };
  },

  /** Derives management scope from the original signed operator and current route permission. */
  operator: function (request, permission) {
    this.assertOwner();
    const auth = request.authData || {};
    const security = SERVICE.DefaultSecuredRequestPipelineService;
    const enterpriseCode = auth.entCode || auth.enterpriseCode;
    if (auth.principalType !== "human" || auth.tokenType !== "access" || auth.isSystem || auth.runtimeScope ||
      !this.identifier(auth.tenant) || !this.identifier(enterpriseCode) || auth.tenant !== request.tenant ||
      !this.identifier(auth.principalId || auth.code || auth.loginId) ||
      [auth.tenantCode, request.tenantCode].some(value => value !== undefined && value !== auth.tenant) ||
      [auth.entCode, auth.enterpriseCode, request.entCode, request.enterpriseCode].some(value => value !== undefined && value !== enterpriseCode) ||
      typeof security?.getAuthorizationView !== "function") this.fail();
    const { permissions, platform } = security.getAuthorizationView(request);
    if (!platform && !security.isPermissionGranted(permission, permissions, {})) this.fail();
    return {
      tenant: auth.tenant,
      enterpriseCode,
      platform,
      canManage: platform || security.isPermissionGranted(managePermission, permissions, {}),
      auth: structuredClone(auth),
      permissions: structuredClone(permissions),
    };
  },

  /** Rechecks the unchanged permission, identity and deployment after asynchronous work. */
  assertOperator: function (request, permission, previous) {
    if (!isDeepStrictEqual(this.operator(request, permission), previous)) this.fail();
  },

  /** Returns private bounded generated persistence input. */
  storage: function (tenant, query, limit = 2) {
    return {
      tenant,
      authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
      query: { tenant, ...query },
      options: { recursive: false, skipItemCache: true },
      searchOptions: { pageSize: limit, limit, pageNumber: 1 },
    };
  },

  /** Confirms the generated query envelope and exact tenant. */
  rows: async function (service, tenant, query, maximum) {
    const response = await service.get(this.storage(tenant, structuredClone(query), maximum + 1));
    const rows = response?.result;
    if (!UTILS.isCompleteGeneratedFind(response, maximum) || response.count !== rows.length ||
      rows.some(row => !this.identifier(row.code) || row.tenant !== tenant)) this.fail();
    return rows;
  },

  /** Reads the original Store under the admitted merchant or human scope. */
  store: async function (scope, code) {
    const [store] = await this.rows(SERVICE.DefaultStoreService, scope.tenant, { code }, 1);
    if (!store || store.code !== code || store.status !== "ACTIVE" || store.active === false ||
      !this.label(store.name, 256) || !this.identifier(this.storeEnterprise(store)) ||
      !scope.platform && this.storeEnterprise(store) !== scope.enterpriseCode) this.fail();
    return store;
  },

  /** Uses the Store owner's existing merchant reference shape. */
  storeEnterprise: function (store) {
    const ref = store.enterpriseRef;
    if (typeof ref === "string") return ref;
    if (ref && (ref.moduleName || ref.module || "profile") === "profile" &&
      (ref.schemaName || ref.schema || "enterprise") === "enterprise") return ref.code;
  },

  /** Reads one original row, retaining absent historical application and channel information. */
  project: function (row) {
    const managed = row.applicationCode !== undefined || row.channelCode !== undefined || row.sourceRef !== undefined;
    if (!this.identifier(row.storeCode) || !this.label(row.name) ||
      row.channelType !== undefined && !Object.hasOwn(channelTypes, row.channelType) ||
      !["ACTIVE", "INACTIVE"].includes(row.status) || !Number.isSafeInteger(row.revision) || row.revision < 0 ||
      managed && (!this.identifier(row.applicationCode) || !this.identifier(row.channelCode) ||
        row.sourceRef !== undefined && (!this.sourceReference(row.sourceRef) ||
          row.sourceRef.applicationCode !== row.applicationCode)) ||
      row.defaultForCheckout !== undefined && typeof row.defaultForCheckout !== "boolean") this.fail();
    return {
      code: row.code,
      name: row.name,
      storeCode: row.storeCode,
      status: row.active === false ? "INACTIVE" : row.status,
      revision: row.revision,
      ...(managed && { applicationCode: row.applicationCode, channelCode: row.channelCode }),
      ...(row.channelType !== undefined && { channelType: row.channelType }),
      ...(row.sourceRef !== undefined && { sourceRef: structuredClone(row.sourceRef) }),
      ...(row.defaultForCheckout !== undefined && { defaultForCheckout: row.defaultForCheckout }),
    };
  },

  /** Reads certified existing channels for exactly one Store. */
  storeChannels: async function (tenant, storeCode) {
    const rows = await this.rows(SERVICE.DefaultSalesChannelService, tenant, { storeCode }, 1000);
    if (rows.some(row => row.storeCode !== storeCode)) this.fail();
    return rows.map(row => this.project(row));
  },

  /** Supplies scoped Stores, recorded channels and deployed application choices. */
  list: async function (request) {
    const scope = this.operator(request, readPermission);
    const query = { status: "ACTIVE", ...(scope.platform ? {} : {
      $or: [{ "enterpriseRef.code": scope.enterpriseCode }, { enterpriseRef: scope.enterpriseCode }],
    }) };
    const stores = await this.rows(SERVICE.DefaultStoreService, scope.tenant, query, 1000);
    if (stores.some(store => store.status !== "ACTIVE" || !this.label(store.name, 256) ||
      !this.identifier(this.storeEnterprise(store)) || !scope.platform && this.storeEnterprise(store) !== scope.enterpriseCode)) this.fail();
    const activeStores = stores.filter(store => store.active !== false);
    const storeCodes = new Set(activeStores.map(store => store.code));
    const rows = storeCodes.size ? await this.rows(SERVICE.DefaultSalesChannelService, scope.tenant,
      { storeCode: { $in: [...storeCodes] } }, 1000) : [];
    if (rows.some(row => !storeCodes.has(row.storeCode))) this.fail();
    this.assertOperator(request, readPermission, scope);
    const candidates = this.discoverSources();
    const applications = new Map(candidates.map(source => [source.applicationCode, {
      code: source.applicationCode, displayName: source.applicationDisplayName, available: true,
    }]));
    const channels = rows.map(row => this.operatorChannel(this.project(row), candidates));
    for (const { applicationCode } of channels) {
      if (applicationCode !== undefined && !applications.has(applicationCode)) {
        applications.set(applicationCode, { code: applicationCode, displayName: applicationCode, available: false });
      }
    }
    return {
      stores: activeStores.map(({ code, name }) => ({ code, name })),
      channels,
      applications: [...applications.values()],
      candidates: candidates.map(source => ({ applicationCode: source.applicationCode,
        channelCode: source.channelCode, displayName: source.displayName,
        ...(source.channelType !== undefined && { channelType: source.channelType }),
        canBeCheckoutDefault: this.webSource(source) })),
      canManage: scope.canManage,
      presentation,
    };
  },

  /** Identifies an ordinary checkout entry without relying on requester data. */
  webSource: function (candidate) {
    return candidate?.channelCode === "WEB" && !candidate.verification;
  },

  /** Resolves a retained association against the exact deployed application and channel. */
  retainedCandidate: function (channel, candidates) {
    const candidate = this.candidate(channel.applicationCode, channel.channelCode, candidates);
    if (candidate && (!channel.sourceRef || isDeepStrictEqual(channel.sourceRef, this.sourceFor(candidate)))) return candidate;
  },

  /** Resolves whether an existing channel can be selected for ordinary checkout. */
  isWebChannel: function (channel, candidates) {
    return channel.applicationCode
      ? this.webSource(this.retainedCandidate(channel, candidates))
      : channel.channelType === "WEB";
  },

  /** Adds the current web-default affordance and hides the internal ingress reference. */
  operatorChannel: function ({ sourceRef, ...channel }, candidates = this.discoverSources()) {
    return { ...channel, canBeCheckoutDefault: this.isWebChannel({ ...channel, sourceRef }, candidates) };
  },

  /** Saves under generated managed concurrency, then verifies the current stored result. */
  save: async function (request, scope, model, expectedRevision) {
    this.assertOperator(request, managePermission, scope);
    const original = structuredClone(model);
    // Omit the initial revision so nDatabase refuses a concurrent create, including a historical revision zero.
    const input = this.storage(scope.tenant, { code: original.code, ...(expectedRevision !== undefined && { revision: expectedRevision }) });
    input.model = structuredClone(original);
    const response = await SERVICE.DefaultSalesChannelService.save(input);
    const saved = UTILS.confirmedGeneratedInsertRow(response);
    if (!saved || saved.tenant !== scope.tenant || !Number.isSafeInteger(saved.revision) ||
      (expectedRevision === undefined ? saved.revision !== 1 :
        saved.revision !== expectedRevision && saved.revision !== expectedRevision + 1) ||
      Object.entries(original).some(([key, value]) => !isDeepStrictEqual(saved[key], value))) this.fail("Sales channel write could not be confirmed");
    const [current] = await this.rows(SERVICE.DefaultSalesChannelService, scope.tenant, { code: original.code }, 1);
    this.assertOperator(request, managePermission, scope);
    if (!current || Object.entries(original).some(([key, value]) => !isDeepStrictEqual(current[key], value)) ||
      !isDeepStrictEqual(this.project(saved), this.project(current))) this.fail("Sales channel write could not be confirmed");
    return this.operatorChannel(this.project(current));
  },

  /** Creates one scoped approved application and channel association. */
  create: async function (request) {
    const scope = this.operator(request, managePermission);
    const input = structuredClone(request.payload);
    if (!this.object(input, ["name", "storeCode", "applicationCode", "channelCode", "defaultForCheckout"]) ||
      !this.label(input.name) || !this.identifier(input.storeCode) || !this.identifier(input.applicationCode) ||
      !this.identifier(input.channelCode) ||
      input.defaultForCheckout !== undefined && typeof input.defaultForCheckout !== "boolean") this.fail("Invalid sales channel", "ERR_SYS_00001");
    const selected = this.candidate(input.applicationCode, input.channelCode, this.discoverSources());
    if (!selected || input.defaultForCheckout === true && !this.webSource(selected)) this.fail();
    await this.store(scope, input.storeCode);
    const seed = [scope.tenant, input.storeCode, input.applicationCode, input.channelCode];
    const code = "salesChannel-" + createHash("sha256").update(JSON.stringify(seed)).digest("hex").slice(0, 32);
    const channels = await this.storeChannels(scope.tenant, input.storeCode);
    const existing = channels.find(channel => channel.code === code);
    const record = { ...input, code, applicationCode: selected.applicationCode, channelCode: selected.channelCode,
      ...(selected.channelType !== undefined && { channelType: selected.channelType }),
      sourceRef: this.sourceFor(selected), status: "ACTIVE" };
    this.assertOperator(request, managePermission, scope);
    if (!isDeepStrictEqual(selected, this.candidate(input.applicationCode, input.channelCode, this.discoverSources()))) this.fail();
    if (existing && isDeepStrictEqual({ ...existing, revision: 1 }, { ...record, revision: 1 }))
      return this.operatorChannel(existing);
    if (existing || channels.some(channel =>
      channel.applicationCode === input.applicationCode && channel.channelCode === input.channelCode ||
      input.defaultForCheckout === true && channel.defaultForCheckout === true)) this.fail("This sales channel already has an owner", "ERR_CONCURRENCY_00001");
    return this.save(request, scope, { ...record, tenant: scope.tenant, active: true });
  },

  /** Binds one legacy record to a deployed association while preserving its identity, type and status. */
  bindLegacy: async function (request, scope, current, channel, patch) {
    const selected = this.candidate(patch.applicationCode, patch.channelCode, this.discoverSources());
    if (!selected || channel.channelType !== undefined && channel.channelType !== selected.channelType ||
      channel.defaultForCheckout === true && !this.webSource(selected)) this.fail();
    const { code, storeCode } = channel;
    const siblings = await this.storeChannels(scope.tenant, storeCode);
    const sourceRef = this.sourceFor(selected);
    const exactSelection = row => row.applicationCode === selected.applicationCode &&
      row.channelCode === selected.channelCode;
    if (siblings.some(row => row.code !== code && (exactSelection(row) ||
      channel.defaultForCheckout === true && row.defaultForCheckout === true))) {
      this.fail("This Store already has the selected channel or a conflicting web default", "ERR_CONCURRENCY_00001");
    }
    this.assertOperator(request, managePermission, scope);
    if (!isDeepStrictEqual(selected, this.candidate(patch.applicationCode, patch.channelCode, this.discoverSources()))) this.fail();
    if (channel.applicationCode !== undefined) {
      if (channel.revision === patch.expectedRevision + 1 && exactSelection(channel) &&
        isDeepStrictEqual(channel.sourceRef, sourceRef)) return this.operatorChannel(channel);
      this.fail("This channel already has an application association", "ERR_CONCURRENCY_00001");
    }
    if (channel.revision !== patch.expectedRevision) this.fail("Sales channel revision changed", "ERR_CONCURRENCY_00001");
    const { revision, ...original } = channel;
    return this.save(request, scope, {
      ...original, tenant: scope.tenant, status: current.status,
      ...(current.active !== undefined && { active: current.active }),
      applicationCode: selected.applicationCode, channelCode: selected.channelCode, sourceRef,
    }, patch.expectedRevision);
  },

  /** Edits display/default state or associates one exact original legacy channel. */
  update: async function (request) {
    const scope = this.operator(request, managePermission);
    const patch = structuredClone(request.payload);
    const code = request.code;
    const association = patch && (Object.hasOwn(patch, "applicationCode") || Object.hasOwn(patch, "channelCode"));
    const fields = association
      ? ["expectedRevision", "applicationCode", "channelCode"]
      : ["expectedRevision", "name", "status", "defaultForCheckout"];
    if (!this.identifier(code) || !this.object(patch, fields) ||
      Object.keys(patch).length < 2 || !Number.isSafeInteger(patch.expectedRevision) || patch.expectedRevision < 0 ||
      association && (!this.identifier(patch.applicationCode) || !this.identifier(patch.channelCode)) ||
      patch.name !== undefined && !this.label(patch.name) ||
      patch.status !== undefined && !["ACTIVE", "INACTIVE"].includes(patch.status) ||
      patch.defaultForCheckout !== undefined && typeof patch.defaultForCheckout !== "boolean") this.fail("Invalid sales channel edit", "ERR_SYS_00001");
    const [current] = await this.rows(SERVICE.DefaultSalesChannelService, scope.tenant, { code }, 1);
    if (!current || current.code !== code) this.fail();
    const channel = this.project(current);
    await this.store(scope, channel.storeCode);
    if (association) return this.bindLegacy(request, scope, current, channel, patch);
    if (channel.revision !== patch.expectedRevision) this.fail("Sales channel revision changed", "ERR_CONCURRENCY_00001");
    if (patch.defaultForCheckout === true && (await this.storeChannels(scope.tenant, channel.storeCode))
      .some(entry => entry.code !== code && entry.defaultForCheckout === true)) this.fail("A different default channel already exists", "ERR_CONCURRENCY_00001");
    const candidates = this.discoverSources();
    if (patch.status === "ACTIVE" && channel.applicationCode && !this.retainedCandidate(channel, candidates) ||
      (patch.defaultForCheckout === true || patch.status === "ACTIVE" &&
        (patch.defaultForCheckout ?? channel.defaultForCheckout) === true) && !this.isWebChannel(channel, candidates)) this.fail();
    const { revision, ...record } = channel;
    const model = { ...record, tenant: scope.tenant, name: patch.name ?? channel.name,
      active: true, status: patch.status ?? channel.status,
      ...(patch.defaultForCheckout !== undefined && { defaultForCheckout: patch.defaultForCheckout }) };
    return this.save(request, scope, model, patch.expectedRevision);
  },

  /** Resolves one active channel for an admitted Checkout participant and original merchant Store. */
  resolveForCheckout: async function (request, storeCode, source) {
    this.assertOwner();
    const auth = request.authData || {};
    const { tenant, enterpriseCode } = request;
    const ownerRef = request.ownerRef;
    if (!this.identifier(storeCode) || !this.identifier(tenant) || !this.identifier(enterpriseCode) ||
      auth.tenant !== tenant || auth.tokenType !== "access" || auth.isSystem || auth.runtimeScope ||
      [auth.tenantCode, request.tenantCode].some(value => value !== undefined && value !== tenant) ||
      auth.entCode !== undefined && auth.enterpriseCode !== undefined && auth.entCode !== auth.enterpriseCode ||
      auth.principalType === "human" && ownerRef?.code !== (auth.entCode || auth.enterpriseCode) ||
      !["customer", "human"].includes(auth.principalType) ||
      ownerRef?.module !== "profile" || ownerRef.schema !== (auth.principalType === "customer" ? "customer" : "enterprise") ||
      !this.identifier(ownerRef.code) || ownerRef.code !== request.ownerId ||
      [request.storeCode, request.merchantScope?.storeCode].some(value => value !== undefined && value !== storeCode) ||
      request.merchantScope?.enterpriseCode !== undefined && request.merchantScope.enterpriseCode !== enterpriseCode) this.fail();
    const original = this.discoverSources();
    const candidate = source === undefined ? undefined : this.ownsSource(source, original);
    if (source !== undefined && !candidate) this.fail();
    const state = () => ({ auth: request.authData, ownerRef: request.ownerRef, ownerId: request.ownerId,
      tenant: request.tenant, tenantCode: request.tenantCode, enterpriseCode: request.enterpriseCode, storeCode: request.storeCode,
      merchantScope: request.merchantScope, source });
    const snapshot = structuredClone(state());
    const store = await this.store({ tenant, enterpriseCode }, storeCode);
    const channels = await this.storeChannels(tenant, storeCode);
    const candidates = this.discoverSources();
    if (!isDeepStrictEqual(snapshot, state()) || !isDeepStrictEqual(original, candidates)) this.fail();
    if (!candidate && new Set(channels.filter(channel => channel.applicationCode &&
      channel.status === "ACTIVE" && this.isWebChannel(channel, candidates)).map(channel => channel.applicationCode)).size > 1)
      this.fail("A verified application context is required for this Store");
    const matched = candidate ? channels.filter(channel => channel.applicationCode === candidate.applicationCode &&
      channel.channelCode === candidate.channelCode) : channels.filter(channel => channel.defaultForCheckout === true);
    const eligible = matched.length || candidate ? matched :
      channels.filter(channel => channel.status === "ACTIVE" && this.isWebChannel(channel, candidates));
    if (!eligible.length && !candidate && !channels.some(channel =>
      channel.channelCode === "WEB" || channel.channelType === "WEB" || channel.defaultForCheckout === true ||
      this.isWebChannel(channel, candidates))) return undefined;
    const [channel] = eligible;
    if (eligible.length !== 1 || channel.status !== "ACTIVE" ||
      (candidate ? !isDeepStrictEqual(candidate, this.retainedCandidate(channel, candidates)) :
        !this.isWebChannel(channel, candidates))) this.fail();
    SERVICE.DefaultStoreContextService.resolve(request, store, { tenant, ...channel });
    return Object.freeze({
      code: channel.code, storeCode, revision: channel.revision,
      ...(channel.applicationCode !== undefined && { applicationCode: channel.applicationCode, channelCode: channel.channelCode }),
    });
  },


};
