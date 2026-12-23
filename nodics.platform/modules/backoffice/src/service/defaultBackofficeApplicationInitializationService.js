/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/service/DefaultBackofficeApplicationInitializationService
 * @description Projects and initiates configured application/site bundles through complete target-runtime preparation and fixed WCMS Staged baseline publication.
 * @layer service
 * @owner backoffice
 * @override Customer projects may add profile descriptors through later configuration without replacing Platform orchestration.
 */
const fs = require("fs");
const path = require("path");
const configurationInitializer = require("../../../../../nodics.foundation/modules/nConfig/src/service/DefaultFrameworkInitializerService");
const crypto = require("crypto");
const readinessWork = require("../utils/applicationReadinessWork");
const initializationDefaults =
  require("../../config/properties").backofficeApplicationInitialization;

module.exports = {
  /** Bind a setup command to its Staged CMS method. Keep one template for discovery and dispatch. */
  baselineOperation: function (operation, code) {
    const commands = require("../utils/utils").applicationBaselineRequests();
    if (!Object.hasOwn(commands, operation)) throw new Error("Invalid CMS baseline operation");
    const { methodName, apiName } = commands[operation];
    return { methodName, apiName: apiName.replace(":baselineCode", encodeURIComponent(code)) };
  },
  /** Executes the documented bounded module operation. */
  init: function () {
    return Promise.resolve(true);
  },
  /** Executes the documented bounded module operation. */
  postInit: function () {
    return Promise.resolve(true);
  },
  /** Selects active Sample owner recipes and applies normal layered profile overrides. */
  profileDeclarations: function () {
    const configured = CONFIG.get("backofficeApplicationInitialization")?.profiles;
    const owner = typeof SERVICE === "undefined" ? undefined : SERVICE.DefaultDataReleaseService;
    return owner?.storefrontPreparationProfiles?.(configured) || configured || {};
  },
  /** Returns every configured application initialization profile as a client-safe catalogue. */
  profiles: function () {
    const profiles = this.profileDeclarations();
    return Object.entries(profiles)
      .filter(([, profile]) => profile && profile.enabled !== false && profile.presentation?.visible !== false)
      .map(([code, profile]) => ({ code, profile: this.resolveProfile(profile, code) }))
      .filter(({ profile }) => profile && profile.enabled !== false && profile.presentation?.visible !== false)
      .sort((left, right) => {
        const order = Number(left.profile.presentation?.order || 1000) - Number(right.profile.presentation?.order || 1000);
        return order || left.code.localeCompare(right.code);
      })
      .map(({ profile }) => this.describe(profile))
      .filter(Boolean);
  },
  /** Describes participating deployments without using display labels for routing or activation. */
  preparationServerLabels: function (profile, steps, requirements) {
    const topology = typeof SERVICE === "undefined" || !Object.hasOwn(SERVICE, "DefaultDeploymentModuleOwnershipService")
      ? [] : SERVICE.DefaultDeploymentModuleOwnershipService.runtimeTopology?.() || [];
    const roles = new Set(steps.map(step => step.targetRuntimeRole).filter(Boolean));
    const local = (runtime, name) => runtime.modules?.includes(name) && !runtime.remoteModules?.includes(name);
    const selected = new Set(topology.filter(runtime => roles.has(runtime.runtimeRole?.code) ||
      local(runtime, "backoffice") || local(runtime, profile.target?.moduleName) ||
      (local(runtime, "workflow") && profile.presentation?.activationPolicy?.approvalRequiredForOnline)));
    for (const { code } of requirements) {
      const matches = topology.filter(runtime => local(runtime, code));
      if (!matches.some(runtime => selected.has(runtime)) && matches.length === 1) selected.add(matches[0]);
    }
    const labels = new Set();
    for (const runtime of selected) {
      const role = runtime.runtimeRole?.code;
      if (!role) continue;
      labels.add(runtime.runtimeRole.displayName || role.split("_").map(part =>
        part === "WCMS" ? part : part.slice(0, 1) + part.slice(1).toLowerCase()).join(" "));
    }
    return [...labels];
  },

  /** Projects one configured profile without exposing transport internals or credentials. */
  describe: function (profile, evidence) {
    if (!profile || !profile.code) return undefined;
    let presentation = profile.presentation || {};
    let preparationSteps = this.preparationSteps(profile);
    let requiredFunctionalModules = this.requiredFunctionalModules(profile);
    let dataPackages = preparationSteps.map((step) => ({
      code: step.code,
      kind: step.kind,
      required: step.required,
      trigger: step.trigger,
      dataType: step.dataType,
      classification: step.classification,
      targetServer: step.targetServer,
      targetRuntimeRole: step.targetRuntimeRole,
      phase: step.phase,
      operatorEnterpriseCode: step.operatorEnterpriseCode,
    }));
    if (profile.contentPackCode)
      dataPackages.push({
        code: String(profile.contentPackCode),
        kind: "CONTENT_PACK",
        required: true,
        trigger: "USER",
        dataType: "content",
        classification: "DOCUMENTATION_CONTENT_PACK",
      });
    return {
      code: String(profile.code),
      title: String(presentation.title || profile.code),
      kind: String(
        presentation.kind ||
          (profile.type === "DOCUMENTATION_BUNDLE"
            ? "DOCUMENTATION"
            : "PROJECT"),
      ),
      category: String(
        presentation.category ||
          (profile.type === "DOCUMENTATION_BUNDLE"
            ? "documentation"
            : "accelerator"),
      ),
      summary: String(presentation.summary || ""),
      visual: this.visual(
        presentation.visual,
        profile.target,
        this.applicationArtworkActive(profile, evidence),
      ),
      order: Number(presentation.order || 1000),
      type: String(profile.type),
      owner: String(profile.owner),
      applicationCode: String(profile.applicationCode),
      siteCode: String(profile.siteCode),
      baselineCode: String(profile.baselineCode),
      contentPackCode: profile.contentPackCode
        ? String(profile.contentPackCode)
        : undefined,
      requiredServers: presentation.requiredServers === undefined
        ? this.preparationServerLabels(profile, preparationSteps, requiredFunctionalModules)
        : [].concat(presentation.requiredServers),
      requiredFunctionalModules: requiredFunctionalModules.map((item) => ({
        code: item.code,
        label: item.label,
        required: item.required,
        order: item.order,
      })),
      dataPackages: dataPackages,
      preparationSteps: preparationSteps.map((step) => ({
        ...step,
        publicationPlan: undefined,
      })),
      setupPlan: this.setupPlan(profile),
      activationPolicy: Object.assign(
        {
          approvalRequiredForOnline: true,
          requiredDataTrigger:
            profile.type === "DOCUMENTATION_BUNDLE" ? "USER" : "ACTIVATION",
          sampleDataTrigger: "USER",
        },
        presentation.activationPolicy || {},
      ),
    };
  },
  /** Projects an owner media reference; Media retains record, storage and access authority. */
  visual: function (value, target, active) {
    if (
      !value ||
      typeof value.mediaCode !== "string" ||
      !/^[A-Za-z0-9][A-Za-z0-9_.-]{0,159}$/.test(value.mediaCode)
    )
      return undefined;
    if (
      typeof value.alt !== "string" ||
      !value.alt.trim() ||
      value.alt.length > 200
    )
      return undefined;
    const publication = target && target.publication;
    if (!["STAGED", "ONLINE", "OPERATIONAL"].includes(publication))
      return undefined;
    return {
      mediaCode: value.mediaCode,
      alt: value.alt.trim(),
      publication: publication,
      active: active === true,
    };
  },
  /** Catalogue presence is not activation. Require current module activation and an initiated application baseline, not Online publication. */
  applicationArtworkActive: function (profile, evidence) {
    if (
      !evidence ||
      ![
        "IMPORTING",
        "IMPORTED",
        "PUBLICATION_PENDING",
        "READY",
        "REJECTED",
        "ROLLED_BACK",
      ].includes(evidence.readiness)
    )
      return false;
    const steps = (evidence.preparation && evidence.preparation.steps) || [];
    return this.requiredFunctionalModules(profile).every((required) =>
      steps.some(
        (step) =>
          step.type === "FUNCTIONAL_MODULE" &&
          step.code === required.code &&
          step.status === "CURRENT",
      ),
    );
  },
  /** Projects a read-only scope from the existing owner profile. It never activates or imports.
   * Later modules can extend this member for additional stages without changing Axis.
   * Public items deliberately omit paths, credentials and target transport details.
   */
  setupPlan: function (profile) {
    let labels = (CONFIG.get("backofficeApplicationInitialization") || {})
      .planPresentation;
    if (
      !labels ||
      !labels.capabilities ||
      !labels.preparation ||
      !labels.publication
    )
      return undefined;
    let capabilities = Array.from(
      new Map(
        this.requiredFunctionalModules(profile)
          .slice()
          .sort((a, b) => a.order - b.order)
          .map((item) => [
            item.code,
            {
              code: item.code,
              label: item.label,
              required: item.required,
              type: "FUNCTIONAL_MODULE",
              owner: item.code,
            },
          ]),
      ).values(),
    );
    let preparation = new Map();
    this.preparationSteps(profile)
      .slice()
      .sort((left, right) => left.order - right.order)
      .forEach((step) => {
        let identity = JSON.stringify([
          step.type,
          step.code,
          step.targetServer,
          step.targetRuntimeRole,
          ...(step.phase === "AFTER_PUBLICATION" ? [step.phase] : []),
        ]);
        let previous = preparation.get(identity);
        preparation.set(identity, {
          code:
            step.code +
            "@" +
            crypto
              .createHash("sha256")
              .update(identity)
              .digest("hex")
              .slice(0, 16),
          label: step.label || step.kind,
          required: step.required || Boolean(previous && previous.required),
          type: step.type,
          owner: String(profile.owner),
          phase: step.phase,
        });
      });
    if (profile.contentPackCode)
      preparation.set("contentPack:" + profile.contentPackCode, {
        code: "contentPack:" + profile.contentPackCode,
        label: String(
          (profile.presentation || {}).title || profile.contentPackCode,
        ),
        required: true,
        type: "CONTENT_PACK",
        owner: String(profile.owner),
      });
    let approvalRequired =
      ((profile.presentation || {}).activationPolicy || {})
        .approvalRequiredForOnline !== false;
    return {
      contractVersion: 1,
      stages: [
        {
          code: "capabilities",
          title: labels.capabilities.title,
          summary: labels.capabilities.summary,
          items: capabilities,
        },
        {
          code: "preparation",
          title: labels.preparation.title,
          summary: labels.preparation.summary,
          items: Array.from(preparation.values()),
        },
        {
          code: "publication",
          title: labels.publication.title,
          summary: labels.publication.summary,
          items: [
            {
              code: String(profile.baselineCode),
              label: approvalRequired
                ? labels.publicationReview
                : labels.publicationPrepare,
              required: true,
              type: "PUBLICATION",
              owner: String(profile.owner),
            },
          ],
        },
      ].filter((stage) => stage.items.length > 0),
    };
  },
  /** Returns a normalized application-preparation plan owned by the profile contract. */
  preparationSteps: function (profile) {
    profile = profile && this.resolvePreparationProfile(profile);
    let rawSteps =
      profile && profile.preparation && Array.isArray(profile.preparation.steps)
        ? profile.preparation.steps
        : [].concat((profile && profile.dataPackages) || []).map((pack) =>
            Object.assign(
              {
                type: "DATA_RELEASE",
                dataType:
                  pack.dataType ||
                  (pack.type === "MEDIA_ASSET_MANIFEST"
                    ? "media"
                    : pack.kind === "CORE_CONTENT"
                      ? "core"
                      : "sample"),
                targetServer:
                  pack.targetServer ||
                  (profile.target && profile.target.connectionName),
                targetRuntimeRole:
                  pack.targetRuntimeRole ||
                  (profile.target && profile.target.publication),
              },
              pack,
            ),
          );
    const prerequisites =
      profile && profile.preparation && profile.preparation.prerequisites;
    if (
      prerequisites !== undefined &&
      (!Array.isArray(prerequisites) || prerequisites.length > 256)
    ) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00081",
        "Application preparation prerequisites must be a bounded step list",
      );
    }
    return []
      .concat(prerequisites || [], rawSteps)
      .map((step, index) => this.normalizePreparationStep(step, index))
      .filter(Boolean);
  },
  /** Validates one client-safe preparation step. */
  normalizePreparationStep: function (step, index) {
    if (!step || step.enabled === false) return undefined;
    let type = String(step.type || "DATA_RELEASE");
    if (
      ![
        "DATA_RELEASE",
        "MEDIA_ASSET_MANIFEST",
        "GOVERNED_PUBLICATIONS",
      ].includes(type)
    ) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00081",
        "Application preparation step type is unsupported",
      );
    }
    const configured =
      typeof CONFIG === "undefined"
        ? undefined
        : CONFIG.get("backofficeApplicationInitialization");
    const boundaryDefault =
      configured?.preparationStepDefaults?.batchBoundaryBefore === undefined
        ? initializationDefaults.preparationStepDefaults.batchBoundaryBefore
        : configured.preparationStepDefaults.batchBoundaryBefore;
    const batchBoundaryBefore =
      step.batchBoundaryBefore === undefined
        ? type === "DATA_RELEASE" && boundaryDefault
        : step.batchBoundaryBefore;
    if (
      typeof boundaryDefault !== "boolean" ||
      typeof batchBoundaryBefore !== "boolean" ||
      (batchBoundaryBefore && type !== "DATA_RELEASE")
    ) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00081",
        "Application preparation batch boundary is invalid",
      );
    }
    let code = String(step.code || "");
    const phase = step.phase === undefined ? "BEFORE_PUBLICATION" : step.phase;
    if (
      !["BEFORE_PUBLICATION", "AFTER_PUBLICATION"].includes(phase) ||
      (type === "MEDIA_ASSET_MANIFEST" && phase !== "BEFORE_PUBLICATION") ||
      (type === "GOVERNED_PUBLICATIONS" && phase !== "AFTER_PUBLICATION")
    ) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00081",
        "Application preparation phase is invalid",
      );
    }
    if (
      step.operatorEnterpriseCode !== undefined &&
      (phase !== "AFTER_PUBLICATION" ||
        typeof step.operatorEnterpriseCode !== "string" ||
        !/^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/.test(step.operatorEnterpriseCode))
    ) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00081",
        "Application preparation operator scope is invalid",
      );
    }
    let dataType = String(
      step.dataType || (type === "MEDIA_ASSET_MANIFEST" ? "media" : ""),
    ).toLowerCase();
    let targetServer = String(step.targetServer || step.connectionName || "");
    let targetRuntimeRole = String(
      step.targetRuntimeRole ||
        step.runtimeRole ||
        (type === "MEDIA_ASSET_MANIFEST" ? "WCMS_STAGED" : ""),
    );
    let manifestPath = String(step.manifestPath || "");
    let manifestModule = step.manifestModule
      ? String(step.manifestModule)
      : undefined;
    if (
      !/^[A-Za-z][A-Za-z0-9._-]{0,127}:[A-Za-z][A-Za-z0-9_-]{0,127}$/.test(
        code,
      ) ||
      !["init", "core", "sample", "media"].includes(dataType) ||
      !/^[A-Za-z][A-Za-z0-9_-]{0,127}$/.test(targetServer) ||
      !/^[A-Z][A-Z0-9_]{1,63}$/.test(targetRuntimeRole) ||
      (type === "MEDIA_ASSET_MANIFEST" &&
        (!manifestPath ||
          (manifestModule &&
            (!/^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(manifestModule) ||
              manifestModule !== code.split(":")[0])) ||
          path.isAbsolute(manifestPath) ||
          manifestPath.split(/[\\/]+/).includes("..")))
    ) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00081",
        "Application preparation step configuration is invalid",
      );
    }
    let normalized = {
      order: Number(step.order || index + 1),
      batchBoundaryBefore,
      type: type,
      phase,
      operatorEnterpriseCode: step.operatorEnterpriseCode,
      code: code,
      kind: String(step.kind || "DATA_RELEASE"),
      label: String(step.label || ""),
      required: step.required !== false,
      trigger: String(
        step.trigger || (step.required === false ? "USER" : "ACTIVATION"),
      ),
      dataType: dataType,
      targetServer: targetServer,
      targetRuntimeRole: targetRuntimeRole,
      manifestPath: type === "MEDIA_ASSET_MANIFEST" ? manifestPath : undefined,
      manifestModule:
        type === "MEDIA_ASSET_MANIFEST" ? manifestModule : undefined,
      publicationPlan:
        type === "GOVERNED_PUBLICATIONS"
          ? structuredClone(step.publicationPlan)
          : undefined,
      folderCode: step.folderCode ? String(step.folderCode) : undefined,
      businessPurpose: step.businessPurpose
        ? String(step.businessPurpose)
        : undefined,
    };
    normalized.classification = this.dataPackageClassification(normalized);
    return normalized;
  },
  /** Validates a bounded single-stage selection; configured scope restricts dispatch and never grants owner permission. */
  afterPublicationSelection: function (profile, request) {
    const steps = this.preparationSteps(profile).filter(
      (step) => step.phase === "AFTER_PUBLICATION" && step.required !== false,
    );
    const code = request.applicationInitialization?.afterPublicationStepCode;
    const scoped = steps.some(
      (step) => step.operatorEnterpriseCode !== undefined,
    );
    if (!scoped && code === undefined) return undefined;
    if (
      !scoped ||
      steps.length > 256 ||
      new Set(steps.map((step) => step.code)).size !== steps.length ||
      steps.some((step) => !step.operatorEnterpriseCode) ||
      (code !== undefined &&
        (typeof code !== "string" ||
          !/^[A-Za-z][A-Za-z0-9._-]{0,127}:[A-Za-z][A-Za-z0-9_-]{0,127}$/.test(
            code,
          ) ||
          !steps.some((step) => step.code === code)))
    ) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00081",
        "Application after-publication selection is invalid",
      );
    }
    if (
      code !== undefined &&
      !this.isPreparationOperator(
        steps.find((step) => step.code === code),
        request,
      )
    ) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00082",
        "The selected stage requires its signed human operator",
      );
    }
    return { steps, code };
  },
  /** Limits narrow Commerce route groups to selected signed-operator AFTER stages; existing runtime administrators retain their independent authority. */
  assertInitiationScope: function (selection, request) {
    const groups = request.authData?.userGroups || [];
    if (!Array.isArray(groups))
      throw new CLASSES.NodicsError(
        "ERR_BOF_00082",
        "Authenticated setup groups are unavailable",
      );
    if (!groups.length) return;
    const security = SERVICE.DefaultSecuredRequestPipelineService;
    if (typeof security?.getEffectiveUserGroupCodes !== "function")
      throw new CLASSES.NodicsError(
        "ERR_BOF_00082",
        "Authenticated setup groups are unavailable",
      );
    const effective = security.getEffectiveUserGroupCodes(groups);
    if (!Array.isArray(effective))
      throw new CLASSES.NodicsError(
        "ERR_BOF_00082",
        "Authenticated setup groups are unavailable",
      );
    if (effective.includes("runtimeConfigAdminUserGroup")) return;
    if (
      effective.some((group) =>
        [
          "commerceSetupPublisherUserGroup",
          "commerceCouponIssuerUserGroup",
        ].includes(group),
      ) &&
      (!selection?.code ||
        !this.isPreparationOperator(
          selection.steps.find((step) => step.code === selection.code),
          request,
        ))
    )
      throw new CLASSES.NodicsError(
        "ERR_BOF_00082",
        "Commerce setup requires one selected signed operator stage",
      );
  },
  /** Checks original access-token tenant/enterprise aliases without creating Profile identity, scopes or permission. */
  isPreparationOperator: function (step, request) {
    const auth = request.authData || {},
      headers = request.httpRequest?.headers || {};
    const enterprise = step.operatorEnterpriseCode;
    if (
      !enterprise ||
      auth.principalType !== "human" ||
      auth.tokenType !== "access" ||
      auth.isSystem ||
      !(auth.principalId || auth.loginId || auth.code) ||
      !auth.tenant ||
      request.tenant !== auth.tenant ||
      (auth.enterpriseCode || auth.entCode) !== enterprise ||
      [
        auth.enterpriseCode,
        auth.entCode,
        request.enterpriseCode,
        request.entCode,
        headers.enterpriseCode,
        headers["x-enterprise-code"],
      ].some((value) => value !== undefined && value !== enterprise) ||
      [
        auth.tenantCode,
        request.tenantCode,
        headers.tenant,
        headers["x-tenant-code"],
      ].some((value) => value !== undefined && value !== auth.tenant)
    )
      return false;
    const bearer = headers.authorization || headers.Authorization;
    return (
      typeof bearer === "string" &&
      bearer.length <= 65536 &&
      /^Bearer [A-Za-z0-9._~+/-]+=*$/i.test(bearer)
    );
  },
  /** Keeps required stages visible without querying another operator's owners or exposing retained source plans. */
  pendingAfterPublicationSteps: function (selection, request) {
    return selection.steps.map((step) => ({
      ...step,
      publicationPlan: undefined,
      status: this.isPreparationOperator(step, request)
        ? "DEFERRED"
        : "AUTHORITY_PENDING",
    }));
  },
  /** Classifies setup packages for readiness and operator guidance without becoming an import authority. */
  dataPackageClassification: function (step) {
    if (!step) return "DATA_RELEASE";
    if (step.type === "MEDIA_ASSET_MANIFEST") return "MEDIA_ASSET_MANIFEST";
    if (step.kind === "CONTENT_PACK") return "DOCUMENTATION_CONTENT_PACK";
    let code = String(step.code || "");
    let dataType = String(step.dataType || "").toLowerCase();
    let trigger = String(step.trigger || "").toUpperCase();
    if (dataType === "init" && (/^nodics[.:]/.test(code) || /^cms:/.test(code)))
      return "FRAMEWORK_BASELINE";
    if (dataType === "core") return "MODULE_BASELINE";
    if (dataType === "sample" && trigger === "USER") return "SAMPLE_DEMO";
    if (dataType === "sample") return "ACCELERATOR_BASELINE";
    if (dataType === "config") return "RUNTIME_CONFIG";
    if (trigger === "PROJECT") return "PROJECT_OVERRIDE";
    return "DATA_RELEASE";
  },
  /** Returns normalized functional capabilities required before an application can be considered ready. */
  requiredFunctionalModules: function (profile) {
    let presentation = (profile && profile.presentation) || {};
    let rawModules = [].concat(
      (profile && profile.requiredFunctionalModules) || [],
      presentation.requiredFunctionalModules || [],
    );
    return rawModules
      .map((item, index) => {
        let source = typeof item === "string" ? { code: item } : item || {};
        let code = String(source.code || source.functionalModule || "");
        if (!/^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(code)) {
          throw new CLASSES.NodicsError(
            "ERR_BOF_00081",
            "Application required functional module is invalid",
          );
        }
        return {
          order: Number(source.order || index + 1),
          type: "FUNCTIONAL_MODULE",
          code: code,
          kind: String(source.kind || "Required capability"),
          label: String(source.label || this.businessCapabilityLabel(code)),
          required: source.required !== false,
          trigger: String(source.trigger || "PROJECT_REGISTRATION"),
          dataType: "capability",
          targetServer: String(source.targetServer || "platform"),
          targetRuntimeRole: String(source.targetRuntimeRole || "PLATFORM"),
        };
      })
      .filter((item) => item.required !== false);
  },
  /** Creates a business-facing label from a canonical functional module identity. */
  businessCapabilityLabel: function (functionalModule) {
    return (
      String(functionalModule || "")
        .replace(/^nodics\./, "")
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .replace(/[._-]+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/\b\w/g, (value) => value.toUpperCase()) + " capability"
    );
  },
  /** Resolves the customer project identity used by the functional-module registry. */
  projectCode: function (request) {
    let query =
      (request &&
        (request.query ||
          (request.httpRequest && request.httpRequest.query))) ||
      {};
    let configured =
      (CONFIG.get("backofficeApplicationInitialization") || {}).projectCode ||
      (request && request.project) ||
      query.project ||
      process.env.NODICS_PROJECT_CODE ||
      (typeof NODICS !== "undefined" &&
        NODICS.getEnvironmentName &&
        NODICS.getEnvironmentName());
    if (!configured)
      throw new CLASSES.NodicsError(
        "ERR_BOF_00081",
        "Application initialization project identity is unavailable",
      );
    return String(configured);
  },
  /** Projects required functional-module registration readiness into the application preparation contract. */
  functionalModulePreparationStatus: async function (profile, request) {
    let requirements = this.requiredFunctionalModules(profile);
    if (!requirements.length) return [];
    let catalogue = SERVICE.DefaultFunctionalModuleCatalogueService;
    if (!catalogue || typeof catalogue.getRecord !== "function") {
      return requirements.map((step) =>
        Object.assign({}, step, {
          status: "UNAVAILABLE",
          message:
            step.label +
            " cannot be checked because the module registry is unavailable.",
        }),
      );
    }
    let project = this.projectCode(request);
    let projected = [];
    for (let step of requirements) {
      try {
        let record = await catalogue.getRecord(project, step.code, request);
        let displayName = (record && record.displayName) || step.label;
        let status =
          !record || record.registrationState === "DEREGISTERED"
            ? "NOT_REGISTERED"
            : record.runtimeState !== "ACTIVE"
              ? "RUNTIME_OFFLINE"
              : record.registrationState !== "REGISTERED"
                ? "NOT_REGISTERED"
                : record.enabled !== true
                  ? "NOT_ACTIVE"
                  : "CURRENT";
        projected.push(
          Object.assign({}, step, {
            status: status,
            version: record && record.registeredVersion,
            description: String(displayName),
            runtimeState:
              record && record.runtimeState
                ? String(record.runtimeState)
                : undefined,
            registrationState:
              record && record.registrationState
                ? String(record.registrationState)
                : undefined,
            observedServers: this.safeObservedServers(
              record && record.observedServers,
            ),
            runtimeEvidence: this.functionalModuleRuntimeEvidence(record),
            message:
              status === "CURRENT"
                ? String(displayName) + " is registered and active."
                : status === "NOT_ACTIVE"
                  ? String(displayName) +
                    " is registered but not activated for this project."
                  : status === "RUNTIME_OFFLINE"
                    ? String(displayName) +
                      " is registered but no compatible runtime is active."
                    : String(displayName) +
                      " must be registered and activated in Module Registry before this application can go live.",
          }),
        );
      } catch (error) {
        projected.push(
          Object.assign({}, step, {
            status: "UNAVAILABLE",
            message:
              (error && error.message) || step.label + " cannot be checked.",
            runtimeEvidence: {
              source: "FUNCTIONAL_MODULE_CATALOGUE",
              status: "UNAVAILABLE",
              stale: true,
            },
          }),
        );
      }
    }
    return projected;
  },
  /** Returns bounded observed server identities without leaking registry internals. */
  safeObservedServers: function (servers) {
    return Array.from(
      new Set(
        []
          .concat(servers || [])
          .map((server) => String(server || "").trim())
          .filter(Boolean),
      ),
    ).sort();
  },
  /** Projects sanitized functional-module runtime evidence for readiness consumers. */
  functionalModuleRuntimeEvidence: function (record) {
    if (!record) {
      return {
        source: "FUNCTIONAL_MODULE_CATALOGUE",
        status: "NOT_REGISTERED",
        stale: true,
        observedServers: [],
      };
    }
    const observedServers = this.safeObservedServers(record.observedServers);
    return {
      source: "FUNCTIONAL_MODULE_CATALOGUE",
      status: record.runtimeState ? String(record.runtimeState) : "UNKNOWN",
      registrationState: record.registrationState
        ? String(record.registrationState)
        : undefined,
      enabled: record.enabled === true,
      stale: record.runtimeState !== "ACTIVE" || observedServers.length === 0,
      observedServers: observedServers,
    };
  },
  /** Executes the documented bounded module operation. */
  profile: function (code) {
    if (!/^[a-z][a-z0-9_-]{0,63}$/.test(String(code || ""))) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00080",
        "Application profile code is invalid",
      );
    }
    const configured = this.profileDeclarations()[code];
    let profile = configured && this.resolveProfile(configured, code);
    if (
      !profile ||
      profile.enabled === false ||
      !profile.owner ||
      !profile.applicationCode ||
      !profile.siteCode ||
      !profile.baselineCode ||
      !profile.target ||
      !profile.target.moduleName ||
      !profile.target.connectionName ||
      profile.target.connectionName === "default"
    ) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00081",
        "Application initialization profile is unavailable",
      );
    }
    return Object.assign({}, profile);
  },
  /**
   * Resolves omitted identity from the configured profile key and its explicitly selected immutable CMS baseline.
   * @param {Object} profile Already selected profile declaration.
   * @param {string} [key] Owning profile map key.
   * @returns {Object} Original declaration or a keyed copy.
   */
  resolveProfileIdentity: function (profile, key) {
    let resolved = profile;
    if (profile.code === undefined && typeof key === "string" && /^[a-z][a-z0-9_-]{0,63}$/.test(key))
      resolved = { ...resolved, code: key };
    if (profile.enabled === false) return resolved;
    if (profile.type === "DOCUMENTATION_BUNDLE") {
      const baselines = CONFIG.get("cms")?.publication?.baselines || {};
      const keyed = resolved.code === key && Object.hasOwn(baselines, key) ? baselines[key] : undefined;
      if (profile.baselineCode === undefined && keyed?.contentPackCode &&
          (profile.contentPackCode === undefined || keyed.contentPackCode === profile.contentPackCode)) {
        resolved = { ...resolved, baselineCode: key };
      }
      const baseline = Object.hasOwn(baselines, resolved.baselineCode) ? baselines[resolved.baselineCode] : undefined;
      if (profile.contentPackCode === undefined && baseline?.contentPackCode)
        resolved = { ...resolved, contentPackCode: baseline.contentPackCode };
      const selected = resolved.contentPackCode && baseline?.contentPackCode === resolved.contentPackCode;
      if (selected && (profile.owner === undefined || CONFIG.get("data")?.contentPacks?.packs?.[resolved.contentPackCode]?.sourceFromManifest)) {
        const importer = typeof SERVICE === "undefined" ? undefined : SERVICE.DefaultContentPackService;
        const owner = importer?.documentationBaselineOwner?.(baseline);
        if (!owner) return { ...resolved, enabled: false };
        if (profile.owner !== undefined && profile.owner !== owner)
          throw new CLASSES.NodicsError("ERR_BOF_00081", "Documentation profile and release owner disagree");
        resolved = { enabled: true, ...resolved, owner };
      }
      if (profile.siteCode === undefined && resolved.contentPackCode && baseline?.contentPackCode === resolved.contentPackCode) {
        const importer = typeof SERVICE === "undefined" ? undefined : SERVICE.DefaultContentPackService;
        const siteCode = importer?.documentationBaselineSite?.(baseline);
        if (siteCode !== undefined) resolved = { ...resolved, siteCode };
      }
      return resolved;
    }
    if (profile.siteCode !== undefined || profile.type !== "STOREFRONT_DOMAIN_BUNDLE")
      return resolved;
    const configured = CONFIG.get("cms")?.publication?.baselines?.[profile.baselineCode];
    const baseline = typeof SERVICE !== "undefined" && SERVICE.DefaultDataReleaseService?.stagedSampleBaseline
      ? SERVICE.DefaultDataReleaseService.stagedSampleBaseline(profile.baselineCode, configured) : configured;
    if (baseline?.dataType !== "sample" || !baseline.releaseCode || baseline.contentPackCode) return resolved;
    if (baseline.rootType === "site" && baseline.rootCode) return { ...resolved, siteCode: baseline.rootCode };
    try {
      const siteCode = SERVICE.DefaultDataReleaseService.resolveStagedSampleRecordCode(
        baseline.releaseCode, baseline.releaseVersion, "cms", "cmsSite",
      );
      if ((baseline.rootType && baseline.rootType !== "site") ||
          (baseline.rootCode && baseline.rootCode !== siteCode))
        throw new Error("Selected baseline root differs");
      return { ...resolved, siteCode };
    } catch (_) {
      throw new CLASSES.NodicsError("ERR_BOF_00081", "Application Sample baseline requires an exact unambiguous site");
    }
  },
  /** Resolves technical target defaults at consumption time so later deployment and node choices apply to earlier customer profiles. */
  resolveProfile: function (profile, key) {
    const configuration =
      CONFIG.get("backofficeApplicationInitialization") || {};
    const target = Object.assign(
      {},
      configuration.target || {},
      profile.target || {},
    );
    if (target.runtimeRole !== undefined || target.publication !== "STAGED") {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00081",
        "Application initialization requires STAGED publication, not a runtime role",
      );
    }
    if (target.moduleName && target.connectionName === undefined && typeof SERVICE !== "undefined") {
      const receiver = SERVICE.DefaultDeploymentModuleOwnershipService
        ?.functionalModuleReceiver?.(target.moduleName, target.publication);
      if (receiver) target.connectionName = receiver.connectionName;
    }
    const defaults = configuration.presentationDefaults || initializationDefaults.presentationDefaults;
    const recipe = profile.enabled !== false && profile.type === "STOREFRONT_DOMAIN_BUNDLE" &&
      typeof SERVICE !== "undefined"
      ? SERVICE.DefaultDataReleaseService?.applicationPreparationRecipe?.(profile.owner, key || profile.code,
        { declarationOnly: true }) : undefined;
    const { presentationTemplate = recipe?.presentationTemplate, ...effective } = this.resolveProfileIdentity(profile, key);
    if (effective.type === "DOCUMENTATION_BUNDLE" && effective.enabled === null) {
      const baseline = CONFIG.get("cms")?.publication?.baselines?.[effective.baselineCode];
      const selection = CONFIG.get("data")?.contentPacks;
      const pack = selection?.packs?.[effective.contentPackCode];
      const packEnabled = pack?.enabled === undefined ? selection?.defaults?.enabled : pack.enabled;
      effective.enabled = Boolean(
        effective.contentPackCode && pack && packEnabled !== false &&
        baseline?.contentPackCode === effective.contentPackCode &&
        baseline.rootCode === effective.siteCode &&
        target.moduleName && target.connectionName && target.connectionName !== "default",
      );
    }
    if (presentationTemplate !== undefined &&
        (typeof presentationTemplate !== "string" || !Object.hasOwn(defaults, presentationTemplate))) {
      throw new CLASSES.NodicsError("ERR_BOF_00081", "Application presentation template is unavailable");
    }
    const selected = defaults[profile.type === "DOCUMENTATION_BUNDLE" ? "documentation" : "project"] || {};
    const template = presentationTemplate === undefined ? {} : defaults[presentationTemplate];
    const documentation = effective.type === "DOCUMENTATION_BUNDLE" && effective.reader === true &&
      effective.enabled !== false && effective.presentation?.title === undefined && typeof SERVICE !== "undefined"
      ? SERVICE.DefaultContentPackService?.documentationBaselineReader?.(
        CONFIG.get("cms")?.publication?.baselines?.[effective.baselineCode], effective.owner) : undefined;
    const authored = { ...(documentation && { title: documentation.title }), ...recipe?.presentation, ...profile.presentation };
    if (recipe?.presentation?.visual && profile.presentation?.visual)
      authored.visual = { ...recipe.presentation.visual, ...profile.presentation.visual };
    if (recipe?.presentation && authored.title === undefined && typeof NODICS !== "undefined") {
      const title = NODICS.getRawModule?.(profile.owner)?.metaData?.nodics?.displayName;
      if (typeof title === "string" && title) authored.title = title;
    }
    const presentation = { ...selected, ...template, ...authored,
      activationPolicy: { ...(selected.activationPolicy || {}), ...(template.activationPolicy || {}),
        ...(authored.activationPolicy || {}) } };
    // Materialize default labels before the effective profile is signed or compared with a reviewed plan.
    if (Array.isArray(presentation.requiredFunctionalModules)) {
      presentation.requiredFunctionalModules = presentation.requiredFunctionalModules.map(item =>
        item?.code && item.label === undefined ? { ...item, label: this.businessCapabilityLabel(item.code) } : item);
    }
    return this.resolvePreparationProfile({ ...effective, target, presentation });
  },
  /**
   * Derives a selected block leaf's omitted runtime coordinates through nConfig.
   * Complete authored target pairs remain intentional overrides. An alias without
   * a role selects the uniquely declared deployment; missing/ambiguous metadata
   * refuses. Unselected blocks never require their optional peers at startup.
   * @param {Object} step Selected owner descriptor before release-default merging.
   * @returns {Object} Original complete descriptor or a derived copy.
   */
  resolvePreparationReleaseTarget: function (step) {
    if (!step || step.enabled === false || !step.targetServer || step.targetRuntimeRole !== undefined) return step;
    const context = configurationInitializer.getPropertyBindingContext(__filename);
    return { ...step,
      targetServer: context.readRuntimeProperty(step.targetServer, ["runtimeIdentity", "serverCode"]),
      targetRuntimeRole: context.readRuntimeProperty(step.targetServer, ["runtimeRole", "code"]),
    };
  },
  /** Reads only a named owner step for the selected recipe. Local overrides and denials take precedence. */
  preparationRelease: function (releases, code, lookup = {}) {
    if (typeof code !== "string" || !/^[A-Za-z][A-Za-z0-9._-]{0,127}:[A-Za-z][A-Za-z0-9_-]{0,127}$/.test(code))
      return undefined;
    const owner = code.split(":")[0];
    const entries = Object.hasOwn(releases, owner) ? releases[owner] : undefined;
    if (entries !== undefined) {
      if (!entries || Array.isArray(entries) || !Object.keys(entries).length) return undefined;
      if (Object.hasOwn(entries, code)) return entries[code];
    }
    if (lookup.cache?.has(code)) return lookup.cache.get(code);
    if (typeof SERVICE === "undefined" || typeof NODICS === "undefined" ||
        !NODICS.getRawModule?.(owner)) return undefined;
    lookup.placements ||= SERVICE.DefaultDeploymentModuleOwnershipService?.runtimeTopology?.() || [];
    if (!lookup.placements.some(peer => peer.modules.includes(owner) && !peer.remoteModules.includes(owner)))
      return undefined;
    lookup.context ||= configurationInitializer.getPropertyBindingContext(__filename);
    const value = lookup.context.readModuleProperty(owner,
      ["backofficeApplicationInitialization", "preparationReleases", owner, code], { optionalProperty: true });
    lookup.cache ||= new Map();
    lookup.cache.set(code, value);
    return value;
  },
  /**
   * Expands explicitly selected owner preparation blocks before release resolution.
   * Block codes are keyed configuration identities, never importable releases.
   * Unselected blocks are inert. The existing 256-step bound and cycle checks
   * refuse invalid composition without discovering or activating modules.
   * @param {Object[]} steps Ordered leaf descriptors and owner block selections.
   * @param {Object} releases Effective owner-qualified preparation releases.
   * @param {string[]} ancestry Selected block path used only for cycle detection.
   * @param {Object} lookup Request-local lookup of referenced owner descriptors.
   * @returns {Object[]} Ordered leaves, without mutating caller or owner values.
   */
  expandPreparationReleases: function (steps, releases, ancestry = [], lookup = {}) {
    const invalid = () => new CLASSES.NodicsError("ERR_BOF_00081",
      "Application preparation block selection is invalid");
    if (!Array.isArray(steps) || ancestry.length > 256) throw invalid();
    const expanded = [];
    for (const step of steps) {
      const code = step && step.code;
      const block = step?.useOwnerRelease === true ? this.preparationRelease(releases, code, lookup) : undefined;
      if (Array.isArray(block)) {
        if (!/^[A-Za-z][A-Za-z0-9._-]{0,127}:[A-Za-z][A-Za-z0-9_-]{0,127}$/.test(code) ||
            Object.keys(step).some(key => !["code", "useOwnerRelease", "enabled"].includes(key)) ||
            (step.enabled !== undefined && typeof step.enabled !== "boolean") ||
            ancestry.includes(code)) throw invalid();
        if (step.enabled === false) continue;
        expanded.push(...this.expandPreparationReleases(block, releases, [...ancestry, code], lookup));
      } else {
        expanded.push(ancestry.length ? this.resolvePreparationReleaseTarget(step) : step);
      }
      if (expanded.length > 256) throw invalid();
    }
    return expanded;
  },
  /** Resolves one opted-in release target from its declared source headers and deployment ownership. */
  resolveOwnedReleaseTarget: function (descriptor, ownerSelection = false) {
    const { targetAuthority, ...step } = descriptor;
    const omitted = ownerSelection && targetAuthority === undefined &&
      step.targetServer === undefined && step.targetRuntimeRole === undefined;
    if (!omitted && targetAuthority === undefined) return descriptor;
    if (step.enabled === false) return step;
    if (step.targetServer !== undefined) return this.resolvePreparationReleaseTarget(step);
    const match = /^([A-Za-z][A-Za-z0-9._-]{0,127}):([A-Za-z][A-Za-z0-9_-]{0,127})$/.exec(step.code);
    const publication = targetAuthority?.publication;
    if (!match || (!omitted && (!["STAGED", "ONLINE", "OPERATIONAL"].includes(publication) ||
        Object.keys(targetAuthority).length !== 1)) || typeof SERVICE === "undefined" || typeof NODICS === "undefined" ||
        !NODICS.getRawModule?.(match[1])) return undefined;
    const importer = SERVICE.DefaultDataReleaseService;
    if (!importer) return undefined;
    const release = importer.discoverPrerequisite({ moduleName: match[1], sectionCode: match[2] }, step.dataType);
    if (release.releaseCode !== step.code || release.invalidManifest) return undefined;
    if (release.installer) {
      const receiver = importer.releaseInstallerReceiver(release, publication);
      if (!receiver || (step.targetRuntimeRole !== undefined && step.targetRuntimeRole !== receiver.runtimeRole.code)) return undefined;
      return { ...step, targetServer: receiver.connectionName, targetRuntimeRole: receiver.runtimeRole.code };
    }
    const modules = [...new Set(importer.releaseDestinationTargets(release).map(target => target.moduleName))];
    const ownership = SERVICE.DefaultDeploymentModuleOwnershipService;
    let receiverPublication = publication;
    if (omitted) {
      const publications = new Set(modules.flatMap(name =>
        (ownership?.functionalModulePlacements?.(name) || []).map(owner => owner.publication)));
      if (publications.size !== 1) return undefined;
      [receiverPublication] = publications;
    }
    const receiver = ownership?.commonFunctionalModuleReceiver?.(modules, receiverPublication);
    if (!receiver) return undefined;
    const resolved = this.resolvePreparationReleaseTarget({ ...step, targetServer: receiver.server, targetRuntimeRole: undefined });
    if (step.targetRuntimeRole !== undefined && step.targetRuntimeRole !== resolved.targetRuntimeRole) return undefined;
    return resolved;
  },

  /** Resolves selected release descriptors before hashing the effective profile or normalizing its stages. */
  resolvePreparationProfile: function (profile) {
    const { preparationSelection, releaseSelections: configuredVariants, ...effective } = profile;
    const configuration = typeof CONFIG === "undefined" ? {} : CONFIG.get("backofficeApplicationInitialization") || {};
    const releases = configuration.preparationReleases || {};
    const lookup = {};
    const templates = configuration.preparationTemplates || {};
    const invalid = () => new CLASSES.NodicsError("ERR_BOF_00081",
      "Application preparation release selection is unavailable");
    const references = configuration.referencePreparation || {};
    if (preparationSelection !== undefined && typeof preparationSelection !== "string") throw invalid();
    const configuredReference = Object.hasOwn(references, preparationSelection)
      ? references[preparationSelection] : undefined;
    const materializeDataPackages = effective.dataPackages === undefined;
    const materializePrerequisites = !Object.hasOwn(configuredReference || {}, "prerequisites") &&
      !Object.hasOwn(effective.preparation || {}, "prerequisites");
    const recipe = profile.enabled !== false && profile.type === "STOREFRONT_DOMAIN_BUNDLE" &&
      (materializeDataPackages || preparationSelection !== undefined) && typeof SERVICE !== "undefined"
      ? SERVICE.DefaultDataReleaseService?.applicationPreparationRecipe?.(profile.owner, profile.code, {
        materializeDataPackages,
        materializePrerequisites,
        preparationSelection,
        getBindingContext: () => configurationInitializer.getPropertyBindingContext(__filename),
      })
      : undefined;
    if (recipe && materializeDataPackages) effective.dataPackages = recipe.dataPackages;
    let releaseSelections = configuredVariants;
    if (preparationSelection !== undefined) {
      const ownerReferences = recipe?.referencePreparation || {};
      const ownerReference = Object.hasOwn(ownerReferences, preparationSelection)
        ? ownerReferences[preparationSelection] : undefined;
      if (!configuredReference && !ownerReference) throw invalid();
      const selected = { ...ownerReference, ...configuredReference };
      releaseSelections = { ...ownerReference?.releaseSelections, ...configuredReference?.releaseSelections, ...configuredVariants };
      effective.preparation = { prerequisites: selected.prerequisites, ...effective.preparation };
    }
    if (releaseSelections !== undefined && ((!releaseSelections || Object.getPrototypeOf(releaseSelections) !== Object.prototype) ||
        Object.keys(releaseSelections).length > 256 || !Array.isArray(effective.dataPackages))) {
      throw invalid();
    }
    const pending = new Set(Object.keys(releaseSelections || {}));
    const resolve = (step, selectVariant) => {
      if (!step || typeof step !== "object") return step;
      const { useOwnerRelease, preparationTemplate, ...selection } = step;
      const { code } = selection;
      let descriptor = selection;
      if (preparationTemplate !== undefined) {
        if (useOwnerRelease === true || typeof preparationTemplate !== "string" ||
            !Object.hasOwn(templates, preparationTemplate)) throw invalid();
        descriptor = { ...templates[preparationTemplate], ...selection };
      }
      if (useOwnerRelease === true) {
        const release = this.preparationRelease(releases, code, lookup);
        if (!release || Object.getPrototypeOf(release) !== Object.prototype ||
            !/^[A-Za-z][A-Za-z0-9._-]{0,127}:[A-Za-z][A-Za-z0-9_-]{0,127}$/.test(code)) throw invalid();
        if (Object.hasOwn(release, "code")) {
          if (release.code !== code) throw invalid();
        } else if (typeof release.kind !== "string" || !release.kind.trim() ||
            typeof release.required !== "boolean" || !["USER", "ACTIVATION"].includes(release.trigger) ||
            (release.dataType !== undefined && (typeof release.dataType !== "string" || !release.dataType.trim()))) {
          throw invalid();
        }
        descriptor = { ...release, ...selection };
      }
      if (selectVariant && releaseSelections && Object.hasOwn(releaseSelections, code)) {
        const replacement = releaseSelections[code];
        if (!pending.delete(code) || typeof replacement !== "string" ||
            !replacement.includes(":") || replacement.split(":")[0] !== code.split(":")[0]) throw invalid();
        descriptor.code = replacement;
      }
      const websiteRelease = effective.type === "WEBSITE_BUNDLE" && typeof descriptor.code === "string" &&
        descriptor.code.startsWith(effective.owner + ":") && (!descriptor.type || descriptor.type === "DATA_RELEASE");
      if (descriptor.enabled !== false && (useOwnerRelease === true || websiteRelease)) {
        const importer = typeof SERVICE === "undefined" ? undefined : SERVICE.DefaultDataReleaseService;
        const metadata = importer?.preparationReleaseMetadata?.(descriptor.code);
        if (descriptor.dataType === undefined && !metadata) throw invalid();
        if (metadata) {
          if (descriptor.dataType !== undefined && descriptor.dataType !== metadata.dataType) throw invalid();
          descriptor = { ...descriptor, dataType: metadata.dataType };
          if (websiteRelease && !descriptor.targetAuthority && !descriptor.targetServer &&
              descriptor.targetRuntimeRole === undefined) {
            if (!metadata.destinationRole) throw invalid();
            descriptor.targetRuntimeRole = metadata.destinationRole;
          }
        }
      }
      if (selectVariant || (useOwnerRelease === true && descriptor.targetServer === undefined &&
          descriptor.targetRuntimeRole === undefined && descriptor.targetAuthority === undefined))
        return this.resolveOwnedReleaseTarget(descriptor, useOwnerRelease === true);
      return descriptor;
    };
    if (Array.isArray(effective.dataPackages)) {
      effective.dataPackages = this.expandPreparationReleases(effective.dataPackages, releases, [], lookup)
        .map(step => resolve(step, true));
      if (effective.dataPackages.some(step => step === undefined)) return undefined;
    }
    if (pending.size) throw invalid();
    if (effective.preparation) {
      effective.preparation = { ...effective.preparation };
      for (const section of ["steps", "prerequisites"]) {
        const steps = effective.preparation[section];
        if (section === "prerequisites" && Array.isArray(steps) && steps.length > 256) {
          throw new CLASSES.NodicsError("ERR_BOF_00081",
            "Application preparation prerequisites must be a bounded step list");
        }
        if (Array.isArray(steps)) {
          const selected = this.expandPreparationReleases(steps, releases, [], lookup).map(step => resolve(step, false));
          if (selected.some(step => step === undefined)) return undefined;
          effective.preparation[section] = selected;
        }
      }
    }
    return effective;
  },
  /** Requires a human principal for initiation while allowing authenticated status reads. */
  /** Executes the documented bounded module operation. */
  human: function (request) {
    let auth = (request && request.authData) || {};
    let principal = String(auth.principalId || auth.loginId || auth.code || "");
    if (!principal || auth.tokenType === "service") {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00082",
        "An authenticated human administrator is required",
      );
    }
    return principal;
  },
  /** Converts target runtime exceptions into a user-safe application setup message. */
  targetFailureMessage: function (targetCode, targetMessage) {
    if (targetCode === "ERR_RTR_00004")
      return "Readiness checks are temporarily rate limited. Wait before refreshing status; no import or publication retry has been authorized.";
    if (
      /CMS_BASELINE_RELEASE_INVALID|INVALID_RELEASE/i.test(targetCode) ||
      /invalid release|release qualification|release is unavailable/i.test(
        targetMessage,
      )
    ) {
      return "Application setup data is invalid or unavailable. Ask a developer to repair the configured baseline release before retrying.";
    }
    if (/already running|in progress/i.test(targetMessage)) {
      return targetMessage;
    }
    if (
      /ERR_SYS_|internal error|Failed due to some internal error/i.test(
        targetCode + " " + targetMessage,
      )
    ) {
      return "Application setup could not be completed by the target runtime. Ask an operator to check the target runtime logs before retrying.";
    }
    return "Application setup could not be completed by the target runtime. Ask an operator to check the target runtime logs before retrying.";
  },
  /** Preserves sanitized target-side diagnostics for operators without exposing request credentials. */
  targetDiagnostic: function (error, profile, request) {
    let source =
      error && (error.data || error.result || error.response || error);
    let targetCode = String(
      (source && (source.code || source.errorCode)) ||
        (error && error.code) ||
        "UNKNOWN_TARGET_ERROR",
    );
    let remoteResponse =
      (source && source.remoteResponse) || (error && error.remoteResponse);
    let targetMessage = String(
      (source && (source.remoteMessage || source.message)) ||
        (remoteResponse &&
          (remoteResponse.message ||
            remoteResponse.error ||
            remoteResponse.reason)) ||
        (error && (error.remoteMessage || error.message)) ||
        "Unknown target error",
    );
    let targetResponseCode =
      source && (source.responseCode || source.status)
        ? String(source.responseCode || source.status)
        : undefined;
    const runtimeInvocationDiagnostic = this.runtimeInvocationDiagnostic(
      error,
      {
        targetModule: profile.target.moduleName,
        targetConnection: profile.target.connectionName,
        targetRuntimeRole: profile.target.publication,
      },
    );
    const diagnostic = {
      code: "ERR_BOF_00085",
      targetCode: targetCode,
      targetResponseCode: targetResponseCode,
      profileCode: profile.code,
      baselineCode: profile.baselineCode,
      targetModule: profile.target.moduleName,
      targetConnection: profile.target.connectionName,
      targetRuntimeRole: profile.target.publication,
      phase: runtimeInvocationDiagnostic && runtimeInvocationDiagnostic.phase,
      failureCode:
        runtimeInvocationDiagnostic && runtimeInvocationDiagnostic.failureCode,
      correlationId: request && (request.correlationId || request.requestId),
    };
    // Error serialization can omit metadata; log only bounded scalar routing facts separately.
    const safeDiagnostic = Object.fromEntries(
      Object.entries(diagnostic).filter(
        ([, value]) =>
          ["string", "number"].includes(typeof value) &&
          /^[A-Za-z0-9_.:-]{1,192}$/.test(String(value)),
      ),
    );
    if (this.LOG && typeof this.LOG.warn === "function") {
      this.LOG.warn(
        "Application initialization target invocation failed",
        safeDiagnostic,
      );
    }
    return new CLASSES.NodicsError({
      code: "ERR_BOF_00085",
      message: this.targetFailureMessage(targetCode, targetMessage),
      metadata: {
        targetCode: targetCode,
        targetMessage: targetMessage,
        targetResponseCode: targetResponseCode,
        profileCode: profile.code,
        baselineCode: profile.baselineCode,
        targetModuleName: profile.target.moduleName,
        runtimeInvocationDiagnostic: runtimeInvocationDiagnostic,
      },
      causes: remoteResponse ? [remoteResponse] : undefined,
    });
  },
  /** Extracts a client-safe runtime invocation diagnostic from a framework error. */
  runtimeInvocationDiagnostic: function (error, fallback) {
    let source =
      (error && error.metadata && error.metadata.runtimeInvocationDiagnostic) ||
      (error &&
        error.contexts &&
        error.contexts
          .map((context) => context && context.runtimeInvocationDiagnostic)
          .find(Boolean)) ||
      undefined;
    if (!source && !fallback) return undefined;
    return CLASSES.NodicsError.cleanContext(
      Object.assign({}, fallback || {}, source || {}),
    );
  },
  /** Resolves declared deployment aliases without treating a connection name as server authority. */
  applicationTargetBinding: function (connectionName, moduleName) {
    const context =
      configurationInitializer.getPropertyBindingContext(__filename);
    const aliases = SERVICE.DefaultDeploymentModuleOwnershipService?.peerAliases?.(context) ??
      configurationInitializer.deriveDeploymentServerAliases(
        context,
        configurationInitializer.discoverDeploymentServers(context),
      );
    const matches = Object.keys(aliases).filter((server) =>
      aliases[server].includes(connectionName),
    );
    if (matches.length !== 1) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00081",
        "Application target connection requires one declared deployment server",
      );
    }
    const server = matches[0];
    if (connectionName !== server) {
      const router = SERVICE.DefaultRouterService;
      const aliasUrl =
        router &&
        typeof router.prepareUrl === "function" &&
        router.prepareUrl({ moduleName, connectionName });
      const serverUrl =
        router &&
        typeof router.prepareUrl === "function" &&
        router.prepareUrl({ moduleName, connectionName: server });
      if (
        !router ||
        typeof router.prepareUrl !== "function" ||
        !aliasUrl ||
        !serverUrl ||
        aliasUrl !== serverUrl
      ) {
        throw new CLASSES.NodicsError(
          "ERR_BOF_00081",
          "Application target alias differs from its declared server endpoint",
        );
      }
    }
    const publication = context.readRuntimeProperty(server, [
      "runtimeRole",
      "publication",
    ]);
    if (!["OPERATIONAL", "STAGED", "ONLINE"].includes(publication)) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00081",
        "Application target requires a declared publication context",
      );
    }
    return {
      connectionName: server,
      targetAuthority: { server, publication },
    };
  },
  /** Binds a baseline operation only to the configured publication context. */
  applicationPublicationTargetBinding: function (target, moduleName) {
    const binding = this.applicationTargetBinding(
      target.connectionName,
      moduleName,
    );
    if (
      target.runtimeRole !== undefined ||
      target.publication !== "STAGED" ||
      binding.targetAuthority.publication !== target.publication
    ) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00081",
        "Application publication target context differs from its declared server",
      );
    }
    return binding;
  },
  /**
   * Invokes the selected nImport owner for governed validation or installation.
   * @param {string} mode Preflight or execute.
   * @param {Object} group Ordered preparation group with one selected runtime.
   * @param {Object} request Original authenticated human request.
   * @returns {Promise<Object>} Governed release result from the local or verified HTTPS owner.
   */
  invokeDataReleaseOperation: function (mode, group, request) {
    if (mode !== "preflight" && mode !== "execute") {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00081",
        "Application data release operation is invalid",
      );
    }
    const scoped = group.steps.filter(
      (step) => step.operatorEnterpriseCode !== undefined,
    );
    if (
      scoped.length &&
      (group.steps.length !== 1 ||
        !this.isPreparationOperator(scoped[0], request) ||
        (mode === "execute" &&
          request.applicationInitialization?.afterPublicationStepCode !==
            scoped[0].code))
    ) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00082",
        "Scoped preparation requires one selected signed operator stage",
      );
    }
    const suffix = mode === "preflight" ? "validate" : "install";
    const authorization = this.authorizationHeader(request, true);
    const configuredTimeout = (
      CONFIG.get("backofficeApplicationInitialization") || {}
    ).dataReleaseTimeoutMs;
    const timeoutMs = configuredTimeout === undefined
      ? initializationDefaults.dataReleaseTimeoutMs
      : configuredTimeout;
    if (
      !Number.isSafeInteger(timeoutMs) ||
      timeoutMs < 1000 ||
      timeoutMs > 600000
    ) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00081",
        "Application data release timeout is invalid",
      );
    }
    const dataType = group.dataType;
    const releaseRequest = {
      releaseCodes: group.steps.map((step) => step.code),
      expectedReleases: group.expectedReleases,
      ...(group.expectedChecksums && { expectedChecksums: group.expectedChecksums }),
      ...(mode === "execute" && request.applicationInitialization?.continuation === true
        ? { continuation: true, executionCode: group.executionCode }
        : {}),
    };
    const idempotencyKey = mode === "execute" ? group.idempotencyKey : undefined;
    return SERVICE.DefaultModuleService.invokeModule({
      moduleName: "import",
      serviceName: "DefaultDataReleaseService",
      operationName: "dispatchGovernedRelease",
      ...this.applicationTargetBinding(group.targetServer, "import"),
      tenant: request.tenant,
      request: {
        originalRequest: request,
        authorization,
        dataType,
        mode,
        releaseRequest,
        idempotencyKey,
      },
      methodName: "POST",
      apiName: "/" + dataType + "/" + suffix,
      requestBody: releaseRequest,
      timeoutMs,
      secureTransport: { required: true },
      followRedirects: false,
      maxAttempts: 1,
      idempotencyKey,
      header: { Authorization: authorization },
    }).then((response) => response && (response.data || response.result || response));
  },
  /** Batches adjacent compatible releases while honoring explicit owner-independent dependency boundaries. */
  preparationGroups: function (profile, request, steps) {
    let input = request.applicationInitialization || {};
    let correlationId =
      input.correlationId || request.correlationId || request.requestId;
    let groups = [];
    steps
      .map((step, index) => ({
        ...step,
        order: Number.isFinite(step.order) ? step.order : index + 1,
      }))
      .sort((left, right) => left.order - right.order)
      .filter((step) => step.required !== false && step.type === "DATA_RELEASE")
      .forEach((step) => {
        if (
          step.batchBoundaryBefore !== undefined &&
          typeof step.batchBoundaryBefore !== "boolean"
        ) {
          throw new CLASSES.NodicsError(
            "ERR_BOF_00081",
            "Application preparation batch boundary is invalid",
          );
        }
        let key = [
          step.targetServer,
          step.targetRuntimeRole,
          step.dataType,
        ].join(":");
        let group = groups[groups.length - 1];
        if (
          !group ||
          step.batchBoundaryBefore === true ||
          group.targetServer !== step.targetServer ||
          group.targetRuntimeRole !== step.targetRuntimeRole ||
          group.dataType !== step.dataType ||
          step.operatorEnterpriseCode !== undefined ||
          group.steps.some((item) => item.operatorEnterpriseCode !== undefined)
        ) {
          group = {
            targetServer: step.targetServer,
            targetRuntimeRole: step.targetRuntimeRole,
            dataType: step.dataType,
            steps: [],
            idempotencyKey:
              profile.code +
              ":prepare:" +
              key +
              ":" +
              (step.operatorEnterpriseCode !== undefined
                ? step.code + ":"
                : "") +
              String(
                correlationId ||
                  (request.authData && request.authData.principalId) ||
                  "operator",
              ),
          };
          groups.push(group);
        }
        group.steps.push(step);
      });
    // Separated batches for one runtime must not share an operation key.
    const counts = new Map();
    for (const group of groups)
      counts.set(
        group.idempotencyKey,
        (counts.get(group.idempotencyKey) || 0) + 1,
      );
    return groups.map((group) =>
      counts.get(group.idempotencyKey) > 1
        ? {
            ...group,
            idempotencyKey:
              group.idempotencyKey +
              ":" +
              crypto
                .createHash("sha256")
                .update(JSON.stringify(group.steps.map((step) => step.code)))
                .digest("hex"),
          }
        : group,
    );
  },
  /** Converts runtime preparation faults into business-facing setup guidance. */
  preparationFailureMessage: function (step, error, group) {
    if (error && error.code === "ERR_RTR_00004")
      return this.targetFailureMessage("ERR_RTR_00004", "");
    if (this.preparationValidationDenied(error)) {
      const count =
        group && Array.isArray(group.steps) ? group.steps.length : 1;
      return (
        "The selected setup group (" +
        count +
        " releases) is held by the import owner's prerequisite or release validation. This does not identify a failure in every member. Review releases individually in the import workbench; no failed import or runtime outage has been established."
      );
    }
    let rawMessage = String(
      (error && (error.remoteMessage || error.message)) || "",
    );
    let releaseCode = String(step.code || "configured setup data");
    let kind = String(step.kind || "Setup data");
    if (
      /ERR_IMP_00004|Requested data release is unavailable/i.test(rawMessage)
    ) {
      return (
        kind +
        " is not available for this application. Ask a developer to repair data release " +
        releaseCode +
        " or the application setup configuration."
      );
    }
    if (/manifest|contract version|release metadata/i.test(rawMessage)) {
      return (
        kind +
        " cannot be read from its module data manifest. Ask a developer to repair data release " +
        releaseCode +
        " before initializing this application."
      );
    }
    return (
      kind +
      " cannot be checked on " +
      String(step.targetServer || "the target runtime") +
      ". Refresh after the target runtime is ready, or ask a developer to review the application setup configuration."
    );
  },
  /** Recognizes only the import owner's typed validation refusal, never exception text or a caller marker. */
  preparationValidationDenied: function (error) {
    const remote = error && error.metadata && error.metadata.remoteHttpFailure;
    const code = remote ? remote.code : error && error.code;
    const status = remote
      ? remote.httpStatus
      : error && (error.status || error.responseCode);
    return (
      (code === "ERR_IMP_00003" && Number(status) === 400) ||
      (code === "ERR_IMP_00004" && Number(status) === 404)
    );
  },
  /** Summarizes blocked preparation without leaking target runtime exception text. */
  preparationBlockedMessage: function (preparation) {
    let steps = [].concat((preparation && preparation.steps) || []);
    let blockedStep = steps.find(
      (step) =>
        step.status !== "CURRENT" &&
        step.status !== "SOURCE_READY" &&
        step.status !== "OPTIONAL" &&
        step.message,
    );
    return (
      (blockedStep && blockedStep.message) ||
      "Application setup is blocked because required capabilities or setup data are not ready."
    );
  },
  /** Resolves a stable release identity for statuses that stop before the publication target. */
  blockedReleaseIdentity: function (profile, preparation) {
    let steps = [].concat((preparation && preparation.steps) || []);
    let releaseStep =
      steps.find(
        (step) => step.required !== false && step.type === "DATA_RELEASE",
      ) ||
      steps.find(
        (step) =>
          step.required !== false && step.type === "MEDIA_ASSET_MANIFEST",
      ) ||
      {};
    return {
      releaseCode: String(
        releaseStep.code ||
          (profile.contentPackCode &&
            "contentPack:" + profile.contentPackCode) ||
          profile.owner + ":" + profile.baselineCode,
      ),
      releaseVersion: String(
        releaseStep.version ||
          releaseStep.installedVersion ||
          profile.releaseVersion ||
          "pending setup",
      ),
    };
  },
  /** Projects a blocked application setup without invoking its final publication target. */
  blockedProjection: function (profile, preparation) {
    let releaseIdentity = this.blockedReleaseIdentity(profile, preparation);
    let projection = {
      readiness: "BLOCKED",
      releaseStatus: "PREPARATION_BLOCKED",
      preparation: preparation,
      publication: undefined,
    };
    return {
      profileCode: profile.code,
      type: profile.type,
      owner: profile.owner,
      applicationCode: profile.applicationCode,
      siteCode: profile.siteCode,
      profile: this.describe(profile, projection),
      allowedActions: [],
      readiness: "BLOCKED",
      releaseCode: releaseIdentity.releaseCode,
      releaseVersion: releaseIdentity.releaseVersion,
      releaseStatus: projection.releaseStatus,
      preparation: preparation,
      message: this.preparationBlockedMessage(preparation),
      capability: this.capabilityProjection(profile, projection),
    };
  },
  /** Returns the business capability group for one initialization profile. */
  capabilityGroup: function (profile) {
    let presentation = (profile && profile.presentation) || {};
    if (presentation.capabilityGroup)
      return String(presentation.capabilityGroup);
    if (profile.type === "DOCUMENTATION_BUNDLE") return "DOCUMENTATION_PACK";
    if (String(presentation.category || "").toLowerCase() === "customization")
      return "APPLICATION_CONTENT";
    if (
      /STOREFRONT|WEBSITE|APPLICATION|DOMAIN/i.test(String(profile.type || ""))
    )
      return "PROJECT_ACCELERATOR";
    return "APPLICATION_CONTENT";
  },
  /** Returns the business capability type for one initialization profile. */
  capabilityType: function (profile) {
    let presentation = (profile && profile.presentation) || {};
    if (presentation.capabilityType) return String(presentation.capabilityType);
    if (profile.type === "DOCUMENTATION_BUNDLE") return "DOCUMENTATION_PACK";
    if (
      /STOREFRONT|WEBSITE|APPLICATION|DOMAIN/i.test(String(profile.type || ""))
    )
      return "ACCELERATOR";
    return "APPLICATION";
  },
  /** Maps technical initialization facts to the shared business capability lifecycle. */
  capabilityBusinessStatus: function (projection) {
    if (!projection) return "NEEDS_ATTENTION";
    if (
      projection.mediaDependencies &&
      projection.mediaDependencies.qualified !== true
    )
      return "NEEDS_ATTENTION";
    if (
      projection.preparation &&
      !["CURRENT", "RUNNING"].includes(projection.preparation.status)
    )
      return "NEEDS_ATTENTION";
    if (projection.readiness === "RETIRED") return "RETIRED";
    if (
      projection.readiness === "READY" &&
      (!projection.publication || projection.publication.state !== "ONLINE")
    )
      return "NEEDS_ATTENTION";
    if (
      projection.readiness === "READY" &&
      projection.releaseStatus !== "UPDATE_AVAILABLE"
    )
      return "ONLINE";
    if (
      projection.readiness === "READY" &&
      projection.releaseStatus === "UPDATE_AVAILABLE"
    )
      return "NEEDS_ATTENTION";
    if (projection.readiness === "PUBLICATION_PENDING")
      return "APPROVAL_IN_PROGRESS";
    if (projection.readiness === "IMPORTED") return "APPROVAL_REQUIRED";
    if (projection.readiness === "IMPORTING") return "PREPARING";
    if (projection.readiness === "NOT_IMPORTED") return "NOT_PREPARED";
    if (projection.readiness === "ROLLED_BACK") return "PREPARED_STAGED";
    return "NEEDS_ATTENTION";
  },
  /** Identifies a prior required import that needs its owner before initial preparation can write. */
  failedBeforeImport: function (step) {
    return step.type === "DATA_RELEASE" && step.required !== false &&
      (step.phase || "BEFORE_PUBLICATION") === "BEFORE_PUBLICATION" && step.status === "FAILED";
  },
  /** Projects technical blockers into stable capability-level finding codes. */
  capabilityBlockers: function (projection) {
    let blockers = [];
    const media = projection && projection.mediaDependencies;
    if (media && media.qualified !== true) {
      const dependencies = [].concat(media.dependencies || []);
      for (const item of dependencies.length
        ? dependencies
        : [{ status: media.status }]) {
        if (item.qualified === true) continue;
        const blocker = {
          blockerCode:
            "MEDIA_DEPENDENCY_" + String(item.status || "UNAVAILABLE"),
          code: "MEDIA_DEPENDENCY_" + String(item.status || "UNAVAILABLE"),
          severity: "REPAIR_REQUIRED",
          owner: String(item.mediaCode || "media"),
          ownerType: "MEDIA",
          source: "MEDIA_PUBLICATION",
          message:
            media.message ||
            "Referenced Media is not qualified for Online delivery.",
          technicalStatus: item.status || "UNAVAILABLE",
          action: item.nextAction || "Review Media publication",
        };
        // Aggregate unavailability is not evidence for an individual Media asset.
        if (dependencies.length) {
          blocker.mediaDependency = item;
          blocker.repair =
            item.status === "VERSION_UNPINNED"
              ? {
                  available: true,
                  action: "INITIALIZE",
                  operation: "applicationInitialization.initiate",
                  label: "Review a fresh exact-version site publication",
                  requiresConfirmation: true,
                  automaticExecution: false,
                }
              : {
                  available: !!(
                    item.handoff && item.handoff.available === true
                  ),
                  action: "REVIEW_MEDIA_PUBLICATION",
                  operation: "media.createRetainedPublication",
                  label:
                    (item.handoff && item.handoff.label) ||
                    "Review exact-version Media publication",
                  route: item.handoff && item.handoff.route,
                  handoff: item.handoff,
                  requiresOwnerInspection: true,
                  requiresConfirmation: true,
                  automaticExecution: false,
                  publicationRequest: item.publicationRequest,
                };
        }
        blockers.push(blocker);
      }
    }
    let preparation = projection && projection.preparation;
    const steps = [].concat((preparation && preparation.steps) || []);
    const failedBefore = steps.some(this.failedBeforeImport);
    const open = (preparation?.executions || []).filter(item => item.status !== "COMPLETED");
    if (open.length === 1 && !failedBefore && preparation.status === "ACTION_REQUIRED") {
      const execution = open[0];
      const pending = execution.steps.find(item => ["RUNNING", "PENDING"].includes(item.status));
      const repair = this.capabilityRepairProjection("IMPORT_NOT_STARTED", {});
      blockers.push({
        blockerCode: "IMPORT_CHECKPOINT", code: "IMPORT_CHECKPOINT", severity: "REPAIR_REQUIRED",
        owner: pending?.releaseCode || execution.selectedReleaseCodes[0], ownerType: "IMPORT",
        targetServer: execution.targetServer, targetRuntimeRole: execution.targetRuntimeRole,
        source: "NIMPORT_RELEASE_EXECUTION", technicalStatus: execution.status,
        message: execution.nextAction, action: execution.nextAction,
        disabledReason: "The recorded preparation must finish before publication.",
        repair: { ...repair, label: execution.status === "READY" ? "Continue preparation" : "Check saved import result" },
      });
    }
    steps.forEach((step) => {
      if (step.status === "CURRENT" && step.pendingPrerequisite) {
        const repair = this.capabilityRepairProjection("IMPORT_NOT_STARTED", {});
        blockers.push({ blockerCode: "IMPORT_PREREQUISITE", code: "IMPORT_PREREQUISITE",
          owner: step.pendingPrerequisite, ownerType: "IMPORT", source: "NIMPORT_RELEASE_SELECTION",
          targetServer: step.targetServer, targetRuntimeRole: step.targetRuntimeRole, severity: "REPAIR_REQUIRED",
          message: "A required import dependency is still pending.", action: "Prepare the required data",
          disabledReason: "The import owner must confirm every prerequisite.",
          repair: { ...repair, available: !failedBefore && step.phase !== "AFTER_PUBLICATION" } });
        return;
      }
      if (["CURRENT", "SOURCE_READY", "OPTIONAL"].includes(step.status)) return;
      let code =
        step.type === "FUNCTIONAL_MODULE"
          ? step.status === "NOT_ACTIVE"
            ? "MODULE_INACTIVE"
            : step.status === "RUNTIME_OFFLINE"
              ? "RUNTIME_UNAVAILABLE"
              : "MISSING_DEPENDENCY"
          : step.type === "MEDIA_ASSET_MANIFEST"
            ? step.status === "FAILED"
              ? "MEDIA_MISSING"
              : "MEDIA_UNPUBLISHED"
            : step.status === "INVALID_RELEASE"
              ? "INVALID_MANIFEST"
              : step.status === "UPDATE_AVAILABLE"
                ? "VERSION_MISMATCH"
                : step.status === "RUNNING"
                  ? "IMPORT_IN_PROGRESS"
                  : step.status === "NOT_INSTALLED"
                    ? "IMPORT_NOT_STARTED"
                    : step.status === "FAILED"
                      ? "IMPORT_FAILED"
                      : step.status === "READINESS_RATE_LIMITED"
                        ? "READINESS_RATE_LIMITED"
                        : step.status === "VALIDATION_BLOCKED"
                          ? "READINESS_VALIDATION_BLOCKED"
                          : step.status === "AUTHORITY_PENDING"
                            ? "AUTHORITY_PENDING"
                            : step.status === "UNAVAILABLE"
                              ? "READINESS_UNAVAILABLE"
                              : "READINESS_UNKNOWN";
      let repair = this.capabilityRepairProjection(code, {
        owner: step.code,
        targetServer: step.targetServer,
        targetRuntimeRole: step.targetRuntimeRole,
        historyHandoff: step.historyHandoff,
      });
      if (failedBefore && step.phase !== "AFTER_PUBLICATION" &&
          repair.operation === "applicationInitialization.prepareCapability") {
        repair = { ...repair, available: false,
          unavailableReason: "Review the failed setup import before preparing other data." };
      }
      if (step.phase === "AFTER_PUBLICATION" &&
          repair.operation === "applicationInitialization.prepareCapability") {
        repair = {
          available: projection.publication?.state === "ONLINE" &&
            projection.allowedActions?.includes("INITIALIZE") === true,
          operation: "applicationInitialization.initiate",
          action: "INITIALIZE",
          label: "Continue setup",
          automaticExecution: false,
          requiresConfirmation: false,
        };
      }
      blockers.push({
        blockerCode: code,
        code: code,
        severity: this.capabilityBlockerSeverity(code, step.required, repair),
        owner: String(step.code || ""),
        ownerType: this.capabilityBlockerOwnerType(step),
        source: this.capabilityBlockerSource(step),
        message: String(
          step.message ||
            step.description ||
            step.kind ||
            "Capability preparation needs attention.",
        ),
        action: repair.operation === "applicationInitialization.initiate" ? repair.label : this.capabilityBlockerAction(code),
        disabledReason: this.capabilityBlockerDisabledReason(code, step),
        targetServer: step.targetServer ? String(step.targetServer) : undefined,
        targetRuntimeRole: step.targetRuntimeRole
          ? String(step.targetRuntimeRole)
          : undefined,
        technicalStatus: step.status ? String(step.status) : undefined,
        repair: repair,
        runtimeDiagnostic: step.runtimeDiagnostic,
        releaseReceipt: step.releaseReceipt,
        ownerBlocker: step.ownerBlocker,
      });
    });
    if (projection && projection.releaseStatus === "INVALID_RELEASE") {
      let repair = this.capabilityRepairProjection("INVALID_MANIFEST", {
        owner: projection.releaseCode,
      });
      blockers.push({
        blockerCode: "INVALID_MANIFEST",
        code: "INVALID_MANIFEST",
        severity: this.capabilityBlockerSeverity(
          "INVALID_MANIFEST",
          true,
          repair,
        ),
        owner: String(projection.releaseCode || ""),
        ownerType: "SOURCE_RELEASE",
        source: "RELEASE_MANIFEST",
        message:
          "The staged release manifest is invalid and must be repaired before publication.",
        action: "Repair release manifest",
        disabledReason:
          "The source release manifest must be repaired before Axis can install or publish it.",
        technicalStatus: "INVALID_RELEASE",
        repair: repair,
      });
    }
    if (
      projection &&
      projection.readiness === "READY" &&
      (!projection.publication || projection.publication.state !== "ONLINE")
    ) {
      let code = projection.publication
        ? "ONLINE_POINTER_STALE"
        : "PUBLICATION_RECEIPT_MISSING";
      let repair = this.capabilityRepairProjection(code, {
        owner: projection.releaseCode,
      });
      blockers.push({
        blockerCode: code,
        code: code,
        severity: this.capabilityBlockerSeverity(code, true, repair),
        owner: String(projection.releaseCode || ""),
        ownerType: "PUBLICATION",
        source: "ONLINE_PUBLICATION",
        message: projection.publication
          ? "The publication is marked ready, but the Online pointer is not confirmed."
          : "The publication is marked ready, but no publication receipt was returned.",
        action:
          code === "ONLINE_POINTER_STALE"
            ? "Refresh Online publication pointer"
            : "Reconcile publication receipt",
        disabledReason:
          "Publication evidence is incomplete; reconcile the Online pointer or receipt before treating this capability as Online.",
        technicalStatus:
          projection.publication && projection.publication.state
            ? String(projection.publication.state)
            : "MISSING_PUBLICATION",
        repair: repair,
      });
    }
    if (
      projection &&
      projection.publicationDiagnostic &&
      !["PUBLICATION_ONLINE", "PUBLICATION_APPROVAL_PENDING"].includes(
        projection.publicationDiagnostic.status,
      )
    ) {
      let diagnostic = projection.publicationDiagnostic;
      let repair = diagnostic.repair;
      blockers.push({
        blockerCode: diagnostic.status,
        code: diagnostic.status,
        severity:
          diagnostic.severity === "INFO"
            ? "INFO"
            : diagnostic.severity === "WAITING"
              ? "WARNING"
              : diagnostic.severity === "REPAIR_REQUIRED"
                ? "REPAIR_REQUIRED"
                : "BLOCKED",
        owner: String(
          diagnostic.publicationCode ||
            diagnostic.releaseCode ||
            projection.releaseCode ||
            "",
        ),
        ownerType: "PUBLICATION",
        source: "CMS_PUBLICATION",
        message: diagnostic.message,
        action: diagnostic.suggestedAction,
        disabledReason: diagnostic.disabledReason,
        technicalStatus: diagnostic.status,
        failureCode: diagnostic.failureCode,
        repair: repair,
        publicationDiagnostic: diagnostic,
      });
    }
    if (projection && projection.readiness === "PUBLICATION_PENDING") {
      let approvalDiagnostic = this.approvalWorkflowDiagnostic(projection);
      let publication = projection.publication || {};
      let code =
        approvalDiagnostic.status === "TASK_REFERENCE_MISSING"
          ? "APPROVAL_TASK_MISSING"
          : approvalDiagnostic.status === "TASK_ASSIGNEE_MISSING"
            ? "APPROVAL_TASK_ASSIGNEE_MISSING"
            : approvalDiagnostic.status === "TASK_NOT_ACTIONABLE"
              ? "APPROVAL_TASK_UNACTIONABLE"
              : "APPROVAL_IN_PROGRESS";
      let repair =
        code !== "APPROVAL_TASK_MISSING"
          ? this.capabilityRepairProjection("APPROVAL_IN_PROGRESS", {
              owner: publication.code || projection.releaseCode,
            })
          : this.capabilityRepairProjection("APPROVAL_TASK_MISSING", {
              owner: publication.code || projection.releaseCode,
            });
      blockers.push({
        blockerCode: code,
        code: code,
        severity: this.capabilityBlockerSeverity(
          code,
          !publication.workflowRef,
          repair,
        ),
        owner: String(publication.code || projection.releaseCode || ""),
        ownerType: "PROCESS_WORKFLOW",
        source: "PUBLICATION_APPROVAL",
        message: approvalDiagnostic.message,
        action: approvalDiagnostic.suggestedAction,
        disabledReason: approvalDiagnostic.disabledReason,
        technicalStatus: approvalDiagnostic.status,
        repair: repair,
        approvalDiagnostic: approvalDiagnostic,
      });
    }
    return blockers.sort(
      (left, right) =>
        Number(right.code === "IMPORT_FAILED") -
        Number(left.code === "IMPORT_FAILED"),
    );
  },
  /** Maps raw preparation source data to a stable repair severity. */
  capabilityBlockerSeverity: function (code, required, repair) {
    if (required === false || code === "APPROVAL_IN_PROGRESS") return "INFO";
    if (repair && repair.available === true) return "REPAIR_REQUIRED";
    if (["VERSION_MISMATCH", "IMPORT_IN_PROGRESS"].includes(code))
      return "WARNING";
    return "BLOCKED";
  },
  /** Classifies which authority owns the fix for one blocker. */
  capabilityBlockerOwnerType: function (step) {
    if (!step) return "UNKNOWN";
    if (step.type === "FUNCTIONAL_MODULE") return "MODULE_REGISTRY";
    if (step.type === "MEDIA_ASSET_MANIFEST") return "MEDIA_MODULE";
    if (step.type === "DATA_RELEASE") return "DATA_RELEASE";
    return "APPLICATION_PROFILE";
  },
  /** Classifies which readiness source produced one blocker. */
  capabilityBlockerSource: function (step) {
    if (!step) return "UNKNOWN";
    if (step.status === "AUTHORITY_PENDING") return "APPLICATION_PREPARATION";
    if (step.type === "FUNCTIONAL_MODULE") return "MODULE_REGISTRY";
    if (step.type === "MEDIA_ASSET_MANIFEST") return "MEDIA_MANIFEST";
    if (step.type === "DATA_RELEASE") return "IMPORT_PREFLIGHT";
    return "APPLICATION_PREPARATION";
  },
  /** Returns a concise disabled-action explanation for Axis buttons/tooltips. */
  capabilityBlockerDisabledReason: function (code, step) {
    let target = step && (step.targetServer || step.targetRuntimeRole);
    if (code === "AUTHORITY_PENDING")
      return (
        "An authorized human operator for " +
        String(step?.operatorEnterpriseCode || "the owning enterprise") +
        " must sign in to that enterprise and select its required setup stage. This session cannot execute foreign enterprise stages; refresh after the operator completes the work."
      );
    return (
      {
        MODULE_INACTIVE:
          "This capability depends on a module that is not registered and active.",
        RUNTIME_UNAVAILABLE:
          "No active runtime currently owns the required module route.",
        MISSING_DEPENDENCY:
          "A required framework or accelerator capability is not ready.",
        MEDIA_MISSING:
          "Required media references are missing from the owning media manifest.",
        MEDIA_UNPUBLISHED:
          "Required media assets must be prepared before publication.",
        INVALID_MANIFEST:
          "The source release manifest is invalid and cannot be installed.",
        VERSION_MISMATCH:
          "The staged data version does not match the expected release version.",
        IMPORT_IN_PROGRESS:
          "The import runtime is still processing this release.",
        IMPORT_NOT_STARTED: "Required setup data has not been installed yet.",
        READINESS_UNAVAILABLE:
          "The owning runtime could not verify readiness. Restore its prerequisites and refresh status; this is not evidence of a failed import.",
        READINESS_UNKNOWN:
          "The owning runtime did not return a recognized readiness status. Refresh status or ask an operator to inspect the owner response.",
        READINESS_RATE_LIMITED:
          "Readiness checks are temporarily rate limited. Wait before refreshing status.",
        READINESS_VALIDATION_BLOCKED:
          "The import owner refused the selected setup group's prerequisites or release validation. Resolve the owner gate before preparing data; this is not a runtime outage or failed import.",
        IMPORT_FAILED:
          "The target import preflight failed for " +
          String(target || "the configured runtime") +
          ".",
      }[code] || "Readiness is blocked by a capability dependency."
    );
  },
  /** Returns a guided recovery label for one blocker code. */
  capabilityBlockerAction: function (code) {
    return (
      {
        MODULE_INACTIVE: "Register and activate module",
        RUNTIME_UNAVAILABLE: "Start or repair target runtime",
        MISSING_DEPENDENCY: "Prepare required dependency",
        MEDIA_MISSING: "Repair media manifest",
        MEDIA_UNPUBLISHED: "Prepare media assets",
        INVALID_MANIFEST: "Repair release manifest",
        VERSION_MISMATCH: "Update staged release",
        IMPORT_IN_PROGRESS: "Refresh readiness",
        IMPORT_NOT_STARTED: "Prepare capability",
        IMPORT_FAILED: "Review import history",
        READINESS_UNAVAILABLE: "Refresh readiness",
        READINESS_UNKNOWN: "Refresh readiness",
        READINESS_RATE_LIMITED: "Wait and refresh readiness",
        READINESS_VALIDATION_BLOCKED: "Review setup prerequisites",
        AUTHORITY_PENDING:
          "Continue setup as the authorized enterprise operator",
      }[code] || "Review capability readiness"
    );
  },
  /** Returns client-safe repair metadata for a readiness blocker without inventing browser authority. */
  capabilityRepairProjection: function (code, context) {
    let owner = context && context.owner ? String(context.owner) : undefined;
    let targetServer =
      context && context.targetServer
        ? String(context.targetServer)
        : undefined;
    let targetRuntimeRole =
      context && context.targetRuntimeRole
        ? String(context.targetRuntimeRole)
        : undefined;
    let definitions = {
      AUTHORITY_PENDING: {
        available: false,
        label: "Review enterprise setup authority",
        action: "REVIEW_SETUP_AUTHORITY",
        idempotent: true,
        requiresConfirmation: false,
      },
      READINESS_VALIDATION_BLOCKED: {
        available: false,
        label: "Review setup prerequisites",
        action: "REVIEW_SETUP_PREREQUISITES",
        idempotent: true,
        requiresConfirmation: false,
      },
      READINESS_UNAVAILABLE: {
        available: true,
        label: "Refresh readiness",
        operation: "applicationInitialization.status",
        action: "REFRESH_READINESS",
        idempotent: true,
        requiresConfirmation: false,
      },
      READINESS_UNKNOWN: {
        available: true,
        label: "Refresh readiness",
        operation: "applicationInitialization.status",
        action: "REFRESH_READINESS",
        idempotent: true,
        requiresConfirmation: false,
      },
      READINESS_RATE_LIMITED: {
        available: true,
        label: "Wait and refresh readiness",
        operation: "applicationInitialization.status",
        action: "REFRESH_READINESS",
        idempotent: true,
        requiresConfirmation: false,
      },
      MODULE_INACTIVE: {
        available: false,
        label: "Activate module in Module Registry",
        operation: "moduleRegistry.activate",
        action: "ACTIVATE_REQUIRED_MODULE",
        idempotent: false,
        requiresConfirmation: true,
      },
      RUNTIME_UNAVAILABLE: {
        available: false,
        label: "Restore target runtime",
        operation: "runtimeTopology.restoreRuntime",
        action: "RESTORE_RUNTIME",
        idempotent: true,
        requiresConfirmation: true,
      },
      MISSING_DEPENDENCY: {
        available: false,
        label: "Prepare required dependency",
        operation: "moduleRegistry.prepareDependency",
        action: "PREPARE_DEPENDENCY",
        idempotent: true,
        requiresConfirmation: true,
      },
      MEDIA_MISSING: {
        available: true,
        label: "Rebuild media references",
        operation: "applicationInitialization.prepareCapability",
        action: "REBUILD_MEDIA_REFERENCES",
        idempotent: true,
        requiresConfirmation: false,
      },
      MEDIA_UNPUBLISHED: {
        available: true,
        label: "Prepare media assets",
        operation: "applicationInitialization.prepareCapability",
        action: "PREPARE_MEDIA_ASSETS",
        idempotent: true,
        requiresConfirmation: false,
      },
      INVALID_MANIFEST: {
        available: false,
        label: "Repair release manifest source",
        operation: "source.releaseManifest.repair",
        action: "REPAIR_RELEASE_MANIFEST_SOURCE",
        idempotent: false,
        requiresConfirmation: true,
      },
      VERSION_MISMATCH: {
        available: true,
        label: "Update staged release",
        operation: "applicationInitialization.prepareCapability",
        action: "UPDATE_STAGED_RELEASE",
        idempotent: true,
        requiresConfirmation: false,
      },
      IMPORT_IN_PROGRESS: {
        available: true,
        label: "Refresh readiness",
        operation: "applicationInitialization.status",
        action: "REFRESH_READINESS",
        idempotent: true,
        requiresConfirmation: false,
      },
      IMPORT_NOT_STARTED: {
        available: true,
        label: "Prepare capability",
        operation: "applicationInitialization.prepareCapability",
        action: "PREPARE_CAPABILITY",
        idempotent: true,
        requiresConfirmation: false,
      },
      IMPORT_FAILED: {
        available: !!(
          context &&
          context.historyHandoff &&
          context.historyHandoff.available === true
        ),
        label: "Review import history",
        action: "REVIEW_IMPORT_HISTORY",
        owner: "import",
        unavailableReason:
          "Review the owning runtime's import history; exact-runtime history navigation is not qualified by this setup contract.",
        idempotent: true,
        requiresConfirmation: false,
        route:
          context && context.historyHandoff && context.historyHandoff.route,
        handoff: context && context.historyHandoff,
      },
      APPROVAL_TASK_MISSING: {
        available: true,
        label: "Reconcile publication approval",
        operation: "applicationInitialization.reconcileApproval",
        action: "RECONCILE_APPROVAL_TASK",
        idempotent: true,
        requiresConfirmation: false,
      },
      APPROVAL_IN_PROGRESS: {
        available: false,
        label: "Review approval queue",
        operation: "process.reviewApprovalTask",
        action: "REVIEW_APPROVAL_TASK",
        idempotent: true,
        requiresConfirmation: false,
      },
      APPROVAL_TASK_ASSIGNEE_MISSING: {
        available: false,
        label: "Assign publication approval task",
        operation: "process.assignApprovalTask",
        action: "ASSIGN_APPROVAL_TASK",
        idempotent: true,
        requiresConfirmation: true,
      },
      APPROVAL_TASK_UNACTIONABLE: {
        available: false,
        label: "Review Process workflow state",
        operation: "process.reviewApprovalTask",
        action: "REVIEW_APPROVAL_TASK_STATE",
        idempotent: true,
        requiresConfirmation: false,
      },
      ONLINE_POINTER_STALE: {
        available: false,
        label: "Refresh Online publication pointer",
        operation: "publishing.refreshOnlinePointer",
        action: "REFRESH_ONLINE_POINTER",
        idempotent: true,
        requiresConfirmation: true,
      },
      PUBLICATION_RECEIPT_MISSING: {
        available: false,
        label: "Reconcile publication receipt",
        operation: "publishing.reconcileReceipt",
        action: "RECONCILE_PUBLICATION_RECEIPT",
        idempotent: true,
        requiresConfirmation: true,
      },
    };
    let repair = definitions[code];
    if (!repair) return undefined;
    return Object.assign({}, repair, {
      owner: owner,
      targetServer: targetServer,
      targetRuntimeRole: targetRuntimeRole,
      eligibility: repair.available
        ? repair.requiresConfirmation
          ? "MANUAL"
          : "AUTOMATIC"
        : "NOT_AVAILABLE",
      unavailableReason: repair.available
        ? undefined
        : "The owning module, source release, runtime, or workflow authority must perform this repair.",
    });
  },
  /** Projects current publication approval evidence without querying Process from the browser. */
  approvalWorkflowDiagnostic: function (projection) {
    let publication = (projection && projection.publication) || {};
    let ownerDiagnostic =
      publication.approvalDiagnostic ||
      (projection && projection.approvalDiagnostic);
    let workflowRef = publication.workflowRef
      ? String(publication.workflowRef)
      : undefined;
    let task =
      publication.approvalTask || publication.workflowTask || publication.task;
    if (ownerDiagnostic && ownerDiagnostic.status) {
      return Object.assign({}, ownerDiagnostic, {
        source: ownerDiagnostic.source || "PUBLICATION_APPROVAL",
        publicationCode:
          ownerDiagnostic.publicationCode ||
          (publication.code ? String(publication.code) : undefined),
        publicationState:
          ownerDiagnostic.publicationState ||
          (publication.state ? String(publication.state) : undefined),
        workflowRef: ownerDiagnostic.workflowRef || workflowRef,
        taskCode:
          ownerDiagnostic.taskCode ||
          (task && task.code ? String(task.code) : undefined),
        taskStatus:
          ownerDiagnostic.taskStatus ||
          (task && task.status ? String(task.status) : undefined),
        message:
          ownerDiagnostic.message ||
          "Publication approval diagnostic is unavailable.",
        suggestedAction:
          ownerDiagnostic.suggestedAction ||
          "Refresh publication approval readiness",
        disabledReason:
          ownerDiagnostic.disabledReason ||
          "Process approval evidence is unavailable.",
      });
    }
    let taskStatus = task && task.status ? String(task.status) : undefined;
    let assignee = task && task.assignee ? String(task.assignee) : undefined;
    let queue =
      task && (task.queue || task.candidateGroup || task.assignment)
        ? String(task.queue || task.candidateGroup || task.assignment)
        : undefined;
    let actionable = taskStatus
      ? ["OPEN", "CLAIMED", "ESCALATED"].includes(taskStatus)
      : undefined;
    let hasPublicationEvidence = Object.keys(publication).length > 0;
    let status =
      !projection || projection.readiness !== "PUBLICATION_PENDING"
        ? projection &&
          (projection.readiness === "READY" || publication.state === "ONLINE")
          ? "APPROVED"
          : "NOT_STARTED"
        : !hasPublicationEvidence
          ? "PUBLICATION_MISSING"
          : !workflowRef
            ? "TASK_REFERENCE_MISSING"
            : task && actionable === false
              ? "TASK_NOT_ACTIONABLE"
              : task && task.requiresAssignee === true && !assignee && !queue
                ? "TASK_ASSIGNEE_MISSING"
                : "WAITING_REVIEWER";
    let messages = {
      APPROVED: "Publication approval is complete.",
      NOT_STARTED: "Publication approval has not been requested yet.",
      PUBLICATION_MISSING:
        "Publication is pending approval, but publication evidence is unavailable.",
      TASK_REFERENCE_MISSING:
        "Publication is pending approval, but no workflow task reference is available.",
      TASK_ASSIGNEE_MISSING:
        "Publication approval task exists but has no assignee or review queue evidence.",
      TASK_NOT_ACTIONABLE:
        "Publication approval workflow reference exists, but the known task is not open for decision.",
      PROVIDER_UNAVAILABLE: "Process approval diagnostic is unavailable.",
      WAITING_REVIEWER: "Publication is waiting for reviewer decision.",
    };
    let actions = {
      APPROVED: "Monitor Online publication",
      NOT_STARTED: "Request publication approval",
      PUBLICATION_MISSING: "Reconcile publication approval",
      TASK_REFERENCE_MISSING: "Reconcile publication approval",
      TASK_ASSIGNEE_MISSING: "Assign approval task",
      TASK_NOT_ACTIONABLE: "Review Process workflow state",
      PROVIDER_UNAVAILABLE: "Check Process runtime connectivity",
      WAITING_REVIEWER: "Review approval queue",
    };
    let disabled = {
      APPROVED: "The governed Process approval has completed.",
      NOT_STARTED:
        "The staged publication must be submitted for governed approval before reviewers can decide.",
      PUBLICATION_MISSING:
        "The publication approval state is incomplete; reconcile approval before continuing.",
      TASK_REFERENCE_MISSING:
        "The publication has no actionable Process task reference; reconcile approval before continuing.",
      TASK_ASSIGNEE_MISSING:
        "The Process task needs assignee or queue evidence before Axis can present a decision path.",
      TASK_NOT_ACTIONABLE:
        "The Process task is not currently open, claimed, or escalated for decision.",
      PROVIDER_UNAVAILABLE:
        "Process approval evidence is unavailable; check runtime connectivity before deciding.",
      WAITING_REVIEWER:
        "The publication is waiting for a governed Process reviewer decision.",
    };
    return {
      source: "PUBLICATION_APPROVAL",
      status: status,
      publicationCode: publication.code ? String(publication.code) : undefined,
      publicationState: publication.state
        ? String(publication.state)
        : undefined,
      workflowRef: workflowRef,
      taskCode: task && task.code ? String(task.code) : undefined,
      taskStatus: taskStatus,
      assignee: assignee,
      queue: queue,
      message: messages[status],
      suggestedAction: actions[status],
      disabledReason: disabled[status],
    };
  },
  /** Builds a backend-owned dependency projection for Axis pages without exposing implementation internals. */
  capabilityDependencies: function (profile, projection) {
    let dependencies = [];
    let target = (profile && profile.target) || {};
    if (target.connectionName) {
      let server;
      try {
        server = this.applicationTargetBinding(
          target.connectionName,
          target.moduleName,
        ).connectionName;
      } catch (_) {
        // Unresolved aliases do not establish runtime authority.
      }
      const steps = [].concat(
        (projection &&
          projection.preparation &&
          projection.preparation.steps) ||
          [],
      );
      const answered =
        server &&
        ((projection && projection.publicationTargetResponded === true) ||
          steps.some(
            (step) =>
              [target.connectionName, server].includes(step.targetServer) &&
              ((step.type === "DATA_RELEASE" &&
                [
                  "CURRENT",
                  "SOURCE_READY",
                  "NOT_INSTALLED",
                  "UPDATE_AVAILABLE",
                  "DOWNGRADE_AVAILABLE",
                  "INVALID_RELEASE",
                  "RUNNING",
                  "FAILED",
                ].includes(step.status)) ||
                (step.type === "MEDIA_ASSET_MANIFEST" &&
                  step.status === "SOURCE_READY")),
          ));
      dependencies.push({
        kind: "RUNTIME",
        code: String(server || target.connectionName || "target"),
        label: "Publication target runtime",
        required: true,
        server: server,
        publication: target.publication,
        status: answered ? "AVAILABLE" : "UNKNOWN",
      });
    }
    [].concat((profile && profile.dataPackages) || []).forEach((pack) => {
      let step = this.dependencyStep(pack, projection);
      dependencies.push({
        kind:
          pack.type === "MEDIA_ASSET_MANIFEST"
            ? "MEDIA"
            : pack.type === "FUNCTIONAL_MODULE"
              ? "MODULE"
              : "DATA_RELEASE",
        code: String(pack.code),
        label: String(pack.kind || pack.code),
        required: pack.required !== false,
        trigger: pack.trigger ? String(pack.trigger) : undefined,
        dataType: pack.dataType ? String(pack.dataType) : undefined,
        classification:
          pack.classification || this.dataPackageClassification(pack),
        server: pack.targetServer ? String(pack.targetServer) : undefined,
        runtimeRole: pack.targetRuntimeRole
          ? String(pack.targetRuntimeRole)
          : undefined,
        status: this.dependencyStatus(pack, projection),
        evidence: this.dependencyEvidence(step),
      });
    });
    []
      .concat(
        (profile &&
          profile.presentation &&
          profile.presentation.requiredFunctionalModules) ||
          [],
      )
      .forEach((module) => {
        let dependency = { code: module.code, type: "FUNCTIONAL_MODULE" };
        let step = this.dependencyStep(dependency, projection);
        dependencies.push({
          kind: "MODULE",
          code: String(module.code),
          label: String(module.label || module.code),
          required: module.required !== false,
          classification: "FUNCTIONAL_MODULE",
          status: this.dependencyStatus(dependency, projection),
          evidence: this.dependencyEvidence(step),
        });
      });
    let approvalDiagnostic = this.approvalWorkflowDiagnostic(projection);
    dependencies.push({
      kind: "PROCESS",
      code: "publicationApproval",
      label: "Governed publication approval",
      required: true,
      status:
        approvalDiagnostic.status === "WAITING_REVIEWER"
          ? "PENDING"
          : approvalDiagnostic.status === "APPROVED"
            ? "CURRENT"
            : [
                  "TASK_REFERENCE_MISSING",
                  "TASK_ASSIGNEE_MISSING",
                  "TASK_NOT_ACTIONABLE",
                  "PUBLICATION_MISSING",
                ].includes(approvalDiagnostic.status)
              ? "UNAVAILABLE"
              : "NOT_STARTED",
      evidence: {
        approvalDiagnostic: approvalDiagnostic,
      },
    });
    dependencies.push({
      kind: "ONLINE_PUBLICATION",
      code: "onlinePointer",
      label: "Online publication pointer",
      required: true,
      status:
        projection &&
        projection.publication &&
        projection.publication.state === "ONLINE"
          ? "CURRENT"
          : "NOT_READY",
    });
    return dependencies;
  },
  /** Finds the preparation step backing one dependency projection. */
  dependencyStep: function (dependency, projection) {
    let steps = [].concat(
      (projection && projection.preparation && projection.preparation.steps) ||
        [],
    );
    return steps.find((item) => item.code === dependency.code);
  },
  /** Returns the current status for a declared dependency from the preparation projection. */
  dependencyStatus: function (dependency, projection) {
    let step = this.dependencyStep(dependency, projection);
    if (!step) return "UNKNOWN";
    if (["CURRENT", "SOURCE_READY", "OPTIONAL"].includes(step.status))
      return "CURRENT";
    if (["NOT_INSTALLED", "NOT_REGISTERED"].includes(step.status))
      return "NOT_STARTED";
    if (["UPDATE_AVAILABLE", "DOWNGRADE_AVAILABLE"].includes(step.status))
      return "VERSION_MISMATCH";
    if (["RUNNING", "IMPORTING"].includes(step.status)) return "IN_PROGRESS";
    if (["RUNTIME_OFFLINE", "UNAVAILABLE"].includes(step.status))
      return "UNAVAILABLE";
    return String(step.status || "UNKNOWN");
  },
  /** Projects sanitized evidence for dependency rows and graph nodes. */
  dependencyEvidence: function (step) {
    if (!step) return undefined;
    let evidence = {};
    if (step.runtimeState) evidence.runtimeState = String(step.runtimeState);
    if (step.registrationState)
      evidence.registrationState = String(step.registrationState);
    if (Array.isArray(step.observedServers)) {
      evidence.observedServers = this.safeObservedServers(step.observedServers);
    }
    if (step.targetServer) evidence.targetServer = String(step.targetServer);
    if (step.targetRuntimeRole)
      evidence.targetRuntimeRole = String(step.targetRuntimeRole);
    if (step.runtimeEvidence) evidence.runtimeEvidence = step.runtimeEvidence;
    if (step.runtimeDiagnostic)
      evidence.runtimeDiagnostic = step.runtimeDiagnostic;
    if (step.mediaEvidence) evidence.mediaEvidence = step.mediaEvidence;
    if (step.classification)
      evidence.classification = String(step.classification);
    if (step.trigger) evidence.trigger = String(step.trigger);
    if (step.dataType) evidence.dataType = String(step.dataType);
    return Object.keys(evidence).length ? evidence : undefined;
  },
  /** Builds a compact graph so UI pages can explain cross-runtime readiness order. */
  capabilityDependencyGraph: function (profile, projection) {
    let dependencies = this.capabilityDependencies(profile, projection);
    let capabilityCode = String(
      ((profile && profile.presentation) || {}).capabilityCode || profile.code,
    );
    let nodes = [
      {
        id: capabilityCode,
        kind: "CAPABILITY",
        label: String(
          ((profile && profile.presentation) || {}).title || profile.code,
        ),
      },
    ].concat(
      dependencies.map((dependency) => ({
        id: dependency.kind + ":" + dependency.code,
        kind: dependency.kind,
        label: dependency.label,
        status: dependency.status,
        evidence: dependency.evidence,
      })),
    );
    let edges = dependencies.map((dependency) => ({
      from: dependency.kind + ":" + dependency.code,
      to: capabilityCode,
      relationship: "REQUIRED_FOR",
    }));
    return { nodes: nodes, edges: edges };
  },
  /** Summarizes installation, approval, Online, runtime, and media state for business users. */
  capabilityPublicationSummary: function (projection, blockers) {
    let blockerCodes = new Set(blockers.map((blocker) => blocker.code));
    return {
      installed:
        projection &&
        projection.preparation &&
        projection.preparation.status === "CURRENT"
          ? "CURRENT"
          : projection && projection.preparation
            ? String(projection.preparation.status)
            : "UNKNOWN",
      staged:
        projection && projection.releaseStatus
          ? String(projection.releaseStatus)
          : "UNKNOWN",
      approval: this.approvalWorkflowDiagnostic(projection).status,
      online:
        projection &&
        projection.publication &&
        projection.publication.state === "ONLINE"
          ? "ONLINE"
          : blockerCodes.has("ONLINE_POINTER_STALE") ||
              blockerCodes.has("PUBLICATION_RECEIPT_MISSING")
            ? "NEEDS_REPAIR"
            : "NOT_ONLINE",
      runtime: blockers.some(
        (blocker) => blocker.code === "RUNTIME_UNAVAILABLE",
      )
        ? "UNAVAILABLE"
        : blockers.some((blocker) => blocker.runtimeDiagnostic)
          ? "NEEDS_ATTENTION"
          : "AVAILABLE",
      media:
        projection && projection.mediaDependencies
          ? projection.mediaDependencies.qualified === true
            ? projection.mediaDependencies.status === "NOT_REQUIRED"
              ? "NOT_REQUIRED"
              : "READY"
            : String(projection.mediaDependencies.status || "UNAVAILABLE")
          : blockerCodes.has("MEDIA_MISSING") ||
              blockerCodes.has("MEDIA_UNPUBLISHED")
            ? "NEEDS_REPAIR"
            : []
                  .concat(
                    (projection &&
                      projection.preparation &&
                      projection.preparation.steps) ||
                      [],
                  )
                  .some(
                    (step) =>
                      step.type === "MEDIA_ASSET_MANIFEST" &&
                      step.required !== false,
                  )
              ? "UNKNOWN"
              : "NOT_REQUIRED",
    };
  },
  /** Builds the shared business capability readiness projection consumed by Axis pages. */
  capabilityProjection: function (profile, projection) {
    let presentation = (profile && profile.presentation) || {};
    let blockers = this.capabilityBlockers(projection);
    let businessStatus = this.capabilityBusinessStatus(projection);
    let blockingAction = blockers.find((item) =>
      ["BLOCKED", "REPAIR_REQUIRED"].includes(item.severity),
    );
    let evaluatedAt = new Date().toISOString();
    return {
      subject: {
        type: "APPLICATION_CAPABILITY",
        code: String(presentation.capabilityCode || profile.code),
        owner: String(profile.owner),
        applicationCode: String(profile.applicationCode),
        siteCode: String(profile.siteCode),
      },
      status: businessStatus,
      capabilityCode: String(presentation.capabilityCode || profile.code),
      displayName: String(presentation.title || profile.code),
      owningModule: String(profile.owner),
      capabilityType: this.capabilityType(profile),
      group: this.capabilityGroup(profile),
      businessStatus: businessStatus,
      technicalStatus: String(
        (projection && projection.readiness) || "UNKNOWN",
      ),
      releaseStatus:
        projection && projection.releaseStatus
          ? String(projection.releaseStatus)
          : undefined,
      lastEvaluatedAt: evaluatedAt,
      source: "backoffice.applicationInitialization",
      stale: false,
      dependencies: this.capabilityDependencies(profile, projection),
      dependencyGraph:
        (projection && projection.publicationDependencyGraph) ||
        this.capabilityDependencyGraph(profile, projection),
      blockers: blockers,
      repairActions: blockers.map((blocker) => blocker.repair).filter(Boolean),
      publicationSummary: this.capabilityPublicationSummary(
        projection,
        blockers,
      ),
      publicationDiagnostic: projection && projection.publicationDiagnostic,
      mediaDependencies: projection && projection.mediaDependencies,
      approvalDiagnostic: this.approvalWorkflowDiagnostic(projection),
      disabledReason: blockingAction
        ? blockingAction.disabledReason || blockingAction.message
        : undefined,
      nextAction:
        blockingAction?.action ||
        blockers[0]?.action ||
        (businessStatus === "ONLINE"
          ? "Monitor Online readiness"
          : "Prepare capability"),
    };
  },
  /** Projects only bounded owner receipt fields, never record payloads or source paths. */
  preparationReleaseReceipt: function (release) {
    const receipt = {};
    for (const key of [
      "releaseCode",
      "status",
      "version",
      "checksum",
      "installedVersion",
      "lastRunId",
      "importRun",
    ]) {
      const value = release && release[key];
      if (
        ["string", "number"].includes(typeof value) &&
        /^[A-Za-z0-9_.:-]{1,192}$/.test(String(value))
      )
        receipt[key] = String(value);
    }
    return receipt;
  },
  /** Resolves an inert exact-runtime History handoff from the existing authorized registry owner. */
  importHistoryHandoff: async function (target, request) {
    const unavailable = {
      contractVersion: 1,
      owner: "import",
      action: "REVIEW_IMPORT_HISTORY",
      available: false,
      readOnly: true,
      automaticExecution: false,
      unavailableReason:
        "Authorized exact-runtime import history navigation is unavailable.",
    };
    const registry =
      typeof SERVICE !== "undefined" &&
      SERVICE.DefaultBackofficeRegistryService;
    if (
      !registry ||
      typeof registry.readNavigationRecoveryContext !== "function"
    )
      return unavailable;
    try {
      const context = await registry.readNavigationRecoveryContext(request);
      const environment = NODICS.getSelectedEnvironmentName();
      if (typeof environment !== "string" || !environment) return unavailable;
      const routes = context.navigation.filter(
        (item) =>
          item.id === "imports-exports" &&
          item.moduleName === "backoffice" &&
          ["UP", "DEGRADED"].includes(item.availability) &&
          (item.featureState === undefined || item.featureState === "ACTIVE"),
      );
      const instances = (context.modules.import || []).filter(
        (instance) =>
          instance.clientCallable === true &&
          typeof instance.endpoint === "string" &&
          instance.environment === environment &&
          instance.server === target.targetServer &&
          ["UP", "DEGRADED"].includes(instance.state),
      );
      if (routes.length !== 1 || instances.length !== 1) return unavailable;
      const route = routes[0].route;
      const instanceId = instances[0].instanceId;
      if (
        typeof route !== "string" ||
        !/^\/(?!\/)[A-Za-z0-9_/-]{1,510}$/.test(route) ||
        route.split("/").some((part) => part === "." || part === "..") ||
        typeof instanceId !== "string" ||
        !/^[A-Za-z0-9_.:-]{1,256}$/.test(instanceId)
      )
        return unavailable;
      const query = new URLSearchParams({
        area: "history",
        importInstance: instanceId,
      });
      return {
        contractVersion: 1,
        owner: "import",
        action: "REVIEW_IMPORT_HISTORY",
        available: true,
        readOnly: true,
        automaticExecution: false,
        route: route + "?" + query.toString(),
        importInstance: instanceId,
        targetServer: target.targetServer,
        targetRuntimeRole: target.targetRuntimeRole,
      };
    } catch (_) {
      return unavailable;
    }
  },
  /** Correlate additional steps only through the exact selection and immutable prerequisite pins returned by nImport. */
  matchesReleaseSelection: function (group, releases, selection) {
    const selected = group.steps.map(step => step.code).sort();
    const byCode = new Map(releases.map(release => [release.releaseCode, release]));
    if (byCode.size !== releases.length || !selected.every(code => byCode.has(code))) return false;
    if (selection === undefined) return byCode.size === selected.length;
    if (selection?.contractVersion !== 1 || !Array.isArray(selection.requestedReleaseCodes) ||
        selected.length !== selection.requestedReleaseCodes.length ||
        !selected.every((code, index) => selection.requestedReleaseCodes[index] === code) ||
        !Array.isArray(selection.prerequisites) || selection.prerequisites.length + selected.length !== releases.length ||
        new Set(selection.prerequisites.map(pin => pin?.releaseCode)).size !== selection.prerequisites.length) return false;
    return selection.prerequisites.every(pin => {
      const item = byCode.get(pin?.releaseCode);
      return item && !selected.includes(pin.releaseCode) && pin.dataType === group.dataType && item.dataType === pin.dataType &&
        item.moduleName === pin.moduleName && pin.releaseCode.startsWith(pin.moduleName + ":") &&
        item.version === pin.version && item.checksum === pin.checksum && /^[a-f0-9]{64}$/.test(pin.checksum);
    });
  },
  /** Synchronous install only echoes writes. Confirm any omitted current members through the same owner before advancing. */
  confirmedPreparationMembers: async function (group, result, request, phase) {
    const { releases, selection } = result;
    if (!Array.isArray(releases) || !releases.length || releases.some(item => item.status !== "CURRENT"))
      throw new Error("Unconfirmed installation");
    if (this.matchesReleaseSelection(group, releases, selection)) return releases;
    // Deferred groups require renewed CMS and Media qualification before another preflight.
    if (phase !== "BEFORE_PUBLICATION" || !Array.isArray(selection?.prerequisites) ||
        !selection.prerequisites.length || releases.length >= group.steps.length + selection.prerequisites.length ||
        new Set(releases.map(item => item.releaseCode)).size !== releases.length)
      throw new Error("Unconfirmed release selection");
    const read = await this.invokeDataReleaseOperation("preflight", group, request);
    const observed = read?.data || read;
    const current = observed?.releases;
    if (observed?.validation?.ready !== true || !Array.isArray(current) ||
        (observed.execution && observed.execution.status !== "COMPLETED") ||
        !this.matchesReleaseSelection(group, current, observed.selection) ||
        !this.matchesReleaseSelection(group, current, selection) ||
        current.some(item => item.status !== "CURRENT") ||
        releases.some(item => !current.some(member => member.releaseCode === item.releaseCode &&
          member.version === item.version && member.checksum === item.checksum)) ||
        group.steps.some(step => !current.some(member => member.releaseCode === step.code &&
          (step.status === "CURRENT" || releases.some(item => item.releaseCode === step.code)) &&
          member.version === group.expectedReleases[step.code] &&
          (!group.expectedChecksums?.[step.code] || member.checksum === group.expectedChecksums[step.code]))))
      throw new Error("Unconfirmed prerequisite receipt");
    return current;
  },
  /** Bind the owner-expanded plan to this exact selection without treating foreign prerequisite steps as selections. */
  preparationExecution: function (group, execution, releases) {
    const codes = group.steps.map(step => step.code);
    const steps = execution?.steps;
    if (!/^releaseExecution_[a-f0-9]{64}$/.test(execution?.code || "") ||
        (group.executionCode && execution.code !== group.executionCode) ||
        execution.dataType !== group.dataType || !["READY", "RUNNING", "UNCERTAIN", "COMPLETED"].includes(execution.status) ||
        !Array.isArray(steps) || !steps.length || execution.total !== steps.length ||
        !Array.isArray(execution.releaseCodes) || execution.releaseCodes.length !== steps.length ||
        new Set(execution.releaseCodes).size !== steps.length || !Array.isArray(releases) || releases.length !== steps.length ||
        !Number.isSafeInteger(execution.revision) || execution.revision < 1 || execution.automaticRetry !== false ||
        !/^[a-f0-9]{64}$/.test(execution.planHash || "") ||
        codes.some(code => !execution.releaseCodes.includes(code)) ||
        steps.some((step, index) => !step || step.releaseCode !== execution.releaseCodes[index] ||
          step.version !== execution.expectedReleases?.[step.releaseCode] ||
          !/^[a-f0-9]{64}$/.test(step.checksum || "") || !step.version ||
          !["PENDING", "RUNNING", "COMPLETED", "SKIPPED"].includes(step.status) ||
          releases[index]?.releaseCode !== step.releaseCode || releases[index].version !== step.version ||
          releases[index].checksum !== step.checksum ||
          (["COMPLETED", "SKIPPED"].includes(step.status) && releases[index].status !== "CURRENT")) ||
        execution.completed !== steps.filter(step => ["COMPLETED", "SKIPPED"].includes(step.status)).length ||
        (execution.status === "COMPLETED") !== (execution.completed === steps.length))
      throw new Error("Unconfirmed preparation execution");
    return {
      code: execution.code, planHash: execution.planHash, revision: execution.revision,
      status: execution.status, dataType: group.dataType, targetServer: group.targetServer,
      targetRuntimeRole: group.targetRuntimeRole, selectedReleaseCodes: codes,
      releaseCodes: execution.releaseCodes, expectedReleases: execution.expectedReleases,
      total: execution.total, completed: execution.completed, automaticRetry: false, nextAction: execution.nextAction,
      steps: steps.map(({ releaseCode, status, version, checksum }) => ({ releaseCode, status, version, checksum })),
    };
  },
  /** Matches only the original ordered selection on the same receiver, never a subset of an expanded plan. */
  matchesPreparationGroup: function (execution, group) {
    return execution.targetServer === group.targetServer && execution.targetRuntimeRole === group.targetRuntimeRole &&
      execution.dataType === group.dataType && Array.isArray(execution.selectedReleaseCodes) &&
      execution.selectedReleaseCodes.length === group.steps.length &&
      group.steps.every((step, i) => execution.selectedReleaseCodes[i] === step.code);
  },
  /** Reads one preparation phase without writes; invoke alone gates AFTER_PUBLICATION on fresh CMS/Media evidence. */
  preparationStatus: async function (
    profile,
    request,
    phase = "BEFORE_PUBLICATION",
    options = {},
  ) {
    if (
      phase === "BEFORE_PUBLICATION" &&
      options.sharedObservation !== false &&
      this.hasSetupObservation(profile)
    )
      return this.sharedPreparationObservation(profile, request);
    let steps = this.preparationSteps(profile).filter(
      (step) => (step.phase || "BEFORE_PUBLICATION") === phase,
    );
    let functionalModuleSteps =
      phase === "BEFORE_PUBLICATION"
        ? await this.functionalModulePreparationStatus(profile, request)
        : [];
    if (!steps.length && !functionalModuleSteps.length)
      return { status: "CURRENT", steps: [] };
    const executions = [];
    let projected = steps
      .filter(
        (step) =>
          step.required !== false &&
          step.operatorEnterpriseCode !== undefined &&
          !this.isPreparationOperator(step, request),
      )
      .map((step) => ({
        ...step,
        publicationPlan: undefined,
        status: "AUTHORITY_PENDING",
      }));
    steps = steps.filter(
      (step) =>
        step.operatorEnterpriseCode === undefined ||
        this.isPreparationOperator(step, request),
    );
    let groups = this.preparationGroups(profile, request, steps);
    for (let group of groups) {
      try {
        let result = await this.invokeDataReleaseOperation(
          "preflight",
          group,
          request,
        );
        let releases =
          (result && result.releases) ||
          (result && result.data && result.data.releases) ||
          [];
        let byCode = Object.fromEntries(
          releases.map((release) => [release.releaseCode, release]),
        );
        const evidence = (result && result.data) || result || {};
        const exact = this.matchesReleaseSelection(group, releases, evidence.selection);
        const prerequisites = exact ? (evidence.selection?.prerequisites || []).map(pin => byCode[pin.releaseCode]) : [];
        if (exact && evidence.execution) executions.push(this.preparationExecution(group, evidence.execution, releases));
        const contributionPlans = evidence.contributionPlans;
        const plans = Array.isArray(contributionPlans)
          ? contributionPlans.slice(0, releases.length)
          : [];
        const customReleases = releases.filter((release) => release.installer);
        const validationBlocked =
          // Older read-only responses may include the catalogue. Only selected rows diagnose readiness.
          // Claims, installer previews and expanded plans always require exact selection evidence.
          (!exact && (evidence.selection !== undefined || evidence.execution !== undefined || customReleases.length > 0 ||
            new Set(releases.map(item => item.releaseCode)).size !== releases.length)) ||
          prerequisites.some(item => !["CURRENT", "NOT_INSTALLED", "UPDATE_AVAILABLE"].includes(item.status)) ||
          evidence.validation?.ready === false ||
          (evidence.validation?.ready !== undefined &&
            typeof evidence.validation.ready !== "boolean") ||
          (contributionPlans !== undefined &&
            !Array.isArray(contributionPlans)) ||
          (Array.isArray(contributionPlans) &&
            contributionPlans.length > releases.length) ||
          plans.some(
            (plan) =>
              !plan ||
              plan.ready !== true ||
              !customReleases.some(release => release.releaseCode === plan.releaseCode),
          ) ||
          new Set(plans.map((plan) => plan && plan.releaseCode)).size !==
            plans.length ||
          customReleases.some(
            (release) =>
              evidence.validation?.ready !== true ||
              !plans.some(
                (plan) =>
                  plan.releaseCode === release.releaseCode &&
                  plan.ready === true,
              ),
          );
        group.steps.forEach((step) => {
          let release = byCode[step.code] || {};
          const plan = plans.find(
            (item) => item && item.releaseCode === step.code,
          );
          const ownerCode =
            plan && plan.ready === false && plan.blocker && plan.blocker.code;
          const ownerBlocker = validationBlocked
            ? {
                owner: step.code,
                code:
                  typeof ownerCode === "string" &&
                  /^ERR_[A-Z0-9_]{1,64}$/.test(ownerCode)
                    ? ownerCode
                    : "READINESS_VALIDATION_BLOCKED",
                message:
                  "Selected contribution prerequisites require owner review.",
              }
            : undefined;
          projected.push(
            Object.assign({}, step, {
              status: validationBlocked
                ? "VALIDATION_BLOCKED"
                : phase === "AFTER_PUBLICATION" &&
                    release.status === "SOURCE_READY"
                  ? "UNKNOWN"
                  : [
                        "CURRENT",
                        "SOURCE_READY",
                        "NOT_INSTALLED",
                        "UPDATE_AVAILABLE",
                        "DOWNGRADE_AVAILABLE",
                        "INVALID_RELEASE",
                        "RUNNING",
                        "FAILED",
                      ].includes(release.status)
                    ? release.status
                    : "UNKNOWN",
              ...(evidence.continuationSupported === true
                ? { continuationSupported: true }
                : {}),
              ...(!validationBlocked && prerequisites.some(item => item.status !== "CURRENT")
                ? { pendingPrerequisite: prerequisites.find(item => item.status !== "CURRENT").releaseCode } : {}),
              version: release.version,
              installedVersion: release.installedVersion,
              description: release.description,
              releaseReceipt: this.preparationReleaseReceipt(release),
              message: ownerBlocker && ownerBlocker.message,
              ownerBlocker,
            }),
          );
        });
      } catch (error) {
        group.steps.forEach((step) =>
          projected.push(
            Object.assign({}, step, {
              status:
                error && error.code === "ERR_RTR_00004"
                  ? "READINESS_RATE_LIMITED"
                  : this.preparationValidationDenied(error)
                    ? "VALIDATION_BLOCKED"
                    : "UNAVAILABLE",
              message: this.preparationFailureMessage(step, error, group),
              runtimeDiagnostic: this.preparationValidationDenied(error)
                ? undefined
                : this.runtimeInvocationDiagnostic(error, {
                    phase: "preparation",
                    targetServer: group.targetServer,
                    targetRuntimeRole: group.targetRuntimeRole,
                    targetModule: "import",
                    suggestedAction:
                      "Start the target import runtime or repair its runtime registration and service credential.",
                  }),
            }),
          ),
        );
      }
    }
    for (const step of steps.filter(
      (item) => item.required !== false && item.type === "MEDIA_ASSET_MANIFEST",
    )) {
      projected.push(await this.mediaPreparationStatus(step, request));
    }
    steps
      .filter((step) => step.required === false)
      .forEach((step) =>
        projected.push(
          Object.assign({}, step, {
            status: "OPTIONAL",
          }),
        ),
      );
    projected = projected.concat(functionalModuleSteps);
    for (const step of projected) {
      if (step.type === "DATA_RELEASE" && step.status === "FAILED")
        step.historyHandoff = await this.importHistoryHandoff(step, request);
    }
    return {
      status: executions.filter(item => item.status !== "COMPLETED").length > 1 || projected.some((step) =>
        (request.applicationInitialization?.continuation !== true && this.failedBeforeImport(step)) || [
          "INVALID_RELEASE",
          "DOWNGRADE_AVAILABLE",
          "UNAVAILABLE",
          "READINESS_RATE_LIMITED",
          "VALIDATION_BLOCKED",
          "UNKNOWN",
          "AUTHORITY_PENDING",
          "NOT_REGISTERED",
          "NOT_ACTIVE",
          "RUNTIME_OFFLINE",
        ].includes(step.status),
      )
        ? "BLOCKED"
        : projected.some((step) => step.status === "RUNNING")
          ? "RUNNING"
          : projected.some(item => item.pendingPrerequisite) || executions.some(execution => execution.status !== "COMPLETED")
            ? "ACTION_REQUIRED"
          : projected
                .filter((step) => step.required !== false)
                .every((step) =>
                  ["CURRENT", "SOURCE_READY"].includes(step.status),
                )
            ? "CURRENT"
            : "ACTION_REQUIRED",
      steps: projected.sort((left, right) => left.order - right.order),
      ...(executions.length ? { executions } : {}),
    };
  },
  /** Reads one fresh persisted CURRENT metadata aggregate; routine status never verifies bytes or publishes. */
  mediaPreparationStatus: async function (step, request) {
    try {
      const manifestPath = this.safeManifestPath(step);
      delete require.cache[require.resolve(manifestPath)];
      const assets = require(manifestPath);
      if (
        !Array.isArray(assets) ||
        assets.length === 0 ||
        assets.length > 100
      ) {
        return {
          ...step,
          status: "FAILED",
          description: "Media asset manifest is empty or unavailable",
        };
      }
      const descriptors = assets.map(
        (asset) => this.describeMediaAsset(step, asset, request).descriptor,
      );
      if (
        new Set(descriptors.map((asset) => asset.mediaCode)).size !==
        descriptors.length
      ) {
        throw new Error("Ambiguous Media manifest");
      }
      const startedAt = Date.now();
      const response = await SERVICE.DefaultModuleService.invokeModule({
        moduleName: "media",
        local: false,
        secureTransport: { required: true },
        followRedirects: false,
        tenant: request.tenant,
        ...this.applicationTargetBinding(step.targetServer, "media"),
        methodName: "POST",
        apiName: "/storage/readiness",
        maxAttempts: 1,
        header: {
          Authorization: this.authorizationHeader(request, true),
          tenant: request.tenant,
          "x-enterprise-code":
            request.enterpriseCode ||
            (request.authData && request.authData.entCode),
          Origin: this.operatorOrigin(request),
        },
        requestBody: { assets: descriptors },
      });
      const aggregate = response && response.data;
      const checkedAt = aggregate && Date.parse(aggregate.checkedAt);
      if (
        !aggregate ||
        typeof aggregate.checkedAt !== "string" ||
        aggregate.checkedAt.length > 64 ||
        aggregate.contractVersion !== 1 ||
        aggregate.owner !== "media" ||
        aggregate.evidenceKind !== "PERSISTED_CURRENT_METADATA" ||
        !Number.isFinite(checkedAt) ||
        checkedAt < startedAt - 1000 ||
        checkedAt > Date.now() + 1000 ||
        !Array.isArray(aggregate.items) ||
        aggregate.items.length !== descriptors.length
      ) {
        throw new Error("Unconfirmed Media aggregate");
      }
      const evidence = aggregate.items;
      const evidenceFields = [
        "mediaCode",
        "checksum",
        "versionId",
        "exists",
        "metadataMatched",
        "storedBytesVerified",
      ];
      evidence.forEach((item, index) => {
        const descriptor = descriptors[index];
        if (
          !item ||
          Object.keys(item).some((key) => !evidenceFields.includes(key)) ||
          item.mediaCode !== descriptor.mediaCode ||
          item.checksum !== descriptor.checksum ||
          typeof item.exists !== "boolean" ||
          typeof item.metadataMatched !== "boolean" ||
          item.storedBytesVerified !== false ||
          (item.versionId !== null &&
            (!Number.isSafeInteger(item.versionId) || item.versionId < 0)) ||
          (item.metadataMatched && (!item.exists || item.versionId === null))
        ) {
          throw new Error("Invalid Media aggregate");
        }
      });
      const current = evidence.every((item) => item.metadataMatched);
      return {
        ...step,
        status: current
          ? "SOURCE_READY"
          : evidence.some((item) => item.exists)
            ? "UPDATE_AVAILABLE"
            : "NOT_INSTALLED",
        version: String(assets.length),
        mediaEvidence: evidence,
        mediaEvidenceKind: aggregate.evidenceKind,
        mediaCheckedAt: aggregate.checkedAt,
        description: current
          ? "Persisted CURRENT media metadata matches the declared assets. Byte verification and Online approval remain separate operations."
          : "Declared media assets need governed Staged preparation.",
      };
    } catch (_) {
      return {
        ...step,
        status: "UNAVAILABLE",
        description:
          "Media preparation evidence is unavailable. Restore authorized Media inspection before continuing.",
      };
    }
  },
  /** Returns the configured project root used only for declared project-owned setup assets. */
  projectRoot: function () {
    let configured =
      (CONFIG.get("backofficeApplicationInitialization") || {}).projectRoot ||
      process.env.NODICS_PROJECT_ROOT ||
      process.cwd();
    return path.resolve(String(configured));
  },
  /** Resolves a manifest path without allowing profile data to escape the project root. */
  safeProjectPath: function (relativePath) {
    let root = this.projectRoot();
    let resolved = path.resolve(root, String(relativePath || ""));
    if (!resolved.startsWith(root + path.sep)) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00081",
        "Application preparation asset path is outside the project root",
      );
    }
    return resolved;
  },
  /** Resolves a declared module-owned manifest through the canonical module registry, preserving project-relative compatibility. */
  safeManifestPath: function (step) {
    if (!step.manifestModule) return this.safeProjectPath(step.manifestPath);
    const owner =
      typeof NODICS.getRawModule === "function" &&
      NODICS.getRawModule(step.manifestModule);
    const relativePath = String(step.manifestPath || "");
    if (
      !owner ||
      !owner.path ||
      !relativePath ||
      path.isAbsolute(relativePath) ||
      relativePath.split(/[\\/]+/).includes("..")
    ) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00081",
        "Application preparation manifest requires a declared module-relative source",
      );
    }
    const root = fs.realpathSync(owner.path);
    const resolved = fs.realpathSync(path.resolve(root, relativePath));
    if (
      !resolved.startsWith(root + path.sep) ||
      !fs.statSync(resolved).isFile()
    ) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00081",
        "Application preparation manifest escapes its owning module",
      );
    }
    return resolved;
  },
  /** Confines media payloads to the declared manifest's files directory, including symlink resolution. */
  safeManifestAssetPath: function (step, fileName) {
    const manifest = this.safeManifestPath(step);
    const root = fs.realpathSync(path.join(path.dirname(manifest), "files"));
    if (!root.startsWith(path.dirname(manifest) + path.sep))
      throw new CLASSES.NodicsError(
        "ERR_BOF_00085",
        "Application preparation media directory escapes its manifest directory",
      );
    const relativePath = String(fileName || "");
    if (
      !relativePath ||
      path.isAbsolute(relativePath) ||
      relativePath.split(/[\\/]+/).includes("..")
    )
      throw new CLASSES.NodicsError(
        "ERR_BOF_00085",
        "Application preparation media asset path is invalid",
      );
    const resolved = fs.realpathSync(path.resolve(root, relativePath));
    if (
      !resolved.startsWith(root + path.sep) ||
      !fs.statSync(resolved).isFile()
    )
      throw new CLASSES.NodicsError(
        "ERR_BOF_00085",
        "Application preparation media asset escapes its manifest directory",
      );
    return resolved;
  },
  /** Counts declared media assets without exposing local file paths to the browser. */
  mediaManifestAssetCount: function (step) {
    try {
      let manifestPath = this.safeManifestPath(step);
      delete require.cache[require.resolve(manifestPath)];
      let assets = require(manifestPath);
      return Array.isArray(assets) ? assets.length : 0;
    } catch (error) {
      return 0;
    }
  },
  /** Reads declared media identities from owner-scoped asset manifests for the governed Online release. */
  mediaManifestCodes: function (profile) {
    let codes = new Set();
    this.preparationSteps(profile)
      .filter(
        (step) =>
          step.type === "MEDIA_ASSET_MANIFEST" && step.required !== false,
      )
      .forEach((step) => {
        let manifestPath = this.safeManifestPath(step);
        delete require.cache[require.resolve(manifestPath)];
        let assets = require(manifestPath);
        if (!Array.isArray(assets)) return;
        assets.forEach((asset) => {
          let code = asset && (asset.mediaCode || asset.code);
          if (code) codes.add(String(code));
        });
      });
    return Array.from(codes).sort();
  },
  /** Returns a browser/request token when available so media-owned upload permissions stay human governed. */
  authorizationHeader: function (request, requireHuman = false) {
    let headers =
      (request && request.httpRequest && request.httpRequest.headers) || {};
    let authorization = headers.authorization || headers.Authorization;
    if (requireHuman) {
      this.human(request);
      if (
        typeof authorization !== "string" ||
        !/^Bearer\s+\S+$/i.test(authorization)
      ) {
        throw new CLASSES.NodicsError(
          "ERR_BOF_00082",
          "Operator bearer authorization is required for application data installation",
        );
      }
    }
    if (authorization) return authorization;
    let token = NODICS.getInternalAuthToken(request.tenant);
    if (!token)
      throw new CLASSES.NodicsError(
        "ERR_BOF_00083",
        "Application initialization service authentication is unavailable",
      );
    return "Bearer " + token;
  },
  /**
   * Returns the route-authenticated employee proof for the two service-owned CMS baseline approval commands.
   * @param {Object} request Original employee HTTP request validated by nRouter.
   * @returns {{loginId: string, authorization: string}} Bounded actor identity and original bearer for the fixed TLS peer.
   */
  cmsBaselineOperator: function (request) {
    const auth = request.authData || {};
    if (auth.tokenType !== "access" || auth.principalType !== "human" || auth.isSystem || auth.runtimeScope ||
        !auth.tenant || auth.tenant !== request.tenant || !auth.entCode ||
        typeof auth.loginId !== "string" || !/^[A-Za-z0-9][A-Za-z0-9@._:-]{0,255}$/.test(auth.loginId))
      throw new CLASSES.NodicsError("ERR_BOF_00082", "A signed employee is required for CMS approval");
    return { loginId: auth.loginId, authorization: this.authorizationHeader(request, true) };
  },
  /** Resolves the allowed operator origin used by governed server-side media preparation. */
  operatorOrigin: function (request) {
    let httpHeaders =
      (request && request.httpRequest && request.httpRequest.headers) || {};
    let requestHeaders = (request && request.headers) || {};
    let configured = (CONFIG.get("backofficeApplicationInitialization") || {})
      .operatorOrigin;
    let origin =
      httpHeaders.origin ||
      httpHeaders.Origin ||
      requestHeaders.origin ||
      requestHeaders.Origin ||
      (configured === undefined ? this.admittedAxisOrigin() : configured);
    if (typeof origin !== "string" || !origin)
      throw new CLASSES.NodicsError(
        "ERR_BOF_00083",
        "An explicit operator origin is required for governed media preparation",
      );
    let parsed;
    try {
      parsed = new URL(origin);
    } catch {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00083",
        "Operator origin is invalid",
      );
    }
    if (
      !["http:", "https:"].includes(parsed.protocol) ||
      parsed.origin !== origin ||
      parsed.username ||
      parsed.password
    )
      throw new CLASSES.NodicsError(
        "ERR_BOF_00083",
        "Operator origin must be an HTTP origin",
      );
    return parsed.origin;
  },
  /** Returns the existing Axis origin when nRouter admits it on this receiver. */
  admittedAxisOrigin: function () {
    const hardening = typeof SERVICE !== "undefined" && SERVICE.DefaultHttpHardeningService;
    const policy = hardening?.getPolicy?.();
    if (!policy?.enabled || !policy.cors?.enabled) return undefined;
    const origin = hardening.resolveCorsEndpointOrigins(policy.cors).get("axis");
    return origin && hardening.resolveAllowedOrigin(origin, policy.cors) ? origin : undefined;
  },

  /** Resolves a runtime registry owner into the module's HTTP base URL. */
  moduleBaseUrl: async function (serverCode, moduleName) {
    const resolver = SERVICE.DefaultBackofficeRegistryService;
    if (!resolver || typeof resolver.resolveRuntimeOwner !== "function") {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00081",
        "Application preparation runtime registry is unavailable",
      );
    }
    const binding = this.applicationTargetBinding(serverCode, moduleName);
    const owner = await resolver.resolveRuntimeOwner({
      moduleName,
      ...binding,
    });
    if (!owner || !owner.endpoint) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00081",
        "Application preparation target runtime is unavailable",
      );
    }
    const endpoint = owner.httpsEndpoint || owner.endpoint;
    SERVICE.DefaultModuleService.assertSecureTransport({
      uri: endpoint, secureTransport: { required: true }, followRedirects: false,
    });
    return String(endpoint).replace(
      new RegExp("/" + moduleName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$"),
      "",
    );
  },
  /** Pure confined source material for review; does not require or manufacture upload/human authority. */
  describeMediaAssetSource: function (step, asset) {
    let filePath = this.safeManifestAssetPath(step, asset.fileName);
    let buffer = fs.readFileSync(filePath);
    let form = new FormData();
    let extension = path.extname(String(asset.fileName || "")).toLowerCase();
    let mimeType =
      asset.mimeType ||
      (extension === ".jpg" || extension === ".jpeg"
        ? "image/jpeg"
        : extension === ".png"
          ? "image/png"
          : extension === ".webp"
            ? "image/webp"
            : extension === ".svg"
              ? "image/svg+xml"
              : "application/octet-stream");
    form.append(
      "file",
      new Blob([buffer], { type: mimeType }),
      String(asset.fileName),
    );
    form.append(
      "folderCode",
      String(asset.folderCode || step.folderCode || "cmsAssets"),
    );
    form.append("formatCode", String(asset.formatCode || "original"));
    form.append("mediaCode", String(asset.mediaCode || asset.code));
    form.append("name", String(asset.name || asset.mediaCode || asset.code));
    form.append(
      "description",
      String(asset.description || asset.name || asset.mediaCode || asset.code),
    );
    form.append("moduleName", "media");
    form.append("schemaName", "media");
    form.append(
      "businessPurpose",
      String(
        asset.businessPurpose || step.businessPurpose || "APPLICATION_CONTENT",
      ),
    );
    form.append("ownerType", String(asset.ownerType || "CMS_COMPONENT"));
    form.append(
      "ownerReference",
      String(
        asset.ownerCode ||
          asset.ownerReference ||
          asset.mediaCode ||
          asset.code,
      ),
    );
    const checksum = crypto.createHash("sha256").update(buffer).digest("hex");
    const descriptor = Object.fromEntries(
      Array.from(form.entries()).filter(([key]) => key !== "file"),
    );
    Object.assign(descriptor, {
      checksum,
      sizeBytes: buffer.length,
      mimeType,
      originalFileName: String(asset.fileName),
    });
    return { form, checksum, descriptor };
  },
  /** Keeps the original upload/human header guard separate from pure source review. */
  describeMediaAsset: function (step, asset, request) {
    const source = this.describeMediaAssetSource(step, asset);
    const headers = {
      Authorization: this.authorizationHeader(request, true),
      "x-enterprise-code":
        request.enterpriseCode ||
        (request.authData &&
          (request.authData.enterpriseCode || request.authData.entCode)) ||
        (request.headers &&
          (request.headers.enterpriseCode ||
            request.headers["x-enterprise-code"])) ||
        CONFIG.get("defaultEnterprise") ||
        "default",
      Origin: this.operatorOrigin(request),
    };
    return { ...source, headers };
  },
  /** Explicit preparation reads exact current bytes before upload reuse or CAS replacement. */
  inspectMediaAsset: async function (step, asset, request) {
    const { form, headers, checksum, descriptor } = this.describeMediaAsset(
      step,
      asset,
      request,
    );
    const baseUrl = await this.moduleBaseUrl(step.targetServer, "media");
    const inspectionResponse = await fetch(
      baseUrl + "/media/v0/storage/upload/inspect",
      {
        method: "POST",
        redirect: "error",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify(descriptor),
      },
    );
    const fail = (message) => {
      throw new CLASSES.NodicsError("ERR_BOF_00085", message);
    };
    const parse = async (response) => {
      if (!response.ok) {
        fail(
          "Application preparation media request failed: HTTP " +
            String(response.status),
        );
      }
      try {
        const reply = JSON.parse(await response.text());
        if (reply && !reply.error && reply.success !== false && reply.failed !== true &&
            reply.acknowledged !== false && reply.result === undefined &&
            (reply.errors === undefined || (Array.isArray(reply.errors) && !reply.errors.length)) &&
            (reply.code === undefined || reply.code === "SUC_MED_00004")) return reply.data;
        return fail("Application preparation Media acknowledgement is invalid");
      } catch (_) {
        return fail("Application preparation Media acknowledgement is invalid");
      }
    };
    const inspection = await parse(inspectionResponse);
    if (
      !inspection ||
      inspection.contractVersion !== 1 ||
      inspection.mediaCode !== descriptor.mediaCode ||
      typeof inspection.versioned !== "boolean" ||
      typeof inspection.exists !== "boolean" ||
      typeof inspection.unchanged !== "boolean" ||
      (inspection.exists &&
        inspection.versioned &&
        (!Number.isSafeInteger(inspection.versionId) ||
          inspection.versionId < 0)) ||
      (inspection.unchanged && (!inspection.exists || !inspection.versioned))
    ) {
      fail("Application preparation Media inspection is invalid");
    }
    return {
      inspection,
      descriptor,
      checksum,
      form,
      headers,
      baseUrl,
      parse,
      fail,
    };
  },
  /** Uploads one declared asset only when owner inspection cannot verify unchanged reuse. */
  uploadMediaAsset: async function (step, asset, request) {
    const {
      inspection,
      descriptor,
      checksum,
      form,
      headers,
      baseUrl,
      parse,
      fail,
    } = await this.inspectMediaAsset(step, asset, request);
    if (inspection.unchanged)
      return { mediaCode: descriptor.mediaCode, checksum };
    if (inspection.exists && inspection.versioned) {
      form.append("versionId", String(inspection.versionId));
    }
    const response = await fetch(baseUrl + "/media/v0/storage/upload", {
      method: "POST",
      redirect: "error",
      headers,
      body: form,
    });
    const saved = await parse(response);
    const expectedVersion = inspection.exists ? inspection.versionId + 1 : 0;
    if (
      !saved ||
      saved.code !== descriptor.mediaCode ||
      saved.checksumAlgorithm !== "sha256" ||
      saved.checksum !== checksum ||
      (inspection.versioned && saved.versionId !== expectedVersion)
    ) {
      fail("Application preparation Media upload was not acknowledged");
    }
    return {
      mediaCode: String(asset.mediaCode || asset.code),
      checksum,
    };
  },
  /** Reconciles profile-declared media manifests into the Staged media store before publication approval. */
  prepareMediaAssets: async function (profile, request) {
    let steps = this.preparationSteps(profile).filter(
      (step) => step.type === "MEDIA_ASSET_MANIFEST" && step.required !== false,
    );
    let uploaded = [];
    for (let step of steps) {
      let manifestPath = this.safeManifestPath(step);
      delete require.cache[require.resolve(manifestPath)];
      let assets = require(manifestPath);
      if (!Array.isArray(assets) || assets.length === 0) {
        throw new CLASSES.NodicsError(
          "ERR_BOF_00085",
          "Application preparation media manifest is empty",
        );
      }
      for (let asset of assets)
        uploaded.push(await this.uploadMediaAsset(step, asset, request));
    }
    return uploaded;
  },
  /** Uses existing nImport for one phase; deferred callers must first qualify CMS/Media and refresh authority afterward. */
  prepareApplication: async function (
    profile,
    request,
    currentPreparation,
    phase = "BEFORE_PUBLICATION",
  ) {
    let preparation =
      currentPreparation ||
      (await this.preparationStatus(profile, request, phase));
    if (preparation.status === "BLOCKED") {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00085",
        this.preparationBlockedMessage(preparation),
      );
    }
    const selection =
      phase === "AFTER_PUBLICATION"
        ? this.afterPublicationSelection(profile, request)
        : undefined;
    const continuation =
      request.applicationInitialization?.continuation === true;
    const open = (preparation.executions || []).filter(item => item.status !== "COMPLETED");
    if (!continuation && (open.length || preparation.steps.some(item => item.required !== false && item.status === "RUNNING")))
      return { ...preparation, status: "BLOCKED" };
    let groups = this.preparationGroups(profile, request, preparation.steps)
      .map((group) =>
        Object.assign({}, group, {
          steps: group.steps.filter((step) => {
            if (selection && step.code !== selection.code) return false;
            let current = preparation.steps.find(
              (item) =>
                item.code === step.code &&
                item.dataType === step.dataType &&
                item.targetRuntimeRole === step.targetRuntimeRole &&
                item.targetServer === step.targetServer,
            );
            return (
              current &&
              (continuation || current.pendingPrerequisite
                ? [
                    "CURRENT",
                    "NOT_INSTALLED",
                    "UPDATE_AVAILABLE",
                    "RUNNING",
                    "FAILED",
                  ]
                : ["NOT_INSTALLED", "UPDATE_AVAILABLE", "FAILED"]
              ).includes(current.status)
            );
          }),
        }),
      )
      .filter(
        (group) =>
          group.steps.length > 0 &&
          (!continuation ||
            group.steps.some((step) => step.status !== "CURRENT" || step.pendingPrerequisite) ||
            open.some(item => this.matchesPreparationGroup(item, group))),
      );
    if (
      continuation &&
      groups.some((group) =>
        group.steps.some((step) => step.continuationSupported !== true),
      )
    )
      throw new CLASSES.NodicsError(
        "ERR_BOF_00085",
        "The selected import runtime must support recorded preparation before continuing",
      );
    // Only one active group can own the next command. Never send an ordinary start for an unresolved attempt.
    let deferredGroups = [];
    const unresolved = groups.filter(group => group.steps.some(step =>
      step.status === "RUNNING" || this.failedBeforeImport(step)));
    if (open.length || unresolved.length) {
      const matches = open.length === 1 ? groups.filter(group => this.matchesPreparationGroup(open[0], group)) : [];
      if (!continuation || matches.length !== 1 || !/^releaseExecution_[a-f0-9]{64}$/.test(open[0].code) ||
          !["READY", "RUNNING", "UNCERTAIN"].includes(open[0].status) ||
          unresolved.some(group => group !== matches[0]) ||
          (open[0].status === "READY" && (groups[0] !== matches[0] || unresolved.length)))
        return { ...preparation, status: "BLOCKED" };
      matches[0].executionCode = open[0].code;
      // Reconciliation is inspection of a prior intent. No Media upload or other owner effect accompanies it.
      if (open[0].status !== "READY") {
        deferredGroups = groups.filter(group => group !== matches[0]);
        groups = [matches[0]];
      }
    }
    if (phase === "BEFORE_PUBLICATION" && (!open.length || open[0].status === "READY"))
      await this.prepareMediaAssets(profile, request);
    const groupReceipts = [];
    for (let group of groups) {
      const pins = {};
      group.expectedReleases = Object.fromEntries(
        group.steps
          .map((step) => {
            let current = preparation.steps.find(
              (item) =>
                item.code === step.code &&
                item.dataType === step.dataType &&
                item.targetRuntimeRole === step.targetRuntimeRole &&
                item.targetServer === step.targetServer,
            );
            if (/^[a-f0-9]{64}$/.test(current?.releaseReceipt?.checksum))
              pins[step.code] = current.releaseReceipt.checksum;
            return [step.code, current && current.version];
          })
          .filter((entry) => entry[1]),
      );
      if (Object.keys(pins).length) group.expectedChecksums = pins;
      const receipt = {
        targetServer: group.targetServer,
        targetRuntimeRole: group.targetRuntimeRole,
        dataType: group.dataType,
        releaseCodes: group.steps.map((step) => step.code),
      };
      try {
        const response = await this.invokeDataReleaseOperation(
          "execute",
          group,
          request,
        );
        const result =
          response?.data ||
          (Array.isArray(response?.releases) ? response : response?.result) ||
          {};
        const selected = new Set(receipt.releaseCodes);
        const members = continuation ? result.releases :
          await this.confirmedPreparationMembers(group, result, request, phase);
        if (!Array.isArray(members) || !this.matchesReleaseSelection(group, members, result.selection))
          throw new Error("Unconfirmed release selection");
        const releases = members.filter(release => selected.has(release.releaseCode))
          .map(release => this.preparationReleaseReceipt(release));
        const execution = continuation ? this.preparationExecution(group, result.execution, result.releases) : undefined;
        if (execution && open.length && (execution.planHash !== open[0].planHash || execution.revision < open[0].revision ||
            execution.completed < open[0].completed || open[0].steps.some((prior, index) =>
              prior.releaseCode !== execution.steps[index]?.releaseCode || prior.checksum !== execution.steps[index].checksum ||
              prior.version !== execution.steps[index].version ||
              (["COMPLETED", "SKIPPED"].includes(prior.status) && prior.status !== execution.steps[index].status))))
          throw new Error("Changed preparation receipt");
        const complete = releases.length === selected.size && new Set(releases.map(item => item.releaseCode)).size === selected.size &&
          releases.every(item => item.status === "CURRENT") && (!execution || execution.status === "COMPLETED");
        if (!complete && !execution) throw new Error("Unconfirmed preparation result");
        groupReceipts.push({
          ...receipt, ...(execution ? { execution } : {}),
          status: complete ? "COMPLETE" : execution.status === "UNCERTAIN" ? "UNCONFIRMED" : "IN_PROGRESS",
          releases,
        });
        if (continuation) {
          for (const pending of groups.slice(groups.indexOf(group) + 1).concat(deferredGroups))
            groupReceipts.push(this.pendingGroupReceipt(pending));
          break;
        }
      } catch (error) {
        const code = error && error.code;
        const failureCode =
          typeof code === "string" && /^ERR_[A-Z0-9_]{1,128}$/.test(code)
            ? code
            : "OWNER_OPERATION_FAILED";
        const refreshed =
          phase === "AFTER_PUBLICATION"
            ? {
                status: "BLOCKED",
                steps: preparation.steps.map((step) => ({
                  ...step,
                  status: "UNAVAILABLE",
                })),
              }
            : await this.preparationStatus(profile, request, phase).catch(
                () => ({
                  status: "BLOCKED",
                  steps: preparation.steps.map((step) => ({
                    ...step,
                    status: "UNAVAILABLE",
                  })),
                }),
              );
        const releases = refreshed.steps
          .filter(
            (step) =>
              step.targetServer === group.targetServer &&
              step.targetRuntimeRole === group.targetRuntimeRole &&
              step.dataType === group.dataType &&
              receipt.releaseCodes.includes(step.code),
          )
          .map(
            (step) =>
              step.releaseReceipt || {
                releaseCode: step.code,
                status: step.status,
              },
          );
        // Retain a typed synchronous rejection for deferred commands without inferring any write outcome for a lost reply.
        const confirmedFailure = releases.some(item => item.status === "FAILED") ||
          (phase === "AFTER_PUBLICATION" && !continuation && failureCode !== "OWNER_OPERATION_FAILED");
        groupReceipts.push({ ...receipt, status: confirmedFailure ? "FAILED" : "UNCONFIRMED", failureCode, releases });
        for (const pending of groups.slice(groups.indexOf(group) + 1).concat(deferredGroups)) {
          groupReceipts.push(this.pendingGroupReceipt(pending));
        }
        return {
          ...refreshed,
          ...(continuation ? { executions: this.mergePreparationExecutions(preparation.executions, refreshed.executions) } : {}),
          status: "BLOCKED",
          groupReceipts,
          operationFailure: {
            owner: "import",
            ...receipt,
            failureCode,
            message: confirmedFailure
              ? "Data preparation failed. Review the owning runtime's import receipt before attempting another preparation."
              : "The import result is unconfirmed. Check the original receipt before continuing.",
            automaticRetry: false,
            historyHandoff: refreshed.steps.find(
              (step) =>
                step.status === "FAILED" &&
                step.targetServer === group.targetServer &&
                step.targetRuntimeRole === group.targetRuntimeRole &&
                receipt.releaseCodes.includes(step.code),
            )?.historyHandoff,
          },
        };
      }
    }
    // The caller must recheck CMS/Media before another deferred owner preflight.
    const observed = phase === "AFTER_PUBLICATION" ? preparation : await this.preparationStatus(profile, request, phase);
    if (!continuation) return { ...observed, groupReceipts };
    const executions = this.mergePreparationExecutions(preparation.executions,
      groupReceipts.map(item => item.execution).filter(Boolean), observed.executions);
    return { ...observed, groupReceipts, executions,
      status: observed.status === "CURRENT" && executions.some(item => item.status !== "COMPLETED")
        ? "ACTION_REQUIRED" : observed.status };
  },
  /** Preserve previous owner groups within a command and prefer a newer receipt over a delayed reply. */
  mergePreparationExecutions: function (...observations) {
    const latest = new Map();
    for (const items of observations) {
      for (const item of items || []) {
        const existing = latest.get(item.code);
        if (!existing || item.revision > existing.revision) latest.set(item.code, item);
      }
    }
    return [...latest.values()];
  },
  /** A group never dispatched by this command has no fabricated installation receipt. */
  pendingGroupReceipt: function (group) {
    return { targetServer: group.targetServer, targetRuntimeRole: group.targetRuntimeRole, dataType: group.dataType,
      releaseCodes: group.steps.map(step => step.code), status: "NOT_ATTEMPTED", releases: [] };
  },
  /** Projects repair metadata for BackOffice-owned approval reconciliation. */
  approvalRepairProjection: function (operation, before, after) {
    if (operation !== "reconcileApproval") return undefined;
    let previousPublication = (before && before.publication) || {};
    let repairedPublication = (after && after.publication) || {};
    let previousDiagnostic = previousPublication.approvalDiagnostic || {};
    let repairedDiagnostic = repairedPublication.approvalDiagnostic || {};
    let previousWorkflowRef = previousPublication.workflowRef;
    let repairedWorkflowRef = repairedPublication.workflowRef;
    const confirmed = previousPublication.state === "PENDING_APPROVAL" &&
      repairedPublication.state === "PENDING_APPROVAL" && previousPublication.code &&
      previousPublication.code === repairedPublication.code &&
      Number.isInteger(previousPublication.revision) && previousPublication.revision === repairedPublication.revision &&
      previousWorkflowRef && previousWorkflowRef === repairedWorkflowRef &&
      repairedDiagnostic.workflowRef === repairedWorkflowRef &&
      repairedDiagnostic.publicationCode === repairedPublication.code &&
      repairedDiagnostic.publicationRevision === repairedPublication.revision &&
      repairedDiagnostic.source === "PUBLICATION_APPROVAL" &&
      repairedDiagnostic.status === "WAITING_REVIEWER" && repairedDiagnostic.taskCode &&
      ["OPEN", "CLAIMED", "ESCALATED"].includes(repairedDiagnostic.taskStatus);
    return {
      action: "RECONCILE_APPROVAL_TASK",
      status:
        confirmed
          ? "REPAIRED_OR_REPLAYED"
          : "NEEDS_PROCESS_REVIEW",
      idempotent: true,
      previousWorkflowRef: previousWorkflowRef
        ? String(previousWorkflowRef)
        : undefined,
      workflowRef: repairedWorkflowRef
        ? String(repairedWorkflowRef)
        : undefined,
      previousApprovalStatus: previousDiagnostic.status,
      approvalStatus: repairedDiagnostic.status,
      previousTaskCode: previousDiagnostic.taskCode,
      taskCode: repairedDiagnostic.taskCode,
      publicationCode: repairedPublication.code
        ? String(repairedPublication.code)
        : previousPublication.code
          ? String(previousPublication.code)
          : undefined,
      message:
        confirmed
          ? "Publication approval workflow was reconciled. Review the Process task for decision."
          : "Publication approval could not be reconciled automatically. Review Process workflow state.",
    };
  },
  /** Builds a bounded proof bundle for approval reconciliation requests. */
  approvalRepairBinding: function (status) {
    let publication = (status && status.publication) || {};
    let diagnostic = publication.approvalDiagnostic || {};
    if (!publication.code || !Number.isInteger(publication.revision))
      return undefined;
    return {
      source: "PUBLICATION_APPROVAL",
      publicationCode: publication.code ? String(publication.code) : undefined,
      publicationRevision: publication.revision,
      workflowRef: diagnostic.workflowRef || publication.workflowRef,
      taskCode: diagnostic.taskCode,
      taskStatus: diagnostic.taskStatus,
      approvalStatus: diagnostic.status,
    };
  },
  /** Runs only profile-owned setup preparation, then returns the refreshed readiness projection. */
  prepareCapability: async function (profileCode, request) {
    if (
      request.applicationInitialization?.afterPublicationStepCode !== undefined
    )
      throw new CLASSES.NodicsError(
        "ERR_BOF_00081",
        "After-publication selection is only valid for initialization",
      );
    let profile = this.profile(profileCode);
    const selection = this.afterPublicationSelection(profile, request);
    this.human(request);
    let initialPreparation = await this.preparationStatus(
      profile,
      request,
      "BEFORE_PUBLICATION",
      {
        sharedObservation: false,
      },
    );
    if (initialPreparation.status === "BLOCKED") {
      if (selection)
        initialPreparation = {
          ...initialPreparation,
          steps: initialPreparation.steps.concat(
            this.pendingAfterPublicationSteps(selection, request),
          ),
          selectionRequired: false,
          selectableStepCodes: [],
        };
      return Object.assign(
        this.blockedProjection(profile, initialPreparation),
        {
          preparationOperation: this.prepareCapabilityEvidence(
            profile,
            initialPreparation,
            initialPreparation,
            false,
          ),
        },
      );
    }
    const prepared = await this.prepareApplication(
      profile,
      request,
      initialPreparation,
    );
    if (prepared.status === "BLOCKED") {
      if (selection)
        Object.assign(prepared, {
          steps: prepared.steps.concat(
            this.pendingAfterPublicationSteps(selection, request),
          ),
          selectionRequired: false,
          selectableStepCodes: [],
        });
      return {
        ...this.blockedProjection(profile, prepared),
        preparationOperation: this.prepareCapabilityEvidence(
          profile,
          initialPreparation,
          prepared,
          true,
        ),
      };
    }
    let refreshed = await this.status(profileCode, request);
    refreshed.preparation = {
      ...refreshed.preparation,
      groupReceipts: prepared.groupReceipts,
      ...(prepared.executions ? { executions: this.mergePreparationExecutions(prepared.executions, refreshed.preparation?.executions) } : {}),
    };
    if (refreshed.preparation.status === "CURRENT" && refreshed.preparation.executions?.some(item => item.status !== "COMPLETED")) {
      refreshed.preparation.status = "ACTION_REQUIRED";
      refreshed = this.blockedProjection(profile, refreshed.preparation);
    }
    return Object.assign(refreshed, {
      preparationOperation: this.prepareCapabilityEvidence(
        profile,
        initialPreparation,
        refreshed.preparation,
        true,
      ),
    });
  },
  /** Builds compact operator evidence for setup-only capability preparation. */
  prepareCapabilityEvidence: function (profile, before, after, attempted) {
    let beforeSteps = (before && before.steps) || [];
    let afterSteps = (after && after.steps) || [];
    return {
      operation: "applicationInitialization.prepareCapability",
      capabilityCode: profile.code,
      beforeStatus: before && before.status,
      afterStatus: after && after.status,
      attempted: attempted === true,
      stepCount: afterSteps.length,
      changed:
        Boolean(before && after) &&
        (before.status !== after.status ||
          (after.executions || []).some(item => !(before.executions || []).some(previous =>
            previous.code === item.code && previous.revision === item.revision)) ||
          JSON.stringify(
            beforeSteps.map((step) => [
              step.code,
              step.status,
              step.installedVersion,
            ]),
          ) !==
            JSON.stringify(
              afterSteps.map((step) => [
                step.code,
                step.status,
                step.installedVersion,
              ]),
            )),
    };
  },
  /** Observation follows an adopted preparation recipe with an exact reviewed plan. */
  hasSetupObservation: function (profile) {
    return typeof SERVICE !== "undefined" && Boolean(SERVICE.DefaultPublicationSetupObservationService
      ?.coordinatorPlanCode?.(profile.code, profile.owner));
  },
  /** Reads a reviewed local plan on every call and checks its full current effective profile. */
  setupObservationPlan: function (profile, request) {
    const owner = SERVICE.DefaultPublicationSetupObservationService;
    const code = owner?.coordinatorPlanCode?.(profile.code, profile.owner);
    if (
      !code ||
      !owner ||
      typeof owner.resolvePlan !== "function"
    )
      throw new CLASSES.NodicsError("ERR_BOF_00082");
    const resolved = owner.resolvePlan(code);
    if (
      resolved.plan.tenant !== request.tenant ||
      resolved.plan.profileCode !== profile.code ||
      resolved.reference?.moduleName !== profile.owner ||
      resolved.plan.baselineCode !== profile.baselineCode ||
      owner.digest(profile) !== resolved.plan.profileDigest
    )
      throw new CLASSES.NodicsError("ERR_BOF_00081");
    if (
      resolved.plan.baseline &&
      (resolved.plan.baseline.server !==
        this.applicationTargetBinding(profile.target.connectionName, "publish")
          .connectionName ||
        this.applicationTargetBinding(resolved.plan.baseline.server, "publish")
          .targetAuthority.publication !== profile.target.publication)
    )
      throw new CLASSES.NodicsError("ERR_BOF_00081");
    const steps = this.preparationSteps(profile).filter(
      (step) => step.required !== false,
    );
    if (
      steps.length !== resolved.plan.stages.length ||
      steps.some(
        (step) =>
          !resolved.plan.stages.some(
            (stage) =>
              stage.code === step.code &&
              owner.digest(stage.descriptor) ===
                owner.digest(owner.stepIdentity(step)) &&
              stage.server ===
                this.applicationTargetBinding(step.targetServer, "publish")
                  .connectionName,
          ),
      )
    )
      throw new CLASSES.NodicsError("ERR_BOF_00081");
    return { ...resolved, owner };
  },
  /** Uses the actual signed deployment token and fixed route, never the initiating human's token or claims. */
  setupObservation: async function (profile, request, step, mode, operations) {
    const before = this.setupObservationPlan(profile, request);
    const stage =
      mode === "BASELINE"
        ? before.plan.baseline
        : before.plan.stages.find((item) => item.code === step.code);
    const target =
      mode === "TARGET"
        ? stage?.online
        : mode === "BASELINE"
          ? stage
          : {
              server: stage?.server,
              runtimeRole: stage?.descriptor.targetRuntimeRole,
            };
    const token = NODICS.getInternalAuthToken(request.tenant);
    if (!token || !stage || !target?.server || !target.runtimeRole)
      throw new CLASSES.NodicsError("ERR_BOF_00082");
    const body = {
      contractVersion: 1,
      planCode: before.plan.code,
      revision: before.plan.revision,
      checksum: before.checksum,
      stageCode: mode === "BASELINE" ? profile.baselineCode : step.code,
      mode,
    };
    if (mode === "TARGET") body.operations = operations;
    const response = await SERVICE.DefaultModuleService.invokeModule({
      moduleName: "publish",
      local: false,
      secureTransport: { required: true },
      followRedirects: false,
      tenant: request.tenant,
      ...this.applicationTargetBinding(target.server, "publish"),
      methodName: "POST",
      apiName: "/publications/setup/observe",
      requestBody: body,
      header: { Authorization: "Bearer " + token, tenant: request.tenant },
      timeoutMs: profile.target.timeoutMs,
      maxAttempts: 1,
    });
    const evidence = response?.data || response?.result || response;
    const after = this.setupObservationPlan(profile, request);
    if (
      before.checksum !== after.checksum ||
      before.owner.digest(before.plan) !== after.owner.digest(after.plan) ||
      !evidence ||
      evidence.contractVersion !== 1 ||
      typeof evidence.ready !== "boolean" ||
      ["planCode", "revision", "checksum", "stageCode", "mode"].some(
        (key) => evidence[key] !== body[key],
      ) ||
      evidence.profileCode !== profile.code ||
      evidence.baselineCode !== profile.baselineCode ||
      evidence.tenant !== request.tenant ||
      evidence.enterpriseCode !== stage.enterpriseCode ||
      evidence.server !== target.server ||
      evidence.runtimeRole !== target.runtimeRole
    )
      throw new CLASSES.NodicsError("ERR_BOF_00081");
    return evidence;
  },
  /** Exposes only fixed local failure codes, never remote diagnostics or authentication data. */
  setupObservationReasonCode: function (error) {
    return [
      "ERR_BOF_00081",
      "ERR_BOF_00082",
      "ERR_BOF_00083",
      "ERR_PUB_SETUP_OBSERVATION",
      "ERR_AUTH_00002",
      "ERR_AUTH_00003",
      "ERR_RTR_00004",
      "ERR_TNT_00002",
      "ERR_TNT_00003",
    ].includes(error?.code)
      ? error.code
      : "ERR_BOF_00083";
  },
  /** Aggregate-only foreign evidence cannot create selection authority or authorize an owner command. */
  observeForeignPreparation: async function (profile, request, step) {
    const pending = {
      ...step,
      publicationPlan: undefined,
      status: "AUTHORITY_PENDING",
    };
    if (!this.hasSetupObservation(profile)) return pending;
    try {
      if (step.type === "GOVERNED_PUBLICATIONS") {
        const source = await this.setupObservation(
          profile,
          request,
          step,
          "SOURCE",
        );
        const intended = step.publicationPlan.items;
        // Exact reviewed absence is pending foreign work, not an owner validation refusal.
        const isNotCurrent = (evidence) =>
          evidence.ready === false &&
          Array.isArray(evidence.items) &&
          evidence.items.length === intended.length &&
          evidence.items.some((item) => item?.status === "NOT_CURRENT") &&
          intended.every(
            (item) =>
              evidence.items.filter(
                (actual) =>
                  actual?.code === item.code &&
                  ["CURRENT", "NOT_CURRENT"].includes(actual.status),
              ).length === 1,
          );
        if (source.ready !== true)
          return isNotCurrent(source)
            ? pending
            : { ...pending, status: "VALIDATION_BLOCKED" };
        if (
          !Array.isArray(source.items) ||
          source.items.length !== intended.length ||
          intended.some(
            (item) =>
              source.items.filter(
                (actual) =>
                  [
                    "code",
                    "domain",
                    "rootType",
                    "rootCode",
                  ].every((key) => actual[key] === item[key]) &&
                  (actual.selectionVersion === undefined
                    ? actual.sourceVersion === item.sourceVersion
                    : SERVICE.DefaultPublicationSetupObservationService
                        .matchesResolvedSelection(item, actual)) &&
                  actual.status === "CURRENT",
              ).length !== 1,
          )
        )
          throw new CLASSES.NodicsError("ERR_BOF_00081");
        const target = await this.setupObservation(
          profile,
          request,
          step,
          "TARGET",
          source.items.map((item) => ({
            code: item.code,
            operationKey: item.operationKey,
          })),
        );
        const final = await this.setupObservation(
          profile,
          request,
          step,
          "SOURCE",
        );
        const owner = SERVICE.DefaultPublicationSetupObservationService;
        if (owner.digest(source) !== owner.digest(final))
          throw new CLASSES.NodicsError("ERR_BOF_00081");
        if (target.ready !== true)
          return isNotCurrent(target)
            ? pending
            : { ...pending, status: "VALIDATION_BLOCKED" };
        if (
          !Array.isArray(target.items) ||
          target.items.length !== source.items.length ||
          source.items.some(
            (item) =>
              target.items.filter(
                (actual) =>
                  [
                    "code",
                    "domain",
                    "rootType",
                    "rootCode",
                    "sourceVersion",
                    "targetVersion",
                    "operationKey",
                    "previousOnlineVersion",
                  ].every((key) => actual[key] === item[key]) &&
                  actual.status === "CURRENT",
              ).length !== 1,
          )
        )
          throw new CLASSES.NodicsError("ERR_BOF_00081");
        return {
          ...pending,
          status:
            source.ready && target.ready ? "CURRENT" : "VALIDATION_BLOCKED",
          evidenceKind: "EXACT_PLAN_OWNER_OBSERVATION",
          publications: source.items,
        };
      }
      const evidence = await this.setupObservation(
        profile,
        request,
        step,
        "INSTALLATION",
      );
      if (evidence.ready === false && evidence.status === "NOT_CURRENT")
        return pending;
      return {
        ...pending,
        status:
          evidence.ready === true && evidence.status === "CURRENT"
            ? "CURRENT"
            : "VALIDATION_BLOCKED",
        installedVersion: evidence.version,
        evidenceKind: "EXACT_PLAN_INSTALLED_RELEASE",
      };
    } catch (error) {
      return { ...pending, reasonCode: this.setupObservationReasonCode(error) };
    }
  },
  /** Maps typed read-only owner evidence without treating an absent installation as a validation refusal. */
  sharedPreparationObservationStatus: function (step, evidence) {
    if (step.type === "DATA_RELEASE") {
      if (evidence.ready === true && evidence.status === "CURRENT")
        return "CURRENT";
      if (evidence.ready === false && evidence.status === "NOT_CURRENT") {
        const status = evidence.installationStatus;
        return ["NOT_INSTALLED", "FAILED", "RUNNING"].includes(status) ? status : "UNKNOWN";
      }
      return "VALIDATION_BLOCKED";
    }
    if (step.type === "MEDIA_ASSET_MANIFEST") {
      const items =
        evidence.evidenceKind === "PERSISTED_CURRENT_METADATA" &&
        Array.isArray(evidence.items)
          ? evidence.items
          : undefined;
      if (!items) return "VALIDATION_BLOCKED";
      const current = items.every(
        (item) => item && item.metadataMatched === true,
      );
      if (evidence.ready === true && current) return "SOURCE_READY";
      if (evidence.ready === false && !current) return "FAILED";
      return "VALIDATION_BLOCKED";
    }
    return "VALIDATION_BLOCKED";
  },
  /** Settles shared BEFORE reads under the owner worker policy without multiplying outer composition fanout. */
  sharedPreparationObservation: async function (profile, request) {
    const pending = this.preparationSteps(profile).filter(
      (item) => item.phase === "BEFORE_PUBLICATION",
    );
    const steps = new Array(pending.length);
    let cursor = 0;
    const workers = readinessWork.stageWorkers(request);
    await Promise.all(
      Array.from({ length: Math.min(workers, pending.length) }, async () => {
        while (cursor < pending.length) {
          const index = cursor++;
          const step = pending[index];
          if (step.required === false) {
            steps[index] = { ...step, status: "OPTIONAL" };
            continue;
          }
          try {
            const evidence = await this.setupObservation(
              profile,
              request,
              step,
              step.type === "MEDIA_ASSET_MANIFEST" ? "MEDIA" : "INSTALLATION",
            );
            const status = this.sharedPreparationObservationStatus(step, evidence);
            steps[index] = {
              ...step,
              status,
              ...(step.type === "DATA_RELEASE" && status === "FAILED"
                ? { historyHandoff: await this.importHistoryHandoff(step, request) }
                : {}),
              evidenceKind:
                step.type === "MEDIA_ASSET_MANIFEST"
                  ? evidence.evidenceKind
                  : "EXACT_PLAN_INSTALLED_RELEASE",
              version: evidence.version,
              installedVersion: status === "CURRENT" ? evidence.version : undefined,
            };
          } catch (error) {
            steps[index] = {
              ...step,
              status: "AUTHORITY_PENDING",
              reasonCode: this.setupObservationReasonCode(error),
            };
          }
        }
      }),
    );
    const functional = await this.functionalModulePreparationStatus(
      profile,
      request,
    );
    steps.push(...functional);
    const required = steps.filter((step) => step.required !== false);
    return {
      status: required.some((step) =>
        this.failedBeforeImport(step) || [
          "INVALID_RELEASE",
          "DOWNGRADE_AVAILABLE",
          "UNAVAILABLE",
          "READINESS_RATE_LIMITED",
          "VALIDATION_BLOCKED",
          "UNKNOWN",
          "AUTHORITY_PENDING",
          "NOT_REGISTERED",
          "NOT_ACTIVE",
          "RUNTIME_OFFLINE",
        ].includes(step.status),
      )
        ? "BLOCKED"
        : required.some((step) => step.status === "RUNNING")
          ? "RUNNING"
          : required.every((step) =>
                ["CURRENT", "SOURCE_READY"].includes(step.status),
              )
            ? "CURRENT"
            : "ACTION_REQUIRED",
      steps,
    };
  },
  /** Checks or submits configured publication intents through the secured remote owner, using the resolved application timeout. Failures expose only fixed stages and bounded codes; they never qualify readiness. */
  publicationPreparation: async function (profile, request, submit) {
    const selection = this.afterPublicationSelection(profile, request);
    const steps = this.preparationSteps(profile).filter(
      (step) =>
        step.type === "GOVERNED_PUBLICATIONS" && step.required !== false,
    );
    const projected = [];
    for (const step of steps) {
      if (selection && !this.isPreparationOperator(step, request)) {
        projected.push(
          await this.observeForeignPreparation(profile, request, step),
        );
        continue;
      }
      let phase = "configuration";
      try {
        if (
          step.targetRuntimeRole !== "COMMERCE_STAGED" ||
          !step.publicationPlan
        )
          throw new CLASSES.NodicsError("ERR_BOF_00081");
        phase = "targetBinding";
        const binding = this.applicationTargetBinding(
          step.targetServer,
          "publish",
        );
        phase = "authorization";
        const authorization = this.authorizationHeader(request, true);
        phase = "invocation";
        const response = await SERVICE.DefaultModuleService.invokeModule({
          moduleName: "publish",
          local: false,
          secureTransport: { required: true },
          followRedirects: false,
          ...binding,
          methodName: "POST",
          apiName:
            "/publications/setup/" +
            (submit && (!selection || selection.code === step.code)
              ? "submit"
              : "status"),
          requestBody: step.publicationPlan,
          header: { Authorization: authorization },
          timeoutMs: profile.target.timeoutMs,
          maxAttempts: 1,
        });
        phase = "evidence";
        const evidence = response?.data || response?.result || response;
        const intended = step.publicationPlan.items;
        const valid =
          evidence?.contractVersion === 1 &&
          Array.isArray(intended) &&
          Array.isArray(evidence.items) &&
          evidence.items.length === intended.length &&
          intended.every(
            (item) =>
              evidence.items.filter(
                (actual) =>
                  actual.domain === item.domain &&
                  actual.rootCode === item.rootCode,
              ).length === 1,
          );
        if (
          !valid ||
          typeof evidence.ready !== "boolean" ||
          evidence.ready !==
            evidence.items.every((item) => item.status === "CURRENT")
        )
          throw new CLASSES.NodicsError("ERR_BOF_00081");
        projected.push({
          ...step,
          publicationPlan: undefined,
          status: evidence.ready
            ? "CURRENT"
            : evidence.items.some((item) => item.status === "REVIEW_REQUIRED")
              ? "VALIDATION_BLOCKED"
              : evidence.items.some((item) =>
                    ["NOT_REQUESTED", "SUBMISSION_REQUIRED"].includes(
                      item.status,
                    ),
                  )
                ? "NOT_INSTALLED"
                : "RUNNING",
          publications: evidence.items.map((item) => ({
            code: item.code,
            domain: item.domain,
            rootCode: item.rootCode,
            status: item.status,
            state: item.state,
            revision: item.revision,
            workflowRef: item.workflowRef,
          })),
        });
      } catch (error) {
        const transport =
          phase === "invocation" &&
          SERVICE.DefaultModuleService.classifyTransportFailure?.(error);
        projected.push({
          ...step,
          publicationPlan: undefined,
          status: "VALIDATION_BLOCKED",
          message: "Required governed publication setup needs owner review.",
          runtimeDiagnostic: {
            phase,
            targetModule: "publish",
            failureCode:
              transport?.code ||
              (typeof error?.code === "string" &&
              /^ERR_[A-Z0-9_]{1,64}$/.test(error.code)
                ? error.code
                : "ERR_BOF_00081"),
          },
        });
      }
    }
    return {
      ready: projected.every((step) => step.status === "CURRENT"),
      steps: projected,
    };
  },
  /** Observes every required stage and executes at most the explicit local stage after fresh owner publication evidence. */
  scopedAfterPublicationPreparation: async function (profile, request, submit) {
    const selection = this.afterPublicationSelection(profile, request);
    const publications = await this.publicationPreparation(
      profile,
      request,
      submit,
    );
    const operatorPublicationsReady = publications.steps
      .filter((step) => this.isPreparationOperator(step, request))
      .every((step) => step.status === "CURRENT");
    let preparation = operatorPublicationsReady
      ? await this.preparationStatus(profile, request, "AFTER_PUBLICATION")
      : {
          status: "BLOCKED",
          steps: this.pendingAfterPublicationSteps(selection, request).filter(
            (step) => step.type !== "GOVERNED_PUBLICATIONS",
          ),
        };
    const selected = preparation.steps.find(
      (step) => step.code === selection.code,
    );
    let receipts = [];
    if (
      submit &&
      operatorPublicationsReady &&
      selected?.type === "DATA_RELEASE" &&
      ["NOT_INSTALLED", "UPDATE_AVAILABLE", "FAILED"].includes(selected.status)
    ) {
      const installed = await this.prepareApplication(
        profile,
        request,
        { status: "ACTION_REQUIRED", steps: [selected] },
        "AFTER_PUBLICATION",
      );
      receipts = installed.groupReceipts || [];
      // A fresh full invocation rechecks CMS/Media before any further deferred observation.
      return {
        refreshRequired: true,
        groupReceipts: receipts,
        operationFailure: installed.operationFailure,
      };
    }
    if (operatorPublicationsReady)
      preparation.steps = await Promise.all(
        preparation.steps.map((step) =>
          step.status === "AUTHORITY_PENDING" && step.type === "DATA_RELEASE"
            ? this.observeForeignPreparation(profile, request, step)
            : step,
        ),
      );
    const steps = preparation.steps
      .filter((step) => step.type !== "GOVERNED_PUBLICATIONS")
      .concat(publications.steps)
      .sort((left, right) => left.order - right.order);
    const selectableStepCodes = steps
      .filter(
        (step) =>
          this.isPreparationOperator(step, request) &&
          ["NOT_INSTALLED", "UPDATE_AVAILABLE", "FAILED"].includes(
            step.status,
          ) &&
          (step.type === "GOVERNED_PUBLICATIONS" || operatorPublicationsReady),
      )
      .map((step) => step.code);
    return {
      status: steps.some((step) =>
        [
          "AUTHORITY_PENDING",
          "VALIDATION_BLOCKED",
          "UNAVAILABLE",
          "UNKNOWN",
          "INVALID_RELEASE",
          "DOWNGRADE_AVAILABLE",
          "READINESS_RATE_LIMITED",
        ].includes(step.status),
      )
        ? "BLOCKED"
        : steps.some((step) => step.status === "RUNNING")
          ? "RUNNING"
          : steps.every((step) => step.status === "CURRENT")
            ? "CURRENT"
            : "ACTION_REQUIRED",
      steps,
      selectableStepCodes,
      selectionRequired: true,
      groupReceipts: receipts,
    };
  },
  /** Invokes CMS and every declared owner publication before operational initialization. */
  invoke: async function (operation, profileCode, request) {
    let profile = this.profile(profileCode);
    const selection = this.afterPublicationSelection(profile, request);
    if (operation === "initiate")
      this.assertInitiationScope(selection, request);
    if (selection) {
      if (
        selection.code !== undefined &&
        !["status", "initiate"].includes(operation)
      )
        throw new CLASSES.NodicsError(
          "ERR_BOF_00081",
          "After-publication selection is only valid for initialization",
        );
      const originalRequest = request;
      request = {
        ...request,
        authData: { ...request.authData },
        applicationInitialization: {
          ...request.applicationInitialization,
          afterPublicationStepCode: selection.code,
        },
        httpRequest: {
          ...request.httpRequest,
          headers: { ...request.httpRequest?.headers },
        },
      };
      readinessWork.inherit(originalRequest, request);
    }
    const deferredSteps = this.preparationSteps(profile).filter(
      (step) => step.phase === "AFTER_PUBLICATION" && step.required !== false,
    );
    let principal = operation === "status" ? undefined : this.human(request);
    let initialPreparation = await this.preparationStatus(
      profile,
      request,
      "BEFORE_PUBLICATION",
      {
        sharedObservation:
          operation === "status" ||
          (operation === "initiate" && selection?.code !== undefined),
      },
    );
    if (initialPreparation.status === "BLOCKED") {
      if (selection)
        initialPreparation = {
          ...initialPreparation,
          steps: initialPreparation.steps.concat(
            this.pendingAfterPublicationSteps(selection, request),
          ),
          selectionRequired: false,
          selectableStepCodes: [],
        };
      return this.blockedProjection(profile, initialPreparation);
    }
    let preparationChanged =
      operation === "initiate" && initialPreparation.status !== "CURRENT";
    let preparation = initialPreparation;
    let token = NODICS.getInternalAuthToken(request.tenant);
    if (!token)
      throw new CLASSES.NodicsError(
        "ERR_BOF_00083",
        "Application initialization service authentication is unavailable",
      );
    let input = request.applicationInitialization || {};
    let correlationId =
      input.correlationId || request.correlationId || request.requestId;
    let mediaCodes =
      operation === "initiate" ? this.mediaManifestCodes(profile) : [];
    let body =
      operation !== "status"
        ? {
            requestedBy: principal,
            reason: input.reason,
            correlationId: correlationId,
            forceRefresh:
              operation === "initiate" &&
              (input.forceRefresh === true || preparationChanged)
                ? true
                : undefined,
            mediaCodes: mediaCodes.length ? mediaCodes : undefined,
          }
        : undefined;
    let repairBefore;
    if (operation === "reconcileApproval") {
      repairBefore = await SERVICE.DefaultModuleService.invokeModule({
        moduleName: profile.target.moduleName,
        local: false,
        secureTransport: { required: true },
        followRedirects: false,
        ...this.applicationPublicationTargetBinding(
          profile.target,
          profile.target.moduleName,
        ),
        ...this.baselineOperation("status", profile.baselineCode),
        timeoutMs: profile.target.timeoutMs,
        maxAttempts: profile.target.maxAttempts,
        header: { Authorization: "Bearer " + token },
      }).then(
        (response) =>
          (response && (response.data || response.result || response)) || {},
      );
      let binding = this.approvalRepairBinding(repairBefore);
      if (!binding)
        throw new CLASSES.NodicsError(
          "ERR_BOF_00081",
          "Retained publication identity is required for approval recovery",
        );
      body.approvalRepairBinding = binding;
    }
    const baselineRequest = {
      moduleName: profile.target.moduleName,
      local: false,
      secureTransport: { required: true },
      followRedirects: false,
      ...this.applicationPublicationTargetBinding(
        profile.target,
        profile.target.moduleName,
      ),
      ...this.baselineOperation(operation, profile.baselineCode),
      requestBody: body,
      timeoutMs: profile.target.timeoutMs,
      maxAttempts: profile.target.maxAttempts,
      idempotencyKey:
        operation !== "status"
          ? profile.code +
            ":" +
            operation +
            ":" +
            String(correlationId || principal)
          : undefined,
      header: { Authorization: "Bearer " + token },
    };
    let responsePromise;
    if (
      (operation === "status" || selection?.code !== undefined) &&
      this.hasSetupObservation(profile)
    ) {
      responsePromise = this.setupObservation(
        profile,
        request,
        undefined,
        "BASELINE",
      ).then((evidence) => ({ data: evidence.authority }));
    }
    if (!responsePromise && selection?.code !== undefined) {
      responsePromise = SERVICE.DefaultModuleService.invokeModule({
        ...baselineRequest,
        ...this.baselineOperation("status", profile.baselineCode),
        requestBody: undefined,
        idempotencyKey: undefined,
      });
    }
    if (
      !responsePromise &&
      operation === "initiate" &&
      deferredSteps.length &&
      preparation.status === "CURRENT"
    ) {
      // An already Online baseline needs owner setup, not another approval request.
      const observed = await SERVICE.DefaultModuleService.invokeModule({
        ...baselineRequest,
        ...this.baselineOperation("status", profile.baselineCode),
        requestBody: undefined,
        idempotencyKey: undefined,
      }).catch((error) => {
        throw this.targetDiagnostic(error, profile, request);
      });
      const authority =
        (observed && (observed.data || observed.result || observed)) || {};
      if (
        authority.readiness === "READY" &&
        authority.publication?.state === "ONLINE" &&
        authority.releaseStatus === "CURRENT" &&
        input.forceRefresh !== true &&
        ![]
          .concat(authority.mediaDependencies?.dependencies || [])
          .some((item) => item.status === "VERSION_UNPINNED")
      )
        responsePromise = Promise.resolve(observed);
    }
    if (!responsePromise) {
      if (baselineRequest.methodName === "POST") {
        const operator = this.cmsBaselineOperator(request);
        baselineRequest.requestBody.requestedBy = operator.loginId;
        baselineRequest.requestBody.authToken = operator.authorization.slice(7);
      }
      if (operation === "initiate")
        preparation = await this.prepareApplication(
          profile,
          request,
          preparation,
        );
      if (preparation.status === "BLOCKED" || (operation === "initiate" && preparation.status !== "CURRENT")) {
        if (selection)
          preparation = {
            ...preparation,
            steps: preparation.steps.concat(
              this.pendingAfterPublicationSteps(selection, request),
            ),
            selectionRequired: false,
            selectableStepCodes: [],
          };
        return this.blockedProjection(profile, preparation);
      }
      responsePromise =
        SERVICE.DefaultModuleService.invokeModule(baselineRequest);
    }
    return responsePromise
      .then(async (response) => {
        let authority =
          (response && (response.data || response.result || response)) || {};
        const mediaDependencies =
          authority.mediaDependencies ||
          ((authority.readiness === "READY" ||
            authority.readiness === "MEDIA_DEPENDENCIES_PENDING" ||
            (authority.publication &&
              authority.publication.state === "ONLINE")) &&
          this.preparationSteps(profile).some(
            (step) =>
              step.type === "MEDIA_ASSET_MANIFEST" && step.required !== false,
          )
            ? {
                contractVersion: 1,
                owner: "media",
                qualified: false,
                status: "UNAVAILABLE",
                dependencies: [],
                message:
                  "Media publication dependency evidence is not available from the CMS owner.",
              }
            : undefined);
        let deferredActionable = false,
          publicationActionable = false;
        let deferredObserved = false;
        if (
          deferredSteps.length &&
          authority.readiness === "READY" &&
          authority.publication?.state === "ONLINE" &&
          mediaDependencies?.qualified === true &&
          authority.releaseStatus !== "INVALID_RELEASE" &&
          (!selection || preparation.status === "CURRENT")
        ) {
          deferredObserved = true;
          if (selection) {
            const deferred = ["status", "initiate"].includes(operation)
              ? await this.scopedAfterPublicationPreparation(
                  profile,
                  request,
                  operation === "initiate",
                )
              : {
                  status: "BLOCKED",
                  steps: this.pendingAfterPublicationSteps(selection, request),
                  selectableStepCodes: [],
                };
            if (deferred.refreshRequired) {
              const refreshed = await this.invoke(
                "status",
                profileCode,
                request,
              );
              refreshed.preparation.groupReceipts = [].concat(
                preparation.groupReceipts || [],
                deferred.groupReceipts || [],
              );
              if (deferred.operationFailure)
                refreshed.preparation.operationFailure =
                  deferred.operationFailure;
              return refreshed;
            }
            deferredActionable = deferred.selectableStepCodes.length > 0;
            preparation = {
              ...preparation,
              status: deferred.status,
              steps: preparation.steps.concat(deferred.steps),
              selectableStepCodes: deferred.selectableStepCodes,
              selectionRequired: true,
              groupReceipts: [].concat(
                preparation.groupReceipts || [],
                deferred.groupReceipts || [],
              ),
            };
          } else {
            const publicationSetup = ["status", "initiate"].includes(operation)
              ? await this.publicationPreparation(
                  profile,
                  request,
                  operation === "initiate",
                )
              : { ready: false, steps: [] };
            let deferred =
              ["status", "initiate"].includes(operation) &&
              publicationSetup.ready
                ? await this.preparationStatus(
                    profile,
                    request,
                    "AFTER_PUBLICATION",
                  )
                : publicationSetup.steps.length
                  ? {
                      status: publicationSetup.steps.some(
                        (step) => step.status === "VALIDATION_BLOCKED",
                      )
                        ? "BLOCKED"
                        : publicationSetup.steps.some(
                              (step) => step.status === "NOT_INSTALLED",
                            )
                          ? "ACTION_REQUIRED"
                          : "RUNNING",
                      steps: deferredSteps
                        .filter((step) => step.type !== "GOVERNED_PUBLICATIONS")
                        .map((step) => ({
                          ...step,
                          status: "DEFERRED",
                          message:
                            "Waiting for all required governed publications.",
                        })),
                    }
                  : {
                      status: "BLOCKED",
                      steps: deferredSteps.map((step) => ({
                        ...step,
                        status: "UNKNOWN",
                        message:
                          "Refresh application readiness to inspect deferred setup.",
                      })),
                    };
            deferred.steps.push(...publicationSetup.steps);
            publicationActionable =
              deferred.status === "ACTION_REQUIRED" &&
              publicationSetup.steps.some(
                (step) => step.status === "NOT_INSTALLED",
              );
            deferredActionable =
              publicationSetup.ready &&
              deferred.status === "ACTION_REQUIRED" &&
              deferred.steps.some((step) =>
                ["NOT_INSTALLED", "UPDATE_AVAILABLE", "FAILED"].includes(
                  step.status,
                ),
              );
            if (operation === "initiate" && deferredActionable) {
              deferred = await this.prepareApplication(
                profile,
                request,
                deferred,
                "AFTER_PUBLICATION",
              );
              if (deferred.status !== "BLOCKED") {
                // GET rechecks CMS, Media and every required receipt after the existing nImport operation.
                const refreshed = await this.invoke(
                  "status",
                  profileCode,
                  request,
                );
                refreshed.preparation.groupReceipts = [].concat(
                  preparation.groupReceipts || [],
                  deferred.groupReceipts || [],
                );
                return refreshed;
              }
            }
            preparation = {
              ...preparation,
              status: [preparation.status, deferred.status].includes("BLOCKED")
                ? "BLOCKED"
                : [preparation.status, deferred.status].includes("RUNNING")
                  ? "RUNNING"
                  : preparation.status === "CURRENT" &&
                      deferred.status === "CURRENT"
                    ? "CURRENT"
                    : "ACTION_REQUIRED",
              steps: preparation.steps.concat(deferred.steps),
              groupReceipts: [].concat(
                preparation.groupReceipts || [],
                deferred.groupReceipts || [],
              ),
              operationFailure:
                deferred.operationFailure || preparation.operationFailure,
            };
          }
        }
        if (selection && !deferredObserved)
          preparation = {
            ...preparation,
            steps: preparation.steps.concat(
              this.pendingAfterPublicationSteps(selection, request),
            ),
            selectableStepCodes: [],
            selectionRequired: false,
          };
        let readiness =
          preparation.status === "BLOCKED" ? "BLOCKED" : authority.readiness;
        if (
          readiness === "READY" &&
          mediaDependencies &&
          mediaDependencies.qualified !== true
        ) {
          readiness = "MEDIA_DEPENDENCIES_PENDING";
        }
        if (
          deferredSteps.length &&
          readiness === "READY" &&
          (preparation.status !== "CURRENT" ||
            !deferredSteps.every((required) =>
              preparation.steps.some(
                (step) =>
                  step.phase === "AFTER_PUBLICATION" &&
                  step.code === required.code &&
                  step.dataType === required.dataType &&
                  step.targetServer === required.targetServer &&
                  step.targetRuntimeRole === required.targetRuntimeRole &&
                  step.status === "CURRENT",
              ),
            ))
        )
          readiness =
            deferredActionable || publicationActionable
              ? "IMPORTED"
              : preparation.status === "RUNNING"
                ? "IMPORTING"
                : "BLOCKED";
        let preparationUpdateAvailable =
          preparation.status !== "CURRENT" &&
          preparation.status !== "RUNNING" &&
          preparation.status !== "BLOCKED";
        let releaseInvalid = authority.releaseStatus === "INVALID_RELEASE";
        let updateAvailable =
          readiness === "READY" &&
          ["UPDATE_AVAILABLE", "FAILED"].includes(authority.releaseStatus);
        const fallbackRelease = this.blockedReleaseIdentity(
          profile,
          preparation,
        );
        const releaseCode =
          authority.releaseCode || fallbackRelease.releaseCode;
        const releaseVersion =
          authority.releaseVersion || fallbackRelease.releaseVersion;
        const allowedActions =
          selection && deferredActionable
            ? ["INITIALIZE"]
            : preparation.status === "BLOCKED" ||
                readiness === "BLOCKED"
              ? []
              : deferredSteps.length &&
                  readiness === "IMPORTED" &&
                  authority.publication?.state === "ONLINE"
                ? deferredActionable || publicationActionable
                  ? ["INITIALIZE"]
                  : []
                : readiness === "READY" ||
                    readiness === "MEDIA_DEPENDENCIES_PENDING"
                  ? [].concat(
                      updateAvailable ||
                        preparationUpdateAvailable ||
                        (mediaDependencies &&
                          []
                            .concat(mediaDependencies.dependencies || [])
                            .some(
                              (item) => item.status === "VERSION_UNPINNED",
                            ))
                        ? ["INITIALIZE"]
                        : [],
                      authority.publication &&
                        authority.publication.previousOnlineVersion
                        ? ["ROLLBACK"]
                        : [],
                      ["RETIRE"],
                    )
                  : releaseInvalid ||
                      ["IMPORTING", "PUBLICATION_PENDING"].includes(readiness)
                    ? []
                    : ["INITIALIZE"];
        let projection = {
          allowedActions,
          readiness: readiness,
          publicationTargetResponded: true,
          releaseStatus: authority.releaseStatus,
          releaseCode: releaseCode,
          preparation: preparation,
          publication: authority.publication,
          publicationDiagnostic: authority.publicationDiagnostic,
          mediaDependencies,
          publicationDependencyGraph: authority.publicationDependencyGraph,
        };
        let repair = this.approvalRepairProjection(
          operation,
          repairBefore,
          authority,
        );
        return {
          profileCode: profile.code,
          type: profile.type,
          owner: profile.owner,
          applicationCode: profile.applicationCode,
          siteCode: profile.siteCode,
          profile: this.describe(profile, projection),
          allowedActions,
          readiness: readiness,
          releaseCode: releaseCode,
          releaseVersion: releaseVersion,
          releaseStatus: authority.releaseStatus,
          preparation: preparation,
          publication: authority.publication,
          publicationDiagnostic: authority.publicationDiagnostic,
          mediaDependencies,
          publicationDependencyGraph: authority.publicationDependencyGraph,
          lineage: authority.lineage,
          repair: repair,
          capability: this.capabilityProjection(profile, projection),
        };
      })
      .catch((error) => {
        if (operation === "status" && error && error.code === "ERR_RTR_00004") {
          return this.blockedProjection(profile, {
            ...preparation,
            status: "BLOCKED",
            steps: [].concat(preparation.steps || [], {
              type: "PUBLICATION_READINESS",
              code: profile.baselineCode,
              required: true,
              status: "READINESS_RATE_LIMITED",
              targetServer: this.applicationPublicationTargetBinding(
                profile.target,
                profile.target.moduleName,
              ).connectionName,
              targetRuntimeRole: profile.target.publication,
              message: this.targetFailureMessage("ERR_RTR_00004", ""),
            }),
          });
        }
        throw this.targetDiagnostic(error, profile, request);
      });
  },
  /** Reads or installs the profile-owned content pack through its fixed Staged target. */
  invokeContentPack: function (operation, profileCode, request) {
    if (
      request.applicationInitialization?.afterPublicationStepCode !== undefined
    )
      throw new CLASSES.NodicsError(
        "ERR_BOF_00081",
        "After-publication selection is only valid for initialization",
      );
    let profile = this.profile(profileCode);
    if (profile.type !== "DOCUMENTATION_BUNDLE" || !profile.contentPackCode) {
      throw new CLASSES.NodicsError(
        "ERR_BOF_00084",
        "Application profile does not own a documentation content pack",
      );
    }
    const operator = operation === "install" ? this.cmsBaselineOperator(request) : undefined;
    let token = NODICS.getInternalAuthToken(request.tenant);
    if (!token)
      throw new CLASSES.NodicsError(
        "ERR_BOF_00083",
        "Application initialization service authentication is unavailable",
      );
    const targetModule = operation === "install" ? "cms" : "system";
    return SERVICE.DefaultModuleService.invokeModule({
      moduleName: targetModule,
      local: false,
      secureTransport: { required: true },
      followRedirects: false,
      ...this.applicationPublicationTargetBinding(profile.target, targetModule),
      ...(operation === "install"
        ? this.baselineOperation("installContentPack", profile.baselineCode)
        : { methodName: operation === "status" ? "GET" : "POST",
            apiName: "/internal/content-packs/" + encodeURIComponent(profile.contentPackCode) }),
      requestBody:
        operation === "install"
          ? {
              requestedBy: operator.loginId,
              authToken: operator.authorization.slice(7),
              correlationId: request.correlationId || request.requestId,
            }
          : undefined,
      timeoutMs: profile.target.timeoutMs,
      maxAttempts: profile.target.maxAttempts,
      idempotencyKey:
        operation === "install"
          ? profile.code +
            ":content-pack:" +
            String(
              request.correlationId ||
                request.requestId ||
                (request.authData && request.authData.principalId),
            )
          : undefined,
      header: { Authorization: "Bearer " + token },
      responseSelector: (response) =>
        response && (response.data || response.result || response),
    });
  },
  /** Returns the documentation content-pack status from the profile's Staged authority. */
  contentPackStatus: function (profileCode, request) {
    return this.invokeContentPack("status", profileCode, request);
  },
  /** Installs the documentation content pack through the profile's governed Staged authority. */
  installContentPack: function (profileCode, request) {
    return this.invokeContentPack("install", profileCode, request);
  },
  /** Filters lifecycle presentation using current canonical route admission; owner execution stays independent. */
  projectActorActions: function (status, request) {
    const routes = require('../router/routers').backoffice.applicationInitialization;
    const security = SERVICE.DefaultBackofficeAdministrativeSecurityService;
    const commands = { INITIALIZE: routes.initiateApplicationInitialization,
      ROLLBACK: routes.rollbackApplicationInitialization, RETIRE: routes.retireApplicationInitialization };
    const allowedActions = (status.allowedActions || []).filter(action => {
      if (security?.allowsRouteAction?.(request, commands[action]) !== true) return false;
      if (action === 'INITIALIZE') {
        if (status.preparation?.executions?.some(item => item.status !== "COMPLETED")) return false;
        const code = status.preparation?.selectionRequired ? status.preparation.selectableStepCodes?.[0] : undefined;
        try { this.assertInitiationScope({ code, steps: status.preparation?.steps || [] }, request); }
        catch (_) { return false; }
      }
      return true;
    });
    const repairRoutes = {
      'applicationInitialization.prepareCapability': routes.prepareApplicationCapability,
      'applicationInitialization.reconcileApproval': routes.reconcileApplicationApproval,
    };
    const projectRepair = repair => {
      const route = repairRoutes[repair?.operation];
      if (!route || !repair.available || security?.allowsRouteAction?.(request, route) === true) return repair;
      return { ...repair, available: false, eligibility: 'NOT_AVAILABLE',
        unavailableReason: 'This action requires an authorized operator. Review remains available.' };
    };
    const capability = status.capability ? { ...status.capability,
      blockers: (status.capability.blockers || []).map(blocker => ({ ...blocker,
        ...(blocker.repair ? { repair: projectRepair(blocker.repair) } : {}) })),
      ...(status.capability.repairActions ? { repairActions: status.capability.repairActions.map(projectRepair) } : {}),
    } : undefined;
    return { ...status, allowedActions, ...(capability ? { capability } : {}) };
  },
  /** Executes the documented bounded module operation. */
  status: function (profileCode, request) {
    return this.invoke("status", profileCode, request).then(status => this.projectActorActions(status, request));
  },
  /** Prepares profile-owned setup data and media without submitting publication approval. */
  prepare: function (profileCode, request) {
    return this.prepareCapability(profileCode, request).then(status => this.projectActorActions(status, request));
  },
  /** Executes the documented bounded module operation. */
  initiate: function (profileCode, request) {
    return this.invoke("initiate", profileCode, request).then(status => this.projectActorActions(status, request));
  },
  /** Executes governed approval reconciliation through the owning Staged baseline authority. */
  reconcileApproval: function (profileCode, request) {
    return this.invoke("reconcileApproval", profileCode, request).then(status => this.projectActorActions(status, request));
  },
  /** Executes the documented bounded module operation. */
  rollback: function (profileCode, request) {
    return this.invoke("rollback", profileCode, request).then(status => this.projectActorActions(status, request));
  },
  /** Executes the documented bounded module operation. */
  retire: function (profileCode, request) {
    return this.invoke("retire", profileCode, request).then(status => this.projectActorActions(status, request));
  },
};
