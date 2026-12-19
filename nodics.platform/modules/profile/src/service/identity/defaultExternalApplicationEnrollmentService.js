/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const { confirmedGeneratedInsertRow, isConfirmedGeneratedRevisionUpdate } = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");
const { createHash } = require("node:crypto");
const { dirname } = require("node:path");
const permission = "profile.enterpriseAccess.assign";
const installerCode = "EXTERNAL_APPLICATION_ENROLLMENT";
const reads = new WeakSet();
const writes = new WeakSet();
const readers = new WeakMap();

/**
 * @module profile/service/identity/defaultExternalApplicationEnrollmentService
 * @description Owns enrollment of installed external applications on their canonical Enterprise tenant.
 * @layer service
 * @owner profile
 * @override Preserve tenant placement, explicit human approval and independent credential and route permissions.
 */
module.exports = {
  /** Checks bounded enrollment identifiers before owner resolution. */
  identifier: function (value) {
    return typeof value === "string" && /^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(value);
  },

  /** Checks the logical credential slot without reading its value. */
  slot: function (value) {
    return this.identifier(value) &&
      value.split(".").every(part => part && !["constructor", "prototype", "__proto__"].includes(part));
  },

  /** Formats the stable persisted key for one application and Enterprise. */
  recordCode: function (application, enterprise) {
    return "EIA_" + createHash("sha256").update(JSON.stringify([application, enterprise])).digest("hex");
  },

  /** Returns a stable failure without exposing policy data or credentials. */
  deny: function (message = "External application enrollment is unavailable") {
    throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_UNAVAILABLE", message);
  },

  /** Admits only the co-located operational Profile authority. */
  requireAuthority: function () {
    if (SERVICE.DefaultModuleService?.isLocalModuleActive?.("profile") !== true ||
        CONFIG.get("runtimeRole")?.publication !== "OPERATIONAL") this.deny();
  },

  /** Requires current native Platform authority and named enrollment permission. */
  authorize: async function (request) {
    this.requireAuthority();
    await SERVICE.DefaultIdentityCatalogueGovernanceService.authorize(request);
    SERVICE.DefaultEnterpriseMembershipService.permission(request, permission);
  },

  /** Blocks generic record reads and mutations outside this policy owner. */
  guardRead: function (request) {
    if (!reads.has(request)) this.deny();
    return true;
  },
  /**
   * Admits a generated write only during the owning enrollment operation.
   * @param {Object} request Exact generated save or update request currently held by the owner.
   * @returns {boolean} True for a currently admitted owner write.
   * @throws Rejects requests outside the owner's private write lifetime.
   */
  guardWrite: function (request) {
    if (!writes.has(request)) this.deny();
    return true;
  },
  /**
   * Prevents direct removal of external application enrollments.
   * @throws {Error} Removal always fails under the enrollment policy.
   */
  guardRemove: function () {
    this.deny();
  },

  /** Derives the only admitted tenant from Profile's active Enterprise record. */
  enterprise: async function (enterpriseCode) {
    if (!this.identifier(enterpriseCode)) this.deny();
    const enterprise = await SERVICE.DefaultEnterpriseService.retrieveEnterprise(enterpriseCode);
    if (enterprise?.code !== enterpriseCode || enterprise.active !== true ||
        enterprise.tenant?.active === false || !this.identifier(enterprise.tenant?.code)) this.deny();
    return enterprise;
  },

  /**
   * Uses the loader's installed source resolver to obtain the active application's
   * capability descriptor. The application itself or its existing required
   * scenario modules may contribute one Telegram integration.
   */
  descriptor: function (applicationCode) {
    if (!this.identifier(applicationCode) || !NODICS.getActiveModules().includes(applicationCode)) return undefined;
    const candidates = new Set();
    const kind = NODICS.getRawModule(applicationCode)?.metaData?.nodics?.kind;
    if (kind === "application" || kind === "capability") candidates.add(applicationCode);
    for (const namespace of Object.values(CONFIG.getProperties() || {})) {
      const application = namespace?.application;
      if (application?.projectModuleName === applicationCode && Array.isArray(application.requiredScenarioModules)) {
        for (const module of application.requiredScenarioModules) {
          if (!this.identifier(module)) this.deny();
          candidates.add(module);
        }
      }
    }
    if (!readers.has(NODICS)) {
      readers.set(NODICS, SERVICE.DefaultFrameworkInitializerService.createModulePropertyReader({
        roots: { project: NODICS.getCustomHome(), framework: dirname(NODICS.getNodicsHome()) },
      }));
    }
    const read = readers.get(NODICS);
    const descriptors = [];
    for (const module of candidates) {
      const application = read(module, [module, "application", "telegramIdentity"],
        { optionalOwner: true, optionalProperty: true });
      if (application === undefined) continue;
      if (application?.provider !== "TELEGRAM" ||
          typeof application.requireBrowserHandoff !== "boolean") this.deny();
      descriptors.push({
        provider: application.provider,
        requireBrowserHandoff: application.requireBrowserHandoff,
      });
    }
    if (descriptors.length > 1) this.deny("External application identity descriptor is ambiguous");
    return descriptors[0];
  },

  /** Reads current canonical records without permitting generic readers. */
  rows: async function (tenant, query, maximum) {
    const request = {
      tenant,
      authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
      query,
      searchOptions: { pageNumber: 1, pageSize: maximum + 1 },
      options: { recursive: false, skipItemCache: true },
    };
    reads.add(request);
    try {
      const response = await SERVICE.DefaultExternalIdentityApplicationService.get(request);
      if (!UTILS.isCompleteGeneratedFind(response, maximum)) this.deny();
      return response.result;
    } finally {
      reads.delete(request);
    }
  },

  /** Validates that a retained row matches its canonical identity and contains only a logical bot reference. */
  validate: function (row) {
    if (!this.identifier(row.applicationCode) || !this.identifier(row.enterpriseCode) ||
        row.code !== this.recordCode(row.applicationCode, row.enterpriseCode) ||
        !this.slot(row.credentialReference) || row.provider !== "TELEGRAM" ||
        typeof row.active !== "boolean" || !Number.isSafeInteger(row.revision) || row.revision < 0) this.deny();
  },

  /** Looks up exactly one persisted enrollment in the target Enterprise's own tenant. */
  record: async function (applicationCode, enterprise) {
    if (!this.identifier(applicationCode) || !this.identifier(enterprise?.code) || enterprise.active !== true ||
        enterprise.tenant?.active === false || !this.identifier(enterprise.tenant?.code)) this.deny();
    const code = this.recordCode(applicationCode, enterprise.code);
    const [row] = await this.rows(enterprise.tenant.code, { code }, 1);
    if (!row) return undefined;
    this.validate(row);
    if (row.code !== code || row.applicationCode !== applicationCode || row.enterpriseCode !== enterprise.code) this.deny();
    return row;
  },

  /** Returns absence only for a missing enrollment, and a denial for disabled or uninstalled applications. */
  resolve: async function (applicationCode, enterprise) {
    this.requireAuthority();
    if (typeof enterprise === "string") enterprise = await this.enterprise(enterprise);
    const row = await this.record(applicationCode, enterprise);
    if (!row) return undefined;
    const descriptor = this.descriptor(applicationCode);
    const enabled = row.active === true && descriptor?.provider === row.provider;
    return { ...descriptor, code: applicationCode, enterpriseCode: enterprise.code,
      credentialReference: row.credentialReference, active: enabled, enabled };
  },

  /**
   * Resolves a tenant's logical Telegram slot for nSystem. Deferred restoring
   * may select an exact persisted alias. Launch fallback requires one active
   * unambiguous alias, and editor selection rejects ambiguity.
   */
  resolveTelegramCredentialReference: async function (tenant, { activeOnly = false, selectedReference } = {}) {
    this.requireAuthority();
    tenant ||= CONFIG.get("defaultTenant");
    if (!this.identifier(tenant) || selectedReference !== undefined && !this.slot(selectedReference)) this.deny();
    const query = { provider: "TELEGRAM",
      ...(activeOnly ? { active: true } : {}),
      ...(selectedReference === undefined ? {} : { credentialReference: selectedReference }),
    };
    const aliases = new Set();
    for (const row of await this.rows(tenant, query, 100)) {
      this.validate(row);
      if (activeOnly && !row.active ||
          selectedReference !== undefined && row.credentialReference !== selectedReference) this.deny();
      if (activeOnly) {
        const enterprise = await this.enterprise(row.enterpriseCode);
        if (enterprise.tenant.code !== tenant || this.descriptor(row.applicationCode)?.provider !== row.provider) continue;
      }
      aliases.add(row.credentialReference);
    }
    if (aliases.size > 1 && !activeOnly)
      throw new CLASSES.NodicsError("ERR_SYS_00002", "Telegram credential selection requires an explicit application slot");
    return aliases.size === 1 ? aliases.values().next().value : undefined;
  },

  /** Persists a new exact enrollment or an optimistic state change through the generated owner. */
  write: async function (enterprise, operation, input) {
    const request = {
      tenant: enterprise.tenant.code,
      authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
      ...input,
    };
    writes.add(request);
    try {
      const result = await SERVICE.DefaultExternalIdentityApplicationService[operation](request);
      if (operation === "update") {
        if (!isConfirmedGeneratedRevisionUpdate(result)) this.deny();
      } else {
        const inserted = confirmedGeneratedInsertRow(result);
        if (operation !== "save" || !inserted || inserted.code !== input.model.code ||
            inserted.applicationCode !== input.model.applicationCode || inserted.enterpriseCode !== enterprise.code ||
            inserted.provider !== input.model.provider || inserted.credentialReference !== input.model.credentialReference ||
            inserted.active !== input.model.active || inserted.revision !== 1) this.deny();
      }
    } finally {
      writes.delete(request);
    }
  },

  /** Creates an exact enrollment using only operator-selected business inputs. */
  insert: async function (applicationCode, enterprise, credentialReference, active) {
    const descriptor = this.descriptor(applicationCode);
    if (!descriptor || !this.slot(credentialReference) || typeof active !== "boolean") this.deny();
    const model = {
      code: this.recordCode(applicationCode, enterprise.code),
      applicationCode, enterpriseCode: enterprise.code, provider: descriptor.provider,
      credentialReference, active, revision: 0,
    };
    // Managed creation accepts token zero for an absent row and creates revision one atomically.
    await this.write(enterprise, "save", { model, options: { recursive: false } });
    const retained = await this.record(applicationCode, enterprise);
    if (!retained || retained.credentialReference !== credentialReference ||
        retained.active !== active || retained.revision !== 1)
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_CONFLICT");
    return retained;
  },

  /** Projects an approved operator view of enrollment without resolving token material. */
  inspect: async function (request) {
    await this.authorize(request);
    const { applicationCode, enterpriseCode } = request.payload || {};
    const enterprise = await this.enterprise(enterpriseCode);
    const row = await this.record(applicationCode, enterprise);
    if (request.payload?.includeChoices === true) {
      return { data: { enterpriseCode, applicationCode, current: row ? this.publicRecord(row) : null,
        available: !!this.descriptor(applicationCode) } };
    }
    return { data: row && this.publicRecord(row) };
  },

  /** Writes new application approval or changes its active state with an exact revision. */
  configure: async function (request) {
    await this.authorize(request);
    const input = request.payload || {};
    const { applicationCode, enterpriseCode, credentialReference, active, expectedRevision } = input;
    if (Object.keys(input).some(key => !["applicationCode", "enterpriseCode", "credentialReference", "active", "expectedRevision"].includes(key)) ||
        typeof active !== "boolean" || expectedRevision !== null &&
        (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0)) this.deny();
    const enterprise = await this.enterprise(enterpriseCode);
    const current = await this.record(applicationCode, enterprise);
    if (!current && expectedRevision === null) {
      const row = await this.insert(applicationCode, enterprise, credentialReference, active);
      return { data: this.publicRecord(row) };
    }
    if (!current || current.revision !== expectedRevision ||
        credentialReference !== undefined && credentialReference !== current.credentialReference)
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_CONFLICT");
    if (active && !this.descriptor(applicationCode)) this.deny();
    if (current.active === active) return { data: this.publicRecord(current) };

    await this.write(enterprise, "update", {
      query: { code: current.code, revision: current.revision },
      model: { code: current.code, revision: current.revision, active },
      options: { recursive: false },
    });
    const retained = await this.record(applicationCode, enterprise);
    if (!retained || retained.revision !== current.revision + 1 || retained.active !== active)
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_CONFLICT");
    return { data: this.publicRecord(retained) };
  },

  /** Limits management results to the persisted enrollment contract. */
  publicRecord: function (row) {
    const { applicationCode, enterpriseCode, provider, credentialReference, active, revision } = row;
    return { applicationCode, enterpriseCode, provider, credentialReference, active, revision };
  },

  /** Resolves one explicitly selected data release through the guarded Profile owner. */
  contribution: async function (request) {
    await this.authorize(request);
    const contribution = request.contribution;
    if (contribution?.dataType !== "sample" || contribution.selectionPolicy !== "EXPLICIT") this.deny();
    const selection = await SERVICE.DefaultDataReleaseService.readContributionPayload(
      contribution, installerCode, "externalApplicationEnrollment.json");
    if (!selection || Object.keys(selection).sort().join(",") !== "credentialReference,enterpriseCode" ||
        !this.slot(selection.credentialReference)) this.deny();
    const applicationCode = contribution.moduleName;
    if (!this.descriptor(applicationCode)) this.deny();
    const enterprise = await this.enterprise(selection.enterpriseCode);
    const retained = await this.record(applicationCode, enterprise);
    if (retained && retained.credentialReference !== selection.credentialReference)
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_CONFLICT");
    return { applicationCode, enterprise, retained, credentialReference: selection.credentialReference };
  },

  /** Confirms an explicit sample can be adopted without writing or activating anything. */
  preflightContribution: async function (request) {
    const { retained } = await this.contribution(request);
    return { ready: true, retained: Boolean(retained) };
  },

  /** Installs a missing sample enrollment once and retains existing activation choices. */
  installContribution: async function (request) {
    const { applicationCode, enterprise, retained, credentialReference } = await this.contribution(request);
    if (retained) return { data: { added: 0, retained: 1 } };
    await this.insert(applicationCode, enterprise, credentialReference, true);
    return { data: { added: 1, retained: 0 } };
  },
};
