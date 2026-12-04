/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module profile/service/identity/DefaultAdministratorPasswordChangeService
 * @description Changes only the installed native administrator's own Password through Profile's generated owner.
 * @layer service
 * @owner profile
 * @override Preserve original identity, current proof, conditional write, and session revocation.
 */
const permission = "identity.credential.rotate";
const administrator = "admin";

module.exports = {
  /** Admits the original native password session on the local Profile authority. */
  context: function (request) {
    SERVICE.DefaultLoggerService.assertSensitiveRequest(request);
    const auth = request.authData || {};
    const tenant = SERVICE.DefaultIdentityCatalogueService.tenant();
    const enterprise = CONFIG.get("defaultEnterprise") || "default";
    if (request.httpRequest?.secure !== true || request.auth?.type !== "bearer" ||
        request.auth.source !== "Authorization" || request.auth.legacyHeaders?.length ||
        Object.keys(request.httpRequest.query || {}).length ||
        SERVICE.DefaultModuleService?.isLocalModuleActive?.("profile") !== true ||
        CONFIG.get("runtimeRole")?.publication !== "OPERATIONAL" ||
        request.tenant !== tenant || auth.tenant !== tenant || auth.entCode !== enterprise ||
        [auth.enterpriseCode, request.enterpriseCode, request.entCode].some(code => code !== undefined && code !== enterprise) ||
        auth.principalType !== "human" || auth.tokenType !== "access" ||
        auth.authenticationMethod !== "PASSWORD" || auth.isSystem ||
        auth.sessionContext !== undefined || auth.runtimeScope !== undefined || auth.externalIdentityLinkCode !== undefined ||
        auth.loginId !== administrator || !Number.isSafeInteger(auth.authVersion) || auth.authVersion < 1)
      throw new CLASSES.NodicsError("ERR_AUTH_00003");
    return { tenant, enterprise, auth };
  },

  /** Revalidates the original persisted identity and its reserved native grant, independent of stale token groups. */
  actor: async function (request, context) {
    const anchor = await SERVICE.DefaultEnterpriseMembershipService.verifyAuthenticatedActor(request);
    const person = anchor?.person;
    if (!person || !person._id || person.code !== administrator || person.loginId !== administrator ||
        person.active !== true || person.authVersion !== context.auth.authVersion ||
        !Array.isArray(person.userGroups) || !person.userGroups.includes("platformAdministratorUserGroup"))
      throw new CLASSES.NodicsError("ERR_AUTH_00003");
    SERVICE.DefaultPrincipalGovernanceService.assertPlatformPrincipal(person, {
      ...request, schemaModel: { schemaName: "employee" },
    });
    const catalogue = SERVICE.DefaultIdentityCatalogueService;
    const groups = await catalogue.rows("DefaultUserGroupService", {
      code: "platformAdministratorUserGroup", active: true,
    });
    if (groups.length !== 1 || groups[0].code !== "platformAdministratorUserGroup" ||
        groups[0].active !== true || !Array.isArray(groups[0].permissions) || !groups[0].permissions.includes("*"))
      throw new CLASSES.NodicsError("ERR_AUTH_00003");
    const permissions = await catalogue.requirePermissions(["*", permission]);
    if (permissions.find(row => row.code === "*")?.ownerModule !== "profile")
      throw new CLASSES.NodicsError("ERR_AUTH_00003");
    return anchor;
  },

  /** Accepts only the two password values and applies the existing strict administrator password policy. */
  passwords: function (input) {
    if (!input || Object.getPrototypeOf(input) !== Object.prototype ||
        Object.keys(input).sort().join(",") !== "currentPassword,newPassword" ||
        typeof input.currentPassword !== "string" || !input.currentPassword || input.currentPassword.length > 1024 ||
        typeof input.newPassword !== "string")
      throw new CLASSES.NodicsError("ERR_SYS_00001");
    const minimum = CONFIG.get("authSecurity")?.bootstrapIdentity?.minimumPasswordLength;
    const maximum = CONFIG.get("passwordLengthLimit");
    // bcrypt accepts at most 72 UTF-8 bytes before truncating.
    if (!Number.isSafeInteger(minimum) || minimum < 1 || !Number.isSafeInteger(maximum) ||
        maximum < minimum || input.newPassword.length > maximum || Buffer.byteLength(input.newPassword) > 72)
      throw new CLASSES.NodicsError("ERR_SYS_00001");
    SERVICE.DefaultAuthSecurityService.validateBootstrapSecretValue("adminPassword", input.newPassword, minimum, {
      compatibility: { allowLocalBootstrapIdentity: false },
    });
    return input;
  },

  /** Audits the outcome without sending a password, hash, credential record, or token to the audit publisher. */
  audit: function (request, context, person, outcome) {
    return SERVICE.DefaultAuthenticationProviderService.recordAuthEvent({
      eventType: "ADMINISTRATOR_PASSWORD_CHANGE",
      outcome,
      tenant: context.tenant,
      entCode: context.enterprise,
      principalId: String(person._id),
      tokenType: "access",
      requestId: request.requestId,
      source: "profile",
    });
  },

  /** Performs one conditional write and checks the exact credential and session-stamp readback. */
  update: async function (request, context, person, credential, hash) {
    const owner = SERVICE.DefaultPasswordSaveInterceptorService;
    const query = owner.mutationQuery(context.tenant, credential);
    const exactOriginal = {
      _id: credential._id, loginId: person.loginId,
      active: true, identityLinkRetirement: { $exists: false },
    };
    const change = {
      tenant: context.tenant,
      authData: context.auth,
      query: query || { ...exactOriginal, password: credential.password },
      model: { loginId: person.loginId, password: hash },
      options: { recursive: false, upsert: false },
    };
    SERVICE.DefaultLoggerService.inheritRequestPrivacy(change, request);
    const response = await SERVICE.DefaultPasswordService.update(change);
    const receipt = response?.result;
    // The managed CAS reports matched and modified counts after its exact storage readback.
    // The legacy Mongo update also supplies the provider's explicit acknowledgement.
    if (!/^SUC_/.test(response?.code || "") || response.success === false ||
        response.error || (response.errors && (!Array.isArray(response.errors) || response.errors.length)) ||
        receipt?.matchedCount !== 1 || receipt.modifiedCount !== 1 ||
        (query ? receipt.acknowledged === false : receipt.acknowledged !== true))
      throw new CLASSES.NodicsError("ERR_SYS_00000");

    const current = await SERVICE.DefaultEnterpriseMembershipService.read("DefaultEmployeeService", context.tenant, {
      _id: person._id,
    });
    const saved = await owner.readPrincipalCredential(context.tenant, current, "Employee");
    if (current?.code !== person.code || current.loginId !== person.loginId || current.active !== true ||
        !Number.isSafeInteger(current.authVersion) || current.authVersion <= context.auth.authVersion ||
        String(saved._id) !== String(credential._id) || saved.code !== credential.code ||
        saved.password !== hash || saved.active !== true || Object.hasOwn(saved, "identityLinkRetirement") ||
        query && saved.revision !== credential.revision + 1)
      throw new CLASSES.NodicsError("ERR_SYS_00000");
    const stamps = SERVICE.DefaultPrincipalSecurityStampService;
    await stamps.validate({ tenant: context.tenant, loginId: person.loginId, authVersion: current.authVersion });
  },

  /** Verifies current proof without issuing a new session. Returns only success and sign-in instructions. */
  changePassword: async function (request) {
    let status = "ERR_AUTH_00003";
    try {
      const context = this.context(request);
      const anchor = await this.actor(request, context);
      const owner = SERVICE.DefaultPasswordSaveInterceptorService;
      const credential = await owner.readPrincipalCredential(context.tenant, anchor.person, "Employee");
      if (credential.active !== true || Object.hasOwn(credential, "identityLinkRetirement"))
        throw new CLASSES.NodicsError(status);

      status = "ERR_SYS_00001";
      const { currentPassword, newPassword } = this.passwords(request.httpRequest.body);
      status = "ERR_SYS_00000";
      if (!(await UTILS.compareHash(currentPassword, credential.password))) {
        await SERVICE.DefaultAuthenticationProviderService.updateFailedAuthData({ tenant: context.tenant, state: anchor.state });
        await this.audit(request, context, anchor.person, "DENIED");
        status = "ERR_AUTH_00002";
        throw new CLASSES.NodicsError(status);
      }
      const unchanged = await UTILS.compareHash(newPassword, credential.password);
      status = "ERR_SYS_00001";
      if (unchanged) throw new CLASSES.NodicsError(status);

      status = "ERR_SYS_00000";
      // Hash once here so a caller-supplied bcrypt-looking value cannot bypass hashing.
      const hash = await UTILS.encryptPassword(newPassword);
      if (typeof hash !== "string" || !/^\$2[aby]\$\d{2}\$/.test(hash)) throw new CLASSES.NodicsError(status);

      status = "ERR_AUTH_00003";
      const final = await this.actor(request, context);
      if (String(final.person._id) !== String(anchor.person._id)) throw new CLASSES.NodicsError(status);

      status = "ERR_SYS_00000";
      await this.audit(request, context, final.person, "ATTEMPTED");
      await this.update(request, context, final.person, credential, hash);
      await this.audit(request, context, final.person, "SUCCESS");
      return { passwordChanged: true, signInRequired: true };
    } catch {
      // Dependency failures and request proofs stay inside the protected owner operation.
      throw new CLASSES.NodicsError(status);
    }
  },
};
