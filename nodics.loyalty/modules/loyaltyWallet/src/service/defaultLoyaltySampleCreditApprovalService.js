/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
const { createHash } = require("node:crypto");
const { isDeepStrictEqual } = require("node:util");

const installer = "LOYALTY_SAMPLE_CREDIT_APPROVALS";
const creditInstaller = "LOYALTY_SAMPLE_CREDITS";
const participant = ["loyaltyWallet", "loyaltySampleCreditApprovalRecord"];
const identity = ["environmentCode", "tenantCode", "enterpriseCode", "releaseCode", "installer", "instructionCode"];
const fields = [...identity, "version", "checksum", "approvalReference"];
const reads = new WeakSet(), writes = new WeakSet();

/**
 * @module loyaltyWallet/service/DefaultLoyaltySampleCreditApprovalService
 * @description Owns persisted exact Sample credit approval, revocation and in-transaction use.
 * @layer service
 * @owner loyaltyWallet
 * @override Preserve no-cache private access, original scoped authority, immutable proof and the shared revision fence.
 */
module.exports = {
  /**
   * Checks the bounded identifiers accepted by the approval contract.
   * @param {*} value Candidate stored or signed identifier.
   * @returns {boolean} Whether the identifier is valid.
   * @override Keep the predicate bounded and preserve exact case.
   */
  isIdentifier: function (value) {
    return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9._:@-]{0,191}$/.test(value);
  },

  /**
   * Checks the generated storage owner's success envelope.
   * @param {Object} response Generated read or write result.
   * @returns {boolean} Whether storage acknowledged success.
   * @override Preserve refusal for every explicit error or failed acknowledgement.
   */
  isAcknowledged: function (response) {
    return /^SUC_/.test(response?.code || "") && !response.error &&
      response.success !== false && response.acknowledged !== false &&
      response.result?.acknowledged !== false && !response.errors?.length;
  },

  /** Refuses missing, inconsistent or unauthorized approval without disclosing record contents. */
  deny: function () {
    return SERVICE.DefaultLoyaltySampleCreditContributionService.fail(
      "ERR_LOYALTY_SAMPLE_CREDIT_UNAVAILABLE", "PINNED_APPROVAL");
  },

  /** Prevents generic reading of private stored decisions. */
  guardRead: function (request) {
    if (!reads.has(request)) this.deny();
    return true;
  },

  /** Allows only the in-flight owner write through standard generated schema services. */
  guardWrite: function (request) {
    if (!writes.has(request)) this.deny();
    return true;
  },

  /** Prevents deleting an approval or its retained revocation. */
  guardRemove: function () { this.deny(); },

  /** Projects and validates the immutable approval proof. */
  binding: function (input) {
    const result = Object.fromEntries(fields.map(field => [field, input?.[field]]));
    if (!fields.filter(field => field !== "checksum").every(field => this.isIdentifier(result[field])) ||
        result.installer !== creditInstaller || !/^[a-f0-9]{64}$/.test(result.checksum || "") ||
        !/^\d+\.\d+\.\d+$/.test(result.version) ||
        !/^[A-Za-z][A-Za-z0-9._-]*:[A-Za-z][A-Za-z0-9_-]*$/.test(result.releaseCode)) this.deny();
    return result;
  },

  /** Keeps one durable decision per scope across release or instruction-proof changes. */
  codeFor: function (binding) {
    return "sample-credit-approval-" + createHash("sha256")
      .update(JSON.stringify(identity.map(field => binding[field]))).digest("hex");
  },

  /** Reads one exact persisted decision through the generated owner, including revoked rows. */
  read: async function (request, input) {
    const binding = this.binding(input);
    if (binding.tenantCode !== request.tenant) this.deny();
    const code = this.codeFor(binding);
    const service = SERVICE.DefaultLoyaltySampleCreditApprovalRecordService;
    if (typeof service?.get !== "function") this.deny();
    const lookup = {
      ...SERVICE.DefaultLoyaltyRewardOperationService.serviceRequest(request, { query: { code } }),
      options: { recursive: false, skipItemCache: true }, searchOptions: { pageNumber: 1, pageSize: 2 },
    };
    reads.add(lookup);
    try {
      const response = await service.get(lookup);
      if (!this.isAcknowledged(response) || !Array.isArray(response.result) || response.result.length > 1) this.deny();
      const [row] = response.result;
      if (!row) return undefined;
      const { APPROVED, REVOKED } = ENUMS.LoyaltySampleCreditApprovalStatus;
      if (row.code !== code || row.active !== true ||
          row.tenant !== undefined && row.tenant !== request.tenant ||
          !isDeepStrictEqual(this.binding(row), binding) ||
          ![APPROVED.key, REVOKED.key].includes(row.status) ||
          !Number.isSafeInteger(row.revision) || row.revision < 0 ||
          !this.isIdentifier(row.createdBy) ||
          (row.status === REVOKED.key ? !this.isIdentifier(row.revokedBy) : row.revokedBy != null)) this.deny();
      return row;
    } finally { reads.delete(lookup); }
  },

  /** Checks current approval for the original signed actor and nImport-qualified credit. */
  requireApproval: async function (request, instruction, source) {
    const binding = {
      environmentCode: request.environment, tenantCode: request.tenant, enterpriseCode: request.enterpriseCode,
      installer: creditInstaller, releaseCode: source.releaseCode, version: source.version, checksum: source.checksum,
      instructionCode: instruction.code, approvalReference: instruction.approvalReference,
    };
    const row = await this.read(request, binding);
    if (row?.status !== ENUMS.LoyaltySampleCreditApprovalStatus.APPROVED.key) this.deny();
    return row;
  },

  /** Writes an exact decision revision through the same transaction as its caller and verifies durable readback. */
  write: async function (request, binding, model, expected) {
    const service = SERVICE.DefaultLoyaltySampleCreditApprovalRecordService;
    const operation = expected ? "update" : "save";
    if (!request.transactionContext || typeof service?.[operation] !== "function") this.deny();
    const code = this.codeFor(binding);
    const write = {
      ...SERVICE.DefaultLoyaltyRewardOperationService.serviceRequest(request, {
        model: { code, ...model },
        ...(expected ? { query: { code, status: expected.status, revision: expected.revision, active: true } } : {}),
      }),
      options: { recursive: false, upsert: false, ...(expected ? {} : { insertOnly: true }) },
    };
    writes.add(write);
    try {
      const response = await service[operation](write);
      if (!this.isAcknowledged(response) || expected && response.result?.matchedCount !== 1) this.deny();
    } finally { writes.delete(write); }
    const saved = await this.read(request, binding);
    if (!saved || Object.entries(model).some(([field, value]) => !isDeepStrictEqual(saved[field], value))) this.deny();
    return saved;
  },

  /** Serializes first posting with revocation through the same approval revision. */
  fencePosting: async function (request, row) {
    if (!row || row.status !== ENUMS.LoyaltySampleCreditApprovalStatus.APPROVED.key ||
        row.revision >= Number.MAX_SAFE_INTEGER) this.deny();
    await this.write(request, this.binding(row), { revision: row.revision + 1 }, row);
  },

  /** Requires separately authorized Sample administration in the receiving deployment and exact tenant. */
  manage: function (request) {
    const auth = request.authData || {};
    const security = SERVICE.DefaultSecuredRequestPipelineService;
    const actorCode = auth.loginId || auth.principalId || auth.code;
    const environmentCode = NODICS.getSelectedEnvironmentName();
    const enterprise = auth.entCode;
    const credit = SERVICE.DefaultLoyaltySampleCreditContributionService;
    if (SERVICE.DefaultModuleService?.isLocalModuleActive?.("loyaltyWallet") !== true ||
        CONFIG.get("runtimeRole")?.publication !== "OPERATIONAL" ||
        credit?.environmentAllowed?.(request, environmentCode) !== true ||
        auth.principalType !== "human" || auth.tokenType !== "access" || auth.isSystem || auth.runtimeScope ||
        !this.isIdentifier(request.tenant) || auth.tenant !== request.tenant || !this.isIdentifier(enterprise) ||
        !this.isIdentifier(actorCode) ||
        [auth.enterpriseCode, request.entCode, request.enterpriseCode].some(value => value !== undefined && value !== enterprise) ||
        [auth.tenantCode, request.tenantCode].some(value => value !== undefined && value !== request.tenant) ||
        security?.hasPlatformFullAccess?.(request) !== true ||
        !security?.getGrantedPermissions || !security?.isPermissionGranted ||
        !security.isPermissionGranted("import.sample.run", security.getGrantedPermissions(request), {})) this.deny();
    return { environmentCode, actorCode };
  },

  /** Proves a new grant refers to a current, immutable and admissible credit instruction. */
  requireTarget: async function (binding) {
    const owner = SERVICE.DefaultDataReleaseService;
    if (typeof owner?.discoverReleases !== "function" || typeof owner?.readContributionPayload !== "function") this.deny();
    const selected = owner.discoverReleases("sample").filter(row => row.releaseCode === binding.releaseCode &&
      row.version === binding.version && row.checksum === binding.checksum && row.installer === creditInstaller &&
      row.selectionPolicy === "EXPLICIT" && row.dataType === "sample" && row.destinationRole === "LOYALTY" &&
      row.lifecycle === "OPERATIONAL_VERSIONED");
    if (selected.length !== 1) this.deny();
    const payload = await owner.readContributionPayload(selected[0], creditInstaller, "loyaltyCredits.json");
    if (!Array.isArray(payload?.credits) || payload.contractVersion !== 1) this.deny();
    const instructions = payload.credits.filter(row => row?.code === binding.instructionCode);
    if (instructions.length !== 1 ||
        SERVICE.DefaultLoyaltySampleCreditContributionService.instruction(instructions[0]).approvalReference !== binding.approvalReference)
      this.deny();
  },

  /** Validates a bounded reviewed Sample selection and plans only exact private decision changes. */
  prepare: async function (request) {
    const scope = this.manage(request);
    const contribution = request.contribution;
    if (contribution?.dataType !== "sample" || contribution.selectionPolicy !== "EXPLICIT" ||
        contribution.lifecycle !== "OPERATIONAL_VERSIONED" || contribution.owningDomain !== "loyaltyWallet" ||
        contribution.destinationRole !== "LOYALTY" || contribution.installer !== installer) this.deny();
    const payload = await SERVICE.DefaultDataReleaseService.readContributionPayload(contribution, installer, "sampleCreditApprovals.json");
    const limit = CONFIG.get("loyalty")?.sampleCredits?.maximumInstructions;
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 1000 || !payload || payload.contractVersion !== 1 ||
        Object.keys(payload).sort().join(",") !== "approvals,contractVersion" ||
        !Array.isArray(payload.approvals) || !payload.approvals.length || payload.approvals.length > limit) this.deny();
    const seen = new Set();
    const { APPROVED, REVOKED } = ENUMS.LoyaltySampleCreditApprovalStatus;
    const plans = payload.approvals.map(input => {
      const binding = this.binding(input);
      const code = this.codeFor(binding);
      if (Object.keys(input).length !== fields.length + 1 || ![APPROVED.key, REVOKED.key].includes(input.status) ||
          binding.environmentCode !== scope.environmentCode || binding.tenantCode !== request.tenant || seen.has(code)) this.deny();
      seen.add(code);
      return { binding, status: input.status };
    });
    await SERVICE.DefaultLoyaltySampleCreditContributionService.persistence(request, [participant]);
    for (const { binding } of plans) {
      const retained = await this.read(request, binding);
      if (!retained) await this.requireTarget(binding);
    }
    return plans;
  },

  /** Validates approval or revocation adoption without changing approvals, wallets or receipts. */
  preflightContribution: async function (request) {
    await this.prepare(request);
    return { ready: true };
  },

  /** Adopts reviewed approvals without recreating or reactivating any retained decision. */
  installContribution: async function (request) {
    const plans = await this.prepare(request);
    const { APPROVED, REVOKED } = ENUMS.LoyaltySampleCreditApprovalStatus;
    const totals = { added: 0, revoked: 0, retained: 0 };
    for (const { binding, status } of plans) {
      const scoped = { ...request };
      const action = await SERVICE.DefaultLoyaltyTransactionService.runRequired(scoped, async () => {
        const { actorCode } = this.manage(scoped);
        const retained = await this.read(scoped, binding);
        if (retained && (status === APPROVED.key || retained.status === REVOKED.key)) return "retained";
        if (!retained) {
          await this.requireTarget(binding);
          await this.write(scoped, binding, {
            ...binding, active: true, createdBy: actorCode, revision: 0, status,
            ...(status === REVOKED.key ? { revokedBy: actorCode } : {}),
          });
          return status === APPROVED.key ? "added" : "revoked";
        }
        if (retained.revision >= Number.MAX_SAFE_INTEGER) this.deny();
        await this.write(scoped, binding, { revision: retained.revision + 1, status, revokedBy: actorCode }, retained);
        return "revoked";
      });
      totals[action]++;
    }
    return { data: totals };
  },
};
