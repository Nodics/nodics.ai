/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const { confirmedGeneratedInsertRow, isConfirmedGeneratedRevisionUpdate } = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");
const { createHash } = require("node:crypto");
const { isDeepStrictEqual } = require("node:util");

const permission = "profile.customer.register";
const installer = "CUSTOMER_BROWSER_SIGNUP_ADMISSION";
const reads = new WeakSet();
const writes = new WeakSet();

/**
 * @module profile/service/customer/defaultCustomerBrowserSignupAdmissionService
 * @description Owns governed self-registration admission for an exact application origin and Enterprise.
 * @owner profile @layer service
 * @override Preserve native administrator proof, Enterprise placement and exact trusted browser origin admission.
 */
module.exports = {
  /** Checks bounded admission identifiers before querying or writing records. */
  identifier: function (value) {
    return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(value) &&
      !["constructor", "prototype", "__proto__"].includes(value);
  },

  /** Checks the bounded, unique list of configured endpoint aliases. */
  validEndpoints: function (endpoints) {
    return Array.isArray(endpoints) && endpoints.length > 0 && endpoints.length <= 16 &&
      endpoints.every(value => this.identifier(value)) && new Set(endpoints).size === endpoints.length;
  },

  /** Formats the stable persisted key for one Enterprise and application. */
  codeFor: function (enterpriseCode, applicationCode) {
    return "BSA_" + createHash("sha256").update(JSON.stringify([enterpriseCode, applicationCode])).digest("hex");
  },

  /**
   * Refuses a request with the existing customer registration policy error.
   * @throws {Error} Always rejects with ERR_PROFILE_REGISTRATION_POLICY.
   */
  deny: function () {
    throw new CLASSES.NodicsError("ERR_PROFILE_REGISTRATION_POLICY");
  },

  /** Uses the existing Profile catalogue authority and named customer registration permission. */
  authorize: async function (request) {
    if (SERVICE.DefaultModuleService?.isLocalModuleActive?.("profile") !== true ||
        CONFIG.get("runtimeRole")?.publication !== "OPERATIONAL") this.deny();
    await SERVICE.DefaultIdentityCatalogueGovernanceService.authorize(request);
    SERVICE.DefaultEnterpriseMembershipService.permission(request, permission);
  },

  /**
   * Admits a generated read only during the owning operation.
   * @param {Object} request Exact generated read request currently held by the owner.
   * @returns {boolean} True for a currently admitted owner read.
   * @throws Rejects requests outside the owner's private read lifetime.
   */
  guardRead: function (request) {
    if (!reads.has(request)) this.deny();
    return true;
  },

  /**
   * Admits a generated write only during the owning operation.
   * @param {Object} request Exact generated save or update request currently held by the owner.
   * @returns {boolean} True for a currently admitted owner write.
   * @throws Rejects requests outside the owner's private write lifetime.
   */
  guardWrite: function (request) {
    if (!writes.has(request)) this.deny();
    return true;
  },

  /**
   * Prevents direct removal of browser signup admission records.
   * @throws {Error} Removal always fails under the browser signup policy.
   */
  guardRemove: function () {
    this.deny();
  },

  /** Uses existing credentialed origin admission and its endpoint aliases. */
  admittedOrigins: function () {
    const cors = CONFIG.get("httpHardening")?.cors;
    if (cors?.enabled !== true || cors.allowCredentials !== true) this.deny();
    const owner = SERVICE.DefaultHttpHardeningService;
    const policy = owner.resolveCorsOrigins(cors);
    if (policy.allowedOrigins.includes("*")) this.deny();
    const allowed = new Set(policy.allowedOrigins);
    const denied = new Set(policy.deniedOrigins);
    return new Map([...owner.resolveCorsEndpointOrigins(cors)].filter(
      ([code, origin]) => cors.originEndpointOverrides?.[code] !== false &&
        allowed.has(origin) && !denied.has(origin)
    ));
  },

  /** Intersects credentialed CORS with selected application sources. A site never grants signup. */
  applicationOrigins: function (applicationCode) {
    if (!NODICS.getActiveModules().includes(applicationCode)) return new Map();
    const admitted = this.admittedOrigins();
    const deployment = SERVICE.DefaultDeploymentModuleOwnershipService;
    const metadata = key => deployment.selectedModuleMetadata(key, "OPERATIONAL");
    const declaration = key => metadata(key).find(row => row.moduleName === applicationCode)?.value;
    const sources = new Set([applicationCode]);
    const resolve = name => NODICS.resolveConfigurationModuleName?.(name) ?? name;
    for (const selector of declaration("extends") ?? []) {
      sources.add(typeof selector === "string" ? resolve(selector) : NODICS.resolveModuleExtension(selector));
    }
    const source = declaration("salesChannelApplication")?.sourceModule;
    if (source) sources.add(resolve(source));
    const owned = new Set(), declared = new Set();
    for (const { moduleName, value } of metadata("storefrontCors")) {
      const frontend = SERVICE.DefaultHttpHardeningService.storefrontFrontend(value);
      for (const code of frontend ? Object.values(frontend.endpoints) : value.endpointCodes ?? []) {
        if (declared.has(code)) this.deny();
        declared.add(code);
        if (sources.has(moduleName)) owned.add(code);
      }
    }
    // Keep separately configured sites for custom applications without storefront metadata.
    return new Map([...admitted].filter(([code]) => owned.size ? owned.has(code) : !declared.has(code)));
  },

  /** Uses protected, uncached generated data with a two-row ambiguity bound. */
  read: async function (tenant, query) {
    const request = {
      tenant, query, authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
      searchOptions: { pageNumber: 1, pageSize: 2 },
      options: { recursive: false, skipItemCache: true },
    };
    reads.add(request);
    try {
      const response = await SERVICE.DefaultBrowserSignupAdmissionService.get(request);
      if (!UTILS.isCompleteGeneratedFind(response, 1)) this.deny();
      const [row] = response.result;
      if (!row) return undefined;
      if (!this.identifier(row.applicationCode) || !this.identifier(row.enterpriseCode) ||
          row.code !== this.codeFor(row.enterpriseCode, row.applicationCode) ||
          !this.validEndpoints(row.endpointCodes) || typeof row.active !== "boolean" ||
          !Number.isSafeInteger(row.revision) || row.revision < 1) this.deny();
      const { applicationCode, enterpriseCode, endpointCodes, active, revision, code } = row;
      return { applicationCode, enterpriseCode, endpointCodes: [...endpointCodes], active, revision, code };
    } finally {
      reads.delete(request);
    }
  },

  /** Finds the exact persisted decision for the admitted request origin, including disabled records. */
  resolve: async function (tenant, enterpriseCode, origin) {
    if (!this.identifier(tenant) || !this.identifier(enterpriseCode) || typeof origin !== "string") this.deny();
    const endpoints = [...this.admittedOrigins()].filter(([, value]) => value === origin).map(([code]) => code);
    if (!endpoints.length) return undefined;
    const endpointCodes = new Set(endpoints);
    const row = await this.read(tenant, { enterpriseCode, endpointCodes: { $in: endpoints } });
    if (row && (row.enterpriseCode !== enterpriseCode || !row.endpointCodes.some(code => endpointCodes.has(code))))
      this.deny();
    if (row?.active) {
      const sites = this.applicationOrigins(row.applicationCode);
      if (!row.endpointCodes.some(code => sites.get(code) === origin)) return { ...row, active: false };
    }
    return row;
  },

  /** Confirms the application's selected receiver and the existing canonical browser signup placement. */
  target: async function (applicationCode, enterpriseCode) {
    const tenant = CONFIG.get("defaultTenant");
    if (!this.identifier(applicationCode) || !this.identifier(enterpriseCode) || !this.identifier(tenant) ||
        enterpriseCode !== CONFIG.get("defaultEnterprise")) this.deny();
    await SERVICE.DefaultCustomerRegistrationService.readActiveRegistrationPlacement(tenant, enterpriseCode);
    const code = this.codeFor(enterpriseCode, applicationCode);
    const current = await this.read(tenant, { code });
    if (current && (current.code !== code || current.enterpriseCode !== enterpriseCode ||
        current.applicationCode !== applicationCode)) this.deny();
    return { tenant, code, current, applicationCode, enterpriseCode };
  },

  /**
   * Reads the exact admission record after verifying native Profile administrator authority.
   * @param {Object} request Trusted caller context and applicationCode and enterpriseCode in payload.
   * @returns {Promise<Object>} The current admission in data, or undefined data when the record is absent.
   * @throws Rejects unauthorized or invalid admission selections.
   */
  inspect: async function (request) {
    await this.authorize(request);
    const { applicationCode, enterpriseCode } = request.payload || {};
    const { current } = await this.target(applicationCode, enterpriseCode);
    if (request.payload?.includeChoices === true) {
      return { data: { enterpriseCode, applicationCode, current: current ?? null,
        sites: [...this.applicationOrigins(applicationCode)].map(([code, origin]) => ({ code, origin })) } };
    }
    return { data: current };
  },

  /** Writes and reads back a managed revision of the exact admission. */
  save: async function (target, endpointCodes, active) {
    if (!this.validEndpoints(endpointCodes) || typeof active !== "boolean") this.deny();
    if (active) {
      const origins = this.applicationOrigins(target.applicationCode);
      if (!endpointCodes.every(code => origins.has(code))) this.deny();
    }
    const { tenant, code, current, applicationCode, enterpriseCode } = target;
    const revision = current?.revision ?? 0;
    const model = { code, active, endpointCodes, revision };
    if (!current) Object.assign(model, { applicationCode, enterpriseCode });
    const request = {
      tenant, model, authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
      options: { recursive: false },
      ...(current ? { query: { code, revision } } : {}),
    };
    writes.add(request);
    try {
      const owner = SERVICE.DefaultBrowserSignupAdmissionService;
      const response = current ? await owner.update(request) : await owner.save(request);
      if (current) {
        if (!isConfirmedGeneratedRevisionUpdate(response)) this.deny();
      } else {
        const inserted = confirmedGeneratedInsertRow(response);
        if (!inserted || inserted.code !== code || inserted.applicationCode !== applicationCode ||
            inserted.enterpriseCode !== enterpriseCode || inserted.revision !== 1 || inserted.active !== active ||
            !isDeepStrictEqual(inserted.endpointCodes, endpointCodes)) this.deny();
      }
    } finally {
      writes.delete(request);
    }
    const saved = await this.read(tenant, { code });
    if (!saved || saved.code !== code || saved.applicationCode !== applicationCode ||
        saved.enterpriseCode !== enterpriseCode || saved.revision !== revision + 1 ||
        !isDeepStrictEqual(saved.endpointCodes, endpointCodes) || saved.active !== active) this.deny();
    return saved;
  },

  /** Changes self-registration admission for an active installed application through native Profile authority. */
  configure: async function (request) {
    const input = structuredClone(request.payload || {});
    await this.authorize(request);
    const { applicationCode, enterpriseCode, endpointCodes, active, expectedRevision } = input;
    if (Object.keys(input).some(key => !["applicationCode", "enterpriseCode", "endpointCodes", "active", "expectedRevision"].includes(key)) ||
        typeof active !== "boolean" || expectedRevision !== null &&
        (!Number.isSafeInteger(expectedRevision) || expectedRevision < 1)) this.deny();
    const target = await this.target(applicationCode, enterpriseCode);
    await this.authorize(request);
    if (!isDeepStrictEqual(input, request.payload) || (target.current?.revision ?? null) !== expectedRevision) this.deny();
    return { data: await this.save(target, endpointCodes ?? target.current?.endpointCodes, active) };
  },

  /** Approves only explicit application-owned Samples against already admitted endpoint aliases. */
  contribution: async function (request) {
    await this.authorize(request);
    const contribution = request.contribution;
    if (contribution?.dataType !== "sample" || contribution.selectionPolicy !== "EXPLICIT") this.deny();
    const input = await SERVICE.DefaultDataReleaseService.readContributionPayload(
      contribution, installer, "customerBrowserSignupAdmission.json");
    if (!input || Object.keys(input).sort().join(",") !== "endpointCodes,enterpriseCode" ||
        !this.validEndpoints(input.endpointCodes)) this.deny();
    const target = await this.target(contribution.moduleName, input.enterpriseCode);
    if (!target.current) {
      const origins = this.applicationOrigins(target.applicationCode);
      if (!input.endpointCodes.every(code => origins.has(code))) this.deny();
    }
    return { target, endpointCodes: input.endpointCodes };
  },

  /**
   * Qualifies an explicitly selected browser signup Sample and checks for a retained record.
   * @param {Object} request Authorized operator context and selected Sample contribution.
   * @returns {Promise<Object>} Readiness and whether the exact admission already exists.
   * @throws Rejects invalid contribution, authorization, or placement.
   */
  preflightContribution: async function (request) {
    const { target } = await this.contribution(request);
    return { ready: true, retained: Boolean(target.current) };
  },

  /**
   * Installs a qualified browser signup admission only when the owner record is absent.
   * @param {Object} request Authorized operator context and selected Sample contribution.
   * @returns {Promise<Object>} Counts for added and retained admissions.
   * @sideEffects Saves a new admission through the managed owner path.
   * @throws Rejects an unqualified contribution or failed owner persistence.
   */
  installContribution: async function (request) {
    const { target, endpointCodes } = await this.contribution(request);
    if (target.current) return { data: { added: 0, retained: 1 } };
    await this.save(target, endpointCodes, true);
    return { data: { added: 1, retained: 0 } };
  },
};
