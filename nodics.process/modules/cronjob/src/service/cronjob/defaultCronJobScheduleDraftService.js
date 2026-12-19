/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
const crypto = require("node:crypto");
const { isDeepStrictEqual } = require("node:util");
const { isCompleteGeneratedFind, confirmedGeneratedInsertRow } = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");
const { CronTime } = require("cron");

/**
 * @module cronjob/service/cronjob/DefaultCronJobScheduleDraftService
 * @description Reviews and inserts inactive schedules from scoped deployment-approved Process targets; never acquires scheduler work.
 * @layer service
 * @owner cronjob
 * @override Preserve exact authority, target allowlists, insert-only intent, strict acknowledgement and non-replaying inspection.
 */
module.exports = {
  /** Rejects with a stable owner status. @param {string} code Status key. @returns {never} Throws. */
  fail: function (code = "ERR_JOB_00009") {
    throw new CLASSES.CronJobError(code);
  },
  /** Requires a verified human and canonical lifecycle permission. @param {Object} request Trusted request. @returns {Object} Exact actor scope. */
  scope: function (request) {
    const auth = request.authData || {};
    const security = SERVICE.DefaultSecuredRequestPipelineService;
    if (
      auth.tokenType !== "access" ||
      auth.principalType !== "human" ||
      auth.isSystem ||
      typeof request.tenant !== "string" ||
      !request.tenant ||
      auth.tenant !== request.tenant ||
      typeof auth.entCode !== "string" ||
      !auth.entCode ||
      typeof auth.loginId !== "string" ||
      !auth.loginId ||
      !security ||
      !security.isPermissionGranted(
        "cronjob.lifecycle.manage",
        security.getGrantedPermissions(request),
        security.getRouteActionAuthorizationConfig(),
      )
    ) {
      this.fail("ERR_JOB_00010");
    }
    return {
      tenantCode: request.tenant,
      enterpriseCode: auth.entCode,
      actor: auth.loginId,
    };
  },
  /** Apply the active router, exposure and permission checks before offering a management operation. */
  assertManagementRoute: function (request, group, action) {
    const route = NODICS.getRouter(("cronjob_" + group + "_" + action).toLowerCase(), "cronjob");
    const native = require("../../router/routers").cronjob[group][action];
    const access = SERVICE.DefaultSecuredRequestPipelineService;
    const admission = SERVICE.DefaultRequestHandlerPipelineService;
    const input = { ...request, router: route, moduleName: "cronjob" };
    const category = route && admission.getApiExposureCategory(route);
    if (route?.active !== true || route.secured !== true || route.moduleName !== "cronjob" ||
        route.operation !== native.operation || route.key !== native.key || route.method !== native.method.toLowerCase() ||
        route.controller !== native.controller || (category ? !admission.isApiExposureEnabled(category, {
          requireAdmission: route.apiExposure?.requireAdmission === true
        }) : route.apiExposure?.requireAdmission === true) || !access.hasAcceptedTokenType(input) || !access.hasAccessGroup(input) || !access.hasRoutePermission(input))
      this.fail("ERR_JOB_00010");
  },
  /** Checks the signed draft author, approved Cron target and installed owner trigger for a dormant Init row. */
  assertInactiveDraftImport: async function (request, sourceModule, rows) {
    const scope = this.scope(request);
    this.assertManagementRoute(request, "scheduleDrafts", "create");
    if (!Array.isArray(rows) || !rows.length || new Set(rows.map(row => row?.code)).size !== rows.length)
      this.fail();
    const snapshot = structuredClone(rows);
    const targets = structuredClone(await this.targets(request));
    const selected = [];
    const matches = (available, row) => available.filter(target =>
      target.triggerCode === row.jobDetail.processTrigger.triggerCode && target.runOnNode === row.runOnNode &&
      target.expressions.includes(row.trigger.expression) && !Object.keys(target.context || {}).length && !target.sourceBinding);
    for (const row of snapshot) {
      const triggerCode = this.code(row?.jobDetail?.processTrigger?.triggerCode);
      if (row.active !== false || row.runOnInit !== false || row.state !== "NEW" || row.status !== "NEW" ||
          typeof row.name !== "string" || !row.name.trim() || row.name.length > 160 || !Number.isSafeInteger(row.priority) ||
          typeof row.logResult !== "boolean" || !Number.isFinite(Date.parse(row.start)) ||
          Object.keys(row).some(key => !["code", "name", "active", "runOnInit", "runOnNode", "logResult", "jobDetail",
            "trigger", "start", "priority", "status", "state"].includes(key)) ||
          !isDeepStrictEqual(row.jobDetail, { processTrigger: { triggerCode } }) ||
          !isDeepStrictEqual(row.trigger, { expression: row.trigger?.expression })) this.fail();
      this.code(row.code);
      const exact = matches(targets, row);
      if (exact.length !== 1) this.fail();
      selected.push(exact[0]);
      const trigger = await SERVICE.DefaultProcessRuntimeLifecycleService.requireTrigger(request, triggerCode);
      if (trigger.code !== triggerCode || trigger.triggerType !== "CRON" || trigger.ownerModule !== sourceModule ||
          trigger.cronJobCode !== row.code || trigger.active !== false || trigger.status !== "DRAFT") this.fail();
    }
    // Process may have yielded while an administrator revoked or replaced a target.
    this.assertScope(request, scope);
    const current = await this.targets(request);
    this.assertScope(request, scope);
    this.assertManagementRoute(request, "scheduleDrafts", "create");
    if (!isDeepStrictEqual(rows, snapshot) || selected.some((target, index) => {
      const choices = matches(current, snapshot[index]);
      return choices.length !== 1 || !isDeepStrictEqual(choices[0], target);
    })) this.fail();
    return snapshot.map((row, index) => this.bindReviewedDraft(scope, selected[index], row));
  },
  /** Rechecks verified actor and scope after asynchronous owner work. */
  assertScope: function (request, { tenantCode, enterpriseCode, actor }) {
    if (!isDeepStrictEqual(this.scope(request), { tenantCode, enterpriseCode, actor }))
      this.fail("ERR_JOB_00010");
  },
  /** Validates an inert identifier without normalization or truncation. @param {*} value Identifier. @returns {string} Validated identifier. */
  code: function (value) {
    if (
      typeof value !== "string" ||
      !/^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(value)
    )
      this.fail();
    return value;
  },
  /** Hashes an owner-built ordered review projection. @param {Object} value Projection. @returns {string} SHA256 digest. */
  digest: function (value) {
    return crypto
      .createHash("sha256")
      .update(JSON.stringify(value))
      .digest("hex");
  },
  /** Reads the current approved targets for this identity. @param {Object} request Trusted request. @returns {Promise<Array<Object>>} Approved choices. */
  targets: async function (request) {
    if (CONFIG.get("cronjob")?.scheduleDrafts?.enabled !== true) return [];
    return SERVICE.DefaultCronJobScheduleTargetService.list(request);
  },
  /** Validates one bounded target projection for initial approval and current reads. @param {Object} target Target fields. @returns {Object} Canonical projection. */
  normalizeTarget: function (target) {
    this.code(target.code);
    this.code(target.runOnNode);
    this.code(target.triggerCode);
    if (
      typeof target.label !== "string" ||
      !target.label.trim() ||
      target.label.length > 160 ||
      !Array.isArray(target.expressions) ||
      !target.expressions.length ||
      target.expressions.length > 24 ||
      new Set(target.expressions).size !== target.expressions.length
    )
      this.fail();
    for (const expression of target.expressions) {
      if (
        typeof expression !== "string" ||
        !expression.trim() ||
        expression.length > 120
      )
        this.fail();
      try {
        new CronTime(expression);
      } catch {
        this.fail();
      }
    }
    const context = target.context || {};
    if (
      typeof context !== "object" ||
      Array.isArray(context) ||
      Object.keys(context).length > 16
    )
      this.fail();
    const normalized = {};
    for (const key of Object.keys(context).sort()) {
      const value = context[key];
      if (
        !/^[A-Za-z][A-Za-z0-9]{0,63}$/.test(key) ||
        /^(source|cronJobCode|cronJobTenant|scheduledExpression|firedAt|triggerCode|correlationId|instanceCode|version|tenant|entCode|authData|permissions|token|password|secret|credential)$/i.test(
          key,
        ) ||
        !(
          typeof value === "boolean" ||
          (typeof value === "number" && Number.isFinite(value)) ||
          (typeof value === "string" && value.length <= 256)
        )
      )
        this.fail();
      normalized[key] = value;
    }
    return {
      code: target.code,
      label: target.label,
      runOnNode: target.runOnNode,
      triggerCode: target.triggerCode,
      expressions: [...target.expressions],
      context: normalized,
      ...(target.sourceBinding === undefined
        ? {}
        : {
            sourceBinding: this.sourceBinding(
              target.sourceBinding,
              normalized,
            ),
          }),
    };
  },
  /** Validates an optional source association against immutable approved context; association grants no source access or execution authority. @param {Object} value Deployment source binding. @param {Object} context Approved Process context. @returns {Object} Inert exact association. */
  sourceBinding: function (value, context) {
    if (
      !value ||
      typeof value !== "object" ||
      Array.isArray(value) ||
      Object.keys(value).sort().join() !==
        "moduleName,policyDigest,sourceCode" ||
      typeof value.sourceCode !== "string" ||
      !/^[A-Za-z0-9][A-Za-z0-9._-]{1,127}$/.test(value.sourceCode) ||
      typeof value.policyDigest !== "string" ||
      !/^[a-f0-9]{64}$/.test(value.policyDigest) ||
      context.sourceCode !== value.sourceCode ||
      context.expectedPolicyDigest !== value.policyDigest
    )
      this.fail();
    return {
      moduleName: this.code(value.moduleName),
      sourceCode: value.sourceCode,
      policyDigest: value.policyDigest,
    };
  },
  /** Exposes inert owner presentation and approved choices; disabled deployments return no targets. @param {Object} request Trusted context. @returns {Promise<Object>} Capability envelope. */
  capabilities: async function (request) {
    const scope = this.scope(request);
    const targets = await this.targets(request);
    this.assertScope(request, scope);
    let approvalScope;
    try {
      approvalScope = SERVICE.DefaultCronJobScheduleTargetService?.approvalScope?.(request);
    } catch {
      // An ordinary scheduler must still be able to use existing approvals.
    }
    return {
      code: "SUC_JOB_00000",
      data: {
        version: 1,
        enterpriseCode: scope.enterpriseCode,
        ...(approvalScope ? { approvalScope } : {}),
        targets: targets.map(({ context, ...target }) => target),
        presentation: CONFIG.get("cronjob")?.scheduleDrafts?.presentation,
        lifecycle: {
          activationEnabled: CONFIG.get("cronjob")?.scheduleDrafts?.activationEnabled === true,
          presentation: CONFIG.get("cronjob")?.scheduleDrafts?.lifecyclePresentation,
        },
      },
    };
  },
  /** Constructs the same review at preview and commit so a changed approval cannot be silently used. @param {Object} request Trusted context. @returns {Promise<Object>} Reviewed model and digest. */
  review: async function (request) {
    const scope = this.scope(request);
    const body = request.body;
    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      Object.keys(body).some(
        (key) =>
          ![
            "code",
            "name",
            "targetCode",
            "expression",
            "reviewDigest",
            "confirmed",
          ].includes(key),
      )
    )
      this.fail();
    const code = this.code(body.code);
    if (
      typeof body.name !== "string" ||
      !body.name.trim() ||
      body.name.length > 160
    )
      this.fail();
    const target = (await this.targets(request)).find(
      (item) => item.code === body.targetCode,
    );
    this.assertScope(request, scope);
    if (!target || !target.expressions.includes(body.expression)) this.fail();
    const model = this.bindReviewedDraft(scope, target, {
      code,
      name: body.name.trim(),
      active: false,
      runOnInit: false,
      runOnNode: target.runOnNode,
      trigger: { expression: body.expression },
      state: "NEW",
      status: "NEW",
      priority: 0,
    });
    const { reviewDigest } = model.jobDetail.scheduleDraft;
    return {
      model,
      data: {
        version: 1,
        enterpriseCode: scope.enterpriseCode,
        code,
        name: model.name,
        targetCode: target.code,
        targetLabel: target.label,
        expression: body.expression,
        triggerCode: target.triggerCode,
        runOnNode: target.runOnNode,
        reviewDigest,
        active: false,
        runOnInit: false,
        ...(target.sourceBinding
          ? { sourceBinding: target.sourceBinding }
          : {}),
      },
    };
  },
  /** Bind the same owner receipt to a reviewed manual or imported definition without saving or activating it. */
  bindReviewedDraft: function (scope, target, row) {
    const reviewDigest = this.digest({
      scope, code: row.code, name: row.name, target, expression: row.trigger.expression,
    });
    const model = {
      ...row,
      jobDetail: {
        processTrigger: { triggerCode: target.triggerCode, context: target.context },
        scheduleDraft: { version: 1, ...scope, targetCode: this.code(target.code), reviewDigest },
      },
    };
    model.jobDetail.scheduleDraft.definitionDigest = this.definitionDigest(model);
    return model;
  },
  /** Binds the original inactive definition independently of later target configuration. @param {Object} row Persisted definition. @returns {string} Fingerprint. */
  definitionDigest: function (row) {
    return this.digest({
      code: row.code,
      name: row.name,
      active: row.active,
      runOnInit: row.runOnInit,
      runOnNode: row.runOnNode,
      trigger: row.trigger,
      state: row.state,
      status: row.status,
      priority: row.priority,
      processTrigger: row.jobDetail?.processTrigger,
    });
  },
  /** Performs a non-mutating review. @param {Object} request Trusted context. @returns {Promise<Object>} Review envelope. */
  preview: async function (request) {
    return { code: "SUC_JOB_00000", data: (await this.review(request)).data };
  },
  /** Rejects failure-shaped stored records before using their original scope or evidence. */
  assertStoredRow: function (row) {
    if (!row || typeof row !== "object" || Array.isArray(row) || row.error || row.success === false ||
        row.failed === true || row.acknowledged === false ||
        (row.errors !== undefined && (!Array.isArray(row.errors) || row.errors.length))) this.fail("ERR_JOB_00011");
  },
  /** Saves once using insert-only semantics and never activates, retries or fabricates an acknowledgement. @param {Object} request Trusted context. @returns {Promise<Object>} Confirmed inactive draft receipt. */
  create: async function (request) {
    const { model, data } = await this.review(request);
    if (
      request.body.confirmed !== true ||
      request.body.reviewDigest !== data.reviewDigest
    )
      this.fail();
    this.assertScope(request, model.jobDetail.scheduleDraft);
    if (!SERVICE.DefaultCronJobService?.save) this.fail("ERR_JOB_00002");
    try {
      const row = confirmedGeneratedInsertRow(
        await SERVICE.DefaultCronJobService.save({
          tenant: request.tenant,
          authData: request.authData,
          options: { insertOnly: true },
          model: { ...structuredClone(model), start: new Date() },
        }),
      );
      if (
        !row ||
        typeof row !== "object" ||
        Array.isArray(row) ||
        !Object.entries(model).every(([key, value]) =>
          isDeepStrictEqual(row[key], value),
        )
      )
        this.fail("ERR_JOB_00011");
      return {
        code: "SUC_JOB_00000",
        data: { ...data, outcome: "SAVED_INACTIVE" },
      };
    } catch {
      this.fail("ERR_JOB_00011");
    }
  },
  /** Inspects only the original actor-scoped receipt, even after provisioning is disabled; absence never authorizes replay. @param {Object} request Trusted context. @returns {Promise<Object>} Inactive confirmation or unresolved outcome. */
  inspect: async function (request) {
    const scope = this.scope(request);
    const body = request.body;
    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      Object.keys(body).some((key) => !["code", "reviewDigest"].includes(key))
    )
      this.fail();
    const code = this.code(body.code);
    if (
      typeof body.reviewDigest !== "string" ||
      !/^[a-f0-9]{64}$/.test(body.reviewDigest)
    )
      this.fail();
    const query = {
      code,
      "jobDetail.scheduleDraft.version": 1,
      "jobDetail.scheduleDraft.reviewDigest": body.reviewDigest,
    };
    for (const [key, value] of Object.entries(scope))
      query[`jobDetail.scheduleDraft.${key}`] = value;
    let rows;
    try {
      const response = await SERVICE.DefaultCronJobService.get({
          tenant: request.tenant,
          authData: request.authData,
          query,
          options: { skipItemCache: true },
          searchOptions: { pageNumber: 1, pageSize: 2 },
        });
      if (!isCompleteGeneratedFind(response, 1)) this.fail("ERR_JOB_00011");
      rows = response.result;
    } catch {
      this.fail("ERR_JOB_00011");
    }
    const row = rows[0];
    const receipt = row?.jobDetail?.scheduleDraft;
    const matches =
      row?.code === code &&
      receipt?.version === 1 &&
      receipt.reviewDigest === body.reviewDigest &&
      Object.entries(scope).every(([key, value]) => receipt[key] === value) &&
      Object.keys(row.jobDetail).length === 2 &&
      receipt.definitionDigest === this.definitionDigest(row);
    if (row) this.assertStoredRow(row);
    return {
      code: "SUC_JOB_00000",
      data: {
        version: 1,
        enterpriseCode: scope.enterpriseCode,
        code,
        reviewDigest: body.reviewDigest,
        outcome:
          matches &&
          row.active === false &&
          row.runOnInit === false &&
          row.state === "NEW"
            ? "SAVED_INACTIVE"
            : "OUTCOME_UNKNOWN",
      },
    };
  },
};
