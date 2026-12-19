/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";
/** @module commsApi/src/facade/defaultCommunicationApiFacade @description Applies owner, tenant, and DTO projection boundaries to Communication API operations. @layer facade @owner commsApi @override Later facades may enrich safe DTOs without bypassing policy. */
module.exports = {
  /** Separately admits bounded attempt diagnostics without widening the frozen status-inspection DTO. */
  diagnoseDelivery: async function (request) {
    this.requirePrivateEntry(request);
    const payload = request.payload;
    const fields = ["sourceModule", "sourceType", "sourceCode"];
    if (!payload || typeof payload !== "object" || Array.isArray(payload) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(payload)) ||
      Reflect.ownKeys(payload).length !== fields.length ||
      fields.some(field => !Object.hasOwn(payload, field) || typeof payload[field] !== "string" ||
        !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,179}$/.test(payload[field])) ||
      Reflect.ownKeys(request.query || {}).length)
      throw new CLASSES.NodicsError("ERR_COMMS_INTEGRATION_INPUT");
    const source = Object.fromEntries(fields.map(field => [field, payload[field]]));
    await this.authorizeSource(request, source.sourceModule);
    const tenant = request.tenant;
    let intent;
    try {
      intent = await this.authorizeIntent(request, source.sourceModule);
    } catch (error) {
      if (error?.code === "ERR_COMMS_INTEGRATION_CONTEXT") throw error;
      throw new CLASSES.NodicsError("ERR_COMMS_INTEGRATION_STORAGE");
    }
    if (fields.some(field => intent[field] !== source[field]))
      throw new CLASSES.NodicsError("ERR_COMMS_INTEGRATION_CONTEXT");
    const operations = SERVICE.DefaultCommunicationOperationsService;
    const inspected = operations.inspect(request, intent);
    const snapshot = { intentCode: inspected.intentCode, status: inspected.status, revision: inspected.revision };
    const result = await operations.diagnose(request, intent);
    let current;
    try { current = await this.authorizeIntent(request, source.sourceModule); }
    catch (error) {
      if (error?.code === "ERR_COMMS_INTEGRATION_CONTEXT") throw error;
      throw new CLASSES.NodicsError("ERR_COMMS_INTEGRATION_STORAGE");
    }
    if (request.tenant !== tenant || current.tenant !== tenant || current.revision !== intent.revision ||
      current.status !== intent.status || current.attempt !== intent.attempt || current.sourceModule !== intent.sourceModule ||
      fields.some(field => current[field] !== source[field] || request.payload[field] !== source[field]) ||
      result?.diagnostic?.attempt !== (intent.attempt ?? 0))
      throw new CLASSES.NodicsError("ERR_COMMS_INTEGRATION_STORAGE");
    return { ...snapshot, diagnostic: require("../service/defaultCommunicationOperationsService").diagnostic(
      result?.diagnostic?.classification, result?.diagnostic?.attempt) };
  },
  /** Requires admitted exact-object capture protection; caller flags never establish private entry. @param {Object} request Verified route/owner entry. @param {string} code Fixed safe refusal. @returns {void} */
  requirePrivateEntry: function (
    request,
    code = "ERR_COMMS_INTEGRATION_CONTEXT",
  ) {
    if (
      SERVICE.DefaultLoggerService?.hasPrivateCaptureProtection?.(request) !==
      true
    )
      throw new CLASSES.NodicsError(code);
  },
  /**
   * Inspects one source-authorized persisted intent without retry or delivery effects.
   * @param {Object} request Signed service context, exact intent code and empty body.
   * @returns {Promise<Object>} Only intentCode, persisted status and managed revision.
   * @override Narrow source admission; never widen the three-field private DTO.
   */
  inspectDelivery: async function (request) {
    this.requirePrivateEntry(request);
    const payload = request.payload;
    if (
      !payload ||
      typeof payload !== "object" ||
      Array.isArray(payload) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(payload)) ||
      Reflect.ownKeys(payload).length !== 0
    )
      throw new CLASSES.NodicsError("ERR_COMMS_INTEGRATION_INPUT");
    await this.authorizeSource(request);
    let intent;
    try {
      intent = await this.authorizeIntent(request);
    } catch (error) {
      if (error?.code === "ERR_COMMS_INTEGRATION_CONTEXT") throw error;
      throw new CLASSES.NodicsError("ERR_COMMS_INTEGRATION_STORAGE");
    }
    const result = await SERVICE.DefaultCommunicationOperationsService.inspect(
      request,
      intent,
    );
    return {
      intentCode: result.intentCode,
      status: result.status,
      revision: result.revision,
    };
  },
  /** Delegates sensitive service verification commands to the existing Communication owner boundary. */
  executeVerification: function (request) {
    this.requirePrivateEntry(request, "ERR_COMMS_VERIFY_CONTEXT");
    return SERVICE.DefaultCommunicationVerificationOperationService.execute(request);
  },
  /** Resolves only an explicitly confirmed recorded uncertainty. */ resolveDelivery:
    async function (request) {
      this.requirePrivateEntry(request);
      const payload = request.payload || {};
      const bound = payload.sourceModule !== undefined || payload.sourceCode !== undefined;
      if (bound && (typeof payload.sourceModule !== "string" ||
        !/^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(payload.sourceModule) ||
        typeof payload.sourceCode !== "string" ||
        !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,179}$/.test(payload.sourceCode)))
        throw new CLASSES.NodicsError("ERR_COMMS_INTEGRATION_INPUT");
      const intent = await this.authorizeIntent(request, bound ? payload.sourceModule : undefined);
      if (bound && (intent.sourceModule !== payload.sourceModule || intent.sourceCode !== payload.sourceCode))
        throw new CLASSES.NodicsError("ERR_COMMS_INTEGRATION_CONTEXT");
      return SERVICE.DefaultCommunicationRuntimeService.resolveUncertain(
        request,
        request.intentCode,
        payload,
      );
    },
  /** Requests a private durable intent for a trusted integration. */ requestCommunication:
    function (request) {
      this.requirePrivateEntry(request);
      if (typeof request.payload?.sourceModule !== "string")
        throw new CLASSES.NodicsError("ERR_COMMS_INTEGRATION_CONTEXT");
      const payload = { ...request.payload };
      const admission = this.authorizeSource(request, payload.sourceModule);
      const invoke = () => SERVICE.DefaultCommunicationRuntimeService.request(
        request,
        payload,
      );
      return admission ? admission.then(invoke) : invoke();
    },
  /**
   * Requires signed runtime delegation for Communication and the selected domain.
   * Payload names and ordinary service groups never supply source authority.
   * @param {Object} request Router-validated service context.
   * @param {string} [sourceModule] Domain owner from the command or stored intent.
   * @returns {Promise<void>|void} Exact tenant, permission and module-scoped authority.
   * @override Later layers may narrow admission, never infer it from caller data.
   */
  authorizeSource: function (request, sourceModule) {
    this.requirePrivateEntry(request);
    const auth = request.authData;
    if (
      !auth ||
      auth.tokenType !== "service" ||
      auth.principalType !== "service" ||
      !(auth.principalId || auth.serviceId || auth.loginId) ||
      typeof auth.tenant !== "string" ||
      !auth.tenant ||
      request.tenant !== auth.tenant ||
      !Array.isArray(auth.permissions) ||
      !auth.permissions.includes("communication.request") ||
      !Array.isArray(auth.modules) ||
      auth.modules.length > 512 ||
      auth.modules.some((value) => typeof value !== "string") ||
      !auth.modules.includes("commsApi") ||
      (sourceModule !== undefined &&
        (typeof sourceModule !== "string" ||
          !/^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(sourceModule) ||
          !auth.modules.includes(sourceModule)))
    )
      throw new CLASSES.NodicsError("ERR_COMMS_INTEGRATION_CONTEXT");
    if (
      sourceModule === undefined &&
      request.payload?.sourceModule !== undefined
    )
      throw new CLASSES.NodicsError("ERR_COMMS_INTEGRATION_CONTEXT");
    if (sourceModule === undefined) return;
    const owner = SERVICE.DefaultCommunicationRuntimeService;
    // Keep synchronous authorization for standalone integrations without a schema registry.
    if (!owner?.sourceApproval && (typeof NODICS === "undefined" || typeof NODICS.getModule !== "function")) {
      const sources = CONFIG.get("communication", auth.tenant)?.trustedSourceModules;
      if (Array.isArray(sources) && sources.includes(sourceModule)) return;
    }
    try {
      const approval = owner.sourceApproval(request, sourceModule, "intentSources");
      if (approval) return approval.then(confirm => confirm?.()).catch(() => {
        throw new CLASSES.NodicsError("ERR_COMMS_INTEGRATION_CONTEXT");
      });
    } catch {
      throw new CLASSES.NodicsError("ERR_COMMS_INTEGRATION_CONTEXT");
    }
  },
  /**
   * Admits one stored intent's source without exposing its recipient or content.
   * The signed tenant/permission check runs before any owner read.
   * @param {Object} request Exact intent code and fresh service context.
   * @returns {Promise<Object>} Private owner record for exactly one source-authorized stored intent.
   */
  authorizeIntent: async function (request, expectedSourceModule) {
    await this.authorizeSource(request, expectedSourceModule);
    if (!/^COMM_[a-f0-9]{64}$/.test(request.intentCode || ""))
      throw new CLASSES.NodicsError("ERR_COMMS_INTEGRATION_CONTEXT");
    const rows = await SERVICE.DefaultCommunicationRuntimeService.list(
      "CommsIntent",
      request,
      { code: request.intentCode },
      2,
    );
    if (rows.length !== 1 || rows[0].code !== request.intentCode)
      throw new CLASSES.NodicsError("ERR_COMMS_INTEGRATION_CONTEXT");
    await this.authorizeSource(request, rows[0].sourceModule);
    if (typeof rows[0].sourceModule !== "string")
      throw new CLASSES.NodicsError("ERR_COMMS_INTEGRATION_CONTEXT");
    return rows[0];
  },
  /** Projects allow-listed fields. */ project: function (value, name, tenant) {
    const fields = CONFIG.get("communicationApi", tenant)?.projections?.[name];
    const permitted = require("../../config/properties").communicationApi.projections[name];
    if (!Array.isArray(fields) || !Array.isArray(permitted) || fields.some(field => !permitted.includes(field))) {
      throw new Error("Invalid Communication response projection");
    }
    let one = (item) =>
      Object.fromEntries(
        fields
          .filter((field) => item && Object.hasOwn(item, field) && item[field] !== undefined)
          .map((field) => [field, item[field]]),
      );
    return Array.isArray(value) ? value.map(one) : one(value);
  },
  /**
   * Lists the canonical customer's messages after a strict Profile owner read.
   * @param {Object} request Router-admitted customer access identity and exact HTTP bearer.
   * @returns {Promise<Array>} Allowlisted inbox DTOs with recipient-matched source selectors.
   * @override Later layers may enrich projections, never replace bearer admission or recipient isolation.
   */ listInbox:
    async function (request) {
      if (request.authData?.principalType === "human") return this.listEmployeeInbox(request);
      const auth = request.authData;
      const authorization = request.authorization;
      const bearer =
        typeof authorization === "string"
          ? authorization.match(/^Bearer[ \t]+([A-Za-z0-9._~+/-]+=*)$/i)
          : null;
      if (
        auth?.principalType !== "customer" ||
        auth.tokenType !== "access" ||
        typeof auth.loginId !== "string" ||
        !auth.loginId.trim() ||
        typeof request.tenant !== "string" ||
        !request.tenant ||
        auth.tenant !== request.tenant ||
        !bearer ||
        bearer[0] !== authorization ||
        request.auth?.type !== "bearer" ||
        request.auth.credential !== bearer[1]
      )
        throw new Error("Customer context required");
      const profileResponse = await SERVICE.DefaultModuleService.invokeModule({
        secureTransport: { required: true },
        followRedirects: false,
        local: false,
        moduleName: "profile",
        connectionName: "profile",
        apiName: "/customer",
        methodName: "POST",
        tenant: request.tenant,
        request: { tenant: request.tenant },
        requestBody: {
          query: { loginId: auth.loginId },
          options: { recursive: false },
          searchOptions: { pageSize: 2, pageNumber: 1 },
        },
        header: {
          Authorization: authorization,
          "X-Enterprise-Code": auth.entCode || request.tenant,
        },
        maxAttempts: 1,
        timeoutMs: 10000,
      });
      const profile =
        SERVICE.DefaultCommunicationRuntimeService.rows(profileResponse);
      const customer = profile[0];
      if (
        profileResponse.count !== 1 ||
        profile.length !== 1 ||
        typeof customer?.code !== "string" ||
        !customer.code.trim() ||
        customer.loginId !== auth.loginId ||
        (customer.tenant !== undefined && customer.tenant !== request.tenant) ||
        (profileResponse.responseCode !== undefined &&
          (!Number.isInteger(Number(profileResponse.responseCode)) ||
            Number(profileResponse.responseCode) < 200 ||
            Number(profileResponse.responseCode) >= 300))
      )
        throw new Error("Customer identity unavailable");
      return this.listRecipientInbox(request, customer.code);
    },
  /** Reads an Employee's canonical own inbox with the original bearer; no Customer account or purchaser fallback. */
  employeeInboxIdentity: async function (request) {
    const { isDeepStrictEqual: same } = require("node:util");
    const auth = request.authData, p = CONFIG.get("communicationApi", request.tenant)?.employeeInbox;
    const bearer = typeof request.authorization === "string" && request.authorization.match(/^Bearer[ \t]+([A-Za-z0-9._~+/-]+=*)$/i);
    if (auth?.principalType !== "human" || auth.tokenType !== "access" || auth.isSystem || !auth.loginId || !auth.entCode ||
        auth.tenant !== request.tenant || !bearer || bearer[0] !== request.authorization ||
        request.auth?.type !== "bearer" || request.auth.credential !== bearer[1] ||
        !p || !/^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(p.profileConnectionName || "") ||
        !Number.isSafeInteger(p.timeoutMs) || p.timeoutMs < 1 || p.timeoutMs > 60000 ||
        !Number.isSafeInteger(p.maxResponseBytes) || p.maxResponseBytes < 1) throw new Error("Employee context required");
    const pin = structuredClone({ auth, credential: request.auth, tenant: request.tenant, authorization: request.authorization, policy: p });
    const bound = () => {
      if (!same(pin.auth, request.authData) || !same(pin.credential, request.auth) || pin.tenant !== request.tenant || pin.authorization !== request.authorization ||
          !same(pin.policy, CONFIG.get("communicationApi", pin.tenant)?.employeeInbox) ||
          [request.entCode, request.enterpriseCode, auth.enterpriseCode].some(v => v !== undefined && v !== auth.entCode))
        throw new Error("Employee identity unavailable");
    };
    bound();
    const response = await SERVICE.DefaultModuleService.invokeModule({ secureTransport: { required: true }, local: false, moduleName: "profile", connectionName: p.profileConnectionName,
      targetAuthority: { publication: "OPERATIONAL" }, apiName: "/employee/inbox-identity", methodName: "GET",
      tenant: request.tenant, request: { tenant: request.tenant }, header: { Authorization: request.authorization, "X-Enterprise-Code": auth.entCode },
      maxAttempts: 1, timeoutMs: p.timeoutMs, maxResponseBytes: p.maxResponseBytes, followRedirects: false });
    bound();
    const identity = response?.data;
    if (response?.code !== "SUC_PRFL_00000" || response.success === false || response.failed === true || response.acknowledged === false || response.error ||
        response.responseCode !== undefined && (!Number.isFinite(Number(response.responseCode)) || Number(response.responseCode) < 200 || Number(response.responseCode) >= 300) ||
        response.errors !== undefined && (!Array.isArray(response.errors) || response.errors.length) ||
        identity?.contractVersion !== 1 || identity.tenant !== request.tenant || identity.enterpriseCode !== auth.entCode ||
        !/^profile-employee:[A-Za-z0-9_.:@|-]{1,128}$/.test(identity.recipientId || "")) throw new Error("Employee identity unavailable");
    return {recipientId:identity.recipientId,bound};
  },
  /** Query only the resolved employee inbox. */
  listEmployeeInbox: async function (request) {
    const {recipientId,bound}=await this.employeeInboxIdentity(request);
    const result=await this.listRecipientInbox(request,recipientId);
    bound();
    return result;
  },
  /** Request one current owner notice. Identity, channel, content and address are never client inputs. */
  receiveRightsNotice: async function (request) {
    const runtime=SERVICE.DefaultCommunicationRuntimeService;
    const fail=()=>{ throw new Error("Rights reminder could not be verified"); };
    SERVICE.DefaultLoggerService.assertSensitiveRequest(request);
    const {referenceCode,digest}=request.payload || {};
    if (Object.keys(request.payload || {}).sort().join() !== "digest,referenceCode" ||
        typeof referenceCode !== "string" || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,191}$/.test(referenceCode) ||
        typeof digest !== "string" || !/^[a-f0-9]{64}$/.test(digest) || request.authData?.runtimeScope) fail();
    const {recipientId,bound}=await this.employeeInboxIdentity(request);
    const server=runtime.mediaNoticeReceiver();
    if (!server) fail();
    const read=async()=>{
      bound();
      const service=SERVICE.DefaultMediaLifecycleCoordinationService;
      const local=CONFIG.get("runtimeRole")?.publication === "STAGED" && service &&
        SERVICE.DefaultInfraService?.getValidatedBuildIdentity?.().server === server;
      if (local) return service.rightsNotice({tenant:request.tenant,authData:request.authData,referenceCode});
      const reply=await SERVICE.DefaultModuleService.invokeModule({moduleName:"media",local:false,
        tenant:request.tenant,targetAuthority:{server,publication:"STAGED"},secureTransport:{required:true},
        header:{Authorization:request.authorization,"X-Enterprise-Code":request.authData.entCode},
        apiName:"/references/"+encodeURIComponent(referenceCode)+"/notice",methodName:"POST",requestBody:{},
        maxAttempts:1,followRedirects:false});
      if (reply?.code !== "SUC_MED_00019" || reply.error || reply.success === false || reply.failed ||
          reply.acknowledged === false || reply.errors?.length || Object.hasOwn(reply,"result") ||
          reply.responseCode !== undefined && !/^2[0-9]{2}$/.test(String(reply.responseCode))) fail();
      return reply.data;
    };
    const notice=await read();
    bound();
    if (notice?.digest !== digest || notice.referenceCode !== referenceCode ||
        runtime.mediaNoticeReceiver() !== server) fail();
    const code=require("node:crypto").createHash("sha256").update(JSON.stringify(
      [request.tenant,request.authData.entCode,recipientId,digest])).digest("hex");
    const result=await runtime.request(request,{sourceModule:"media",sourceType:"REFERENCE_RIGHTS",sourceCode:digest,
      recipientId,recipientAddressReference:recipientId,templateCode:"MEDIA_RIGHTS_REMINDER_V1",purpose:"MEDIA_RIGHTS_REMINDER",
      channel:"IN_APP",locale:"en",variables:{referenceCode},idempotencyKey:"media-rights-"+code});
    bound();
    if (!result?.intentCode) fail();
    const receipt={intentCode:result.intentCode,attempt:result.attempt,revision:result.revision};
    if (result.status !== "DELIVERED") return {...receipt,status:result.status,nextAttemptAt:result.nextAttemptAt,delivered:false};
    const query={intentCode:result.intentCode,recipientId,code:"INBOX_"+result.intentCode};
    const messages=await runtime.list("CommsInboxMessage",request,query,2);
    bound();
    if (messages.length !== 1 || Object.keys(query).some(key=>messages[0][key] !== query[key]) ||
        messages[0].tenant !== request.tenant) fail();
    return {...receipt,status:"DELIVERED",delivered:true,receipt:query.code};
  },
  /** Queries only a canonical recipient resolved by this facade's private authenticated identity paths. */
  listRecipientInbox: async function (request, recipientId) {
      const maximum = CONFIG.get("communicationApi", request.tenant)?.maximumQueryLimit;
      const input = request.query?.limit;
      const limit = input === undefined || input === null || input === "" || input === 0 ? 25 :
        typeof input === "string" && input.trim() ? Number(input) : input;
      if (!Number.isSafeInteger(maximum) || maximum < 1 || !Number.isSafeInteger(limit)) {
        throw new Error("Invalid Communication inbox query limit");
      }
      const result = await SERVICE.DefaultCommunicationRuntimeService.list(
        "CommsInboxMessage",
        request,
        { recipientId },
        Math.min(Math.max(limit, 1), maximum),
      );
      // Resolve source selectors only from intents belonging to this same recipient.
      // The domain endpoint must independently authorize any linked record.
      const codes = [
        ...new Set(result.map((message) => message.intentCode).filter(Boolean)),
      ];
      const intents = codes.length
        ? await SERVICE.DefaultCommunicationRuntimeService.list(
            "CommsIntent",
            request,
            {
              code: { $in: codes },
              recipientId,
              channel: "IN_APP",
            },
            codes.length,
          )
        : [];
      const sources = new Map(
        intents.map((intent) => [
          intent.code,
          {
            module: intent.sourceModule,
            type: intent.sourceType,
            code: intent.sourceCode,
          },
        ]),
      );
      return this.project(
        result.map((message) => ({
          ...message,
          source: sources.get(message.intentCode),
        })),
        "inbox",
        request.tenant,
      );
    },
  /** Delegates retry to the governed API service. */ retryDelivery:
    async function (request) {
      await this.authorizeIntent(request);
      return this.project(
        await SERVICE.DefaultCommunicationOperationsService.retry(request),
        "operation",
        request.tenant,
      );
    },
  /** Delegates callback verification and reconciliation. */ receiveCallback:
    async function (request) {
      return this.project(
        await SERVICE.DefaultCommunicationOperationsService.callback(request),
        "callback",
        request.tenant,
      );
    },
};
