/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
const { confirmedModuleResponsePayload } = require("../../../../../../../nodics.foundation/modules/nService/src/utils/utils");
const crypto = require("node:crypto"), { isDeepStrictEqual: same } = require("node:util");
const capability = Symbol("Product bundle publication admission"), admissions = new WeakMap();
const approvalScope = "automaticBundlePublication";
const approvalFields = ["projectCode", "environmentCode", "serverCode", "instanceCode", "assignmentCode",
  "tenant", "principalEnterpriseCode", "serviceId", "enterpriseCode", "storeCode", "catalogVersion", "phase"];
const approvalPhases = ["prepare", "publish", "inspect", "withdraw"];
/**
 * @module product/service/defaultProductBundlePublicationService
 * @description Publishes independently proven held bundles under an explicit automatic policy,
 * preserving exact Product graphs and nPublish audit/activation.
 * @layer service
 * @owner product
 * @remarks Product bundle publication is an explicit inert-by-default automatic policy over existing
 * Product/nPublish owners. Private capabilities remain nonserializable, and each result requires
 * original Digital proof and actual Online/withdrawal receipt.
 * Inputs and outputs are specified on each exported member below.
 * Effects and failures remain in the existing owner flow; missing evidence is never synthetic success.
 * Exported members: validApprovalEntry, validateBundleApproval, policy, admission, source, execute.
 * @override Customize through the existing loader-visible module members, preserving private
 * authority.
 */
