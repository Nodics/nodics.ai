/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const crypto = require("node:crypto");
const { isAcknowledgedGeneratedFind, confirmedGeneratedInsertRow, isConfirmedGeneratedRevisionUpdate } = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");

/**
 * @module profile/service/defaultExternalIdentityService
 * @description Owns verified external customer identities, durable links and session exchange through Profile's generated repository and authentication pipeline. HTTP bodies never select a principal, repository, secret or verifier.
 * @owner profile @layer service
 * @override Profile governs application enrollment; capability owners contribute provider mechanics; later modules may decorate member methods while preserving proof, scope, concurrency and security-stamp checks. Writes links and authentication audit; rejects invalid or conflicting identity operations.
 */
module.exports = {
  /** Returns validated provider policy. Application admission is checked separately. */
  policy: function () {
    const policy = CONFIG.get("profileExternalIdentity") || {};
    if (
      !Number.isSafeInteger(policy.maximumAssertionAgeSeconds) ||
      policy.maximumAssertionAgeSeconds < 1 ||
      !Number.isSafeInteger(policy.maximumAssertionCharacters) ||
      policy.maximumAssertionCharacters < 1 ||
      !Number.isSafeInteger(policy.clockSkewSeconds) ||
      policy.clockSkewSeconds < 0
    )
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_UNAVAILABLE");
    return policy;
  },
  /** Resolves the exact tenant credential slot for the governed configuration schema. */
  resolveRuntimeCredentialReference: async function (schemaCode, fieldCode, tenant, options) {
    if (schemaCode !== "telegramExternalIdentity" || fieldCode !== "botToken")
      throw new CLASSES.NodicsError("ERR_SYS_00002", "External identity credential schema is invalid");
    const enrollment = SERVICE.DefaultExternalApplicationEnrollmentService;
    const enrolled = await enrollment?.resolveTelegramCredentialReference(tenant || CONFIG.get("defaultTenant"), options);
    if (enrolled !== undefined) return enrolled;
    // An existing encrypted record may predate enrollment migration. Preserve
    // its exact slot so it can be restored without granting any application access.
    if (options?.selectedReference !== undefined) return options.selectedReference;
    const applications = Object.values(CONFIG.get("profileExternalIdentity", tenant)?.applications || {})
      .filter(application => application?.enabled === true && application.provider === "TELEGRAM");
    if (!applications.length) return undefined;
    if (applications.length !== 1 || typeof applications[0].credentialReference !== "string" ||
        !applications[0].credentialReference || typeof applications[0].enterpriseCode !== "string" ||
        !applications[0].enterpriseCode)
      throw new CLASSES.NodicsError("ERR_SYS_00002", "Telegram credential selection requires an explicit application slot");
    return applications[0].credentialReference;
  },
  /** Resolves the same approved launch fallback for the masked nSystem status view. */
  resolveRuntimeCredentialLaunchValue: function (schemaCode, fieldCode, reference, tenant) {
    if (schemaCode !== "telegramExternalIdentity" || fieldCode !== "botToken") return undefined;
    const provider = this.policy().providers?.TELEGRAM;
    return SERVICE[provider?.service]?.resolveLaunchValue?.(reference, tenant, provider.launchCredential);
  },
  /** Uses the Enterprise record for tenant placement and reads the exact owning application enrollment. */
  readApplication: async function (applicationCode, enterpriseCode, tenant) {
    if (typeof applicationCode !== "string" || !applicationCode ||
        typeof enterpriseCode !== "string" || !enterpriseCode)
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_ASSERTION");
    const policy = this.policy();
    const enterprise = await SERVICE.DefaultEnterpriseService.retrieveEnterprise(enterpriseCode);
    if (enterprise?.code !== enterpriseCode || !enterprise.active || !enterprise.tenant ||
        enterprise.tenant.active === false || typeof enterprise.tenant.code !== "string" ||
        (tenant !== undefined && tenant !== enterprise.tenant.code))
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_ASSERTION");
    const enrollment = SERVICE.DefaultExternalApplicationEnrollmentService;
    const persisted = await enrollment?.resolve(applicationCode, enterprise);
    // A stored disablement takes precedence over a legacy application declaration.
    const legacy = Object.hasOwn(policy.applications || {}, applicationCode)
      ? policy.applications[applicationCode]
      : undefined;
    const application = persisted ?? (policy.enabled === true ? legacy : undefined);
    return {
      policy,
      enterprise,
      application: application?.enterpriseCode === enterprise.code ? application : undefined,
    };
  },
  /** Resolves a currently admitted application with a registered provider. */
  resolveApplication: async function (applicationCode, enterpriseCode, tenant) {
    const scope = await this.readApplication(applicationCode, enterpriseCode, tenant);
    if (!scope.application?.enabled || !scope.policy.providers?.[scope.application.provider]?.service)
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_ASSERTION");
    return scope;
  },
  /** Projects local operational readiness without disclosing the credential or its reference. */
  inspectApplication: async function (applicationCode, enterpriseCode, tenant, provider) {
    const scope = await this.readApplication(applicationCode, enterpriseCode, tenant);
    const application = scope.application;
    const result = { status: "MISSING", credentialReadinessStatus: "NOT_INSPECTED", credentialReferenceConfigured: false };
    if (!application) return result;
    if (!application.enabled) return { ...result, status: "DISABLED" };
    if (application.provider !== provider) return { ...result, status: "PROVIDER_MISMATCH" };
    const verifier = SERVICE[scope.policy.providers?.[provider]?.service];
    const credential = await verifier?.resolveCredential?.(application, scope.policy, scope.enterprise.tenant.code);
    return {
      status: "ACTIVE",
      credentialReferenceConfigured: Boolean(application.credentialReference || application.secretEnvironmentVariable),
      credentialReadinessStatus: !credential ? "INSPECTION_UNAVAILABLE"
        : /^\d+:[^\s]+$/.test(credential.token || "") ? "CONFIGURED" : "UNCONFIGURED",
    };
  },
  /** Resolves the current application and verifies proof before any customer identity lookup. */
  context: async function (request) {
    const code = request.applicationCode;
    const { policy, application, enterprise } = await this.resolveApplication(code, request.entCode, request.tenant);
    const provider = policy.providers[application.provider];
    const verifier = SERVICE[provider.service];
    if (!verifier || typeof verifier.verify !== "function")
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_UNAVAILABLE");
    const credential = await verifier.resolveCredential?.(application, policy, enterprise.tenant.code);
    const assertion = await verifier.verify({
      proof: request.proof,
      application,
      policy,
      tenant: enterprise.tenant.code,
      credential,
    });
    if (
      !assertion ||
      typeof assertion.subject !== "string" ||
      !assertion.subject ||
      assertion.subject.length > 256 ||
      typeof assertion.applicationSubject !== "string" ||
      !assertion.applicationSubject
    )
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_ASSERTION");
    const scope = [
      enterprise.code,
      application.provider,
      code,
      assertion.applicationSubject,
      assertion.subject,
    ];
    return {
      enterprise,
      applicationCode: code,
      application,
      provider: application.provider,
      assertion,
      code:
        "EID_" +
        crypto.createHash("sha256").update(JSON.stringify(scope)).digest("hex"),
      tenant: enterprise.tenant.code,
      authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
    };
  },
  /** Reads only the exact verified key using the generated Profile service with cache disabled. */
  read: async function (context) {
    const result = await SERVICE.DefaultExternalIdentityLinkService.get({
      tenant: context.tenant,
      authData: context.authData,
      query: { code: context.code },
      searchOptions: { pageSize: 2, pageNumber: 1 },
      options: { recursive: false, skipItemCache: true },
    });
    const rows = result?.result;
    if (!this.completeFind(result))
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_UNAVAILABLE");
    if (rows.length > 1)
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_CONFLICT");
    const link = rows[0];
    if (link && (link.code !== context.code || !Number.isSafeInteger(link.revision) || link.revision < 0 ||
      (context.enterprise && link.enterpriseCode !== context.enterprise.code) ||
      (context.applicationCode && link.applicationCode !== context.applicationCode) ||
      (context.provider && link.provider !== context.provider) ||
      (context.assertion && (link.providerSubject !== context.assertion.subject ||
        link.applicationSubject !== context.assertion.applicationSubject))))
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_ASSERTION");
    return link;
  },
  /** Confirms complete fresh generated evidence for the original external link or original customer. */
  completeFind: function (response) {
    return response?.code === "SUC_FIND_00000" && isAcknowledgedGeneratedFind(response) &&
      Array.isArray(response.result) && response.count === response.result.length &&
      [response.total, response.totalCount].every(value => value === undefined || value === response.count);
  },
  /** Confirms the managed revision and exact original customer after an external identity link change. */
  updateLink: async function (context, current, patch) {
    const result = await SERVICE.DefaultExternalIdentityLinkService.update({
      tenant: context.tenant, authData: context.authData,
      query: { code: context.code, revision: current.revision, principalCode: current.principalCode },
      model: { code: context.code, revision: current.revision, ...patch },
      options: { recursive: false },
    });
    if (!isConfirmedGeneratedRevisionUpdate(result))
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_CONFLICT");
    const confirmed = await this.read(context);
    if (!confirmed || confirmed.revision !== current.revision + 1 ||
        confirmed.principalCode !== current.principalCode ||
        Object.entries(patch).some(([field, expected]) => confirmed[field] !== expected))
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_CONFLICT");
    return confirmed;
  },
  /** Returns fresh customer data and checks activation, password eligibility, enterprise and account lock without disclosing which check failed. */
  customer: async function (context, loginId) {
    const person = await SERVICE.DefaultCustomerService.findByLoginId({
      tenant: context.tenant,
      loginId,
      options: { recursive: true, skipItemCache: true },
    });
    if (!person || person.loginId !== loginId || !person._id)
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_ASSERTION");
    const state = await SERVICE.DefaultUserStateService.findUserState({
      tenant: context.tenant,
      loginId: person.loginId,
      _id: person._id,
    });
    if (
      !person.active ||
      person.principalType !== "customer" ||
      !person.password ||
      person.password.active === false ||
      state.locked
    )
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_ASSERTION");
    return { person, state };
  },
  /** Requires a customer access token in the verified enterprise/tenant; body identifiers never participate. */
  principal: function (request, context) {
    const auth = request.authData || {};
    if (
      auth.principalType !== "customer" ||
      !auth.loginId ||
      auth.tenant !== context.tenant ||
      auth.entCode !== context.enterprise.code ||
      (auth.tokenType && auth.tokenType !== "access")
    )
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_ASSERTION");
    return auth.loginId;
  },
  /** Validates launch proof for a public bootstrap without querying or exposing a customer. */
  launch: async function (request) {
    const context = await this.context(request);
    return {
      contractVersion: 1,
      provider: context.provider,
      requiresProfileSession: true,
    };
  },
  /** Revalidates an opaque binding from a verified customer token or Profile refresh record. A request body cannot supply this authority. */
  validateSessionBinding: async function (session, applicationCode) {
    if (session.principalType !== "customer" || !session.loginId || !session.tenant || !session.entCode ||
        (session.tokenType && session.tokenType !== "access") ||
        typeof session.externalIdentityLinkCode !== "string" || !/^EID_[a-f0-9]{64}$/.test(session.externalIdentityLinkCode))
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_ASSERTION");
    const context = {
      tenant: session.tenant,
      code: session.externalIdentityLinkCode,
      authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
    };
    const link = await this.read(context);
    if (!link || link.status !== "ACTIVE" || link.principalCode !== session.loginId ||
        link.enterpriseCode !== session.entCode ||
        (applicationCode !== undefined && link.applicationCode !== applicationCode))
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_ASSERTION");
    const { application } = await this.resolveApplication(link.applicationCode, session.entCode, session.tenant);
    if (application.provider !== link.provider)
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_ASSERTION");
    const { person } = await this.customer(context, session.loginId);
    if (String(link.authVersion) !== String(person.authVersion || 1) ||
        String(session.authVersion) !== String(person.authVersion || 1))
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_ASSERTION");
    return link;
  },
  /** Resolves a source-channel recipient from an established channel-bound session, or fresh proof for a legacy unbound session, while rechecking the live account and link. */
  origin: async function (request) {
    if (request.authData?.externalIdentityLinkCode) {
      // Launch freshness applies at sign-in; an established session uses its live link.
      if (typeof request.applicationCode !== "string" || request.authData.entCode !== request.entCode)
        throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_ASSERTION");
      const link = await this.validateSessionBinding(request.authData, request.applicationCode);
      return { provider: link.provider, applicationCode: link.applicationCode,
        applicationSubject: link.applicationSubject, providerSubject: link.providerSubject,
        identityLinkCode: link.code, allowsWrite: link.allowsWrite === true };
    }
    const context = await this.context(request),
      principalCode = this.principal(request, context),
      link = await this.read(context);
    const { person } = await this.customer(context, principalCode);
    if (
      !link ||
      link.status !== "ACTIVE" ||
      link.principalCode !== principalCode ||
      String(link.authVersion) !== String(person.authVersion || 1) ||
      String(request.authData.authVersion) !== String(person.authVersion || 1)
    )
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_ASSERTION");
    return {
      provider: context.provider,
      applicationCode: context.applicationCode,
      applicationSubject: context.assertion.applicationSubject,
      providerSubject: context.assertion.subject,
      identityLinkCode: link.code,
      allowsWrite: context.assertion.allowsWrite === true,
    };
  },
  /** Resolves an active customer-owned destination for an authenticated Communication service, never a raw address from a client. */
  destination: async function (request) {
    if (request.authData?.principalType !== "service")
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_ASSERTION");
    const context = {
        tenant: request.tenant,
        authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
        code: request.linkCode,
      };
    const link = await this.read(context);
    if (!link || link.status !== "ACTIVE" || !link.allowsWrite || link.enterpriseCode !== request.entCode)
      return { allowed: false };
    const { application, policy } = await this.readApplication(link.applicationCode, request.entCode, request.tenant);
    if (!application?.enabled || application.provider !== link.provider || !policy.providers?.[link.provider]?.service)
      return { allowed: false };
    const { person } = await this.customer(context, link.principalCode);
    if (
      person.code !== request.recipientId ||
      String(link.authVersion) !== String(person.authVersion || 1)
    )
      return { allowed: false };
    return {
      allowed: true,
      provider: link.provider,
      subject: link.providerSubject,
      applicationSubject: link.applicationSubject,
      credentialReference: application.credentialReference || application.secretEnvironmentVariable,
    };
  },
  /** Exchanges verified linked identity for the existing Profile token pair; unlinked/stale links return the same secure-sign-in requirement. */
  session: async function (request, { browserHandoff = false } = {}) {
    const context = await this.context(request);
    if (context.application.requireBrowserHandoff === true && !browserHandoff)
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_ASSERTION");
    const link = await this.read(context);
    if (!link || link.status !== "ACTIVE")
      return { requiresProfileSession: true };
    const expected = request.expectedIdentityLink;
    if (
      expected &&
      (link.code !== expected.code ||
        link.revision !== expected.revision ||
        link.principalCode !== expected.principalCode ||
        String(link.authVersion) !== String(expected.authVersion))
    )
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_ASSERTION");
    const { person, state } = await this.customer(context, link.principalCode);
    if (String(link.authVersion) !== String(person.authVersion || 1))
      return { requiresProfileSession: true };
    const tokens =
      await SERVICE.DefaultAuthenticationProviderService.issueSession(
        { enterprise: context.enterprise, person, type: "Customer", externalIdentityLinkCode: link.code },
        state,
        "external_identity.authentication",
      );
    const current = await this.read(context);
    if (
      !current ||
      current.status !== "ACTIVE" ||
      current.revision !== link.revision
    ) {
      await SERVICE.DefaultAuthenticationProviderService.removeToken(
        CONFIG.get("profileModuleName") || "profile",
        tokens.refreshToken,
      );
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_ASSERTION");
    }
    return Object.assign(
      { requiresProfileSession: false, loginId: person.loginId },
      tokens,
    );
  },
  /** Reads the retained customer's security stamp independently of present sign-in eligibility. */
  readCustomerStamp: async function (context, principalCode) {
    const receipt = await SERVICE.DefaultCustomerService.get({
      tenant: context.tenant, authData: context.authData, query: { loginId: principalCode },
      searchOptions: { pageSize: 2, pageNumber: 1 }, options: { recursive: false, skipItemCache: true },
    });
    const row = receipt?.result?.[0];
    if (!this.completeFind(receipt) || receipt.count !== 1 || !row?._id || row.loginId !== principalCode || row.principalType !== "customer")
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_ASSERTION");
    return { id: String(row._id), version: Number(row.authVersion || 1), recordId: row._id };
  },
  /** Links only a verified external subject to the authenticated customer, with unique-key conflict protection and explicit reactivation. */
  link: async function (request) {
    const context = await this.context(request),
      principalCode = this.principal(request, context);
    const { person } = await this.customer(context, principalCode);
    if (
      String(request.authData.authVersion) !== String(person.authVersion || 1)
    )
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_ASSERTION");
    let current = await this.read(context);
    const model = {
      code: context.code,
      enterpriseCode: context.enterprise.code,
      provider: context.provider,
      applicationCode: context.applicationCode,
      applicationSubject: context.assertion.applicationSubject,
      providerSubject: context.assertion.subject,
      principalCode,
      authVersion: String(person.authVersion || 1),
      status: "ACTIVE",
      allowsWrite: context.assertion.allowsWrite === true,
      active: true,
      revision: 0,
    };
    if (!current) {
      let saved;
      try {
        saved = await SERVICE.DefaultExternalIdentityLinkService.save({
          tenant: context.tenant,
          authData: context.authData,
          model,
          options: { recursive: false },
        });
      } catch (error) {
        current = await this.read(context);
        if (!current) throw error;
      }
      const inserted = confirmedGeneratedInsertRow(saved);
      if (!current && (!inserted || inserted.code !== model.code || inserted.principalCode !== principalCode))
        throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_CONFLICT");
      current = current || (await this.read(context));
    }
    if (!current || current.principalCode !== principalCode)
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_CONFLICT");
    if (
      current.status !== "ACTIVE" ||
      String(current.authVersion) !== model.authVersion ||
      current.allowsWrite !== model.allowsWrite
    ) {
      await this.updateLink(context, current, {
        status: "ACTIVE", authVersion: model.authVersion, allowsWrite: model.allowsWrite,
      });
    }
    await SERVICE.DefaultAuthenticationProviderService.recordAuthEvent({
      eventType: "external_identity.link",
      outcome: "success",
      tenant: context.tenant,
      entCode: context.enterprise.code,
      principalId: principalCode,
    });
    return { linked: true, applicationCode: context.applicationCode };
  },
  /** Revokes the verified subject's link owned by the caller and advances Profile security stamp, invalidating prior sessions. */
  unlink: async function (request) {
    const context = await this.context(request),
      principalCode = this.principal(request, context),
      current = await this.read(context);
    if (!current || current.principalCode !== principalCode)
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_ASSERTION");
    const revoked = current.status === "REVOKED"
      ? current : await this.updateLink(context, current, { status: "REVOKED" });
    const original = await this.readCustomerStamp(context, principalCode);
    const changed = await SERVICE.DefaultCustomerService.update({
      tenant: context.tenant, authData: context.authData,
      query: { _id: original.recordId, loginId: principalCode },
      model: { $set: { authVersion: 1 } },
    });
    if (!isConfirmedGeneratedRevisionUpdate(changed) || changed.result.acknowledged !== true)
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_ASSERTION");
    const latest = await this.readCustomerStamp(context, principalCode);
    const link = await this.read(context);
    if (latest.id !== original.id || !(latest.version > original.version) ||
        link?.revision !== revoked.revision || link.status !== "REVOKED" || link.principalCode !== principalCode)
      throw new CLASSES.NodicsError("ERR_PROFILE_EXTERNAL_ASSERTION");
    await SERVICE.DefaultAuthenticationProviderService.recordAuthEvent({
      eventType: "external_identity.unlink",
      outcome: "success",
      tenant: context.tenant,
      entCode: context.enterprise.code,
      principalId: principalCode,
    });
    return { linked: false };
  },
};
