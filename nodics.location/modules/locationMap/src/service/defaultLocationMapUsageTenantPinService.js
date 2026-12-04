/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
"use strict";

const { createHash } = require("node:crypto");
const { isDeepStrictEqual } = require("node:util");
const referenceUsages = require("../../data/core-v001/records/location/locationMapUsageData");
const installer = "LOCATION_MAP_USAGE_TENANT_PIN";
const moduleName = "locationMap";
const schemaName = "locationMapUsage";
const channel = "master";

/**
 * @module locationMap/service/defaultLocationMapUsageTenantPinService
 * @description Pins the already installed reference usage to its physical tenant through an explicit nImport release.
 * @owner locationMap
 * @layer service
 * @override A later active module can extend DefaultLocationMapUsageTenantPinService through the service loader using the same artifact name.
 */
module.exports = {
  /** Returns a bounded conflict for absent or ambiguous installed scope. */
  refuse: function () {
    throw new CLASSES.NodicsError("ERR_IMP_00004", "The tenant's original Location Map usage could not be verified");
  },

  /** Checks the original signed authority and exact release before and after owner operations. */
  assertAuthority: function (request, scope) {
    const { authData, contribution, tenant } = request;
    const { signedActor, signedRelease, requiredPermissions, installs } = scope;
    const enterprise = signedActor?.entCode || signedActor?.enterpriseCode;
    const releases = SERVICE.DefaultDataReleaseService;
    const security = SERVICE.DefaultSecuredRequestPipelineService;
    if (!tenant || tenant !== scope.tenant || tenant !== authData?.tenant || tenant !== CONFIG.get("defaultTenant") ||
        !enterprise || authData !== scope.authData || !isDeepStrictEqual(authData, signedActor) ||
        [request.tenantCode, authData.tenantCode].some(value => value !== undefined && value !== tenant) ||
        [request.entCode, request.enterpriseCode, authData.entCode, authData.enterpriseCode]
          .some(value => value !== undefined && value !== enterprise) ||
        authData.principalType !== "human" || authData.tokenType !== "access" ||
        authData.isSystem === true || authData.runtimeScope !== undefined ||
        !(authData.principalId || authData.loginId || authData.code) ||
        contribution !== scope.contribution || !isDeepStrictEqual(contribution, signedRelease) ||
        contribution?.installer !== installer || contribution.owningDomain !== moduleName ||
        contribution.dataType !== "sample" || contribution.selectionPolicy !== "EXPLICIT" ||
        SERVICE.DefaultModuleService?.isLocalModuleActive?.(moduleName) !== true ||
        CONFIG.get("runtimeRole")?.publication !== "OPERATIONAL" ||
        (installs && releases?.isContributionExecution?.(request, installer) !== true)) this.refuse();
    const granted = security?.getGrantedPermissions?.(request);
    if (!Array.isArray(granted) ||
        !requiredPermissions.some(permission => security.isPermissionGranted(permission, granted, {}) === true)) this.refuse();
  },

  /** Pins the signed actor's tenant and verifies the immutable input before any Location read. */
  selection: async function (request, requiredPermissions, installs = false) {
    const { authData, contribution, tenant } = request;
    const scope = {
      authData, contribution, tenant, requiredPermissions, installs,
      signedActor: structuredClone(authData), signedRelease: structuredClone(contribution),
    };
    this.assertAuthority(request, scope);
    const releases = SERVICE.DefaultDataReleaseService;
    const selection = await releases.readContributionPayload(contribution, installer, "locationMapUsageTenantPin.json");
    this.assertAuthority(request, scope);
    if (Object.keys(selection || {}).sort().join(",") !== "contractVersion,expectedRevision,referenceChecksum,tenant,usageCode" ||
        !releases.matchesContributionTenant(selection, tenant) ||
        typeof selection.usageCode !== "string" || !Number.isSafeInteger(selection.expectedRevision)) this.refuse();
    const reference = Object.values(referenceUsages).find(record => record.code === selection.usageCode);
    if (!reference || reference.status !== "ACTIVE" || reference.revision !== selection.expectedRevision ||
        createHash("sha256").update(JSON.stringify(reference)).digest("hex") !== selection.referenceChecksum) this.refuse();
    return { ...scope, reference };
  },

  /** Verifies the registered master model matches the routed tenant and effective physical Location database. */
  modelFor: function (tenant) {
    if (NODICS.getActiveChannel() !== channel) this.refuse();
    const database = SERVICE.DefaultDatabaseConfigurationService.getTenantDatabase(moduleName, tenant)?.[channel];
    const model = NODICS.getModels(moduleName, tenant, channel)?.[UTILS.createModelName(schemaName)];
    if (!database || model?.moduleName !== moduleName || model.schemaName !== schemaName ||
        model.tenant !== tenant || model.channel !== channel || model.dataBase !== database) this.refuse();
    return model;
  },

  /** Reads the one unique exact predecessor while keeping the generated schema's normal access checks. */
  predecessor: async function ({ tenant, reference, authData }) {
    const model = this.modelFor(tenant);
    const response = await SERVICE.DefaultLocationMapUsageService.get({
      tenant, authData, query: { code: reference.code },
      searchOptions: { pageNumber: 1, pageSize: 2 },
      options: { recursive: false, skipItemCache: true },
    });
    if (!UTILS.isCompleteGeneratedFind(response, 1) || response.result.length !== 1 ||
        this.modelFor(tenant) !== model) this.refuse();
    const [row] = response.result;
    const id = typeof row?._id === "string" ? row._id : row?._id?.toHexString?.();
    if (typeof id !== "string" || !/^[a-fA-F0-9]{24}$/.test(id) ||
        (row.active !== undefined && row.active !== true) ||
        Object.entries(reference).some(([key, value]) => !isDeepStrictEqual(row[key], value)) ||
        (Object.hasOwn(row, "tenant") ? row.tenant !== tenant : Object.hasOwn(row, "publicApplicationSurfaceCodes")))
      this.refuse();
    return { id, model, pinned: row.tenant === tenant, active: row.active };
  },

  /** Provides a read-only nImport projection of the immutable release and installed predecessor. */
  preflightContribution: async function (request) {
    const selection = await this.selection(request, ["import.release.validate", "import.core.run"]);
    const current = await this.predecessor(selection);
    this.assertAuthority(request, selection);
    return { ready: true, retained: current.pinned };
  },

  /** Sets only a missing isolation pin during an exact claimed release and verifies an uncached readback. */
  installContribution: async function (request) {
    const selection = await this.selection(request, ["import.sample.run"], true);
    const current = await this.predecessor(selection);
    this.assertAuthority(request, selection);
    if (current.pinned) return { data: { updated: 0, retained: 1 } };
    const { tenant, reference, authData } = selection;
    if (this.modelFor(tenant) !== current.model) this.refuse();
    const response = await SERVICE.DefaultLocationMapUsageService.update({
      tenant, authData,
      query: {
        _id: SERVICE.DefaultDatabaseConfigurationService.toObjectId(current.model, current.id),
        ...reference,
        active: current.active === undefined ? { $exists: false } : current.active,
        tenant: { $exists: false },
        publicApplicationSurfaceCodes: { $exists: false },
      },
      model: { tenant },
      options: { recursive: false, upsert: false },
    });
    const result = response?.result;
    if (response?.code !== "SUC_UPD_00000" || response.error || response.success === false ||
        response.failed === true || response.acknowledged === false ||
        (response.errors !== undefined && (!Array.isArray(response.errors) || response.errors.length !== 0)) ||
        result?.acknowledged !== true || result.matchedCount !== 1 ||
        result.modifiedCount !== 1) this.refuse();
    this.assertAuthority(request, selection);
    const saved = await this.predecessor(selection);
    this.assertAuthority(request, selection);
    if (saved.id !== current.id || saved.model !== current.model || !saved.pinned) this.refuse();
    return { data: { updated: 1, retained: 0 } };
  },
};
