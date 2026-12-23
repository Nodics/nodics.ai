/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
/**
 * @module wasteCore/service/defaultWasteOpeningSampleContributionService
 * @description Validates and installs a reviewed opening sample through the qualified Waste owners.
 * @layer service
 * @owner wasteCore
 * @override Extend the installer through the loaded service while preserving release, actor,
 * owner, evidence, concurrency and exact readback requirements.
 */
const { isDeepStrictEqual } = require("node:util");
const { posix } = require("node:path");
const { isCompleteGeneratedFind, confirmedGeneratedInsertRow } = require("nodics.foundation/modules/nDatabase/database/src/utils/utils");

module.exports = {
  /**
   * Rejects an unqualified or conflicting opening sample through the owned status definition.
   * @param {string} message Bounded prerequisite or validation diagnostic.
   * @throws {CLASSES.NodicsError} The opening sample cannot proceed.
   */
  rejectSample: function (message) {
    throw new CLASSES.NodicsError({ code: "ERR_WASTE_OPENING_SAMPLE", message });
  },

  /**
   * Checks all approved values against the generated owner readback.
   * @param {Object} row Current owner row, if present.
   * @param {Object} expected Expected opening illustration.
   * @returns {boolean} True when all approval fields match exactly.
   */
  matchesExpected: function (row, expected) {
    return !!row && Object.keys(expected).every(key => isDeepStrictEqual(row[key], expected[key]));
  },

  /**
   * Reads an opening illustration or prerequisite through the exact owner.
   * @param {Object} request Original scoped request with tenant and actor.
   * @param {string} schema Exact owner schema.
   * @param {string} code Exact record identity.
   * @param {string} [dependencyOwner] Co-located module owning a prerequisite.
   * @returns {Promise<Object|undefined>} A uniquely acknowledged row or an acknowledged absence.
   */
  readRecord: async function (request, schema, code, dependencyOwner) {
    const store = SERVICE.DefaultWastePersistenceService;
    const lookup = {
      tenant: request.tenant, authData: request.authData, query: { code }, searchOptions: { pageSize: 2, pageNumber: 1 },
      options: { recursive: false, skipItemCache: true },
    };
    const response = dependencyOwner ? await SERVICE.DefaultModuleService.invokeModule({
      moduleName: dependencyOwner, targetAuthority: { publication: "OPERATIONAL", server: NODICS.getServerName() },
      serviceName: "Default" + schema[0].toUpperCase() + schema.slice(1) + "Service",
      operationName: "get", request: lookup,
    }) : await store.repository(schema).get({ ...lookup, ...store.context(request) });
    if (!isCompleteGeneratedFind(response, 1))
      this.rejectSample("Opening sample read is unconfirmed for " + schema);
    const [row] = response.result;
    if (row && (row.code !== code || (row.tenant !== undefined && row.tenant !== request.tenant)))
      this.rejectSample("Opening sample identity is ambiguous for " + schema);
    return row;
  },

  /**
   * Reads payload basenames from the approved manifest, with the reviewed filename override.
   * @param {Object} contribution Exact nImport release descriptor.
   * @param {Object} review Existing reviewed scope and checksum.
   * @param {Object} policy Owning installer's fixed identities and schema list.
   * @returns {Object} Filename per admitted schema.
   */
  payloadNames: function (contribution, review, { installer, schemas }) {
    if (review.files !== undefined) {
      if (!review.files || typeof review.files !== "object" || Array.isArray(review.files))
        this.rejectSample("Invalid opening sample filename overrides");
      return review.files;
    }
    const release = SERVICE.DefaultDataReleaseService.discoverManifestRelease(contribution, contribution.dataType);
    if (!release || release.invalidManifest || release.releaseCode !== contribution.releaseCode ||
        release.checksum !== review.checksum || release.installer !== installer ||
        !Array.isArray(release.declaredFiles))
      this.rejectSample("The approved opening sample manifest is unavailable");
    return Object.fromEntries(schemas.map(schema => {
      const file = this.declaredSchemaFile(release.declaredFiles, schema);
      if (!file) this.rejectSample("Opening sample requires one approved payload for " + schema);
      return [schema, posix.basename(file)];
    }));
  },

  /**
   * Finds the unique declared source path for one opening schema.
   * @param {string[]} files Manifest-qualified paths.
   * @param {string} schema Opening schema owned by the selected installer.
   * @returns {string|undefined} Original path when the manifest identifies a single match.
   */
  declaredSchemaFile: function (files, schema) {
    const suffix = schema[0].toUpperCase() + schema.slice(1) + "Data.json";
    const matches = files.filter(file => {
      const name = posix.basename(file);
      return name === schema + "Data.json" || name.endsWith(suffix);
    });
    return matches.length === 1 ? matches[0] : undefined;
  },

  /** Checks the employee on every write, including recovery of a partial opening. */
  authorizeOpening: function (request) {
    const auth = request.authData;
    if (auth?.principalType !== "human" || auth.tokenType !== "access" || !auth.loginId || auth.isSystem ||
        auth.runtimeScope || !request.tenant || auth.tenant !== request.tenant)
      this.rejectSample("Opening sample requires an authenticated employee");
    const security = SERVICE.DefaultSecuredRequestPipelineService;
    const permissions = security.getGrantedPermissions(request);
    for (const grant of ["import.sample.run", "waste.review.approve"]) {
      if (!security.isPermissionGranted(grant, permissions, {})) this.rejectSample("Opening sample requires " + grant);
    }
  },

  /** Only the deployment's bootstrap Enterprise owns unassigned reference illustrations. Profile supplies placement. */
  openingDestination: function (request, review) {
    const enterprise = review?.enterprise ?? CONFIG.get("defaultEnterprise");
    const tenant = NODICS.getTenantForEnterprise(enterprise);
    const auth = request.authData;
    if (!enterprise || !tenant || tenant !== request.tenant || (review ? review.tenant !== tenant :
        tenant !== CONFIG.get("defaultTenant") || CONFIG.get("defaultAuthDetail", tenant)?.entCode !== enterprise) ||
        (auth.entCode || auth.enterpriseCode) !== enterprise ||
        [auth.enterpriseCode, request.entCode, request.enterpriseCode, request.enterprise?.code]
          .some(value => value !== undefined && value !== enterprise) ||
        [auth.tenantCode, request.tenantCode, request.enterprise?.tenant?.code].some(value => value !== undefined && value !== tenant))
      this.rejectSample("Select the reviewed Local opening sample with the authorized tenant and enterprise");
    return enterprise;
  },

  /** Allows an administrator to inspect or suspend only this Enterprise's selected Local opening release. */
  openingControl: async function (request, change = false) {
    const owner = SERVICE.DefaultRuntimeReceiverApprovalService;
    const command = structuredClone(request.payload);
    const fields = change ? ["checksum", "enabled", "expectedRevision", "reason", "releaseCode"] : ["checksum", "releaseCode"];
    if (!command || !isDeepStrictEqual(Object.keys(command).sort(), fields))
      this.rejectSample("Select an exact opening release");
    const { releaseCode, checksum } = command;
    const authorize = () => owner.administration(request, "wasteInternal", "waste.review.approve", change,
      { moduleName: "wasteCore", scopeCode: "openingSamples", enterpriseCode: this.openingDestination(request) });
    const access = authorize();
    const validate = () => {
      if (owner !== SERVICE.DefaultRuntimeReceiverApprovalService || !isDeepStrictEqual(access, authorize()) ||
          !isDeepStrictEqual(command, request.payload)) this.rejectSample("Opening authorization changed");
      const matches = SERVICE.DefaultDataReleaseService.discoverReleases("sample").filter(item => item.releaseCode === releaseCode);
      const [item] = matches;
      if (matches.length !== 1 || item.invalidManifest || item.checksum !== checksum ||
          !["WASTE_OPENING_ASSETS", "WASTE_OPENING_IMPACT"].includes(item.installer) ||
          item.selectionPolicy !== "EXPLICIT" || item.lifecycle !== "REFERENCE" ||
          !isDeepStrictEqual(item.environmentScope, ["LOCAL"]) || CONFIG.get("environment")?.class !== "LOCAL" ||
          CONFIG.get("runtimeRole")?.publication !== "OPERATIONAL")
        this.rejectSample("Select one Local opening release");
      return this.openingDestination(request);
    };
    const target = { enterprise: validate(), releaseCode };
    const args = [request, "wasteCore", "openingSamples", target];
    const verify = () => {
      if (validate() !== target.enterprise) this.rejectSample("Opening destination changed");
    };
    const state = change ? await owner.changeOperationControl(...args, command, verify, access) : await owner.operationControl(...args);
    verify();
    return { ...target, checksum, canChange: access.canChange, suspended: state.enabled === false, revision: state.revision };
  },

  /** Existing receiver decisions stay decisive. Fresh reference imports use the verified employee selection. */
  reviewApproval: async function (request) {
    const owner = SERVICE.DefaultRuntimeReceiverApprovalService;
    const contribution = structuredClone(request.contribution);
    const { releaseCode } = contribution;
    const legacy = structuredClone(CONFIG.get("wasteOpeningSamples", request.authData.tenant)?.reviewed?.[releaseCode]);
    let proof;
    try {
      proof = await owner.open(request, "wasteCore", "openingSamples");
    } catch {
      this.rejectSample("Opening sample approval is unavailable");
    }
    const matches = proof.entries.filter(entry => entry?.releaseCode === releaseCode);
    if (proof.entries.length && matches.length !== 1) this.rejectSample("The selected opening release is not approved");
    const selected = matches[0];
    if (selected && (legacy && !["checksum", "tenant", "enterprise"].every(key => legacy[key] === selected[key])))
      this.rejectSample("Opening sample approval conflicts with the previous review");
    const previous = selected ? { ...selected, files: legacy?.files } : legacy;
    const enterprise = this.openingDestination(request, previous);
    const review = previous ?? { enterprise, tenant: request.tenant, checksum: contribution.checksum };
    const target = { enterprise, releaseCode };
    const control = await owner.operationControl(request, "wasteCore", "openingSamples", target);
    if (control.enabled === false) this.rejectSample("Opening sample is suspended");
    return {
      review,
      assertCurrent: async () => {
        try {
          const current = await owner.operationControl(request, "wasteCore", "openingSamples", target);
          if (!isDeepStrictEqual(control, current)) this.rejectSample("Opening sample suspension changed");
          await owner.assertCurrent(proof, request, "wasteCore", "openingSamples");
        } catch {
          this.rejectSample("Opening sample approval changed");
        }
        this.authorizeOpening(request);
        if (enterprise !== this.openingDestination(request, previous) ||
            !isDeepStrictEqual(contribution, request.contribution) ||
            !isDeepStrictEqual(legacy, CONFIG.get("wasteOpeningSamples", request.authData.tenant)?.reviewed?.[releaseCode]))
          this.rejectSample("Opening sample approval changed");
      },
    };
  },

  /**
   * Qualifies the complete release and snapshots each selected row without writing.
   * @param {Object} request Original nImport request and selected release.
   * @param {Object} policy Owning installer's fixed identities, schemas and prerequisite modules.
   * @returns {Promise<Object>} Approved request rows, exact retained evidence and review check.
   */
  plan: async function (request, policy) {
    const { owner, installer, schemas, dependencies } = policy;
    const { contribution, authData: auth } = request;
    if (!contribution?.releaseCode || contribution.installer !== installer ||
        contribution.owningDomain !== owner || contribution.dataType !== "sample" ||
        contribution.selectionPolicy !== "EXPLICIT" || contribution.lifecycle !== "REFERENCE" ||
        !isDeepStrictEqual(contribution.environmentScope, ["LOCAL"]) ||
        CONFIG.get("environment")?.class !== "LOCAL" || CONFIG.get("runtimeRole")?.publication !== "OPERATIONAL" ||
        auth?.tenant !== request.tenant || auth?.principalType !== "human" ||
        !auth.loginId || auth.tokenType !== "access" || auth.isSystem)
      this.rejectSample("Select the reviewed Local opening sample with the authorized tenant and enterprise");
    this.authorizeOpening(request);
    const { review, assertCurrent } = await this.reviewApproval(request);
    if (!review || review.checksum !== contribution.checksum || review.tenant !== request.tenant ||
        (auth.entCode || auth.enterpriseCode) !== review.enterprise ||
        [auth.enterpriseCode, request.entCode, request.enterpriseCode].some(value => value !== undefined && value !== review.enterprise))
      this.rejectSample("Select the reviewed Local opening sample with the authorized tenant and enterprise");
    for (const moduleName of [owner, ...dependencies]) {
      if (!SERVICE.DefaultModuleService.isLocalModuleActive(moduleName))
        this.rejectSample("Opening samples require co-located operational owner " + moduleName);
    }
    const files = this.payloadNames(contribution, review, policy);
    const result = [];
    for (const schema of schemas) {
      const model = NODICS.getModels(owner, request.tenant)?.[UTILS.createModelName(schema)];
      if (!NODICS.getActiveModules().includes(owner) || !model || model.versioned || model.primaryKey !== "code" ||
          typeof model.compareAndSetItem !== "function") this.rejectSample("Activate the owning Waste model for " + schema);
      const indexes = await SERVICE.DefaultDatabaseModelHandlerService.inspectIndexes(model);
      if (!indexes?.indexes?.some(index => index.unique && !index.sparse && !index.partialFilterExpression &&
          (!index.collation || index.collation.locale === "simple") && index.key?.code === 1 &&
          Object.keys(index.key).every(key => ["tenant", "code"].includes(key))))
        this.rejectSample("Opening sample requires a unique code index on " + schema);
      const managed = SERVICE.DefaultModelConcurrencyService.getField(model.rawSchema);
      if (managed !== (schema === "wasteAsset" ? "revision" : undefined)) this.rejectSample("Unexpected revision policy for " + schema);
      const payload = await SERVICE.DefaultDataReleaseService.readContributionPayload(contribution, installer, files[schema]);
      const rows = Object.values(payload || {});
      if (!rows.length || rows.length > 500 || new Set(rows.map(row => row?.code)).size !== rows.length)
        this.rejectSample("Opening sample requires distinct records for " + schema);
      for (const row of rows) {
        if (typeof row?.code !== "string" || !row.code || row.revision !== 0 || row.active !== true || row.metadata?.sample !== true ||
            schema === "wasteImpactResult" && (row.calculationStatus !== "ESTIMATED" || row.metadata.publicClaimAllowed !== false) ||
            schema === "wasteAssetOwnershipEvent" && row.transferType !== "CREATE")
          this.rejectSample("Invalid opening illustration for " + schema);
        const expected = managed ? { ...row, revision: 1 } : row;
        const existing = await this.readRecord(request, schema, row.code);
        if (existing && !this.matchesExpected(existing, expected)) this.rejectSample("Opening sample conflicts with existing " + schema + " " + row.code);
        result.push({ schema, row, expected, managed, existing });
      }
    }
    await assertCurrent();
    return { items: result, assertCurrent };
  },

  /**
   * Verifies required approved source records and returns the required write order.
   * @param {Object} request Original scoped request.
   * @param {Object[]} items Approved rows from the current plan.
   * @returns {Promise<Object[]>} Rows in owner order, with asset event preceding its asset.
   */
  verifySources: async function (request, items) {
    const events = new Map(items.filter(item => item.schema === "wasteAssetOwnershipEvent")
      .map(item => [item.row.assetCode, item]));
    const assets = items.filter(item => item.schema === "wasteAsset");
    const ordered = [];
    if (assets.length !== events.size || events.size !== items.filter(item => item.schema === "wasteAssetOwnershipEvent").length) this.rejectSample("Opening assets require one creation event each");
    for (const item of items) {
      const { schema, row } = item;
      if (schema === "wasteAssetOwnershipEvent") continue;
      const submission = await this.readRecord(request, "wasteSubmission", row.sourceSubmissionCode || row.sourceRef?.code, "wasteSubmission");
      if ([submission, row].some(source => source?.enterpriseCode !== undefined &&
          source.enterpriseCode !== (request.authData.entCode || request.authData.enterpriseCode)) ||
          submission?.submissionStatus !== "APPROVED" || submission.metadata?.sample !== true ||
          submission.impactRef?.code !== (schema === "wasteImpactResult" ? row.code : row.impactRef?.code))
        this.rejectSample("Install the matching approved opening submission before " + row.code);
      if (schema === "wasteAsset") {
        const event = events.get(row.code)?.row;
        const verification = await this.readRecord(request, "wasteVerification", row.verificationRef?.code, "wasteVerification");
        const impact = await this.readRecord(request, "wasteImpactResult", row.impactRef?.code, "wasteImpact");
        if (event?.triggerRef?.code !== submission.code || !isDeepStrictEqual(event.toOwnerRef, row.originalOwnerRef) ||
            !isDeepStrictEqual(submission.submitterRef, row.originalOwnerRef) || verification?.submissionCode !== submission.code ||
            verification.verificationStatus !== "APPROVED" || impact?.sourceRef?.code !== submission.code ||
            impact.metadata?.sample !== true || impact.metadata?.publicClaimAllowed !== false)
          this.rejectSample("Install matching opening verification, impact and ownership evidence for " + row.code);
        ordered.push(events.get(row.code));
      }
      ordered.push(item);
    }
    return ordered;
  },

  /**
   * Reports readiness and exact current-row count without creating data.
   * @param {Object} request Original nImport preflight request.
   * @param {Object} policy Owning installer's fixed identities, schemas and prerequisite modules.
   * @returns {Promise<Object>} Read-only readiness and plan summary.
   */
  preflight: async function (request, policy) {
    const { items } = await this.plan(request, policy);
    return { ready: true, plan: { requiredLocalOwners: [policy.owner, ...policy.dependencies], count: items.length, current: items.filter(item => item.existing).length } };
  },

  /**
   * Requalifies preflight, verifies source evidence, and creates the missing approved rows.
   * @param {Object} request Original nImport install request.
   * @param {Object} policy Owning installer's fixed identities, schemas and prerequisite modules.
   * @returns {Promise<Object>} Approved row count after exact generated readback.
   * @sideEffects Writes only missing illustrative rows through their generated owners.
   */
  install: async function (request, policy) {
    const { items, assertCurrent: verifyScope } = await this.plan(request, policy);
    const assertCurrent = async () => {
      await verifyScope();
      if (!SERVICE.DefaultDataReleaseService.confirmedContribution(request, policy.installer))
        this.rejectSample("Confirm the exact opening sample contents through import");
    };
    await assertCurrent();
    const ordered = await this.verifySources(request, items);
    for (const { schema, row, existing, expected, managed } of ordered) {
      await assertCurrent();
      if (existing) continue;
      const store = SERVICE.DefaultWastePersistenceService;
      const model = { ...row };
      // Tokenless managed save can only create. On an existing row its CAS owner rejects the missing token.
      if (managed) delete model.revision;
      let saved;
      try {
        saved = await store.repository(schema).save({
          ...store.context(request), query: { code: row.code }, model,
          options: managed ? { recursive: false } : { recursive: false, insertOnly: true },
        });
      } catch (error) {
        if (!this.matchesExpected(await this.readRecord(request, schema, row.code), expected)) throw error;
        continue;
      }
      const created = confirmedGeneratedInsertRow(saved);
      if (!created || created.code !== row.code ||
          !this.matchesExpected(await this.readRecord(request, schema, row.code), expected)) this.rejectSample("Opening sample creation unconfirmed for " + row.code);
    }
    await assertCurrent();
    return { installed: items.length };
  },
};
