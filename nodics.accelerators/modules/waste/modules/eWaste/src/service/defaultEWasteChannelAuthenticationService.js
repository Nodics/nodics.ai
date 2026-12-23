/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module eWaste/service/defaultEWasteChannelAuthenticationService
 * @description Owns channel-entry policy, shared-account fallback and authenticated channel association for eWaste. Composes Profile APIs; never verifies signatures, persists identities or issues credentials.
 * @owner eWaste @layer service
 * @override Projects configure enabled channels and Profile application references; later service members may customize journey policy while retaining owner validation and trusted request context. Remote errors propagate without exposing proof or account details.
 */
const { isDeepStrictEqual } = require("node:util");

module.exports = {
  /** Resolves the Profile application reference from the selected integration and existing application metadata. */
  applicationCode: function (settings, channel) {
    const channels = settings?.channelAuthentication?.channels || {};
    if (!Object.hasOwn(channels, channel) || !channels[channel]) return undefined;
    const selected = channels[channel];
    if (Object.hasOwn(selected, "applicationCode")) return selected.applicationCode;
    const application = settings.application;
    if (channel === "TELEGRAM" && application?.telegramIdentity?.provider === channel)
      return application.projectModuleName;
    return undefined;
  },

  /** Resolves one request partition and enterprise from the router and original principal. */
  scope: function (request) {
    const tenant = request.authData?.tenant ?? request.tenant;
    const signedEnterprise = [request.authData?.entCode, request.authData?.enterpriseCode].filter(value => value !== undefined);
    const enterprises = signedEnterprise.length ? signedEnterprise :
      [request.entCode, request.enterpriseCode].filter(value => value !== undefined);
    const tenants = [tenant];
    if ([tenants, enterprises].some(values => !values.length || typeof values[0] !== "string" ||
        !values[0].trim() || values.some(value => value !== values[0])))
      throw new CLASSES.NodicsError("ERR_EWASTE_CHANNEL_IDENTITY");
    return { tenant: tenants[0], enterpriseCode: enterprises[0] };
  },
  /** Reads the exact application policy before Profile is asked to authenticate the channel. */
  configuration: async function (request) {
    const { tenant } = this.scope(request);
    const settings = CONFIG.get("eWaste", tenant) || {}, config = settings.channelAuthentication || {};
    const unavailable = () => { throw new CLASSES.NodicsError("ERR_EWASTE_CHANNEL_UNAVAILABLE"); };
    if (config.enabled === false) return settings;
    let row;
    try {
      row = await SERVICE.DefaultEWasteJourneyService.readPolicy(request);
    } catch (_) {
      return unavailable();
    }
    if (row === undefined || (row?.active === true && !Object.hasOwn(row, "channelAuthentication"))) return settings;
    if (row?.active !== true) return unavailable();
    const selected = row.channelAuthentication;
    if (!selected || Object.getPrototypeOf(selected) !== Object.prototype ||
        Object.keys(selected).sort().join(",") !== "channels,enabled" || typeof selected.enabled !== "boolean" ||
        !selected.channels || Object.getPrototypeOf(selected.channels) !== Object.prototype ||
        Object.keys(selected.channels).length > 16) return unavailable();
    const channels = {};
    for (const [code, decision] of Object.entries(selected.channels)) {
      if (!/^[A-Z][A-Z0-9_]{1,31}$/.test(code) || !decision || Object.getPrototypeOf(decision) !== Object.prototype ||
          Object.keys(decision).sort().join(",") !== "enabled,seamlessSignIn" ||
          typeof decision.enabled !== "boolean" || typeof decision.seamlessSignIn !== "boolean") return unavailable();
      const override = config.channels?.[code];
      channels[code] = { ...override, ...decision, enabled: override?.enabled === false ? false : decision.enabled };
    }
    return { ...settings, channelAuthentication: { ...config, enabled: selected.enabled, channels } };
  },

  /** Resolves one approved channel while Profile retains ownership of identities and proof. */
  policy: async function (request, channel) {
    const settings = await this.configuration(request);
    const config = settings?.channelAuthentication;
    if (
      !config?.enabled ||
      typeof channel !== "string" ||
      !Object.hasOwn(config.channels || {}, channel)
    )
      throw new CLASSES.NodicsError("ERR_EWASTE_CHANNEL_UNAVAILABLE");
    const selected = config.channels[channel];
    const applicationCode = this.applicationCode(settings, channel);
    if (
      !selected?.enabled ||
      typeof applicationCode !== "string" ||
      !applicationCode ||
      typeof selected.seamlessSignIn !== "boolean"
    )
      throw new CLASSES.NodicsError("ERR_EWASTE_CHANNEL_UNAVAILABLE");
    return { ...selected, applicationCode, timeoutMs: config.timeoutMs };
  },
  /** Calls Profile through runtime owner discovery. Service commands use the internal service identity; customer-link/origin commands preserve the authenticated customer bearer. */
  profile: async function (request, channel, path, proof, customer = false, expectedPolicy) {
    const scope = this.scope(request);
    const policy = await this.policy(request, channel),
      headers = request.httpRequest?.headers || {};
    if (expectedPolicy && !isDeepStrictEqual(policy, expectedPolicy))
      throw new CLASSES.NodicsError("ERR_EWASTE_CHANNEL_UNAVAILABLE");
    const authorization = request.authorization || headers.authorization;
    if (
      customer &&
      (!authorization || request.authData?.principalType !== "customer")
    )
      throw new CLASSES.NodicsError("ERR_EWASTE_CHANNEL_IDENTITY");
    const { tenant } = scope;
    if (!isDeepStrictEqual(this.scope(request), scope)) throw new CLASSES.NodicsError("ERR_EWASTE_CHANNEL_IDENTITY");
    const result = await SERVICE.DefaultModuleService.invokeModule({
      requireInternalAuth: !customer,
      secureTransport: { required: true },
      followRedirects: false,
      local: false,
      moduleName: "profile",
      connectionName: "profile",
      targetAuthority: (CONFIG.get("eWaste", tenant)?.targetAuthorities || {}).profile,
      apiName: path,
      methodName: "POST",
      tenant,
      request: { tenant },
      requestBody: { applicationCode: policy.applicationCode, proof },
      header: {
        "X-Enterprise-Code": scope.enterpriseCode,
        ...(headers.origin ? { Origin: headers.origin } : {}),
        ...(headers["x-correlation-id"]
          ? { "X-Correlation-Id": headers["x-correlation-id"] }
          : {}),
        ...(customer ? { Authorization: authorization } : {}),
      },
      timeoutMs: policy.timeoutMs,
      maxAttempts: 1,
    }).catch((error) => {
      const code =
        error.code === "ERR_PROFILE_TELEGRAM_CONFIGURATION_REQUIRED"
          ? "ERR_EWASTE_CHANNEL_CONFIGURATION_REQUIRED"
          : error.code === "ERR_PROFILE_EXTERNAL_CONFLICT"
          ? "ERR_EWASTE_CHANNEL_LINK_CONFLICT"
          : ["ERR_PROFILE_EXTERNAL_ASSERTION", "ERR_AUTH_00001"].includes(
                error.code,
              )
            ? "ERR_EWASTE_CHANNEL_IDENTITY"
            : "ERR_EWASTE_CHANNEL_UNAVAILABLE";
      throw new CLASSES.NodicsError(code);
    });
    if (!isDeepStrictEqual(this.scope(request), scope) || !isDeepStrictEqual(await this.policy(request, channel), policy) ||
        !isDeepStrictEqual(this.scope(request), scope))
      throw new CLASSES.NodicsError("ERR_EWASTE_CHANNEL_UNAVAILABLE");
    const receipt = SERVICE.DefaultEWasteExperienceService.unwrap(result);
    if (!receipt || typeof receipt !== "object" || Array.isArray(receipt) || receipt.failed === true ||
        receipt.acknowledged === false || receipt.success === false || receipt.error ||
        (receipt.errors !== undefined && (!Array.isArray(receipt.errors) || receipt.errors.length)))
      throw new CLASSES.NodicsError("ERR_EWASTE_CHANNEL_UNAVAILABLE");
    if (customer && receipt.applicationCode !== policy.applicationCode)
      throw new CLASSES.NodicsError("ERR_EWASTE_CHANNEL_IDENTITY");
    return receipt;
  },
  /** Selects seamless linked-channel sign-in or the shared account form. Returns only an opaque Profile handoff, never refresh credentials or caller-selected redirects. */
  enter: async function (request) {
    const channel = request.channel,
      policy = await this.policy(request, channel);
    if (!policy.seamlessSignIn) {
      await this.bootstrap(request.proof, request, channel, policy);
      return { contractVersion: 1, channel, requiresAuthentication: true };
    }
    const result = await this.profile(
      request,
      channel,
      "/internal/external-identity/browser-handoff",
      request.proof,
      false,
      policy,
    );
    if (result.requiresProfileSession === true)
      return { contractVersion: 1, channel, requiresAuthentication: true };
    if (
      result.requiresProfileSession !== false ||
      typeof result.handoffToken !== "string" || !result.handoffToken.trim()
    )
      throw new CLASSES.NodicsError("ERR_EWASTE_CHANNEL_IDENTITY");
    return {
      contractVersion: 1,
      channel,
      requiresAuthentication: false,
      handoffToken: result.handoffToken,
    };
  },
  /** Associates verified channel proof only after shared account authentication; Profile enforces ownership and retry/conflict behavior. */
  link: async function (request) {
    const result = await this.profile(
      request,
      request.channel,
      "/customer/browser/external/link",
      request.proof,
      true,
    );
    if (result.linked !== true)
      throw new CLASSES.NodicsError("ERR_EWASTE_CHANNEL_IDENTITY");
    return { contractVersion: 1, channel: request.channel, linked: true };
  },
  /** Validates launch context for legacy/project adapters without choosing a customer or issuing a session. */
  bootstrap: async function (proof, request, channel, expectedPolicy) {
    const result = await this.profile(
      request,
      channel,
      "/customer/external/launch",
      proof,
      false,
      expectedPolicy,
    );
    if (result.provider !== channel || result.contractVersion !== 1 || result.requiresProfileSession !== true)
      throw new CLASSES.NodicsError("ERR_EWASTE_CHANNEL_IDENTITY");
    return { contractVersion: 1, channel, requiresProfileSession: true };
  },
  /** Maps a Profile-authorized external origin into the common eWaste journey reference; storage remains with the domain owner. */
  origin: async function (proof, request, channel) {
    const result = await this.profile(
      request,
      channel,
      "/customer/external/origin",
      proof,
      true,
    );
    if (result.provider !== channel || typeof result.allowsWrite !== "boolean" ||
        [result.providerSubject, result.applicationSubject, result.identityLinkCode].some(value =>
          typeof value !== "string" || !value.trim()) ||
        (request.authData?.externalIdentityLinkCode !== undefined && request.authData.externalIdentityLinkCode !== result.identityLinkCode))
      throw new CLASSES.NodicsError("ERR_EWASTE_CHANNEL_IDENTITY");
    return {
      channel,
      subject: result.providerSubject,
      botId: result.applicationSubject,
      identityLinkCode: result.identityLinkCode,
      applicationCode: result.applicationCode,
      allowsWrite: result.allowsWrite,
    };
  },
};
