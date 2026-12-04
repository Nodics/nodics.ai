/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
const { isDeepStrictEqual } = require("node:util");

const maximumEncodedImageBytes = 7500000;

/**
 * @module wasteSubmission/service/defaultWastePhotoMetadataProviderService
 * @description Binds photo recognition to one qualified provider adapter and profile.
 * @layer service
 * @owner wasteSubmission
 * @override A later active module can extend DefaultWastePhotoMetadataProviderService through the service loader using the same artifact name.
 */
module.exports = {
  /** Checks the existing encoded image bound independently of the full request envelope. */
  isBoundedImage: function (image) {
    return typeof image === "string" && image.length > 0 && image.length <= maximumEncodedImageBytes;
  },

  /**
   * Resolves one request's technical settings and a private application consent reader, when supplied.
   * @param {Object} request Original routed tenant request.
   * @param {Function} [readConsent] Trusted application owner, supplied by the invoking service.
   * @returns {Promise<Object>} Detached effective settings and exact consent coordinates.
   */
  settingsFor: async function (request, readConsent) {
    const settings = structuredClone(CONFIG.get("wasteSubmission", request.tenant)?.metadataSuggestion || {});
    if (settings.enabled === false || readConsent === undefined) return { settings, consent: null };
    const unavailable = () => { throw new Error("ERR_WASTE_RECOGNITION_UNAVAILABLE"); };
    if (settings.enabled != null && typeof settings.enabled !== "boolean") return unavailable();
    let consent;
    try {
      consent = await readConsent(request);
    } catch {
      return unavailable();
    }
    if (!consent || Object.keys(consent).sort().join(",") !== "applicationCode,enabled,tenant" ||
      consent.tenant !== request.tenant || typeof consent.tenant !== "string" || !consent.tenant ||
      typeof consent.applicationCode !== "string" || !consent.applicationCode ||
      (consent.enabled !== undefined && typeof consent.enabled !== "boolean"))
      return unavailable();
    return { settings: { ...settings, enabled: consent.enabled ?? (settings.enabled === true) }, consent: structuredClone(consent) };
  },

  /** Resolves the exact photo provider without reading secrets or invoking a transport. */
  resolve: function (settings, providers) {
    if (settings?.enabled !== true)
      throw new Error("ERR_WASTE_RECOGNITION_UNAVAILABLE");

    const { adapter, profile, maximumRequestBytes } = settings;
    if (
      typeof adapter !== "string" || !adapter ||
      typeof profile !== "string" || !profile ||
      !Object.hasOwn(providers?.adapters || {}, adapter) ||
      !Object.hasOwn(providers?.profiles || {}, profile)
    )
      throw new Error("WASTE_PHOTO_PROVIDER_SELECTION_REQUIRED");
    if (!Number.isSafeInteger(maximumRequestBytes) || maximumRequestBytes <= 0)
      throw new Error("WASTE_PHOTO_REQUEST_LIMIT_INVALID");

    const selectedAdapter = providers.adapters[adapter];
    const selectedProfile = providers.profiles[profile];
    if (
      selectedAdapter?.capabilities?.imageInput !== true ||
      selectedAdapter.capabilities.strictResponseSchema !== true ||
      selectedProfile?.structuredOutput !== true ||
      (selectedProfile.webSearch !== undefined && selectedProfile.webSearch !== false)
    )
      throw new Error("WASTE_PHOTO_PROVIDER_NOT_QUALIFIED");

    const configuration = {
      enabled: true,
      contractVersion: providers.contractVersion,
      default: { adapter, profile, maximumRequestBytes },
      adapters: { [adapter]: selectedAdapter },
      profiles: { [profile]: selectedProfile },
    };
    const provider = SERVICE.DefaultCopilotProviderService;
    if (typeof provider?.invoke !== "function")
      throw new Error("ERR_COPILOT_PROVIDER_UNCONFIGURED");
    const selection = { configuration, adapter, profile };
    const effective = provider.getEffectiveConfiguration(selection);
    provider.validateConfiguration(effective);
    provider.resolveHandler(effective.adapter, selection);
    return { ...selection, credentialReference: selectedAdapter.credential?.secretRef };
  },

  /**
   * Sends one image and strict response schema after a fresh check of the original application decision.
   * @param {Object} input Tenant, image, prompt and owner's response schema.
   * @param {Object} [admission] Original routed request, consent reader and detached expected settings.
   * @returns {Promise<Object>} Provider response.
   */
  invoke: function ({ tenant, image, prompt, responseSchema }, admission) {
    if (!this.isBoundedImage(image) || image.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(image))
      throw new Error("ERR_WASTE_EVIDENCE_INVALID");
    if (responseSchema?.schema?.type !== "object" || responseSchema.schema.additionalProperties !== false)
      throw new Error("WASTE_PHOTO_RESPONSE_SCHEMA_REQUIRED");
    const send = settings => {
      const providers = CONFIG.get("copilot", tenant)?.providers;
      const { configuration, adapter, profile } = this.resolve(settings, providers);
      return SERVICE.DefaultCopilotProviderService.invoke({
        responseSchema,
        messages: [{ role: "user", images: [image], content: prompt }],
      }, { configuration, adapter, profile });
    };
    if (admission === undefined) return send(CONFIG.get("wasteSubmission", tenant)?.metadataSuggestion);
    if (admission.request?.tenant !== tenant || typeof admission.readConsent !== "function")
      throw new Error("ERR_WASTE_RECOGNITION_UNAVAILABLE");
    const assertCurrent = async () => {
      const current = await this.settingsFor(admission.request, admission.readConsent);
      if (!isDeepStrictEqual(current, admission.expected))
        throw new Error("ERR_WASTE_RECOGNITION_UNAVAILABLE");
      return current.settings;
    };
    return assertCurrent().then(async settings => {
      const result = await send(settings);
      await assertCurrent();
      return result;
    });
  },
};
