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
const { AsyncLocalStorage } = require("node:async_hooks");
const { NativeHumanAdministratorGroup } = require("../../../../../../../nodics.foundation/modules/nAuth/src/utils/enums");
const { confirmedGeneratedInsertRow } = require("../../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");
const approvals = new AsyncLocalStorage();
const installer = "ORDER_REVIEW_ADMISSION_POLICY";
const operations = ["DISPUTE", "REFUND"];
const reads = new WeakSet();
const writes = new WeakMap();
const updates = new WeakMap();
const observed = new Set();

/**
 * @module order/service/defaultOrderReviewPolicyService
 * @description Owns the explicit first-use Order review policy for one tenant and deployment.
 * @layer service
 * @owner order
 * @override Preserve retained case decisions and revocation, exact Store evidence and the separate Fulfillment gate.
 */
module.exports = {
  /** Refuses malformed, foreign or uncertain owner evidence. */
  fail: function () {
    SERVICE.DefaultOrderReviewAdmissionService.fail();
  },

  /** Validates bounded data identities without accepting prototype keys. */
  identifier: function (value) {
    return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9_.:@-]{0,192}$/.test(value) &&
      !["__proto__", "constructor", "prototype"].includes(value);
  },

  /** Validates the reviewed policy independently of current module availability. */
  decisions: function (value) {
    if (!value || !Object.keys(value).length || !Object.keys(value).every(operation => operations.includes(operation)))
      this.fail();
    for (const [operation, policy] of Object.entries(value)) {
      if (!policy || Object.keys(policy).sort().join(",") !== "orderCodePrefixes,stores" ||
          !Array.isArray(policy.orderCodePrefixes) || policy.orderCodePrefixes.length > 100 ||
          !policy.orderCodePrefixes.every(prefix => this.identifier(prefix)) ||
          new Set(policy.orderCodePrefixes).size !== policy.orderCodePrefixes.length ||
          !Array.isArray(policy.stores) || policy.stores.length > 100 ||
          new Set(policy.stores.map(store => store?.storeCode)).size !== policy.stores.length) this.fail();
      for (const store of policy.stores) {
        if (!store || !Object.keys(store).every(key => ["storeCode", "moduleName", "ownerPort"].includes(key)) ||
            !this.identifier(store.storeCode) || store.moduleName !== undefined && !this.identifier(store.moduleName) ||
            store.ownerPort !== undefined && (operation !== "REFUND" || !this.identifier(store.ownerPort))) this.fail();
      }
    }
    return structuredClone(value);
  },

  /** Resolves current active Stores, without admitting a disabled operation or inventing a Store. */
  project: function (decision) {
    const selected = decision.stores.filter(store => store.moduleName === undefined ||
      SERVICE.DefaultModuleService.isLocalModuleActive(store.moduleName) === true);
    return {
      orderCodePrefixes: decision.orderCodePrefixes,
      storeCodes: Object.fromEntries(selected.map(store => [store.storeCode, true])),
      ownerByStore: Object.fromEntries(selected.filter(store => store.ownerPort)
        .map(store => [store.storeCode, store.ownerPort])),
    };
  },

  /** Validates the original nImport release identity retained by the private record. */
  release: function (source) {
    if (!source || !this.identifier(source.moduleName) || !/^\d+\.\d+\.\d+$/.test(source.version || "") ||
        !/^[a-f0-9]{64}$/.test(source.checksum || "") ||
        !this.identifier(source.releaseCode) || !source.releaseCode.startsWith(source.moduleName + ":")) this.fail();
    return Object.fromEntries(["moduleName", "releaseCode", "version", "checksum"].map(key => [key, source[key]]));
  },

  /** Derives a private tenant identity from the existing exact Order deployment. */
  identity: function (tenant, placement) {
    if (!this.identifier(tenant)) this.fail();
    return "order-review-policy:" + SERVICE.DefaultOrderRefundExceptionService.digest([placement, tenant]);
  },

  /** Returns an exact retained owner record or an acknowledged original absence. */
  read: async function (request, placement) {
    const code = this.identity(request.tenant, placement);
    const repository = SERVICE.DefaultOrderReviewPolicyRecordService;
    if (typeof repository?.get !== "function") this.fail();
    const [record] = await SERVICE.DefaultOrderRefundExceptionService.rows({ get: async input => {
      reads.add(input);
      try {
        return await repository.get(input);
      } finally {
        reads.delete(input);
      }
    } }, request, { code, tenant: request.tenant });
    if (!equal(placement, SERVICE.DefaultOrderReviewAdmissionService.placement())) this.fail();
    if (!record) {
      if (observed.has(code)) this.fail();
      return null;
    }
    if (record.active !== true || record.code !== code || record.tenant !== request.tenant ||
        !equal(record.placement, placement) || !equal(record.source, this.release(record.source))) this.fail();
    observed.add(code);
    const policy = { code, tenant: request.tenant, active: true, placement,
      decisions: this.decisions(record.decisions), source: record.source };
    if (record.selectorHistory !== undefined) {
      if (!Array.isArray(record.selectorHistory) || record.selectorHistory.length === 0 ||
          record.selectorHistory.some(entry => !equal(entry.source, this.release(entry.source)) ||
            entry.source.releaseCode !== record.source.releaseCode || !this.identifier(entry.fromModule) ||
            !this.identifier(entry.toModule) || entry.fromModule === entry.toModule || !this.identifier(entry.reviewedBy) ||
            !this.identifier(entry.enterpriseCode) || !equal(entry.decisions, this.decisions(entry.decisions)))) this.fail();
      policy.selectorHistory = structuredClone(record.selectorHistory);
    }
    return policy;
  },

  /** Restricts generated persistence to the exact prepared owner input. */
  guardRead: function (request) {
    if (!reads.has(request)) this.fail();
    return true;
  },

  /** Guards the exact insert request and rechecks review scope before storage. */
  guardSave: function (request) {
    const evidence = writes.get(request);
    if (!evidence) this.fail();
    evidence.check();
    if (request.tenant !== evidence.model.tenant || !equal(request.authData, evidence.auth) ||
        request.options?.insertOnly !== true || !request.model ||
        !equal(evidence.model, Object.fromEntries(Object.keys(evidence.model)
          .map(key => [key, request.model[key]])))) this.fail();
    return true;
  },

  /** Projects first-use admission after any individual retained decision. */
  firstUse: async function (request, operation, configured) {
    if (!operations.includes(operation) || configured.enabled !== undefined && configured.enabled !== true) this.fail();
    if (operation === "REFUND" && CONFIG.get("runtimeRole")?.publication !== "OPERATIONAL") this.fail();
    const owner = SERVICE.DefaultOrderReviewAdmissionService;
    const record = await this.read(request, owner.placement());
    if (!record) {
      if (configured.enabled !== true) this.fail();
      return { policy: configured, governed: false };
    }
    if (!Object.hasOwn(record.decisions, operation)) this.fail();
    return { policy: { ...this.project(record.decisions[operation]), enabled: true }, governed: true };
  },

  /** Confirms the original human, request tenant and independent operation permissions. */
  scope: function (request, decisionOperations) {
    const auth = request.authData || {};
    const role = CONFIG.get("runtimeRole")?.code;
    const security = SERVICE.DefaultSecuredRequestPipelineService;
    const placement = SERVICE.DefaultOrderReviewAdmissionService.placement();
    const ent = auth.enterpriseCode || auth.entCode;
    const permissions = security.getGrantedPermissions(request);
    const dedicatedAdministrator = auth.tenant !== (CONFIG.get("defaultTenant") || "default") &&
      auth.authenticationMethod === "PASSWORD" && !auth.sessionContext && !auth.externalIdentityLinkCode &&
      security.getEffectiveUserGroupCodes?.(auth.userGroups || []).some(group => NativeHumanAdministratorGroup.definition.includes(group)) &&
      permissions.includes("profile.enterpriseAccess.assign");
    if (!this.identifier(role) || !this.identifier(request.tenant) || !this.identifier(ent) ||
        auth.principalType !== "human" || auth.tokenType !== "access" || auth.isSystem || auth.runtimeScope ||
        !this.identifier(auth.loginId) || request.tenant !== auth.tenant ||
        [auth.tenantCode, request.tenantCode].some(value => value !== undefined && value !== auth.tenant) ||
        [auth.enterpriseCode, auth.entCode, request.enterpriseCode, request.entCode].some(value => value !== undefined && value !== ent) ||
        (security.hasPlatformFullAccess?.(request) !== true && !dedicatedAdministrator) ||
        !["import.sample.run", "commerce.dispute.review", ...(decisionOperations.includes("REFUND") ? ["commerce.refund.execute"] : [])]
          .every(permission => security.isPermissionGranted(permission, permissions, {}))) this.fail();
    return { placement, role, tenant: request.tenant, auth: structuredClone(auth) };
  },

  /** Compares authored admission with the proposed owner projection before the first install. */
  migration: function (decisions, tenant) {
    const policies = {};
    for (const operation of operations) {
      const configured = SERVICE.DefaultOrderReviewAdmissionService.operationPolicy(operation, tenant);
      const selected = Object.hasOwn(decisions, operation);
      if (configured.enabled !== undefined && configured.enabled !== selected ||
          selected && operation === "REFUND" && CONFIG.get("runtimeRole")?.publication !== "OPERATIONAL") this.fail();
      if (!selected) continue;
      const { orderCodePrefixes, storeCodes, ownerByStore } = configured;
      const hasPolicy = orderCodePrefixes?.length || Object.keys(storeCodes || {}).length || Object.keys(ownerByStore || {}).length;
      const effective = this.project(decisions[operation]);
      if (hasPolicy && (!equal(orderCodePrefixes || [], effective.orderCodePrefixes) ||
          !equal(Object.fromEntries(Object.entries(storeCodes || {}).filter(([, allowed]) => allowed === true)), effective.storeCodes) ||
          !equal(Object.fromEntries(Object.entries(ownerByStore || {}).filter(([, owner]) => owner != null)), effective.ownerByStore))) this.fail();
      policies[operation] = structuredClone({ orderCodePrefixes, storeCodes, ownerByStore, effective });
    }
    return policies;
  },

  /** Binds the original authenticated operator to one exact predecessor and one sealed successor. */
  approvedTransition: async function (request, install) {
    const scope = this.scope(request, []);
    const body = request.httpRequest?.body;
    if (typeof install !== "boolean" || scope.placement.publication !== "OPERATIONAL" || !body ||
        Object.keys(body).sort().join(",") !== "confirmed,fromModule,previous,releaseCode,successor,toModule" ||
        body.confirmed !== true || !this.identifier(body.fromModule) || !this.identifier(body.toModule) ||
        body.fromModule === body.toModule || !/^[A-Za-z][A-Za-z0-9._-]{0,127}:[A-Za-z][A-Za-z0-9_-]{0,127}$/.test(body.releaseCode) ||
        Object.keys(request.httpRequest.query || {}).length) this.fail();
    const releases = SERVICE.DefaultDataReleaseService;
    const source = { moduleName: body.releaseCode.split(":")[0], releaseCode: body.releaseCode };
    for (const pin of [body.previous, body.successor]) {
      if (!pin || Object.keys(pin).sort().join(",") !== "checksum,version") this.fail();
      this.release({ ...source, ...pin });
    }
    if (releases.compareVersions(body.successor.version, body.previous.version) <= 0 ||
        body.successor.checksum === body.previous.checksum) this.fail();
    const candidates = releases.discoverReleases("sample").filter(item => item.releaseCode === body.releaseCode);
    if (candidates.length !== 1 || candidates[0].installer !== installer ||
        !equal(this.release(candidates[0]), { ...source, ...body.successor })) this.fail();
    const approval = { scope, command: structuredClone(body), active: true };
    const dispatch = mode => releases.dispatchGovernedRelease({ originalRequest: request,
      authorization: request.httpRequest.headers.authorization, dataType: "sample", mode,
      releaseRequest: { releaseCodes: [body.releaseCode], expectedReleases: { [body.releaseCode]: body.successor.version } },
    });
    return approvals.run(approval, async () => {
      try {
        const preview = await dispatch("preflight");
        if (!approval.prepared || !equal(scope, this.scope(request, [])) || !equal(body, approval.command) ||
            preview?.data?.validation?.ready !== true) this.fail();
        const completed = await this.confirmTransitionPreview(request, candidates[0], approval, preview);
        if (!install || completed) return preview;
        const result = await dispatch("execute");
        approval.prepared = null;
        const current = await dispatch("preflight");
        if (!await this.confirmTransitionPreview(request, candidates[0], approval, current) ||
            !equal(scope, this.scope(request, [])) || !equal(body, approval.command)) this.fail();
        return result;
      } finally {
        approval.active = false;
      }
    });
  },

  /** Reads the unique physical nImport receipt for this signed tenant, environment and release family. */
  transitionReceipt: async function (tenant, release, placement) {
    const releases = SERVICE.DefaultDataReleaseService;
    const code = releases.installationCode(tenant, release);
    const receipts = (await releases.getInstallations(tenant)).filter(item => item.code === code);
    const [receipt] = receipts;
    if (receipts.length !== 1 || receipt.active !== true || receipt.tenant !== tenant ||
        receipt.environment !== placement.environment || receipt.destinationRole !== release.destinationRole ||
        receipt.owningDomain !== "order" || receipt.releaseCode !== release.releaseCode ||
        receipt.moduleName !== release.moduleName || receipt.dataType !== "sample") this.fail();
    return receipt;
  },

  /** Distinguishes committed installation from in-flight, failed or unrelated skipped work. */
  confirmTransitionPreview: async function (request, release, approval, preview) {
    const { command, prepared, scope } = approval;
    const { releases, tenant, validation } = preview?.data || {};
    const current = releases?.[0];
    if (!approval.active || !equal(scope, this.scope(request, [])) ||
        !equal(request.httpRequest.body, command) || tenant !== scope.tenant || validation?.ready !== true ||
        releases?.length !== 1 || current.releaseCode !== release.releaseCode ||
        current.version !== command.successor.version || current.checksum !== command.successor.checksum) this.fail();
    const receipt = await this.transitionReceipt(tenant, release, scope.placement);
    if (receipt.version !== current.installedVersion || receipt.checksum !== current.installedChecksum) this.fail();
    if (receipt.status === "CURRENT" && receipt.version === command.successor.version &&
        receipt.checksum === command.successor.checksum && current.status === "CURRENT" &&
        prepared === "CURRENT" && validation.skipped === true) return true;
    if (receipt.version !== command.previous.version || receipt.checksum !== command.previous.checksum ||
        validation.skipped !== false || !["READY", "CURRENT"].includes(prepared) ||
        !(receipt.status === "CURRENT" && current.status === "UPDATE_AVAILABLE" ||
          receipt.status === "FAILED" && current.status === "FAILED" &&
          receipt.availableVersion === command.successor.version && receipt.availableChecksum === command.successor.checksum)) this.fail();
    // A FAILED attempt already replaced the original execution ID. Only CURRENT proves its provenance.
    if (receipt.status === "CURRENT" && this.identifier(receipt.executionId) &&
        Number.isSafeInteger(receipt.revision) && receipt.revision > 0) {
      approval.originalInstallation = { executionId: receipt.executionId, revision: receipt.revision };
    }
    return false;
  },

  /** Verifies the active selector owner independently of the Sample and excludes concurrent owners. */
  assertSelectorOwner: function (transition, placement) {
    const owners = SERVICE.DefaultDeploymentModuleOwnershipService.selectedModuleMetadata(
      "orderReviewSelectorPredecessor", placement.publication).filter(entry => entry.value === transition.fromModule);
    if (owners.length !== 1 || owners[0].moduleName !== transition.toModule ||
        SERVICE.DefaultModuleService.isLocalModuleActive(transition.toModule) !== true ||
        SERVICE.DefaultModuleService.isLocalModuleActive(transition.fromModule) === true) this.fail();
  },

  /** Proves that the original private decisions and nImport receipt exactly match the promised predecessor. */
  predecessor: async function (request, retained, model, transition) {
    if (!transition || retained.source.moduleName !== model.source.moduleName ||
        retained.source.releaseCode !== model.source.releaseCode) this.fail();
    const prior = transition.previous;
    if (retained.source.version !== prior.version || retained.source.checksum !== prior.checksum) this.fail();
    this.assertSelectorOwner(transition, model.placement);
    const expected = structuredClone(model.decisions);
    let selectors = 0;
    for (const policy of Object.values(expected)) {
      for (const store of policy.stores) {
        if (store.moduleName === transition.fromModule) this.fail();
        if (store.moduleName === transition.toModule) {
          store.moduleName = transition.fromModule;
          selectors++;
        }
      }
    }
    if (!selectors || !equal(expected, retained.decisions)) this.fail();
    const releases = SERVICE.DefaultDataReleaseService;
    const receipt = await this.transitionReceipt(request.tenant, request.contribution, model.placement);
    const executing = releases.isContributionExecution(request, installer);
    if (receipt.version !== prior.version || receipt.checksum !== prior.checksum ||
        (executing ? receipt.status !== "RUNNING" || receipt.availableVersion !== model.source.version ||
          receipt.availableChecksum !== model.source.checksum : !["CURRENT", "FAILED"].includes(receipt.status))) this.fail();
    const original = approvals.getStore()?.originalInstallation;
    if (executing && original) {
      if (!this.identifier(receipt.executionId) || receipt.executionId === original.executionId ||
          receipt.revision !== original.revision + 1) this.fail();
      return structuredClone(original);
    }
  },

  /** Checks the private update, exact predecessor and claim again at the generated persistence boundary. */
  guardUpdate: function (request) {
    const proof = updates.get(request);
    if (!proof) this.fail();
    proof.check();
    if (request.tenant !== proof.tenant || !equal(request.authData, proof.auth) ||
        !equal(request.query, proof.query) || !equal(request.model, proof.model) ||
        request.options?.upsert !== false || request.options.returnModified !== false ||
        request.options.recursive !== false) this.fail();
    return true;
  },

  /** Prepares a first adoption, exact replay or an independently attested selector-only successor. */
  prepare: async function (request) {
    const contribution = structuredClone(request.contribution), source = this.release(contribution);
    const initial = this.scope(request, []);
    if (contribution.installer !== installer || contribution.owningDomain !== "order" ||
        contribution.dataType !== "sample" || contribution.selectionPolicy !== "EXPLICIT" ||
        contribution.lifecycle !== "REFERENCE" || contribution.destinationRole !== initial.role) this.fail();
    const releases = SERVICE.DefaultDataReleaseService;
    const data = await releases.readContributionPayload(contribution, installer, "orderReviewPolicy.json");
    const fields = data?.contractVersion === 2 ? "contractVersion,decisions,placement,tenants" : "contractVersion,decisions,placement,tenant";
    if (!data || Object.keys(data).sort().join(",") !== fields ||
        !releases.matchesContributionTenant(data, initial.tenant) || !equal(data.placement, initial.placement)) this.fail();
    const decisions = this.decisions(data.decisions);
    const approval = approvals.getStore(), transition = approval?.command;
    if (approval && (approval.active !== true || !equal(approval.scope, initial) ||
        transition.releaseCode !== source.releaseCode || transition.successor.version !== source.version ||
        transition.successor.checksum !== source.checksum)) this.fail();
    const approvedOperations = Object.keys(decisions);
    const scope = this.scope(request, approvedOperations);
    if (!equal(initial, scope)) this.fail();
    const model = { code: this.identity(scope.tenant, scope.placement), tenant: scope.tenant,
      active: true, placement: scope.placement, decisions, source };
    const retained = await this.read(request, scope.placement);
    if (approval && !retained) this.fail();
    if (retained?.selectorHistory) model.selectorHistory = structuredClone(retained.selectorHistory);
    const replacing = retained && !equal(retained, model);
    if (replacing) {
      const originalInstallation = await this.predecessor(request, retained, model, transition);
      model.selectorHistory = [...(model.selectorHistory || []), {
        source: retained.source, decisions: retained.decisions, fromModule: transition.fromModule, toModule: transition.toModule,
        ...(originalInstallation ? { originalInstallation } : {}), reviewedBy: scope.auth.loginId,
        enterpriseCode: scope.auth.enterpriseCode || scope.auth.entCode,
      }];
    }
    if (approval && !replacing) {
      const last = retained.selectorHistory?.at(-1);
      if (last?.source?.version !== transition.previous.version || last.source.checksum !== transition.previous.checksum ||
          last.fromModule !== transition.fromModule || last.toModule !== transition.toModule) this.fail();
    }
    if (approval) approval.prepared = replacing ? "READY" : "CURRENT";
    const migration = !retained || replacing ? this.migration(decisions, scope.tenant) : null;
    const check = () => {
      if (approval && (!approval.active || approvals.getStore() !== approval)) this.fail();
      if (replacing) this.assertSelectorOwner(transition, model.placement);
      if (!equal(scope, this.scope(request, approvedOperations)) || !equal(contribution, request.contribution) ||
          migration && !equal(migration, this.migration(decisions, scope.tenant))) this.fail();
    };
    check();
    return { model, retained, replacing, check };
  },

  /** Reports exact owner adoption readiness without a write. */
  preflightContribution: async function (request) {
    const { retained, replacing } = await this.prepare(request);
    return { ready: true, data: { status: retained && !replacing ? "CURRENT" : "READY" } };
  },

  /** Installs the exact reviewed owner record once and demands durable readback. */
  installContribution: async function (request) {
    const { model, retained, replacing, check } = await this.prepare(request);
    if (replacing) {
      const releases = SERVICE.DefaultDataReleaseService;
      const verifyClaim = () => {
        check();
        if (!releases.isContributionExecution(request, installer)) this.fail();
      };
      verifyClaim();
      const input = { ...SERVICE.DefaultOrderDisputeService.storage(request), query: structuredClone(retained),
        model: { decisions: model.decisions, source: model.source, selectorHistory: model.selectorHistory },
        options: { upsert: false, recursive: false, returnModified: false } };
      updates.set(input, { check: verifyClaim, tenant: model.tenant, query: structuredClone(input.query),
        model: structuredClone(input.model), auth: structuredClone(input.authData) });
      try {
        SERVICE.DefaultOrderRefundExceptionService.assertWrite(await SERVICE.DefaultOrderReviewPolicyRecordService.update(input));
      } finally {
        updates.delete(input);
      }
      if (!equal(await this.read(request, model.placement), model)) this.fail();
      verifyClaim();
      return { data: { status: "INSTALLED" } };
    }
    if (retained) return { data: { status: "CURRENT" } };
    const input = { ...SERVICE.DefaultOrderDisputeService.storage(request), model: structuredClone(model),
      options: { insertOnly: true, recursive: false, returnModified: false } };
    writes.set(input, { model, check, auth: structuredClone(input.authData) });
    try {
      const result = await SERVICE.DefaultOrderReviewPolicyRecordService.save(input);
      const saved = confirmedGeneratedInsertRow(result);
      if (!saved || Object.entries(model).some(([key, value]) => !equal(saved[key], value))) this.fail();
    } finally {
      writes.delete(input);
    }
    if (!equal(await this.read(request, model.placement), model)) this.fail();
    check();
    return { data: { status: "INSTALLED" } };
  },
};
