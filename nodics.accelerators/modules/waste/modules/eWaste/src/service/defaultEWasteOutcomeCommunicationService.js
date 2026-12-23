/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const { intentCode: communicationIntentCode } = require("../../../../../../../nodics.communication/modules/commsCore/src/service/defaultCommunicationCoreService");
const { isDeepStrictEqual } = require("node:util");
const reviewDiagnostics = require("../utils/reviewDiagnostics");
const deliveryStatuses = [
  "ACCEPTED", "SUPPRESSED", "QUEUED", "DELIVERING", "DELIVERED", "FAILED",
  "CANCELLED", "RETRY_PENDING", "UNCERTAIN", "DEAD_LETTER", "UNCONFIGURED",
];

/**
 * @module eWaste/service/defaultEWasteOutcomeCommunicationService
 * @description Composes persisted Waste decisions with Communication-owned delivery; source metadata stores references and a safe status projection, never a second delivery ledger.
 * @owner eWaste @layer service
 * @override Configure templates and owning endpoint. Recipient and comment always come from authorized immutable source records.
 */
const outcomes = require("../utils/utils");

module.exports = {
  /**
   * Routes a protected outcome request to the active Operational Communication owner.
   * @param {Object} request Original admitted Waste request.
   * @param {Object} config Effective outcome communication settings.
   * @param {string} path Exact existing Communication route.
   * @param {Object} payload Canonical delivery source or lifecycle command.
   * @returns {Promise<Object>} Acknowledgement from the owning route.
   */
  invokeCommunication: function (request, config, path, payload) {
    return SERVICE.DefaultEWasteExperienceService.remote(request, "commsApi", config?.connectionName,
      path, "POST", payload, undefined, { authorityName: "engagement", secureTransport: { required: true } });
  },
  /** Composes a human-scoped read with an exact persisted source/intent diagnostic; never retries or updates delivery. */
  inspectDiagnostic: async function (request, detail) {
    if (!detail || !["APPROVED", "REJECTED"].includes(detail.submissionStatus) ||
      detail.metadata?.outcomeDelivery?.status !== "UNCERTAIN") return detail;
    const unavailable = { classification: "DIAGNOSTIC_UNAVAILABLE", message: "The recorded notification diagnostic could not be qualified. Delivery remains unconfirmed." };
    const access = SERVICE.DefaultWasteOperationalAccessService;
    const experience = SERVICE.DefaultEWasteExperienceService;
    try {
      await access.authorize(request, "waste.review.queue.read");
      const record = await experience.store().one("wasteSubmission", request, request.code);
      if (!record || record.code !== detail.code || record.code !== request.code || record.revision !== detail.revision)
        throw Error("Current submission required");
      await access.assertRecord(request, "waste.review.queue.read", record);
      const pointer = record.metadata?.outcomeDelivery;
      if (pointer?.status !== "UNCERTAIN" || !/^COMM_[a-f0-9]{64}$/.test(pointer.intentCode || "") ||
        !Number.isSafeInteger(pointer.revision) || pointer.revision < 0)
        throw Error("Recorded intent required");
      const result = await this.invokeCommunication(request, experience.settings(request.tenant).outcomeCommunication,
        outcomes.diagnoseCommunication(pointer.intentCode).apiName,
        { sourceModule: "eWaste", sourceType: "wasteSubmission", sourceCode: record.code });
      const diagnostic = result?.diagnostic;
      const classes = ["ATTEMPT_NOT_RECORDED", "TRANSPORT_ACK_UNCONFIRMED", "DELIVERY_INTERRUPTED", "INVALID_PROVIDER_OUTCOME",
        "PROVIDER_ACCEPTED", "PROVIDER_CONFIGURATION_REQUIRED", "DESTINATION_UNAVAILABLE", "PROVIDER_UNAVAILABLE",
        "PROVIDER_THROTTLED", "PROVIDER_REJECTED", "ATTEMPT_UNCLASSIFIED", "ATTEMPT_STATUS_DIFFERS"];
      if (result?.intentCode !== pointer.intentCode || !Number.isSafeInteger(result.revision) || result.revision < pointer.revision ||
        !deliveryStatuses.includes(result.status) ||
        !classes.includes(diagnostic?.classification) || !Number.isSafeInteger(diagnostic?.attempt) || diagnostic.attempt < 0 ||
        typeof diagnostic.message !== "string" || !diagnostic.message.trim() || diagnostic.message.length > 400 || /[\x00-\x1f\x7f]/.test(diagnostic.message))
        throw Error("Diagnostic acknowledgement required");
      const current = await experience.store().one("wasteSubmission", request, record.code);
      await access.assertRecord(request, "waste.review.queue.read", current);
      if (!current || current.code !== record.code || current.revision !== record.revision ||
        current.metadata?.outcomeDelivery?.intentCode !== pointer.intentCode || current.metadata?.outcomeDelivery?.status !== "UNCERTAIN")
        throw Error("Submission changed");
      return { ...detail, notificationDiagnostic: { classification: diagnostic.classification, attempt: diagnostic.attempt,
        message: diagnostic.message, intentStatus: result.status } };
    } catch (_) {
      return { ...detail, notificationDiagnostic: unavailable };
    }
  },
  /**
   * Resolves the active application's browser endpoint or an explicit deployment selection.
   * @param {Object} link Effective in-app link policy.
   * @param {string} [tenant] Original submission tenant.
   * @returns {string|null} Mobile destination when a qualified endpoint exists.
   */
  inAppDetailDestination: function (link, tenant) {
    const settings = CONFIG.get("eWaste", tenant);
    if (link === undefined) link = settings?.outcomeCommunication?.detailLinks?.IN_APP;
    let code = link?.endpointCode;
    if (!link || code === null) return null;
    if (code !== undefined &&
        (typeof code !== "string" || !/^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(code) || code === "constructor" || code === "prototype"))
      throw new Error("Outcome detail link configuration is invalid");
    const application = settings?.application;
    const pack = application?.projectModuleName;
    const active = typeof NODICS === "undefined" ? undefined : NODICS.getActiveModules?.();
    if (!pack || !active?.includes(pack)) return null;
    const cors = CONFIG.get("httpHardening")?.cors;
    if (!cors) return null;
    const endpoints = SERVICE.DefaultHttpHardeningService;
    if (code === undefined) {
      if (!active.includes("eWaste") || SERVICE.DefaultModuleService?.isLocalModuleActive?.("eWaste") !== true) return null;
      const owner = NODICS.getRawModule?.("eWaste");
      const frontend = endpoints.storefrontFrontend(owner?.metaData?.nodics?.storefrontCors);
      const binding = NODICS.getRawModule?.(pack)?.metaData?.nodics?.salesChannelApplication;
      const selected = owner?.name === "eWaste" && binding?.sourceModule === owner.name &&
        binding.applicationCodePath === owner.name + ".application.code";
      const expected = application.frontendModuleName === undefined && selected
        ? frontend?.packageName : application.frontendModuleName;
      if (!frontend || frontend.packageName !== expected) return null;
      code = frontend.endpoints.browser;
    }
    const originDefaults = cors.originDefaults || {};
    const explicitOrigin = endpoints.resolveCorsEndpointOrigins({
      originDefaults,
      originEndpoints: cors.originEndpoints,
    }).get(code);
    const inheritedEndpoint = cors.originEndpointDefaults && Object.hasOwn(cors.originEndpointDefaults, code)
      ? cors.originEndpointDefaults[code] : undefined;
    const origin = explicitOrigin ?? (inheritedEndpoint === undefined
      ? null
      : endpoints.createCorsOrigin(inheritedEndpoint, originDefaults));
    return origin === null ? null : new URL("/mobile", origin).href;
  },
  /**
   * Builds a record-specific link from the channel override or selected storefront.
   * @param {Object} config Effective outcome communication configuration.
   * @param {string} channel Selected delivery channel.
   * @param {string} code Recorded submission code.
   * @param {string} [tenant] Original submission tenant.
   * @returns {string|null} Detail link or null when no channel destination is selected.
   */
  detailLink: function (config, channel, code, tenant) {
    const link = config.detailLinks?.[channel];
    if (!link) return null;
    const destination = link.url ?? (channel === "IN_APP" ? this.inAppDetailDestination(link, tenant) : null);
    if (destination === null) return null;
    if (typeof code !== "string" || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,179}$/.test(code) ||
      typeof link.parameter !== "string" || !/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(link.parameter))
      throw new Error("Outcome detail link configuration is invalid");
    const url = new URL(destination);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password || url.hash)
      throw new Error("Outcome detail link configuration is invalid");
    url.searchParams.set(link.parameter, code);
    return url.href;
  },
  /** Accepts only a bounded owner acknowledgement for the original intent, without regressing its revision. */
  assertDelivery: function (delivery, existing) {
    if (!delivery || typeof delivery.intentCode !== 'string' ||
      !/^[A-Za-z0-9][A-Za-z0-9._-]{0,179}$/.test(delivery.intentCode) ||
      !deliveryStatuses.includes(delivery.status) ||
      !Number.isSafeInteger(delivery.revision) || delivery.revision < 0 ||
      (existing?.intentCode && delivery.intentCode !== existing.intentCode) ||
      (Number.isSafeInteger(existing?.revision) && delivery.revision < existing.revision))
      throw new Error('Outcome notification acknowledgement is invalid');
    const pointer = { intentCode: delivery.intentCode, status: delivery.status, revision: delivery.revision };
    if (Number.isSafeInteger(delivery.attempt) && delivery.attempt >= 0) pointer.attempt = delivery.attempt;
    if (pointer.status === "RETRY_PENDING" && (delivery.nextAttemptAt instanceof Date ||
      typeof delivery.nextAttemptAt === "string" && delivery.nextAttemptAt.length <= 32) &&
      Number.isFinite(new Date(delivery.nextAttemptAt).getTime())) pointer.nextAttemptAt = new Date(delivery.nextAttemptAt).toISOString();
    return pointer;
  },
  /** Resolves current owner consent without changing the delivery recipient, template or transport. */
  settingsFor: async function (request) {
    const defaults = SERVICE.DefaultEWasteExperienceService.settings(request.tenant).outcomeCommunication || {};
    if (Object.hasOwn(defaults, "enabled") && defaults.enabled !== null && typeof defaults.enabled !== "boolean")
      throw new Error("Outcome delivery policy is unavailable");
    if (defaults.enabled === false) return defaults;
    const row = await SERVICE.DefaultEWasteJourneyService.readPolicy(request);
    // An explicit deployment override applies only when the owner has no decision.
    const retained = { ...defaults, enabled: defaults.enabled === true };
    if (row === undefined) return retained;
    if (row?.active !== true) return { ...defaults, enabled: false };
    if (!Object.hasOwn(row, "outcomeCommunication")) return retained;
    const policy = row.outcomeCommunication;
    if (!policy || Object.getPrototypeOf(policy) !== Object.prototype ||
        Object.keys(policy).sort().join(",") !== "enabled,telegramDetailUrl" ||
        typeof policy.enabled !== "boolean" ||
        (policy.telegramDetailUrl !== null &&
          (typeof policy.telegramDetailUrl !== "string" ||
            !/^https:\/\/t\.me\/[A-Za-z][A-Za-z0-9_]{4,31}$/.test(policy.telegramDetailUrl))))
      throw new Error("Outcome delivery policy is unavailable");
    return {
      ...defaults,
      enabled: policy.enabled,
      detailLinks: {
        ...defaults.detailLinks,
        TELEGRAM: { ...defaults.detailLinks?.TELEGRAM, url: policy.telegramDetailUrl },
      },
    };
  },
  /** Recovers a first acknowledgement from the exact original source, without sending or changing its content. */
  recoverOriginal: async function (request, config, submission, idempotencyKey) {
    const tenant = request.authData?.tenant || request.tenant;
    if (typeof tenant !== "string" || !tenant ||
        [request.tenant, request.tenantCode, request.authData?.tenantCode].some(value => value !== undefined && value !== tenant) ||
        (request.code !== undefined && request.code !== submission.code)) return null;
    const intentCode = communicationIntentCode(tenant, idempotencyKey);
    try {
      const value = await this.invokeCommunication(request, config,
        outcomes.diagnoseCommunication(intentCode).apiName,
        { sourceModule: "eWaste", sourceType: "wasteSubmission", sourceCode: submission.code });
      if (!value || !deliveryStatuses.includes(value.status)) return null;
      return this.assertDelivery({ intentCode: value.intentCode, status: value.status, revision: value.revision }, { intentCode });
    } catch (_) {
      return null;
    }
  },
  /** Identifies the reviewed source and recipient shared by dispatch and recovery. */
  outcomeSource: function (row) {
    return { code: row?.code, tenant: row?.tenant, status: row?.submissionStatus,
      customer: row?.submitterRef, source: row?.sourceContext, origin: row?.metadata?.origin,
      key: row?.metadata?.reviewKey, reason: row?.metadata?.publicReason };
  },
  /** Sends the recorded outcome, isolating optional delivery failure from review and settlement. */
  notify: async function (request, submission) {
    const experience = SERVICE.DefaultEWasteExperienceService;
    const existing = submission.metadata?.outcomeDelivery;
    if (
      !["APPROVED", "REJECTED"].includes(submission.submissionStatus) ||
      (existing?.intentCode && request.retryDelivery !== true)
    )
      return submission;
    const original = structuredClone(this.outcomeSource(submission));
    const authority = () => ({ auth: request.authData, token: request.authorization, tenant: request.tenant, code: request.code });
    const admitted = structuredClone(authority());
    const check = () => {
      if (!isDeepStrictEqual(authority(), admitted) || !isDeepStrictEqual(original, this.outcomeSource(submission)))
        throw new Error("Notification source changed");
    };
    const config = await this.settingsFor(request);
    check();
    const maySend = config.enabled === true;
    if (!maySend && (existing?.intentCode ||
        (existing?.status !== "PENDING" && request.retryDelivery !== true))) return submission;
    const origin = submission.metadata?.origin || {},
      comment = submission.metadata?.publicReason || "";
    const sourceKey = submission.metadata.reviewKey;
    if (!sourceKey)
      throw new Error("Recorded decision is required for outcome delivery");
    const channel = origin.channel === "TELEGRAM" ? "TELEGRAM" : "IN_APP";
    const idempotencyKey = "waste-outcome:" + submission.code + ":" + sourceKey;
    const tenant = request.authData?.tenant ?? request.tenant;
    if (typeof tenant !== 'string' || !tenant || [request.tenant, request.tenantCode, request.authData?.tenantCode, submission.tenant]
      .some(value => value !== undefined && value !== tenant)) throw new Error('Original outcome tenant is required');
    const expected = existing?.intentCode ? existing : { intentCode: communicationIntentCode(tenant, idempotencyKey) };
    let delivery, acknowledged, diagnostic;
    let stage = "LINK_CONFIGURATION";
    try {
      const detailUrl = !maySend || existing?.intentCode ? null : this.detailLink(config, channel, submission.code, request.tenant);
      stage = "DISPATCH";
      if (!maySend) {
        delivery = await this.recoverOriginal(request, config, submission, idempotencyKey);
        if (!delivery) return submission;
      } else if (existing?.intentCode) {
        delivery = await this.invokeCommunication(request, config, outcomes.retryCommunication(existing.intentCode).apiName, {});
      } else delivery = await this.invokeCommunication(
        request,
        config,
        outcomes.requestCommunication().apiName,
        {
          sourceModule: "eWaste",
          sourceType: "wasteSubmission",
          sourceCode: submission.code,
          templateCode: config.templateCode,
          recipientId: submission.submitterRef.code,
          recipientAddressReference:
            channel === "TELEGRAM"
              ? origin.identityLinkCode
              : submission.submitterRef.code,
          purpose: "WASTE_REVIEW_OUTCOME",
          channel,
          locale: "en",
          idempotencyKey,
          variables: {
            submissionCode: submission.code,
            status: submission.submissionStatus,
            comment,
            ...(detailUrl ? { detailUrl } : {}),
          },
          correlationId: request.correlationId || sourceKey,
        },
      );
      stage = "ACKNOWLEDGEMENT";
      acknowledged = this.assertDelivery(delivery, expected);
      delivery = acknowledged;
      if (
        maySend && !existing?.intentCode && request.retryDelivery === true &&
        ["RETRY_PENDING", "ACCEPTED", "DELIVERING"].includes(delivery.status) &&
        (await this.settingsFor(request)).enabled === true
      ) {
        stage = "DISPATCH";
        check();
        const retried = await this.invokeCommunication(
          request,
          config,
          outcomes.retryCommunication(delivery.intentCode).apiName,
          {},
        );
        stage = "ACKNOWLEDGEMENT";
        delivery = this.assertDelivery(retried, delivery);
      }
    } catch (error) {
      check();
      diagnostic = reviewDiagnostics.outcome(stage, error);
      delivery = acknowledged || (!existing?.intentCode && stage === "DISPATCH"
        ? await this.recoverOriginal(request, config, submission, idempotencyKey)
        : null);
    }
    check();
    const current = await experience
      .store()
      .one("wasteSubmission", request, submission.code);
    check();
    if (!isDeepStrictEqual(original, this.outcomeSource(current))) throw new Error("Notification source changed");
    if (request.retryDelivery === true && request.authData?.principalType === "human") {
      await SERVICE.DefaultWasteOperationalAccessService.assertRecord(request, "waste.review.approve", current);
      check();
    }
    // A failed retry is not evidence that the durable intent or its status changed.
    const currentDelivery = current.metadata.outcomeDelivery;
    if (currentDelivery?.intentCode && (!delivery ||
      currentDelivery.intentCode !== delivery.intentCode ||
      (Number.isSafeInteger(currentDelivery.revision) && currentDelivery.revision >= delivery.revision)))
      return current;
    if (!delivery) delivery = {
      status: "PENDING",
      message: diagnostic.message,
      diagnostic,
    };
    if (
      JSON.stringify(current.metadata.outcomeDelivery) ===
      JSON.stringify(delivery)
    )
      return current;
    return experience
      .store()
      .update("wasteSubmission", request, current, {
        metadata: { ...current.metadata, outcomeDelivery: delivery },
      });
  },
  /** Reconciles a recorded uncertain message after scope-specific approver confirmation. */
  resolve: async function (request) {
    const access = SERVICE.DefaultWasteOperationalAccessService,
      experience = SERVICE.DefaultEWasteExperienceService;
    await access.authorize(request, "waste.review.approve");
    const submission = await experience
      .store()
      .one("wasteSubmission", request, request.code);
    await access.assertRecord(request, "waste.review.approve", submission);
    if (submission.code !== request.code || !["APPROVED", "REJECTED"].includes(submission.submissionStatus))
      throw new Error("Recorded decision is required for notification reconciliation");
    const original = structuredClone(this.outcomeSource(submission));
    const pointer = submission.metadata?.outcomeDelivery,
      payload = request.payload || {};
    if (!pointer?.intentCode || pointer.status !== "UNCERTAIN")
      throw new Error("No uncertain notification is available");
    if (!Number.isSafeInteger(pointer.revision) || payload.expectedDeliveryRevision !== pointer.revision)
      throw new Error("Notification evidence changed; reload before reconciliation");
    if (payload.action === "AUTHORIZE_RESEND" && (await this.settingsFor(request)).enabled !== true)
      throw new Error("Outcome delivery is disabled");
    const config = experience.settings(request.tenant).outcomeCommunication;
    const delivery = this.assertDelivery(await this.invokeCommunication(
      request,
      config,
      outcomes.resolveCommunication(pointer.intentCode).apiName,
      {
        action: payload.action,
        confirmed: payload.confirmed === true,
        expectedRevision: payload.expectedDeliveryRevision,
        reason: payload.reason,
        sourceCode: submission.code,
        sourceModule: "eWaste",
        operatorRef: {
          module: "profile",
          schema: "employee",
          code: request.authData.loginId,
        },
      },
    ), pointer);
    const current = await experience
      .store()
      .one("wasteSubmission", request, submission.code);
    await access.assertRecord(request, "waste.review.approve", current);
    const latest = current.metadata?.outcomeDelivery;
    if (latest?.intentCode !== pointer.intentCode || !isDeepStrictEqual(original, this.outcomeSource(current)))
      throw new Error("Notification reference changed; reload before reconciliation");
    if (Number.isSafeInteger(latest.revision) && latest.revision >= delivery.revision) {
      if (latest.revision === delivery.revision && latest.status !== delivery.status)
        throw new Error("Notification evidence conflicts with its owner");
      return current;
    }
    if (current.revision !== submission.revision || latest.revision !== pointer.revision || latest.status !== pointer.status)
      throw new Error("Notification reference changed; reload before reconciliation");
    return experience
      .store()
      .update("wasteSubmission", request, current, {
        metadata: { ...current.metadata, outcomeDelivery: delivery },
      });
  },
  /** Checks current review scope before recovering notification only. */
  retry: async function (request) {
    const access = SERVICE.DefaultWasteOperationalAccessService;
    const permission = "waste.review.approve";
    await access.authorize(request, permission);
    const submission = await SERVICE.DefaultWastePersistenceService.one(
      "wasteSubmission",
      request,
      request.code,
    );
    await access.assertRecord(request, permission, submission);
    const workspace = SERVICE.DefaultWasteReviewWorkspaceService;
    const delivery = workspace.outcomeDelivery(submission.metadata?.outcomeDelivery);
    const notification = workspace.outcomeNotification(submission, delivery, request.tenant);
    if (submission.code !== request.code || request.confirmed !== true || !notification?.retryAllowed)
      throw new Error("Recorded decision is required for notification retry");
    const current = await this.notify({ ...request, retryDelivery: true }, submission);
    await access.assertRecord(request, permission, current);
    return workspace.project(current, request.tenant);
  },
};
