/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
const { isDeepStrictEqual } = require("node:util");
const reads = new WeakSet();
const writes = new WeakSet();
const maximumTargets = 100;

/**
 * @module cronjob/service/cronjob/DefaultCronJobScheduleTargetService
 * @description Stores and reads original scoped approval of inactive schedule choices.
 * @layer service
 * @owner cronjob
 * @override Preserve tenant partition, deployment and enterprise binding, immutable approval and retained revocation.
 */
const { isCompleteGeneratedFind, isConfirmedGeneratedRevisionUpdate, confirmedGeneratedInsertRow } = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");

module.exports = {
  /** Returns the canonical draft policy owner. */
  drafts: function () {
    return SERVICE.DefaultCronJobScheduleDraftService;
  },

  /** Rejects uncertain or invalid storage evidence. */
  fail: function () {
    this.drafts().fail("ERR_JOB_00011");
  },

  /** Restricts the generated persistence model to owner-issued request objects. */
  guardRead: function (request) {
    if (!reads.has(request)) this.fail();
    return true;
  },

  /** Restricts the generated persistence model to owner-issued request objects. */
  guardWrite: function (request) {
    if (!writes.has(request)) this.fail();
    return true;
  },

  /** Binds the effective enterprise and runtime placement to verified context. */
  binding: function (request) {
    const owner = this.drafts();
    const { enterpriseCode } = owner.scope(request);
    const projectCode = NODICS.getEnvironmentName();
    const environmentCode = NODICS.getSelectedEnvironmentName();
    const serverCode = NODICS.getServerName();
    if ([projectCode, environmentCode, serverCode].some((value) => typeof value !== "string" || !value))
      this.fail();
    return {
      projectCode,
      environmentCode,
      serverCode,
      enterpriseCode,
      runOnNode: owner.code(CONFIG.get("nodeId")),
    };
  },

  /** Keeps target administration separate from ordinary draft and activation operators. */
  manager: function (request) {
    const owner = this.drafts();
    const scope = owner.scope(request);
    const security = SERVICE.DefaultSecuredRequestPipelineService;
    if (
      request.authData.runtimeScope ||
      (!security.getEffectiveUserGroupCodes(request.authData.userGroups || []).includes("runtimeConfigAdminUserGroup") &&
        security.hasPlatformFullAccess(request) !== true)
    )
      owner.fail("ERR_JOB_00010");
    return scope;
  },

  /** Keeps exact verified scope and operator admission across asynchronous storage calls. */
  assertManager: function (request, scope, binding) {
    if (!isDeepStrictEqual(scope, this.manager(request)) || !isDeepStrictEqual(binding, this.binding(request)))
      this.fail();
  },

  /** Keys the approval to one exact deployment and enterprise in the current tenant partition. */
  identity: function (binding, targetCode) {
    return "schedule-target-" + this.drafts().digest({ ...binding, targetCode });
  },

  /** Calls generated persistence through a private owner path. */
  storage: async function (operation, request) {
    const service = SERVICE.DefaultCronJobScheduleTargetRecordService;
    if (typeof service?.[operation] !== "function") this.fail();
    const authorized = operation === "get" ? reads : writes;
    authorized.add(request);
    try {
      const response = await service[operation](request);
      if ((operation === "get" && !isCompleteGeneratedFind(response, request.searchOptions.pageSize - 1)) ||
          (operation === "save" && !confirmedGeneratedInsertRow(response)) ||
          (operation === "update" && !isConfirmedGeneratedRevisionUpdate(response))) this.fail();
      return response;
    } catch {
      this.fail();
    } finally {
      authorized.delete(request);
    }
  },

  /** Validates the owner row and reprojects its exact approved scope and target. */
  project: function (row, binding) {
    this.drafts().assertStoredRow(row);
    if (
      !row ||
      Object.entries(binding).some(([key, value]) => row[key] !== value) ||
      row.code !== this.identity(binding, row.targetCode) ||
      typeof row.active !== "boolean" ||
      typeof row.approvedBy !== "string" || !row.approvedBy ||
      (row.active ? row.revokedBy != null : typeof row.revokedBy !== "string" || !row.revokedBy) ||
      row.target?.runOnNode !== binding.runOnNode ||
      row.target?.code !== row.targetCode
    )
      this.fail();
    return this.drafts().normalizeTarget(row.target);
  },

  /** Reads bounded exact owner rows from the current tenant without item cache. */
  read: async function (request, query, maximumRows) {
    const response = await this.storage("get", {
      tenant: request.tenant,
      authData: request.authData,
      query,
      options: { recursive: false, skipItemCache: true },
      searchOptions: { pageNumber: 1, pageSize: maximumRows + 1 },
    });
    return response.result;
  },

  /** Lists approved, unrevoked targets from this enterprise and execution node. */
  list: async function (request) {
    const scope = this.drafts().scope(request);
    const binding = this.binding(request);
    const rows = await this.read(request, { ...binding, active: true }, maximumTargets);
    this.drafts().assertScope(request, scope);
    if (!isDeepStrictEqual(binding, this.binding(request))) this.fail();
    const targets = rows.map((row) => {
      if (row?.active !== true) this.fail();
      return this.project(row, binding);
    });
    if (new Set(targets.map(({ code }) => code)).size !== targets.length) this.fail();
    return targets;
  },

  /** Reads both current and revoked evidence for an exact target code. */
  find: async function (request, binding, targetCode) {
    const code = this.identity(binding, targetCode);
    const [row] = await this.read(request, { ...binding, code, targetCode }, 1);
    if (row === undefined) return undefined;
    const target = this.project(row, binding);
    if (row.code !== code || target.code !== targetCode) this.fail();
    return { row, target };
  },

  /** Advertise approval only on the manager's own node. Never accept client placement. */
  approvalScope: function (request) {
    if (CONFIG.get("cronjob")?.scheduleDrafts?.enabled !== true) return;
    for (const operation of ["approve", "inspect"])
      this.drafts().assertManagementRoute(request, "scheduleTargetAdmin", operation);
    const scope = this.manager(request);
    const binding = this.binding(request);
    return { node: binding.runOnNode, digest: this.drafts().digest({ scope, binding }) };
  },

  /** Records one explicit immutable approval. It does not create or activate a job. */
  approve: async function (request) {
    const scope = this.manager(request);
    const approvedBy = scope.actor;
    const owner = this.drafts();
    const body = request.body;
    if (
      !body || typeof body !== "object" || Array.isArray(body) ||
      body.confirmed !== true ||
      Object.keys(body).some((key) =>
        !["confirmed", "expectedScopeDigest", "code", "label", "triggerCode", "expressions", "context", "sourceBinding"].includes(key),
      )
    )
      owner.fail();
    const binding = this.binding(request);
    if (Object.hasOwn(body, "expectedScopeDigest") &&
        (typeof body.expectedScopeDigest !== "string" || body.expectedScopeDigest !== this.approvalScope(request)?.digest))
      owner.fail();
    const { code: targetCode, label, triggerCode, expressions, context, sourceBinding } = body;
    const target = owner.normalizeTarget({
      code: targetCode, runOnNode: binding.runOnNode, label, triggerCode, expressions, context, sourceBinding,
    });
    if ((await this.list(request)).length >= maximumTargets) this.fail();
    this.assertManager(request, scope, binding);
    const code = this.identity(binding, target.code);
    const model = { ...binding, code, active: true, targetCode: target.code, approvedBy, target };
    const { result } = await this.storage("save", {
      tenant: request.tenant,
      authData: request.authData,
      options: { insertOnly: true },
      model: structuredClone(model),
    });
    const savedRecord = Array.isArray(result) && result.length === 1 ? result[0] : result;
    owner.assertStoredRow(savedRecord);
    if (savedRecord?.code !== code) this.fail();
    this.assertManager(request, scope, binding);
    const saved = await this.find(request, binding, target.code);
    this.assertManager(request, scope, binding);
    if (saved?.row.active !== true || saved.row.approvedBy !== approvedBy || !isDeepStrictEqual(saved.target, target))
      this.fail();
    return { code: "SUC_JOB_00000", data: { outcome: "APPROVED", targetCode: target.code } };
  },

  /** Preserves and revokes the exact original approval with an acknowledged conditional write. */
  revoke: async function (request) {
    const scope = this.manager(request);
    const revokedBy = scope.actor;
    const owner = this.drafts();
    const body = request.body;
    if (!body || Object.keys(body).sort().join() !== "code,confirmed" || body.confirmed !== true)
      owner.fail();
    const targetCode = owner.code(body.code);
    const binding = this.binding(request);
    const selected = await this.find(request, binding, targetCode);
    if (selected?.row.active !== true) this.fail();
    this.assertManager(request, scope, binding);
    const { result } = await this.storage("update", {
      tenant: request.tenant,
      authData: request.authData,
      query: { ...binding, code: selected.row.code, targetCode, active: true },
      model: { $set: { active: false, revokedBy } },
      options: { upsert: false },
    });
    if (
      result?.acknowledged !== true ||
      result.matchedCount !== 1 ||
      SERVICE.DefaultModelsUpdateInitializerService.getAffectedCount(result) !== 1
    )
      this.fail();
    this.assertManager(request, scope, binding);
    const saved = await this.find(request, binding, targetCode);
    this.assertManager(request, scope, binding);
    if (saved?.row.active !== false || saved.row.revokedBy !== revokedBy)
      this.fail();
    return { code: "SUC_JOB_00000", data: { outcome: "REVOKED", targetCode } };
  },

  /** Inspects the current exact approval state without replaying an uncertain change. */
  inspect: async function (request) {
    const scope = this.manager(request);
    const owner = this.drafts();
    if (!request.body || Object.keys(request.body).join() !== "code") owner.fail();
    const targetCode = owner.code(request.body.code);
    const binding = this.binding(request);
    const selected = await this.find(request, binding, targetCode);
    this.assertManager(request, scope, binding);
    return {
      code: "SUC_JOB_00000",
      data: {
        targetCode,
        outcome: !selected ? "OUTCOME_UNKNOWN" : selected.row.active ? "APPROVED" : "REVOKED",
        ...(selected ? { target: selected.target, approvedBy: selected.row.approvedBy, revokedBy: selected.row.revokedBy } : {}),
      },
    };
  },
};
