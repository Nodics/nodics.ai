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
const storeSelection = require('../../../../../baseCommerce/modules/store/src/utils/reviewedStoreSelection');
const selections = storeSelection.repository('DefaultOrderReviewSelectionService');
const review = require('../../../../../../../nodics.foundation/modules/nAuth/src/utils/reviewedCommand');

module.exports = {
  /** Allow only the exact private generated request during an owner operation. */
  selectionRead: function (request) { return selections.guard(request, 'get'); },
  /** Guard first insert. */
  selectionSave: function (request) { return selections.guard(request, 'save'); },
  /** Guard conditional replacement. */
  selectionUpdate: function (request) { return selections.guard(request, 'update'); },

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
      const shape = Object.keys(policy || {}).sort().join(",");
      if (shape === "orderCodePrefixes,stores") {
        // Historical policy bytes remain verifiable. Prefixes confer no first-use authority.
        if (!Array.isArray(policy.orderCodePrefixes) || policy.orderCodePrefixes.length > 100 ||
            !policy.orderCodePrefixes.every(prefix => this.identifier(prefix)) ||
            new Set(policy.orderCodePrefixes).size !== policy.orderCodePrefixes.length) this.fail();
      } else if (shape === "applicationStores,stores") {
        const origins = policy.applicationStores;
        if (!Array.isArray(origins) || origins.length > 100 ||
            origins.some(entry => Object.keys(entry || {}).sort().join(",") !== "applicationCode,storeCode" ||
              !this.identifier(entry.storeCode) || !this.identifier(entry.applicationCode)) ||
            new Set(origins.map(entry => JSON.stringify([entry.storeCode, entry.applicationCode]))).size !== origins.length) this.fail();
      } else this.fail();
      if (!Array.isArray(policy.stores) || policy.stores.length > 100 ||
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
      applicationStores: structuredClone(decision.applicationStores || []),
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
      if (!Array.isArray(record.selectorHistory) || !record.selectorHistory.length) this.fail();
      let successor = record.source;
      for (const entry of [...record.selectorHistory].reverse()) {
        if (!entry || !equal(entry.source, this.release(entry.source)) || entry.source.moduleName !== successor.moduleName ||
            !this.validSelectorChange(entry) || !this.identifier(entry.reviewedBy) || !this.identifier(entry.enterpriseCode) ||
            !equal(entry.decisions, this.decisions(entry.decisions))) this.fail();
        if (entry.replacePrefix) {
          if (!equal(entry.successor, successor) || entry.source.releaseCode === successor.releaseCode ||
              !this.identifier(entry.originalInstallation?.executionId) || !Number.isSafeInteger(entry.originalInstallation.revision) ||
              entry.originalInstallation.revision < 1) this.fail();
        } else if (entry.source.releaseCode !== successor.releaseCode) this.fail();
        successor = entry.source;
      }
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

  /** Preserve distinct physical Store and exact application origins. */
  selectedDecision: function (operation, entries) {
    const stores = entries.filter(entry => !Object.hasOwn(entry, 'applicationCode'));
    const applicationStores = entries.filter(entry => Object.hasOwn(entry, 'applicationCode'));
    return this.decisions({ [operation]: { stores, applicationStores } })[operation];
  },

  /** Review one Store at a time. Only Operational may approve physical refunds. */
  reviewStore: async function (request, purpose) {
    const operation = purpose === 'refund' ? 'REFUND' : 'DISPUTE';
    const scope = this.reviewScope(request, [operation]);
    const input = review.input(request, ['storeCode', 'applicationCode', 'physical']);
    const { storeCode, applicationCode } = input;
    const physical = input.physical === true;
    if (!['dispute','refund'].includes(purpose) || !this.identifier(storeCode) ||
        physical && (applicationCode || scope.placement.publication !== 'OPERATIONAL') ||
        !physical && !this.identifier(applicationCode) ||
        operation === 'REFUND' && scope.placement.publication !== 'OPERATIONAL') this.fail();
    const platform = () => SERVICE.DefaultSecuredRequestPipelineService.hasPlatformFullAccess(request) === true;
    const full = platform();
    const check = () => {
      if (!equal(scope, this.reviewScope(request, [operation])) || full !== platform() ||
          !equal(input, request.httpRequest?.body)) this.fail();
    };
    // Scoped administrators must prove the Store on every operation. Platform can still withdraw an inactive Store.
    const store = !full || input.action === 'enable' ? await storeSelection.resolve(request, storeCode, check) : undefined;
    const checkStore = () => {
      check();
      if (store && (store.code !== storeCode || !store.enterpriseCode || !full &&
          (store.enterpriseCode !== (scope.auth.enterpriseCode || scope.auth.entCode) ||
           !NODICS.getActiveEnterprises().includes(store.enterpriseCode) ||
           NODICS.getTenantForEnterprise(store.enterpriseCode) !== scope.tenant))) this.fail();
    };
    checkStore();
    const record = await this.read(request, scope.placement);
    const current = await selections.load(scope.tenant, operation, record);
    const initial = record?.decisions[operation];
    const entries = current.revision ? current.entries : [...(initial?.stores || []), ...(initial?.applicationStores || [])];
    const matches = item => item.storeCode === storeCode && (physical ? !item.applicationCode : item.applicationCode === applicationCode);
    const existing = entries.find(matches);
    const next = entries.filter(entry => !matches(entry));
    let source;
    if (input.action === 'enable') {
      if (physical) {
        if (SERVICE.DefaultModuleService.isLocalModuleActive('fulfillmentCore') !== true ||
            entries.some(row => row.storeCode === storeCode && row.applicationCode)) this.fail();
        next.push({ storeCode, moduleName: 'fulfillmentCore', ...(operation === 'REFUND' && { ownerPort: 'fulfillmentCore' }) });
      } else {
        const sales = SERVICE.DefaultStoreSalesChannelService;
        const candidates = scope.placement.publication === 'STAGED' ? sales.applicationSources() : sales.discoverSources();
        source = candidates.filter(row => row.applicationCode === applicationCode);
        if (!source.length || entries.some(row => row.storeCode === storeCode && !row.applicationCode)) this.fail();
        next.push({ storeCode, applicationCode });
      }
    }
    this.selectedDecision(operation, next);
    checkStore();
    const view = review.check(request, operation, input, { current, store, source },
      { Store: storeCode, Origin: physical ? 'Entire physical Store' : applicationCode,
        ...(store && { Merchant: store.enterpriseCode }), Access: existing ? 'Selected' : 'Not selected' },
      input.action === 'enable' ? !existing : !!existing);
    if (view) return view;
    if (!equal(record, await this.read(request, scope.placement)) ||
        store && !equal(store, await storeSelection.resolve(request, storeCode, check))) this.fail();
    return selections.save(current, record, next, scope.auth.loginId, input.action + ' ' + operation + ' ' + storeCode, checkStore);
  },

  /** Projects first-use admission after any individual retained decision. */
  firstUse: async function (request, operation, configured) {
    if (!operations.includes(operation) || configured.enabled !== undefined && configured.enabled !== true) this.fail();
    if (operation === "REFUND" && CONFIG.get("runtimeRole")?.publication !== "OPERATIONAL") this.fail();
    const owner = SERVICE.DefaultOrderReviewAdmissionService;
    const record = await this.read(request, owner.placement());
    if (SERVICE.DefaultOrderReviewSelectionService || typeof NODICS !== 'undefined' && NODICS.getModule?.('order')?.rawSchema?.orderReviewSelection) {
      const current = await selections.load(request.tenant, operation, record);
      if (current.revision) return { policy: { ...this.project(this.selectedDecision(operation, current.entries)), enabled: true }, governed: true };
    }
    if (!record) {
      if (configured.enabled !== true) this.fail();
      return { policy: { ...configured, applicationStores: [] }, governed: false };
    }
    if (!Object.hasOwn(record.decisions, operation)) this.fail();
    return { policy: { ...this.project(record.decisions[operation]), enabled: true }, governed: true };
  },

  /** Only importing or reconciling a signed policy release requires the Sample installer permission. */
  scope: function (request, decisionOperations) {
    const security = SERVICE.DefaultSecuredRequestPipelineService;
    if (!security.isPermissionGranted("import.sample.run", security.getGrantedPermissions(request), {})) this.fail();
    return this.reviewScope(request, decisionOperations);
  },

  /** Confirms the original human, request tenant and independent operation permissions. */
  reviewScope: function (request, decisionOperations) {
    const auth = request.authData || {};
    const role = CONFIG.get("runtimeRole")?.code;
    const security = SERVICE.DefaultSecuredRequestPipelineService;
    const placement = SERVICE.DefaultOrderReviewAdmissionService.placement();
    const ent = auth.enterpriseCode || auth.entCode;
    const { permissions, platform } = security.getAuthorizationView(request);
    const dedicatedAdministrator = auth.tenant !== (CONFIG.get("defaultTenant") || "default") &&
      auth.authenticationMethod === "PASSWORD" && !auth.sessionContext && !auth.externalIdentityLinkCode &&
      security.getEffectiveUserGroupCodes?.(auth.userGroups || []).some(group => NativeHumanAdministratorGroup.definition.includes(group));
    if (auth.accessRestriction !== undefined || auth.apiKeyScopes !== undefined ||
        !this.identifier(role) || !this.identifier(request.tenant) || !this.identifier(ent) ||
        auth.principalType !== "human" || auth.tokenType !== "access" || auth.isSystem || auth.runtimeScope ||
        !this.identifier(auth.loginId) || request.tenant !== auth.tenant ||
        [auth.tenantCode, request.tenantCode].some(value => value !== undefined && value !== auth.tenant) ||
        [auth.enterpriseCode, auth.entCode, request.enterpriseCode, request.entCode].some(value => value !== undefined && value !== ent) ||
        (!platform && !dedicatedAdministrator) ||
        !["commerce.dispute.review", ...(decisionOperations.includes("REFUND") ? ["commerce.refund.execute"] : [])]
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
      if (hasPolicy && (!equal(orderCodePrefixes || [], decisions[operation].orderCodePrefixes || []) ||
          !equal(Object.fromEntries(Object.entries(storeCodes || {}).filter(([, allowed]) => allowed === true)), effective.storeCodes) ||
          !equal(Object.fromEntries(Object.entries(ownerByStore || {}).filter(([, owner]) => owner != null)), effective.ownerByStore))) this.fail();
      policies[operation] = structuredClone({ orderCodePrefixes, storeCodes, ownerByStore, effective });
    }
    return policies;
  },

  /** Identifies the exact selector replacement signed by the independent reviewer. */
  selectorChange: function (value) {
    return Object.hasOwn(value, "replacePrefix")
      ? { replacePrefix: value.replacePrefix, applicationStore: value.applicationStore }
      : { fromModule: value.fromModule, toModule: value.toModule };
  },

  /** Distinguishes a module rename from a reviewed original-origin selector adoption. */
  validSelectorChange: function (value) {
    if (!Object.hasOwn(value, "replacePrefix")) return this.identifier(value.fromModule) &&
      this.identifier(value.toModule) && value.fromModule !== value.toModule && !Object.hasOwn(value, "applicationStore");
    return this.identifier(value.replacePrefix) && !Object.hasOwn(value, "fromModule") && !Object.hasOwn(value, "toModule") &&
      Object.keys(value.applicationStore || {}).sort().join(",") === "applicationCode,storeCode" &&
      this.identifier(value.applicationStore.applicationCode) && this.identifier(value.applicationStore.storeCode);
  },

  /** Binds the original authenticated operator to one exact predecessor and one sealed successor. */
  approvedTransition: async function (request, install) {
    const scope = this.scope(request, []);
    const body = request.httpRequest?.body;
    const originChange = body && Object.hasOwn(body, "replacePrefix");
    const expected = originChange ? "applicationStore,confirmed,previous,previousReleaseCode,releaseCode,replacePrefix,successor" :
      "confirmed,fromModule,previous,releaseCode,successor,toModule";
    if (typeof install !== "boolean" || !body || !originChange && scope.placement.publication !== "OPERATIONAL" ||
        Object.keys(body).sort().join(",") !== expected || !this.validSelectorChange(body) ||
        body.confirmed !== true || !/^[A-Za-z][A-Za-z0-9._-]{0,127}:[A-Za-z][A-Za-z0-9_-]{0,127}$/.test(body.releaseCode) ||
        Object.keys(request.httpRequest.query || {}).length) this.fail();
    const releases = SERVICE.DefaultDataReleaseService;
    const source = { moduleName: body.releaseCode.split(":")[0], releaseCode: body.releaseCode };
    for (const pin of [body.previous, body.successor]) {
      if (!pin || Object.keys(pin).sort().join(",") !== "checksum,version") this.fail();
      this.release({ ...source, ...pin });
    }
    const versionOrder = releases.compareVersions(body.successor.version, body.previous.version);
    if (originChange) {
      if (body.previousReleaseCode === body.releaseCode ||
          !this.identifier(body.previousReleaseCode) || !body.previousReleaseCode.startsWith(source.moduleName + ":")) this.fail();
    } else if (versionOrder <= 0) this.fail();
    if (body.successor.checksum === body.previous.checksum) this.fail();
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
  transitionReceipt: async function (tenant, release, placement, allowAbsent = false) {
    const releases = SERVICE.DefaultDataReleaseService;
    const code = releases.installationCode(tenant, release);
    const receipts = (await releases.getInstallations(tenant)).filter(item => item.code === code);
    if (allowAbsent && receipts.length === 0) return null;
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
    const receipt = await this.transitionReceipt(tenant, release, scope.placement, Boolean(command.replacePrefix));
    if (command.replacePrefix) {
      await this.originalOriginReceipt(approval, release);
      if (!receipt) {
        if (current.status !== "NOT_INSTALLED" || prepared !== "READY" || validation.skipped !== false ||
            current.installedVersion != null || current.installedChecksum != null) this.fail();
        return false;
      }
      if (receipt.sectionCode !== release.sectionCode || !this.identifier(receipt.executionId) ||
          !Number.isSafeInteger(receipt.revision) || receipt.revision < 1) this.fail();
      if (receipt.status === "FAILED" && receipt.availableVersion === command.successor.version &&
          receipt.availableChecksum === command.successor.checksum && !receipt.version && !receipt.checksum &&
          current.status === "FAILED" && validation.skipped === false && ["READY", "CURRENT"].includes(prepared)) return false;
      if (receipt.status !== "CURRENT") this.fail();
    }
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

  /** Rechecks the untouched predecessor receipt independently from the successor's first installation. */
  originalOriginReceipt: async function (approval, release) {
    const { command, scope } = approval;
    const source = { ...release, releaseCode: command.previousReleaseCode, sectionCode: command.previousReleaseCode.split(":")[1] };
    const row = await this.transitionReceipt(scope.tenant, source, scope.placement);
    if (row.sectionCode !== source.sectionCode || row.status !== "CURRENT" || row.version !== command.previous.version || row.checksum !== command.previous.checksum ||
        !this.identifier(row.executionId) || !Number.isSafeInteger(row.revision) || row.revision < 1) this.fail();
    const original = { executionId: row.executionId, revision: row.revision };
    if (approval.originalInstallation && !equal(original, approval.originalInstallation)) this.fail();
    approval.originalInstallation = original;
    return structuredClone(original);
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
        retained.source.releaseCode !== (transition.replacePrefix ? transition.previousReleaseCode : model.source.releaseCode)) this.fail();
    const prior = transition.previous;
    if (retained.source.version !== prior.version || retained.source.checksum !== prior.checksum) this.fail();
    if (!transition.replacePrefix) this.assertSelectorOwner(transition, model.placement);
    const expected = structuredClone(model.decisions);
    let selectors = 0;
    for (const policy of Object.values(expected)) {
      if (transition.replacePrefix) {
        if (!equal(policy.applicationStores, [transition.applicationStore]) || Object.hasOwn(policy, "orderCodePrefixes")) this.fail();
        delete policy.applicationStores;
        policy.orderCodePrefixes = [transition.replacePrefix];
        selectors++;
        continue;
      }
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
    const executing = releases.isContributionExecution(request, installer);
    if (transition.replacePrefix) {
      const original = await this.originalOriginReceipt(approvals.getStore(), request.contribution);
      if (executing) {
        const claimed = await this.transitionReceipt(request.tenant, request.contribution, model.placement);
        if (claimed.sectionCode !== request.contribution.sectionCode || !Number.isSafeInteger(claimed.revision) ||
            claimed.revision < 1 || claimed.status !== "RUNNING" || claimed.version || claimed.checksum ||
            claimed.availableVersion !== model.source.version || claimed.availableChecksum !== model.source.checksum ||
            !this.identifier(claimed.executionId) || claimed.executionId === original.executionId) this.fail();
      }
      return original;
    }
    const receipt = await this.transitionReceipt(request.tenant, request.contribution, model.placement);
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
    const portable = data?.contractVersion === 3;
    const tenantField = data?.contractVersion === 2 || portable && Object.hasOwn(data, "tenants") ? "tenants" : "tenant";
    const fields = portable ? ["contractVersion", "decisions", tenantField] : ["contractVersion", "decisions", "placement", tenantField];
    if (portable && Object.hasOwn(data, "previousReleaseCode")) {
      const previous = data.previousReleaseCode;
      if (!this.identifier(previous) || !previous.startsWith(source.moduleName + ":") || previous === source.releaseCode ||
          !/^[A-Za-z][A-Za-z0-9._-]{0,127}:[A-Za-z][A-Za-z0-9_-]{0,127}$/.test(previous)) this.fail();
      fields.push("previousReleaseCode");
      fields.sort();
    }
    if (!data || ![1, 2, 3].includes(data.contractVersion) || !equal(Object.keys(data).sort(), fields) ||
        !releases.matchesContributionTenant(data, initial.tenant, { portable })) this.fail();
    const matchesReceiver = () => {
      if (!portable) return equal(data.placement, initial.placement);
      const { project, environment, server } = initial.placement;
      return SERVICE.DefaultRuntimeReceiverApprovalService?.matchesDeploymentReceiver?.(contribution.destinationRole,
        ["order"], { project, environment, server }) === true;
    };
    if (!matchesReceiver() || portable && Object.values(data.decisions || {}).some(policy =>
      !Object.hasOwn(policy || {}, "applicationStores"))) this.fail();
    const decisions = this.decisions(data.decisions);
    const approval = approvals.getStore(), transition = approval?.command;
    if (approval && (approval.active !== true || transition.replacePrefix && (!portable || transition.previousReleaseCode !== data.previousReleaseCode) || !equal(approval.scope, initial) ||
        transition.releaseCode !== source.releaseCode || transition.successor.version !== source.version ||
        transition.successor.checksum !== source.checksum)) this.fail();
    const approvedOperations = Object.keys(decisions);
    const scope = this.scope(request, approvedOperations);
    if (!equal(initial, scope)) this.fail();
    const model = { code: this.identity(scope.tenant, scope.placement), tenant: scope.tenant,
      active: true, placement: scope.placement, decisions, source };
    const retained = await this.read(request, scope.placement);
    if (approval && !retained) this.fail();
    if (portable && !retained) {
      const current = await this.transitionReceipt(scope.tenant, contribution, scope.placement, true);
      const executing = releases.isContributionExecution(request, installer);
      if (executing && !current || current && !(executing && current.sectionCode === contribution.sectionCode && current.status === "RUNNING" && !current.version && !current.checksum &&
          current.availableVersion === source.version && current.availableChecksum === source.checksum)) this.fail();
      if (data.previousReleaseCode && await this.transitionReceipt(scope.tenant,
        { ...contribution, releaseCode: data.previousReleaseCode }, scope.placement, true)) this.fail();
    }
    if (retained?.selectorHistory) model.selectorHistory = structuredClone(retained.selectorHistory);
    const replacing = retained && !equal(retained, model);
    if (replacing) {
      const originalInstallation = await this.predecessor(request, retained, model, transition);
      model.selectorHistory = [...(model.selectorHistory || []), {
        source: retained.source, decisions: retained.decisions, ...structuredClone(this.selectorChange(transition)),
        ...(transition.replacePrefix ? { successor: model.source } : {}),
        ...(originalInstallation ? { originalInstallation } : {}), reviewedBy: scope.auth.loginId,
        enterpriseCode: scope.auth.enterpriseCode || scope.auth.entCode,
      }];
    }
    if (approval && !replacing) {
      const last = retained.selectorHistory?.at(-1);
      if (transition.replacePrefix && (last?.source?.releaseCode !== transition.previousReleaseCode ||
          !equal(last?.originalInstallation, await this.originalOriginReceipt(approval, contribution))) ||
          last?.source?.version !== transition.previous.version || last.source.checksum !== transition.previous.checksum ||
          !equal(this.selectorChange(last), this.selectorChange(transition))) this.fail();
    }
    if (approval) approval.prepared = replacing ? "READY" : "CURRENT";
    const migration = !retained || replacing ? this.migration(decisions, scope.tenant) : null;
    const check = () => {
      if (approval && (!approval.active || approvals.getStore() !== approval)) this.fail();
      if (replacing && !transition.replacePrefix) this.assertSelectorOwner(transition, model.placement);
      if (!matchesReceiver() || !equal(scope, this.scope(request, approvedOperations)) || !equal(contribution, request.contribution) ||
          migration && !equal(migration, this.migration(decisions, scope.tenant))) this.fail();
    };
    check();
    return { model, retained, replacing, check, portable };
  },

  /** Reports exact owner adoption readiness without a write. */
  preflightContribution: async function (request) {
    const { retained, replacing } = await this.prepare(request);
    return { ready: true, data: { status: retained && !replacing ? "CURRENT" : "READY" } };
  },

  /** Installs the exact reviewed owner record once and demands durable readback. */
  installContribution: async function (request) {
    const { model, retained, replacing, check, portable } = await this.prepare(request);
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
    const checkInsert = () => {
      check();
      if (portable && !SERVICE.DefaultDataReleaseService.isContributionExecution(request, installer)) this.fail();
    };
    checkInsert();
    writes.set(input, { model, check: checkInsert, auth: structuredClone(input.authData) });
    try {
      const result = await SERVICE.DefaultOrderReviewPolicyRecordService.save(input);
      const saved = confirmedGeneratedInsertRow(result);
      if (!saved || Object.entries(model).some(([key, value]) => !equal(saved[key], value))) this.fail();
    } finally {
      writes.delete(input);
    }
    if (!equal(await this.read(request, model.placement), model)) this.fail();
    checkInsert();
    return { data: { status: "INSTALLED" } };
  },
};
