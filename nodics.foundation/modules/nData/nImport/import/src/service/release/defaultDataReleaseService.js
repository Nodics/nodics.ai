/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const crypto = require("crypto");
const { resolveImportTenant } = require("../../utils/utils");
const { readPartitionedGeneratedRows, isAcknowledgedGeneratedFind, isCompleteGeneratedFind,
  isConfirmedGeneratedRevisionUpdate, confirmedGeneratedInsertRow } = require("../../../../../../nDatabase/database/src/utils/utils");
const configurationUtils = require("../../../../../../nConfig/src/utils/utils");
const { isUnlinkedOwnedPath } = configurationUtils;
const fs = require("fs");
const path = require("path");
const { isDeepStrictEqual } = require("node:util");
const mediaHydration = require("../media/defaultMediaReleaseAssetHydrationService");
const releaseDefaults = require("../../../config/properties").data.dataReleases;
const { AsyncLocalStorage } = require("node:async_hooks");
const startupReleaseExecution = new AsyncLocalStorage();
const identityReleaseExecution = new AsyncLocalStorage();
const identityAuthorityExecution = new AsyncLocalStorage();
const stagedSourceWriteExecution = new AsyncLocalStorage();
const identityRequests = new WeakMap();
const tenantAccessRequests = new WeakMap();
const placementRequests = new WeakMap();
const placementRuns = new WeakMap();
const zeroWorkRecoveryPlans = new WeakMap();
const failedFirstInstallPlans = new WeakMap();
const retainedFirstInstallSources = new WeakMap();
const stagedSourceReleases = new WeakSet();
const releaseSourceOwners = new WeakMap();
const governedProcessSelections = new WeakSet();
const deployedProcessSelections = new WeakMap();
const signedInitAdmissions = new WeakMap();

/**
 * @module import/service/release/DefaultDataReleaseService
 * @description Discovers immutable active-module and explicitly allowlisted destination contributions, validates installation plans, and invokes the existing nImport execution authority.
 * @layer service
 * @owner import
 * @override Projects may extend release policy or installation persistence while preserving manifest integrity, active-module ownership, tenant isolation, and nImport execution.
 */
