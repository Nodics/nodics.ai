/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";

const { confirmedModuleResponsePayload } = require('../../../../../nodics.foundation/modules/nService/src/utils/utils');
const ownerDefaults = require('../../config/properties').communication;

/**
 * @module commsCore/service/defaultTelegramCommunicationProviderService
 * @description Sends plain Telegram messages only to Profile-resolved active links. Never logs credentials, proof, recipient or response content.
 * @owner commsCore @layer service
 * @override Certified transports may replace delivery while preserving uncertain-send outcomes and trusted destination resolution.
 */
module.exports = {
  /** Extracts a credential value from a layered store entry. */
  valueFromStore: function (store, reference) {
    const entry = store && reference ? store[reference] : undefined;
    if (typeof entry === "string") return entry;
    if (entry && typeof entry.value === "string") return entry.value;
    if (entry && typeof entry.token === "string") return entry.token;
    return undefined;
  },

  /** Resolves tenant-effective credentials before the sole-slot deployment input. */
  configuredCredential: function (reference, policy, tenant) {
    const config =
        typeof CONFIG !== "undefined" && typeof CONFIG.get === "function"
          ? CONFIG
          : undefined,
      runtime = config?.get("runtimeConfiguration", tenant),
      secure = config?.get("secureConfiguration", tenant),
      generic = config?.get("credentials", tenant);
    const token =
      this.valueFromStore(runtime?.credentials, reference) ||
      this.valueFromStore(secure?.credentials, reference) ||
      this.valueFromStore((policy || {}).credentials, reference) ||
      this.valueFromStore(generic, reference);
    const references = policy?.credentialReferences;
    if (token || !Array.isArray(references) || references.length !== 1) return token;
    if (references[0] !== reference) return undefined;
    return SERVICE.DefaultCommunicationRuntimeService?.resolveRuntimeCredentialLaunchValue(
      "telegramDelivery", "botToken", reference, tenant,
    );
  },

  /** Checks the currently claimed Telegram intent against the dispatcher's tenant and time. */
  claimDenial: function (request, intent) {
    const tenant = request?.tenant;
    const now = Date.now();
    const lease = new Date(intent?.leaseExpiresAt).getTime();
    if (!tenant || (request.authData?.tenant && request.authData.tenant !== tenant) ||
        intent?.tenant !== tenant || intent.channel !== "TELEGRAM" || intent.status !== "DELIVERING" ||
        !Number.isFinite(lease) || lease <= now) {
      return { status: "FAILED", responseCode: "TELEGRAM_DELIVERY_CONTEXT_INVALID" };
    }
    if (intent.expiresAt) {
      const expiry = new Date(intent.expiresAt).getTime();
      if (!Number.isFinite(expiry) || expiry <= now) return {status: "SUPPRESSED", responseCode: "TELEGRAM_DELIVERY_EXPIRED"};
    }
  },

  /** Resolves the linked recipient before sending; any network ambiguity is recorded for operator review. */
  deliver: async function ({ request, intent, policy, deliverySelectionIsCurrent }, transport = fetch) {
    const { timeoutMilliseconds = ownerDefaults.providerTypes.TELEGRAM.timeoutMilliseconds } = policy;
    if (!Number.isSafeInteger(timeoutMilliseconds) || timeoutMilliseconds < 1 || timeoutMilliseconds > 2147483647) {
      return { status: "UNCONFIGURED", responseCode: "TELEGRAM_CONFIGURATION_REQUIRED" };
    }
    const denied = this.claimDenial(request, intent);
    if (denied) return denied;
    const enterprise = request.authData?.entCode ?? request.authData?.enterpriseCode ?? request.entCode;
    if (typeof enterprise !== "string" || !enterprise.trim() ||
        [request.entCode, request.enterpriseCode, request.authData?.enterpriseCode].some(code =>
          code !== undefined && code !== enterprise))
      return { status: "FAILED", responseCode: "TELEGRAM_DELIVERY_CONTEXT_INVALID" };
    let response;
    try {
      response = await SERVICE.DefaultModuleService.invokeModule({
        requireInternalAuth: true,
        secureTransport: { required: true },
        followRedirects: false,
        local: false,
        moduleName: "profile",
        connectionName: "profile",
        apiName: "/internal/external-identity/destination",
        methodName: "POST",
        requestBody: {
          linkCode: intent.recipientAddressReference,
          recipientId: intent.recipientId,
        },
        tenant: request.tenant,
        request: { tenant: request.tenant },
        header: { "X-Enterprise-Code": enterprise },
        timeoutMs: 10000,
        maxAttempts: 1,
      });
    } catch (_) {
      return { status: "RETRY_PENDING", responseCode: "DESTINATION_RESOLUTION_FAILED" };
    }
    const target = confirmedModuleResponsePayload(response, 5);
    if (!target)
      return { status: "RETRY_PENDING", responseCode: "DESTINATION_RESOLUTION_FAILED" };
    if (target.provider !== "TELEGRAM" || target.allowed !== true ||
        typeof target.subject !== "string" || !target.subject)
      return { status: "SUPPRESSED", responseCode: "DESTINATION_UNAVAILABLE" };
    if (!Array.isArray(policy.credentialReferences) ||
        !policy.credentialReferences.includes(target.credentialReference))
      return { status: "UNCONFIGURED", responseCode: "TELEGRAM_CONFIGURATION_REQUIRED" };
    let token;
    try {
      token = await this.configuredCredential(target.credentialReference, policy, request.tenant);
    } catch (_) {
      return { status: "RETRY_PENDING", responseCode: "DELIVERY_SELECTION_UNCONFIRMED" };
    }
    if (typeof token !== "string" || !/^\d+:[A-Za-z0-9_-]+$/.test(token) || token.split(":")[0] !== target.applicationSubject)
      return { status: "UNCONFIGURED", responseCode: "TELEGRAM_CONFIGURATION_REQUIRED" };
    if (deliverySelectionIsCurrent !== undefined) {
      try {
        if (await deliverySelectionIsCurrent() !== true)
          return { status: "RETRY_PENDING", responseCode: "DELIVERY_SELECTION_UNCONFIRMED" };
      } catch (_) {
        return { status: "RETRY_PENDING", responseCode: "DELIVERY_SELECTION_UNCONFIRMED" };
      }
    }
    const beforeSend = this.claimDenial(request, intent);
    if (beforeSend) return beforeSend;
    let result;
    try {
      const raw = await transport(
        "https://api.telegram.org/bot" + token + "/sendMessage",
        {
          method: "POST",
          redirect: "error",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: target.subject,
            text: intent.renderedContent.body,
          }),
          signal: AbortSignal.timeout(timeoutMilliseconds),
        },
      );
      result = await raw.json();
    } catch (error) {
      return { status: "UNCERTAIN", responseCode: "TELEGRAM_UNCERTAIN" };
    }
    if (!result || typeof result !== "object" || Array.isArray(result))
      return { status: "UNCERTAIN", responseCode: "TELEGRAM_UNCERTAIN" };
    if (result.ok === true && Number.isSafeInteger(result.result?.message_id) && result.result.message_id > 0)
      return {
        status: "DELIVERED",
        providerReference: String(result.result.message_id),
        responseCode: "TELEGRAM_ACCEPTED",
      };
    if (result.ok === false && Number.isInteger(result.error_code))
      return {
        status:
          result.error_code === 429 || result.error_code >= 500
            ? "RETRY_PENDING"
            : "FAILED",
        responseCode: "TELEGRAM_" + result.error_code,
      };
    return { status: "UNCERTAIN", responseCode: "TELEGRAM_UNCERTAIN" };
  },
};
