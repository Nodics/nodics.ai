/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics - Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
const crypto = require("node:crypto");
const { AsyncLocalStorage } = require("node:async_hooks");
const executionAdmission = new AsyncLocalStorage();
const { isCompleteGeneratedFind, isAcknowledgedGeneratedFind, isConfirmedGeneratedRevisionUpdate } =
  require("../../../../../../nDatabase/database/src/utils/utils");
/**
 * @module import/service/release/DefaultDataReleaseExecutionService
 * @description Durable, operator-driven checkpoints for one immutable nImport release plan.
 * @layer service
 * @owner import
 * @override Preserve exact source, actor, destination, atomic claims and no implicit replay.
 */
module.exports = {
  /** Initializes the execution owner without starting import work. */
  init: async function () {
    return true;
  },
  /** Completes initialization without claiming an execution. */
  postInit: async function () {
    return true;
  },
  /** Creates the canonical typed import admission error. */
  fail: function (message) {
    return SERVICE.DefaultDataReleaseService.error("ERR_IMP_00003", message);
  },
  /** Hashes a serializable immutable execution identity. */
  hash: function (value) {
    return crypto
      .createHash("sha256")
      .update(JSON.stringify(value))
      .digest("hex");
  },
  /** Native admission is repeated on every continuation; stored evidence never grants permission. */
  scope: function (request, write) {
    const auth = request.authData || {},
      type = request.releaseRequest?.dataType || request.dataType;
    const principal =
      auth.principalId || auth.loginId || auth.userId || auth.code;
    if (
      auth.principalType !== "human" ||
      auth.tokenType !== "access" ||
      auth.isSystem === true ||
      !principal ||
      !request.tenant ||
      !["init", "core", "sample"].includes(type)
    )
      throw this.fail("Native employee and explicit import scope are required");
    const ownerTarget = SERVICE.DefaultDataReleaseService.tenantAccessTarget?.(request);
    if ((auth.tenant !== request.tenant && ownerTarget !== request.tenant) ||
        (auth.enterpriseCode && auth.entCode && auth.enterpriseCode !== auth.entCode))
      throw this.fail("Import execution is unavailable when authenticated scope differs");
    if (
      write &&
      !SERVICE.DefaultDataReleaseService.clientActions(request, type).includes(
        "install",
      )
    )
      throw this.fail("Current actor cannot continue this import type");
    const binding = {
      tenant: request.tenant,
      project: NODICS.getEnvironmentName(),
      environment: NODICS.getSelectedEnvironmentName(),
      server: NODICS.getServerName(),
      principal: String(principal),
      enterprise: auth.enterpriseCode || auth.entCode || "",
      dataType: type,
    };
    return { ...binding, key: this.hash(binding) };
  },
  /** Internal model access follows native admission, with no caller-selected schema or persistence. */
  persistence: function (scope) {
    const identity = SERVICE.DefaultIdentityGovernanceService;
    if (typeof identity?.getSystemAuthData !== "function")
      throw this.fail("Import execution persistence authority is unavailable");
    return {
      tenant: scope.tenant,
      authData: identity.getSystemAuthData(),
      options: { recursive: false, skipItemCache: true },
    };
  },
  /** Resolves the generated execution-record owner with all required persistence operations. */
  store: function () {
    const service = SERVICE.DefaultDataReleaseExecutionRecordService;
    if (
      !service ||
      ["get", "save", "update"].some(
        (key) => typeof service[key] !== "function",
      )
    )
      throw this.fail("Durable import execution owner is unavailable");
    return service;
  },
  /** Requalified descriptors retain private source authority; only immutable identities are stored. */
  identity: function (plan) {
    return {
      dataType: plan.dataType,
      tenant: plan.tenant,
      releases: plan.releases.map((item) => ({
        releaseCode: item.releaseCode,
        version: item.version,
        checksum: item.checksum,
      })),
      referenceReleases:
        SERVICE.DefaultDataReleaseService.publicReferenceReleases(plan),
    };
  },
  /** Accepts only an unambiguous generated-owner read response. */
  rows: function (response) {
    if (!isCompleteGeneratedFind(response, 1))
      throw this.fail("Import execution readback is unconfirmed");
    return response.result;
  },
  /** A single intent may follow the confirmed prefix. Already current dependencies may occur anywhere. */
  consistentProgress: function (steps, status) {
    if (!steps.length || new Set(steps.map(step => step.releaseCode)).size !== steps.length) return false;
    const work = steps.filter(step => step.status !== "SKIPPED");
    const next = work.findIndex(step => step.status !== "COMPLETED");
    if (next < 0) return status === "COMPLETED";
    if (work.slice(next + 1).some(step => step.status !== "PENDING")) return false;
    return work[next].status === "RUNNING" ? ["RUNNING", "UNCERTAIN"].includes(status) : status === "READY";
  },
  /** Reads and validates one execution in the exact actor and runtime scope. */
  load: async function (scope, code, required = true) {
    if (!/^releaseExecution_[a-f0-9]{64}$/.test(code || ""))
      throw this.fail("Invalid import execution identity");
    const rows = this.rows(
      await this.store().get({
        ...this.persistence(scope),
        query: { code, scopeKey: scope.key },
        searchOptions: { pageSize: 2, pageNumber: 1 },
      }),
    );
    const row = rows[0];
    if (!row && !required) return undefined;
    if (
      !row ||
      row.code !== code || row.scopeKey !== scope.key || row.requestedBy !== scope.principal ||
      row.dataType !== scope.dataType || row.plan?.tenant !== scope.tenant || row.plan?.dataType !== scope.dataType ||
      (row.tenant !== undefined && row.tenant !== scope.tenant) ||
      !Number.isSafeInteger(row.revision) ||
      row.revision < 1 ||
      !Array.isArray(row.steps) ||
      !row.plan ||
      row.planHash !== this.hash(row.plan) || row.code !== "releaseExecution_" + this.hash([scope.key, row.planHash]) ||
      !Array.isArray(row.plan.releases) || row.steps.length !== row.plan.releases.length ||
      row.steps.some((step, index) => !step || !["PENDING", "RUNNING", "COMPLETED", "SKIPPED"].includes(step.status) ||
        ["releaseCode", "version", "checksum"].some(key => step[key] !== row.plan.releases[index]?.[key])) ||
      row.active === false || !this.consistentProgress(row.steps, row.status)
    )
      throw this.fail(
        "Import execution is unavailable in the current actor and destination scope",
      );
    return row;
  },
  /** Acknowledges a CAS only after exact generated-owner readback, never from a local patch. */
  checkpoint: async function (scope, row, patch) {
    const saved = await this.store().update({
      ...this.persistence(scope),
      query: { code: row.code, scopeKey: scope.key, revision: row.revision },
      model: { ...patch, updatedAt: new Date().toISOString() },
    });
    if (!isConfirmedGeneratedRevisionUpdate(saved))
      throw this.fail(
        "Import continuation was claimed elsewhere; inspect its receipt without replay",
      );
    const current = await this.load(scope, row.code);
    if (
      current.revision !== row.revision + 1 ||
      Object.keys(patch).some(
        (key) =>
          !require("node:util").isDeepStrictEqual(current[key], patch[key]),
      )
    )
      throw this.fail(
        "Import checkpoint acknowledgement is unconfirmed; inspect the recorded execution",
      );
    return current;
  },
  /** Returns the existing original-actor receipt during validation without creating work. */
  find: async function (request, plan) {
    if (
      request.authData?.principalType !== "human" ||
      request.authData?.tokenType !== "access"
    )
      return undefined;
    const scope = this.scope(request, false),
      planHash = this.hash(this.identity(plan));
    const row = await this.load(
      scope,
      "releaseExecution_" + this.hash([scope.key, planHash]),
      false,
    );
    return row ? this.project(row) : undefined;
  },
  /** Creates an insert-only plan receipt; a retried start resolves the same scoped identity. */
  begin: async function (request, plan) {
    const owner = SERVICE.DefaultDataReleaseService,
      scope = this.scope(request, true);
    if (scope.tenant !== plan.tenant || scope.dataType !== plan.dataType)
      throw this.fail("Import plan scope differs from the current operator");
    const identity = this.identity(plan),
      planHash = this.hash(identity),
      code = "releaseExecution_" + this.hash([scope.key, planHash]);
    if (
      request.releaseRequest?.executionCode &&
      request.releaseRequest.executionCode !== code
    )
      throw this.fail(
        "Recorded execution does not match this actor, destination or reviewed source",
      );
    const existing = await this.load(scope, code, false);
    if (existing) return { scope, row: existing };
    if (request.releaseRequest?.executionCode)
      throw this.fail("Recorded import execution is missing. Inspect the original receipt before continuing.");
    const preview = await owner.preflight(request, plan);
    if (preview.data?.validation?.ready !== true)
      throw this.fail("Import preview is blocked; review the owner findings");
    const releases = preview.data.releases;
    if (!Array.isArray(releases) || !releases.length || releases.length !== identity.releases.length ||
        new Set(releases.map(item => item?.releaseCode)).size !== releases.length ||
        releases.some((item, index) => !item || ["releaseCode", "version", "checksum"].some(
          field => item[field] !== identity.releases[index][field])))
      throw this.fail("Import preview does not match the ordered release plan");
    if (
      releases.some(
        (item) =>
          !["CURRENT", "NOT_INSTALLED", "UPDATE_AVAILABLE"].includes(
            item.status,
          ),
      )
    )
      throw this.fail(
        "Import execution requires a current or unattempted exact release; inspect earlier failures separately",
      );
    const steps = releases.map((item) => ({
      releaseCode: item.releaseCode,
      version: item.version,
      checksum: item.checksum,
      status: item.status === "CURRENT" ? "SKIPPED" : "PENDING",
      runId: item.lastRunId || null,
    }));
    const model = {
      code,
      active: true,
      scopeKey: scope.key,
      requestedBy: scope.principal,
      dataType: plan.dataType,
      plan: identity,
      planHash,
      steps,
      status: steps.every((item) => item.status === "SKIPPED")
        ? "COMPLETED"
        : "READY",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    try {
      await this.store().save({
        ...this.persistence(scope),
        // Revision zero means create-only for the existing managed model contract.
        query: { code, scopeKey: scope.key, revision: 0 },
        model,
      });
    } catch (error) {
      const stored = await this.load(scope, code, false);
      if (!stored) throw error;
    }
    const row = await this.load(scope, code);
    if (row.planHash !== planHash)
      throw this.fail("Recorded import plan differs from the reviewed source");
    return { scope, row };
  },
  /** Read-only receipt inspection cannot continue or retry a release. */
  inspect: async function (request) {
    const scope = this.scope(request, false);
    return {
      code: "SUC_IMP_00000",
      data: await this.projectOwnedRecovery(request, await this.load(scope, request.executionCode),
        SERVICE.DefaultDataReleaseService.clientActions(request, scope.dataType).includes("install"), false),
    };
  },
  /** Lists original-actor plans in this runtime, so reload needs no browser-stored authority. */
  list: async function (request) {
    const scope = this.scope(request, false);
    const limit =
      SERVICE.DefaultDataReleaseService.configuration()
        .continuationHistoryLimit;
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100)
      throw this.fail("Import continuation history limit is invalid");
    const response = await this.store().get({
      ...this.persistence(scope),
      query: { scopeKey: scope.key },
      searchOptions: { pageNumber: 1, pageSize: limit, sort: { createdAt: -1 } },
    });
    const rowsInPage = response?.result;
    const totals = [response?.count, response?.total, response?.totalCount].filter(value => value !== undefined);
    if (response?.code !== "SUC_FIND_00000" || !isAcknowledgedGeneratedFind(response) || !Array.isArray(rowsInPage) ||
        rowsInPage.length > limit || new Set(rowsInPage.map(row => row?.code)).size !== rowsInPage.length ||
        rowsInPage.some(row => !row || row.scopeKey !== scope.key) ||
        totals.some(value => !Number.isSafeInteger(value) || value < rowsInPage.length || value !== totals[0]))
      throw this.fail("Import execution history is unconfirmed");
    const rows = await Promise.all(
      response.result.map((row) => this.load(scope, row.code)),
    );
    return {
      code: "SUC_IMP_00000",
      data: await Promise.all(rows.map(row => this.projectOwnedRecovery(request, row,
        ["READY", "RUNNING", "UNCERTAIN"].includes(row.status) &&
        SERVICE.DefaultDataReleaseService.clientActions(request, scope.dataType).includes("install")))),
    };
  },
  /** Projects bounded execution progress without exposing stored authority. */
  project: function (row) {
    return {
      code: row.code,
      planHash: row.planHash,
      revision: row.revision,
      status: row.status,
      dataType: row.dataType,
      requestedBy: row.requestedBy,
      steps: row.steps,
      releaseCodes: row.plan.releases.map((item) => item.releaseCode),
      expectedReleases: Object.fromEntries(
        row.plan.releases.map((item) => [item.releaseCode, item.version]),
      ),
      completed: row.steps.filter((item) =>
        ["COMPLETED", "SKIPPED"].includes(item.status),
      ).length,
      total: row.steps.length,
      automaticRetry: false,
      nextAction:
        row.status === "COMPLETED"
          ? "Preparation is complete. Review the next publication stage."
          : ["RUNNING", "UNCERTAIN"].includes(row.status)
            ? "Inspect this execution and the import receipt. Do not repeat the import."
            : "Continue the recorded preparation when ready.",
    };
  },
  /** Builds a read-only original-actor offer only when the registered source owner can independently verify its partially adopted members. */
  projectOwnedRecovery: async function (request, row, canContinue, includePermission = true) {
    const projected = this.project(row);
    if (includePermission) projected.canContinue = canContinue;
    if (!canContinue || row.dataType !== "sample" || row.status !== "UNCERTAIN") return projected;
    try {
      const body = { dataType: row.dataType, continuation: true, executionCode: row.code,
        releaseCodes: projected.releaseCodes, expectedReleases: projected.expectedReleases };
      const scoped = { ...request, releaseRequest: body };
      const plan = await SERVICE.DefaultDataReleaseService.preparePlan(scoped);
      const result = await this.ownedMemberProof(scoped, this.scope(scoped, true), row, plan);
      return { ...projected, ownerRecovery: result.offer };
    } catch (_) {
      // An unavailable owner or changed evidence retains the ordinary read-only reconciliation path.
      return projected;
    }
  },

  /** Checks the originating scope, current prerequisites, exact installation and independent owner evidence. */
  ownedMemberProof: async function (request, scope, row, plan) {
    const owner = SERVICE.DefaultDataReleaseService;
    const running = row.steps.filter(step => step.status === "RUNNING");
    const step = running[0];
    const release = plan.releases.find(item => item.releaseCode === step?.releaseCode);
    if (scope.dataType !== "sample" || scope.tenant !== plan.tenant || !scope.enterprise ||
        row.planHash !== this.hash(this.identity(plan)) || row.status !== "UNCERTAIN" ||
        running.length !== 1 || step.runId || row.steps.some(other => other !== step && other.status !== "SKIPPED") ||
        release?.selectionPolicy !== "EXPLICIT" || release.dataType !== "sample" || release.lifecycle !== "REFERENCE" ||
        !release.installer || !release.prerequisites?.length ||
        row.steps.length !== release.prerequisites.length + 1 ||
        !release.prerequisites.every(pin => row.steps.some(other => other.status === "SKIPPED" &&
          other.releaseCode === pin.moduleName + ":" + pin.sectionCode && other.version === pin.version && other.checksum === pin.checksum)))
      throw this.fail("The original scoped Sample and its complete prerequisite plan are required");
    await owner.assertPrerequisiteReceipts(plan, release);
    const provider = SERVICE[(owner.configuration().installers || {})[release.installer]];
    if (typeof provider?.proveRetainedFirstInstallMembers !== "function")
      throw this.fail("The selected installer has no retained-member recovery proof");
    const receipts = (await owner.getInstallations(scope.tenant)).filter(item => item.code === owner.installationCode(scope.tenant, release));
    const receipt = receipts[0], prior = step.recovery;
    if (receipts.length !== 1 || receipt.status !== "FAILED" || receipt.active !== true ||
        receipt.executionId !== row.code || receipt.tenant !== scope.tenant || receipt.environment !== scope.environment ||
        receipt.version || receipt.checksum || receipt.runId || receipt.installedAt ||
        receipt.availableVersion !== release.version || receipt.availableChecksum !== release.checksum ||
        ["dataType", "releaseCode", "moduleName", "sectionCode"].some(key => receipt[key] !== release[key]) ||
        (!prior && (row.revision !== 3 || receipt.revision !== 2)) ||
        (prior && (prior.kind !== "OWNER_MEMBERS" || row.revision !== prior.originalExecutionRevision + 2 ||
          receipt.revision !== prior.failedInstallationRevision + 2 || prior.originalInstallationCode !== receipt.code)))
      throw this.fail("The exact original failed installation or its declared recovery revision changed");
    const start = new Date(row.createdAt).getTime(), end = new Date(receipt.lastAttemptAt).getTime();
    if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || end > new Date(row.updatedAt).getTime())
      throw this.fail("The installer claim window is unconfirmed");
    const window = { startedAt: new Date(start).toISOString(), failedAt: new Date(end).toISOString() };
    if (prior) {
      if (prior.command?.proofDigest !== this.hash(prior.proof) || prior.command.checksum !== release.checksum ||
          prior.command.planHash !== row.planHash || prior.command.releaseCode !== release.releaseCode ||
          prior.command.expectedExecutionRevision !== prior.originalExecutionRevision ||
          prior.command.expectedInstallationRevision !== prior.failedInstallationRevision ||
          !Array.isArray(prior.proof.missing) || Date.parse(prior.window?.failedAt) < start ||
          !Number.isFinite(Date.parse(prior.window?.failedAt)) || Date.parse(prior.window.failedAt) >= end)
        throw this.fail("The original confirmed owner evidence no longer matches");
      window.previousFailureAt = prior.window.failedAt;
      window.previouslyMissing = [...prior.proof.missing];
    }
    const proof = await provider.proveRetainedFirstInstallMembers({ ...request, contribution: release }, window);
    const members = proof?.members;
    if (typeof proof?.label !== "string" || !proof.label || proof.label.length > 120 ||
        !/^[a-f0-9]{64}$/.test(proof.binding || "") || !members || Object.getPrototypeOf(members) !== Object.prototype ||
        !Array.isArray(proof.missing) || Object.keys(members).length + proof.missing.length > 100 ||
        [...Object.keys(members), ...proof.missing].some(code => !/^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(code)) ||
        Object.values(members).some(value => !/^[a-f0-9]{64}$/.test(value)) ||
        new Set([...Object.keys(members), ...proof.missing]).size !== Object.keys(members).length + proof.missing.length ||
        (prior && (prior.proof.binding !== proof.binding || Object.keys(members).length <= Object.keys(prior.proof.members).length ||
          Object.entries(prior.proof.members).some(([code, digest]) => members[code] !== digest))))
      throw this.fail("The owner could not prove exact, monotonic retained membership");
    const command = { releaseCode: release.releaseCode, checksum: release.checksum, planHash: row.planHash,
      proofDigest: this.hash(proof), expectedExecutionRevision: row.revision, expectedInstallationRevision: receipt.revision };
    return { release, step, offer: { label: proof.label, retainedCount: Object.keys(members).length + 1,
      missingCount: proof.missing.length, command }, evidence: { kind: "OWNER_MEMBERS", originalExecutionRevision: row.revision,
      failedInstallationRevision: receipt.revision, originalInstallationCode: receipt.code, command, window, proof,
      ...(prior ? { previousConfirmation: { command: prior.command, window: prior.window, proof: prior.proof } } : {}) } };
  },

  /** Claims only the explicitly confirmed existing execution. A repeated confirmation can only inspect its original receipt. */
  recoverOwnedMembers: async function (request, plan) {
    const body = request.releaseRequest, command = body.recoverOwnedMembers;
    const scope = this.scope(request, true);
    if (body.dataType !== "sample" || body.continuation !== true || !body.executionCode ||
        body.forceCurrent !== undefined || body.modules !== undefined || body.recoverFailedRun !== undefined ||
        !command || Object.getPrototypeOf(command) !== Object.prototype ||
        Object.keys(command).sort().join() !== "checksum,expectedExecutionRevision,expectedInstallationRevision,planHash,proofDigest,releaseCode" ||
        ![command.checksum, command.planHash, command.proofDigest].every(value => typeof value === "string" && /^[a-f0-9]{64}$/.test(value)) ||
        !Number.isSafeInteger(command.expectedExecutionRevision) || !Number.isSafeInteger(command.expectedInstallationRevision))
      throw this.fail("Recover only an explicitly confirmed exact Sample execution and owner proof");
    const row = await this.load(scope, body.executionCode);
    const projected = this.project(row), equal = require("node:util").isDeepStrictEqual;
    if (row.planHash !== command.planHash || row.planHash !== this.hash(this.identity(plan)) ||
        !equal(body.releaseCodes, projected.releaseCodes) || !equal(body.expectedReleases, projected.expectedReleases))
      throw this.fail("The actor, receiver or recorded Sample selection no longer matches");
    const previous = row.steps.find(step => step.releaseCode === command.releaseCode)?.recovery;
    if (previous?.kind === "OWNER_MEMBERS" && equal(previous.command, command))
      return this.response(await this.reconcile(scope, row, plan), plan);
    const result = await this.ownedMemberProof(request, scope, row, plan);
    if (!equal(command, result.offer.command)) throw this.fail("The owner evidence changed. Inspect the original receipt again");
    const steps = row.steps.map(step => step === result.step ? { ...step, recovery: result.evidence } : step);
    const claimed = await this.checkpoint(scope, row, { status: "RUNNING", steps });
    return this.dispatchStep(request, scope, claimed, plan, result.release, result.evidence);
  },

  /** Resolves only the original, unambiguous first-install run inside its exclusive claim window. */
  failedFirstInstallProof: async function (request, scope, row, release, command) {
    const owner = SERVICE.DefaultDataReleaseService;
    const installations = await owner.getInstallations(scope.tenant);
    const found = installations.filter(item => item.code === owner.installationCode(scope.tenant, release));
    const installation = found[0];
    if (found.length !== 1 || !installation || installation.status !== "FAILED" ||
        installation.executionId !== row.code || installation.revision !== 2 || installation.version ||
        installation.checksum || installation.runId || installation.installedAt || installation.tenant !== scope.tenant ||
        installation.environment !== scope.environment || installation.availableVersion !== release.version ||
        installation.availableChecksum !== release.checksum ||
        ["dataType", "releaseCode", "moduleName", "sectionCode"].some(key => installation[key] !== release[key]))
      throw this.fail("Recovery requires the unchanged failed first installation of this exact release");
    const start = new Date(row.createdAt).getTime(), failedAt = new Date(installation.lastAttemptAt).getTime();
    if (!Number.isFinite(start) || !Number.isFinite(failedAt) || !(start <= failedAt && failedAt <= new Date(row.updatedAt).getTime()))
      throw this.fail("The original first-install claim window is unconfirmed");
    // Legacy first-use failures have no installation.runId. Count every live import by this actor/type in
    // the original exclusive window before matching its immutable release. Ambiguity cannot be recovered.
    const history = await SERVICE.DefaultImportRunService.get({
      ...this.persistence(scope), query: { tenant: scope.tenant, dataType: scope.dataType, requestedBy: scope.principal,
        validationOnly: false, startedAt: { $gte: new Date(start).toISOString(), $lte: new Date(failedAt).toISOString() } },
      searchOptions: { pageSize: 2, pageNumber: 1 },
    });
    if (!isCompleteGeneratedFind(history, 1) || history.result.length !== 1)
      throw this.fail("The original failed import run is unavailable or ambiguous");
    const run = history.result[0], summary = run.summary, failures = run.failures;
    const started = new Date(run.startedAt).getTime(), finished = new Date(run.finishedAt).getTime();
    if (run.runId !== command.runId || run.code !== run.runId || run.status !== "FAILED" ||
        run.requestedBy !== scope.principal || run.tenant !== scope.tenant || run.dataType !== scope.dataType ||
        run.validationOnly !== false || run.active !== true || run.validationErrorCount !== 0 ||
        !(start <= started && started <= finished && finished <= failedAt) ||
        !/^[a-f0-9]{64}$/.test(run.fingerprint || "") || typeof run.correlationId !== "string" || !run.correlationId ||
        !Array.isArray(run.targetTenants) || run.targetTenants.length !== 1 || run.targetTenants[0] !== scope.tenant ||
        !Array.isArray(run.modules) || run.modules.length !== 1 || run.modules[0] !== release.moduleName ||
        !Array.isArray(run.dataReleases) || run.dataReleases.length !== 1 ||
        ["releaseCode", "moduleName", "sectionCode", "version", "checksum", "dataType"].some(k => run.dataReleases[0]?.[k] !== release[k]) ||
        !Array.isArray(failures) || !failures.length || failures.length !== run.failureCount ||
        summary?.recordsDispatched !== failures.length || summary.recordsFailed !== failures.length ||
        summary.recordsSucceeded !== 0 || summary.recordsSkipped !== 0 || !Number.isSafeInteger(summary.recordsRead) ||
        summary.recordsRead < failures.length || summary.recordsRead !== summary.recordsFinalized)
      throw this.fail("The immutable import run does not prove the original failed dispatch set");
    const { schemaName, operation } = failures[0];
    if (!/^[a-z][A-Za-z0-9]{0,100}$/.test(schemaName || "") ||
        failures.some(f => f.tenant !== scope.tenant || f.owningModule !== release.moduleName ||
          f.targetModule !== release.moduleName || f.schemaName !== schemaName || f.operation !== operation ||
          typeof f.recordKey !== "string" || !f.recordKey || !f.error?.code) ||
        !owner.releaseDestinationTargets(release).some(target => target.enabled !== false && target.enabled !== "false" &&
          target.moduleName === release.moduleName && target.schemaName === schemaName && target.operation === operation))
      throw this.fail("The failed dispatch set has no single qualified active schema owner");
    const provider = SERVICE["Default" + schemaName[0].toUpperCase() + schemaName.slice(1) + "Service"];
    if (typeof provider?.proveFailedBootstrapNoWrite !== "function")
      throw this.fail("The target owner supplies no operation-specific proof of zero writes");
    const originalOwner = owner.releaseSourceOwner(release);
    const sourceSnapshot = owner.contributionSourceSnapshot(originalOwner, release.sourceRoot, release.declaredFiles, release);
    const members = Object.fromEntries([...sourceSnapshot.files].map(([member, bytes]) =>
      [member, crypto.createHash("sha256").update(bytes).digest("hex")]));
    if (Object.keys(members).length !== release.declaredFiles.length ||
        owner.releaseFileChecksum(members, release.prerequisites) !== release.checksum)
      throw this.fail("The source members no longer match the original release");
    const sameOwnerInstallations = installations.filter(item => item.moduleName === release.moduleName &&
      item.tenant === scope.tenant && item.dataType === release.dataType && item.environment === scope.environment);
    const proof = await provider.proveFailedBootstrapNoWrite({ tenant: scope.tenant, authData: request.authData,
      release, run, installation, executionCode: row.code, sameOwnerInstallations, sourceSnapshot });
    const recordKeys = failures.map(f => f.recordKey).sort();
    if (!proof || proof.noWrite !== true || proof.executionCode !== row.code || proof.runId !== run.runId ||
        proof.releaseCode !== release.releaseCode || proof.checksum !== release.checksum ||
        new Set(recordKeys).size !== recordKeys.length || !Array.isArray(proof.recordKeys) ||
        !require("node:util").isDeepStrictEqual([...proof.recordKeys].sort(), recordKeys))
      throw this.fail("The original failed operations lack exact independent no-write evidence");
    return { originalRunId: run.runId, originalFingerprint: run.fingerprint, originalCorrelationId: run.correlationId,
      originalExecutionRevision: row.revision, failedInstallationRevision: installation.revision,
      originalInstallationCode: installation.code, originalFailureRecordKeys: recordKeys };
  },
  /** Performs one explicit operator recovery. Retrying a lost response can only read or reconcile its existing intent. */
  recoverFailedFirstInstall: async function (request, plan) {
    const body = request.releaseRequest, command = body.recoverFailedRun, release = plan.releases[0];
    if (!command || Object.getPrototypeOf(command) !== Object.prototype ||
        Object.keys(command).sort().join() !== "expectedExecutionRevision,runId" ||
        !/^import_[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(command.runId || "") ||
        !Number.isSafeInteger(command.expectedExecutionRevision) || command.expectedExecutionRevision < 1 ||
        body.dataType !== "core" || plan.dataType !== "core" || body.continuation !== true || !body.executionCode ||
        body.forceCurrent !== undefined || body.modules !== undefined || plan.releases.length !== 1 ||
        release.installer || release.versioningPolicy !== "IMMUTABLE" ||
        !Array.isArray(body.releaseCodes) || body.releaseCodes.length !== 1 || body.releaseCodes[0] !== release.releaseCode ||
        !body.expectedReleases || Object.keys(body.expectedReleases).length !== 1 || body.expectedReleases[release.releaseCode] !== release.version)
      throw this.fail("Recovery requires one exact Core release, original execution, failed run and revision");
    const scope = this.scope(request, true);
    const row = await this.load(scope, body.executionCode);
    if (scope.tenant !== plan.tenant || row.planHash !== this.hash(this.identity(plan)) || row.steps.length !== 1)
      throw this.fail("The original actor, receiver or immutable plan changed");
    const step = row.steps[0];
    if (step.recovery?.originalRunId === command.runId && step.recovery.originalExecutionRevision === command.expectedExecutionRevision)
      return this.response(await this.reconcile(scope, row, plan), plan);
    if (row.status !== "UNCERTAIN" || step.status !== "RUNNING" || step.recovery || step.runId ||
        row.revision !== 3 || command.expectedExecutionRevision !== row.revision)
      throw this.fail("Only an unchanged first-use uncertain receipt without a prior recovery is eligible");
    const evidence = await this.failedFirstInstallProof(request, scope, row, release, command);
    const claimed = await this.checkpoint(scope, row, { status: "RUNNING", steps: [{ ...step, recovery: evidence }] });
    return this.dispatchStep(request, scope, claimed, plan, release, evidence);
  },
  /** Recheck settled members before advancing. A historical execution cannot certify a changed installation. */
  verifyDependencies: function (scope, row, plan, receipts) {
    const owner = SERVICE.DefaultDataReleaseService;
    for (const [index, step] of row.steps.entries()) {
      if (!["COMPLETED", "SKIPPED"].includes(step.status)) continue;
      const code = owner.installationCode(scope.tenant, plan.releases[index]);
      const matching = receipts.filter(receipt => receipt.code === code);
      const [receipt] = matching;
      if (matching.length !== 1 || receipt.status !== "CURRENT" || receipt.active === false ||
          (receipt.tenant !== undefined && receipt.tenant !== scope.tenant) ||
          receipt.version !== step.version || receipt.checksum !== step.checksum ||
          (step.status === "COMPLETED" && receipt.executionId !== row.code) ||
          (step.runId && step.runId !== receipt.runId))
        throw this.fail("Recorded dependency changed. Inspect the owner receipt before continuing.");
    }
  },
  /** Reconciles only exact successful installation receipts. Unknown writes never become retries. */
  reconcile: async function (scope, row, plan) {
    const owner = SERVICE.DefaultDataReleaseService,
      receipts = await owner.getInstallations(scope.tenant);
    if (row.status !== "COMPLETED") this.verifyDependencies(scope, row, plan, receipts);
    const current = row.steps.find((step) => step.status === "RUNNING");
    if (!current) return row;
    const release = plan.releases.find(
      (item) => item.releaseCode === current.releaseCode,
    );
    const matches = receipts.filter(item => item.code === owner.installationCode(scope.tenant, release));
    const [receipt] = matches;
    if (
      matches.length !== 1 || receipt.active === false ||
      (receipt.tenant !== undefined && receipt.tenant !== scope.tenant) ||
      receipt.status !== "CURRENT" ||
      receipt.executionId !== row.code ||
      receipt.version !== current.version ||
      receipt.checksum !== current.checksum
    )
      return row;
    const steps = row.steps.map((step) =>
      step === current
        ? { ...step, status: "COMPLETED", runId: receipt.runId || null }
        : step,
    );
    return this.checkpoint(scope, row, {
      steps,
      status: steps.every((step) =>
        ["COMPLETED", "SKIPPED"].includes(step.status),
      )
        ? "COMPLETED"
        : "READY",
    });
  },
  /** Executes one next immutable release, with intent persisted before calling the existing importer. */
  continue: async function (request, plan) {
    if (Object.hasOwn(request.releaseRequest || {}, "recoverOwnedMembers"))
      return this.recoverOwnedMembers(request, plan);
    if (Object.hasOwn(request.releaseRequest || {}, "recoverFailedRun"))
      return this.recoverFailedFirstInstall(request, plan);
    const { scope, row: begun } = await this.begin(request, plan);
    if (begun.planHash !== this.hash(this.identity(plan)))
      throw this.fail(
        "Reviewed import source changed; do not continue this execution",
      );
    let row = await this.reconcile(scope, begun, plan);
    // Reconciliation is a separate acknowledgement step and never dispatches more work.
    if (row !== begun || row.status !== "READY")
      return this.response(row, plan);
    const step = row.steps.find((item) => item.status === "PENDING");
    if (!step) throw this.fail("Import execution has no pending release");
    const release = plan.releases.find(
      (item) => item.releaseCode === step.releaseCode,
    );
    const before = await SERVICE.DefaultDataReleaseService.operationReleases({ ...plan, releases: [release] }, "AVAILABLE");
    if (before.length !== 1 || before[0]?.releaseCode !== step.releaseCode ||
        before[0].version !== step.version || before[0].checksum !== step.checksum ||
        !["NOT_INSTALLED", "UPDATE_AVAILABLE"].includes(before[0].status))
      throw this.fail("Pending release changed. Inspect the installation before continuing.");
    const steps = row.steps.map((item) =>
      item === step ? { ...item, status: "RUNNING" } : item,
    );
    row = await this.checkpoint(scope, row, { status: "RUNNING", steps });
    return this.dispatchStep(request, scope, row, plan, release);
  },
  /** Invokes the ordinary fenced import once and retains all existing evidence if acknowledgement is lost. */
  dispatchStep: async function (request, scope, row, plan, release, recovery) {
    const owner = SERVICE.DefaultDataReleaseService;
    const onePlan = { ...plan, releases: [release] };
    const admission = { active: true, plan: onePlan, executionId: row.code, recovery };
    try {
      await executionAdmission.run(admission, () =>
        owner.executePreparedPlan(request, onePlan),
      );
    } catch (error) {
      const reconciled = await this.reconcile(scope, row, plan);
      if (reconciled !== row) return this.response(reconciled, plan);
      row = await this.checkpoint(scope, row, { status: "UNCERTAIN" });
      return this.response(row, plan);
    } finally {
      admission.active = false;
    }
    row = await this.reconcile(scope, row, plan);
    return this.response(row, plan);
  },
  /** Private execution binding cannot be supplied in an HTTP body or serialized plan. */
  executionIdentity: function (plan) {
    const admission = executionAdmission.getStore();
    return admission?.active === true && admission.plan === plan
      ? admission.executionId
      : undefined;
  },
  /** Binds the existing failed installation revision privately to the ordinary import claim. */
  recoveryPreimage: function (plan) {
    const admission = executionAdmission.getStore();
    return admission?.active === true && admission.plan === plan ? admission.recovery : undefined;
  },
  /** Wraps the public execution projection in the normal import response contract. */
  response: async function (row, plan) {
    return {
      code: "SUC_IMP_00000",
      data: {
        dataType: plan.dataType,
        tenant: plan.tenant,
        releases: await SERVICE.DefaultDataReleaseService.operationReleases(
          plan,
          "AVAILABLE",
        ),
        ...(plan.requestSelection ? { selection: plan.requestSelection } : {}),
        referenceReleases:
          SERVICE.DefaultDataReleaseService.publicReferenceReleases(plan),
        execution: this.project(row),
      },
    };
  },
};