module.exports = {
  /** Compare Staged operator groups against current active ancestry without changing the signed actor. */
  operatorGroupCodes: function (auth) {
    const groups = auth?.userGroups;
    if (!Array.isArray(groups)) return [];
    return groups.some(group => typeof group === "object")
      ? UTILS.getUserGroupCodes(groups) : groups;
  },

  activeExecutions: new Map(),

  /** Projects action eligibility from actual routes and existing profile execution checks; never grants permission. @param {Object} request Original actor. @param {string} kind Release type or profile. @param {string[]} required Existing profile requirements. @returns {string[]} Actor-bound actions. */
  clientActions: function (request, kind, required = []) {
    const auth = request && request.authData,
      secured = SERVICE.DefaultSecuredRequestPipelineService,
      admission = SERVICE.DefaultRequestHandlerPipelineService;
    if (
      !auth ||
      auth.principalType !== "human" ||
      auth.tokenType !== "access" ||
      typeof secured?.allowsHumanCommand !== "function" ||
      typeof admission?.getApiExposureCategory !== "function" ||
      typeof admission.isApiExposureEnabled !== "function" ||
      !global.NODICS?.getModule?.("import") || typeof NODICS.getRouter !== "function"
    )
      return [];
    const routes = require("../../router/routers").import.dataReleases;
    const suffix = { init: "Init", core: "Core", sample: "Sample" }[kind];
    const commands =
      kind === "profile"
        ? {
            validate: routes.validateInitializationProfile,
            install: routes.installInitializationProfile,
          }
        : suffix
          ? {
              validate: routes["preflight" + suffix],
              install: routes["execute" + suffix],
            }
          : {};
    return Object.entries(commands)
      .filter(([action, definition]) => {
        if (!definition) return false;
        const name = ("import_dataReleases_" + definition.operation).toLowerCase();
        const router = NODICS.getRouter(name, "import");
        if (router?.active !== true || router.secured !== true || router.moduleName !== "import" ||
            router.method !== "post" || router.key !== definition.key ||
            router.operation !== definition.operation || router.controller !== definition.controller)
          return false;
        if (!secured.allowsHumanCommand(request, definition, router)) return false;
        if (kind === "profile" && action === "install") {
          try {
            this.validateInitializationProfilePermissions(
              { requiredPermissions: required },
              request,
            );
          } catch {
            return false;
          }
        }
        return true;
      })
      .map(([action]) => action);
  },

  /** Initializes data-release discovery. */
  init: function () {
    return Promise.resolve(true);
  },
  /** Completes data-release service initialization. */
  postInit: function () {
    return Promise.resolve(true);
  },

  /** Normalizes the explicit, bounded plan supported by governed BackOffice dispatch. */
  governedReleaseBody: function (mode, releaseRequest) {
    const fail = () => {
      throw this.error("ERR_IMP_00003", "Governed import requires an exact release plan");
    };
    if (!releaseRequest || Object.getPrototypeOf(releaseRequest) !== Object.prototype ||
        Object.keys(releaseRequest).some(key => !["releaseCodes", "expectedReleases", "expectedChecksums", "continuation", "executionCode"].includes(key)))
      fail();
    const { releaseCodes, expectedReleases, continuation, executionCode } = releaseRequest;
    if (!Array.isArray(releaseCodes) ||
        releaseCodes.length < 1 || releaseCodes.length > 256 || new Set(releaseCodes).size !== releaseCodes.length ||
        Array.from(releaseCodes).some(code => typeof code !== "string" ||
          !/^[A-Za-z][A-Za-z0-9._-]{0,127}:[A-Za-z][A-Za-z0-9_-]{0,127}$/.test(code)))
      fail();
    if (expectedReleases !== undefined && (!expectedReleases ||
        Object.getPrototypeOf(expectedReleases) !== Object.prototype ||
        Object.entries(expectedReleases).some(([code, version]) => !releaseCodes.includes(code) ||
          typeof version !== "string" || version.length > 128 ||
          !/^[0-9]+\.[0-9]+\.[0-9]+(?:[-+][A-Za-z0-9.-]+)?$/.test(version))))
      fail();
    const { expectedChecksums } = releaseRequest;
    if (expectedChecksums !== undefined && (!expectedChecksums ||
        Object.getPrototypeOf(expectedChecksums) !== Object.prototype ||
        Object.entries(expectedChecksums).some(([code, checksum]) => !releaseCodes.includes(code) ||
          typeof checksum !== "string" || !/^[a-f0-9]{64}$/.test(checksum)))) fail();
    if (continuation !== undefined && (mode !== "execute" || continuation !== true) ||
        executionCode !== undefined && (continuation !== true || typeof executionCode !== "string" ||
          !/^releaseExecution_[a-f0-9]{64}$/.test(executionCode)))
      fail();
    return structuredClone({
      releaseCodes,
      ...(expectedChecksums === undefined ? {} : { expectedChecksums }),
      ...(expectedReleases === undefined ? {} : { expectedReleases }),
      ...(continuation === true ? { continuation } : {}),
      ...(executionCode === undefined ? {} : { executionCode }),
    });
  },

  /**
   * Dispatches one typed import operation to its prepared controller when nImport
   * is co-located. The local transport does not supply actor or route authority.
   */
  dispatchGovernedRelease: async function (input) {
    const request = await this.admitGovernedRelease(input);
    return CONTROLLER[request.router.controller][request.router.operation](request);
  },

  /** Constructs the typed route request only after original bearer, current permissions, tenant and Enterprise verification. */
  admitGovernedRelease: async function ({
    originalRequest, authorization, dataType, mode, releaseRequest, idempotencyKey,
  } = {}) {
    const fail = () => {
      throw new CLASSES.NodicsError("ERR_AUTH_00003", "Governed import operator or route is not admitted");
    };
    const suffix = { init: "Init", core: "Core", sample: "Sample" };
    if (typeof dataType !== "string" || !Object.hasOwn(suffix, dataType) || !["preflight", "execute"].includes(mode) ||
        SERVICE.DefaultModuleService?.isLocalModuleActive?.("import") !== true)
      fail();
    const operation = mode + suffix[dataType];
    const routeName = ("import_dataReleases_" + operation).toLowerCase();
    const route = NODICS.getRouter(routeName, "import");
    const router = SERVICE.DefaultRequestHandlerPipelineService;
    const secured = SERVICE.DefaultSecuredRequestPipelineService;
    if (route?.active !== true || route.secured !== true || route.moduleName !== "import" ||
        route.method !== "post" || route.operation !== operation ||
        route.key !== "/" + dataType + (mode === "execute" ? "/install" : "/validate") ||
        route.controller !== "DefaultDataReleaseController" ||
        typeof CONTROLLER[route.controller]?.[operation] !== "function")
      fail();
    const category = router.getApiExposureCategory(route);
    if (!category || !router.isApiExposureEnabled(category, {
      route, requireAdmission: route.apiExposure?.requireAdmission === true,
    })) fail();

    const body = this.governedReleaseBody(mode, releaseRequest);
    if (idempotencyKey !== undefined && (mode !== "execute" || typeof idempotencyKey !== "string" ||
        !/^[\x20-\x7E]{1,4096}$/.test(idempotencyKey)))
      throw this.error("ERR_IMP_00003", "Governed import idempotency key is invalid");

    const headers = originalRequest?.httpRequest?.headers || {};
    const originalHeaders = Object.entries(headers);
    const bearers = originalHeaders.filter(([name]) => name.toLowerCase() === "authorization");
    const token = typeof authorization === "string" &&
      /^[\x09\x20-\x7E]{1,65536}$/.test(authorization) && router.getBearerToken(authorization);
    if (typeof token !== "string" || !/^[A-Za-z0-9._~+/-]+=*$/.test(token) ||
        bearers.length !== 1 || bearers[0][1] !== authorization ||
        (originalRequest.authToken !== undefined && originalRequest.authToken !== token) ||
        originalHeaders.some(([name]) => ["apikey", "x-api-key", "authtoken"].includes(name.toLowerCase())))
      fail();

    const logger = SERVICE.DefaultLoggerService;
    const verificationRequest = { authToken: token, moduleName: "import", router: route };
    logger.inheritRequestPrivacy(verificationRequest, originalRequest);
    let verified;
    try {
      verified = await SERVICE.DefaultAuthorizationProviderService.authorizeToken(verificationRequest);
    } catch {
      fail();
    }
    const authData = verified?.result;
    const tenant = authData?.tenant;
    const entCode = authData?.entCode;
    if (!/^SUC_/.test(verified?.code || "") || authData?.principalType !== "human" ||
        authData.tokenType !== "access" || authData.isSystem === true || authData.runtimeScope !== undefined ||
        !(authData.principalId || authData.loginId || authData.code) ||
        typeof tenant !== "string" || !tenant || typeof entCode !== "string" || !entCode ||
        originalRequest.tenant !== tenant || !isDeepStrictEqual(originalRequest.authData, authData) ||
        [authData.enterpriseCode, originalRequest.enterpriseCode, originalRequest.entCode]
          .some(value => value !== undefined && value !== entCode) ||
        [authData.tenantCode, originalRequest.tenantCode].some(value => value !== undefined && value !== tenant) ||
        originalHeaders.some(([name, value]) => {
          name = name.toLowerCase();
          return ["entcode", "enterprisecode", "x-enterprise-code"].includes(name) && value !== entCode ||
            ["tenant", "tenantcode", "x-tenant-code"].includes(name) && value !== tenant;
        }))
      fail();
    const admittedHeaders = {
      authorization,
      "x-enterprise-code": entCode,
      ...(idempotencyKey === undefined ? {} : { "idempotency-key": idempotencyKey }),
    };
    const request = {
      moduleName: "import", method: "POST", secured: true, router: route,
      requestId: originalRequest.requestId, parentRequestId: originalRequest.parentRequestId,
      tenant, entCode, authData, authToken: token, idempotencyKey, body,
      httpRequest: { headers: admittedHeaders, body },
    };
    logger.inheritRequestPrivacy(request, originalRequest);
    const signedActor = structuredClone(authData);
    const selectedBody = structuredClone(body);
    const admit = () => {
      if (request.tenant !== tenant || request.entCode !== entCode ||
          request.idempotencyKey !== idempotencyKey || !isDeepStrictEqual(request.body, selectedBody) ||
          !isDeepStrictEqual(request.httpRequest?.body, selectedBody) ||
          originalRequest.tenant !== tenant || !isDeepStrictEqual(originalRequest.authData, signedActor) ||
          !isDeepStrictEqual(request.authData, signedActor) || NODICS.getRouter(routeName, "import") !== route ||
          route.active !== true || !router.isApiExposureEnabled(category, {
            route, requireAdmission: route.apiExposure?.requireAdmission === true,
          }) || (SERVICE.DefaultRouterOperationService.isPrivateRoute(route) &&
                 !logger.hasPrivateCaptureProtection(request)) ||
          !secured.hasAcceptedTokenType(request) || !secured.hasAccessGroup(request) ||
          !secured.hasRoutePermission(request))
        fail();
    };
    admit();
    if (CONFIG.get("profile")?.tenantProvisioning?.enabled === true) {
      if (await SERVICE.DefaultEnterpriseHandlerService?.ensureAuthenticatedEnterprise(request) !== true) fail();
      admit();
    }
    if (dataType === "init") signedInitAdmissions.set(request, { route, tenant, signedActor, selectedBody, admit });
    return request;
  },

  /** Returns the client-safe release catalogue for the active runtime and tenant. */
  getCatalogue: async function (request) {
    let tenant = this.resolveTenant(request);
    let releases = this.discoverReleases(request && request.dataType).filter(
      (release) =>
        release.invalidManifest === true ||
        this.isDestinationCompatible(release),
    );
    let installations = await this.getInstallations(tenant);
    let byCode = Object.fromEntries(
      installations.map((item) => [item.code, item]),
    );
    return {
      code: "SUC_IMP_00000",
      data: releases.map((release) => ({
        ...this.toCatalogueItem(
          release,
          byCode[this.installationCode(tenant, release)],
          this.activeExecutions.has(tenant + ":" + release.dataType),
        ),
        allowedActions: this.clientActions(request, release.dataType),
        continuationSupported: true,
      })),
    };
  },

  /** Returns configured guided initialization profiles with current release state. */
  getInitializationProfiles: async function (request) {
    let profiles = this.initializationProfiles();
    let values = [];
    for (let code of Object.keys(profiles).sort()) {
      values.push(
        await this.buildInitializationProfile(code, profiles[code], request),
      );
    }
    return { code: "SUC_IMP_00000", data: values };
  },

  /** Returns one deterministic guided initialization plan. */
  getInitializationProfile: async function (request) {
    let code = this.profileCode(request);
    let profile = this.initializationProfiles()[code];
    if (!profile)
      throw this.error(
        "ERR_IMP_00004",
        "Initialization profile is unavailable",
      );
    return {
      code: "SUC_IMP_00000",
      data: await this.buildInitializationProfile(code, profile, request),
    };
  },

  /** Validates or executes a configured profile in its declared step order. */
  runInitializationProfile: async function (request, execute) {
    let code = this.profileCode(request);
    let definition = this.initializationProfiles()[code];
    if (!definition)
      throw this.error(
        "ERR_IMP_00004",
        "Initialization profile is unavailable",
      );
    let profile = await this.buildInitializationProfile(
      code,
      definition,
      request,
    );
    if (profile.blocked)
      throw this.error(
        "ERR_IMP_00003",
        "Initialization profile contains blocked releases",
      );
    if (execute)
      this.validateInitializationProfilePermissions(profile, request);
    let results = [];
    for (let step of profile.steps) {
      const selected = execute
        ? step.releases.filter((item) =>
            ["NOT_INSTALLED", "UPDATE_AVAILABLE", "FAILED"].includes(item.status),
          )
        : step.releases;
      if (selected.length === 0) {
        results.push({
          dataType: step.dataType,
          skipped: true,
          releases: step.releases,
        });
        continue;
      }
      let operationRequest = Object.assign({}, request, {
        releaseRequest: {
          dataType: step.dataType,
          releaseCodes: selected.map((item) => item.releaseCode),
          expectedReleases: Object.fromEntries(
            selected.map((item) => [item.releaseCode, item.version]),
          ),
        },
      });
      let result = execute
        ? await this.execute(operationRequest)
        : await this.preflight(operationRequest);
      results.push(result.data);
    }
    const confirmed = await this.buildInitializationProfile(code, definition, request);
    return {
      code: "SUC_IMP_00000",
      data: {
        profileCode: code,
        mode: execute ? "INSTALL" : "VALIDATE",
        results: results,
        profile: confirmed,
      },
    };
  },

  /** Enforces every type-specific execution permission represented by a profile. */
  validateInitializationProfilePermissions: function (profile, request) {
    const security = SERVICE.DefaultSecuredRequestPipelineService;
    const granted = request?.authData && security?.getGrantedPermissions?.(request);
    if (
      !Array.isArray(granted) || !Array.isArray(profile.requiredPermissions) ||
      profile.requiredPermissions.some((permission) =>
        typeof permission !== "string" || !permission.trim() ||
        security.isPermissionGranted?.(permission, granted) !== true)
    ) {
      throw this.error(
        "ERR_AUTH_00003",
        "Initialization profile execution permission is missing",
      );
    }
    return true;
  },

  /** Resolves manifest-owned plans on their declared owners without activating source modules. */
  ownedInitializationProfiles: function (accessSections) {
    const runtime = typeof NODICS === "undefined" ? undefined : NODICS;
    const ownership = typeof SERVICE === "undefined" ? undefined : SERVICE.DefaultDeploymentModuleOwnershipService;
    if (!ownership?.functionalModuleReceiver || !runtime?.getActiveModules) return {};
    const configuration = this.configuration();
    const active = new Set(runtime.getActiveModules() || []);
    const configured = configuration.contributions || [];
    if (!Array.isArray(configured))
      throw this.error("ERR_IMP_00003", "Data release contributions configuration must be a list");
    const contributions = new Map(configured
      .map((selector) => [selector?.moduleName, selector?.sections]));
    const providers = [...new Set([...active, ...contributions.keys()])]
      .map((name) => name && runtime.getRawModule?.(name))
      .filter((module) => module?.metaData?.nodics?.initializationProfiles === true);
    if (!providers.length) return {};
    const profileReceiver = { moduleName: CONFIG.get("profileModuleName") || "profile", publication: "OPERATIONAL" };
    const current = {
      projectCode: runtime.getEnvironmentName(),
      environment: runtime.getSelectedEnvironmentName(),
      server: runtime.getServerName(),
    };
    const isReceiver = ({ moduleName, publication }) => {
      const owner = ownership.functionalModuleReceiver(moduleName, publication);
      return active.has(moduleName) && owner && owner.projectCode === current.projectCode &&
        owner.environment === current.environment && owner.server === current.server;
    };
    const deployed = new Set(ownership.runtimeTopology()
      .filter((placement) => placement.projectCode === current.projectCode && placement.environmentCode === current.environment)
      .flatMap((placement) => placement.modules));
    const manifests = new Map();
    const manifestFor = (name) => {
      if (!manifests.has(name)) {
        const module = runtime.getRawModule(name);
        if (!module?.path) throw this.error("ERR_IMP_00003", "Initialization profile data owner is unavailable: " + name);
        const manifest = this.readAggregateManifest(module, path.join(module.path, "data", "manifest.json"));
        if (!manifest) throw this.error("ERR_IMP_00003", "Initialization profile data manifest is unavailable: " + name);
        manifests.set(name, manifest);
      }
      return manifests.get(name);
    };
    const profiles = {};
    const seen = new Set();
    const explicit = new Set(this.selectedStartupProfileCodes(configuration.types?.init || {}));
    const codePattern = /^[A-Za-z][A-Za-z0-9_-]{0,127}$/;
    const modulePattern = /^[A-Za-z][A-Za-z0-9._-]{0,127}$/;
    const sourcePattern = /^(?:([A-Za-z][A-Za-z0-9._-]{0,127}):)?([A-Za-z][A-Za-z0-9_-]{0,127})$/;
    for (const module of providers) {
      const declarations = manifestFor(module.name).initializationProfiles;
      if (!declarations || Object.getPrototypeOf(declarations) !== Object.prototype ||
          !Object.keys(declarations).length || Object.keys(declarations).length > 32)
        throw this.error("ERR_IMP_00003", "Initialization profile declarations are invalid: " + module.name);
      for (const [code, declaration] of Object.entries(declarations)) {
        const reference = declaration && typeof declaration.template === "string" && declaration.template.match(sourcePattern);
        if (!codePattern.test(code) || !reference || Object.getPrototypeOf(declaration) !== Object.prototype ||
            Object.keys(declaration).some((field) =>
              !["template", "receiver", "sampleReleases", "startup", "includeAccessDefinitions",
                "label", "description", "completionMessage"].includes(field)) ||
            ["startup", "includeAccessDefinitions"].some((field) =>
              declaration[field] !== undefined && typeof declaration[field] !== "boolean") ||
            ((declaration.startup || declaration.includeAccessDefinitions) &&
              (module.metaData.nodics.kind !== "capability" || declaration.receiver !== undefined)))
          throw this.error("ERR_IMP_00003", "Initialization profile declaration is invalid: " + code);
        const { template: templateCode, receiver, sampleReleases, ...overrides } = declaration;
        if (receiver !== undefined &&
            (!receiver || Object.getPrototypeOf(receiver) !== Object.prototype ||
              Object.keys(receiver).length !== 2 || typeof receiver.moduleName !== "string" ||
              !modulePattern.test(receiver.moduleName) ||
              !["OPERATIONAL", "STAGED", "ONLINE"].includes(receiver.publication)))
          throw this.error("ERR_IMP_00003", "Initialization profile receiver is invalid: " + code);
        const activeProvider = active.has(module.name);
        if ((!activeProvider && !receiver) || !isReceiver(receiver || profileReceiver)) continue;
        const template = manifestFor(reference[1] || module.name).initializationProfileTemplates?.[reference[2]];
        if (!template || Object.getPrototypeOf(template) !== Object.prototype ||
            Object.keys(template).some((field) => !["label", "description", "completionMessage", "steps", "stepDefaults"].includes(field)))
          throw this.error("ERR_IMP_00003", "Initialization profile data template is invalid: " + code);
        const { stepDefaults, ...definition } = template;
        if (stepDefaults !== undefined) {
          if (typeof stepDefaults !== "string" || !codePattern.test(stepDefaults) || definition.steps !== undefined)
            throw this.error("ERR_IMP_00003", "Initialization profile step defaults are invalid: " + code);
          definition.steps = configuration.initializationProfileDefaults?.[stepDefaults]?.steps;
        }
        if (sampleReleases !== undefined) {
          if (!activeProvider || module.metaData.nodics.kind !== "content-pack" ||
              !Array.isArray(definition.steps) || !Array.isArray(sampleReleases) || !sampleReleases.length ||
              sampleReleases.length > 256 || new Set(sampleReleases).size !== sampleReleases.length ||
              sampleReleases.some((releaseCode) => {
                const release = typeof releaseCode === "string" && releaseCode.match(sourcePattern);
                if (!release || release[1] !== module.name) return true;
                const section = manifestFor(module.name).sections[release[2]];
                return section?.kind !== "DATA_RELEASE" || section.dataType !== "sample" ||
                  section.selectionPolicy !== "EXPLICIT";
              }))
            throw this.error("ERR_IMP_00003", "Initialization profile Sample releases are invalid: " + code);
          definition.steps = [...definition.steps, { dataType: "sample", releaseCodes: sampleReleases }];
        }
        if (!activeProvider) {
          const allowed = contributions.get(module.name);
          if (!Array.isArray(definition.steps))
            throw this.error("ERR_IMP_00003", "Initialization profile data template has no steps: " + code);
          const roots = definition.steps.flatMap((step) => step?.releaseCodes || [])
            .filter((releaseCode) => typeof releaseCode === "string" && releaseCode.startsWith(module.name + ":"));
          if (!roots.length || !Array.isArray(allowed) ||
              !roots.every((releaseCode) => allowed.includes(releaseCode.split(":")[1]))) continue;
        }
        if (seen.has(code))
          throw this.error("ERR_IMP_00003", "Initialization profile declaration is duplicated: " + code);
        seen.add(code);
        const profile = { ...definition, ...overrides, dataTemplate: templateCode };
        const override = configuration.initializationProfiles?.[code];
        const derive = accessSections && profile.includeAccessDefinitions === true &&
          override?.enabled !== false && override?.includeAccessDefinitions !== false && override?.steps === undefined;
        const checkDeployment = profile.startup && !explicit.has(code);
        if (derive || checkDeployment) {
          const present = this.startupProfileDeployed(profile, deployed, manifestFor, derive ? accessSections : undefined);
          if (!present && checkDeployment) continue;
        }
        profiles[code] = profile;
      }
    }
    return profiles;
  },

  /** Check the complete Init graph before exposing any of its pinned access prerequisites. */
  startupProfileDeployed: function (profile, deployed, manifestFor, accessSections) {
    const releaseCode = /^[A-Za-z][A-Za-z0-9._-]{0,127}:[A-Za-z][A-Za-z0-9_-]{0,127}$/;
    if (!Array.isArray(profile.steps) || !profile.steps.length || profile.steps.length > 32 ||
        profile.steps.some((step) => step?.dataType !== "init" || !Array.isArray(step.releaseCodes) ||
          !step.releaseCodes.length || step.releaseCodes.length > 256 ||
          step.releaseCodes.some((code) => typeof code !== "string" || !releaseCode.test(code))))
      throw this.error("ERR_IMP_00003", "Startup data profile must declare exact Init releases");
    const visited = new Set();
    const maximumReleases = this.releaseLimit("maximumModulesPerRun");
    const pending = profile.steps.flatMap((step) => step.releaseCodes);
    const pins = [];
    while (pending.length) {
      const code = pending.pop();
      if (visited.has(code)) continue;
      if (visited.size >= maximumReleases)
        throw this.error("ERR_IMP_00003", "Startup data profile exceeds the release limit");
      visited.add(code);
      const [module, sectionCode] = code.split(":");
      if (!deployed.has(module)) return false;
      const section = manifestFor(module).sections[sectionCode];
      if (section?.kind !== "DATA_RELEASE" || section.dataType !== "init")
        throw this.error("ERR_IMP_00003", "Startup data profile release is unavailable: " + code);
      for (const prerequisite of this.validatePrerequisites(section.prerequisites)) {
        pending.push(prerequisite.moduleName + ":" + prerequisite.sectionCode);
        if (accessSections) pins.push(prerequisite);
      }
    }
    for (const pin of pins) {
      const { moduleName, sectionCode } = pin;
      const section = manifestFor(moduleName).sections[sectionCode];
      if (section.version !== pin.version || !section.files ||
          this.releaseFileChecksum(section.files, this.validatePrerequisites(section.prerequisites)) !== pin.checksum)
        throw this.error("ERR_IMP_00003", "Access prerequisite does not match its owner manifest: " + moduleName + ":" + sectionCode);
      if (section.owningDomain !== moduleName || section.destinationRole !== "PLATFORM" ||
          section.lifecycle !== "REFERENCE" || section.selectionPolicy !== "EXPLICIT" || section.installer) continue;
      if (!accessSections.has(moduleName)) accessSections.set(moduleName, new Set());
      accessSections.get(moduleName).add(sectionCode);
    }
    return true;
  },

  /** Projects only the profile identities used by environment tooling. */
  initializationProfileMetadata: function () {
    return Object.entries(this.initializationProfiles()).map(([code, profile]) =>
      ({ code, template: profile.template || profile.dataTemplate?.split(":").pop() }));
  },

  /** Validates effective owner and explicitly configured profiles and removes disabled profiles. */
  initializationProfiles: function (owned = this.ownedInitializationProfiles()) {
    let configured = this.configuration().initializationProfiles || {};
    if (!configured || typeof configured !== "object" || Array.isArray(configured)) {
      throw this.error(
        "ERR_IMP_00003",
        "Initialization profiles configuration is invalid",
      );
    }
    let result = {};
    Object.entries({ ...owned, ...configured }).forEach((entry) => {
      let code = entry[0],
        profile = entry[1];
      if (profile && profile.enabled === false) return;
      const defaultsFromData = owned[code];
      if (profile && defaultsFromData && (profile.template === undefined ||
          profile.template === defaultsFromData.dataTemplate || profile.template === code))
        profile = { ...defaultsFromData, ...profile, template: undefined };
      if (profile && profile.template !== undefined) {
        const defaults =
          this.configuration().initializationProfileDefaults || {};
        if (
          typeof profile.template !== "string" ||
          !Object.prototype.hasOwnProperty.call(defaults, profile.template)
        ) {
          throw this.error(
            "ERR_IMP_00003",
            "Initialization profile template is unavailable: " + code,
          );
        }
        profile = Object.assign({}, defaults[profile.template], profile);
      }
      let validText = (value, maximum) =>
        typeof value === "string" &&
        value === value.trim() &&
        value.length > 0 &&
        value.length <= maximum &&
        !/[<>\u0000-\u001F\u007F]/.test(value);
      let releaseCodePattern =
        /^[A-Za-z][A-Za-z0-9._-]{0,127}:[A-Za-z][A-Za-z0-9_-]{0,127}$/;
      let invalidStep =
        Array.isArray(profile && profile.steps) &&
        profile.steps.some(
          (step) =>
            !step ||
            !["init", "core", "sample"].includes(step.dataType) ||
            (step.releaseCodes !== undefined &&
              (!Array.isArray(step.releaseCodes) ||
                step.releaseCodes.length === 0 ||
                step.releaseCodes.length > 256 ||
                new Set(step.releaseCodes).size !== step.releaseCodes.length ||
                step.releaseCodes.some(
                  (releaseCode) =>
                    typeof releaseCode !== "string" ||
                    !releaseCodePattern.test(releaseCode),
                ))),
        );
      if (
        !/^[A-Za-z][A-Za-z0-9_-]{0,127}$/.test(code) ||
        !profile ||
        typeof profile !== "object" ||
        (profile.includeAccessDefinitions !== undefined &&
          typeof profile.includeAccessDefinitions !== "boolean") ||
        !validText(profile.label, 160) ||
        !validText(profile.description, 600) ||
        !validText(profile.completionMessage, 600) ||
        !Array.isArray(profile.steps) ||
        profile.steps.length === 0 ||
        profile.steps.length > 3 ||
        invalidStep ||
        new Set(profile.steps.map((step) => step && step.dataType)).size !==
          profile.steps.length
      ) {
        throw this.error(
          "ERR_IMP_00003",
          "Initialization profile configuration is invalid: " + code,
        );
      }
      result[code] = profile;
    });
    return result;
  },

  /** Builds a profile exclusively from the authoritative release catalogue. */
  buildInitializationProfile: async function (code, definition, request) {
    let tenant = this.resolveTenant(request);
    let installations = await this.getInstallations(tenant);
    let installedByCode = Object.fromEntries(
      installations.map((item) => [item.code, item]),
    );
    let steps = definition.steps.map((step, index) => {
      let releases = this.discoverReleases(step.dataType);
      if (step.releaseCodes) {
        let requested = new Set(step.releaseCodes);
        releases = releases.filter((release) =>
          requested.has(release.releaseCode),
        );
        if (releases.length !== requested.size)
          throw this.error(
            "ERR_IMP_00004",
            "Initialization profile release is unavailable: " + code,
          );
        releases.forEach((release) => this.validateDestination(release));
      } else {
        releases = releases.filter(
          (release) =>
            release.selectionPolicy !== "EXPLICIT" &&
            this.isDestinationCompatible(release),
        );
      }
      return {
        order: index + 1,
        dataType: step.dataType,
        releases: releases.map((release) => ({
          ...this.toCatalogueItem(
            release,
            installedByCode[this.installationCode(tenant, release)],
            this.activeExecutions.has(tenant + ":" + release.dataType),
          ),
          allowedActions: this.clientActions(request, release.dataType),
        })),
      };
    });
    let releases = steps.flatMap((step) => step.releases);
    let moduleIndex = this.profileModuleIndex(releases);
    let requiredPermissions = [
      ...new Set(
        steps
          .filter((step) => step.releases.length > 0)
          .map((step) => "import." + step.dataType + ".run"),
      ),
    ];
    return {
      profileCode: code,
      label: String(definition.label),
      description: String(definition.description),
      completionMessage: String(definition.completionMessage),
      publicationContext: (CONFIG.get("runtimeRole") || {}).publication,
      moduleIndex: moduleIndex,
      status:
        releases.length > 0 &&
        releases.every((item) => item.status === "CURRENT")
          ? "CURRENT"
          : releases.some((item) =>
                ["INVALID_RELEASE", "DOWNGRADE_AVAILABLE"].includes(
                  item.status,
                ),
              )
            ? "BLOCKED"
            : releases.some((item) => item.status === "RUNNING")
              ? "RUNNING"
              : "ACTION_REQUIRED",
      blocked: releases.some((item) =>
        ["INVALID_RELEASE", "DOWNGRADE_AVAILABLE"].includes(item.status),
      ),
      allowedActions: this.clientActions(
        request,
        "profile",
        requiredPermissions,
      ),
      requiredPermissions: requiredPermissions,
      steps: steps,
    };
  },

  /** Tests implicit profile discovery against the current semantic destination without weakening explicit validation. */
  isDestinationCompatible: function (release) {
    try {
      return this.validateDestination(release);
    } catch (error) {
      return false;
    }
  },

  /** Resolves the earliest owning module index represented by a guided profile. */
  profileModuleIndex: function (releases) {
    let indexes = [
      ...new Set(
        (releases || [])
          .map((release) => release.moduleIndex)
          .filter((index) => typeof index === "string" && index.trim()),
      ),
    ];
    return indexes.sort(this.compareModuleIndex)[0];
  },

  /** Sorts hierarchical module index values without adding a profile-specific order. */
  compareModuleIndex: function (left, right) {
    let leftParts = String(left || "")
      .split(".")
      .map((value) => Number(value) || 0);
    let rightParts = String(right || "")
      .split(".")
      .map((value) => Number(value) || 0);
    let length = Math.max(leftParts.length, rightParts.length);
    for (let index = 0; index < length; index++) {
      let difference = (leftParts[index] || 0) - (rightParts[index] || 0);
      if (difference !== 0) return difference;
    }
    return String(left || "").localeCompare(String(right || ""));
  },

  /** Resolves a bounded route-owned profile identifier. */
  profileCode: function (request) {
    let params =
      (request && request.httpRequest && request.httpRequest.params) ||
      (request && request.params) ||
      {};
    let code = String(
      params.profileCode || (request && request.profileCode) || "",
    );
    if (!/^[A-Za-z][A-Za-z0-9_-]{0,127}$/.test(code))
      throw this.error(
        "ERR_IMP_00003",
        "Initialization profile code is invalid",
      );
    return code;
  },

  /** Lets the native Platform administrator prepare the fixed tenant-local group using normal Init receipts. */
  setupSampleOperator: async function (request, install) {
    const input = request.httpRequest?.body;
    if (
      !input ||
      Object.keys(input).sort().join(",") !==
        "enterpriseCode,expectedVersion" ||
      typeof input.enterpriseCode !== "string" ||
      !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(input.enterpriseCode) ||
      typeof input.expectedVersion !== "string" ||
      !/^\d+\.\d+\.\d+$/.test(input.expectedVersion)
    ) {
      throw this.error(
        "ERR_IMP_00003",
        "Select an exact enterprise and Sample Import Operator release version",
      );
    }
    return this.setupTenantAccessRelease(
      request,
      input,
      "import:specialAccessGroups",
      install,
    );
  },

  /** Installs one explicit group-only Init release in an admitted business tenant. */
  setupTenantGroups: async function (request, install) {
    const input = request.httpRequest?.body;
    if (
      !input ||
      Object.keys(input).sort().join(",") !==
        "enterpriseCode,expectedVersion,releaseCode" ||
      typeof input.enterpriseCode !== "string" ||
      !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(input.enterpriseCode) ||
      typeof input.expectedVersion !== "string" ||
      !/^\d+\.\d+\.\d+$/.test(input.expectedVersion) ||
      typeof input.releaseCode !== "string" ||
      !/^[A-Za-z][A-Za-z0-9._-]{0,127}:[A-Za-z][A-Za-z0-9_-]{0,127}$/.test(
        input.releaseCode,
      )
    ) {
      throw this.error(
        "ERR_IMP_00003",
        "Select an exact enterprise and tenant group release version",
      );
    }
    return this.setupTenantAccessRelease(
      request,
      input,
      input.releaseCode,
      install,
      true,
    );
  },

  /** Resolves the target from the governed directory while preserving the original Platform actor. */
  setupTenantAccessRelease: async function (
    request,
    input,
    releaseCode,
    install,
    groupOnly = false,
  ) {
    const governance = SERVICE.DefaultIdentityCatalogueGovernanceService;
    const directory = SERVICE.DefaultEnterpriseManagementService;
    const runtime = SERVICE.DefaultEnterpriseHandlerService;
    if (
      !governance?.authorize ||
      !directory?.retrieveEnterpriseForAccess ||
      !runtime?.isEnterpriseRuntimeReady
    ) {
      throw this.error(
        "ERR_IMP_00004",
        "Profile tenant setup authority is unavailable",
      );
    }
    await governance.authorize(request);
    const { enterprise, tenantCode } =
      await directory.retrieveEnterpriseForAccess(input.enterpriseCode);
    if (
      enterprise?.code !== input.enterpriseCode ||
      enterprise.active !== true ||
      typeof tenantCode !== "string" ||
      !tenantCode ||
      enterprise.tenant?.code !== tenantCode ||
      enterprise.tenant.active !== true ||
      tenantCode === (CONFIG.get("defaultTenant") || "default") ||
      !runtime.isEnterpriseRuntimeReady(enterprise)
    ) {
      throw this.error(
        "ERR_IMP_00003",
        "The selected business enterprise is not ready for tenant access setup",
      );
    }
    const scopedRequest = {
      ...request,
      tenant: tenantCode,
      releaseRequest: {
        dataType: "init",
        releaseCodes: [releaseCode],
        expectedReleases: { [releaseCode]: input.expectedVersion },
      },
    };
    tenantAccessRequests.set(scopedRequest, {
      tenant: tenantCode, sourceTenant: request.tenant, actor: request.authData,
    });
    try {
      const plan = groupOnly ? await this.preparePlan(scopedRequest) : undefined;
      if (
        plan &&
        (plan.tenant !== tenantCode ||
          !plan.releases.some(
            (release) =>
              release.releaseCode === releaseCode &&
              release.selectionPolicy === "EXPLICIT",
          ) ||
          plan.releases.some((release) => {
            if (release.installer) return true;
            const targets = this.releaseDestinationTargets(release);
            return (
              !targets.length ||
              targets.some(
                (target) =>
                  target.moduleName !== "profile" ||
                  target.schemaName !== "userGroup" ||
                  target.operation !== "ensureReferenceAll" ||
                  target.tenants !== undefined,
              )
            );
          }))
      ) {
        throw this.error(
          "ERR_IMP_00003",
          "Tenant access setup requires insert-only Profile groups in the selected tenant",
        );
      }
      const result = install
        ? await this.execute(scopedRequest, plan)
        : await this.preflight(scopedRequest, plan);
      return {
        ...result,
        data: { ...result.data, enterpriseCode: enterprise.code },
      };
    } finally {
      tenantAccessRequests.delete(scopedRequest);
    }
  },

  /** Validates a requested immutable plan without executing import handlers or persisting imported business data. */
  preflight: async function (request, preparedPlan) {
    let plan = preparedPlan || (await this.preparePlan(request));
    let operationReleases = await this.operationReleases(plan, "AVAILABLE");
    let executablePlan = this.executablePlan(plan, operationReleases);
    for (const release of executablePlan.releases)
      await this.resolveCompositionSources(plan, release, true);
    const contributionPlans = await this.preflightContributions(request, plan);
    const ownerPrerequisite = await this.preflightOwnerSampleOperations(request, plan, executablePlan.releases);
    const ready = !ownerPrerequisite && contributionPlans.every((item) => item.ready === true);
    let dryRun = this.buildDryRunSummary(
      plan,
      operationReleases,
      executablePlan,
    );
    if (ready) await this.addRecordPreviews(request, executablePlan, dryRun);
    let validation = {
      validationOnly: true,
      importExecuted: false,
      ready: ready,
      skipped: executablePlan.releases.length === 0,
      reason: ownerPrerequisite || (!ready ? "Selected contribution plans are blocked; review owner evidence"
        : executablePlan.releases.length === 0
          ? "Selected data releases are already current"
          : "Data release plan validated; no import execution was performed"),
    };
    return {
      code: "SUC_IMP_00000",
      data: {
        dataType: plan.dataType,
        tenant: plan.tenant,
        releases: operationReleases,
        ...(plan.requestSelection ? { selection: plan.requestSelection } : {}),
        validation: validation,
        referenceReleases: this.publicReferenceReleases(plan),
        dryRun: dryRun,
        contributionPlans: contributionPlans,
        ...(SERVICE.DefaultDataReleaseExecutionService
          ? {
              continuationSupported: true,
              execution: await SERVICE.DefaultDataReleaseExecutionService.find(
                request,
                plan,
              ),
            }
          : {}),
      },
    };
  },

  /** Invokes only configured read-only installer hooks, including current receipts, using qualified descriptors. */
  preflightContributions: async function (request, plan) {
    const results = [];
    for (const release of plan.releases.filter((item) => item.installer)) {
      const providerName = (this.configuration().installers || {})[
        release.installer
      ];
      const provider = providerName && SERVICE[providerName];
      if (!provider || typeof provider.preflightContribution !== "function") {
        throw this.error(
          "ERR_IMP_00003",
          "Data release installer preflight is unavailable: " +
            release.installer,
        );
      }
      const result = await provider.preflightContribution(
        Object.assign({}, request, {
          tenant: plan.tenant,
          contribution: release,
        }),
      );
      if (!result || typeof result.ready !== "boolean") {
        throw this.error(
          "ERR_IMP_00003",
          "Data release installer preflight result is invalid",
        );
      }
      results.push(
        Object.assign({}, result, { releaseCode: release.releaseCode }),
      );
    }
    return results;
  },

  /** Matches one exact signed tenant against an immutable contribution's declared scope. */
  matchesContributionTenant: function (payload, tenant, { portable = false } = {}) {
    const isTenant = value => typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(value);
    if (!isTenant(tenant)) return false;
    const portableEnvelope = portable && [3, 4].includes(payload?.contractVersion);
    if (payload?.contractVersion === 1 || (portableEnvelope && Object.hasOwn(payload, "tenant")))
      return Object.hasOwn(payload, "tenant") &&
        !Object.hasOwn(payload, "tenants") && payload.tenant === tenant;
    const tenants = payload?.tenants;
    return (payload?.contractVersion === 2 || portableEnvelope) && !Object.hasOwn(payload, "tenant") &&
      Array.isArray(tenants) && tenants.length > 0 && tenants.length <= 100 &&
      new Set(tenants).size === tenants.length && Array.from(tenants).every(isTenant) &&
      tenants.includes(tenant);
  },

  /**
   * Reads detached JSON for a fixed owner installer from an exact current DATA_RELEASE.
   * @param {Object} contribution Qualified release metadata, never a filesystem path.
   * @param {string} installerCode Caller-owned installer identity.
   * @param {string} payloadName Caller-owned JSON basename.
   * @returns {Promise<*>} Fresh JSON after destination, containment and full checksum checks.
   */
  readContributionPayload: async function (
    contribution,
    installerCode,
    payloadName,
  ) {
    return this.readContributionSourcePayload(contribution, installerCode, payloadName);
  },

  /** Checks one immutable contribution source without authorizing its use or running an installer. */
  readContributionSourcePayload: function (
    contribution,
    installerCode,
    payloadName,
    { catalogue = false } = {},
  ) {
    const fail = () =>
      this.error(
        "ERR_IMP_00003",
        "Contribution payload is invalid, unavailable or changed",
      );
    try {
      if (
        !contribution ||
        typeof contribution !== "object" ||
        !/^[A-Z][A-Z0-9_]{1,63}$/.test(installerCode || "") ||
        typeof payloadName !== "string" ||
        !/^[A-Za-z0-9][A-Za-z0-9._-]{0,122}\.json$/.test(payloadName) ||
        !/^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(
          contribution.moduleName || "",
        ) ||
        !/^(init|core|sample)(-v\d{3})?$/.test(contribution.sourceRoot || "") ||
        contribution.installer !== installerCode ||
        !(this.configuration().installers || {})[installerCode]
      )
        throw fail();
      this.validateDataType(contribution.dataType);
      if (!catalogue) this.validateTypePolicy(contribution.dataType);
      const selector = this.discoveryOwners(contribution.dataType).find(
        (item) => item.moduleName === contribution.moduleName,
      );
      if (
        !selector || selector.workspaceBaselines ||
        (!selector.active &&
          !selector.sections.includes(contribution.sectionCode))
      )
        throw fail();
      const owner = NODICS.getRawModule(contribution.moduleName);
      if (!owner || owner.name !== contribution.moduleName || !owner.path)
        throw fail();
      const identity = this.contributionSourceSnapshot(
        owner,
        contribution.sourceRoot,
        [],
      );
      const matches = this.discoverReleases(contribution.dataType).filter(
        (release) => release.releaseCode === contribution.releaseCode,
      );
      if (matches.length !== 1) throw fail();
      const current = matches[0];
      if (
        current.invalidManifest ||
        !current.installer ||
        [
          "releaseCode",
          "moduleName",
          "sectionCode",
          "dataType",
          "version",
          "checksum",
          "installer",
          "sourceRoot",
          "destinationRole",
          "lifecycle",
          "selectionPolicy",
          "owningDomain",
        ].some(
          (key) =>
            typeof contribution[key] !== "string" ||
            contribution[key] !== current[key],
        ) ||
        !Array.isArray(contribution.environmentScope) ||
        JSON.stringify(contribution.environmentScope) !==
          JSON.stringify(current.environmentScope)
      )
        throw fail();
      if (!catalogue) this.validateDestination(current);
      const manifest = this.readAggregateManifest(
        owner,
        path.join(owner.path, "data", "manifest.json"),
      );
      const section = manifest && manifest.sections[current.sectionCode];
      if (
        !section ||
        section.kind !== "DATA_RELEASE" ||
        section.installer !== installerCode
      )
        throw fail();
      this.validateLifecycleMetadata(
        section,
        current.moduleName,
        current.dataType,
        true,
      );
      const names = current.declaredFiles;
      if (
        !Array.isArray(names) ||
        names.length === 0 ||
        new Set(names).size !== names.length
      )
        throw fail();
      const payloads = names.filter(
        (name) => path.posix.basename(name) === payloadName,
      );
      if (payloads.length !== 1) throw fail();
      const payload = payloads[0];
      const declared = Object.keys(section.files || {}).map((name) =>
        name.startsWith(current.sourceRoot + "/")
          ? name
          : current.sourceRoot + "/" + name,
      );
      if (
        !declared.includes(payload) ||
        new Set(declared).size !== declared.length ||
        declared.some(
          (name) =>
            name.includes("\\") ||
            name
              .split("/")
              .some((part) => !part || part === "." || part === "..") ||
            !names.includes(name),
        )
      )
        throw fail();
      const before = this.contributionSourceSnapshot(
        owner,
        current.sourceRoot,
        names,
      );
      const after = this.contributionSourceSnapshot(
        owner,
        current.sourceRoot,
        names,
      );
      if (
        !identity.manifest.equals(before.manifest) ||
        !before.manifest.equals(after.manifest) ||
        before.files.size !== after.files.size ||
        [...before.files].some(
          ([name, bytes]) => !after.files.get(name)?.equals(bytes),
        )
      )
        throw fail();
      const hashes = names
        .slice()
        .sort()
        .map((name) => {
          if (
            typeof name !== "string" ||
            name.includes("\\") ||
            name
              .split("/")
              .some((part) => !part || part === "." || part === "..") ||
            !name.startsWith(current.sourceRoot + "/") ||
            !after.files.has(name)
          )
            throw fail();
          return (
            name +
            ":" +
            crypto
              .createHash("sha256")
              .update(after.files.get(name))
              .digest("hex")
          );
        });
      if (
        crypto
          .createHash("sha256")
          .update(hashes.join("|"))
          .update(
            current.prerequisites?.length
              ? "|prerequisites:" + JSON.stringify(current.prerequisites)
              : "",
          )
          .digest("hex") !== current.checksum
      )
        throw fail();
      const bytes = after.files.get(payload);
      const limit =
        this.releaseLimit("maximumContributionPayloadBytes");
      if (bytes.length > limit) throw fail();
      return JSON.parse(bytes.toString("utf8"));
    } catch (error) {
      // Filesystem and parser exceptions may contain paths or payload fragments.
      throw fail();
    }
  },

  /** Captures only selected declared bytes and their identity manifest without following symlinks. */
  contributionSourceSnapshot: function (owner, sourceRoot, declaredFiles, recoveryRelease) {
    const fail = () =>
      this.error(
        "ERR_IMP_00003",
        "Contribution source is invalid or exceeds its bounds",
      );
    const maximumBytes = this.releaseLimit("maximumContributionBytes");
    const maximumPayload = this.releaseLimit("maximumContributionPayloadBytes");
    const maximumFiles = this.releaseLimit("maximumFilesPerRelease");
    if (
      !Array.isArray(declaredFiles) ||
      declaredFiles.length > maximumFiles ||
      new Set(declaredFiles).size !== declaredFiles.length
    )
      throw fail();
    const ownerRoot = fs.realpathSync(owner.path);
    const dataRoot = path.join(ownerRoot, "data");
    const folder = path.join(dataRoot, sourceRoot);
    let totalBytes = 0;
    const checked = (file, directory) => {
      const stat = fs.lstatSync(file);
      if (
        stat.isSymbolicLink() ||
        fs.realpathSync(file) !== file ||
        (directory ? !stat.isDirectory() : !stat.isFile())
      )
        throw fail();
      return stat;
    };
    checked(dataRoot, true);
    checked(folder, true);
    const read = (file) => {
      const stat = checked(file, false);
      if (stat.size > maximumPayload || stat.size > maximumBytes - totalBytes)
        throw fail();
      const fd = fs.openSync(
        file,
        fs.constants.O_RDONLY |
          fs.constants.O_NOFOLLOW |
          fs.constants.O_NONBLOCK,
      );
      try {
        const opened = fs.fstatSync(fd);
        if (
          !opened.isFile() ||
          opened.dev !== stat.dev ||
          opened.ino !== stat.ino ||
          opened.size !== stat.size
        )
          throw fail();
        const buffer = Buffer.alloc(stat.size + 1);
        let length = 0,
          count;
        while (
          (count = fs.readSync(
            fd,
            buffer,
            length,
            buffer.length - length,
            null,
          )) > 0
        ) {
          length += count;
          if (length > stat.size) throw fail();
        }
        const final = checked(file, false);
        if (
          length !== stat.size ||
          final.dev !== stat.dev ||
          final.ino !== stat.ino ||
          final.size !== stat.size ||
          final.mtimeMs !== stat.mtimeMs ||
          final.ctimeMs !== stat.ctimeMs
        )
          throw fail();
        totalBytes += length;
        return buffer.subarray(0, length);
      } finally {
        fs.closeSync(fd);
      }
    };
    const manifest = read(path.join(dataRoot, "manifest.json"));
    let retained;
    if (retainedFirstInstallSources.has(recoveryRelease)) {
      retained = JSON.parse(manifest).retainedRoots?.[sourceRoot];
      const section = retained?.sections?.[recoveryRelease.sectionCode];
      if (!section?.files || section.version !== recoveryRelease.version ||
          this.releaseFileChecksum(section.files, this.validatePrerequisites(section.prerequisites)) !== recoveryRelease.checksum)
        throw fail();
    }
    const files = new Map();
    for (const name of declaredFiles) {
      if (
        typeof name !== "string" ||
        name.includes("\\") ||
        !name.startsWith(sourceRoot + "/")
      )
        throw fail();
      const segments = name.split("/");
      if (
        segments.length > 32 ||
        segments.some((part) => !part || part === "." || part === "..")
      )
        throw fail();
      let directory = dataRoot;
      for (const segment of segments.slice(0, -1)) {
        directory = path.join(directory, segment);
        checked(directory, true);
      }
      files.set(name, this.retainedMemberBytes(read(path.join(dataRoot, name)), name, retained));
    }
    return { manifest, files };
  },

  /** Builds a release-level dry-run summary without claiming row-level import effects. */
  buildDryRunSummary: function (plan, operationReleases, executablePlan) {
    const executableCodes = new Set(
      (executablePlan.releases || []).map((release) => release.releaseCode),
    );
    const outcomes = operationReleases.map((release) =>
      this.dryRunReleaseOutcome(release, executableCodes),
    );
    const publicationFollowUps = operationReleases
      .map((release) => this.dryRunPublicationFollowUp(release))
      .filter(Boolean);
    const summary = {
      install: outcomes.filter((outcome) => outcome.operation === "INSTALL")
        .length,
      update: outcomes.filter((outcome) => outcome.operation === "UPDATE")
        .length,
      retry: outcomes.filter((outcome) => outcome.operation === "RETRY").length,
      skip: outcomes.filter((outcome) => outcome.operation === "SKIP_CURRENT")
        .length,
      blocked: outcomes.filter((outcome) => outcome.operation === "BLOCKED")
        .length,
      wait: outcomes.filter((outcome) => outcome.operation === "WAIT").length,
    };
    const messages = [];
    if (operationReleases.length === 0) {
      messages.push("No data release matched this dry-run selection.");
    } else if ((executablePlan.releases || []).length === 0) {
      messages.push(
        "Every selected data release is already current; no import will run.",
      );
    } else {
      messages.push(
        "Dry-run validated the selected release plan. No data was imported.",
      );
    }
    if (summary.blocked > 0)
      messages.push(
        "Repair blocked releases before they can be installed or updated.",
      );
    if (summary.wait > 0)
      messages.push(
        "Wait for running imports to complete, then refresh readiness.",
      );
    if (publicationFollowUps.length > 0)
      messages.push(
        "One or more selected releases require governed publication before Online users can see the change.",
      );
    return {
      mode: "VALIDATE",
      validationOnly: true,
      importExecuted: false,
      dataType: plan.dataType,
      tenant: plan.tenant,
      totalReleases: operationReleases.length,
      executableReleases: (executablePlan.releases || []).length,
      alreadyCurrent: outcomes.filter(
        (outcome) => outcome.operation === "SKIP_CURRENT",
      ).length,
      blockedReleases: summary.blocked,
      summary: summary,
      outcomes: outcomes,
      publicationFollowUps: publicationFollowUps,
      messages: messages,
    };
  },

  /** Use the import pipeline's target resolution without a mutable import run or execution context. */
  previewBinding: function (request, target) {
    if (target.enabled !== true || target.indexName || !target.schemaName || !target.operation ||
        !NODICS.getActiveModules().includes(target.moduleName) || !Array.isArray(target.userGroups) ||
        !Array.isArray(request.authData.userGroups)) return;
    const groups = this.operatorGroupCodes(request.authData);
    if (!target.userGroups.some(code => groups.includes(code))) return;
    const schema = NODICS.getModule(target.moduleName)?.rawSchema?.[target.schemaName];
    const operations = schema?.dataReleaseOperations;
    if (!operations || !Object.hasOwn(operations, target.operation)) return;
    const operation = operations[target.operation];
    if (!operation || !Object.hasOwn(operation, "preview")) return;
    const preview = operation.preview;
    if (typeof preview !== "string" || !/^Default[A-Za-z0-9]+Service\.[a-z][A-Za-z0-9]*$/.test(preview)) return;
    const tenants = SERVICE.DefaultFileDataImportProcessService.resolveTargetTenants({ tenant: request.tenant }, { options: target });
    if (tenants.length !== 1 || tenants[0] !== request.tenant) return;
    const [service, method] = preview.split(".");
    const owner = SERVICE[service];
    if (typeof owner?.[method] !== "function") return;
    return { owner, method: owner[method] };
  },

  /** Estimates generated code-keyed upserts only for opt-in owner schemas and exact header keys. */
  previewKeyedSaves: async function (request, schemaName, query) {
    const { tenant, authData, models } = request;
    const keys = Object.keys(query || {}).sort().join(",");
    if (!["code", "code,tenant"].includes(keys) || query.code !== "$code" ||
        (keys === "code,tenant" && query.tenant !== "$tenant") || !tenant || authData?.tenant !== tenant)
      return;
    const name = "Default" + schemaName[0].toUpperCase() + schemaName.slice(1) + "Service";
    const service = SERVICE[name];
    if (typeof service?.get !== "function") return;
    const counts = { create: 0, update: 0, skip: 0, error: 0 };
    const seen = new Set();
    for (const model of models) {
      const code = model?.code;
      if (typeof code !== "string" || !code.trim() || seen.has(code) ||
          (keys === "code,tenant" && model.tenant !== tenant) ||
          (model.tenant !== undefined && model.tenant !== tenant)) return;
      seen.add(code);
      const response = await service.get({ tenant, authData, query: keys === "code" ? { code } : { code, tenant },
        options: { skipItemCache: true }, searchOptions: { pageNumber: 1, pageSize: 2 } });
      if (SERVICE[name] !== service || !UTILS.isCompleteGeneratedFind(response, 1) ||
          response.result.some(row => row.code !== code ||
            ((keys === "code,tenant" || row.tenant !== undefined) && row.tenant !== tenant))) return;
      counts[response.result.length ? "update" : "create"]++;
    }
    return counts;
  },

  /** Read the signed manifest rows only for an admitted preview operation. */
  previewSource: function (request, current, target) {
    const binding = this.previewBinding(request, target);
    if (!binding) return;
    return { target, ...binding, models: this.declaredReleaseRows(current, target.dataFilePrefix) };
  },

  /** Account for every record file exactly once or keep the whole section at release granularity. */
  previewRelease: async function (request, release, outcome, seen) {
    const current = this.discoverManifestRelease(release, release.dataType);
    if (!current || current.invalidManifest || current.releaseCode !== release.releaseCode ||
        current.version !== release.version || current.checksum !== release.checksum || current.installer ||
        current.lifecycle !== "REFERENCE" || !this.isDestinationCompatible(current)) return;
    const targets = this.releaseDestinationTargets(current, true);
    if (!targets.length || new Set(targets.map(item => item.dataFilePrefix)).size !== targets.length ||
        current.declaredFiles.filter(file => file.split("/").includes("records")).length !== targets.length ||
        current.declaredFiles.some(file => !/(?:^|\/)(?:records|headers)\/.+\.js$/.test(file))) return;
    // Track conflicts per destination. Unknown operations can affect any key there.
    const sources = [];
    let overlap = false;
    for (const target of targets) {
      const destination = JSON.stringify([target.moduleName, target.schemaName]);
      if (!seen.has(destination)) seen.set(destination, new Map());
      const keys = seen.get(destination);
      if (!keys) continue;
      let source;
      try {
        source = this.previewSource(request, current, target);
      } catch {
        // Do not leak errors or read unsupported rows to infer their keys.
      }
      if (!source) {
        for (const previous of keys.values()) delete previous.recordPreview;
        seen.set(destination, null);
        continue;
      }
      sources.push(source);
      for (const model of source.models) {
        const key = model?.code;
        if (keys.has(key)) {
          delete keys.get(key).recordPreview;
          overlap = true;
        }
        keys.set(key, outcome);
      }
    }
    if (overlap || sources.length !== targets.length) return;
    const result = { version: current.version, checksum: current.checksum, total: 0, create: 0, update: 0, skip: 0, error: 0 };
    const actor = structuredClone(request.authData);
    const tenant = request.tenant;
    const admitted = source => {
      if (request.tenant !== tenant || !isDeepStrictEqual(request.authData, actor)) return false;
      const binding = this.previewBinding(request, source.target);
      return binding?.owner === source.owner && binding.method === source.method;
    };
    for (const source of sources) {
      if (!admitted(source)) return;
      const { target, owner, method, models } = source;
      const total = models.length;
      const input = structuredClone(models);
      const counts = await method.call(owner, { tenant, authData: request.authData, models: input }, target.schemaName, structuredClone(target.headerQuery));
      if (!admitted(source) || !isDeepStrictEqual(models, input)) return;
      if (!counts) return;
      const { create, update, skip, error } = counts;
      if (![create, update, skip, error].every(value => Number.isSafeInteger(value) && value >= 0) ||
          create + update + skip + error !== total) return;
      result.total += total;
      for (const field of ["create", "update", "skip", "error"]) result[field] += counts[field];
    }
    if (!sources.every(admitted)) return;
    // Keep only the bindings until the last section returns. Never retain record bodies in the summary.
    const bindings = sources.map(({ target, owner, method }) => ({ target, owner, method }));
    return { result, bindings };
  },

  /** Attach optional owner estimates only to executable Init reference sections in the verified plan. */
  addRecordPreviews: async function (request, plan, dryRun) {
    if (plan.dataType !== "init" || request.tenant !== plan.tenant ||
        !this.releaseActorEnterprise(request.authData, plan.tenant)) return;
    const seen = new Map();
    let actor;
    try {
      actor = structuredClone(request.authData);
    } catch {
      // Counts are optional. An actor we cannot pin must not prevent release planning.
      return;
    }
    const tenant = plan.tenant;
    const previews = new Map();
    for (const release of plan.releases) {
      const outcome = dryRun.outcomes.find(item => item.releaseCode === release.releaseCode);
      if (!outcome || !["INSTALL", "UPDATE", "RETRY"].includes(outcome.operation) ||
          release.dataType !== plan.dataType || release.lifecycle !== "REFERENCE" || release.installer) continue;
      try {
        const preview = await this.previewRelease(request, release, outcome, seen);
        if (preview) {
          outcome.recordPreview = preview.result;
          previews.set(outcome, preview.bindings);
        }
      } catch {
        // Optional reads cannot confer execution authority or expose private owner errors.
      }
      if (request.tenant !== tenant || plan.tenant !== tenant || !isDeepStrictEqual(request.authData, actor)) {
        for (const item of dryRun.outcomes) delete item.recordPreview;
        return;
      }
    }
    for (const [outcome, bindings] of previews) {
      if (!outcome.recordPreview) continue;
      try {
        if (bindings.every(({ target, owner, method }) => {
          const binding = this.previewBinding(request, target);
          return binding?.owner === owner && binding.method === method;
        })) continue;
      } catch {
        // Withdrawal of an owner must not invalidate release planning.
      }
      delete outcome.recordPreview;
    }
  },

  /** Projects publishable release follow-up steps without invoking nPublish. */
  dryRunPublicationFollowUp: function (release) {
    if (
      release.lifecycle !== "PUBLISHABLE" ||
      release.publicationPolicy !== "REQUIRED"
    ) {
      return undefined;
    }
    const review = release.publicationReview || {};
    return {
      releaseCode: release.releaseCode,
      displayName: release.displayName,
      moduleName: release.moduleName,
      publicationPolicy: release.publicationPolicy,
      initialPublicationPolicy: release.initialPublicationPolicy,
      targetRole: review.targetRole,
      sourceRole: review.sourceRole || release.destinationRole,
      siteCode: review.siteCode,
      catalogCode: review.catalogCode,
      workflowRequired: true,
      nextAction:
        release.status === "CURRENT"
          ? "Review publication status"
          : "Import release, then request publication approval",
      impact:
        review.impactMessage ||
        "Imported data remains staged until governed publication makes it Online.",
    };
  },

  /** Projects one release's dry-run effect using the same readiness contract as Axis. */
  dryRunReleaseOutcome: function (release, executableCodes) {
    const readiness = this.releaseReadinessProjection(release);
    const executable = executableCodes.has(release.releaseCode);
    const operation = this.dryRunOperation(release.status, executable);
    return {
      releaseCode: release.releaseCode,
      displayName: release.displayName,
      moduleName: release.moduleName,
      status: release.status,
      operation: operation,
      impact: this.dryRunImpact(operation),
      nextAction: readiness.nextAction,
      blockers: readiness.blockers,
    };
  },

  /** Maps immutable release state to a business-readable dry-run operation. */
  dryRunOperation: function (status, executable) {
    if (executable && status === "NOT_INSTALLED") return "INSTALL";
    if (executable && status === "UPDATE_AVAILABLE") return "UPDATE";
    if (executable && status === "FAILED") return "RETRY";
    if (status === "CURRENT") return "SKIP_CURRENT";
    if (status === "RUNNING") return "WAIT";
    return "BLOCKED";
  },

  /** Explains the effect of a release-level dry-run operation. */
  dryRunImpact: function (operation) {
    return (
      {
        INSTALL: "Release will be installed for this runtime.",
        UPDATE: "Installed release will be updated to the available version.",
        RETRY: "The previous failed release import will be retried.",
        SKIP_CURRENT:
          "No import will run because the release is already current.",
        WAIT: "Import is already running; refresh after it completes.",
        BLOCKED:
          "Release cannot be imported until its readiness blocker is repaired.",
      }[operation] || "Review release readiness before continuing."
    );
  },

  /** Executes an operator-selected plan through the existing release authority. */
  execute: async function (request, preparedPlan) {
    if (Object.hasOwn(request.releaseRequest || {}, "recoverOwnedMembers") &&
        (request.releaseRequest.dataType !== "sample" || request.releaseRequest.continuation !== true))
      throw this.error("ERR_IMP_00003", "Member recovery requires the recorded Sample execution");
    if (Object.hasOwn(request.releaseRequest || {}, "recoverFailedRun") && request.releaseRequest.continuation !== true)
      throw this.error("ERR_IMP_00003", "Failed first-use recovery requires the recorded Core execution");
    const plan = preparedPlan || (await this.preparePlan(request));
    const typePolicy = (this.configuration().types || {})[plan.dataType] || {};
    if (typePolicy.operatorExecution !== true)
      throw this.error(
        "ERR_IMP_00002",
        "Operator execution is disabled for this data release type",
      );
    // Reject an unconfirmed operator selection before allocating an execution or a failed installation receipt.
    for (const item of plan.releases.filter(release => release.installer)) {
      const provider = SERVICE[this.configuration().installers?.[item.installer]];
      if (typeof provider?.confirmSelection !== "function") continue;
      const body = request.releaseRequest;
      const recorded = body?.continuation === true && body.executionCode
        ? await SERVICE.DefaultDataReleaseExecutionService.find(request, plan) : undefined;
      await provider.confirmSelection({ ...request, tenant: plan.tenant, contribution: item },
        body?.releaseCodes?.includes(item.releaseCode) === true &&
        (body.expectedChecksums?.[item.releaseCode] === item.checksum ||
          !!recorded && recorded.code === body.executionCode && recorded.steps.some(step =>
            step.releaseCode === item.releaseCode && step.checksum === item.checksum)));
    }
    if (request.releaseRequest?.continuation === true)
      return SERVICE.DefaultDataReleaseExecutionService.continue(request, plan);
    return this.executePreparedPlan(request, plan);
  },

  /**
   * Checks a custom installer's optional startup applicability and tenant scope before receipt review.
   * @param {Object} release Candidate already admitted for the selected runtime.
   * @param {string} tenant Tenant being prepared.
   * @returns {Promise<boolean>} Whether this root belongs to the startup graph.
   * @override Only the selected installer may resolve its startup scope. Execution still requires its own admission.
   */
  startupReleaseApplies: async function (release, tenant) {
    if (release.invalidManifest) return true;
    if (!release.installer) {
      if (!this.isDedicatedDeploymentRelease(release)) return true;
      const targets = this.releaseDestinationTargets(release).filter(target => target.enabled !== false && target.enabled !== "false");
      if (!targets.length || !targets.every(target => target.moduleName === "profile" &&
          target.schemaName === "principalScopeAssignment" && target.operation === "ensureDeploymentAll" &&
          Array.isArray(target.tenants) && target.tenants.length === 1)) return true;
      return targets.some(target => target.tenants[0] === tenant);
    }
    const provider = SERVICE[(this.configuration().installers || {})[release.installer]];
    if (provider.startupTenant === undefined) return true;
    if (typeof provider.startupTenant !== "function")
      throw this.error("ERR_IMP_00003", "Invalid startup tenant resolver");
    const scope = await provider.startupTenant();
    if (scope === null) return false;
    if (typeof scope !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(scope))
      throw this.error("ERR_IMP_00003", "Invalid startup tenant scope");
    return scope === tenant;
  },

  /**
   * Evaluates required init deltas on every startup, independent of operator import enablement.
   * Already-current releases are never replayed merely because the process restarted.
   * Proven retained same-version source drift defers the selected batch for read-only owner review.
   * @param {Object} request Trusted startup tenant and active module scope.
   * @returns {Promise<Object>} Completed init releases or an explicit no-op.
   */
  installStartupReleases: async function (request) {
    const policy = (this.configuration().types || {}).init || {};
    if (policy.enabled === false || policy.startupExecution === false)
      return { skipped: true, reason: "INIT_DISABLED" };
    const modules = new Set(request.modules || NODICS.getActiveModules());
    const owned = this.ownedInitializationProfiles();
    const profiles = this.initializationProfiles(owned);
    const explicit = this.selectedStartupProfileCodes(policy);
    const selectedProfileCodes = (policy.startupProfileSelections || []).length ? explicit :
      Object.keys(owned).filter((code) => owned[code].startup === true && profiles[code]);
    const selectedReleaseCodes = new Set();
    for (const code of selectedProfileCodes) {
      const profile = profiles[code];
      if (!profile)
        throw this.error(
          "ERR_IMP_00003",
          "Startup initialization profile is unavailable: " + code,
        );
      if (profile.steps.some((step) => step.dataType !== "init"))
        throw this.error(
          "ERR_IMP_00003",
          "Startup initialization profiles may select Init releases only",
        );
      if (profile.steps.some((step) => !Array.isArray(step.releaseCodes)))
        throw this.error("ERR_IMP_00003", "Startup initialization profiles require exact release codes");
      profile.steps.forEach((step) =>
        step.releaseCodes.forEach((releaseCode) =>
          selectedReleaseCodes.add(releaseCode),
        ),
      );
    }
    const tenant = this.resolveTenant(request);
    const candidates = this.discoverReleases("init").filter(
      (release) =>
        (modules.has(release.moduleName) ||
          selectedReleaseCodes.has(release.releaseCode)) &&
        (release.selectionPolicy !== "EXPLICIT" ||
          selectedReleaseCodes.has(release.releaseCode)) &&
        (release.invalidManifest || this.isDestinationCompatible(release)),
    );
    const candidateCodes = new Set(candidates.map((release) => release.releaseCode));
    const missing = [...selectedReleaseCodes].filter((code) => !candidateCodes.has(code));
    if (missing.length)
      throw this.error("ERR_IMP_00004", "Selected startup Init release is unavailable: " + missing.join(", "));
    const releases = [];
    for (const release of candidates) {
      if (await this.startupReleaseApplies(release, tenant)) releases.push(release);
    }
    if (releases.length === 0)
      return { skipped: true, reason: "NO_INIT_RELEASES" };
    const review = await this.startupSourceReview(request, releases);
    if (review) return review;
    const operation = Object.assign({}, request, {
      releaseRequest: {
        dataType: "init",
        releaseCodes: releases.map((release) => release.releaseCode),
      },
    });
    const plan = await this.preparePlan(operation);
    const states = await this.operationReleases(plan, "AVAILABLE");
    await this.validateStartupPrerequisites(plan, states);
    if (
      states.some(
        (release) =>
          release.installedVersion === release.version &&
          release.installedChecksum &&
          release.installedChecksum !== release.checksum,
      )
    ) {
      throw this.error(
        "ERR_IMP_00003",
        "Init release content changed without a new version; startup must not replay edited releases",
      );
    }
    if (states.every((release) => release.status === "CURRENT"))
      return { skipped: true, reason: "INIT_CURRENT" };
    const context = { tenant: plan.tenant, active: true };
    return startupReleaseExecution.run(context, async () => {
      try {
        return await this.executePreparedPlan(operation, plan);
      } finally {
        context.active = false;
      }
    });
  },

  /** Freezes complete generated receipt records while preserving physical Mongo identity: some BSON ObjectId versions lose all bytes under structuredClone. */
  startupReceiptSnapshot: function (receipts) {
    return receipts.map((receipt) => {
      const record = { ...receipt },
        id = record._id;
      if (
        id &&
        ["ObjectId", "ObjectID"].includes(id._bsontype) &&
        typeof id.toHexString === "function"
      ) {
        const hex = id.toHexString();
        if (!/^[a-f0-9]{24}$/i.test(hex))
          throw this.error(
            "ERR_IMP_00003",
            "Startup receipt identity is invalid",
          );
        record._id = { bsonType: "ObjectId", hex: hex.toLowerCase() };
      }
      return structuredClone(record);
    });
  },

  /** Inspects retained startup authority without adopting changed source. Drifted nodes are terminal: their new prerequisite graph is never installed or treated as retained evidence. */
  startupSourceReview: async function (request, roots) {
    const maximumModulesPerRun = this.releaseLimit("maximumModulesPerRun", { requireConfigured: true });
    const tenant = this.resolveTenant(request);
    const partitions = new Map(),
      visited = new Set(),
      visiting = new Set();
    const reviews = [],
      observed = [];
    const visit = async (release, partition) => {
      const key = JSON.stringify([partition, release.releaseCode]);
      if (visiting.has(key))
        throw this.error(
          "ERR_IMP_00003",
          "Data release prerequisite cycle: " + release.releaseCode,
        );
      if (visited.has(key)) return;
      if (visited.size + visiting.size >= maximumModulesPerRun)
        throw this.error(
          "ERR_IMP_00003",
          "Data release prerequisite plan exceeds the release limit",
        );
      visiting.add(key);
      if (release.invalidManifest)
        throw this.error(
          "ERR_IMP_00003",
          "Startup release manifest is invalid: " + release.releaseCode,
        );
      this.validateDestination(release);
      if (!partitions.has(partition))
        partitions.set(
          partition,
          this.startupReceiptSnapshot(await this.getInstallations(partition)),
        );
      const matches = partitions
        .get(partition)
        .filter(
          (row) => row.code === this.installationCode(partition, release),
        );
      if (matches.length > 1)
        throw this.error(
          "ERR_IMP_00003",
          "Startup installation receipt is ambiguous",
        );
      const installed = matches[0];
      const proven =
        installed?.status === "CURRENT" &&
        installed.tenant === partition &&
        installed.environment === NODICS.getSelectedEnvironmentName() &&
        installed.moduleName === release.moduleName &&
        installed.releaseCode === release.releaseCode &&
        installed.dataType === "init" &&
        /^\d+\.\d+\.\d+$/.test(installed.version || "") &&
        /^[a-f0-9]{64}$/.test(installed.checksum || "");
      const drift =
        proven &&
        (installed.version !== release.version || installed.checksum !== release.checksum);
      observed.push({ release, installed, proven });
      if (drift) {
        reviews.push({
          ...this.toCatalogueItem(release, installed, false),
          tenant: partition,
        });
      } else {
        for (const reference of this.validatePrerequisites(
          release.prerequisites,
        )) {
          const dependency = this.discoverPrerequisite(reference, "init");
          if (
            dependency.version !== reference.version ||
            dependency.checksum !== reference.checksum
          )
            throw this.error(
              "ERR_IMP_00003",
              "Data release prerequisite changed after selection: " +
                dependency.releaseCode,
            );
          await visit(
            dependency,
            this.prerequisiteTenant(reference, partition),
          );
        }
      }
      visiting.delete(key);
      visited.add(key);
    };
    for (const root of roots) await visit(root, tenant);
    if (!reviews.length) return undefined;
    if (
      this.activeExecutions.has(tenant + ":init") ||
      observed.some(({ proven }) => !proven)
    )
      throw this.error(
        "ERR_IMP_00003",
        "Startup source review requires confirmed CURRENT receipts for the retained graph; missing or uncertain authority requires operator review",
      );
    for (const [partition, snapshot] of partitions) {
      if (
        !isDeepStrictEqual(
          snapshot,
          this.startupReceiptSnapshot(await this.getInstallations(partition)),
        )
      )
        throw this.error(
          "ERR_IMP_00003",
          "Startup installation receipts changed during source review",
        );
    }
    // The selected startup batch is atomic for admission: never execute its fresh
    // prerequisites while another selected authority graph is held for review.
    return {
      skipped: true,
      reason: "INIT_SOURCE_REVIEW_REQUIRED",
      reviewRequired: true,
      releases: reviews,
      deferredReleaseCodes: roots.map((release) => release.releaseCode),
    };
  },

  /** Reports only the current awaited startup Init execution, never caller options. @param {string} tenant Canonical target tenant. @returns {boolean} Whether the startup owner currently installs this tenant's Init releases. */
  isStartupReleaseExecution: function (tenant) {
    const context = startupReleaseExecution.getStore();
    return context?.active === true && context.tenant === tenant;
  },

  /** Reports only the exact awaited Profile seed operation, not general startup or a caller-supplied system marker. */
  isIdentityAuthorityReleaseExecution: function (
    tenant,
    schemaName,
    operation,
    operationRequest,
  ) {
    const context = identityAuthorityExecution.getStore();
    if (context?.boundRows) return false;
    if (context?.dedicatedRecords && (!operationRequest || operationRequest !== context.operationRequest ||
        !Array.isArray(operationRequest.models) || !operationRequest.models.length ||
        !operationRequest.models.every(row => context.dedicatedRecords.has(row?.code) &&
          isDeepStrictEqual(context.dedicatedRecords.get(row.code), row))))
      return false;
    return (
      context?.active === true &&
      context.release.active === true &&
      context.tenant === tenant &&
      (!schemaName || context.schemaName === schemaName) &&
      (!operation || context.operation === operation)
    );
  },

  /** Reads the signed Enterprise used for private release execution and its read-only preparation check. */
  releaseActorEnterprise: function (actor, tenant) {
    return actor?.principalType === "human" && actor.tokenType === "access" && actor.isSystem !== true &&
      (actor.principalId || actor.loginId || actor.userId || actor.code) && actor.tenant === tenant &&
      !(actor.entCode && actor.enterpriseCode && actor.entCode !== actor.enterpriseCode)
      ? actor.entCode || actor.enterpriseCode : undefined;
  },

  /** Reads an explicit operation contract from the active destination schema. Source data can select only an operation the owner already declares. */
  ownerSampleOperation: function (release, target) {
    if (release.dataType !== "sample" || release.selectionPolicy !== "EXPLICIT" || release.lifecycle !== "REFERENCE" ||
        target.enabled !== true || target.indexName || !target.moduleName || !target.schemaName || !target.operation ||
        !NODICS.getActiveModules().includes(target.moduleName)) return;
    const schema = NODICS.getModule(target.moduleName)?.rawSchema?.[target.schemaName];
    const operations = schema?.dataReleaseOperations;
    if (!operations || !Object.hasOwn(operations, target.operation)) return;
    const declaration = operations[target.operation];
    if (declaration?.preview && Object.keys(declaration).length === 1) return;
    if (typeof declaration?.preflight !== "string" || !/^Default[A-Za-z0-9]+Service\.[a-z][A-Za-z0-9]*$/.test(declaration.preflight) ||
        typeof declaration.preparation !== "string" || !declaration.preparation.trim())
      throw this.error("ERR_IMP_00003", "Sample destination operation has an incomplete owner contract");
    return declaration;
  },

  /** Dispatches read-only checks for exact current Sample sources before any header or installation receipt can be written. */
  preflightOwnerSampleOperations: async function (request, plan, executable) {
    if (plan.dataType !== "sample") return;
    const pending = new Set(executable.map(item => item.releaseCode));
    const ownerState = new Map();
    for (const release of plan.releases) {
      if (release.installer || release.sourceOnly || release.selectionPolicy !== "EXPLICIT" ||
          release.lifecycle !== "REFERENCE" || !release.declaredFiles?.length) continue;
      for (const target of this.releaseDestinationTargets(release, true)) {
        const declaration = this.ownerSampleOperation(release, target);
        if (!declaration) continue;
        const current = this.discoverManifestRelease(release, "sample");
        const actorEnterprise = this.releaseActorEnterprise(request.authData, plan.tenant);
        if (!actorEnterprise || request.tenant !== plan.tenant || current?.invalidManifest ||
            current?.version !== release.version || current?.checksum !== release.checksum ||
            !this.isDestinationCompatible(current)) return declaration.preparation;
        const source = { active: true, actorEnterprise, operatorSnapshot: structuredClone(request.authData), originalRequest: request };
        try {
          const rows = this.declaredReleaseRows(current, target.dataFilePrefix);
          const operationRequest = { tenant: plan.tenant, authData: request.authData, models: structuredClone(rows),
            current: !pending.has(release.releaseCode) };
          const context = { release: source, active: true, readOnly: true, boundRows: rows, operationRequest,
            moduleName: target.moduleName, schemaName: target.schemaName, operation: target.operation,
            tenant: plan.tenant, boundReceiver: this.sampleOperationReceiver() };
          const [service, method] = declaration.preflight.split(".");
          const owner = target.moduleName + "." + declaration.preflight;
          if (!ownerState.has(owner)) ownerState.set(owner, new Map());
          const checked = await identityAuthorityExecution.run(context, () =>
            SERVICE[service][method](operationRequest, target.schemaName, ownerState.get(owner)));
          if (checked?.ready !== true) return declaration.preparation;
        } catch { return declaration.preparation; }
        finally { source.active = false; }
      }
    }
  },

  /** Reads the exact checksum-pinned record source for an owner-declared operation. */
  declaredReleaseRows: function (release, prefix) {
    const owner = this.releaseSourceOwner(release);
    const files = release.declaredFiles.filter(file => file.split("/").includes("records") && path.basename(file) === prefix + ".js");
    if (files.length !== 1) throw this.error("ERR_IMP_00003", "Release operation requires one exact record source");
    const rows = Object.values(this.requireReleaseFile(path.resolve(owner.path, "data", files[0])) || {});
    if (!rows.length) throw this.error("ERR_IMP_00003", "Release operation requires declared rows");
    return structuredClone(rows);
  },

  /** Captures exact runtime coordinates for an owner-declared Sample operation. */
  sampleOperationReceiver: function () {
    const role = CONFIG.get("runtimeRole");
    const coordinates = [NODICS.getEnvironmentName(), NODICS.getSelectedEnvironmentName(), NODICS.getServerName(), role?.code, role?.publication];
    if (!coordinates.every(value => typeof value === "string" && value.length) ||
        !["OPERATIONAL", "STAGED", "ONLINE"].includes(role.publication))
      throw this.error("ERR_IMP_00003", "Sample operation receiver is unavailable");
    return coordinates;
  },

  /** Proves original signed scope, receiver, operation and exact source rows for the owning service. */
  isOwnerSampleOperation: function (request, moduleName, schemaName, operation, readOnly = false) {
    const context = identityAuthorityExecution.getStore();
    return Boolean(context?.active && (context.readOnly === true) === readOnly && context.release.active && context.release.actorEnterprise &&
      isDeepStrictEqual(context.release.operatorSnapshot, context.release.originalRequest?.authData) &&
      context.release.originalRequest?.tenant === context.tenant &&
      context.boundRows && isDeepStrictEqual(context.boundReceiver, this.sampleOperationReceiver()) &&
      context.moduleName === moduleName && context.schemaName === schemaName && context.operation === operation &&
      context.tenant === request?.tenant && context.operationRequest === request && Array.isArray(request.models) && request.models.length &&
      request.models.every(row => context.boundRows.some(original => isDeepStrictEqual(row, original))));
  },

  /** Reports only the exact contribution request currently executing under a claimed release. */
  isContributionExecution: function (request, installer) {
    const execution = identityReleaseExecution.getStore();
    return execution?.active === true &&
      execution.contributionRequest === request &&
      execution.contributionInstaller === installer &&
      request.tenant === execution.tenant &&
      request.authData === execution.request.authData;
  },

  /** Confirms explicit member selection against the employee command or the same actor's revalidated execution. */
  confirmedContribution: function (request, installer) {
    if (!this.isContributionExecution(request, installer)) return false;
    const execution = identityReleaseExecution.getStore();
    const selection = execution.originalRequest.releaseRequest;
    const { releaseCode, checksum } = request.contribution;
    return !!execution.actorEnterprise && isDeepStrictEqual(request.authData, execution.operatorSnapshot) &&
      selection?.releaseCodes?.includes(releaseCode) === true &&
      execution.parentSourceReleases.some(item => item.releaseCode === releaseCode && item.checksum === checksum) &&
      (selection.expectedChecksums?.[releaseCode] === checksum ||
        (execution.confirmedExecution === true && selection.expectedChecksums?.[releaseCode] === undefined));
  },

  /** Admits only the model write held by the exact sealed Staged release and schema operation. */
  hasStagedSourceWriteAccess: function (request) {
    const write = stagedSourceWriteExecution.getStore();
    return (
      write?.active === true &&
      write.release.active === true &&
      request?.tenant === write.release.tenant &&
      request.schemaModel?.rawSchema === write.schema &&
      request.schemaModel?.schemaName === write.schemaName &&
      this.operatorGroupCodes(request.authData).includes(write.group)
    );
  },

  /** Recheck the signed selection at the insert boundary. Only the owner may enrich the exact authored rows. */
  insertReviewedDraft: async function (request, operation, service) {
    const execution = identityReleaseExecution.getStore();
    if (!execution?.active || !execution.draft)
      throw this.error("ERR_IMP_00003", "Inactive draft requires a signed release run");
    const draft = execution.draft;
    const { moduleName, schemaName, dataFilePrefix, release } = draft;
    const options = request.header.options;
    const serviceName = "Default" + schemaName[0].toUpperCase() + schemaName.slice(1) + "Service";
    const count = operation.models?.length;
    const offset = draft.saved;
    if (!execution.run || request.importRun !== execution.run || request.tenant !== execution.tenant ||
        operation.tenant !== execution.tenant || options.moduleName !== moduleName || options.schemaName !== schemaName ||
        options.dataFilePrefix !== dataFilePrefix || options.operation !== "saveAll" || options.insertOnly !== true ||
        operation.options?.insertOnly !== true || service !== SERVICE[serviceName] || !count || draft.writing ||
        offset + count > draft.rows.length)
      throw this.error("ERR_IMP_00003", "Inactive draft requires its original insert-only operation");
    draft.writing = true;
    const current = await this.assertDeployedProcessReleases(execution.originalRequest, [release], "executeInit");
    const checked = current?.get(release);
    const processor = SERVICE.DefaultModelImportProcessService;
    if (!execution.active || !checked || checked.owner !== draft.owner || checked.approved !== draft.approved ||
        operation.tenant !== execution.tenant || operation.options?.insertOnly !== true ||
        checked.moduleName !== moduleName || checked.schemaName !== schemaName || checked.dataFilePrefix !== dataFilePrefix ||
        !isDeepStrictEqual(checked.models, draft.models) || !isDeepStrictEqual(checked.rows, draft.rows) ||
        !isDeepStrictEqual(operation.models, processor.normalizeModelsForSchema(request.header, draft.rows.slice(offset, offset + count))))
      throw this.error("ERR_IMP_00003", "Inactive draft changed before insertion");
    const models = processor.normalizeModelsForSchema(request.header, checked.models.slice(offset, offset + count));
    // The normal model pipeline validates the saveAll acknowledgement and counts confirmed rows.
    const result = await service.saveAll({ ...operation, models });
    draft.saved += count;
    draft.writing = false;
    return result;
  },

  /** Binds an opt-in owner writer group to the awaited saveAll, without adding groups to the caller. */
  executeStagedSourceOperation: async function (
    request,
    operationRequest,
    schemaService,
  ) {
    const release = identityReleaseExecution.getStore();
    const options = request.header.options;
    if (release?.active && release.draft)
      return this.insertReviewedDraft(request, operationRequest, schemaService);
    const target =
      release?.active === true &&
      release.run &&
      release.run === request.importRun &&
      release.tenant === request.tenant &&
      operationRequest.tenant === request.tenant &&
      options.operation === "saveAll" &&
      release.stagedTargets?.some(
        (item) =>
          item.moduleName === options.moduleName &&
          item.schemaName === options.schemaName &&
          item.operation === options.operation &&
          item.dataFilePrefix === options.dataFilePrefix,
      );
    if (!target)
      return this.executeIdentityAuthorityOperation(
        request,
        operationRequest,
        schemaService,
      );
    const schema = NODICS.getModule(options.moduleName)?.rawSchema?.[
      options.schemaName
    ];
    const groups = schema?.dataRelease?.stagedSourceWriterGroups;
    const serviceName =
      "Default" +
      options.schemaName[0].toUpperCase() +
      options.schemaName.slice(1) +
      "Service";
    const group =
      schemaService === SERVICE[serviceName] &&
      Array.isArray(groups) &&
      groups.find(
        (code) =>
          typeof code === "string" &&
          release.operatorGroups.includes(code) &&
          this.operatorGroupCodes(operationRequest.authData).includes(code),
      );
    if (!group)
      return this.executeIdentityAuthorityOperation(
        request,
        operationRequest,
        schemaService,
      );
    const write = {
      active: true,
      release,
      schema,
      schemaName: options.schemaName,
      group,
    };
    return stagedSourceWriteExecution.run(write, async () => {
      try {
        return await schemaService.saveAll(operationRequest);
      } finally {
        write.active = false;
      }
    });
  },

  /** Executes an existing schema operation with bounded authority only for its privately bound, immutable Init header. */
  executeIdentityAuthorityOperation: async function (
    request,
    operationRequest,
    schemaService,
  ) {
    const release = identityReleaseExecution.getStore();
    const options = request?.header?.options;
    const operation = options?.operation;
    const target =
      release?.active === true &&
      release.run &&
      release.run === request.importRun &&
      release.tenant === request.tenant &&
      operationRequest.tenant === request.tenant &&
      release.targets.find(
        (item) =>
          item.moduleName === options.moduleName &&
          item.schemaName === options.schemaName &&
          item.operation === operation &&
          item.dataFilePrefix === options.dataFilePrefix &&
          (!item.tenants || item.tenants.includes(request.tenant)),
      );
    const serviceName =
      target &&
      "Default" +
        target.schemaName[0].toUpperCase() +
        target.schemaName.slice(1) +
        "Service";
    const context =
      target && schemaService === SERVICE[serviceName]
        ? {
            active: true,
            release,
            tenant: request.tenant,
            schemaName: target.schemaName,
            operation,
            operationRequest,
            dedicatedRecords: target.dedicatedRecords,
            moduleName: target.moduleName,
            boundRows: target.boundRows,
            boundReceiver: target.boundReceiver,
          }
        : undefined;
    return identityAuthorityExecution.run(context, async () => {
      try {
        return await schemaService[operation](operationRequest);
      } finally {
        if (context) context.active = false;
      }
    });
  },

  /** Applies a trusted validated plan while preserving version ordering and installation receipts. */
  executePreparedPlan: async function (request, plan) {
    const continuedExecutionId =
      SERVICE.DefaultDataReleaseExecutionService?.executionIdentity(plan);
    const recoveryPreimage = SERVICE.DefaultDataReleaseExecutionService?.recoveryPreimage?.(plan);
    const drafts = await this.preflightPrerequisitePlan(request, plan);
    for (const release of plan.releases)
      await this.validateReleaseTargets(release, plan.tenant);
    const operationReleases = await this.operationReleases(plan, "AVAILABLE");
    if (operationReleases.some((release) => release.status === "RUNNING")) {
      throw this.error(
        "ERR_IMP_00003",
        "A selected data release is still running; establish completion before retry",
      );
    }
    const recoveries =
      request.releaseRequest?.forceCurrent === true
        ? await this.qualifyZeroWorkRecoveries(plan, operationReleases)
        : new Map();
    plan = this.executablePlan(
      plan,
      operationReleases,
      request.releaseRequest && request.releaseRequest.forceCurrent === true,
      new Set(recoveries.keys()),
    );
    const ownerPrerequisite = await this.preflightOwnerSampleOperations(request, plan, plan.releases);
    if (ownerPrerequisite) throw this.error("ERR_IMP_00003", ownerPrerequisite);
    if (plan.releases.length === 0)
      throw this.error(
        "ERR_IMP_00003",
        "Selected data releases are already current",
      );
    let executionKey = plan.tenant + ":" + plan.dataType;
    if (this.activeExecutions.has(executionKey))
      throw this.error(
        "ERR_IMP_00003",
        "A data release import is already running",
      );
    this.activeExecutions.set(executionKey, true);
    let completed = [];
    let importRuns = [];
    let results = [];
    let claimedRelease;
    plan = Object.assign({}, plan, {
      executionId: continuedExecutionId || crypto.randomUUID(),
      forceCurrent:
        request.releaseRequest && request.releaseRequest.forceCurrent === true,
    });
    zeroWorkRecoveryPlans.set(plan, recoveries);
    if (recoveryPreimage) failedFirstInstallPlans.set(plan, recoveryPreimage);
    try {
      for (let release of plan.releases) {
        await this.assertPrerequisiteReceipts(plan, release);
        if (stagedSourceReleases.has(release))
          this.validateDestination(release);
        const claim = {};
        await this.recordInstallation(plan, release, undefined, "RUNNING", claim);
        claimedRelease = release;
        let releasePlan = Object.assign({}, plan, {
          releases: await this.resolveCompositionSources(plan, release),
        });
        let importRequest = this.createImportRequest(
          request,
          releasePlan,
          false,
        );
        const stagedTargets = stagedSourceReleases.has(release)
          ? this.releaseDestinationTargets(release)
          : [];
        const draft = drafts?.get(release);
        if (stagedTargets.length || draft) delete importRequest.importRun;
        const operatorGroups = this.operatorGroupCodes(request.authData).filter(group => typeof group === "string");
        const actor = request.authData;
        const actorEnterprise = this.releaseActorEnterprise(actor, plan.tenant);
        const identity = {
          active: true,
          tenant: plan.tenant,
          confirmedExecution: continuedExecutionId && request.releaseRequest?.executionCode === continuedExecutionId,
          sampleStartedAt: claim.sampleStartedAt,
          parentSourceReleases: releasePlan.releases,
          actorEnterprise,
          originalRequest: request,
          operatorSnapshot: actorEnterprise ? structuredClone(actor) : undefined,
          request: importRequest,
          memberRecovery: recoveryPreimage?.kind === "OWNER_MEMBERS" ? recoveryPreimage : undefined,
          targets: identityRequests.get(importRequest) || [],
          stagedTargets,
          draft,
          operatorGroups,
        };
        const tenantAccess = tenantAccessRequests.get(request);
        if (tenantAccess && this.tenantAccessTarget(request) === plan.tenant)
          tenantAccessRequests.set(importRequest, tenantAccess);
        let result;
        try {
          result = await identityReleaseExecution.run(identity, () =>
            this.invokeImport(importRequest, plan.dataType),
          );
        } finally {
          identity.active = false;
          tenantAccessRequests.delete(importRequest);
          identityRequests.delete(importRequest);
        }
        if (draft && (draft.saved !== draft.rows.length || identity.run !== importRequest.importRun ||
            identity.run?.status !== "COMPLETED" || identity.run.summary?.recordsSucceeded !== draft.rows.length ||
            identity.run.summary.recordsFailed !== 0))
          throw this.error("ERR_IMP_00003", "Reviewed draft import did not save every selected row");
        this.assertPrerequisiteImportOutcome(
          plan,
          release,
          importRequest.importRun,
        );
        if (
          importRequest.importRun?.status === "NO_DATA" ||
          importRequest.importRun?.summary?.recordsSucceeded === 0
        )
          throw this.error(
            "ERR_IMP_00003",
            "A zero-work import cannot qualify a data release installation",
          );
        await this.recordInstallation(
          plan,
          release,
          importRequest.importRun,
          "CURRENT",
        );
        completed.push(release);
        claimedRelease = undefined;
        if (importRequest.importRun) importRuns.push(importRequest.importRun);
        results.push({
          releaseCode: release.releaseCode,
          result: result,
          importRun: importRequest.importRun,
        });
      }
      let operationReleases = completed.map((release) =>
        this.operationRelease(release, "CURRENT"),
      );
      return {
        code: "SUC_IMP_00000",
        data: {
          dataType: plan.dataType,
          tenant: plan.tenant,
          releases: operationReleases,
          ...(plan.requestSelection
            ? { selection: plan.requestSelection }
            : {}),
          importRun: importRuns[importRuns.length - 1],
          referenceReleases: this.publicReferenceReleases(plan),
          importRuns: importRuns,
          result: { releases: results },
        },
      };
    } catch (error) {
      // Only the successful claimant may fail its current attempt. Unstarted
      // releases and another runtime's receipts are never overwritten.
      if (claimedRelease)
        await this.recordInstallation(
          plan,
          claimedRelease,
          undefined,
          "FAILED",
        ).catch(() => false);
      throw error;
    } finally {
      this.activeExecutions.delete(executionKey);
    }
  },

  /** Resolves and validates the requested active-module release plan. */
  preparePlan: async function (request) {
    let body = (request && request.releaseRequest) || {};
    let dataType = String(body.dataType || "").toLowerCase();
    this.validateDataType(dataType);
    this.validateTypePolicy(dataType);
    let available = this.discoverReleases(dataType);
    let requestedCodes =
      Array.isArray(body.releaseCodes) && body.releaseCodes.length > 0
        ? body.releaseCodes
        : undefined;
    let requestedModules =
      Array.isArray(body.modules) && body.modules.length > 0
        ? body.modules
        : undefined;
    if (requestedCodes && requestedModules)
      throw this.error(
        "ERR_IMP_00003",
        "Select releases by releaseCodes or legacy modules, not both",
      );
    let requested =
      requestedCodes ||
      requestedModules ||
      available
        .filter((item) => item.selectionPolicy !== "EXPLICIT")
        .map((item) => item.releaseCode);
    if (
      requested.length >
        this.releaseLimit("maximumModulesPerRun") ||
      new Set(requested).size !== requested.length ||
      requested.some(
        (code) =>
          !/^[A-Za-z][A-Za-z0-9._-]{0,127}(?::[A-Za-z][A-Za-z0-9_-]{0,127})?$/.test(
            code,
          ),
      )
    ) {
      throw this.error(
        "ERR_IMP_00003",
        "Requested data release modules are invalid",
      );
    }
    if (requestedCodes && dataType === "init") {
      const missing = requestedCodes.filter(code => !available.some(release => release.releaseCode === code));
      available = [...available, ...await this.governedProcessReleases(request, missing)];
    }
    let availableByCode = Object.fromEntries(
      available.map((item) => [item.releaseCode, item]),
    );
    let releases = !requestedModules
      ? requested.map((code) => availableByCode[code])
      : requested.map((moduleName) => {
          let matches = available.filter(
            (item) =>
              item.moduleName === moduleName &&
              item.selectionPolicy !== "EXPLICIT",
          );
          if (matches.length > 1)
            throw this.error(
              "ERR_IMP_00003",
              "Module owns multiple releases; select an explicit releaseCode",
            );
          return matches[0];
        });
    if (releases.some((release) => !release))
      throw this.error(
        "ERR_IMP_00004",
        "Requested data release is unavailable",
      );
    const invalidReleases = releases.filter(
      (release) => release.invalidManifest === true,
    );
    if (invalidReleases.length > 0) {
      throw this.error(
        "ERR_IMP_00003",
        "Requested data release manifest is invalid; repair manifest before installation: " +
          invalidReleases.map((release) => release.releaseCode).join(", "),
      );
    }
    const selectedCodes = new Set(
      releases.map((release) => release.releaseCode),
    );
    releases = available.filter((release) =>
      selectedCodes.has(release.releaseCode),
    );
    if (requestedCodes && body.continuation === true && body.executionCode) {
      // Axis resumes with the expanded receipt. Preserve its sibling order while
      // the current manifests requalify every dependency and begin rechecks the seal.
      const executions = SERVICE.DefaultDataReleaseExecutionService;
      const receipt = await executions.load(executions.scope(request, true), body.executionCode);
      const recorded = receipt.plan.releases;
      if (recorded.length === requestedCodes.length &&
          recorded.every((item, index) => item.releaseCode === requestedCodes[index])) {
        releases = requestedCodes.map(code => availableByCode[code]);
        if (body.recoverFailedRun && dataType === "core" && recorded.length === 1 &&
            recorded[0].version === body.expectedReleases?.[recorded[0].releaseCode] &&
            (releases[0].version !== recorded[0].version || releases[0].checksum !== recorded[0].checksum)) {
          releases = [this.retainedFirstInstallSource(releases[0], recorded[0])];
        }
      }
    }
    let tenant = this.resolveTenant(request);
    const resolved = this.resolvePrerequisiteReleases(
      releases,
      dataType,
      tenant,
    );
    releases = resolved.releases;
    const selectedProcessRecipes = new Map(available.filter(release => deployedProcessSelections.has(release))
      .map(release => [release.releaseCode, deployedProcessSelections.get(release)]));
    for (const release of releases) {
      if (selectedProcessRecipes.has(release.releaseCode))
        deployedProcessSelections.set(release, selectedProcessRecipes.get(release.releaseCode));
    }
    await this.assertDeployedProcessReleases(request, releases);
    available = [
      ...new Map(
        available
          .concat(releases)
          .map((release) => [release.releaseCode, release]),
      ).values(),
    ];
    if (body.expectedChecksums !== undefined) {
      const pins = body.expectedChecksums;
      if (!pins || Object.getPrototypeOf(pins) !== Object.prototype ||
          Object.entries(pins).some(([code, hash]) =>
            !Array.isArray(body.releaseCodes) || !body.releaseCodes.includes(code) ||
            typeof hash !== "string" || !/^[a-f0-9]{64}$/.test(hash) ||
            !releases.some(item => item.releaseCode === code && item.checksum === hash)))
        throw this.error("ERR_IMP_00003", "Release contents changed. Refresh and confirm the selected data again.");
    }
    let expected = body.expectedReleases || {};
    releases.forEach((release) => {
      if (
        (expected[release.releaseCode] || expected[release.moduleName]) &&
        (expected[release.releaseCode] || expected[release.moduleName]) !==
          release.version
      ) {
        throw this.error(
          "ERR_IMP_00003",
          "Data release changed after selection; refresh and validate again",
        );
      }
    });
    await this.assertReferenceReceipts(resolved.referenceReleases);
    releases.forEach((release) => this.validateDestination(release));
    for (const release of releases)
      await this.validateReleaseTargets(release, tenant);
    let installations = await this.getInstallations(tenant);
    let installedByCode = Object.fromEntries(
      installations.map((item) => [item.code, item]),
    );
    releases.forEach((release) =>
      this.validateUpgradePolicy(
        release,
        installedByCode[this.installationCode(tenant, release)],
      ),
    );
    return {
      dataType: dataType,
      tenant: tenant,
      releases: releases,
      sourceReleases: available,
      prerequisiteReferences: resolved.references,
      referenceReleases: resolved.referenceReleases,
      // Correlation evidence from the validated owner plan, never a browser dependency planner or execution grant.
      requestSelection: Object.freeze({
        contractVersion: 1,
        requestedReleaseCodes: Object.freeze([...selectedCodes].sort()),
        // Project the already validated local graph. Foreign checks stay receipt-only.
        dependencies: Object.freeze(releases.map(release => Object.freeze({
          releaseCode: release.releaseCode,
          requires: Object.freeze((release.prerequisites || [])
            .filter(reference => this.prerequisiteTenant(reference, tenant) === tenant)
            .map(reference => reference.moduleName + ":" + reference.sectionCode)),
        }))),
        prerequisites: Object.freeze(
          releases
            .filter((release) => !selectedCodes.has(release.releaseCode))
            .map((release) =>
              Object.freeze({
                releaseCode: release.releaseCode,
                moduleName: release.moduleName,
                dataType: release.dataType,
                version: release.version,
                checksum: release.checksum,
              }),
            ),
        ),
      }),
    };
  },

  /** Validates exact manifest-owned dependency identities; callers cannot supply paths or widen data types. */
  validatePrerequisites: function (value) {
    if (value === undefined) return [];
    const fail = () => {
      throw this.error(
        "ERR_IMP_00003",
        "Data release prerequisites must be unique exact module, section, version and checksum references",
      );
    };
    if (
      !Array.isArray(value) ||
      value.length > this.releaseLimit("maximumModulesPerRun")
    )
      fail();
    const codes = new Set();
    return value.map((reference) => {
      if (
        !reference ||
        typeof reference !== "object" ||
        Array.isArray(reference) ||
        ![
          "checksum,moduleName,sectionCode,version",
          "checksum,moduleName,partition,sectionCode,version",
        ].includes(Object.keys(reference).sort().join(",")) ||
        (Object.hasOwn(reference, "partition") &&
          reference.partition !== "DEFAULT") ||
        !/^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(reference.moduleName || "") ||
        !/^[A-Za-z][A-Za-z0-9_-]{0,127}$/.test(reference.sectionCode || "") ||
        !/^\d+\.\d+\.\d+$/.test(reference.version || "") ||
        !/^[a-f0-9]{64}$/.test(reference.checksum || "")
      )
        fail();
      const code =
        reference.moduleName +
        ":" +
        reference.sectionCode +
        ":" +
        (reference.partition || "INHERIT");
      if (codes.has(code)) fail();
      codes.add(code);
      return {
        moduleName: reference.moduleName,
        sectionCode: reference.sectionCode,
        version: reference.version,
        checksum: reference.checksum,
        ...(reference.partition ? { partition: reference.partition } : {}),
      };
    });
  },

  /** Only manifest-owned DEFAULT references may resolve outside the inherited partition. */
  prerequisiteTenant: function (reference, tenant) {
    if (reference.partition !== "DEFAULT") return tenant;
    const defaultTenant = CONFIG.get("defaultTenant");
    if (typeof defaultTenant !== "string" || !defaultTenant.trim())
      throw this.error(
        "ERR_IMP_00003",
        "Default prerequisite partition is unavailable",
      );
    return defaultTenant;
  },

  /** Reads the declared type and destination of one selected setup step. Grants no import permission. */
  preparationReleaseMetadata: function (code) {
    const match = /^([A-Za-z][A-Za-z0-9._-]{0,127}):([A-Za-z][A-Za-z0-9_-]{0,127})$/.exec(code);
    const owner = match && NODICS.getRawModule(match[1]);
    if (!owner?.path || owner.name !== match[1]) return undefined;
    const manifest = this.readAggregateManifest(owner, path.join(owner.path, "data", "manifest.json"));
    const section = manifest?.sections?.[match[2]];
    if (section?.kind !== "DATA_RELEASE" || !["init", "core", "sample"].includes(section.dataType))
      return undefined;
    return { dataType: section.dataType, destinationRole: section.destinationRole };
  },

  /** Resolves one explicit raw owner through the existing aggregate inspector without activating optional code. */
  discoverPrerequisite: function (reference, dataType) {
    const rawOwner = NODICS.getRawModule(reference.moduleName);
    const owner =
      rawOwner ||
      (typeof UTILS !== "undefined" &&
        UTILS.resolveInstalledSourceDescriptor?.(reference.moduleName));
    if (!owner?.path || owner.name !== reference.moduleName)
      throw this.error(
        "ERR_IMP_00004",
        "Data release prerequisite owner is unavailable: " +
          reference.moduleName,
      );
    const manifestPath = path.join(owner.path, "data", "manifest.json");
    const aggregate = this.readAggregateManifest(owner, manifestPath);
    const section = aggregate?.sections?.[reference.sectionCode];
    if (
      !section ||
      section.kind !== "DATA_RELEASE" ||
      section.dataType !== dataType
    )
      throw this.error(
        "ERR_IMP_00003",
        "Data release prerequisite is missing or has a different data type: " +
          reference.moduleName +
          ":" +
          reference.sectionCode,
      );
    const release = this.inspectManifest(
      owner,
      dataType,
      manifestPath,
      section,
      reference.sectionCode,
      true,
      aggregate.retainedRoots?.[section.sourceRoot],
      aggregate.sections,
    );
    if (
      !rawOwner &&
      release.version === reference.version &&
      release.checksum === reference.checksum
    )
      this.pinDetachedSource(release, owner, reference);
    return release;
  },

  /** Pins only an inspected internal release to its exact installed owner, section and member hashes. */
  pinDetachedSource: function (release, owner, reference, workspace = false) {
      releaseSourceOwners.set(release, {
        workspace,
        owner: structuredClone({
          name: owner.name,
          path: owner.path,
          index: owner.index,
          canonicalIdentity: owner.canonicalIdentity,
          parent: owner.parent,
        }),
        reference: structuredClone(reference),
        dataType: release.dataType,
        source: structuredClone({
          ...this.publicRelease(release),
          declaredFiles: release.declaredFiles,
        }),
      });
    return release;
  },

  /** Resolves only a privately pinned installed-source descriptor; this grants no activation or import authority. Rechecks identity and bytes before source use. @param {Object} release Exact internal release or dispatch DTO. @returns {Object} Canonical source owner. */
  releaseSourceOwner: function (release) {
    const binding = releaseSourceOwners.get(release);
    if (!binding) {
      const owner = NODICS.getRawModule(release.moduleName);
      if (!owner?.path)
        throw this.error(
          "ERR_IMP_00004",
          "Data release source owner is unavailable: " + release.moduleName,
        );
      if (retainedFirstInstallSources.get(release)) {
        const archive = path.join(owner.path, "test", "evidence", "release-replay");
        if (!isUnlinkedOwnedPath(owner.path, path.join(archive, "data", "manifest.json")))
          throw this.error("ERR_IMP_00003", "The retained source must remain inside its original owner");
        return { ...owner, path: archive };
      }
      return owner;
    }
    if (
      !isDeepStrictEqual(
        {
          ...this.publicRelease(release),
          declaredFiles: release.declaredFiles,
        },
        binding.source,
      )
    )
      throw this.error(
        "ERR_IMP_00003",
        "Data release source descriptor changed: " + release.releaseCode,
      );
    const current = binding.workspace
      ? this.discoverManifestRelease(binding.reference, binding.dataType)
      : this.discoverPrerequisite(binding.reference, binding.dataType);
    const fresh = releaseSourceOwners.get(current);
    if (
      !fresh ||
      !isDeepStrictEqual(fresh.owner, binding.owner) ||
      !isDeepStrictEqual(fresh.source, binding.source)
    )
      throw this.error(
        "ERR_IMP_00003",
        "Data release source owner changed: " + release.releaseCode,
      );
    return fresh.owner;
  },

  /** Builds a bounded, stable topological plan and pins every edge before any receipt or row write. */
  resolvePrerequisiteReleases: function (
    roots,
    dataType,
    tenant = CONFIG.get("defaultTenant"),
  ) {
    const key = (partition, code) => JSON.stringify([partition, code]);
    const known = new Map(
      roots.map((release) => {
        const scoped = { ...release, tenant };
        if (releaseSourceOwners.has(release))
          releaseSourceOwners.set(scoped, releaseSourceOwners.get(release));
        if (retainedFirstInstallSources.has(release)) retainedFirstInstallSources.set(scoped, retainedFirstInstallSources.get(release));
        if (governedProcessSelections.has(release)) governedProcessSelections.add(scoped);
        if (deployedProcessSelections.has(release))
          deployedProcessSelections.set(scoped, deployedProcessSelections.get(release));
        return [key(tenant, release.releaseCode), scoped];
      }),
    );
    const visiting = new Set(),
      visited = new Set(),
      ordered = [],
      references = new Map();
    const visit = (release) => {
      const identity = key(release.tenant, release.releaseCode);
      if (visiting.has(identity))
        throw this.error(
          "ERR_IMP_00003",
          "Data release prerequisite cycle: " + release.releaseCode,
        );
      if (visited.has(identity)) return;
      if (known.size > this.releaseLimit("maximumModulesPerRun"))
        throw this.error(
          "ERR_IMP_00003",
          "Data release prerequisite plan exceeds the release limit",
        );
      visiting.add(identity);
      for (const reference of this.validatePrerequisites(
        release.prerequisites,
      )) {
        const code = reference.moduleName + ":" + reference.sectionCode;
        const dependencyTenant = this.prerequisiteTenant(
          reference,
          release.tenant,
        );
        const dependencyKey = key(dependencyTenant, code);
        const previous = references.get(dependencyKey);
        if (
          previous &&
          (previous.version !== reference.version ||
            previous.checksum !== reference.checksum)
        )
          throw this.error(
            "ERR_IMP_00003",
            "Conflicting data release prerequisite pins: " + code,
          );
        references.set(dependencyKey, reference);
        let dependency = known.get(dependencyKey);
        if (!dependency) {
          dependency = this.discoverPrerequisite(reference, dataType);
          dependency.tenant = dependencyTenant;
        }
        known.set(dependencyKey, dependency);
        visit(dependency);
        if (
          dependency.invalidManifest ||
          dependency.version !== reference.version ||
          dependency.checksum !== reference.checksum
        )
          throw this.error(
            "ERR_IMP_00003",
            "Data release prerequisite changed after selection: " + code,
          );
      }
      visiting.delete(identity);
      visited.add(identity);
      ordered.push(release);
    };
    roots.forEach((release) =>
      visit(known.get(key(tenant, release.releaseCode))),
    );
    // Complete each dependency frontier before its dependents. This keeps all
    // independent catalogues ahead of groups even when root edges are interleaved.
    const completed = new Set(),
      releases = [];
    let pending = ordered;
    while (pending.length) {
      const ready = pending.filter((release) =>
        (release.prerequisites || []).every((reference) =>
          completed.has(
            key(
              this.prerequisiteTenant(reference, release.tenant),
              reference.moduleName + ":" + reference.sectionCode,
            ),
          ),
        ),
      );
      if (!ready.length)
        throw this.error(
          "ERR_IMP_00003",
          "Data release prerequisite graph cannot be ordered",
        );
      for (const release of ready) {
        completed.add(key(release.tenant, release.releaseCode));
        releases.push(release);
      }
      pending = pending.filter(
        (release) => !completed.has(key(release.tenant, release.releaseCode)),
      );
    }
    return {
      releases: releases.filter((release) => release.tenant === tenant),
      referenceReleases: releases.filter(
        (release) => release.tenant !== tenant,
      ),
      references: [...references.values()],
    };
  },

  /** Foreign dependencies are receipt-only: never install, repair, or copy their receipts. */
  assertReferenceReceipts: async function (releases = []) {
    const partitions = new Map();
    for (const release of releases) {
      if (release.tenant !== this.prerequisiteTenant({ partition: "DEFAULT" }))
        throw this.error(
          "ERR_IMP_00003",
          "Default prerequisite partition changed after planning",
        );
      if (!partitions.has(release.tenant))
        partitions.set(
          release.tenant,
          await this.getInstallations(release.tenant),
        );
      const receipt = partitions
        .get(release.tenant)
        .find(
          (item) =>
            item.code === this.installationCode(release.tenant, release),
        );
      if (
        !receipt ||
        receipt.status !== "CURRENT" ||
        receipt.version !== release.version ||
        receipt.checksum !== release.checksum
      )
        throw this.error(
          "ERR_IMP_00003",
          "Referenced partition prerequisite is not current: " +
            release.releaseCode,
        );
    }
  },

  /** Distinguishes verified foreign receipts from releases selected for installation. */
  publicReferenceReleases: function (plan) {
    return (plan.referenceReleases || []).map((release) => ({
      ...this.publicRelease(release),
      tenant: release.tenant,
      referenceOnly: true,
      status: "CURRENT",
    }));
  },

  /** Existing installations require operator selection for new bootstrap graphs; startup never repairs deleted authority. */
  validateStartupPrerequisites: async function (plan, states) {
    if (!plan.prerequisiteReferences?.length) return;
    const installations = await this.getInstallations(plan.tenant);
    const stateByCode = new Map(
      states.map((release) => [release.releaseCode, release]),
    );
    for (const release of plan.releases.filter(
      (item) => item.prerequisites?.length,
    )) {
      const state = stateByCode.get(release.releaseCode);
      const existingOwner = installations.some(
        (receipt) =>
          receipt.dataType === "init" &&
          receipt.moduleName === release.moduleName &&
          receipt.environment === NODICS.getSelectedEnvironmentName(),
      );
      const unmet = release.prerequisites.some(
        (reference) =>
          this.prerequisiteTenant(reference, plan.tenant) === plan.tenant &&
          stateByCode.get(reference.moduleName + ":" + reference.sectionCode)
            ?.status !== "CURRENT",
      );
      if (existingOwner && (state?.status !== "CURRENT" || unmet))
        throw this.error(
          "ERR_IMP_00003",
          "Existing Init installation requires an operator-selected prerequisite migration: " +
            release.releaseCode,
        );
    }
  },

  /** Requalifies the entire dependency graph and all source composition before the first write. */
  preflightPrerequisitePlan: async function (request, plan) {
    const drafts = await this.assertDeployedProcessReleases(request, plan.releases, "executeInit");
    const governed = plan.releases.filter(release => governedProcessSelections.has(release));
    if (!plan.prerequisiteReferences?.length && !governed.length) return drafts;
    const canonical = new Map(
      this.discoverReleases(plan.dataType).map((release) => [
        release.releaseCode,
        release,
      ]),
    );
    for (const release of await this.governedProcessReleases(request, governed.map(release => release.releaseCode))) {
      canonical.set(release.releaseCode, release);
    }
    for (const reference of plan.prerequisiteReferences || []) {
      const release = this.discoverPrerequisite(reference, plan.dataType);
      canonical.set(release.releaseCode, release);
    }
    await this.assertReferenceReceipts(plan.referenceReleases);
    for (const release of [
      ...plan.releases,
      ...(plan.referenceReleases || []),
    ]) {
      const current = canonical.get(release.releaseCode);
      if (
        !current ||
        current.invalidManifest ||
        current.version !== release.version ||
        current.checksum !== release.checksum ||
        JSON.stringify(current.prerequisites) !==
          JSON.stringify(release.prerequisites)
      )
        throw this.error(
          "ERR_IMP_00003",
          "Data release prerequisite plan changed before execution: " +
            release.releaseCode,
        );
      if (!release.tenant || release.tenant === plan.tenant) {
        this.validateDestination(current);
        await this.resolveCompositionSources(plan, release, true);
      }
    }
    const contributions = await this.preflightContributions(request, plan);
    if (contributions.some((item) => item.ready !== true))
      throw this.error(
        "ERR_IMP_00003",
        "Data release prerequisite contribution is not ready",
      );
    return drafts;
  },

  /** Accepts only the proof issued after reauthorization on the exact live typed import route. */
  verifiedDefinitionImport: async function (request, requiredOperation) {
    const operation = request.router?.operation;
    if (!["preflightInit", "executeInit"].includes(operation)) return;
    const fail = () => { throw this.error("ERR_AUTH_00003", "The signed Init operation or selection changed"); };
    const body = request.httpRequest?.body;
    if (!body || !isDeepStrictEqual(request.releaseRequest, { ...body, dataType: "init" }) ||
        (requiredOperation && requiredOperation !== operation) ||
        NODICS.getRouter(("import_dataReleases_" + operation).toLowerCase(), "import") !== request.router ||
        request.moduleName !== "import" || request.method !== "POST") fail();
    // Local dispatch already bound its request privately. Direct HTTP goes through exactly the same verifier.
    let admission = signedInitAdmissions.get(request);
    if (!admission || requiredOperation === "executeInit") {
      const authorization = Object.entries(request.httpRequest.headers || {}).find(([key]) => key.toLowerCase() === "authorization");
      const verified = await this.admitGovernedRelease({ originalRequest: request, authorization: authorization?.[1],
        releaseRequest: body, dataType: "init", mode: operation === "executeInit" ? "execute" : "preflight" });
      admission = signedInitAdmissions.get(verified);
    }
    if (!admission || admission.route !== request.router || admission.tenant !== request.tenant ||
        !isDeepStrictEqual(admission.signedActor, request.authData) || !isDeepStrictEqual(admission.selectedBody, body)) fail();
    admission.admit();
    const definition = require("../../router/routers").import.dataReleases[operation];
    if (!SERVICE.DefaultSecuredRequestPipelineService.hasRoutePermission({ ...request, router: definition })) fail();
    return true;
  },

  /** Reads a single insert-only draft header and its exact records before deferring admission to the schema owner. */
  inactiveWorkflowDraft: function (release) {
    if (release.installer || release.lifecycle !== "REFERENCE" || release.selectionPolicy !== "EXPLICIT" ||
        release.declaredFiles?.length !== 2) return;
    const headers = release.declaredFiles.filter(f => /(?:^|\/)headers\/.+\.js$/.test(f));
    if (headers.length !== 1) return;
    const folder = this.releaseSourceOwner(release).path;
    const entries = Object.entries(this.requireReleaseFile(path.resolve(folder, "data", headers[0])) || {});
    if (entries.length !== 1) return;
    const [[moduleName, declarations]] = entries;
    const operations = Object.values(declarations);
    if (operations.length !== 1) return;
    const [header] = operations;
    const { schemaName, dataFilePrefix } = header?.options || {};
    if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(dataFilePrefix || "") ||
        !isDeepStrictEqual(header, { options: { enabled: true, insertOnly: true, schemaName, dataFilePrefix,
          operation: "saveAll" }, query: { code: "$code" } })) return;
    const workflow = SERVICE.DefaultProcessDefinitionContributionService;
    if (!workflow || SERVICE[this.configuration().installers?.PROCESS_DEFINITION] !== workflow) return;
    const owner = workflow.inactiveDraftOwner(release.destinationRole, moduleName, schemaName);
    if (!owner) return;
    return { owner, moduleName, schemaName, dataFilePrefix, rows: this.declaredReleaseRows(release, dataFilePrefix) };
  },

  /** Check Workflow and deployment admission. Return owner-reviewed inserts keyed only by the selected release objects. */
  assertDeployedProcessReleases: async function (request, releases, requiredOperation) {
    let selected = releases.filter(release => deployedProcessSelections.has(release));
    if (!selected.length) return;
    const role = CONFIG.get("runtimeRole");
    const explicitCodes = request?.releaseRequest?.releaseCodes;
    if (role?.code === "PROCESS" && role.publication === "OPERATIONAL" && Array.isArray(explicitCodes) &&
        request.releaseRequest.dataType === "init" && request.authData?.tokenType === "access" &&
        !request.releaseRequest.recoverOwnedMembers && !request.releaseRequest.recoverFailedRun && !request.releaseRequest.forceCurrent) {
      const definitions = selected.filter(release => explicitCodes.includes(release.releaseCode) &&
        release.dataType === "init" && release.installer === "PROCESS_DEFINITION" && release.destinationRole === role.code &&
        release.owningDomain === release.moduleName && release.tenant === request.tenant);
      const admission = definitions.length && await this.verifiedDefinitionImport(request, requiredOperation);
      if (admission) {
        const workflow = SERVICE.DefaultProcessDefinitionContributionService;
        if (!workflow || SERVICE[this.configuration().installers?.PROCESS_DEFINITION] !== workflow)
          throw this.error("ERR_IMP_00004", "The Workflow definition installer owner is unavailable");
        for (const release of definitions) {
          const current = this.discoverManifestRelease(release, "init");
          if (current.releaseCode !== release.releaseCode || current.invalidManifest ||
              !deployedProcessSelections.has(current) || current.owningDomain !== release.moduleName ||
              current.installer !== release.installer || current.destinationRole !== role.code ||
              current.checksum !== release.checksum || current.version !== release.version)
            throw this.error("ERR_IMP_00003", "The deployed Workflow definition changed after selection");
          this.validateDestination(current);
          await workflow.assertHumanImportOperations(request, current);
        }
        selected = selected.filter(release => !definitions.includes(release));
        if (!selected.length) return;
      }
    }
    const registry = SERVICE.DefaultProcessActionAdapterRegistryService;
    if (!registry?.reviewDeployedActions) {
      if (selected.some(release => deployedProcessSelections.get(release)))
        throw this.error("ERR_IMP_00004", "Process action approval owner is unavailable");
      return;
    }
    const actions = await registry.reviewDeployedActions(request);
    const drafts = new Map();
    const owners = new Set(actions.map(action => action.moduleName));
    if (role?.code === "PROCESS" && role.publication === "OPERATIONAL" &&
        request?.authData?.principalType === "human" && !request.authData.isSystem &&
        request.authData.tokenType === "access" && request.authData.tenant === request.tenant &&
        request.releaseRequest?.dataType === "init" && Array.isArray(explicitCodes) &&
        !request.releaseRequest.recoverOwnedMembers && !request.releaseRequest.recoverFailedRun && !request.releaseRequest.forceCurrent) {
      const pending = [];
      for (const release of selected) {
        if ((actions.length && !owners.has(release.moduleName)) ||
            release.installer || release.dataType !== "init" || release.tenant !== request.tenant ||
            release.owningDomain !== release.moduleName || !explicitCodes.includes(release.releaseCode)) {
          pending.push(release);
          continue;
        }
        const current = this.discoverManifestRelease(release, "init");
        if (current.invalidManifest || !deployedProcessSelections.has(current) || current.checksum !== release.checksum ||
            current.version !== release.version || current.moduleName !== release.moduleName ||
            current.releaseCode !== release.releaseCode || current.owningDomain !== current.moduleName)
          throw this.error("ERR_IMP_00003", "The inactive draft changed after selection");
        const draft = this.inactiveWorkflowDraft(current);
        // Only the projected, ungranted path needs the Workflow trigger exception.
        // Both deployed and directly selected schedule recipes need the owner's first-insert receipt.
        const checkTrigger = !actions.length && deployedProcessSelections.get(release) === true;
        if (!draft || (!checkTrigger && draft.owner === SERVICE.DefaultProcessDefinitionContributionService) ||
            !await this.verifiedDefinitionImport(request, requiredOperation)) {
          pending.push(release);
          continue;
        }
        this.validateDestination(current);
        const models = await draft.owner.assertInactiveDraftImport(request, current.moduleName, draft.rows);
        if (models !== undefined) {
          if (!Array.isArray(models) || models.length !== draft.rows.length)
            throw this.error("ERR_IMP_00003", "Incomplete owner draft review");
          drafts.set(release, { ...draft, release, models, saved: 0, approved: actions.length > 0 });
        }
      }
      if (pending.length !== selected.length &&
          !isDeepStrictEqual(new Set((await registry.reviewDeployedActions(request)).map(item => item.moduleName)), owners))
        throw this.error("ERR_IMP_00004", "Process action selection changed during draft verification");
      selected = pending;
    }
    if (selected.some(release => (actions.length || deployedProcessSelections.get(release)) && !owners.has(release.moduleName)))
      throw this.error("ERR_IMP_00004", "Process definition release is outside the approved action scope");
    return drafts;
  },

  /** A prerequisite must have a current exact tenant/environment receipt before its dependent is claimed. */
  assertPrerequisiteReceipts: async function (plan, release) {
    await this.assertReferenceReceipts(plan.referenceReleases);
    if (!release.prerequisites?.length) return;
    const receipts = await this.getInstallations(plan.tenant);
    for (const reference of release.prerequisites) {
      if (this.prerequisiteTenant(reference, plan.tenant) !== plan.tenant)
        continue;
      const dependency = {
        releaseCode: reference.moduleName + ":" + reference.sectionCode,
        dataType: plan.dataType,
      };
      const receipt = receipts.find(
        (item) => item.code === this.installationCode(plan.tenant, dependency),
      );
      if (
        !receipt ||
        receipt.status !== "CURRENT" ||
        receipt.version !== reference.version ||
        receipt.checksum !== reference.checksum
      )
        throw this.error(
          "ERR_IMP_00003",
          "Data release prerequisite is not current: " + dependency.releaseCode,
        );
    }
  },

  /** Partial or unacknowledged standard imports cannot establish a dependency for later writes. */
  assertPrerequisiteImportOutcome: function (plan, release, run) {
    if (!plan.prerequisiteReferences?.length || release.installer) return;
    if (
      run?.status !== "COMPLETED" ||
      !Number.isSafeInteger(run.summary?.recordsSucceeded) ||
      run.summary.recordsSucceeded <= 0 ||
      run.summary.recordsFailed !== 0 ||
      run.failures?.length ||
      run.validationErrors?.length
    )
      throw this.error(
        "ERR_IMP_00003",
        "Data release prerequisite plan import did not complete successfully: " +
          release.releaseCode,
      );
  },

  /**
   * Resolves immutable lower-layer JS definitions as source-only inputs to one delta.
   * Current lower releases supply inherited fields, never an automatic replay of
   * their other rows. Versions and custom installers remain separate executions.
   * @param {Object} plan Validated execution plan.
   * @param {Object} release Selected release being applied.
   * @returns {Promise<Object[]>} Ordered source-only inputs followed by the delta.
   */
  resolveCompositionSources: async function (
    plan,
    release,
    allowPlanned = false,
  ) {
    if (release.installer) return [release];
    const records = new Set(
      (release.declaredFiles || [])
        .filter((file) => /(?:^|\/)(?:records|data)\/.+\.js$/.test(file))
        .map((file) => path.basename(file)),
    );
    if (records.size === 0) return [release];
    const targets = this.releaseDatasetTargets(release);
    const candidates = (plan.sourceReleases || plan.releases)
      .filter(
        (candidate) =>
          !candidate.installer &&
          !candidate.invalidManifest &&
          candidate.moduleName !== release.moduleName &&
          candidate.dataType === release.dataType &&
          candidate.sourceRoot === release.sourceRoot &&
          this.compareModuleIndex(candidate.moduleIndex, release.moduleIndex) <
            0 &&
          (candidate.declaredFiles || []).some((file) =>
            records.has(path.basename(file)),
          ),
      )
      .filter((candidate) =>
        this.releaseDatasetTargets(candidate).some((target) =>
          targets.includes(target),
        ),
      )
      .sort((left, right) =>
        this.compareModuleIndex(left.moduleIndex, right.moduleIndex),
      );
    if (candidates.length === 0) return [release];
    const installed = new Map(
      (await this.getInstallations(plan.tenant)).map((item) => [
        item.code,
        item,
      ]),
    );
    const sources = [];
    for (const candidate of candidates) {
      this.validateDestination(candidate);
      const state = installed.get(
        this.installationCode(plan.tenant, candidate),
      );
      this.validateUpgradePolicy(candidate, state);
      const status = this.toCatalogueItem(candidate, state, false).status;
      const planned =
        allowPlanned &&
        ["NOT_INSTALLED", "UPDATE_AVAILABLE", "FAILED"].includes(status) &&
        plan.releases.some(
          (item) => item.releaseCode === candidate.releaseCode,
        );
      if (status !== "CURRENT" && !planned) {
        throw this.error(
          "ERR_IMP_00003",
          "Install the matching lower-layer release before its override: " +
            candidate.releaseCode,
        );
      }
      const source = Object.assign({}, candidate, { sourceOnly: true });
      if (releaseSourceOwners.has(candidate))
        releaseSourceOwners.set(source, releaseSourceOwners.get(candidate));
      sources.push(source);
    }
    return sources.concat([release]);
  },

  /** Returns explicit header target identities without creating a second data identity store. */
  releaseDatasetTargets: function (release) {
    const owner = this.releaseSourceOwner(release);
    const targets = [];
    if (!owner || !owner.path) return targets;
    for (const file of release.declaredFiles || []) {
      if (!/(?:^|\/)headers\/.+\.js$/.test(file)) continue;
      const headers = this.requireReleaseFile(
        path.resolve(owner.path, "data", file),
      );
      for (const [moduleName, definitions] of Object.entries(headers || {})) {
        for (const [headerName, header] of Object.entries(definitions || {})) {
          const options = (header && header.options) || {};
          const target = options.schemaName
            ? "schema:" + options.schemaName
            : options.indexName
              ? "index:" + options.indexName
              : "";
          if (target)
            targets.push(
              [
                path.basename(file),
                moduleName,
                headerName,
                target,
                options.dataFilePrefix || headerName,
              ].join(":"),
            );
        }
      }
    }
    return targets;
  },

  /**
   * Delegates trusted header-target admission to the owning capability before
   * any release claim or record dispatch. Never silently skips an unavailable
   * configured owner, rewrites a destination, or submits record/secret values.
   * @param {Object} release Immutable selected source descriptor.
   * @returns {Promise<boolean>} True after every selected target is admitted.
   * @override Extend through data.dataReleases.targetValidators and owner exports.
   */
  validateReleaseTargets: async function (release, tenant) {
    if (release.installer) return true;
    if (
      !(release.declaredFiles || []).some((file) =>
        /(?:^|\/)headers\/.+\.js$/.test(file),
      )
    )
      return true;
    const validators = this.configuration().targetValidators || {};
    const owner = this.releaseSourceOwner(release);
    if (!owner || !owner.path)
      throw this.error(
        "ERR_IMP_00003",
        "Data release source owner is unavailable",
      );
    for (const file of release.declaredFiles || []) {
      if (!/(?:^|\/)headers\/.+\.js$/.test(file)) continue;
      const headers = this.requireReleaseFile(
        path.resolve(owner.path, "data", file),
      );
      for (const [moduleName, definitions] of Object.entries(headers || {})) {
        for (const header of Object.values(definitions || {})) {
          const options = (header && header.options) || {};
          if (options.enabled === false || options.enabled === "false")
            continue;
          const targetModule = options.moduleName || moduleName;
          if (
            options.enterpriseCode !== undefined &&
            (typeof options.enterpriseCode !== "string" ||
              !/^[A-Za-z0-9_.:-]{1,128}$/.test(options.enterpriseCode))
          )
            throw this.error(
              "ERR_IMP_00003",
              "Explicit import enterprise code is invalid",
            );
          const providerName = validators[targetModule];
          if (!providerName) {
            if (options.enterpriseCode !== undefined)
              throw this.error(
                "ERR_IMP_00003",
                "Explicit import placement validator is unavailable",
              );
            continue;
          }
          const provider = SERVICE[providerName];
          if (!provider || typeof provider.validateImportTarget !== "function")
            throw this.error(
              "ERR_IMP_00003",
              "Data release target validator is unavailable: " + targetModule,
            );
          let admitted;
          try {
            admitted = await provider.validateImportTarget({
              releaseCode: release.releaseCode,
              moduleName: targetModule,
              schemaName: options.schemaName,
              indexName: options.indexName,
              operation: options.operation,
              destinationRole: release.destinationRole,
              lifecycle: release.lifecycle,
              ...(options.enterpriseCode !== undefined
                ? { tenant, enterpriseCode: options.enterpriseCode }
                : {}),
            });
          } catch (error) {
            throw this.targetAdmissionError(error);
          }
          if (admitted !== true)
            throw this.error(
              "ERR_IMP_00003",
              "Data release target was not admitted: " + targetModule,
            );
        }
      }
    }
    return true;
  },

  /** Normalizes owner refusal to reviewed diagnostic codes and fixed copy; never retains owner exceptions, stacks or payloads. @param {Error} error Owner refusal. @returns {Error} Content-free import error. */
  targetAdmissionError: function (error) {
    const messages = {
      ERR_PROFILE_MEMBERSHIP_UNAVAILABLE:
        "Customer onboarding prerequisites are unavailable; verify qualified eligibility collaborators and an approved published policy before retry",
      ERR_PROFILE_MEMBERSHIP_FORBIDDEN:
        "Customer onboarding is not admitted for the selected tenant and enterprise",
      ERR_PROFILE_ELIGIBILITY_OWNER:
        "Customer onboarding eligibility owner is unavailable",
      ERR_PROFILE_ELIGIBILITY_CONFIGURATION:
        "Customer onboarding eligibility is disabled or unqualified",
      ERR_PROFILE_ELIGIBILITY_COLLABORATORS:
        "Customer onboarding eligibility collaborators are unavailable or unqualified",
      ERR_PROFILE_ELIGIBILITY_POLICY:
        "Customer onboarding requires an approved current published eligibility policy",
      ERR_PROFILE_ELIGIBILITY_REGISTRY:
        "Customer onboarding eligibility property and outcome registrations are incomplete",
      ERR_PROFILE_ELIGIBILITY_AUDIT:
        "Customer onboarding decision audit or invalidation is unqualified",
    };
    const code = error?.code;
    const reviewed = typeof code === "string" && Object.hasOwn(messages, code);
    const normalized = this.error(
      "ERR_IMP_00003",
      reviewed
        ? messages[code]
        : "Data release target violates owner runtime policy",
    );
    if (reviewed) normalized.metadata = { targetReadinessCode: code };
    return normalized;
  },

  /**
   * Locates an EXPLICIT installer's declared implementing module on its manifest destination.
   * @param {Object} release Validated release returned by source discovery.
   * @param {string} [publication] Optional additional publication restriction on the exact manifest destination.
   * @returns {Object|undefined} Unique deployed installer receiver. Installation is separately authorized.
   * @override Preserve exact source, destination and single-provider identity.
   */
  releaseInstallerReceiver: function (release, publication) {
    if (!release || release.invalidManifest || release.selectionPolicy !== "EXPLICIT" ||
        !/^[A-Z][A-Z0-9_]{1,63}$/.test(release.installer || "") ||
        !release.destinationRole || (publication !== undefined && !["OPERATIONAL", "STAGED", "ONLINE"].includes(publication))) return undefined;
    const owner = SERVICE.DefaultDeploymentModuleOwnershipService;
    const placements = owner?.runtimeTopology?.().filter(placement => !placement.nodeCode &&
      placement.runtimeRole?.code === release.destinationRole &&
      ["OPERATIONAL", "STAGED", "ONLINE"].includes(placement.runtimeRole.publication) &&
      (publication === undefined || placement.runtimeRole.publication === publication));
    if (placements?.length !== 1) return undefined;
    const [placement] = placements;
    const receiverPublication = placement.runtimeRole.publication;
    const local = new Set(placement.modules.filter(name => !placement.remoteModules.includes(name)));
    const selector = ["data", "dataReleases", "installers", release.installer];
    const declared = owner.selectedModuleMetadata("kind", receiverPublication).flatMap(({ moduleName }) => {
      if (!local.has(moduleName)) return [];
      const receiver = owner.staticModuleReceiver(moduleName, {
        publication: receiverPublication, server: placement.serverCode, environment: placement.environmentCode,
      });
      if (!receiver) return [];
      const implementation = owner.readSelectedModuleProperty(moduleName, selector, receiverPublication, { optionalProperty: true });
      return implementation === undefined ? [] : [{ receiver, implementation }];
    });
    if (declared.length !== 1 || typeof declared[0].implementation !== "string" || !declared[0].implementation.trim())
      return undefined;
    return declared[0].receiver;
  },

  /** Resolves selected destination owners from immutable headers, never role names or source package identity. */
  releaseDestinationTargets: function (release, withFilePrefix = false) {
    const owner = this.releaseSourceOwner(release);
    if (!owner?.path)
      throw this.error(
        "ERR_IMP_00003",
        "Data release source owner is unavailable",
      );
    const targets = [];
    for (const file of release.declaredFiles || []) {
      if (!/(?:^|\/)headers\/.+\.js$/.test(file)) continue;
      const headers = this.requireReleaseFile(
        path.resolve(owner.path, "data", file),
      );
      for (const [moduleName, definitions] of Object.entries(headers || {})) {
        for (const [name, header] of Object.entries(definitions || {})) {
          const options = header?.options || {};
          if (options.enabled === false || options.enabled === "false")
            continue;
          targets.push({
            ...options,
            ...(withFilePrefix ? { dataFilePrefix: options.dataFilePrefix || name, headerQuery: header.query } : {}),
            moduleName:
              options.moduleName === undefined
                ? moduleName
                : options.moduleName,
          });
        }
      }
    }
    return targets;
  },

  /** Identifies the only release owner and lifecycle admitted to seed a dedicated Profile deployment assignment. */
  isDedicatedDeploymentRelease: function (release) {
    return release.moduleName === "profile" && release.owningDomain === "profile" &&
      release.dataType === "init" && release.selectionPolicy === "EXPLICIT" &&
      release.lifecycle === "REFERENCE" && release.destinationRole === "PLATFORM" && !release.installer;
  },

  /** Re-inspects original active-owner bytes retained by the aggregate manifest for one explicitly pinned execution. */
  retainedFirstInstallSource: function (current, pin) {
    const owner = NODICS.getRawModule(current.moduleName);
    if (!owner?.path || current.releaseCode !== pin.releaseCode)
      throw this.error("ERR_IMP_00003", "The original release is not uniquely retained by the active module");
    const archive = path.join(owner.path, "test", "evidence", "release-replay");
    const matches = [];
    for (const source of [owner.path, archive]) {
      const file = path.join(source, "data", "manifest.json");
      if (!isUnlinkedOwnedPath(owner.path, file))
        throw this.error("ERR_IMP_00003", "The retained source must remain inside its original owner");
      const manifest = this.readAggregateManifest(owner, file);
      for (const retained of Object.values(manifest?.retainedRoots || {})) {
        const section = retained.sections?.[current.sectionCode];
        if (section?.kind === "DATA_RELEASE" && section.dataType === "core" &&
            section.versioningPolicy === "IMMUTABLE" && section.version === pin.version && section.files &&
            this.releaseFileChecksum(section.files, this.validatePrerequisites(section.prerequisites)) === pin.checksum)
          matches.push({ source, file, section, retained });
      }
    }
    if (matches.length !== 1)
      throw this.error("ERR_IMP_00003", "The original release is not uniquely retained by the active module");
    const { source, file, section, retained } = matches[0];
    const release = this.inspectManifest(owner, "core", file, section, current.sectionCode, true,
      undefined, undefined, retained);
    if (release.invalidManifest || release.version !== pin.version || release.checksum !== pin.checksum)
      throw this.error("ERR_IMP_00003", "The retained original release does not match its recorded source bytes");
    retainedFirstInstallSources.set(release, source === archive);
    return release;
  },

  /** Computes the canonical seal of an ordered file map and its validated prerequisite pins. */
  releaseFileChecksum: function (files, prerequisites) {
    return crypto
      .createHash("sha256")
      .update(
        Object.keys(files)
          .sort()
          .map((file) => file + ":" + files[file])
          .join("|"),
      )
      .update(
        prerequisites.length
          ? "|prerequisites:" + JSON.stringify(prerequisites)
          : "",
      )
      .digest("hex");
  },

  /** Verifies the selected source section and its complete file seals for a schema-owned Staged source import. */
  validateStagedSourceRelease: function (release) {
    const owner = this.releaseSourceOwner(release);
    const dataRoot = path.join(owner.path, "data");
    const manifest = this.readAggregateManifest(
      owner,
      path.join(dataRoot, "manifest.json"),
    );
    const section = manifest?.sections?.[release.sectionCode];
    if (
      manifest?.module !== release.moduleName ||
      section?.kind !== "DATA_RELEASE" ||
      (section.selectionPolicy ?? "DEFAULT") !== release.selectionPolicy ||
      (section.dataType === "sample" &&
        release.selectionPolicy !== "EXPLICIT") ||
      section.lifecycle !== "PUBLISHABLE" ||
      section.dataType !== release.dataType ||
      section.version !== release.version ||
      section.sourceRoot !== release.sourceRoot ||
      !isDeepStrictEqual(section.environmentScope, release.environmentScope)
    )
      throw this.error(
        "ERR_IMP_00004",
        "Staged source release requires a matching publishable manifest section and selection policy",
      );
    this.validateLifecycleMetadata(
      section,
      release.moduleName,
      release.dataType,
      true,
    );
    const current = this.sourceRootFiles(dataRoot, release.sourceRoot);
    const hashes = Object.fromEntries(
      release.declaredFiles.map((file) => [file, current[file]]),
    );
    const declared = Object.fromEntries(
      Object.entries(section.files || {}).map(([file, hash]) => [
        file.startsWith(section.sourceRoot + "/")
          ? file
          : section.sourceRoot + "/" + file,
        hash,
      ]),
    );
    if (
      !isDeepStrictEqual(declared, hashes) ||
      this.releaseFileChecksum(
        hashes,
        this.validatePrerequisites(section.prerequisites),
      ) !== release.checksum
    )
      throw this.error(
        "ERR_IMP_00004",
        "Staged source release files differ from manifest seals",
      );
  },

  /**
   * Resolves one code from an exact, sealed Sample release's single selected schema dataset.
   * The read gives neither installation nor publication authority and does not prepare an import.
   * @param {string} releaseCode Canonical module and section identity.
   * @param {string} releaseVersion Explicit immutable release version.
   * @param {string} targetModule Logical destination schema owner.
   * @param {string} schemaName Selected destination schema.
   * @returns {string} Unique authored record code.
   */
  resolveStagedSampleRecordCode: function (releaseCode, releaseVersion, targetModule, schemaName) {
    const fail = () => this.error("ERR_IMP_00004", "Selected Staged Sample record is unavailable or ambiguous");
    const source = /^([A-Za-z][A-Za-z0-9._-]{0,127}):([A-Za-z][A-Za-z0-9_-]{0,127})$/.exec(releaseCode || "");
    if (!source || typeof releaseVersion !== "string") throw fail();
    const [, moduleName, sectionCode] = source;
    const release = this.discoverManifestRelease({ moduleName, sectionCode }, "sample");
    const environment = String(CONFIG.get("environment")?.class || "").toUpperCase();
    if (release.releaseCode !== releaseCode || release.version !== releaseVersion ||
        release.versioningPolicy !== "IMMUTABLE" || release.lifecycle !== "PUBLISHABLE" ||
        release.destinationRole !== "WCMS_STAGED" || release.initialPublicationPolicy !== "ADMIN_INITIATED" ||
        release.installer || !Array.isArray(release.environmentScope) ||
        !(release.environmentScope.includes("ALL") || release.environmentScope.includes(environment))) throw fail();
    this.validateStagedSourceRelease(release);
    const targets = this.releaseDestinationTargets(release).filter(target =>
      target.moduleName === targetModule && target.schemaName === schemaName,
    );
    const target = targets[0];
    const prefix = target?.dataFilePrefix;
    if (targets.length !== 1 || target.enabled !== true || target.indexName ||
        typeof prefix !== "string" || !prefix.trim()) throw fail();
    const datasets = SERVICE.DefaultImportUtilityService.declaredReleaseFiles([moduleName], [release], "data");
    const files = Object.entries(datasets).filter(([key]) => key.startsWith(prefix)).flatMap(([, paths]) => paths);
    if (files.length !== 1 || path.extname(files[0]) !== ".js") throw fail();
    const records = Object.values(this.requireReleaseFile(files[0]) || {});
    const code = records[0]?.code;
    if (records.length !== 1 || typeof code !== "string" || !/^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(code)) throw fail();
    return code;
  },

  /** Admits actual selected module/schema owners and explicit publication context before claims or dispatch. */
  validateDestination: function (release) {
    const policy = this.configuration();
    if (Object.hasOwn(policy, "allowedDestinationRoles"))
      throw this.error(
        "ERR_IMP_00003",
        "allowedDestinationRoles is retired; select destination owners explicitly",
      );
    if (Object.hasOwn(policy, "destinationEnforced") && policy.destinationEnforced !== true)
      throw this.error(
        "ERR_IMP_00003",
        "Destination ownership admission cannot be disabled",
      );
    const publication = CONFIG.get("runtimeRole")?.publication;
    if (!["STAGED", "ONLINE", "OPERATIONAL"].includes(publication))
      throw this.error(
        "ERR_IMP_00003",
        "Explicit import publication context is required",
      );
    if (release.lifecycle === "PUBLISHABLE" && publication !== "STAGED")
      throw this.error(
        "ERR_IMP_00004",
        "Publishable data requires a Staged destination",
      );
    const environment = String(
      (CONFIG.get("environment") || {}).class || "",
    ).toUpperCase();
    if (
      !Array.isArray(release.environmentScope) ||
      !release.environmentScope.length
    )
      throw this.error(
        "ERR_IMP_00003",
        "Data release environment metadata is required",
      );
    if (
      !release.environmentScope.includes("ALL") &&
      !release.environmentScope.includes(environment)
    )
      throw this.error(
        "ERR_IMP_00004",
        "Data release is not permitted for environment " + environment,
      );
    if (release.installer) {
      const provider = SERVICE[(policy.installers || {})[release.installer]];
      if (
        !provider ||
        typeof provider.preflightContribution !== "function" ||
        typeof provider.installContribution !== "function"
      )
        throw this.error(
          "ERR_IMP_00004",
          "Selected destination installer is unavailable",
        );
      return true;
    }
    let sourceVerified = stagedSourceReleases.has(release);
    if (sourceVerified) this.validateStagedSourceRelease(release);
    const targets = this.releaseDestinationTargets(release);
    if (!targets.length) {
      if (!NODICS.getModule?.(release.moduleName))
        throw this.error(
          "ERR_IMP_00004",
          "Selected destination module is unavailable",
        );
      return true;
    }
    for (const target of targets) {
      if (
        typeof target.moduleName !== "string" ||
        !/^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(target.moduleName)
      )
        throw this.error(
          "ERR_IMP_00003",
          "Import destination module is invalid",
        );
      const module = NODICS.getModule?.(target.moduleName);
      if (!module || !NODICS.getActiveModules().includes(target.moduleName))
        throw this.error(
          "ERR_IMP_00004",
          "Selected destination module is unavailable: " + target.moduleName,
        );
      if (target.schemaName && !target.indexName) {
        const schema = module.rawSchema?.[target.schemaName];
        if (!schema || schema.model !== true)
          throw this.error(
            "ERR_IMP_00004",
            "Selected destination schema owner is unavailable: " +
              target.moduleName +
              "." +
              target.schemaName,
          );
        const authoring = SERVICE.DefaultSchemaAuthoringPolicyService;
        if (!authoring || typeof authoring.describe !== "function")
          throw this.error(
            "ERR_IMP_00003",
            "Schema publication authority is unavailable",
          );
        const authority = authoring.describe(schema);
        if (authority.publishRequired && release.lifecycle !== "PUBLISHABLE")
          throw this.error(
            "ERR_IMP_00004",
            "Selected destination schema publication context refuses import",
          );
        if (authority.authoringAllowed !== true) {
          if (
            authority.stage !== "STAGED" ||
            authority.publishRequired !== true ||
            authority.stagedSourceOperation !== "saveAll" ||
            target.operation !== "saveAll"
          )
            throw this.error(
              "ERR_IMP_00004",
              "Selected destination schema publication context refuses import",
            );
          if (!sourceVerified) this.validateStagedSourceRelease(release);
          sourceVerified = true;
          stagedSourceReleases.add(release);
        }
      } else if (target.indexName && !target.schemaName) {
        const validator =
          SERVICE[(policy.targetValidators || {})[target.moduleName]];
        if (typeof validator?.validateImportTarget !== "function")
          throw this.error(
            "ERR_IMP_00004",
            "Selected destination index owner validator is unavailable",
          );
      } else
        throw this.error(
          "ERR_IMP_00003",
          "Import header requires one explicit schema or index destination",
        );
    }
    return true;
  },

  /** Projects operation responses using the same client-safe release contract as the catalogue. */
  operationReleases: async function (plan, mode) {
    if (mode === "CURRENT")
      return plan.releases.map((release) =>
        this.operationRelease(release, "CURRENT"),
      );
    let installations = await this.getInstallations(plan.tenant);
    let byCode = Object.fromEntries(
      installations.map((item) => [item.code, item]),
    );
    return plan.releases.map((release) =>
      this.toCatalogueItem(
        release,
        byCode[this.installationCode(plan.tenant, release)],
        this.activeExecutions.has(plan.tenant + ":" + release.dataType),
      ),
    );
  },

  /** Adds mandatory operation status fields without exposing internal paths or executable data. */
  operationRelease: function (release, status) {
    return Object.assign(this.publicRelease(release), {
      installedVersion: status === "CURRENT" ? release.version : undefined,
      status: status,
    });
  },

  /** Keeps execution scoped to releases that can change state. */
  executablePlan: function (
    plan,
    operationReleases,
    forceCurrent,
    zeroWorkCodes = new Set(),
  ) {
    let executableReleases = new Set(
      (operationReleases || [])
        .filter(
          (release) =>
            ["NOT_INSTALLED", "UPDATE_AVAILABLE", "FAILED"].includes(
              release.status,
            ) ||
            (forceCurrent === true &&
              !(plan.prerequisiteReferences || []).some(
                (reference) =>
                  reference.moduleName + ":" + reference.sectionCode ===
                  release.releaseCode,
              ) &&
              release.status === "CURRENT" &&
              zeroWorkCodes.has(release.releaseCode)),
        )
        .map((release) => release.releaseCode),
    );
    return Object.assign({}, plan, {
      releases: plan.releases.filter((release) =>
        executableReleases.has(release.releaseCode),
      ),
    });
  },

  /** Qualifies only explicitly requested Local recovery of an unchanged standard release's durable zero-write run. */
  qualifyZeroWorkRecoveries: async function (plan, releases) {
    const qualified = new Map();
    if (CONFIG.get("environment")?.class !== "LOCAL") return qualified;
    const candidates = releases.filter(
      (release) =>
        release.status === "CURRENT" &&
        plan.releases.some(
          (source) =>
            source.releaseCode === release.releaseCode && !source.installer,
        ),
    );
    if (!candidates.length) return qualified;
    const installations = await this.getInstallations(plan.tenant),
      history = SERVICE.DefaultImportRunService;
    if (typeof history?.get !== "function") return qualified;
    for (const release of candidates) {
      const receipts = installations.filter(
        (row) => row.code === this.installationCode(plan.tenant, release),
      );
      if (receipts.length !== 1) continue;
      const receipt = receipts[0];
      if (
        receipt?.status !== "CURRENT" ||
        receipt.version !== release.version ||
        receipt.checksum !== release.checksum ||
        !Number.isSafeInteger(receipt.revision) ||
        receipt.revision < 0 ||
        typeof receipt.runId !== "string" ||
        !receipt.runId
      )
        continue;
      const response = await history.get({
        tenant: plan.tenant,
        query: { runId: receipt.runId },
        options: { recursive: false, skipItemCache: true },
        searchOptions: { pageSize: 2, pageNumber: 1 },
      });
      if (
        response?.code !== "SUC_FIND_00000" || !isAcknowledgedGeneratedFind(response) ||
        !Array.isArray(response.result) || response.result.length !== 1 ||
        [response.count, response.total, response.totalCount].some(value => value !== undefined && value !== 1)
      )
        continue;
      const run = response.result[0];
      const sources = Array.isArray(run?.dataReleases)
        ? run.dataReleases.filter(
            (row) => row?.releaseCode === release.releaseCode,
          )
        : [];
      if (
        !run ||
        run.runId !== receipt.runId ||
        run.tenant !== plan.tenant ||
        run.dataType !== plan.dataType ||
        run.status !== "NO_DATA" ||
        run.validationOnly !== false ||
        !Array.isArray(run.modules) ||
        !run.modules.includes(release.moduleName) ||
        [
          "recordsRead",
          "recordsFinalized",
          "recordsDispatched",
          "recordsSucceeded",
          "recordsFailed",
          "recordsSkipped",
        ].some((key) => run.summary?.[key] !== 0) ||
        sources.length !== 1 ||
        sources[0].moduleName !== release.moduleName ||
        sources[0].version !== release.version ||
        sources[0].checksum !== release.checksum
      )
        continue;
      qualified.set(release.releaseCode, {
        runId: receipt.runId,
        revision: receipt.revision,
        checksum: receipt.checksum,
      });
    }
    return qualified;
  },

  /** Private qualification is bound to the exact preimage; serialized request fields cannot mint it. */
  isZeroWorkRecovery: function (plan, release, receipt) {
    const proof = zeroWorkRecoveryPlans.get(plan)?.get(release.releaseCode);
    return Boolean(
      proof &&
      receipt.runId === proof.runId &&
      receipt.revision === proof.revision &&
      receipt.checksum === proof.checksum &&
      release.checksum === proof.checksum &&
      receipt.version === release.version,
    );
  },

  /**
   * Resolves deliberately selected Init profiles for this environment and server.
   * @param {Object} policy Effective Init policy.
   * @returns {string[]} Selected profile codes.
   */
  selectedStartupProfileCodes: function (policy) {
    const profileSelections = policy.startupProfileSelections || [];
    if (
      !Array.isArray(profileSelections) ||
      profileSelections.length > 32 ||
      profileSelections.some((selection) => {
        const codes = selection && selection.profileCodes;
        return (
          !selection ||
          Object.keys(selection).some(
            (key) =>
              !["environmentCode", "serverCode", "profileCodes"].includes(key),
          ) ||
          typeof selection.environmentCode !== "string" ||
          !/^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(selection.environmentCode) ||
          typeof selection.serverCode !== "string" ||
          !/^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(selection.serverCode) ||
          !Array.isArray(codes) ||
          !codes.length ||
          codes.length > 32 ||
          new Set(codes).size !== codes.length ||
          codes.some(
            (code) =>
              typeof code !== "string" ||
              !/^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(code),
          )
        );
      }) ||
      new Set(
        profileSelections.map(
          (selection) => selection.environmentCode + ":" + selection.serverCode,
        ),
      ).size !== profileSelections.length
    ) {
      throw this.error(
        "ERR_IMP_00003",
        "Startup initialization profile selection is invalid",
      );
    }
    if (!profileSelections.length) return [];
    const environmentCode = NODICS.getSelectedEnvironmentName();
    const serverCode = NODICS.getServerName?.();
    if (
      typeof serverCode !== "string" ||
      !serverCode ||
      typeof environmentCode !== "string" ||
      !environmentCode
    )
      throw this.error(
        "ERR_IMP_00003",
        "Startup selection requires explicit environment and server identity",
      );
    return profileSelections
      .filter(
        (selection) =>
          selection.environmentCode === environmentCode &&
          selection.serverCode === serverCode,
      )
      .flatMap((selection) => selection.profileCodes);
  },

  /**
   * Discovers Init-only access recipes for an explicitly selected setup profile.
   * @param {Object} configuration Effective release policy.
   * @param {Set<string>} alreadySelected Locally active or explicitly selected owners.
   * @returns {Object[]} Qualified inactive owner recipes, without execution authority.
   */
  accessDefinitionContributions: function (configuration, alreadySelected) {
    const policy = configuration.types?.init || {};
    if (policy.enabled === false) return [];
    const codes = this.selectedStartupProfileCodes(policy);
    const pins = new Map();
    const owned = this.ownedInitializationProfiles(pins);
    const legacy = codes.length ? this.initializationProfiles(owned) : {};
    if (!Object.entries(owned).some(([code, profile]) => profile.includeAccessDefinitions === true &&
        configuration.initializationProfiles?.[code]?.enabled !== false &&
        configuration.initializationProfiles?.[code]?.includeAccessDefinitions !== false) &&
        !codes.some(code => legacy[code]?.includeAccessDefinitions === true)) return [];
    const topology = SERVICE.DefaultDeploymentModuleOwnershipService?.runtimeTopology?.();
    const initializer = SERVICE.DefaultFrameworkInitializerService;
    if (!Array.isArray(topology) || !initializer?.getPropertyBindingContext) {
      throw this.error("ERR_IMP_00003", "Access-definition contributions require selected deployment topology");
    }
    const context = initializer.getPropertyBindingContext(__filename);
    const placements = topology.filter(runtime => runtime.projectCode === context.projectCode &&
      runtime.environmentCode === context.environmentCode);
    if (!placements.some(runtime => runtime.serverCode === context.serverCode)) {
      throw this.error("ERR_IMP_00003", "Access-definition receiver is unavailable");
    }
    const peers = placements.filter(runtime => runtime.serverCode !== context.serverCode);
    const modules = [...new Set(peers.flatMap(runtime => runtime.modules))].sort();
    const definitions = configuration.contributionDefaults || {};
    return modules.flatMap(moduleName => {
      if (alreadySelected.has(moduleName)) return [];
      const owner = NODICS.getRawModule(moduleName);
      if (owner?.metaData?.nodics?.kind !== "capability") return [];
      const override = definitions[moduleName]?.accessDefinitions;
      const authored = override === undefined ? context.readModuleProperty(moduleName,
        ["data", "dataReleases", "contributionDefaults", moduleName, "accessDefinitions"],
        { optionalProperty: true }) : override;
      if (authored === undefined && owner.name !== moduleName) return [];
      const sections = authored === undefined ? this.routedAccessSections(owner, peers, context, pins.get(moduleName)) : authored;
      if (Array.isArray(sections) && !sections.length) return [];
      return [{ moduleName, sections, initOnly: true }];
    });
  },

  /** Share the existing Profile reference operation boundary with receiver discovery. */
  isAccessReference: function (options) {
    return options.operation === "ensureReferenceAll" &&
      ["permission", "userGroup", "enterpriseRole"].includes(options.schemaName);
  },

  /** Read only a routed Init section, requiring its current source bytes and exact owner. */
  routedInitRelease: function (owner, sectionCode, manifest) {
    const section = manifest.sections[sectionCode];
    if (section?.kind !== "DATA_RELEASE" || section.owningDomain !== owner.name ||
        section.dataType !== "init" || section.selectionPolicy !== "EXPLICIT") return;
    const release = this.inspectManifest(owner, "init", path.join(owner.path, "data", "manifest.json"),
      section, sectionCode, true, manifest.retainedRoots?.[section.sourceRoot], manifest.sections);
    if (release.checksum !== this.releaseFileChecksum(section.files, release.prerequisites))
      throw this.error("ERR_IMP_00003", "Routed Init source differs from its manifest: " + release.releaseCode);
    return release;
  },

  /**
   * Extend eligible profile pins with required Profile packages and their same-owner access
   * prerequisites. Optional capability routes require independent membership in the profile.
   * Never project a registration route into startup execution or add unrelated permissions.
   */
  routedAccessSections: function (owner, peers, context, pins) {
    const selected = new Set(pins);
    const profile = CONFIG.get("profileModuleName");
    const role = CONFIG.get("runtimeRole");
    if (!profile || role?.code !== "PLATFORM" || role.publication !== "OPERATIONAL" ||
        !NODICS.getActiveModules().includes(profile)) return [...selected];
    const routes = SERVICE.DefaultModuleRegistrationAgentService?.peerActivationPackages?.(
      owner, peers, context, [profile]) || [];
    const pending = routes.filter(route => route.required || selected.size)
      .map(route => ({ sectionCode: route.code.slice(owner.name.length + 1) }));
    if (!pending.length) return [...selected];
    const manifest = this.readAggregateManifest(owner, path.join(owner.path, "data", "manifest.json"));
    const visited = new Map();
    const limit = this.releaseLimit("maximumModulesPerRun");
    while (pending.length) {
      const { sectionCode, version, checksum } = pending.pop();
      if (!visited.has(sectionCode) && visited.size >= limit)
        throw this.error("ERR_IMP_00003", "Profile activation exceeds the release limit");
      const release = visited.get(sectionCode) || this.routedInitRelease(owner, sectionCode, manifest);
      if (!release || release.installer || release.lifecycle !== "REFERENCE" || release.destinationRole !== role.code ||
          (checksum && (version !== release.version || checksum !== release.checksum)))
        throw this.error("ERR_IMP_00003", "Invalid Profile activation dependency: " + owner.name + ":" + sectionCode);
      if (visited.has(sectionCode)) continue;
      const targets = this.releaseDestinationTargets(release);
      if (!targets.length || targets.some(target => target.moduleName !== profile ||
          target.indexName || !this.isAccessReference(target)))
        throw this.error("ERR_IMP_00003", "Profile activation requires access definitions: " + release.releaseCode);
      visited.set(sectionCode, release);
      selected.add(sectionCode);
      pending.push(...release.prerequisites.filter(pin => pin.moduleName === owner.name));
    }
    return [...selected];
  },

  /** Resolve explicitly routed optional Workflow packages without granting installation or scheduling. */
  routedProcessSections: function (owner, peers, context, actions) {
    const workflow = SERVICE.DefaultProcessDefinitionContributionService;
    if (!actions.length || !workflow?.routedDefinitionSections) return [];
    const targets = ["workflow", "cronjob"].filter(name => NODICS.getActiveModules().includes(name));
    const routes = SERVICE.DefaultModuleRegistrationAgentService?.peerActivationPackages?.(
      owner, peers, context, targets)?.filter(route => !route.required) || [];
    if (!routes.length) return [];
    const manifest = this.readAggregateManifest(owner, path.join(owner.path, "data", "manifest.json"));
    const packages = [];
    for (const route of routes) {
      const release = this.routedInitRelease(owner, route.code.slice(owner.name.length + 1), manifest);
      if (!release || !this.isProcessDefinition(release)) continue;
      if (release.installer === "PROCESS_DEFINITION" && release.destinationRole === "PROCESS" &&
          route.targetModule === "workflow") packages.push({ release });
      else {
        const draft = this.inactiveWorkflowDraft(release);
        if (draft?.moduleName === route.targetModule) packages.push({ release, draft });
      }
    }
    return workflow.routedDefinitionSections(actions, packages);
  },

  /** Discovers owner Init recipes for admitted actions on the operational Workflow receiver. */
  processDefinitionContributions: function (configuration, alreadySelected, actionDeclarations) {
    if (!alreadySelected.has("workflow") || configuration.types?.init?.enabled === false ||
        CONFIG.get("runtimeRole")?.publication !== "OPERATIONAL") return [];
    const registry = SERVICE.DefaultProcessActionAdapterRegistryService;
    const initializer = SERVICE.DefaultFrameworkInitializerService;
    const topology = SERVICE.DefaultDeploymentModuleOwnershipService?.runtimeTopology?.();
    if (!registry?.allowedActions || !initializer?.getPropertyBindingContext || !Array.isArray(topology)) return [];

    const context = initializer.getPropertyBindingContext(__filename);
    const placements = topology.filter(runtime => runtime.projectCode === context.projectCode &&
      runtime.environmentCode === context.environmentCode);
    if (!placements.some(runtime => runtime.serverCode === context.serverCode && runtime.modules.includes("workflow")))
      return [];
    const peerModules = new Set(placements.filter(runtime => runtime.serverCode !== context.serverCode)
      .flatMap(runtime => runtime.modules));
    const actions = actionDeclarations ?? registry.allowedActions();
    const frameworkOnly = actions.length === 1 && registry.actionKey?.(actions[0]) === "nodics.process.noop";
    const projected = actionDeclarations === undefined && frameworkOnly
      ? (registry.availableDeployedActions?.() ?? [])
      : [];
    const selectedActions = projected.length ? projected : actions;
    const owners = new Set(selectedActions.map(action => action?.moduleName));
    let deployed = projected.length ? projected : undefined;

    return [...owners].filter(moduleName => peerModules.has(moduleName) && !alreadySelected.has(moduleName))
      .flatMap(moduleName => {
        const owner = NODICS.getRawModule(moduleName);
        if (owner?.metaData?.nodics?.kind !== "capability") return [];
        const override = configuration.contributionDefaults?.[moduleName]?.processDefinitions;
        let sections = override === undefined ? context.readModuleProperty(moduleName,
          ["data", "dataReleases", "contributionDefaults", moduleName, "processDefinitions"],
          { optionalProperty: true }) : override;
        if (sections === undefined && CONFIG.get("runtimeRole")?.code === "PROCESS" &&
            SERVICE.DefaultProcessDefinitionContributionService?.reviewSections) {
          if (owner.name !== moduleName) return [];
          deployed ??= registry.availableDeployedActions?.() || [];
          const selected = deployed.filter(action => action.moduleName === moduleName &&
            selectedActions.some(item => item?.moduleName === moduleName &&
              (item.operation === undefined || item.operation === action.operation)));
          sections = SERVICE.DefaultProcessDefinitionContributionService.reviewSections(selected,
            () => this.processReviewSources(owner));
          if (!sections.length) sections = this.routedProcessSections(owner,
            placements.filter(runtime => runtime.serverCode !== context.serverCode), context, selected);
        }
        if (sections === undefined || (Array.isArray(sections) && !sections.length)) return [];
        return [{ moduleName, sections, initOnly: true, processOnly: true, requiresActionApproval: projected.length > 0 }];
      });
  },

  /** Inspect the selected owner's Process Init releases directly, without recursive catalogue discovery. */
  processReviewSources: function (owner) {
    const file = path.join(owner.path, "data", "manifest.json");
    const manifest = this.readAggregateManifest(owner, file);
    const releases = [];
    for (const [code, section] of Object.entries(manifest?.sections || {})) {
      if (section?.kind !== "DATA_RELEASE" || section.dataType !== "init" ||
          section.installer !== "PROCESS_DEFINITION" || section.owningDomain !== owner.name ||
          section.destinationRole !== "PROCESS" || !this.isProcessDefinition(section)) continue;
      const release = this.inspectManifest(owner, "init", file, section, code, true,
        manifest.retainedRoots?.[section.sourceRoot], manifest.sections);
      if (release.checksum !== this.releaseFileChecksum(section.files, release.prerequisites))
        throw this.error("ERR_IMP_00003", "Process definition source differs from its manifest: " + release.releaseCode);
      releases.push(release);
    }
    return releases;
  },

  /** Keeps detached Process recipes on their declared Init receiver. */
  isProcessDefinition: function (section) {
    return section.destinationRole === CONFIG.get("runtimeRole")?.code ||
      (section.destinationRole === "CRON" && NODICS.getActiveModules().includes("cronjob"));
  },

  /** Qualifies exact requested Init definitions from the currently approved Process action owners. */
  governedProcessReleases: async function (request, releaseCodes) {
    if (!releaseCodes.length) return [];
    const role = CONFIG.get("runtimeRole");
    const caller = request?.authData;
    if (role?.code !== "PROCESS" || role.publication !== "OPERATIONAL" ||
        this.configuration().types?.init?.enabled === false || caller?.tokenType !== "access" ||
        caller.principalType !== "human" || caller.isSystem === true || caller.tenant !== request.tenant)
      return [];
    const registry = SERVICE.DefaultProcessActionAdapterRegistryService;
    if (!registry?.reviewApprovedRemoteActions) return [];
    const known = new Set(NODICS.getActiveModules?.() || []);
    const configuration = this.configuration();
    const requestedOwners = releaseCodes.map(code => ({ moduleName: code.split(":")[0] }));
    const choices = selections => new Set(selections.flatMap(({ moduleName, sections }) =>
      sections.map(sectionCode => moduleName + ":" + sectionCode)));
    const candidates = registry.reviewDeployedActions
      ? choices(this.processDefinitionContributions(configuration, known, requestedOwners))
      : new Set();
    const approved = releaseCodes.some(code => candidates.has(code))
      ? choices(this.processDefinitionContributions(configuration, known, await registry.reviewDeployedActions(request)))
      : new Set();
    const remaining = releaseCodes.filter(code => !candidates.has(code));
    const modules = remaining.length
      ? new Set((await registry.reviewApprovedRemoteActions(request)).map(action => action.moduleName))
      : new Set();
    const releases = [];
    for (const code of releaseCodes) {
      const [moduleName, sectionCode] = code.split(":");
      const deployed = approved.has(code);
      if (!sectionCode || (!deployed && !modules.has(moduleName))) continue;
      const owner = NODICS.getRawModule(moduleName);
      if (owner?.name !== moduleName || !owner.path || owner.metaData?.nodics?.kind !== "capability") continue;
      const manifestPath = path.join(owner.path, "data", "manifest.json");
      const manifest = this.readAggregateManifest(owner, manifestPath);
      const section = manifest?.sections?.[sectionCode];
      if (section?.kind !== "DATA_RELEASE" || section.dataType !== "init" || section.owningDomain !== moduleName ||
          (deployed
            ? !this.isProcessDefinition(section)
            : section.selectionPolicy !== "EXPLICIT" || section.installer !== "PROCESS_DEFINITION" || section.destinationRole !== role.code))
        continue;
      const release = this.inspectManifest(owner, "init", manifestPath, section, sectionCode, true,
        manifest.retainedRoots?.[section.sourceRoot], manifest.sections);
      governedProcessSelections.add(release);
      if (deployed) deployedProcessSelections.set(release, true);
      releases.push(release);
    }
    return releases;
  },

  /** Reads one sealed JSON section using the existing confined contribution snapshot. */
  readSealedSampleSection: function (owner, manifest, sectionCode, kinds) {
    const fail = () => this.error("ERR_IMP_00003", "Sealed Sample source is invalid");
    if (typeof sectionCode !== "string" || !/^[A-Za-z][A-Za-z0-9_-]{0,127}$/.test(sectionCode) ||
        !Object.hasOwn(manifest.sections, sectionCode)) throw fail();
    try {
      const section = manifest.sections[sectionCode];
      const files = Object.entries(section.files || {});
      const [name, digest] = files[0] || [];
      if (!kinds.includes(section.kind) || !/^sample-v\d{3}$/.test(section.sourceRoot || "") ||
          files.length !== 1 || !name.endsWith(".json") || !/^[a-f0-9]{64}$/.test(digest || "") ||
          (section.kind === "DATA_RELEASE" &&
            (section.dataType !== "sample" || section.selectionPolicy !== "EXPLICIT" ||
              section.lifecycle !== "PUBLISHABLE"))) throw fail();
      const snapshot = this.contributionSourceSnapshot(owner, section.sourceRoot, [name]);
      const current = JSON.parse(snapshot.manifest);
      const bytes = snapshot.files.get(name);
      if (current.module !== owner.name || current.contractVersion !== manifest.contractVersion ||
          !isDeepStrictEqual(current.sections?.[sectionCode], section) ||
          crypto.createHash("sha256").update(bytes).digest("hex") !== digest) throw fail();
      return JSON.parse(bytes);
    } catch (_) {
      throw fail();
    }
  },

  /** Reads an inert Sample source from an active content pack without installation authority. */
  activeContentPackSampleSource: function (moduleName, sectionCode) {
    const owner = NODICS.getRawModule(moduleName);
    if (owner?.name !== moduleName || !owner.path || owner.metaData?.nodics?.kind !== "content-pack" ||
        !NODICS.getActiveModules().includes(moduleName)) return undefined;
    const manifest = this.readAggregateManifest(owner, path.join(owner.path, "data", "manifest.json"));
    if (!manifest || !Object.hasOwn(manifest.sections, sectionCode)) return undefined;
    return this.readSealedSampleSection(owner, manifest, sectionCode, ["SOURCE_CONTRIBUTION"]);
  },

  /**
   * Reads the named Sample profile's inert owner recipe and any sealed publication sources.
   * The recipe authorizes neither installation nor publication.
   * @param {string} moduleName Content pack owner.
   * @param {string} profileCode Application profile map key.
   * @param {Object} options Selected preparation and lazy deployment binding context.
   * @returns {Object|undefined} Validated recipe or no owner recipe.
   */
  applicationPreparationRecipe: function (moduleName, profileCode, options = {}) {
    if (typeof NODICS === "undefined" || !NODICS.getRawModule || typeof profileCode !== "string" ||
        !/^[a-z][a-z0-9_-]{0,63}$/.test(profileCode)) return undefined;
    const owner = NODICS.getRawModule(moduleName);
    if (owner?.name !== moduleName) return undefined;
    return this.readApplicationPreparationRecipe(owner, profileCode, options);
  },

  /** Resolve a Sample's exact logical import connection from its owning manifest and unique deployed role. */
  preparationReceiver: function (section) {
    if (section?.kind !== 'DATA_RELEASE' || section.dataType !== 'sample' ||
        section.selectionPolicy !== 'EXPLICIT' || !section.destinationRole) return;
    const owner = SERVICE.DefaultDeploymentModuleOwnershipService;
    const placements = owner?.runtimeTopology?.().filter(item => !item.nodeCode &&
      item.runtimeRole?.code === section.destinationRole && item.modules.includes('import') &&
      !item.remoteModules.includes('import'));
    if (placements?.length !== 1) return;
    const [runtime] = placements;
    const authority = { server: runtime.serverCode, environment: runtime.environmentCode,
      publication: runtime.runtimeRole.publication };
    const receiver = owner.staticModuleReceiver('import', authority);
    if (!receiver?.connectionName || receiver.runtimeRole?.code !== section.destinationRole) return;
    if (section.installer && this.releaseInstallerReceiver(section, authority.publication)?.connectionName !== receiver.connectionName) return;
    return receiver.connectionName;
  },

  /** Reads the same confined recipe for a caller that already resolved the exact registered or detached owner. */
  readApplicationPreparationRecipe: function (owner, profileCode, options = {}) {
    if (!owner?.path || !owner.name || owner.metaData?.nodics?.kind !== "content-pack" ||
        typeof profileCode !== "string" || !/^[a-z][a-z0-9_-]{0,63}$/.test(profileCode)) return undefined;
    const moduleName = owner.name;
    const manifest = this.readAggregateManifest(owner, path.join(owner.path, "data", "manifest.json"));
    const recipeSection = profileCode + "PreparationRecipe";
    if (!manifest || !Object.hasOwn(manifest.sections, recipeSection)) return undefined;

    const fail = () => this.error("ERR_IMP_00003", "Application preparation source is invalid");
    const read = (sectionCode, kinds) => this.readSealedSampleSection(owner, manifest, sectionCode, kinds);

    try {
      const recipe = read(recipeSection, ["SOURCE_CONTRIBUTION"]);
      const steps = value => Array.isArray(value) && value.length <= 256 &&
        value.every(step => step && typeof step === "object" &&
          /^[A-Za-z][A-Za-z0-9._-]{0,127}:[A-Za-z][A-Za-z0-9_-]{0,127}$/.test(step.code || ""));
      if (!steps(recipe.dataPackages) || (recipe.referencePreparation !== undefined &&
          (!recipe.referencePreparation || Object.getPrototypeOf(recipe.referencePreparation) !== Object.prototype ||
            Object.keys(recipe.referencePreparation).length > 32 ||
            !Object.values(recipe.referencePreparation).every(reference => steps(reference?.prerequisites))))) throw fail();

      // Detached discovery needs only the declarations, before source or runtime projections.
      if (options.declarationOnly) return recipe;
      let context;
      const project = ({ runtimeTarget, publicationSource, ...step }) => {
        const [sourceModule, sectionCode] = step.code.split(":");
        if (sourceModule === moduleName && step.targetServer === undefined && step.targetAuthority === undefined &&
            (runtimeTarget === true || runtimeTarget === undefined && step.preparationTemplate)) {
          const section = manifest.sections[sectionCode];
          const template = step.preparationTemplate && CONFIG.get('backofficeApplicationInitialization')
            ?.preparationTemplates?.[step.preparationTemplate];
          const media = (step.type || template?.type) === 'MEDIA_ASSET_MANIFEST';
          const selected = media ? SERVICE.DefaultDeploymentModuleOwnershipService
            ?.staticModuleReceiver?.('media', { publication: 'STAGED' }) : undefined;
          const receiver = media ? selected?.connectionName : this.preparationReceiver(section);
          const role = media ? selected?.runtimeRole?.code : section?.destinationRole;
          if (!receiver || !role || media && (step.manifestModule !== moduleName || !step.manifestPath) ||
              [step.targetRuntimeRole, template?.targetRuntimeRole].some(value => value !== undefined && value !== role)) throw fail();
          if (step.preparationTemplate) {
            if (!media) {
              if (section?.kind !== "DATA_RELEASE" || section.dataType !== "sample" ||
                  [step.dataType, template?.dataType].some(value => value !== undefined && value !== section.dataType))
                throw fail();
              step.dataType = section.dataType;
            }
            step.targetRuntimeRole = role;
          }
          step.targetServer = receiver;
        }
        if (runtimeTarget !== undefined) {
          // A reviewed alias may already be the signed target server value.
          const receiver = runtimeTarget === true ? step.targetServer : runtimeTarget;
          if (typeof receiver !== "string" || !receiver) throw fail();
          context ??= options.getBindingContext();
          step.targetServer ??= context.readRuntimeProperty(receiver, ["runtimeIdentity", "serverCode"]);
          const targetRole = context.readRuntimeProperty(receiver, ["runtimeRole", "code"]);
          if (step.preparationTemplate && step.targetRuntimeRole !== undefined && step.targetRuntimeRole !== targetRole)
            throw fail();
          step.targetRuntimeRole = targetRole;
          if (sourceModule === moduleName && step.dataType === undefined &&
              step.type !== "MEDIA_ASSET_MANIFEST") {
            const source = manifest.sections[sectionCode];
            if (source?.kind !== "DATA_RELEASE" || source.dataType !== "sample") throw fail();
            step.dataType = source.dataType;
          }
        }
        if (publicationSource !== undefined) {
          if (sourceModule !== moduleName) throw fail();
          step.publicationPlan = publicationSource === true
            ? read(sectionCode, ["DATA_RELEASE"])
            : read(publicationSource, ["SOURCE_CONTRIBUTION"]);
        }
        return step;
      };
      if (options.materializeDataPackages) recipe.dataPackages = recipe.dataPackages.map(project);
      if (options.materializePrerequisites && options.preparationSelection !== undefined &&
          recipe.referencePreparation && Object.hasOwn(recipe.referencePreparation, options.preparationSelection)) {
        const selected = recipe.referencePreparation[options.preparationSelection];
        selected.prerequisites = selected.prerequisites.map(project);
      }
      return recipe;
    } catch (_) {
      throw fail();
    }
  },

  /**
   * Reads explicitly offered storefront profiles from the same sealed source
   * as their preparation steps. Later property overrides still apply.
   * @param {Object} configured Effective profile overrides.
   * @param {string[]} modules Active owners or one already selected detached pack.
   * @returns {Object} Profile declarations without activation or release permission.
   */
  storefrontPreparationProfiles: function (configured = {}, modules, read) {
    if (!configured || typeof NODICS === "undefined" || !NODICS.getRawModule) return configured || {};
    const validCode = code => /^[a-z][a-z0-9_-]{0,63}$/.test(code);
    let declarations = configured;
    for (const [code, profile] of Object.entries(configured)) {
      if (!validCode(code) || typeof profile?.owner !== "string" || profile.enabled === false ||
          (profile.type !== undefined && profile.type !== "STOREFRONT_DOMAIN_BUNDLE")) continue;
      // Canonicalize only the authored selector. Recipes, manifests and prepared profiles
      // retain the exact owner identity for their later namespace and digest checks.
      const owner = NODICS.resolveConfigurationModuleName?.(profile.owner) ?? profile.owner;
      if (owner !== profile.owner) {
        if (declarations === configured) declarations = { ...configured };
        declarations[code] = { ...profile, owner };
      }
    }
    const candidates = Object.entries(declarations).filter(([code, profile]) => profile &&
      profile.enabled !== false && validCode(code) &&
      (profile.type === undefined || profile.type === "STOREFRONT_DOMAIN_BUNDLE") &&
      ["type", "owner", "applicationCode", "baselineCode"].some(key => !Object.hasOwn(profile, key)));
    const discover = typeof SERVICE === "undefined" ||
      !SERVICE.DefaultFrameworkInitializerService?.collectionReplaced?.(["backofficeApplicationInitialization", "profiles"]);
    if (!discover && !candidates.length) return declarations;
    const profiles = {};
    for (const moduleName of modules || NODICS.getActiveModules?.() || []) {
      const owner = NODICS.getRawModule(moduleName);
      if (owner?.name !== moduleName || !owner.path || owner.metaData?.nodics?.kind !== "content-pack")
        continue;
      const manifest = this.readAggregateManifest(owner, path.join(owner.path, "data", "manifest.json"));
      const selected = [...candidates];
      if (discover) {
        for (const section of Object.keys(manifest?.sections || {})) {
          if (!section.endsWith("PreparationRecipe")) continue;
          const code = section.slice(0, -"PreparationRecipe".length);
          if (validCode(code) && !Object.hasOwn(declarations, code)) selected.push([code, {}]);
        }
      }
      for (const [code, override] of selected) {
        if (Object.hasOwn(override, "owner") && override.owner !== moduleName) continue;
        const sectionCode = code + "PreparationRecipe";
        if (manifest?.sections[sectionCode]?.kind !== "SOURCE_CONTRIBUTION") continue;
        const recipe = this.readSealedSampleSection(owner, manifest, sectionCode, ["SOURCE_CONTRIBUTION"]);
        if (recipe?.applicationCode !== undefined &&
            (typeof recipe.applicationCode !== "string" || !/^[a-z][a-z0-9_-]{0,63}$/.test(recipe.applicationCode)))
          throw this.error("ERR_IMP_00003", "Storefront preparation application identity is invalid");
        if (!Object.hasOwn(declarations, code) && (typeof recipe?.baseline?.releaseCode !== "string" ||
            !recipe.baseline.releaseCode.startsWith(moduleName + ":"))) continue;
        // Only a selected application may contribute identity and presentation. A channel grants no access.
        const binding = owner.metaData.nodics.salesChannelApplication;
        let application;
        if (binding?.sourceModule && binding.applicationCodePath === binding.sourceModule + ".application.code" &&
            /^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(binding.sourceModule)) {
          const selectedApplication = read ? read([binding.sourceModule, "application"])
            : CONFIG.get(binding.sourceModule)?.application;
          if (selectedApplication?.projectModuleName === moduleName) application = selectedApplication;
        }
        const applicationCode = Object.hasOwn(override, "applicationCode") ? override.applicationCode
          : recipe?.applicationCode ?? application?.code;
        if (applicationCode === undefined) continue;
        if (typeof applicationCode !== "string" || !/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(applicationCode))
          throw this.error("ERR_IMP_00003", "Storefront preparation application identity is invalid");
        if (Object.hasOwn(profiles, code))
          throw this.error("ERR_IMP_00003", "Storefront preparation profile declaration is ambiguous");
        profiles[code] = {
          type: "STOREFRONT_DOMAIN_BUNDLE",
          owner: moduleName,
          applicationCode,
          baselineCode: code,
          ...override,
        };
        const visual = application?.visual;
        if (applicationCode === application?.code && visual && typeof visual.mediaCode === "string" &&
            typeof visual.alt === "string" && override.presentation !== null &&
            !Object.hasOwn(override.presentation || {}, "visual")) {
          profiles[code].presentation = { ...override.presentation, visual: { mediaCode: visual.mediaCode, alt: visual.alt } };
        }
      }
    }
    const selected = { ...declarations, ...profiles };
    for (const [code, profile] of candidates) {
      if (!Object.hasOwn(profiles, code) && !Object.keys(profile).length) delete selected[code];
    }
    return selected;
  },

  /** Applies receiver exclusions to one selected pack without admitting profiles from other owners. */
  selectedStorefrontProfiles: function (moduleName, configured) {
    const effective = CONFIG.get("backofficeApplicationInitialization")?.profiles;
    if (effective === null || effective === false || configured === null || configured === false) return {};
    const replaced = SERVICE.DefaultFrameworkInitializerService?.collectionReplaced?.(
      ["backofficeApplicationInitialization", "profiles"]);
    const selections = replaced ? effective || {} : { ...configured, ...effective };
    const profiles = this.storefrontPreparationProfiles(selections, [moduleName]);
    return Object.fromEntries(Object.entries(profiles).filter(([, profile]) =>
      profile?.owner === moduleName && profile.type === "STOREFRONT_DOMAIN_BUNDLE" && profile.enabled !== false));
  },

  /** Resolves a configured Sample CMS baseline or the exact selection of its active storefront pack. */
  stagedSampleBaseline: function (code, configured) {
    if ((configured !== undefined && (!configured || Object.getPrototypeOf(configured) !== Object.prototype)) ||
        typeof NODICS === "undefined" || !NODICS.getActiveModules) return configured;
    const active = NODICS.getActiveModules();
    const profiles = this.storefrontPreparationProfiles(CONFIG.get("backofficeApplicationInitialization")?.profiles);
    const selected = Object.entries(profiles).filter(([, profile]) =>
      profile?.enabled !== false && profile?.type === "STOREFRONT_DOMAIN_BUNDLE" &&
      profile.baselineCode === code && active.includes(profile.owner));
    if (selected.length !== 1) return configured;
    const [[profileCode, profile]] = selected;
    const baseline = this.applicationPreparationRecipe(profile.owner, profileCode, { declarationOnly: true })?.baseline;
    if (baseline === undefined) return configured;
    if (!baseline || Object.keys(baseline).sort().join(",") !== "releaseCode,releaseVersion,sourceVersion" ||
        typeof baseline.releaseCode !== "string" || !baseline.releaseCode.startsWith(profile.owner + ":") ||
        !/^[A-Za-z][A-Za-z0-9_-]{0,127}$/.test(baseline.releaseCode.slice(profile.owner.length + 1)) ||
        typeof baseline.releaseVersion !== "string" || !/^\d+\.\d+\.\d+$/.test(baseline.releaseVersion) ||
        typeof baseline.sourceVersion !== "string" || !baseline.sourceVersion)
      throw this.error("ERR_IMP_00003", "Storefront Sample baseline selection is invalid");
    return { ...baseline, dataType: "sample", ...configured };
  },

  /**
   * Selects direct operational Sample steps from the chosen storefront packs' owner recipes.
   * @param {Set<string>} alreadySelected Locally active or explicitly selected owners.
   * @returns {Object[]} Inactive Sample section selectors for this exact receiver.
   */
  operationalSampleContributions: function (alreadySelected) {
    const role = CONFIG.get("runtimeRole");
    if (role?.publication !== "OPERATIONAL") return [];
    const compositions = Object.values(CONFIG.get("activeModules")?.compositions || {})
      .filter(composition => Array.isArray(composition?.domains) &&
        composition.domains.some(domain => domain?.projectPack || domain?.frameworkGroup));
    if (!compositions.length) return [];
    const bindings = SERVICE.DefaultConfigurationBindingService;
    const initializer = SERVICE.DefaultFrameworkInitializerService;
    const ownership = SERVICE.DefaultDeploymentModuleOwnershipService;
    if (!bindings?.resolveDomainComposition || !initializer?.getPropertyBindingContext || !ownership?.peerAliases)
      return [];

    const selections = compositions.map(composition => bindings.resolveDomainComposition(composition));
    const packs = new Set(selections.flatMap(selection => selection.projectPacks));
    // A group alone cannot select demo data. Reuse an actual Staged pack for this active group.
    const selectedGroups = selections.flatMap(selection => selection.frameworkGroups || []);
    const modules = selectedGroups.length && NODICS.getRawModules?.();
    if (modules) {
      const groups = new Set(selectedGroups.map(group => configurationUtils.resolveConfigurationGroupName(group, modules)));
      for (const peer of ownership.runtimeTopology?.() || []) {
        if (peer.runtimeRole?.publication !== "STAGED") continue;
        for (const name of peer.modules) {
          if (peer.remoteModules.includes(name) || alreadySelected.has(name)) continue;
          const metadata = modules[name]?.metaData?.nodics;
          if (metadata?.kind !== "content-pack" || metadata.referenceDemo !== true ||
              !Array.isArray(metadata.extends)) continue;
          const extensions = metadata.extends.map(selector => configurationUtils.resolveModuleExtension(selector, modules));
          const group = configurationUtils.referencePackGroup(extensions, modules);
          if (groups.has(group) && peer.modules.includes(group) && !peer.remoteModules.includes(group))
            packs.add(name);
        }
      }
    }
    if (!packs.size) return [];
    const context = initializer.getPropertyBindingContext(__filename);
    const aliases = ownership.peerAliases(context);
    const receiver = aliases?.[context.serverCode];
    if (!receiver || !context.readModuleProperty) return [];
    const unique = new Set(receiver.filter(alias =>
      Object.values(aliases).filter(names => names.includes(alias)).length === 1));

    return [...packs].filter(moduleName => !alreadySelected.has(moduleName)).flatMap(moduleName => {
      const owner = NODICS.getRawModule(moduleName);
      if (owner?.name !== moduleName || owner.metaData?.nodics?.kind !== "content-pack") return [];
      const configured = context.readModuleProperty(moduleName,
        ["backofficeApplicationInitialization", "profiles"], { optionalProperty: true });
      const profiles = this.selectedStorefrontProfiles(moduleName, configured);
      const sections = new Set();
      for (const [code, profile] of Object.entries(profiles || {})) {
        if (profile.preparationSelection !== undefined ||
            profile.releaseSelections !== undefined) continue;
        const packages = profile.dataPackages === undefined
          ? this.applicationPreparationRecipe(moduleName, code, { declarationOnly: true })?.dataPackages
          : profile.dataPackages;
        if (!Array.isArray(packages)) continue;
        if (packages.length > 256)
          throw this.error("ERR_IMP_00003", "Storefront preparation release selection exceeds bounds");
        for (const step of packages) {
          if (!step || step.enabled === false || step.useOwnerRelease === true ||
              step.runtimeTarget !== undefined || step.publicationSource !== undefined ||
              step.targetAuthority !== undefined ||
              (step.targetRuntimeRole !== undefined && step.targetRuntimeRole !== role.code) ||
              (step.dataType !== undefined && step.dataType !== "sample") ||
              step.manifestPath !== undefined || step.publicationPlan !== undefined ||
              typeof step.code !== "string" || !step.code.startsWith(moduleName + ":")) continue;
          const section = step.code.slice(moduleName.length + 1);
          let target = step.targetServer;
          if (target === undefined && step.preparationTemplate && profile.dataPackages === undefined) {
            const manifest = this.readAggregateManifest(owner, path.join(owner.path, 'data', 'manifest.json'));
            target = this.preparationReceiver(manifest?.sections?.[section]);
          }
          if (!unique.has(target)) continue;
          if (/^[A-Za-z][A-Za-z0-9_-]{0,127}$/.test(section)) sections.add(section);
        }
      }
      return sections.size ? [{ moduleName, sections: [...sections], sampleOnly: true }] : [];
    });
  },

  /**
   * Checks fresh manifest metadata for a recipe's detached operational Sample.
   * @param {Object} section Current aggregate manifest section.
   * @returns {boolean} Whether the section qualifies for recipe-based discovery.
   */
  isOperationalRecipeSample: function (section) {
    return section?.kind === "DATA_RELEASE" && section.dataType === "sample" &&
      section.selectionPolicy === "EXPLICIT" &&
      section.destinationRole === CONFIG.get("runtimeRole")?.code &&
      ["REFERENCE", "OPERATIONAL_VERSIONED"].includes(section.lifecycle);
  },

  /** Reads selected employee-site release coordinates from the receiving CMS baseline's own manifest. */
  employeeWorkspaceBaselines: function (configuration, role, placements) {
    const selected = new Map((configuration.contributions || []).map(item => [item.moduleName, item.sections]));
    const active = new Set(NODICS.getActiveModules() || []);
    const result = new Map();
    for (const baseline of Object.values(CONFIG.get("cms")?.publication?.baselines || {})) {
      if (baseline?.rootType !== "site" || !baseline.rootCode || !baseline.releaseVersion ||
          !Array.isArray(baseline.employeeCompositionPaths) || !baseline.employeeCompositionPaths.length ||
          typeof baseline.releaseCode !== "string") continue;
      const [ownerName, sectionCode, extra] = baseline.releaseCode.split(":");
      if (extra !== undefined || !ownerName || !sectionCode ||
          (!active.has(ownerName) && !selected.get(ownerName)?.includes(sectionCode))) continue;
      const owner = NODICS.getRawModule(ownerName);
      if (owner?.name !== ownerName || !owner.path) continue;
      const manifest = this.readAggregateManifest(owner, path.join(owner.path, "data", "manifest.json"));
      const section = manifest?.sections?.[sectionCode], review = section?.publicationReview;
      if (section?.kind !== "DATA_RELEASE" || section.version !== baseline.releaseVersion ||
          section.destinationRole !== role.code || review?.sourceRole !== role.code ||
          review.siteCode !== baseline.rootCode || !review.catalogCode || !review.targetRole) continue;
      const targets = new Set(placements.filter(item => item.runtimeRole?.code === review.targetRole &&
        item.runtimeRole.publication === "ONLINE" && item.modules.includes("cms") &&
        !item.remoteModules?.includes("cms")).map(item => item.serverCode));
      if (targets.size === 1) result.set(baseline.releaseCode, review);
    }
    return result;
  },

  /** Checks one detached Core against the explicitly named, receiver-selected employee presentation baseline. */
  isEmployeeWorkspaceCore: function (section, moduleName, baselines) {
    const baseline = baselines.get(section?.workspacePresentationFor);
    const review = section?.publicationReview;
    const environment = String(CONFIG.get("environment")?.class || "").toUpperCase();
    return Boolean(baseline && section.kind === "DATA_RELEASE" && section.dataType === "core" &&
      section.owningDomain === moduleName && section.lifecycle === "PUBLISHABLE" &&
      section.selectionPolicy === "EXPLICIT" && section.versioningPolicy === "IMMUTABLE" &&
      section.publicationPolicy === "REQUIRED" && section.initialPublicationPolicy === "ADMIN_INITIATED" &&
      !section.installer && Array.isArray(section.environmentScope) &&
      (section.environmentScope.includes("ALL") || section.environmentScope.includes(environment)) &&
      section.destinationRole === baseline.sourceRole && review?.sourceRole === baseline.sourceRole &&
      review.targetRole === baseline.targetRole && review.siteCode === baseline.siteCode &&
      review.catalogCode === baseline.catalogCode);
  },

  /** Discovers only approved presentation sections from capabilities actually hosted in this deployment. */
  employeeWorkspaceContributions: function (configuration, explicitOwners) {
    const role = CONFIG.get("runtimeRole");
    if (configuration.types?.core?.enabled === false || role?.publication !== "STAGED" ||
        !NODICS.getActiveModules?.().includes("cms") || !CONFIG.get("cms")?.publication?.baselines) return [];
    const context = SERVICE.DefaultFrameworkInitializerService?.getPropertyBindingContext?.(__filename);
    const topology = SERVICE.DefaultDeploymentModuleOwnershipService?.runtimeTopology?.();
    if (!context?.projectCode || !context.environmentCode || !context.serverCode || !Array.isArray(topology)) return [];
    const placements = topology.filter(item => item.projectCode === context.projectCode &&
      item.environmentCode === context.environmentCode);
    const sources = placements.filter(item => item.runtimeRole?.code === role.code && item.runtimeRole.publication === "STAGED" &&
      item.modules.includes("cms") && !item.remoteModules?.includes("cms"));
    if (new Set(sources.map(item => item.serverCode)).size !== 1 ||
        !sources.some(item => item.serverCode === context.serverCode &&
          (item.nodeCode || null) === (context.nodeCode || null))) return [];
    const baselines = this.employeeWorkspaceBaselines(configuration, role, placements);
    if (!baselines.size) return [];
    const peers = placements.filter(item => item.serverCode !== context.serverCode);
    const modules = new Set(peers.flatMap(item => item.modules.filter(name => !item.remoteModules?.includes(name))));
    const ownership = SERVICE.DefaultDeploymentModuleOwnershipService;
    const capabilities = new Set([...new Set(peers.map(item => item.runtimeRole?.publication))]
      .flatMap(publication => ownership.selectedModuleMetadata("kind", publication))
      .filter(entry => entry.value === "capability").map(entry => entry.moduleName));
    const resolveOwner = SERVICE.DefaultModuleRegistrationAgentService.createOwnershipSourceResolver();
    const result = [];
    for (const moduleName of [...modules].sort()) {
      if (explicitOwners.has(moduleName) || !capabilities.has(moduleName)) continue;
      const owner = resolveOwner(moduleName);
      if (owner?.name !== moduleName || !owner.path || owner.metaData?.nodics?.kind !== "capability") continue;
      const allowed = configuration.contributionDefaults?.[moduleName]?.workspacePresentations;
      if (allowed !== undefined && (!Array.isArray(allowed) || !allowed.length)) continue;
      let manifest;
      try { manifest = this.readAggregateManifest(owner, path.join(owner.path, "data", "manifest.json")); }
      catch { continue; } // An unverified detached manifest cannot contribute any workspace.
      const sections = Object.entries(manifest?.sections || {}).filter(([code, section]) =>
        (allowed === undefined || allowed.includes(code)) && this.isEmployeeWorkspaceCore(section, moduleName, baselines)
      ).map(([code]) => code);
      if (sections.length) result.push({ moduleName, sections, active: false, workspaceBaselines: baselines, workspaceOwner: owner });
    }
    return result;
  },

  /** Resolves active owners plus selected inactive recipes without activating their runtime behavior. */
  discoveryOwners: function (requestedType) {
    let active = new Set(NODICS.getActiveModules() || []);
    const configuration = this.configuration();
    const configured = configuration.contributions || [];
    if (!Array.isArray(configured))
      throw this.error(
        "ERR_IMP_00003",
        "Data release contributions configuration must be a list",
      );
    let selectors = new Map(
      Array.from(active).map((moduleName) => [
        moduleName,
        { moduleName: moduleName, active: true },
      ]),
    );
    const selected = new Set([...active, ...configured.map(selector => selector?.moduleName)]);
    const workspaceRecipes = !requestedType || requestedType === "core"
      ? this.employeeWorkspaceContributions(configuration, selected) : [];
    const processRecipes = !requestedType || requestedType === "init"
      ? this.processDefinitionContributions(configuration, selected)
      : [];
    processRecipes.forEach(selector => selected.add(selector.moduleName));
    const initRecipes = !requestedType || requestedType === "init"
      ? this.accessDefinitionContributions(configuration, selected)
      : [];
    const sampleRecipes = !requestedType || requestedType === "sample"
      ? this.operationalSampleContributions(selected)
      : [];
    [...configured, ...processRecipes, ...initRecipes, ...sampleRecipes].forEach((selector) => {
      if (
        !selector ||
        typeof selector !== "object" ||
        !/^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(selector.moduleName || "") ||
        !Array.isArray(selector.sections) ||
        selector.sections.length === 0 ||
        selector.sections.some(
          (section) => !/^[A-Za-z][A-Za-z0-9_-]{0,127}$/.test(section),
        )
      ) {
        throw this.error(
          "ERR_IMP_00003",
          "Data release contribution selector is invalid",
        );
      }
      let existing = selectors.get(selector.moduleName);
      selectors.set(
        selector.moduleName,
        Object.assign({}, selector, {
          active: existing?.active === true,
        }),
      );
    });
    return [...selectors.values(), ...workspaceRecipes];
  },

  /** Inspects one aggregate section under normal discovery admission, with fresh source checks and no retained evidence. */
  discoverManifestRelease: function (reference, dataType) {
    this.validateDataType(dataType);
    const selector = this.discoveryOwners(dataType).find(
      (item) => item.moduleName === reference?.moduleName,
    );
    if (
      !selector ||
      (selector.initOnly && dataType !== "init") ||
      (!selector.active && !selector.sections.includes(reference.sectionCode))
    )
      throw this.error(
        "ERR_IMP_00004",
        "Data release owner or section is not selected",
      );
    const owner = selector.workspaceOwner || NODICS.getRawModule(selector.moduleName);
    if (!owner?.path)
      throw this.error("ERR_IMP_00004", "Data release owner is unavailable");
    const manifestPath = path.join(owner.path, "data", "manifest.json");
    const aggregate = this.readAggregateManifest(owner, manifestPath);
    const section = aggregate?.sections?.[reference.sectionCode];
    if (
      !section ||
      section.kind !== "DATA_RELEASE" ||
      section.dataType !== dataType ||
      (selector.processOnly && !this.isProcessDefinition(section)) ||
      (selector.sampleOnly && !this.isOperationalRecipeSample(section)) ||
      (selector.workspaceBaselines && !this.isEmployeeWorkspaceCore(section, owner.name, selector.workspaceBaselines))
    )
      throw this.error(
        "ERR_IMP_00003",
        "Data release section is unavailable or has a different data type",
      );
    const release = this.inspectManifest(
      owner,
      dataType,
      manifestPath,
      section,
      reference.sectionCode,
      !selector.active,
      aggregate.retainedRoots?.[section.sourceRoot],
      aggregate.sections,
    );
    if (selector.workspaceOwner) this.pinDetachedSource(release, owner, {
      moduleName: release.moduleName, sectionCode: release.sectionCode, version: release.version, checksum: release.checksum,
    }, true);
    if (selector.processOnly) deployedProcessSelections.set(release, selector.requiresActionApproval === true);
    return release;
  },

  /**
   * Projects named release sources on the current receiver without installing data or checking durable approvals.
   * @param {Object[]} selections Exact module, section and type plus optional owner installer and JSON payload name.
   * @returns {Object[]} Destination-compatible source coordinates and verified requested installer inputs.
   */
  projectSourceSections: function (selections) {
    const types = new Map(), matches = [];
    for (const selection of selections) {
      const { moduleName, sectionCode, dataType, installer, payloadName } = selection;
      if (!types.has(dataType)) types.set(dataType, this.discoverReleases(dataType));
      const candidates = types.get(dataType).filter(item => item.moduleName === moduleName && item.sectionCode === sectionCode);
      if (!candidates.length) continue;
      const [release] = candidates;
      if (candidates.length !== 1 || !release.checksum) throw this.error("ERR_IMP_00003", "Release source is ambiguous or invalid");
      if (!this.isDestinationCompatible(release)) continue;
      const { version, checksum, selectionPolicy, capability } = release;
      const source = { moduleName, sectionCode, dataType, version, checksum, selectionPolicy, capability,
        moduleRoot: this.releaseSourceOwner(release).path };
      if (installer || payloadName) source.payload = this.readContributionSourcePayload(release, installer, payloadName, { catalogue: true });
      if (installer === "RUNTIME_RECEIVER_APPROVALS" && [3, 4].includes(source.payload?.contractVersion)) {
        const receiver = { project: NODICS.getEnvironmentName(), environment: NODICS.getSelectedEnvironmentName(), server: NODICS.getServerName() };
        const approvals = SERVICE.DefaultRuntimeReceiverApprovalService;
        const payload = source.payload;
        const policies = approvals?.sourcePolicies?.(payload, payload.tenant ?? payload.tenants?.[0], receiver, this, release.destinationRole);
        if (!policies?.length) continue;
        if (payload.contractVersion === 4) source.reviewedPolicies = policies;
        source.reviewedReceiver = { ...receiver, payloadDigest: approvals.digest(payload) };
      }
      matches.push(source);
    }
    return matches;
  },

  /** Discovers active loader-owned releases and explicitly selected destination-qualified contributions. */
  discoverReleases: function (requestedType) {
    if (requestedType) this.validateDataType(requestedType);
    let releases = [];
    let discovery = { order: 0 };
    this.discoveryOwners(requestedType).forEach((selector) => {
      if (selector.initOnly && requestedType && requestedType !== "init") return;
      if (selector.sampleOnly && requestedType && requestedType !== "sample") return;
      let rawModule = selector.workspaceOwner || NODICS.getRawModule(selector.moduleName);
      if (!rawModule || !rawModule.path) return;
      let aggregatePath = path.join(rawModule.path, "data", "manifest.json");
      let aggregate;
      let aggregateError;
      try {
        aggregate = this.readAggregateManifest(rawModule, aggregatePath);
      } catch (error) {
        aggregateError = error;
      }
      let sections = aggregate
        ? Object.entries(aggregate.sections || {}).filter(
            (entry) =>
              entry[1] &&
              entry[1].kind === "DATA_RELEASE" &&
              (!requestedType || entry[1].dataType === requestedType) &&
              (!selector.initOnly || entry[1].dataType === "init") &&
              (!selector.processOnly || this.isProcessDefinition(entry[1])) &&
              (!selector.sampleOnly || this.isOperationalRecipeSample(entry[1])) &&
              (!selector.workspaceBaselines || this.isEmployeeWorkspaceCore(entry[1], rawModule.name, selector.workspaceBaselines)) &&
              (selector.active || selector.sections.includes(entry[0])),
          )
        : [];
      if (aggregateError) {
        let types = ["init", "core", "sample"].filter(
          (type) => (!requestedType || requestedType === type) &&
            (!selector.initOnly || type === "init") && (!selector.sampleOnly || type === "sample") &&
            (!selector.workspaceBaselines || type === "core"),
        );
        types.forEach((dataType) =>
          releases.push(
            this.invalidManifestRelease(
              rawModule,
              dataType,
              aggregatePath,
              aggregateError,
              dataType,
            ),
          ),
        );
        return;
      }
      if (aggregate) {
        sections.forEach((entry) => {
          try {
            const release = Object.assign(
                this.inspectManifest(
                  rawModule,
                  entry[1].dataType,
                  aggregatePath,
                  entry[1],
                  entry[0],
                  !selector.active,
                  aggregate.retainedRoots &&
                    aggregate.retainedRoots[entry[1].sourceRoot],
                  aggregate.sections,
                ),
                { discoveryOrder: discovery.order++ },
            );
            if (selector.workspaceOwner) this.pinDetachedSource(release, rawModule, {
              moduleName: release.moduleName, sectionCode: release.sectionCode, version: release.version, checksum: release.checksum,
            }, true);
            if (selector.processOnly) deployedProcessSelections.set(release, selector.requiresActionApproval === true);
            releases.push(release);
          } catch (error) {
            releases.push(
              Object.assign(
                this.invalidManifestRelease(
                  rawModule,
                  entry[1].dataType,
                  aggregatePath,
                  error,
                  entry[0],
                ),
                { discoveryOrder: discovery.order++ },
              ),
            );
          }
        });
        if (selector.active) {
          let representedRoots = new Set(
            sections
              .map((entry) => entry[1].sourceRoot || entry[0])
              .concat(
                Object.values(aggregate.sections)
                  .filter(
                    (section) =>
                      section &&
                      section.kind === "CONTENT_PACK" &&
                      section.contentPath,
                  )
                  .map((section) => section.contentPath.split("/")[0]),
              )
              .concat(Object.keys(aggregate.retainedRoots || {})),
          );
          this.discoverFolderReleases(
            rawModule,
            requestedType,
            representedRoots,
            discovery,
          ).forEach((release) => releases.push(release));
        }
        return;
      }
      if (!selector.active) return;
      this.discoverFolderReleases(
        rawModule,
        requestedType,
        new Set(),
        discovery,
      ).forEach((release) => releases.push(release));
    });
    return releases.sort(
      (first, second) =>
        first.dataType.localeCompare(second.dataType) ||
        this.releaseSequence(first) - this.releaseSequence(second) ||
        this.compareModuleIndex(first.moduleIndex, second.moduleIndex) ||
        first.discoveryOrder - second.discoveryOrder ||
        first.releaseCode.localeCompare(second.releaseCode),
    );
  },

  /** Preserves logical delta order when an immutable successor moves to a later physical source root. */
  releaseSequence: function (release) {
    const pattern = /^(?:init|core|sample|docs)-v(\d{3})$/;
    const match =
      pattern.exec(release.sectionCode || "") ||
      pattern.exec(release.sourceRoot || "");
    return match ? Number(match[1]) : 0;
  },

  /** Discovers conventional release folders when no generated manifest section owns them yet. */
  discoverFolderReleases: function (
    rawModule,
    requestedType,
    representedRoots,
    discovery,
  ) {
    let dataRoot = path.join(rawModule.path, "data");
    if (!fs.existsSync(dataRoot) || !fs.statSync(dataRoot).isDirectory())
      return [];
    let result = [];
    ["init", "core", "sample"]
      .filter((type) => !requestedType || requestedType === type)
      .forEach((dataType) => {
        this.releaseRootsForDataType(dataRoot, dataType)
          .filter(
            (releaseRoot) => !representedRoots.has(releaseRoot.sourceRoot),
          )
          .forEach((releaseRoot) => {
            try {
              // Refactoring may leave undeclared directory scaffolding behind.
              // Inspect containment/symlinks before skipping only genuinely file-empty trees.
              // Declared sections, descriptors and malformed nonempty sources still fail visibly.
              if (
                Object.keys(
                  this.sourceRootFiles(dataRoot, releaseRoot.sourceRoot),
                ).length === 0
              )
                return;
              let section = this.syntheticReleaseSection(
                rawModule,
                dataType,
                releaseRoot.sourceRoot,
              );
              result.push(
                Object.assign(
                  this.inspectManifest(
                    rawModule,
                    dataType,
                    path.join(dataRoot, "manifest.json"),
                    section,
                    releaseRoot.sectionCode,
                  ),
                  { discoveryOrder: discovery.order++ },
                ),
              );
            } catch (error) {
              result.push(
                Object.assign(
                  this.invalidManifestRelease(
                    rawModule,
                    dataType,
                    path.join(dataRoot, "manifest.json"),
                    error,
                    releaseRoot.sectionCode,
                  ),
                  { discoveryOrder: discovery.order++ },
                ),
              );
            }
          });
      });
    return result;
  },

  /** Returns legacy and versioned release roots for one data type. */
  releaseRootsForDataType: function (dataRoot, dataType) {
    let roots = [];
    let legacyRoot = path.join(dataRoot, dataType);
    if (fs.existsSync(legacyRoot) && fs.statSync(legacyRoot).isDirectory()) {
      roots.push({ sectionCode: dataType, sourceRoot: dataType });
    }
    let releasePattern = new RegExp("^" + dataType + "-v\\d{3}$");
    fs.readdirSync(dataRoot, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && releasePattern.test(entry.name))
      .sort((left, right) => left.name.localeCompare(right.name))
      .forEach((entry) =>
        roots.push({ sectionCode: entry.name, sourceRoot: entry.name }),
      );
    return roots;
  },

  /** Builds a minimal runtime section from the conventional release folder contract. */
  syntheticReleaseSection: function (rawModule, dataType, sourceRoot) {
    return {
      kind: "DATA_RELEASE",
      dataType: dataType,
      sourceRoot: sourceRoot,
      version: "0.0.0",
      displayName:
        (rawModule.metaData &&
          rawModule.metaData.nodics &&
          rawModule.metaData.nodics.displayName) ||
        rawModule.name,
      description:
        ((rawModule.metaData &&
          rawModule.metaData.nodics &&
          rawModule.metaData.nodics.displayName) ||
          rawModule.name) +
        " " +
        dataType +
        " data",
      owningDomain: rawModule.name,
      lifecycle: "REFERENCE",
      environmentScope: ["ALL"],
      sensitivity: "INTERNAL",
      versioningPolicy: "NONE",
      publicationPolicy: "NONE",
      initialPublicationPolicy: "NONE",
      removalPolicy: "RETAIN",
    };
  },

  /** Reads and validates the aggregate manifest envelope when a module owns a data directory. */
  readAggregateManifest: function (rawModule, manifestPath) {
    const owner = rawModule.path || path.dirname(path.dirname(manifestPath));
    if (!isUnlinkedOwnedPath(owner, manifestPath))
      throw this.error("ERR_IMP_00003", "Data release manifest symlink paths are not allowed");
    if (!fs.existsSync(manifestPath)) return undefined;
    let manifest;
    try {
      manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    } catch (error) {
      throw this.error(
        "ERR_IMP_00003",
        "Aggregate data manifest JSON is invalid for module " + rawModule.name,
      );
    }
    if (
      !manifest ||
      !this.admitsManifestContract(manifest.contractVersion) ||
      manifest.module !== rawModule.name
    ) {
      throw this.error(
        "ERR_IMP_00003",
        "Aggregate data manifest is incompatible for module " +
          rawModule.name +
          "; verify contractVersion, module identity, and sections map",
      );
    }
    if (manifest.sections === undefined) manifest.sections = {};
    if (
      !manifest.sections ||
      typeof manifest.sections !== "object" ||
      Array.isArray(manifest.sections)
    ) {
      throw this.error(
        "ERR_IMP_00003",
        "Aggregate data manifest is incompatible for module " +
          rawModule.name +
          "; verify contractVersion, module identity, and sections map",
      );
    }
    this.validateRetainedRoots(path.dirname(manifestPath), manifest);
    return manifest;
  },

  /** Restores only a reviewed module JSDoc block, verifying the documented and original file digests. */
  retainedMemberBytes: function (bytes, file, retained) {
    if (!retained?.memberDocumentation || !Object.hasOwn(retained.memberDocumentation, file)) return bytes;
    const record = retained.memberDocumentation[file];
    const fail = () => this.error("ERR_IMP_00003", "Retained release documentation checksum or header differs: " + file);
    const digest = value => crypto.createHash("sha256").update(value).digest("hex");
    if (!file.endsWith(".js") || !record || typeof record.originalHeader !== "string" ||
        !/^\/\*\*(?:(?!\*\/)[\s\S])*\*\/$/.test(record.originalHeader) || !record.originalHeader.includes("@module ") ||
        !/^[a-f0-9]{64}$/.test(retained.files?.[file]) || digest(bytes) !== record.documentedSha256) throw fail();
    const start = bytes.indexOf("/**");
    const end = bytes.indexOf("*/", start + 3);
    if (start < 0 || end < 0 || !bytes.subarray(start, end + 2).includes("@module ")) throw fail();
    const original = Buffer.concat([bytes.subarray(0, start), Buffer.from(record.originalHeader), bytes.subarray(end + 2)]);
    if (digest(original) !== retained.files[file]) throw fail();
    return original;
  },

  /** Hashes a complete contained source tree, including metadata, without executing payloads. */
  sourceRootFiles: function (dataRoot, sourceRoot, retained) {
    if (
      typeof sourceRoot !== "string" ||
      !/^(?:(?:init|core|sample)(?:-v\d{3})?|docs-v\d{3})$/.test(sourceRoot)
    ) {
      throw this.error("ERR_IMP_00003", "Data release sourceRoot is invalid");
    }
    const canonicalData = fs.realpathSync(dataRoot);
    const folder = path.join(dataRoot, sourceRoot);
    if (
      fs.lstatSync(dataRoot).isSymbolicLink() ||
      fs.lstatSync(folder).isSymbolicLink() ||
      fs.realpathSync(folder) !== path.join(canonicalData, sourceRoot) ||
      !fs.statSync(folder).isDirectory()
    ) {
      throw this.error(
        "ERR_IMP_00003",
        "Data release sourceRoot must be contained without symlinks",
      );
    }
    return Object.fromEntries(
      this.collectReleaseFiles(folder).map((relative) => {
        const file = path.join(folder, relative);
        if (!fs.statSync(file).isFile())
          throw this.error(
            "ERR_IMP_00003",
            "Data release requires regular files",
          );
        return [
          sourceRoot + "/" + relative,
          crypto
            .createHash("sha256")
            .update(this.retainedMemberBytes(fs.readFileSync(file), sourceRoot + "/" + relative, retained))
            .digest("hex"),
        ];
      }),
    );
  },

  /** Validates opt-in historical source retention before discovery or generation may suppress a root. */
  validateRetainedRoots: function (dataRoot, manifest) {
    if (manifest.retainedRoots === undefined) return new Set();
    const isMap = (value) =>
      value && typeof value === "object" && !Array.isArray(value);
    const fail = (message) => {
      throw this.error("ERR_IMP_00003", "Retained release " + message);
    };
    if (!isMap(manifest.retainedRoots) || !isMap(manifest.sections))
      fail("maps are invalid");
    const identities = new Set();
    for (const [root, retained] of Object.entries(manifest.retainedRoots)) {
      if (
        !isMap(retained) ||
        !isMap(retained.files) ||
        !isMap(retained.sections) ||
        !Object.keys(retained.sections).length ||
        (retained.scope !== undefined && retained.scope !== "SECTIONS")
      )
        fail("root metadata is invalid: " + root);
      if (retained.memberDocumentation !== undefined && (!isMap(retained.memberDocumentation) ||
          Object.keys(retained.memberDocumentation).some(file => !file.endsWith(".js") || !Object.hasOwn(retained.files, file))))
        fail("documentation must refer to a declared historical JavaScript member");
      const actual = this.sourceRootFiles(dataRoot, root, retained);
      if (
        !Object.keys(retained.files).length ||
        (retained.scope !== "SECTIONS" &&
          Object.keys(actual).length !== Object.keys(retained.files).length) ||
        Object.entries(retained.files).some(
          ([file, hash]) =>
            !/^[a-f0-9]{64}$/.test(hash) || actual[file] !== hash,
        )
      ) {
        fail("tree checksum or membership changed: " + root);
      }
      const claimedFiles = new Set();
      for (const [code, section] of Object.entries(retained.sections)) {
        const successor = manifest.sections[code];
        const original = this.retainedSectionSource(section);
        const next = this.retainedSectionSource(successor);
        if (
          original.sourceRoot !== root ||
          Object.entries(original.files).some(
            ([file, hash]) => actual[file] !== hash,
          ) ||
          successor.kind !== section.kind ||
          successor.dataType !== section.dataType ||
          successor.pack !== section.pack ||
          !/^\d+\.\d+\.\d+$/.test(successor.version || "") ||
          this.compareVersions(successor.version, section.version) <= 0 ||
          this.releaseSequence(next) <= this.releaseSequence(original)
        )
          fail(
            "section requires an unchanged snapshot and a newer active successor: " +
              code,
          );
        const identity = code + "@" + section.version;
        if (identities.has(identity))
          fail("identity is duplicated: " + identity);
        identities.add(identity);
        const successorFiles = this.sourceRootFiles(dataRoot, next.sourceRoot);
        if (
          next.sourceRoot.split("-")[0] !== root.split("-")[0] ||
          Object.entries(next.files).some(
            ([file, hash]) => successorFiles[file] !== hash,
          )
        ) {
          fail("active successor checksum or ownership is invalid: " + code);
        }
        for (const file of Object.keys(original.files)) {
          if (claimedFiles.has(file))
            fail("historical sections overlap: " + file);
          claimedFiles.add(file);
        }
      }
      if (
        retained.scope === "SECTIONS" &&
        (claimedFiles.size !== Object.keys(retained.files).length ||
          [...claimedFiles].some(
            (file) => !Object.hasOwn(retained.files, file),
          ))
      ) {
        fail(
          "section retention must contain exactly its historical file claims: " +
            root,
        );
      }
      // Section-scoped retention leaves disjoint active payloads free to evolve.
      for (const section of Object.values(manifest.sections)) {
        if (!isMap(section)) continue;
        const files = section.files || section.generatedHashes || {};
        if (
          String(
            section.sourceRoot || section.contentPath || section.dataType || "",
          ).split("/")[0] !== root &&
          !Object.keys(files).some((file) => file.startsWith(root + "/"))
        )
          continue;
        const active = this.retainedSectionSource(section, { activeContribution: true });
        if (active.sourceRoot !== root)
          fail("active section claims another source root");
        for (const [file, hash] of Object.entries(active.files)) {
          if (
            claimedFiles.has(file) ||
            ((retained.scope !== "SECTIONS" || section.kind === "SOURCE_CONTRIBUTION") && actual[file] !== hash)
          )
            fail("active and retained ownership conflict: " + file);
          claimedFiles.add(file);
        }
      }
      if (
        retained.scope !== "SECTIONS" &&
        Object.keys(actual).some(
          (file) =>
            file !== root + "/release.descriptor.json" &&
            !claimedFiles.has(file),
        )
      ) {
        fail(
          "tree contains files without historical section ownership: " + root,
        );
      }
    }
    return new Set(Object.keys(manifest.retainedRoots));
  },

  /** Checks retained release identities and disjoint file claims from active, non-executable source contributions. */
  retainedSectionSource: function (section, { activeContribution = false } = {}) {
    const isMap = (value) =>
      value && typeof value === "object" && !Array.isArray(value);
    if (
      !isMap(section) ||
      (!["DATA_RELEASE", "CONTENT_PACK"].includes(section.kind) &&
        !(activeContribution && section.kind === "SOURCE_CONTRIBUTION")) ||
      !/^\d+\.\d+\.\d+$/.test(section.version || "")
    ) {
      throw this.error("ERR_IMP_00003", "Retained release section is invalid");
    }
    const sourceRoot =
      section.kind === "CONTENT_PACK"
        ? section.contentPath
        : section.sourceRoot;
    const files =
      section.kind === "CONTENT_PACK" ? section.generatedHashes : section.files;
    if (
      typeof sourceRoot !== "string" ||
      !/^(?:(?:init|core|sample)(?:-v\d{3})?|docs-v\d{3})$/.test(sourceRoot) ||
      !isMap(files) ||
      !Object.keys(files).length ||
      Object.entries(files).some(
        ([file, hash]) =>
          !file.startsWith(sourceRoot + "/") ||
          file
            .split(/[\\/]/)
            .some((part) => part === ".." || part === "." || part === "") ||
          file.includes("\\") ||
          !/^[a-f0-9]{64}$/.test(hash),
      ) ||
      (section.kind === "DATA_RELEASE" &&
        section.dataType !== sourceRoot.split("-")[0])
    ) {
      throw this.error(
        "ERR_IMP_00003",
        "Retained release section source or files are invalid",
      );
    }
    if (
      section.kind === "CONTENT_PACK" &&
      (!/^[A-Za-z0-9._-]+$/.test(section.pack || "") ||
        section.releaseChecksum !==
          require("../contentPack/defaultContentPackService").createReleaseChecksum(
            files,
          ))
    ) {
      throw this.error(
        "ERR_IMP_00003",
        "Retained content-pack identity or release checksum is invalid",
      );
    }
    return { sourceRoot, files };
  },

  /** Inspects declared source bytes and metadata without executing headers or records. This offline result is not runtime discovery or installation authority. */
  inspectSourceManifest: function (
    rawModule,
    manifestPath,
    section,
    sectionCode,
  ) {
    const actual = this.sourceRootFiles(
      path.dirname(manifestPath),
      section.sourceRoot,
    );
    if (
      !section.files ||
      typeof section.files !== "object" ||
      Array.isArray(section.files) ||
      !Object.keys(section.files).length
    )
      throw this.error(
        "ERR_IMP_00003",
        "Source inspection requires a nonempty declared files map",
      );
    for (const [file, hash] of Object.entries(section.files)) {
      if (!Object.hasOwn(actual, file) || actual[file] !== hash)
        throw this.error(
          "ERR_IMP_00003",
          "Source missing file or checksum drift: " +
            rawModule.name +
            ":" +
            sectionCode +
            "/" +
            file,
        );
    }
    // Only this offline inspection uses the exact declared snapshot. Runtime discovery still expands source references.
    const inspection = Object.assign(Object.create(this), {
      currentReleaseFiles: () => ({ ...section.files }),
    });
    return inspection.inspectManifest(
      rawModule,
      section.dataType,
      manifestPath,
      section,
      sectionCode,
      true,
    );
  },

  /** Validates one release section and computes current file integrity from the release folder. */
  inspectManifest: function (
    rawModule,
    dataType,
    manifestPath,
    aggregateSection,
    sectionCode,
    lifecycleRequired,
    retainedSource,
    aggregateSections,
    historicalSource,
  ) {
    let releaseRoot = path.dirname(manifestPath);
    let manifest;
    if (aggregateSection) {
      manifest = aggregateSection;
    } else {
      try {
        if (!isUnlinkedOwnedPath(rawModule.path || path.dirname(releaseRoot), manifestPath))
          throw this.error("ERR_IMP_00003", "Data release manifest symlink paths are not allowed");
        manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
      } catch (error) {
        throw this.error(
          "ERR_IMP_00003",
          "Data release manifest JSON is invalid for module " +
            rawModule.name +
            " and data type " +
            dataType,
        );
      }
    }
    let isAggregate = Boolean(aggregateSection);
    if (
      !manifest ||
      (!isAggregate && !this.admitsManifestContract(manifest.contractVersion)) ||
      (!isAggregate && manifest.module !== rawModule.name) ||
      (isAggregate && manifest.kind !== "DATA_RELEASE") ||
      manifest.dataType !== dataType ||
      !/^\d+\.\d+\.\d+$/.test(manifest.version || "") ||
      (manifest.files !== undefined &&
        (!manifest.files ||
          typeof manifest.files !== "object" ||
          Array.isArray(manifest.files)))
    ) {
      throw this.error(
        "ERR_IMP_00003",
        "Data release manifest is incompatible for module " +
          rawModule.name +
          " and data type " +
          dataType +
          "; verify kind, dataType, semantic version, and files map",
      );
    }
    let lifecycle = this.validateLifecycleMetadata(
      manifest,
      rawModule.name,
      dataType,
      lifecycleRequired,
    );
    if (
      manifest.selectionPolicy !== undefined &&
      !["DEFAULT", "EXPLICIT"].includes(manifest.selectionPolicy)
    ) {
      throw this.error(
        "ERR_IMP_00003",
        "Data release selectionPolicy must be DEFAULT or EXPLICIT",
      );
    }
    let installer = manifest.installer;
    if (installer !== undefined && !/^[A-Z][A-Z0-9_]{1,63}$/.test(installer)) {
      throw this.error(
        "ERR_IMP_00003",
        "Data release installer code is invalid",
      );
    }
    let sourceRoot = manifest.sourceRoot || dataType;
    let isVersionedSourceRoot = /^(init|core|sample)-v\d{3}$/.test(sourceRoot);
    if (
      !isVersionedSourceRoot &&
      !["init", "core", "sample"].includes(sourceRoot)
    ) {
      throw this.error("ERR_IMP_00003", "Data release sourceRoot is invalid");
    }
    const excludedFiles = new Set(Object.values(retainedSource?.sections || {})
      .flatMap(section => Object.keys(this.retainedSectionSource(section).files)));
    const inSourceRoot = file => file.startsWith(sourceRoot + "/") ? file : sourceRoot + "/" + file;
    const claimedFiles = new Set(Object.keys(manifest.files || {}).map(inSourceRoot));
    const siblings = Object.entries(aggregateSections || {}).filter(([code, section]) =>
      code !== sectionCode && (section?.sourceRoot || section?.contentPath) === sourceRoot);
    for (const [, sibling] of siblings) {
      for (const file of Object.keys(sibling.files || sibling.generatedHashes || {})) {
        // A file explicitly shared by both sections belongs to each selected release.
        const relative = inSourceRoot(file);
        if (!claimedFiles.has(relative)) excludedFiles.add(relative);
      }
    }
    let files = this.currentReleaseFiles(
      rawModule,
      releaseRoot,
      sourceRoot,
      manifest.files,
      isAggregate,
      [...excludedFiles],
      siblings.length > 0,
      historicalSource,
    );
    let descriptor = this.releaseDescriptor(
      releaseRoot,
      sourceRoot,
      sectionCode,
      isAggregate,
    );
    let fileNames = Object.keys(files).sort();
    if (
      fileNames.length === 0 ||
      fileNames.length >
        this.releaseLimit("maximumFilesPerRelease")
    ) {
      throw this.error("ERR_IMP_00003", "Data release file count is invalid");
    }
    const prerequisites = this.validatePrerequisites(manifest.prerequisites);
    const checksum = this.releaseFileChecksum(files, prerequisites);
    return {
      releaseCode: rawModule.name + ":" + sectionCode,
      selectionPolicy: manifest.selectionPolicy || "DEFAULT",
      prerequisites: prerequisites,
      sectionCode: sectionCode,
      moduleName: rawModule.name,
      displayName:
        manifest.displayName ||
        (rawModule.metaData &&
          rawModule.metaData.nodics &&
          rawModule.metaData.nodics.displayName) ||
        rawModule.name,
      moduleIndex: rawModule.index,
      parentModule: rawModule.parent,
      canonicalIdentity: rawModule.canonicalIdentity || rawModule.name,
      dataType: dataType,
      version: manifest.version,
      description: String(manifest.description || ""),
      checksum: checksum,
      owningDomain: lifecycle && lifecycle.owningDomain,
      lifecycle: lifecycle && lifecycle.lifecycle,
      destinationRole: lifecycle && lifecycle.destinationRole,
      environmentScope: lifecycle && lifecycle.environmentScope,
      sensitivity: lifecycle && lifecycle.sensitivity,
      versioningPolicy: lifecycle && lifecycle.versioningPolicy,
      publicationPolicy: lifecycle && lifecycle.publicationPolicy,
      initialPublicationPolicy: lifecycle && lifecycle.initialPublicationPolicy,
      removalPolicy: lifecycle && lifecycle.removalPolicy,
      installer: installer,
      sourceRoot: sourceRoot,
      declaredFiles: fileNames.slice(),
      capability: this.validateCapabilityMetadata(
        manifest.capability || descriptor.capability,
        rawModule.name,
        sectionCode,
      ),
      publicationReview: this.validatePublicationReview(
        manifest.publicationReview,
        rawModule.name,
        sectionCode,
      ),
    };
  },

  /** Returns the effective release file map from disk, using manifest files only as section grouping hints. */
  currentReleaseFiles: function (
    rawModule,
    releaseRoot,
    sourceRoot,
    declaredFiles,
    isAggregate,
    excludedFiles = [],
    sharedSource = false,
    historicalSource,
  ) {
    let sourceFolder = isAggregate
      ? path.resolve(releaseRoot, sourceRoot)
      : releaseRoot;
    if (
      !isUnlinkedOwnedPath(rawModule.path || (isAggregate ? releaseRoot : path.dirname(releaseRoot)), sourceFolder) ||
      !fs.existsSync(sourceFolder) ||
      !fs.statSync(sourceFolder).isDirectory()
    ) {
      throw this.error(
        "ERR_IMP_00003",
        "Data release sourceRoot is unavailable: " + sourceRoot,
      );
    }
    let allFiles = this.collectReleaseFiles(sourceFolder)
      .filter((relativeFile) => relativeFile !== "release.descriptor.json")
      .filter(
        (relativeFile) =>
          !excludedFiles.includes(
            isAggregate ? sourceRoot + "/" + relativeFile : relativeFile,
          ),
      )
      .reduce((result, relativeFile) => {
        let releaseFile = isAggregate
          ? sourceRoot + "/" + relativeFile
          : relativeFile;
        result[releaseFile] = crypto
          .createHash("sha256")
          .update(this.retainedMemberBytes(fs.readFileSync(path.resolve(releaseRoot, releaseFile)), releaseFile, historicalSource))
          .digest("hex");
        return result;
      }, {});
    let declaredNames = Object.keys(declaredFiles || {});
    if (declaredNames.length === 0) return sharedSource ? {} : allFiles;
    let selected = declaredNames.reduce((result, relativeFile) => {
      let releaseFile =
        isAggregate && !relativeFile.startsWith(sourceRoot + "/")
          ? sourceRoot + "/" + relativeFile
          : relativeFile;
      if (allFiles[releaseFile]) result[releaseFile] = allFiles[releaseFile];
      return result;
    }, {});
    if (Object.keys(selected).length === Object.keys(allFiles).length)
      return selected;
    const mediaPrefixes = new Set();
    this.expandFilesFromHeaderPrefixes(selected, allFiles, releaseRoot, mediaPrefixes);
    if (Object.keys(selected).length === Object.keys(allFiles).length)
      return selected;
    this.expandMediaAssetFiles(selected, allFiles, releaseRoot, mediaPrefixes, sourceFolder);
    return sharedSource || Object.keys(selected).length > 0 ? selected : allFiles;
  },

  /** Reads optional source-side release descriptor metadata without making it import payload. */
  releaseDescriptor: function (
    releaseRoot,
    sourceRoot,
    sectionCode,
    isAggregate,
  ) {
    const descriptorPath = isAggregate
      ? path.resolve(releaseRoot, sourceRoot, "release.descriptor.json")
      : path.resolve(releaseRoot, "release.descriptor.json");
    if (!fs.existsSync(descriptorPath)) return {};
    let descriptor;
    try {
      descriptor = JSON.parse(fs.readFileSync(descriptorPath, "utf8"));
    } catch (error) {
      throw this.error(
        "ERR_IMP_00003",
        "Data release descriptor JSON is invalid for " + sectionCode,
      );
    }
    if (
      !descriptor ||
      typeof descriptor !== "object" ||
      Array.isArray(descriptor)
    ) {
      throw this.error(
        "ERR_IMP_00003",
        "Data release descriptor is invalid for " + sectionCode,
      );
    }
    if (descriptor.sections !== undefined) {
      if (
        !descriptor.sections ||
        typeof descriptor.sections !== "object" ||
        Array.isArray(descriptor.sections)
      ) {
        throw this.error(
          "ERR_IMP_00003",
          "Data release descriptor sections are invalid for " + sectionCode,
        );
      }
      let section = descriptor.sections[sectionCode];
      return section && typeof section === "object" && !Array.isArray(section)
        ? section
        : {};
    }
    return descriptor;
  },

  /** Recursively lists non-symlink files under a release folder. */
  collectReleaseFiles: function (folder, prefix) {
    return fs
      .readdirSync(folder, { withFileTypes: true })
      .sort((left, right) => left.name.localeCompare(right.name))
      .flatMap((entry) => {
        let relative = prefix ? prefix + "/" + entry.name : entry.name;
        let absolute = path.join(folder, entry.name);
        const member = fs.lstatSync(absolute);
        if (member.isSymbolicLink()) {
          throw this.error(
            "ERR_IMP_00003",
            "Data release symlink paths are not allowed: " + relative,
          );
        }
        if (member.isDirectory()) return this.collectReleaseFiles(absolute, relative);
        if (!member.isFile()) throw this.error("ERR_IMP_00003", "Data release requires regular files");
        return [relative];
      });
  },

  /** Adds record files referenced by selected headers through options.dataFilePrefix. */
  expandFilesFromHeaderPrefixes: function (selected, allFiles, releaseRoot, mediaPrefixes) {
    let prefixes = new Set();
    Object.keys(selected)
      .filter(
        (file) => file.split("/").includes("headers") && file.endsWith(".js"),
      )
      .forEach((file) =>
        this.collectDataFilePrefixes(
          this.requireReleaseFile(path.resolve(releaseRoot, file)),
          prefixes,
          mediaPrefixes,
        ),
      );
    if (prefixes.size === 0) return selected;
    Object.keys(allFiles).forEach((file) => {
      let segments = file.split("/");
      let fileName = path.basename(file);
      if (
        !segments.includes("records") ||
        !file.endsWith(".js") ||
        fileName.endsWith("Header.js") ||
        fileName.endsWith("Headers.js")
      )
        return;
      prefixes.forEach((prefix) => {
        if (fileName.startsWith(prefix)) selected[file] = allFiles[file];
      });
    });
    return selected;
  },

  /** Resolves the selected nImport media hydration contract during runtime or offline source inspection. */
  mediaReleaseHydration: function () {
    return (typeof SERVICE !== "undefined" && SERVICE.DefaultMediaReleaseAssetHydrationService) || mediaHydration;
  },

  /** Reads the same record prefix as the local and system importers from each declared header. */
  collectDataFilePrefixes: function (headers, prefixes, mediaPrefixes) {
    for (const [moduleName, definitions] of Object.entries(headers || {})) {
      for (const [name, header] of Object.entries(definitions || {})) {
        if (!header?.options) continue;
        const prefix = header.options.dataFilePrefix || name;
        if (typeof prefix !== "string" || !prefix.length) continue;
        prefixes.add(prefix);
        if (mediaPrefixes && this.mediaReleaseHydration().isMediaSchemaRequest({
          header: {options: {...header.options, moduleName}}
        })) mediaPrefixes.add(prefix);
      }
    }
    return prefixes;
  },

  /** Adds the exact source-relative asset consumed by hydration for each selected media record. */
  expandMediaAssetFiles: function (selected, allFiles, releaseRoot, mediaPrefixes, sourceFolder) {
    if (!mediaPrefixes) {
      mediaPrefixes = new Set();
      for (const file of Object.keys(selected)) {
        if (file.split("/").includes("headers") && file.endsWith(".js"))
          this.collectDataFilePrefixes(this.requireReleaseFile(path.resolve(releaseRoot, file)), new Set(), mediaPrefixes);
      }
    }
    if (mediaPrefixes.size === 0) return selected;
    const prefixes = [...mediaPrefixes];
    let sourceFiles = new Set();
    Object.keys(selected)
      .filter(
        (file) => file.split("/").includes("records") && file.endsWith(".js") &&
          prefixes.some(prefix => path.basename(file).startsWith(prefix)),
      )
      .forEach((file) =>
        this.collectAssetSourceFiles(
          this.requireReleaseFile(path.resolve(releaseRoot, file)),
          sourceFiles,
        ),
      );
    for (const sourceFile of sourceFiles) {
      const relative = path.relative(releaseRoot, path.resolve(sourceFolder || releaseRoot, sourceFile)).split(path.sep).join("/");
      if (Object.hasOwn(allFiles, relative)) selected[relative] = allFiles[relative];
    }
    return selected;
  },

  /** Reads the same asset descriptor as hydration from each selected media record. */
  collectAssetSourceFiles: function (records, sourceFiles) {
    const hydration = this.mediaReleaseHydration();
    for (const record of Object.values(records || {})) {
      if (!record || typeof record !== "object") continue;
      const source = hydration.resolveAssetDescriptor(record)?.sourceFile;
      if (typeof source === "string" && source.trim())
        sourceFiles.add(hydration.assertSafeRelativePath(source));
    }
    return sourceFiles;
  },

  /** Loads a release JS file without letting Node cache stale generated/data objects. */
  requireReleaseFile: function (filePath) {
    delete require.cache[require.resolve(filePath)];
    return require(filePath);
  },

  /** Validates optional client-safe publication review guidance owned by an immutable release manifest. */
  validatePublicationReview: function (review, moduleName, sectionCode) {
    if (review === undefined) return undefined;
    if (
      !review ||
      typeof review !== "object" ||
      Array.isArray(review) ||
      !String(review.title || "").trim() ||
      !String(review.summary || "").trim() ||
      !String(review.impactMessage || "").trim() ||
      !String(review.rollbackMessage || "").trim() ||
      !/^[A-Z][A-Z0-9_]{1,63}$/.test(String(review.sourceRole || "")) ||
      !/^[A-Z][A-Z0-9_]{1,63}$/.test(String(review.targetRole || "")) ||
      !/^[A-Za-z][A-Za-z0-9._-]{1,127}$/.test(String(review.siteCode || "")) ||
      !/^[A-Za-z][A-Za-z0-9._-]{1,127}$/.test(
        String(review.catalogCode || ""),
      ) ||
      !Array.isArray(review.entities) ||
      review.entities.length === 0 ||
      review.entities.length > 64 ||
      !Array.isArray(review.postPublicationCapabilities) ||
      review.postPublicationCapabilities.length === 0 ||
      review.postPublicationCapabilities.length > 32
    ) {
      throw this.error(
        "ERR_IMP_00003",
        "Publication review metadata is invalid for " +
          moduleName +
          ":" +
          sectionCode,
      );
    }
    let text = (value, maximum) => {
      let result = String(value || "").trim();
      if (!result || result.length > maximum || /[<>]/.test(result)) {
        throw this.error(
          "ERR_IMP_00003",
          "Publication review text is invalid for " +
            moduleName +
            ":" +
            sectionCode,
        );
      }
      return result;
    };
    let entities = review.entities.map((item) => {
      if (
        !item ||
        typeof item !== "object" ||
        Array.isArray(item) ||
        !/^[A-Za-z][A-Za-z0-9._-]{1,63}$/.test(String(item.type || ""))
      ) {
        throw this.error(
          "ERR_IMP_00003",
          "Publication review entity is invalid for " +
            moduleName +
            ":" +
            sectionCode,
        );
      }
      let counts = ["total", "added", "updated", "unchanged", "removed"].reduce(
        (result, key) => {
          let value = Number(item[key] || 0);
          if (!Number.isSafeInteger(value) || value < 0 || value > 10000000) {
            throw this.error(
              "ERR_IMP_00003",
              "Publication review count is invalid for " +
                moduleName +
                ":" +
                sectionCode,
            );
          }
          result[key] = value;
          return result;
        },
        {},
      );
      return Object.assign(
        { type: String(item.type), label: text(item.label, 80) },
        counts,
      );
    });
    let capabilities = review.postPublicationCapabilities.map((item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        throw this.error(
          "ERR_IMP_00003",
          "Post-publication capability is invalid for " +
            moduleName +
            ":" +
            sectionCode,
        );
      }
      return {
        title: text(item.title, 120),
        description: text(item.description, 400),
      };
    });
    return {
      title: text(review.title, 160),
      summary: text(review.summary, 600),
      sourceRole: String(review.sourceRole),
      targetRole: String(review.targetRole),
      siteCode: String(review.siteCode),
      catalogCode: String(review.catalogCode),
      impactMessage: text(review.impactMessage, 600),
      rollbackMessage: text(review.rollbackMessage, 600),
      entities: entities,
      postPublicationCapabilities: capabilities,
    };
  },

  /** Validates optional release-to-capability metadata used for business readiness rollups. */
  validateCapabilityMetadata: function (capability, moduleName, sectionCode) {
    if (capability === undefined) return undefined;
    if (
      !capability ||
      typeof capability !== "object" ||
      Array.isArray(capability)
    ) {
      throw this.error(
        "ERR_IMP_00003",
        "Capability metadata is invalid for " + moduleName + ":" + sectionCode,
      );
    }
    const text = (field, maximum, required) => {
      const value = String(capability[field] || "").trim();
      if (!value) {
        if (required) {
          throw this.error(
            "ERR_IMP_00003",
            "Capability metadata is incomplete for " +
              moduleName +
              ":" +
              sectionCode,
          );
        }
        return undefined;
      }
      if (value.length > maximum || /[<>\u0000-\u001F\u007F]/.test(value)) {
        throw this.error(
          "ERR_IMP_00003",
          "Capability metadata text is invalid for " +
            moduleName +
            ":" +
            sectionCode,
        );
      }
      return value;
    };
    const code = text("code", 128, true);
    if (!/^[A-Za-z][A-Za-z0-9._-]{1,127}$/.test(code)) {
      throw this.error(
        "ERR_IMP_00003",
        "Capability code is invalid for " + moduleName + ":" + sectionCode,
      );
    }
    const group = text("group", 64, false);
    const type = text("type", 64, false);
    const extendsCapability = text("extendsCapability", 128, false);
    if (
      (group && !/^[A-Z][A-Z0-9_]{1,63}$/.test(group)) ||
      (type && !/^[A-Z][A-Z0-9_]{1,63}$/.test(type)) ||
      (extendsCapability &&
        !/^[A-Za-z][A-Za-z0-9._-]{1,127}$/.test(extendsCapability))
    ) {
      throw this.error(
        "ERR_IMP_00003",
        "Capability metadata code fields are invalid for " +
          moduleName +
          ":" +
          sectionCode,
      );
    }
    return Object.fromEntries(
      Object.entries({
        code: code,
        displayName: text("displayName", 160, false),
        type: type,
        group: group,
        extendsCapability: extendsCapability,
        businessOutcome: text("businessOutcome", 600, false),
      }).filter((entry) => entry[1] !== undefined),
    );
  },

  /** Validates optional contract-v2 lifecycle routing metadata during migration. */
  validateLifecycleMetadata: function (
    manifest,
    moduleName,
    dataType,
    lifecycleRequired,
  ) {
    let fields = [
      "owningDomain",
      "lifecycle",
      "environmentScope",
      "sensitivity",
      "versioningPolicy",
      "publicationPolicy",
      "initialPublicationPolicy",
      "removalPolicy",
    ];
    let present = fields.filter((field) => manifest[field] !== undefined);
    if (
      present.length === 0 &&
      lifecycleRequired !== true &&
      this.configuration().lifecycleMetadataRequired !== true
    )
      return undefined;
    if (present.length !== fields.length)
      throw this.error(
        "ERR_IMP_00003",
        "Data lifecycle metadata is incomplete for module " +
          moduleName +
          " and data type " +
          dataType,
      );
    if (
      !/^[A-Za-z][A-Za-z0-9._-]{1,127}$/.test(manifest.owningDomain) ||
      !["PUBLISHABLE", "OPERATIONAL_VERSIONED", "REFERENCE"].includes(
        manifest.lifecycle,
      ) ||
      (manifest.destinationRole !== undefined &&
        !/^[A-Z][A-Z0-9_]{1,63}$/.test(manifest.destinationRole)) ||
      !Array.isArray(manifest.environmentScope) ||
      manifest.environmentScope.length === 0 ||
      manifest.environmentScope.some(
        (scope) => !/^[A-Z][A-Z0-9_]{1,31}$/.test(scope),
      ) ||
      !/^[A-Z][A-Z0-9_]{1,31}$/.test(manifest.sensitivity) ||
      !["IMMUTABLE", "NONE"].includes(manifest.versioningPolicy) ||
      !["REQUIRED", "NONE"].includes(manifest.publicationPolicy) ||
      !["ADMIN_INITIATED", "NONE"].includes(
        manifest.initialPublicationPolicy,
      ) ||
      !["RETAIN", "DELETE_EXPLICIT", "UNPUBLISH_OR_RETIRE"].includes(
        manifest.removalPolicy,
      )
    ) {
      throw this.error(
        "ERR_IMP_00003",
        "Data lifecycle metadata is invalid for module " +
          moduleName +
          " and data type " +
          dataType,
      );
    }
    if (
      manifest.lifecycle === "PUBLISHABLE" &&
      (manifest.versioningPolicy !== "IMMUTABLE" ||
        manifest.publicationPolicy !== "REQUIRED" ||
        manifest.initialPublicationPolicy !== "ADMIN_INITIATED" ||
        manifest.removalPolicy !== "UNPUBLISH_OR_RETIRE")
    ) {
      throw this.error(
        "ERR_IMP_00003",
        "Publishable data requires immutable, administrator-initiated publication semantics",
      );
    }
    if (
      manifest.lifecycle !== "PUBLISHABLE" &&
      (manifest.publicationPolicy !== "NONE" ||
        manifest.initialPublicationPolicy !== "NONE")
    ) {
      throw this.error(
        "ERR_IMP_00003",
        "Non-publishable data must not declare a publication lifecycle",
      );
    }
    if (
      manifest.lifecycle === "OPERATIONAL_VERSIONED" &&
      manifest.versioningPolicy !== "IMMUTABLE"
    ) {
      throw this.error(
        "ERR_IMP_00003",
        "Operational-versioned data must use immutable business versions",
      );
    }
    if (
      manifest.lifecycle === "REFERENCE" &&
      manifest.versioningPolicy !== "NONE"
    ) {
      throw this.error(
        "ERR_IMP_00003",
        "Reference data must not acquire artificial business versioning",
      );
    }
    return Object.fromEntries(
      [...fields, "destinationRole"]
        .filter((field) => manifest[field] !== undefined)
        .map((field) => [field, manifest[field]]),
    );
  },

  /** Projects a bad manifest as a visible but non-executable release. */
  invalidManifestRelease: function (
    rawModule,
    dataType,
    manifestPath,
    error,
    sectionCode,
  ) {
    let manifest = {};
    try {
      if (!isUnlinkedOwnedPath(rawModule.path || path.dirname(path.dirname(manifestPath)), manifestPath))
        throw this.error("ERR_IMP_00003", "Data release manifest symlink paths are not allowed");
      manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
      if (manifest.sections && manifest.sections[sectionCode])
        manifest = manifest.sections[sectionCode];
    } catch (ignored) {
      manifest = {};
    }
    return {
      releaseCode: rawModule.name + ":" + sectionCode,
      sectionCode: sectionCode,
      moduleName: rawModule.name,
      displayName:
        manifest.displayName ||
        (rawModule.metaData &&
          rawModule.metaData.nodics &&
          rawModule.metaData.nodics.displayName) ||
        rawModule.name,
      moduleIndex: rawModule.index,
      parentModule: rawModule.parent,
      canonicalIdentity: rawModule.canonicalIdentity || rawModule.name,
      dataType: dataType,
      version: /^\d+\.\d+\.\d+$/.test(manifest.version || "")
        ? manifest.version
        : "0.0.0",
      description:
        "This data release manifest is invalid and must be repaired before it can be validated or installed.",
      checksum: "invalid-release",
      invalidManifest: true,
      invalidReason:
        (error && error.message) || "Data release manifest is invalid",
    };
  },

  /** Builds the existing nImport request without exposing filesystem paths. */
  createImportRequest: function (request, plan, validationOnly) {
    let next = Object.assign({}, request, {
      tenant: plan.tenant,
      modules: [...new Set(plan.releases.map((release) => release.moduleName))],
      options: Object.assign({}, request && request.options, {
        validateOnly: validationOnly,
      }),
      dataReleasePlan: plan.releases.map((release) => {
        const selected = Object.assign(this.publicRelease(release), {
          sourceRoot: release.sourceRoot,
          declaredFiles: release.declaredFiles.slice(),
          sourceOnly: release.sourceOnly === true,
        });
        if (releaseSourceOwners.has(release))
          releaseSourceOwners.set(selected, releaseSourceOwners.get(release));
        if (retainedFirstInstallSources.has(release))
          retainedFirstInstallSources.set(selected, retainedFirstInstallSources.get(release));
        return selected;
      }),
    });
    const placements = [];
    const identityTargets = [];
    const canonicalReleases = this.discoverReleases(plan.dataType)
      .concat(
        (plan.prerequisiteReferences || [])
          .filter((reference) =>
            plan.releases.some(
              (release) =>
                release.releaseCode ===
                reference.moduleName + ":" + reference.sectionCode,
            ),
          )
          .map((reference) =>
            this.discoverPrerequisite(reference, plan.dataType),
          ),
      )
      .filter(
        (release, index, list) =>
          list.findIndex((item) => item.releaseCode === release.releaseCode) ===
          index,
      );
    for (const release of plan.releases) {
      if (release.sourceOnly || release.installer) continue;
      const sources = retainedFirstInstallSources.has(release)
        ? [this.retainedFirstInstallSource(release, release)] : canonicalReleases;
      const canonical = sources.filter(
        (item) =>
          !item.invalidManifest &&
          item.releaseCode === release.releaseCode &&
          item.version === release.version &&
          item.checksum === release.checksum &&
          item.sourceRoot === release.sourceRoot &&
          item.moduleName === release.moduleName &&
          JSON.stringify(item.declaredFiles) ===
            JSON.stringify(release.declaredFiles),
      );
      if (canonical.length !== 1) {
        if (plan.prerequisiteReferences?.length)
          throw this.error(
            "ERR_IMP_00003",
            "Data release prerequisite source changed before dispatch: " +
              release.releaseCode,
          );
        continue;
      }
      const owner = this.releaseSourceOwner(release);
      for (const file of release.declaredFiles || []) {
        if (!/(?:^|\/)headers\/.+\.js$/.test(file)) continue;
        const headers = this.requireReleaseFile(
          path.resolve(owner.path, "data", file),
        );
        for (const [moduleName, definitions] of Object.entries(headers || {})) {
          for (const [name, header] of Object.entries(definitions || {})) {
            const options = header?.options || {};
            const destination = { ...options, moduleName: options.moduleName || moduleName };
            if (this.ownerSampleOperation(release, destination)) {
              const prefix = options.dataFilePrefix || name;
              if (identityTargets.some(t => t.boundRows && t.moduleName === destination.moduleName &&
                  t.schemaName === options.schemaName && t.operation === options.operation && t.dataFilePrefix === prefix))
                throw this.error("ERR_IMP_00003", "Sample operation source is ambiguous");
              identityTargets.push({ moduleName: destination.moduleName, schemaName: options.schemaName, operation: options.operation,
                dataFilePrefix: prefix, boundRows: this.declaredReleaseRows(canonical[0], prefix),
                boundReceiver: this.sampleOperationReceiver(), tenants: [plan.tenant] });
            }
            if (
              plan.dataType === "init" &&
              (options.moduleName || moduleName) === "profile" &&
              options.enabled !== false &&
              options.enabled !== "false" &&
              !options.indexName
            ) {
              const reference = this.isAccessReference(options);
              const bootstrap =
                options.operation === "ensureBootstrapAll" &&
                [
                  "employee",
                  "customer",
                  "address",
                  "contact",
                  "enterprise",
                  "tenant",
                ].includes(options.schemaName);
              const deployment =
                options.operation === "ensureDeploymentAll" &&
                options.schemaName === "principalScopeAssignment";
              const serviceScopes =
                options.operation === "adoptRuntimeServiceScopesAll" &&
                options.schemaName === "employee";
              const authorityPartition =
                plan.tenant === (CONFIG.get("defaultTenant") || "default");
              const authorityOwned =
                [
                  "permission",
                  "enterpriseRole",
                  "principalScopeAssignment",
                ].includes(options.schemaName) || serviceScopes;
              // Only one checksummed, explicitly selected Profile Init source may admit its own dedicated grant rows.
              let dedicatedRecords;
              if (!authorityPartition && deployment && this.isDedicatedDeploymentRelease(canonical[0]) &&
                  Array.isArray(options.tenants) && options.tenants.length === 1 && options.tenants[0] === plan.tenant) {
                const prefix = options.dataFilePrefix || name;
                const datasets = canonical[0].declaredFiles.filter(file =>
                  file.split("/").includes("records") && file.endsWith(".js") && path.basename(file).startsWith(prefix));
                if (datasets.length !== 1) throw this.error("ERR_IMP_00003", "Dedicated deployment source must identify one dataset");
                const rows = Object.values(this.requireReleaseFile(path.resolve(owner.path, "data", datasets[0])) || {});
                dedicatedRecords = new Map(rows.map(row => [row?.code, structuredClone(row)]));
                if (!rows.length || rows.length > 1000 || rows.length !== dedicatedRecords.size ||
                    rows.some(row => !row?.code || row.tenantCode !== plan.tenant))
                  throw this.error("ERR_IMP_00003", "Dedicated deployment records require unique identities in the selected tenant");
              }
              if (
                (reference || bootstrap || deployment || serviceScopes) &&
                (authorityPartition || !authorityOwned || dedicatedRecords)
              ) {
                identityTargets.push(
                  Object.freeze({
                    moduleName: "profile",
                    schemaName: options.schemaName,
                    operation: options.operation,
                    dedicatedRecords,
                    dataFilePrefix: options.dataFilePrefix || name,
                    tenants: Array.isArray(options.tenants)
                      ? Object.freeze(options.tenants.slice())
                      : undefined,
                  }),
                );
              }
            }
            if (
              options.enterpriseCode === undefined ||
              options.enabled === false ||
              options.enabled === "false"
            )
              continue;
            if (
              typeof options.enterpriseCode !== "string" ||
              !/^[A-Za-z0-9_.:-]{1,128}$/.test(options.enterpriseCode)
            )
              throw this.error(
                "ERR_IMP_00003",
                "Explicit import enterprise code is invalid",
              );
            if (
              ![
                options.moduleName || moduleName,
                options.schemaName,
                options.operation,
                plan.tenant,
              ].every(
                (value) =>
                  typeof value === "string" &&
                  /^[A-Za-z0-9_.:-]{1,128}$/.test(value),
              )
            )
              throw this.error(
                "ERR_IMP_00003",
                "Explicit import placement metadata is invalid",
              );
            placements.push(
              Object.freeze({
                moduleName: options.moduleName || moduleName,
                schemaName: options.schemaName,
                operation: options.operation,
                tenant: plan.tenant,
                enterpriseCode: options.enterpriseCode,
                dataFilePrefix: options.dataFilePrefix || name,
              }),
            );
          }
        }
      }
    }
    // A Sample receipt supplies its own clock. Never inherit a caller's preview or run identity.
    if (plan.dataType === "sample") delete next.importRun;
    if (placements.length) {
      // An inbound run object is not provenance for a newly selected release.
      delete next.importRun;
      placementRequests.set(next, { placements: Object.freeze(placements) });
    }
    if (identityTargets.length) {
      delete next.importRun;
      identityRequests.set(next, Object.freeze(identityTargets));
    }
    return next;
  },

  /** Supplies the original Sample clock only to the currently executing release and tenant. */
  admittedSampleStart: function (request) {
    const execution = identityReleaseExecution.getStore();
    if (execution?.active && execution.run && execution.run === request.importRun &&
        execution.run.dataType === "sample" && execution.tenant === request.tenant)
      return execution.sampleStartedAt;
  },

  /** Binds only an exact release-created request to its in-memory run; serialized markers never qualify. @param {Object} request Existing system initializer request. @returns {boolean} Whether private provenance was bound. */
  bindOperationMetadataRun: function (request) {
    const identity = identityReleaseExecution.getStore();
    if (
      identity?.active === true &&
      identity.request === request &&
      !identity.run &&
      request.importRun &&
      typeof request.importRun === "object"
    )
      identity.run = request.importRun;
    const admission = placementRequests.get(request);
    if (
      !admission ||
      admission.run ||
      !request.importRun ||
      typeof request.importRun !== "object"
    )
      return false;
    admission.run = request.importRun;
    placementRuns.set(admission.run, admission.placements);
    return true;
  },

  /**
   * Returns the ownership fields of companion records in the exact release supplying this
   * active model dispatch. The receiver schema declares its own parent schema. A loose
   * file, a caller-supplied run, or another selected release cannot supply that authority.
   * @param {Object} request Internal model import request.
   * @returns {Object|undefined} Verified parent records, exact child scopes and the original scoped actor.
   */
  admittedParentContext: function (request) {
    const execution = identityReleaseExecution.getStore();
    if (!execution?.active || !execution.run || execution.run !== request.importRun ||
        execution.tenant !== request.tenant) return;
    const options = request.header.options;
    const schema = NODICS.getModule(options.moduleName)?.rawSchema?.[options.schemaName];
    const parent = schema?.dataRelease?.importParent;
    if (!parent || schema !== request.header.rawSchema) return;
    // Reference children can name a persisted parent on another owner. Supply only
    // the original actor, never an unverified parent or header-authored identity.
    if (parent.persisted === true) {
      const actor = execution.originalRequest?.authData;
      const incoming = Array.isArray(request.dataModel) ? request.dataModel : [request.dataModel];
      const matches = execution.parentSourceReleases.filter(release =>
        release.lifecycle === "REFERENCE" && release.selectionPolicy === "EXPLICIT" &&
        release.dataType === "sample" && !release.installer &&
        this.releaseDestinationTargets(release, true).some(target => target.enabled === true &&
          target.moduleName === options.moduleName && target.schemaName === options.schemaName &&
          target.operation === options.operation && target.dataFilePrefix === options.dataFilePrefix));
      if (matches.length !== 1 || !execution.actorEnterprise || execution.originalRequest.tenant !== request.tenant ||
          !isDeepStrictEqual(actor, execution.operatorSnapshot) || actor.runtimeScope ||
          options.operation !== "saveAll" || options.insertOnly !== true) return;
      const current = this.discoverManifestRelease(matches[0], "sample");
      if (current?.invalidManifest || current?.checksum !== matches[0].checksum ||
          current.version !== matches[0].version || !this.isDestinationCompatible(current)) return;
      const originals = this.declaredReleaseRows(current, options.dataFilePrefix);
      if (!incoming.length || !incoming.every(row => originals.some(source => isDeepStrictEqual(row, source))))
        throw this.error("ERR_IMP_00003", "Import child diverges from its selected reference release");
      return { actorEnterprise: execution.actorEnterprise };
    }
    const key = JSON.stringify([options.moduleName, options.schemaName, options.operation, options.dataFilePrefix]);
    execution.parentScopes ||= new Map();
    if (!execution.parentScopes.has(key)) {
      const matches = [];
      for (const release of execution.parentSourceReleases) {
        if (release.lifecycle !== "PUBLISHABLE") continue;
        const targets = this.releaseDestinationTargets(release).filter(target =>
          target.moduleName === options.moduleName);
        const children = targets.filter(target => target.operation === options.operation && target.schemaName === options.schemaName &&
          target.dataFilePrefix === options.dataFilePrefix);
        if (!children.length) continue;
        if (children.length !== 1) throw this.error("ERR_IMP_00003", "Import parent has ambiguous header provenance");
        this.validateStagedSourceRelease(release);
        const files = SERVICE.DefaultImportUtilityService.declaredReleaseFiles([release.moduleName], [release], "data");
        const records = target => Object.entries(files).filter(([name]) => typeof target.dataFilePrefix === "string" &&
          target.dataFilePrefix.length && name.startsWith(target.dataFilePrefix)).flatMap(([, paths]) =>
          paths.flatMap(file => Object.values(this.requireReleaseFile(file))));
        const parents = targets.filter(target => target.operation === "saveAll" && target.schemaName === parent.schema).flatMap(records);
        const scoped = Object.freeze(parents.map(row =>
          Object.freeze({ code: row.code, tenant: row.tenant, enterpriseCode: row.enterpriseCode })));
        const links = new Map();
        for (const row of records(children[0])) {
          if (links.has(row.code)) throw this.error("ERR_IMP_00003", "Duplicate child identity in release");
          links.set(row.code, Object.freeze({ parentCode: row[parent.field], tenant: row.tenant, enterpriseCode: row.enterpriseCode }));
        }
        matches.push({ links, scoped });
      }
      if (matches.length > 1) throw this.error("ERR_IMP_00003", "Import parent has ambiguous release provenance");
      execution.parentScopes.set(key, matches[0]);
    }
    const source = execution.parentScopes.get(key);
    if (!source) return;
    const incoming = Array.isArray(request.dataModel) ? request.dataModel : [request.dataModel];
    if (incoming.some(row => !row || !source.links.has(row.code) || source.links.get(row.code).parentCode !== row[parent.field]))
      throw this.error("ERR_IMP_00003", "Import child diverges from its released parent reference");
    const childScopes = new Map(incoming.map(row => [row.code, source.links.get(row.code)]));
    return { actorEnterprise: execution.actorEnterprise, parents: source.scoped, childScopes };
  },

  /** Returns exact immutable-header placement metadata only during its active import lifetime. @param {Object} request Internal model dispatch request. @returns {Object|undefined} Frozen content-free placement, never caller authority. */
  readTrustedOperationMetadata: function (request) {
    const options = request?.header?.options;
    const placements =
      request?.importRun && placementRuns.get(request.importRun);
    if (!options || !placements) return undefined;
    const matching = placements.filter(
      (item) =>
        item.moduleName === options.moduleName &&
        item.schemaName === options.schemaName &&
        item.operation === options.operation &&
        item.tenant === request.tenant &&
        item.enterpriseCode === options.enterpriseCode &&
        item.dataFilePrefix === options.dataFilePrefix,
    );
    if (matching.length !== 1) return undefined;
    const { dataFilePrefix, ...metadata } = matching[0];
    return Object.freeze(metadata);
  },

  /** Invokes the authoritative Init, Core, or Sample import operation. */
  invokeImport: async function (request, dataType) {
    let operation = {
      init: "importInitData",
      core: "importCoreData",
      sample: "importSampleData",
    }[dataType];
    let selected = request.dataReleasePlan || [];
    let custom = selected.filter((release) => release.installer);
    let standard = selected.filter((release) => !release.installer);
    let results = [];
    for (let release of custom) {
      let providerName = (this.configuration().installers || {})[
        release.installer
      ];
      let provider = providerName && SERVICE[providerName];
      if (!provider || typeof provider.installContribution !== "function") {
        throw this.error(
          "ERR_IMP_00004",
          "Data release installer is unavailable: " + release.installer,
        );
      }
      const contributionRequest = { ...request, contribution: release };
      delete contributionRequest.ownerMemberRecovery;
      const execution = identityReleaseExecution.getStore();
      if (execution?.active && execution.request === request) {
        execution.contributionRequest = contributionRequest;
        execution.contributionInstaller = release.installer;
        if (execution.memberRecovery?.command?.releaseCode === release.releaseCode &&
            execution.memberRecovery.command.checksum === release.checksum)
          contributionRequest.ownerMemberRecovery = execution.memberRecovery;
      }
      try {
        results.push(await provider.installContribution(contributionRequest));
      } finally {
        if (execution?.contributionRequest === contributionRequest) {
          delete execution.contributionRequest;
          delete execution.contributionInstaller;
        }
      }
    }
    if (standard.length > 0) {
      try {
        results.push(
          await SERVICE.DefaultImportService[operation](
            Object.assign(request, {
              dataReleasePlan: standard,
              modules: [
                ...new Set(standard.map((release) => release.moduleName)),
              ],
            }),
          ),
        );
      } finally {
        const admission = placementRequests.get(request);
        if (admission?.run) placementRuns.delete(admission.run);
        placementRequests.delete(request);
      }
    }
    return { contributions: results };
  },

  /** Reads the full routed installation inventory with stable paging and fresh generated evidence. */
  getInstallations: async function (tenant) {
    const service = SERVICE.DefaultDataInstallationService;
    if (typeof service?.get !== "function")
      throw this.error("ERR_IMP_00004", "Durable data installation service is unavailable");
    const reader = { get: async request => {
      const response = await service.get(request);
      if (response?.code !== "SUC_FIND_00000")
        throw this.error("ERR_IMP_00004", "Data installation acknowledgement is unavailable or failed");
      return response;
    } };
    try {
      return await readPartitionedGeneratedRows(reader, { tenant, query: {}, options: { recursive: false, skipItemCache: true } }, 500);
    } catch (error) {
      if (error.code) throw error;
      throw this.error("ERR_IMP_00004", "Data installation inventory was not confirmed");
    }
  },

  /** Records RUNNING, CURRENT, or FAILED state through the generated model service. */
  recordInstallation: async function (plan, release, importRun, status, claim) {
    let service = SERVICE.DefaultDataInstallationService;
    if (
      !service ||
      typeof service.get !== "function" ||
      typeof service.save !== "function" ||
      typeof service.update !== "function"
    ) {
      throw this.error(
        "ERR_IMP_00004",
        "Durable data installation service is unavailable",
      );
    }
    if (!plan.executionId)
      throw this.error(
        "ERR_IMP_00003",
        "Installation writes require an execution identity",
      );
    let code = this.installationCode(plan.tenant, release);
    const response = await service.get({
      tenant: plan.tenant,
      query: { code: code },
      options: { recursive: false, skipItemCache: true },
      searchOptions: { pageSize: 2, pageNumber: 1 },
    });
    if (!isCompleteGeneratedFind(response, 1) || response.result.some(row => row.code !== code ||
        (row.tenant !== undefined && row.tenant !== plan.tenant) ||
        (row.environment !== undefined && row.environment !== NODICS.getSelectedEnvironmentName()) ||
        ["releaseCode", "moduleName", "sectionCode", "dataType"].some(key => row[key] !== undefined && row[key] !== release[key]))) {
      throw this.error(
        "ERR_IMP_00004",
        "Data installation receipt is unavailable or ambiguous",
      );
    }
    let existing = response.result[0];
    if (status === "RUNNING") {
      const repair = failedFirstInstallPlans.get(plan);
      if (!repair && existing?.status === "FAILED" && !existing.version && !existing.checksum &&
          /^releaseExecution_[a-f0-9]{64}$/.test(existing.executionId || ""))
        throw this.error("ERR_IMP_00003", "The original recorded first installation requires its operator and owner evidence");
      if (repair && (!existing || existing.status !== "FAILED" || existing.executionId !== plan.executionId ||
          existing.code !== repair.originalInstallationCode || existing.revision !== repair.failedInstallationRevision ||
          existing.version || existing.checksum || existing.runId || existing.installedAt ||
          existing.availableVersion !== release.version || existing.availableChecksum !== release.checksum))
        throw this.error("ERR_IMP_00003", "Failed first-use installation changed after owner verification");
      this.validateUpgradePolicy(release, existing);
      const state = this.toCatalogueItem(release, existing, false).status;
      if (
        !["NOT_INSTALLED", "UPDATE_AVAILABLE", "FAILED"].includes(state) &&
        !(
          state === "CURRENT" &&
          plan.forceCurrent &&
          this.isZeroWorkRecovery(plan, release, existing)
        )
      ) {
        throw this.error(
          "ERR_IMP_00003",
          "Data release is no longer available for execution: " + state,
        );
      }
    } else if (
      !existing ||
      existing.status !== "RUNNING" ||
      existing.executionId !== plan.executionId
    ) {
      throw this.error(
        "ERR_IMP_00003",
        "Data release execution no longer owns its installation receipt",
      );
    }
    let model = {
      code: code,
      active: true,
      tenant: plan.tenant,
      environment: NODICS.getSelectedEnvironmentName(),
      moduleName: release.moduleName,
      releaseCode: release.releaseCode,
      sectionCode: release.sectionCode,
      dataType: release.dataType,
      version:
        status === "CURRENT" ? release.version : existing && existing.version,
      checksum:
        status === "CURRENT" ? release.checksum : existing && existing.checksum,
      availableVersion: release.version,
      availableChecksum: release.checksum,
      owningDomain: release.owningDomain,
      lifecycle: release.lifecycle,
      destinationRole: release.destinationRole,
      environmentScope: release.environmentScope,
      sensitivity: release.sensitivity,
      versioningPolicy: release.versioningPolicy,
      publicationPolicy: release.publicationPolicy,
      initialPublicationPolicy: release.initialPublicationPolicy,
      removalPolicy: release.removalPolicy,
      runId: (importRun && importRun.runId) || (existing && existing.runId),
      status: status,
      executionId: plan.executionId,
      installedAt:
        status === "CURRENT"
          ? new Date().toISOString()
          : existing && existing.installedAt,
      lastAttemptAt: new Date().toISOString(),
    };
    if (release.dataType === "sample") {
      const sameSource = existing?.availableVersion === release.version &&
        existing?.availableChecksum === release.checksum;
      model.sampleStartedAt = sameSource ? existing.sampleStartedAt || existing.lastAttemptAt : model.lastAttemptAt;
      if (claim) claim.sampleStartedAt = model.sampleStartedAt;
    }
    if (existing && typeof service.update === "function") {
      const updated = await service.update({
        tenant: plan.tenant,
        query: {
          code: code,
          revision: existing.revision === undefined ? 0 : existing.revision,
        },
        model: model,
      });
      if (!isConfirmedGeneratedRevisionUpdate(updated))
        throw this.error(
          "ERR_IMP_00004",
          "Data installation update did not confirm its fenced receipt",
        );
      return updated;
    }
    const saved = await service.save({ tenant: plan.tenant, model: model });
    const stored = confirmedGeneratedInsertRow(saved);
    if (!stored || stored.code !== code || stored.status !== status ||
        stored.executionId !== plan.executionId || stored.revision !== 1 ||
        ["tenant", "environment", "moduleName", "releaseCode", "sectionCode", "dataType"].some(key => stored[key] !== model[key]))
      throw this.error(
        "ERR_IMP_00004",
        "Data installation creation did not confirm its claimed receipt",
      );
    return saved;
  },

  /** Combines available and installed state into a client-safe catalogue item. */
  toCatalogueItem: function (release, installed, running) {
    if (release.invalidManifest === true) {
      const item = Object.assign(this.publicRelease(release), {
        installedVersion: installed && installed.version,
        installedChecksum: installed && installed.checksum,
        lastRunId: installed && installed.runId,
        installedAt: installed && installed.installedAt,
        lastAttemptAt: installed && installed.lastAttemptAt,
        status: "INVALID_RELEASE",
      });
      return Object.assign(item, {
        readiness: this.releaseReadinessProjection(item),
      });
    }
    let status = "NOT_INSTALLED";
    if (installed) {
      let comparison = this.compareVersions(release.version, installed.version);
      if (comparison > 0) status = "UPDATE_AVAILABLE";
      else if (comparison < 0) status = "DOWNGRADE_AVAILABLE";
      else status = release.checksum === installed.checksum ? "CURRENT" : "INVALID_RELEASE";
      if (installed.status === "FAILED") status = "FAILED";
    }
    if (running || (installed && installed.status === "RUNNING"))
      status = "RUNNING";
    const item = Object.assign(this.publicRelease(release), {
      installedVersion: installed && installed.version,
      installedChecksum: installed && installed.checksum,
      lastRunId: installed && installed.runId,
      installedAt: installed && installed.installedAt,
      lastAttemptAt: installed && installed.lastAttemptAt,
      status: status,
    });
    return Object.assign(item, {
      readiness: this.releaseReadinessProjection(item),
    });
  },

  /** Projects backend-owned business readiness for Axis data-preparation screens. */
  releaseReadinessProjection: function (release) {
    const code =
      release.releaseCode || release.moduleName + ":" + release.dataType;
    const blockers = this.releaseReadinessBlockers(release);
    const businessStatus = this.releaseBusinessStatus(release.status);
    const capability = release.capability || {};
    return {
      capabilityCode: capability.code || release.sectionCode || code,
      displayName: capability.displayName || release.displayName || code,
      owningModule: release.moduleName,
      capabilityType: capability.type || this.releaseCapabilityType(release),
      group: capability.group || this.releaseCapabilityGroup(release),
      extendsCapability: capability.extendsCapability,
      businessOutcome: capability.businessOutcome,
      businessStatus: businessStatus,
      technicalStatus: release.status,
      releaseStatus: release.status,
      nextAction:
        blockers[0] && blockers[0].action
          ? blockers[0].action
          : businessStatus === "PREPARED_STAGED"
            ? "No import action required"
            : "Review release readiness",
      blockers: blockers,
    };
  },

  /** Maps release state into the shared capability lifecycle vocabulary. */
  releaseBusinessStatus: function (status) {
    if (status === "CURRENT") return "PREPARED_STAGED";
    if (status === "RUNNING") return "PREPARING";
    if (status === "NOT_INSTALLED") return "NOT_PREPARED";
    return "NEEDS_ATTENTION";
  },

  /** Classifies release readiness for business-oriented grouping. */
  releaseCapabilityGroup: function (release) {
    if (release.lifecycle === "PUBLISHABLE") return "PUBLISHING_PROFILE";
    if (release.dataType === "sample") return "APPLICATION_CONTENT";
    return "FOUNDATION_DATA";
  },

  /** Describes the kind of preparation represented by the release. */
  releaseCapabilityType: function (release) {
    if (release.dataType === "init") return "INITIALIZATION_DATA";
    if (release.dataType === "sample") return "SAMPLE_DATA";
    return "CORE_DATA";
  },

  /** Builds guided recovery blockers from immutable release state. */
  releaseReadinessBlockers: function (release) {
    const code =
      release.releaseCode || release.moduleName + ":" + release.dataType;
    if (release.status === "CURRENT") return [];
    if (
      release.status === "INVALID_RELEASE" &&
      release.installedVersion === release.version &&
      release.installedChecksum &&
      release.installedChecksum !== release.checksum
    ) {
      return [
        this.releaseReadinessBlocker(release, {
          code: "VERSION_MISMATCH",
          repairCode: "INSTALLED_SOURCE_DRIFT",
          severity: "BLOCKED",
          message:
            "Installed release receipt is preserved; same-version source differs. No startup import or grant update was performed.",
          action:
            "Review installed authority and source changes with the owning administrator",
        }),
      ];
    }
    if (release.status === "RUNNING")
      return [
        this.releaseReadinessBlocker(release, {
          code: "IMPORT_IN_PROGRESS",
          severity: "INFO",
          message: "Data release import is already running.",
          action: "Refresh readiness",
        }),
      ];
    if (release.status === "NOT_INSTALLED")
      return [
        this.releaseReadinessBlocker(release, {
          code: "IMPORT_NOT_STARTED",
          severity: "REPAIR_REQUIRED",
          message: "Data release has not been installed for this runtime.",
          action: "Prepare capability",
        }),
      ];
    if (release.status === "UPDATE_AVAILABLE")
      return [
        this.releaseReadinessBlocker(release, {
          code: "VERSION_MISMATCH",
          severity: "REPAIR_REQUIRED",
          message: "A newer immutable data release is available.",
          action: "Update release",
        }),
      ];
    if (release.status === "FAILED")
      return [
        this.releaseReadinessBlocker(release, {
          code: "IMPORT_FAILED",
          severity: "REPAIR_REQUIRED",
          message: "The last data release import attempt failed.",
          action: "Retry failed import",
        }),
      ];
    if (release.status === "DOWNGRADE_AVAILABLE")
      return [
        this.releaseReadinessBlocker(release, {
          code: "VERSION_MISMATCH",
          repairCode: "DOWNGRADE_AVAILABLE",
          severity: "BLOCKED",
          message:
            "The installed release version is newer than the source release.",
          action: "Review installed version",
        }),
      ];
    return [
      this.releaseReadinessBlocker(release, {
        code: "INVALID_MANIFEST",
        severity: "BLOCKED",
        message:
          release.invalidReason ||
          "Data release manifest is invalid or unresolved.",
        action: "Repair release manifest",
      }),
    ];
  },

  /** Builds one shared readiness blocker using the BackOffice/Axis severity vocabulary. */
  releaseReadinessBlocker: function (release, definition) {
    const owner =
      release.releaseCode || release.moduleName + ":" + release.dataType;
    const code = definition.code;
    const repairCode = definition.repairCode || code;
    return {
      blockerCode: code,
      code: code,
      severity: definition.severity,
      owner: owner,
      ownerType: "DATA_RELEASE",
      source: "IMPORT_RELEASE_CATALOGUE",
      message: definition.message,
      action: definition.action,
      disabledReason: this.releaseReadinessDisabledReason(repairCode, release),
      technicalStatus: release.status,
      targetServer: release.targetServer
        ? String(release.targetServer)
        : undefined,
      targetRuntimeRole: release.targetRuntimeRole
        ? String(release.targetRuntimeRole)
        : undefined,
      repair: this.releaseRepairProjection(repairCode, owner),
    };
  },

  /** Explains why an import readiness action is blocked or available. */
  releaseReadinessDisabledReason: function (code, release) {
    const target = release.targetServer || release.targetRuntimeRole;
    return (
      {
        IMPORT_IN_PROGRESS:
          "The import runtime is already processing this release; refresh readiness after it completes.",
        IMPORT_NOT_STARTED:
          "The release is not installed for this runtime and must be prepared through nImport.",
        VERSION_MISMATCH:
          "The installed release is behind the available source release.",
        IMPORT_FAILED:
          "The previous import attempt failed; retry through the governed nImport operation.",
        DOWNGRADE_AVAILABLE:
          "The installed release version is newer than the available source and requires operator review.",
        INSTALLED_SOURCE_DRIFT:
          "Manual import remains blocked by checksum policy. Review source changes and use governed owner operations; do not replay or rewrite installed receipts.",
        INVALID_MANIFEST:
          "The source release manifest is invalid; repair the owning source release before import.",
      }[code] ||
      "Release readiness is blocked for " +
        String(target || "the configured runtime") +
        "."
    );
  },

  /** Projects client-safe repair metadata for release readiness without granting browser import authority. */
  releaseRepairProjection: function (code, owner) {
    const definitions = {
      INSTALLED_SOURCE_DRIFT: {
        available: false,
        label: "Review installed authority and source changes",
        operation: "dataRelease.reviewInstalledVersion",
        action: "REVIEW_INSTALLED_VERSION",
        idempotent: true,
        requiresConfirmation: true,
      },
      IMPORT_IN_PROGRESS: {
        available: true,
        label: "Refresh readiness",
        operation: "dataRelease.status",
        action: "REFRESH_READINESS",
        idempotent: true,
        requiresConfirmation: false,
      },
      IMPORT_NOT_STARTED: {
        available: true,
        label: "Prepare capability",
        operation: "dataRelease.install",
        action: "PREPARE_CAPABILITY",
        idempotent: true,
        requiresConfirmation: false,
      },
      VERSION_MISMATCH: {
        available: true,
        label: "Update release",
        operation: "dataRelease.install",
        action: "UPDATE_RELEASE",
        idempotent: true,
        requiresConfirmation: false,
      },
      IMPORT_FAILED: {
        available: true,
        label: "Retry failed import",
        operation: "dataRelease.install",
        action: "RETRY_FAILED_IMPORT",
        idempotent: true,
        requiresConfirmation: false,
      },
      DOWNGRADE_AVAILABLE: {
        available: false,
        label: "Review installed version",
        operation: "dataRelease.reviewInstalledVersion",
        action: "REVIEW_INSTALLED_VERSION",
        idempotent: true,
        requiresConfirmation: true,
      },
      INVALID_MANIFEST: {
        available: false,
        label: "Repair release manifest source",
        operation: "source.releaseManifest.repair",
        action: "REPAIR_RELEASE_MANIFEST_SOURCE",
        idempotent: false,
        requiresConfirmation: true,
      },
    };
    const repair = definitions[code];
    return repair ? Object.assign({}, repair, { owner: owner }) : undefined;
  },

  /** Enforces downgrade and same-version checksum policy. */
  validateUpgradePolicy: function (release, installed) {
    if (!installed) return true;
    if (installed.status === "FAILED" && installed.version == null && installed.checksum == null) {
      // A first attempt records its source before writing. Only those exact bytes can resume.
      if (installed.availableVersion === release.version &&
          /^[a-f0-9]{64}$/.test(release.checksum) && installed.availableChecksum === release.checksum)
        return true;
      throw this.error("ERR_IMP_00003", "The failed first installation requires its exact attempted version and checksum");
    }
    let comparison = this.compareVersions(release.version, installed.version);
    if (comparison < 0 && this.configuration().allowDowngrade !== true) {
      throw this.error(
        "ERR_IMP_00003",
        "Data release downgrade is not allowed",
      );
    }
    if (comparison === 0 && release.checksum !== installed.checksum) {
      throw this.error(
        "ERR_IMP_00003",
        "Data release content changed without a version change",
      );
    }
    return true;
  },

  /** Rejects unsupported release types. */
  validateDataType: function (dataType) {
    if (!["init", "core", "sample"].includes(dataType))
      throw this.error("ERR_IMP_00003", "Data release type is invalid");
  },

  /** Enforces layered enablement for a release type. */
  validateTypePolicy: function (dataType) {
    let typePolicy = (this.configuration().types || {})[dataType] || {};
    if (typePolicy.enabled === false)
      throw this.error("ERR_IMP_00002", "Data release type is disabled");
  },

  /** Validates a bounded operation against the effective nImport policy. Startup receipt review requires the loaded value. */
  releaseLimit: function (key, { requireConfigured = false } = {}) {
    const policy = this.configuration();
    const value = Object.hasOwn(policy, key) || requireConfigured ? policy[key] : releaseDefaults[key];
    if (!Number.isSafeInteger(value) || value < 1)
      throw this.error("ERR_IMP_00003", "Release policy requires a positive integer " + key);
    return value;
  },

  /** Legacy detached release readers accept only the aggregate contract when no policy was loaded. */
  admitsManifestContract: function (version) {
    const allowed = this.configuration().allowedContractVersions;
    if (allowed === undefined) return version === 2;
    return Array.isArray(allowed) && allowed.every(Number.isSafeInteger) && allowed.includes(version);
  },

  /** Returns effective layered data-release configuration. */
  configuration: function () {
    return (CONFIG.get("data") && CONFIG.get("data").dataReleases) || {};
  },

  /** Creates the stable environment, tenant, module, and type projection key. */
  installationCode: function (tenant, release) {
    return [
      NODICS.getSelectedEnvironmentName(),
      tenant,
      release.releaseCode,
      release.dataType,
    ].join(":");
  },

  /** Projects release metadata without paths or executable content. */
  publicRelease: function (release) {
    return {
      releaseCode: release.releaseCode,
      selectionPolicy: release.selectionPolicy || "DEFAULT",
      prerequisites: release.prerequisites || [],
      sectionCode: release.sectionCode,
      moduleName: release.moduleName,
      displayName: release.displayName,
      moduleIndex: release.moduleIndex,
      parentModule: release.parentModule,
      canonicalIdentity: release.canonicalIdentity,
      dataType: release.dataType,
      version: release.version,
      sourceRoot: release.sourceRoot,
      description: release.description,
      checksum: release.checksum,
      owningDomain: release.owningDomain,
      lifecycle: release.lifecycle,
      destinationRole: release.destinationRole,
      environmentScope: release.environmentScope,
      sensitivity: release.sensitivity,
      versioningPolicy: release.versioningPolicy,
      publicationPolicy: release.publicationPolicy,
      initialPublicationPolicy: release.initialPublicationPolicy,
      removalPolicy: release.removalPolicy,
      installer: release.installer,
      capability: release.capability,
      publicationReview: release.publicationReview,
      invalidReason: release.invalidReason,
    };
  },

  /** Returns the directory-admitted target only for the exact request held by this tenant-group setup. */
  tenantAccessTarget: function (request) {
    const admission = tenantAccessRequests.get(request);
    if (admission && admission.actor === request.authData &&
        admission.sourceTenant === request.authData?.tenant && admission.tenant === request.tenant)
      return admission.tenant;
  },

  /** Uses the routed tenant, a Profile-admitted group target, or a detached internal bootstrap tenant. */
  resolveTenant: function (request) {
    const target = this.tenantAccessTarget(request);
    return resolveImportTenant(target === undefined ? request : { tenant: target }, () => CONFIG.get("defaultTenant"));
  },

  /** Compares strict three-part numeric release versions. */
  compareVersions: function (first, second) {
    let a = String(first || "0.0.0")
      .split(".")
      .map(Number);
    let b = String(second || "0.0.0")
      .split(".")
      .map(Number);
    for (let index = 0; index < 3; index++) {
      if (a[index] !== b[index]) return a[index] > b[index] ? 1 : -1;
    }
    return 0;
  },

  /** Creates a stable Nodics error without leaking internal details. */
  error: function (code, message) {
    if (typeof CLASSES !== "undefined" && CLASSES.NodicsError)
      return new CLASSES.NodicsError(code, message);
    let error = new Error(message);
    error.code = code;
    return error;
  },
};