module.exports = {
  /** Uses the same exact selector shape for a proposed owner policy and a live command. */
  validApprovalEntry: function (entry, tenant) {
    return entry && typeof entry === "object" && !Array.isArray(entry) && entry.tenant === tenant &&
      Object.keys(entry).length === approvalFields.length && approvalPhases.includes(entry.phase) &&
      approvalFields.every(field => Object.hasOwn(entry, field) && typeof entry[field] === "string" &&
        /^[A-Za-z0-9][A-Za-z0-9_.:@-]{0,191}$/.test(entry[field]));
  },
  /** Checks a proposed first-use snapshot on this receiver before nAuth adopts it. */
  validateBundleApproval: function ({ tenant, entries }) {
    return CONFIG.get("runtimeRole")?.publication === "STAGED" && Array.isArray(entries) &&
      entries.length > 0 && entries.every(entry => this.validApprovalEntry(entry, tenant));
  },
  /**
   * Reads complete framework definitions; automatic policy is disabled until intentionally selected.
   * @returns {Object} Detached validated effective automatic-publication policy.
   * @remarks Effects: Reads the framework policy and the exact declared Operational Digital peer.
   * Failure behavior: Rejects disabled/incomplete policy or invalid bounds/target.
   * @override Override through the effective module member; retain the original owner, scope and
   * evidence checks described above.
   */
  policy: function (tenant) {
    const p = CONFIG.get("product", tenant)?.marketplaceAuthoring?.bundlePublication, source = p?.source;
    const failure = () => new Error("Automatic bundle publication is not configured");
    if (![true, null].includes(p?.enabled) || source?.moduleName !== "digitalCore" ||
        (source.targetAuthority?.publication !== "OPERATIONAL" || Object.entries(source.targetAuthority).some(([key, value]) =>
          !["publication", "server", "environment"].includes(key) || typeof value !== "string" || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(value))) ||
        !Number.isSafeInteger(source.timeoutMs) || source.timeoutMs < 1 ||
        (source.apiVersion !== undefined && (typeof source.apiVersion !== "string" || !/^v[0-9]+$/.test(source.apiVersion))) ||
        (source.maxAttempts !== undefined && source.maxAttempts !== 1)) throw failure();
    if (source.connectionName !== undefined) {
      if (typeof source.connectionName !== "string" || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(source.connectionName) ||
          ["default", "options"].includes(source.connectionName)) throw failure();
      return structuredClone(p);
    }
    const peer = SERVICE.DefaultDeploymentModuleOwnershipService?.staticModuleReceiver?.(source.moduleName, source.targetAuthority);
    if (!peer?.server || !peer.environment || !peer.connectionName || peer.runtimeRole?.publication !== "OPERATIONAL") throw failure();
    return structuredClone({ ...p, source: { ...source, connectionName: peer.connectionName,
      targetAuthority: { ...source.targetAuthority, environment: peer.environment, server: peer.server } } });
  },
  /**
   * Private capabilities survive internal request composition, never serialization or caller flags.
   * @param {Object} r Original admitted tenant/Enterprise request, preserving authData and private owner
   * context.
   * @returns {Object|undefined} Detached admitted scope and original command pins, or undefined outside
   * this path.
   * @remarks Effects: Reads private identity-bound capability; never accepts serialized flags.
   * Failure behavior: Rejects changed or expired continuation evidence.
   * @override Override through the effective module member; retain the original owner, scope and
   * evidence checks described above.
   */
  admission: function (r) {
    const a = admissions.get(r?.[capability]);
    if (!a) return undefined;
    a.check();
    if (r.tenant !== a.scope.tenant || !same(r.authData, a.auth)) throw new Error("Automatic Product authority changed");
    return { scope: structuredClone(a.scope), command: structuredClone(a.command), productCode: a.productCode,
      publicationCode: a.publicationCode, catalogVersion: a.catalogVersion, assertCatalogueCurrent: a.assertCatalogueCurrent,
      assertAutomaticCurrent: a.assertAutomaticCurrent };
  },
  /**
   * Source proof is fetched with this Staged runtime's own identity at one fixed owner endpoint.
   * @param {Object} r Original admitted tenant/Enterprise request, preserving authData and private owner
   * context.
   * @param {Object} selectors Exact original publication/source coordinates.
   * @returns {Promise<Object>} Detached original Digital source proof.
   * @remarks Effects: Calls one fixed owner endpoint with runtime identity; no human approval is
   * fabricated.
   * Failure behavior: Rejects unavailable, malformed, foreign or mismatched retained proof.
   * @override Override through the effective module member; retain the original owner, scope and
   * evidence checks described above.
   */
  source: async function (r, selectors) {
    const policy = this.policy(r.tenant), token = NODICS.getInternalAuthToken?.(r.tenant);
    if (typeof token !== "string" || !token) throw new Error("Product source runtime authentication unavailable");
    const { moduleName, connectionName, targetAuthority, timeoutMs, apiVersion } = policy.source;
    let result = await SERVICE.DefaultModuleService.invokeModule({ moduleName, connectionName, targetAuthority,
      apiVersion, timeoutMs, maxAttempts: 1, local: false, tenant: r.tenant,
      methodName: "POST", apiName: "/internal/bundle-listings/proof", requestBody: selectors,
      header: { Authorization: "Bearer " + token, tenant: r.tenant }, secureTransport: { required: true }, followRedirects: false, rejectUnauthorized: true });
    result = confirmedModuleResponsePayload(result, 8);
    if (!result) throw new Error("Digital listing evidence failed");
    if (!same(policy, this.policy(r.tenant)) || result?.confirmed !== true || result.tenant !== r.tenant ||
        result.operationCode !== selectors.operationCode || result.terms?.storeCode !== selectors.storeCode ||
        !/^[a-f0-9]{64}$/.test(result.termsDigest || "") || !result.ownerRef ||
        result.ownerRef.module !== "profile" || !["customer", "enterprise"].includes(result.ownerRef.schema) || !result.ownerRef.code ||
        !result.manifest?.code || !Number.isSafeInteger(result.manifest.revision) || result.manifest.revision < 0 ||
        !/^[a-f0-9]{64}$/.test(result.manifest.digest || "")) throw new Error("Original Digital listing proof is unavailable");
    return structuredClone(result);
  },
  /**
   * Executes only the original held publication; automatic approval is explicit audit evidence, never a
   * fabricated human task.
   * @param {Object} original Original admitted request or retained command, as described by this
   * operation.
   * @param {string} phase Fixed owner lifecycle phase; never arbitrary executable input.
   * @returns {Promise<Object>} Confirmed original prepared, ONLINE or WITHDRAWN Product
   * identity/receipt.
   * @remarks Effects: Uses existing immutable graph, publication and activation owners with explicit
   * automatic audit evidence.
   * Failure behavior: Rejects absent private admission, drift, partial owner effects or missing exact
   * activation/withdrawal receipt.
   * @override Override through the effective module member; retain the original owner, scope and
   * evidence checks described above.
   */
  execute: async function (original, phase) {
    if (!approvalPhases.includes(phase)) throw new Error("Unsupported bundle publication phase");
    const author = SERVICE.DefaultProductListingAuthoringService;
    const permission = phase === "inspect" ? "commerce.product.read" : "commerce.product.publish";
    const runtimeScope = author.runtimeScope(original, permission), policy = this.policy(original.tenant), auth = structuredClone(original.authData);
    const enterprisePolicy = structuredClone(CONFIG.get('publish', original.tenant)?.approvalWorkflow?.runtimeEnterpriseScope);
    const configuredCatalog = CONFIG.get('product', original.tenant)?.marketplaceAuthoring?.catalogVersion;
    const selectors = structuredClone(original.payload), state = author.requestState(original);
    if (!selectors || Object.keys(selectors).sort().join(',') !== 'operationCode,storeCode' ||
        !/^bundle-operation:[a-f0-9]{64}$/.test(selectors.operationCode || '') ||
        typeof selectors.storeCode !== 'string' || !selectors.storeCode || Object.keys(original.query || {}).length)
      throw new Error("Exact bundle publication selectors are required");
    const check = () => {
      if (!same(runtimeScope, author.runtimeScope(original, permission)) || !same(policy, this.policy(original.tenant)) || !same(state, author.requestState(original)) ||
          !same(enterprisePolicy, CONFIG.get('publish', original.tenant)?.approvalWorkflow?.runtimeEnterpriseScope) ||
          configuredCatalog !== CONFIG.get('product', original.tenant)?.marketplaceAuthoring?.catalogVersion)
        throw new Error("Automatic Product command changed");
    };
    const approvals = SERVICE.DefaultRuntimeReceiverApprovalService;
    const unavailable = () => new Error("Exact automatic Product publication approval is unavailable");
    if (!approvals?.open || !approvals?.assertCurrent) throw unavailable();
    const approval = await approvals.open(original, "product", approvalScope); check();
    if (!Array.isArray(approval?.entries) || (!approval.entries.length && policy.enabled !== true)) throw unavailable();
    // A compatibility flag alone never gives a read-only principal automation authority.
    if (!approval.entries.length && phase === "inspect") author.runtimeScope(original, "commerce.product.publish");
    const assertAutomaticCurrent = async () => {
      if (SERVICE.DefaultRuntimeReceiverApprovalService !== approvals ||
          await approvals.assertCurrent(approval, original, "product", approvalScope) !== true ||
          SERVICE.DefaultRuntimeReceiverApprovalService !== approvals) throw unavailable();
      check();
    };
    const proof = await this.source(original, selectors); check();
    // Store business placement is separate from the unchanged signed runtime scope.
    const readPlacement = async () => {
      const savedPayload = original.payload;
      try {
        original.payload = { contractVersion: 1, storeCode: selectors.storeCode };
        return await author.storeContext(original);
      } finally {
        original.payload = savedPayload;
      }
    };
    const placement = await readPlacement(); check();
    const store = placement?.store;
    if (placement?.contractVersion !== 1 || placement.tenant !== runtimeScope.tenant || store?.code !== selectors.storeCode ||
        store.active !== true || store.status !== 'ACTIVE' || typeof store.enterpriseCode !== 'string' || !store.enterpriseCode ||
        !Number.isSafeInteger(store.revision) || store.revision < 1 ||
        proof.enterpriseCode !== store.enterpriseCode) throw new Error("Bundle Store placement changed");
    const catalogVersion = configuredCatalog ?? placement.authoring?.catalogVersion;
    if (typeof catalogVersion !== 'string' || !catalogVersion.trim() ||
        (configuredCatalog == null && !/^[A-Za-z0-9][A-Za-z0-9_.:@-]{0,191}$/.test(catalogVersion)))
      throw new Error("Exact Store marketplace catalogue is unavailable");
    const requiresCatalogueProof = configuredCatalog == null || approval.entries.length > 0;
    if (approval.entries.length) {
      const { projectCode, environmentCode, serverCode, instanceCode, assignmentCode } = auth.runtimeScope;
      const selection = { projectCode, environmentCode, serverCode, instanceCode, assignmentCode,
        tenant: runtimeScope.tenant, principalEnterpriseCode: runtimeScope.enterpriseCode, serviceId: auth.serviceId,
        enterpriseCode: store.enterpriseCode, storeCode: store.code, catalogVersion, phase };
      if (!this.validApprovalEntry(selection, runtimeScope.tenant) ||
          approval.entries.filter(entry => same(entry, selection)).length !== 1) throw unavailable();
    }
    const checkPlacement = async () => {
      if (!requiresCatalogueProof) return;
      const fresh = await readPlacement(); check();
      if (!same(fresh, placement)) throw new Error("Bundle Store or marketplace catalogue changed");
    };
    check();
    let checkEnterprise;
    if (store.enterpriseCode !== runtimeScope.enterpriseCode) {
      const workflow = SERVICE.DefaultPublicationApprovalWorkflowService;
      if (!workflow?.openRuntimeEnterprise) throw new Error("Bundle Store Enterprise is not qualified");
      checkEnterprise = await workflow.openRuntimeEnterprise(original, store.enterpriseCode);
    }
    const assertCurrent = async () => {
      check();
      await checkEnterprise?.();
      check();
      await checkPlacement();
      await assertAutomaticCurrent();
    };
    await assertCurrent();
    const scope = { tenant: runtimeScope.tenant, enterpriseCode: store.enterpriseCode };
    const sourceRef = { module: "digitalCore", schema: "digitalBundleManifest", code: proof.manifest.code };
    const command = { sourceRef, ownerRef: proof.ownerRef, name: proof.terms.name,
      ...(proof.terms.description !== undefined ? { description: proof.terms.description } : {}),
      idempotencyKey: proof.operationCode, bundleRef: { ...sourceRef, revision: proof.manifest.revision, digest: proof.manifest.digest },
      listingWindow: { startsAt: proof.terms.startsAt, endsAt: proof.terms.endsAt }, categoryCodes: proof.terms.categoryCodes,
      saleMode: proof.terms.saleMode, biddingEnabled: proof.terms.saleMode === "AUCTION", publicationCode: proof.operationCode };
    author.listingTerms(command);
    const productCode = "LISTING_" + crypto.createHash("sha256")
      .update(original.tenant + ":digitalCore:" + proof.manifest.code + ":" + proof.operationCode).digest("hex").slice(0, 24).toUpperCase();
    const token = {}, r = { ...original, authData: auth, [capability]: token };
    admissions.set(token, { scope, auth, command, productCode, publicationCode: proof.operationCode, catalogVersion,
      assertCatalogueCurrent: requiresCatalogueProof ? assertCurrent : undefined, assertAutomaticCurrent, check });
    try {
      if (phase === "prepare") {
        if (proof.release) throw new Error("Released listing cannot be authored");
        const product = await author.create(r); await assertCurrent();
        if (requiresCatalogueProof && product.catalogVersion !== catalogVersion)
          throw new Error("Product authoring catalogue is unconfirmed");
        const freshProof = await this.source(original, selectors); await assertCurrent();
        if (!same(freshProof, proof)) throw new Error("Bundle proof changed during authoring");
        return { confirmed: true, publicationCode: proof.operationCode, ...product };
      }
      const product = proof.product;
      if (product?.productCode !== productCode || product.variantCode !== productCode + "_VARIANT" ||
          product.sku !== productCode + "_SKU" || !Number.isSafeInteger(product.versionId) || product.versionId < 0 ||
          (requiresCatalogueProof && product.catalogVersion !== catalogVersion))
        throw new Error("Retained Product authoring receipt is required");
      if (requiresCatalogueProof) {
        const root = await SERVICE.DefaultProductPublicationGraphService.read(r, {
          schema: 'product', code: productCode, versionId: product.versionId,
        });
        await assertCurrent();
        if (root?.tenant !== scope.tenant || root.enterpriseCode !== scope.enterpriseCode ||
            root.code !== productCode || root.versionId !== product.versionId || root.catalogVersion !== catalogVersion)
          throw new Error("Retained Product authoring catalogue is unconfirmed");
      }
      const lifecycle = SERVICE.DefaultPublicationLifecycleService, provider = SERVICE.DefaultProductPublicationVersionProviderService;
      let publication;
      if (phase === "publish") {
        if (proof.release || proof.price?.confirmed !== true || proof.price.operationCode !== proof.operationCode ||
            proof.price.productCode !== productCode || proof.price.variantCode !== product.variantCode ||
            proof.price.amount !== proof.terms.amount || proof.price.currency !== proof.terms.currency ||
            proof.price.storeCode !== selectors.storeCode || !proof.price.receiptCode)
          throw new Error("Independent Pricing publication evidence is required");
        publication = await SERVICE.DefaultProductGovernedPublicationService.create(r, {
          publicationCode: proof.operationCode, productCode, storeCode: selectors.storeCode, versionId: product.versionId });
        await assertCurrent();
        if (publication.state === 'FAILED') publication = await lifecycle.retry({ ...r, publicationCode: publication.code,
          expectedRevision: publication.revision, reason: 'Recover original immutable bundle publication' });
        await assertCurrent();
        if (publication.state === 'VALIDATING') {
          publication = await lifecycle.validate({ ...r, publicationCode: publication.code, expectedRevision: publication.revision });
          await assertCurrent();
        }
        if (publication.state === "VALIDATED") {
          const freshProof = await this.source(original, selectors); await assertCurrent();
          if (!same(freshProof, proof)) throw new Error("Listing proof changed before automatic admission");
          publication = await lifecycle.transition(publication, "APPROVED", { ...r, expectedRevision: publication.revision }, {}, {
            automatic: { policy: "HELD_BUNDLE_LISTING", operationCode: proof.operationCode,
              termsDigest: proof.termsDigest, manifestDigest: proof.manifest.digest, priceReceiptCode: proof.price.receiptCode } });
        }
        await assertCurrent();
        if (["APPROVED", "ACTIVATING"].includes(publication.state))
          publication = await lifecycle.activate({ ...r, publicationCode: publication.code, expectedRevision: publication.revision });
      } else publication = await lifecycle.get({ ...r, publicationCode: proof.operationCode });
      await assertCurrent();
      const automatic = publication.auditTrail?.find(entry => entry.toState === "APPROVED" && entry.details?.automatic);
      if (!automatic || automatic.details.automatic.operationCode !== proof.operationCode ||
          automatic.details.automatic.termsDigest !== proof.termsDigest) throw new Error("Original automatic publication audit is required");
      if (phase === "withdraw") {
        if (!proof.release?.roundCode || !proof.release.idempotencyKey) throw new Error("Digital release fence is required");
        await assertCurrent();
        if (publication.state === "ONLINE") publication = await lifecycle.transition(publication, "WITHDRAWING",
          { ...r, expectedRevision: publication.revision, reason: "Original auction closed" }, {}, { automatic: proof.release });
        await assertCurrent();
        if (publication.state === "WITHDRAWING") {
          // An uncertain target response retains the original fence for recovery, never becomes permission to release holdings.
          const result = await provider.withdraw(publication, r);
          await assertCurrent();
          const adapter = lifecycle.getDomainAdapter(publication.domain);
          if (adapter.afterWithdraw) {
            await adapter.afterWithdraw(publication, result, r);
            await assertCurrent();
          }
          publication = await lifecycle.transition(publication, "WITHDRAWN", { ...r, expectedRevision: publication.revision }, {}, result);
        }
        if (publication.state !== "WITHDRAWN") throw new Error("Product withdrawal requires reconciliation");
        const manifest = await provider.getVersion(publication, r);
        const key = provider.operationKey(publication, "withdraw", publication.targetVersion);
        const status = await provider.transport().getStatus({ scope: manifest.scope, operationKey: key }, r);
        if (status.version !== null || status.receipt?.committed !== true || status.receipt.operationKey !== key ||
            status.receipt.publicationCode !== publication.code || status.receipt.operation !== "WITHDRAW")
          throw new Error("Exact Product withdrawal receipt is unavailable");
        await assertCurrent();
        return { confirmed: true, status: "WITHDRAWN", publicationCode: publication.code, activeVersion: null, receiptCode: key };
      }
      if (publication.state !== "ONLINE") throw new Error("Product publication requires reconciliation");
      const manifest = await provider.getVersion(publication, r), status = await provider.reconcile(publication, r);
      if (manifest.root.code !== productCode || status.version !== manifest.version || status.receipt?.committed !== true ||
          status.receipt.operationKey !== publication.activationOperation?.key || status.receipt.publicationCode !== publication.code ||
          status.receipt.targetVersion !== manifest.version || status.receipt.sourceVersion !== publication.sourceVersion)
        throw new Error("Exact Online Product activation is unconfirmed");
      await assertCurrent();
      return { confirmed: true, status: "ONLINE", publicationCode: publication.code, productCode, variantCode: product.variantCode,
        storeCode: selectors.storeCode, targetVersion: manifest.version, receiptCode: status.receipt.operationKey };
    } finally { admissions.delete(token); }
  },
};
