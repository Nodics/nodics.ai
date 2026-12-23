/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const { isCompleteGeneratedFind, confirmedGeneratedInsertRow } = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");
const { NativeRuntimePrincipal } = require("../../../../../../nodics.foundation/modules/nAuth/src/utils/enums");
const deploymentSeeds = new WeakSet();
const serviceToken = require("../../../../../../nodics.foundation/modules/nAuth/src/service/identity/defaultServiceTokenService");

/**
 * @module profile/service/identity/DefaultMandatoryIdentityBootstrapService
 * @description Awaits governed Init releases and validates retained runtime assignments without repairing identity authority or credentials from configuration.
 * @layer service
 * @owner profile
 * @override Later layers may extend read-only validation; first-install identities belong to module data packs and subsequent changes to governed Profile commands.
 */
module.exports = {
  /** Requires nImport's exact awaited schema operation for startup or explicit migration; public flags confer no authority. */
  assertBootstrapImport: function (request, schemaName) {
    if (!["employee", "customer", "address", "contact", "enterprise", "tenant"].includes(schemaName) ||
        !request?.tenant || !request.authData ||
        SERVICE.DefaultDataReleaseService?.isIdentityAuthorityReleaseExecution?.(request.tenant, schemaName, "ensureBootstrapAll") !== true) {
      throw new CLASSES.NodicsError("ERR_PROFILE_CREDENTIAL_OWNERSHIP");
    }
  },

  /** Only the original service Employee import can hold a first-insert deployment request. */
  isDeploymentSeed: function (request) {
    if (!deploymentSeeds.has(request)) return false;
    this.assertBootstrapImport(request, "employee");
    return true;
  },

  /** Validates source identity keys without treating mutable groups, credentials or lifecycle values as desired updates. */
  assertBootstrapIdentity: function (schemaName, model, original) {
    const fail = () => { throw new CLASSES.NodicsError("ERR_PROFILE_CREDENTIAL_OWNERSHIP"); };
    if (!model || Object.getPrototypeOf(model) !== Object.prototype ||
        typeof model.code !== "string" || !model.code || model.code.length > 192 ||
        model.code.trim() !== model.code || model._id !== undefined ||
        Object.keys(model).some(key => key.startsWith("$") || key.includes("."))) fail();
    const principal = ["employee", "customer"].includes(schemaName);
    if (principal && (typeof model.loginId !== "string" || !model.loginId ||
        model.loginId.length > 320 || model.loginId.trim() !== model.loginId ||
        model.authenticationIdentity || model.identityLinkRetirement ||
        (schemaName === "employee" && !["human", "service"].includes(model.principalType)) ||
        (schemaName === "customer" && ![undefined, "customer"].includes(model.principalType)))) fail();
    if (!original) return;
    if (!original._id || original.code !== model.code) fail();
    if (principal && (original.loginId !== model.loginId || original.authenticationIdentity ||
        original.identityLinkRetirement ||
        (schemaName === "employee" && original.principalType !== model.principalType) ||
        (schemaName === "customer" && ![undefined, "customer"].includes(original.principalType)))) fail();
    if (schemaName === "enterprise") {
      const codeOf = value => typeof value === "string" ? value : value?.code;
      if (codeOf(original.tenant) !== codeOf(model.tenant)) fail();
    }
  },

  /** Reads the exact code/login collision set through the generated owner with uncached, bounded evidence. */
  readBootstrapIdentity: async function (service, schemaName, request, model) {
    this.assertBootstrapImport(request, schemaName);
    const response = await service.get({
      tenant: request.tenant, authData: request.authData,
      query: ["employee", "customer"].includes(schemaName)
        ? { $or: [{ code: model.code }, { loginId: model.loginId }] } : { code: model.code },
      options: { recursive: false, skipItemCache: true },
      searchOptions: { pageSize: 2, pageNumber: 1 },
    });
    this.assertBootstrapImport(request, schemaName);
    if (!isCompleteGeneratedFind(response, 1) || response.count !== response.result.length ||
        (response.success !== undefined && response.success !== true) ||
        (response.acknowledged !== undefined && response.acknowledged !== true)) {
      throw new CLASSES.NodicsError("ERR_PROFILE_CREDENTIAL_OWNERSHIP");
    }
    const original = response.result[0];
    this.assertBootstrapIdentity(schemaName, model, original);
    return original;
  },

  /** Imports a bounded forward Init batch through fixed Profile owners: existing records are no-write receipts, new records are insert-only. */
  ensureBootstrapAll: async function (service, schemaName, request) {
    this.assertBootstrapImport(request, schemaName);
    const owners = { employee: "DefaultEmployeeService", customer: "DefaultCustomerService",
      address: "DefaultAddressService", contact: "DefaultContactService",
      enterprise: "DefaultEnterpriseService", tenant: "DefaultTenantService" };
    if (!Object.hasOwn(owners, schemaName) || service !== SERVICE[owners[schemaName]] ||
        typeof service?.get !== "function" || typeof service?.save !== "function" ||
        !Array.isArray(request.models) || request.models.length > 1000) {
      throw new CLASSES.NodicsError("ERR_PROFILE_CREDENTIAL_OWNERSHIP");
    }
    const models = structuredClone(request.models), codes = new Set(), logins = new Set();
    for (const model of models) {
      this.assertBootstrapIdentity(schemaName, model);
      if (codes.has(model.code) || (model.loginId && logins.has(model.loginId)) ||
          (["employee", "customer"].includes(schemaName) &&
            request.tenant !== (CONFIG.get("defaultTenant") || "default") &&
            !(schemaName === "employee" && model.principalType === "service"))) {
        throw new CLASSES.NodicsError("ERR_PROFILE_CREDENTIAL_OWNERSHIP");
      }
      codes.add(model.code);
      if (model.loginId) logins.add(model.loginId);
    }
    // Resolve every collision before the first insert; a failed batch is resumable, not transactional.
    const existing = [];
    for (const model of models) existing.push(await this.readBootstrapIdentity(service, schemaName, request, model));
    for (let index = 0; index < models.length; index++) {
      if (existing[index]) continue;
      this.assertBootstrapImport(request, schemaName);
      const saved = await service.save({ tenant: request.tenant, authData: request.authData,
        model: structuredClone(models[index]),
        options: { insertOnly: true, recursive: false, returnModified: false } });
      this.assertBootstrapImport(request, schemaName);
      const inserted = confirmedGeneratedInsertRow(saved);
      if (!inserted || inserted.code !== models[index].code ||
          (saved.success !== undefined && saved.success !== true) ||
          (saved.acknowledged !== undefined && saved.acknowledged !== true) ||
          (inserted.acknowledged !== undefined && inserted.acknowledged !== true) ||
          !(await this.readBootstrapIdentity(service, schemaName, request, models[index]))) {
        throw new CLASSES.NodicsError("ERR_PROFILE_CREDENTIAL_OWNERSHIP");
      }
      const employee = models[index];
      if (schemaName === "employee" && employee.principalType === "service" &&
          employee.code === NativeRuntimePrincipal.definition[0] && employee.loginId === employee.code &&
          request.tenant === (CONFIG.get("defaultTenant") || "default")) {
        // Assignment writes rotate the Employee stamp. A retained identity can only enroll through an explicit Profile command.
        const deployments = SERVICE.DefaultDeploymentAccessService.startupModels(request.tenant);
        if (deployments.length) {
          const seed = { tenant: request.tenant, authData: request.authData, models: deployments };
          deploymentSeeds.add(seed);
          try {
            await SERVICE.DefaultPrincipalScopeAssignmentService.ensureDeploymentAll(seed);
          } finally {
            deploymentSeeds.delete(seed);
          }
          this.assertBootstrapImport(request, schemaName);
        }
      }
    }
    return { result: models.map(model => ({ code: model.code })) };
  },

  /**
   * Resolves the Platform Enterprise seed partition from Profile.
   * @returns {Promise<string>} Tenant from the active default Enterprise, or the Profile authority partition before first Init.
   * @throws {CLASSES.NodicsError} When current placement is ambiguous, inactive or inconsistent with the Platform bootstrap authority.
   */
  defaultEnterpriseSeedTenant: async function () {
    const owner = SERVICE.DefaultEnterpriseService;
    const code = owner.hierarchyReferenceCode(CONFIG.get("defaultEnterprise"));
    const authority = owner.hierarchyReferenceCode(SERVICE.DefaultIdentityCatalogueService.tenant());
    const rows = await SERVICE.DefaultEnterpriseTenantProvisioningService.rows(
      "DefaultEnterpriseService", { code }, 2, true,
    );
    if (rows.length === 0) return authority;
    const [enterprise] = rows;
    if (rows.length !== 1 || enterprise?.code !== code || enterprise.active !== true) {
      throw new CLASSES.NodicsError("ERR_PROFILE_CREDENTIAL_OWNERSHIP");
    }
    const tenant = owner.hierarchyReferenceCode(enterprise.tenant);
    if (tenant !== authority) {
      throw new CLASSES.NodicsError("ERR_PROFILE_CREDENTIAL_OWNERSHIP");
    }
    return tenant;
  },

  /** Installs selected Init releases through nImport before inspecting retained identity data. */
  prepareTenant: async function (request) {
    await SERVICE.DefaultDataReleaseService.installStartupReleases(
      this.systemRequest(request, {
        modules: request.modules,
        source: request.source,
      }),
    );
    return this.reconcile(request);
  },

  /** Builds the existing trusted tenant-scoped request for the release owner. */
  systemRequest: function (request, additions) {
    return Object.assign(
      {
        tenant: request.tenant || CONFIG.get("defaultTenant") || "default",
        authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
        options: { recursive: false, skipItemCache: true },
      },
      additions || {},
    );
  },

  /** Allows automatic Enterprise-code projection when the retained bootstrap credential is configured. */
  isRuntimeDeploymentBootstrapEnabled: function (tenant) {
    if (CONFIG.get("profile")?.tenantProvisioning?.runtimeDeploymentBootstrapEnabled !== true) return false;
    const credentials = CONFIG.get("defaultAuthDetail", tenant) || {};
    const apiKey = credentials.apiKey;
    return typeof apiKey === "string" && apiKey.length >= 32;
  },

  /** Preserves existing persisted deployment identities for read-only acceptance tooling. */
  runtimeDeploymentGrantCode: function (environmentCode, serverCode) {
    return serviceToken.runtimeDeploymentGrantCode(environmentCode, serverCode);
  },

  /** Resolves the selected project root for the tenant provisioning topology check. */
  getProjectRoot: function () {
    return typeof NODICS !== "undefined" && typeof NODICS.getCustomHome === "function"
      ? NODICS.getCustomHome() : null;
  },

  /** Projects isolated deployment topology for provisioning; projection alone never creates assignments or authorizes issuance. */
  readResolvedRuntimeDeployment: function (coordinates) {
    const path = require("path");
    const probe = require(path.join(NODICS.getNodicsHome(),
      "modules/nConfig/src/service/defaultDeploymentConfigurationProjectionService"));
    return probe.read({
      projectRoot: coordinates.projectRoot,
      environment: coordinates.environmentCode,
      server: coordinates.serverCode,
      frameworkRoot: path.dirname(NODICS.getNodicsHome()),
      inheritEnvironment: true,
      variables: {
        S: coordinates.serverCode, SERVER: coordinates.serverCode,
        E: coordinates.environmentCode, ENV: coordinates.environmentCode,
        NODICS_NODE: "", N: "", NODE: "",
      },
    });
  },

  /** First-install seeds own the two principals. Restart never rewrites installed identity. */
  reconcile: async function () {
    return {
      status: "NO_CHANGES",
      createdGroups: [],
      reconciledServicePrincipals: [],
      reconciledRuntimeDeploymentGrants: [],
      reconciledAdministrators: [],
    };
  },
};
