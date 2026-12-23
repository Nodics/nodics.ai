/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */


const { confirmedGeneratedInsertRow, isAcknowledgedGeneratedFind, isCompleteGeneratedFind, isConfirmedGeneratedRevisionUpdate } = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");
const { intentCode: communicationIntentCode } = require("../../../../../../nodics.communication/modules/commsCore/src/service/defaultCommunicationCoreService");
const { confirmedModuleResponsePayload, isAcknowledgedModuleResponse } = require("../../../../../../nodics.foundation/modules/nService/src/utils/utils");
const { excludesHumanEligibilityByServiceGroup } = require("../../../../../../nodics.foundation/modules/nAuth/src/utils/utils");

/**
 * @module profile/service/enterprise/DefaultEnterpriseManagementService
 * @description Implements bounded, human-only enterprise discovery over the generated Profile enterprise service.
 * @layer service
 * @owner profile
 * @override Later modules may tighten filters, bounds, or projection through layered configuration without creating another persistence path.
 */
const crypto = require("node:crypto");
const policyDefaults = require("../../../config/properties").enterpriseManagement;
const lifecycleErrors = new WeakSet();
const { hasAdministratorAppointment } = require("../../utils/utils");
const communication = require("../../utils/utils").employeeCommunication();
const verification = require("../../utils/utils").employeeVerification();

module.exports = {
  /** Marks fixed lifecycle guidance without trusting provider error descriptions. @param {string} message Owner-controlled guidance. @returns {Error} Safe refusal. */
  lifecycleError: function (message) {
    const error = this.error(message);
    lifecycleErrors.add(error);
    return error;
  },
  /** Identifies the ordinary generated HTTP update, not a private domain/import/authentication mutation. @param {Object} request Verified generated request. @returns {boolean} Native browser/API lifecycle scope. */
  isPublicLifecycleUpdate: function (request) {
    const auth = request.authData || {};
    return request.httpRequest?.method === "PATCH" && auth.tokenType === "access" && auth.principalType === "human" && auth.isSystem !== true;
  },
  /** Resolves complete Framework-owned bounds and ordinary editable fields. @returns {Object} Validated effective policy. */
  lifecyclePolicy: function (tenant) {
    const deployment = CONFIG.get("enterpriseManagement")?.lifecycle;
    const scoped = tenant ? CONFIG.get("enterpriseManagement", tenant)?.lifecycle : deployment;
    for (const policy of new Set([deployment, scoped])) {
      if (!policy || !Number.isSafeInteger(policy.maximumPrincipals) || policy.maximumPrincipals < 1 || policy.maximumPrincipals > 1000 ||
          !Number.isSafeInteger(policy.maximumGroups) || policy.maximumGroups < 1 || policy.maximumGroups > 100 ||
          ![policy.employeeFields, policy.enterpriseFields].every(fields => Array.isArray(fields) && fields.length > 0 && fields.length <= 40 &&
            new Set(fields).size === fields.length && fields.every(field => typeof field === "string" && /^[A-Za-z][A-Za-z0-9_]{0,127}$/.test(field) &&
              !["code", "loginId", "tenant", "enterpriseCode", "authVersion", "identityMigrationVersion", "principalType", "userGroups", "authenticationIdentity", "password", "credentials", "registrationSuspended", "created", "createdBy", "updated", "updatedBy"].includes(field))))
        throw this.lifecycleError("Identity lifecycle policy is unavailable");
    }
    return {
      maximumPrincipals: Math.min(deployment.maximumPrincipals, scoped.maximumPrincipals),
      maximumGroups: Math.min(deployment.maximumGroups, scoped.maximumGroups),
      employeeFields: deployment.employeeFields.filter(field => scoped.employeeFields.includes(field)),
      enterpriseFields: deployment.enterpriseFields.filter(field => scoped.enterpriseFields.includes(field)),
    };
  },
  /** Reads a complete bounded native inventory through its existing generated owner. @param {string} owner Fixed generated owner. @param {string} tenant Existing partition. @param {Object} query Owner-built query. @param {number} maximum Declared bound. @param {Object} [authData] Original actor for an authorized same-context read. @param {Object} [original] Genuine originating public request for existing Employee read-scope admission. @returns {Promise<Object[]>} Fresh bounded rows. */
  lifecycleRows: async function (owner, tenant, query, maximum, authData, original) {
    const read = { tenant, authData: authData ? structuredClone(authData) : SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
      query, options: { recursive: false, skipItemCache: true }, searchOptions: { pageSize: maximum + 1, pageNumber: 1 } };
    if (owner === "DefaultEmployeeService" && authData) {
      const scope = SERVICE.DefaultEmployeeGetInterceptorService;
      if (!original?.httpRequest || typeof scope?.restrictEnterpriseRead !== "function")
        throw this.lifecycleError("Employee enterprise scope is unavailable");
      read.httpRequest = original.httpRequest;
      await scope.restrictEnterpriseRead(read);
    }
    const result = await SERVICE[owner].get(read);
    if (!isCompleteGeneratedFind(result, maximum) || result.count !== result.result.length)
      throw this.lifecycleError("Identity lifecycle inventory is unavailable or exceeds its bound");
    return result.result;
  },
  /** Prevents native administrator status changes through ordinary record editing; Team handover remains separately qualified. @param {Object} person Fresh native employee. @param {string} tenant Current partition. @param {Object} policy Lifecycle bounds. @returns {Promise<void>} Ordinary non-administrator only. */
  requireOrdinaryLifecycleEmployee: async function (person, tenant, policy) {
    const configured = CONFIG.get("enterpriseManagement")?.teamAdministration?.genericMutationGuard;
    if (!configured || ![configured.nativeSuperAdministratorGroupCodes, configured.superAdministratorRoleCodes].every(codes =>
        Array.isArray(codes) && codes.length > 0 && codes.length <= 20 && codes.every(code => typeof code === "string" && /^[A-Za-z0-9_.:-]{1,128}$/.test(code))) ||
        !Array.isArray(person.userGroups) || person.userGroups.length > policy.maximumGroups)
      throw this.lifecycleError("Administrator status could not be confirmed");
    const roles = await SERVICE.DefaultIdentityCatalogueService.roles();
    const protectedGroups = new Set(configured.nativeSuperAdministratorGroupCodes);
    for (const code of configured.superAdministratorRoleCodes) {
      const groups = roles[code]?.groupCodes;
      if (!Array.isArray(groups) || !groups.length || groups.length > policy.maximumGroups || groups.some(group => typeof group !== "string"))
        throw this.lifecycleError("Administrator status could not be confirmed");
      groups.forEach(group => protectedGroups.add(group));
    }
    const ancestry = await SERVICE.DefaultEnterpriseTeamAdministrationService.genericAdministratorGroups(tenant, {
      ...configured, maximumRecords: policy.maximumGroups, nativeSuperAdministratorGroupCodes: person.userGroups, superAdministratorRoleCodes: [] });
    if ([...ancestry].some(code => protectedGroups.has(code)))
      throw this.lifecycleError("Administrator status requires the governed Team lifecycle and handover; it cannot be changed in record editing");
  },
  /** Preflights an exclusive native partition and invalidates every native principal through normal generated stamp hooks before deactivation. Shared/default or linked contexts are held rather than guessed. @param {Object} request Original verified update. @param {Object} enterprise Current exact record. @param {Object} policy Current bounds. @param {Function} bound Original request/policy check. @returns {Promise<void>} Session retirement acknowledged. */
  retireEnterpriseLifecycleSessions: async function (request, enterprise, policy, bound) {
    const tenant = typeof enterprise.tenant === "string" ? enterprise.tenant : enterprise.tenant?.code;
    if (enterprise.code === CONFIG.get("defaultEnterprise") || !tenant || tenant === CONFIG.get("defaultTenant") ||
        !this.isPlatformAdministrator(request.authData))
      throw this.lifecycleError("Default or shared-tenant enterprise status requires a separately governed lifecycle; it cannot be changed here");
    const placements = await this.lifecycleRows("DefaultEnterpriseService", CONFIG.get("defaultTenant"), { tenant }, 2);
    if (placements.length !== 1 || placements[0].code !== enterprise.code)
      throw this.lifecycleError("Enterprise status requires one exclusive native tenant");
    const targets = [];
    for (const [owner, kind] of [["DefaultEmployeeService", "EMPLOYEE"], ["DefaultCustomerService", "CUSTOMER"]]) {
      const people = await this.lifecycleRows(owner, tenant, {}, policy.maximumPrincipals);
      for (const person of people) {
        if (!person.code || !person._id || !person.loginId || !Number.isSafeInteger(person.authVersion) || person.authVersion < 1)
          throw this.lifecycleError("Principal session retirement requires current native evidence");
        const fresh = await SERVICE.DefaultEnterpriseMembershipService.read(owner, tenant, { code: person.code });
        if (!fresh || fresh.code !== person.code || fresh.authVersion !== person.authVersion ||
            fresh.authenticationIdentity && (fresh.authenticationIdentity.tenantCode !== tenant || fresh.authenticationIdentity.recordKind !== kind || fresh.authenticationIdentity.recordId !== String(fresh._id)))
          throw this.lifecycleError("Linked or changed identities require their separately governed lifecycle");
        targets.push({ owner, person });
      }
    }
    bound();
    await SERVICE.DefaultEnterpriseMembershipService.verifyAuthenticatedActor(request);
    bound();
    for (const { owner, person } of targets) {
      bound();
      const result = await SERVICE[owner].update({ tenant, authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
        query: { code: person.code, authVersion: person.authVersion }, model: { authVersion: person.authVersion } });
      if (!isConfirmedGeneratedRevisionUpdate(result))
        throw this.lifecycleError("Principal session retirement is unconfirmed; inspect enterprise status before another attempt");
    }
    bound();
  },
  /** Fences ordinary identity field/status updates with original actor, scope and domain-owned compare tokens; private owner commands remain unchanged. @param {Object} request Generated original PATCH. @param {string} kind Fixed interceptor schema. @returns {Promise<boolean>} Prepared single-record native mutation. */
  prepareLifecycleUpdate: async function (request, kind) {
    try {
    if (!this.isPublicLifecycleUpdate(request)) return true;
    if (!["employee", "enterprise"].includes(kind)) throw this.lifecycleError("Identity lifecycle owner is invalid");
    const auth = request.authData, tenant = request.tenant;
    if (!tenant || auth.tenant !== tenant) throw this.lifecycleError("Identity lifecycle tenant is unavailable");
    const policy = this.lifecyclePolicy(tenant);
    if (auth.authenticationMethod !== "PASSWORD" || auth.sessionContext || auth.runtimeScope || auth.externalIdentityLinkCode)
      throw this.lifecycleError("Native employee password authentication is required for this identity lifecycle; use the owning context lifecycle otherwise");
    const pin = JSON.stringify([auth, request.query, request.model, policy]);
    const bound = () => {
      if (request.authData !== auth || request.tenant !== tenant || JSON.stringify([request.authData, request.query, request.model, this.lifecyclePolicy(tenant)]) !== pin)
        throw this.lifecycleError("Identity lifecycle context changed; refresh before continuing");
    };
    const query = request.query, model = request.model;
    const identityPattern = kind === "employee" ? /^[A-Za-z0-9][A-Za-z0-9._:@+-]{0,191}$/ : /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
    if (!query || typeof query.code !== "string" || !identityPattern.test(query.code) ||
        !model || ![Object.prototype, null].includes(Object.getPrototypeOf(model)) || Object.keys(model).some(key => key.startsWith("$")))
      throw this.lifecycleError("Identity lifecycle requires one explicit record and ordinary fields");
    const counter = kind === "employee" ? "authVersion" : "updated";
    if (Object.keys(query).some(key => !["code", counter].includes(key)) || !Object.hasOwn(query, counter))
      throw this.lifecycleError("Refresh the record before editing its current version");
    await SERVICE.DefaultEnterpriseMembershipService.verifyAuthenticatedActor(request);
    SERVICE.DefaultEnterpriseMembershipService.permission(request, "system.schema.manage");
    bound();
    const owner = kind === "employee" ? "DefaultEmployeeService" : "DefaultEnterpriseService";
    const rows = await this.lifecycleRows(owner, tenant, { code: query.code }, 1, auth, request);
    bound();
    if (rows.length !== 1) throw this.lifecycleError("This identity record is unavailable in your current enterprise");
    const current = rows[0];
    if (kind === "enterprise" && current.code !== auth.entCode && !this.isPlatformAdministrator(auth))
      throw this.lifecycleError("You can edit only your current enterprise unless Platform administration admits the target");
    if (kind === "employee" ? !Number.isSafeInteger(query.authVersion) || query.authVersion !== current.authVersion :
        !Number.isFinite(new Date(query.updated).getTime()) || new Date(query.updated).getTime() !== new Date(current.updated).getTime())
      throw new CLASSES.NodicsError("ERR_CONCURRENCY_00001");
    const allowed = new Set(kind === "employee" ? policy.employeeFields : policy.enterpriseFields);
    const patch = {};
    for (const [field, value] of Object.entries(model)) {
      if (allowed.has(field)) patch[field] = value;
      else if (!["authVersion", "identityMigrationVersion", "updatedBy", "createdBy", "principalType", "userGroups", "loginId"].includes(field) &&
          (JSON.stringify(value) === JSON.stringify(current[field]) || current[field] === undefined && (value === "" || value === null || Array.isArray(value) && !value.length))) continue;
      else throw this.lifecycleError("This field is maintained by its owner and cannot be changed in identity record editing");
    }
    if (!Object.keys(patch).length) throw this.lifecycleError("Choose an ordinary identity field to update");
    if (Object.hasOwn(patch, "active")) {
      if (typeof patch.active !== "boolean") throw this.lifecycleError("Identity status must be active or inactive");
      if (patch.active !== current.active && kind === "employee") {
        if (current.loginId === auth.loginId) throw this.lifecycleError("You cannot change your own account status here");
        await this.requireOrdinaryLifecycleEmployee(current, tenant, policy);
      }
      if (patch.active !== current.active && kind === "enterprise") {
        if (current.code === auth.entCode) throw this.lifecycleError("You cannot change the status of your current enterprise here");
        if (!this.isPlatformAdministrator(auth)) throw this.lifecycleError("Enterprise status changes require a current Platform administrator");
        if (patch.active === false) await this.retireEnterpriseLifecycleSessions(request, current, policy, bound);
        else if (current.code === CONFIG.get("defaultEnterprise") || (typeof current.tenant === "string" ? current.tenant : current.tenant?.code) === CONFIG.get("defaultTenant"))
          throw this.lifecycleError("Default or shared-tenant enterprise status requires its separately governed lifecycle");
      }
    }
    bound();
    await SERVICE.DefaultEnterpriseMembershipService.verifyAuthenticatedActor(request);
    bound();
    request.query = kind === "employee" ? { ...query, userGroups: current.userGroups, active: current.active } : { ...query, updated: new Date(current.updated), active: current.active };
    request.model = { ...patch, updatedBy: auth.loginId };
    return true;
    } catch (error) {
      if (lifecycleErrors.has(error)) throw error;
      if (["ERR_CONCURRENCY_00001", "ERR_AUTH_00001", "ERR_AUTH_00002"].includes(error?.code))
        throw new CLASSES.NodicsError(error.code);
      throw this.lifecycleError("Identity lifecycle cannot be confirmed. Refresh the record and inspect its status before trying again");
    }
  },
  /**
   * Returns the delivery state only for the Communication intent requested by Profile.
   * @param {Object} response Private Communication reply.
   * @param {string} tenant Admitted sender partition.
   * @param {string} key Original idempotency key.
   * @returns {string|undefined} Confirmed status, never a guarantee of inbox delivery.
   */
  employeeMailStatus: function (response, tenant, key) {
    const receipt = confirmedModuleResponsePayload(response, 3);
    if (
      !receipt || Array.isArray(receipt) ||
      receipt.intentCode !== communicationIntentCode(tenant, key) ||
      !["ACCEPTED", "QUEUED", "DELIVERING", "DELIVERED", "RETRY_PENDING", "UNCERTAIN"].includes(receipt.status)
    ) return undefined;
    return receipt.status;
  },
  /** Sends only fixed Profile Communication commands inside a detached qualified private entry. Verified HTTPS protects the private command. Failures never expose proofs, addresses or provider diagnostics. @param {Object} invocation Owner-built transport options. @returns {Promise<Object>} Existing transport acknowledgement. */
  invokePrivateCommunication: async function (invocation) {
    try {
      if (
        ![communication, verification].some(command => invocation.moduleName === command.moduleName &&
          invocation.apiName === command.apiName) ||
        invocation.methodName !== "POST"
      )
        throw new Error("PROFILE_PRIVATE_COMMAND_INVALID");
      const envelope = { tenant: invocation.tenant };
      return await SERVICE.DefaultLoggerService.runSensitiveOperation(
        envelope,
        () => {
          SERVICE.DefaultLoggerService.assertSensitiveRequest(envelope);
          return SERVICE.DefaultModuleService.invokeModule({
            ...invocation,
            request: envelope,
            local: false,
            requireInternalAuth: true,
            maxAttempts: 1,
            followRedirects: false,
            secureTransport: { required: true },
          });
        },
      );
    } catch (error) {
      if (
        invocation.apiName === verification.apiName &&
        ["ERR_COMMS_VERIFY_RATE", "ERR_COMMS_VERIFY_STATE", "ERR_COMMS_VERIFY_CONFLICT"].includes(error?.code)
      ) {
        // The caller maps this fixed transport refusal to its own loaded status vocabulary.
        throw Object.assign(new Error(error.code), { code: error.code });
      }
      throw new CLASSES.NodicsError("ERR_PRFL_00003");
    }
  },
  /**
   * Calls the existing Communication verification API using declared runtime transport.
   * This is an internal service adapter, not a public registration entry point.
   * Credentials, origin validation and invitation/application authority are not
   * manufactured from browser payloads. No local verification or retry fallback.
   */
  invokeRegistrationVerification: async function (request, command) {
    const recovery = SERVICE.DefaultEmployeeRecoveryService;
    const recoveryContext = recovery && recovery.ownsContext(request);
    const configured = this.accessPolicy().registrationVerification;
    // The admitted capability owns enablement and purpose; transport settings stay shared.
    const recoveryPolicy = recoveryContext ? recovery.policy() : undefined;
    const policy = recoveryContext
      ? {
          ...configured,
          enabled: recoveryPolicy.enabled,
          purpose: recoveryPolicy.verificationPurpose,
        }
      : configured;
    const admitted =
      SERVICE.DefaultEnterpriseRegistrationService &&
      SERVICE.DefaultEnterpriseRegistrationService.ownsContext(request);
    const auth = admitted
      ? { ...request.authData, entCode: request.enterpriseCode }
      : request && request.authData;
    if (
      !policy ||
      policy.enabled !== true ||
      policy.mode !== "REMOTE" ||
      typeof policy.connectionName !== "string" ||
      !/^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(policy.connectionName) ||
      typeof policy.purpose !== "string" ||
      !policy.purpose.trim() ||
      policy.purpose.length > 512 ||
      !Number.isSafeInteger(policy.timeoutMilliseconds) ||
      policy.timeoutMilliseconds < 1 ||
      policy.timeoutMilliseconds > 60000 ||
      !Number.isSafeInteger(policy.maximumResponseBytes) ||
      policy.maximumResponseBytes < 1024 ||
      policy.maximumResponseBytes > 65536
    ) {
      throw this.error("Employee verification transport is not configured.");
    }
    if (
      !admitted &&
      (!auth ||
        auth.tokenType !== "service" ||
        auth.principalType !== "service" ||
        !(auth.principalId || auth.serviceId || auth.loginId) ||
        request.tenant !== this.assignmentTenant() ||
        auth.tenant !== request.tenant ||
        typeof auth.entCode !== "string" ||
        !auth.entCode ||
        !Array.isArray(auth.modules) ||
        !auth.modules.includes("profile") ||
        !auth.modules.includes("commsApi") ||
        !Array.isArray(auth.permissions) ||
        !auth.permissions.includes("communication.verification.execute"))
    ) {
      throw this.error(
        "Employee verification requires an authorised runtime context.",
      );
    }
    if (
      !command ||
      typeof command !== "object" ||
      Array.isArray(command) ||
      (command.sourceModule !== undefined &&
        command.sourceModule !== "profile") ||
      (command.purpose !== undefined && command.purpose !== policy.purpose) ||
      Object.keys(command).some(
        (key) =>
          ![
            "operation",
            "sourceModule",
            "purpose",
            "subjectReference",
            "channel",
            "destination",
            "bindingReference",
            "challengeCode",
            "generation",
            "secret",
            "proof",
            "operationReference",
            "expectedRevision",
          ].includes(key),
      )
    ) {
      throw this.error("Employee verification command is invalid.");
    }
    const transport = SERVICE.DefaultModuleService;
    if (!transport || typeof transport.invokeModule !== "function") {
      throw this.error("Employee verification transport is unavailable.");
    }
    const { operation, challengeCode, generation } = command;
    const response = await this.invokePrivateCommunication(
      {
        local: false,
        moduleName: "commsApi",
        connectionName: policy.connectionName,
        apiName: verification.apiName,
        methodName: "POST",
        tenant: request.tenant,
        request: {
          tenant: request.tenant,
          correlationId: request.correlationId,
        },
        requestBody: {
          ...command,
          sourceModule: "profile",
          purpose: policy.purpose,
        },
        header: { "X-Enterprise-Code": auth.entCode },
        maxAttempts: 1,
        timeoutMs: policy.timeoutMilliseconds,
        maxResponseBytes: policy.maximumResponseBytes,
        followRedirects: false,
        requireInternalAuth: true,
      },
    );
    return this.registrationVerificationResponse(response, operation, challengeCode, generation);
  },

  /** Accepts only bounded successful transport envelopes and the versioned owner reply; uncertain writes are never auto-replayed. */
  registrationVerificationResponse: function (response, operation, challengeCode, generation) {
    let value = response;
    for (let depth = 0; depth < 4; depth++) {
      if (!isAcknowledgedModuleResponse(value) || Array.isArray(value)) {
        throw this.error(
          "Employee verification result could not be confirmed.",
        );
      }
      if (value.contractVersion === 1) {
        if (
          !/^CV_[a-f0-9]{64}$/.test(value.challengeCode || "") ||
          (challengeCode !== undefined && value.challengeCode !== challengeCode) ||
          (generation !== undefined && value.generation !== generation) ||
          typeof value.status !== "string" ||
          !Number.isSafeInteger(value.revision) ||
          value.revision < 1 ||
          !Number.isSafeInteger(value.generation) ||
          value.generation < 1 ||
          Object.hasOwn(value, "data") ||
          Object.hasOwn(value, "result") ||
          (["CONSUME", "RECEIPT"].includes(operation) &&
            value.status !== "CONSUMED") ||
          (operation === "CONSUME" && value.executionGranted !== true) ||
          (operation === "RECEIPT" && value.executionGranted !== false)
        ) {
          throw this.error(
            "Employee verification result could not be confirmed.",
          );
        }
        return value;
      }
      if (Object.hasOwn(value, "data") === Object.hasOwn(value, "result"))
        break;
      value = Object.hasOwn(value, "data") ? value.data : value.result;
    }
    throw this.error("Employee verification result could not be confirmed.");
  },

  /** Canonicalizes command input for retry comparison without persisting personal input twice. */
  commandDigest: function (value) {
    const canonical = this.canonicalCommand(value);
    return crypto
      .createHash("sha256")
      .update(JSON.stringify(canonical))
      .digest("hex");
  },

  /** Returns stable JSON field ordering while retaining array order and scalar types. */
  canonicalCommand: function (value) {
    if (Array.isArray(value))
      return value.map((item) => this.canonicalCommand(item));
    if (value && typeof value === "object")
      return Object.keys(value)
        .sort()
        .reduce((result, key) => {
          if (value[key] !== undefined)
            result[key] = this.canonicalCommand(value[key]);
          return result;
        }, {});
    return value;
  },

  /** Reads bounded setup policy; this nominates an enterprise admin, never a platform role. */
  setupAdministratorPolicy: async function () {
    const policy = (CONFIG.get("enterpriseManagement") || {}).create || {};
    const admin = policy.defaultAdministrator;
    if (
      !admin ||
      typeof admin.roleCode !== "string" ||
      !admin.roleCode ||
      !Number.isSafeInteger(admin.maximumContacts) ||
      admin.maximumContacts < 1 ||
      admin.maximumContacts > 100
    ) {
      throw this.error("Default administrator setup policy is unavailable");
    }
    const role = await this.rolePolicy(admin.roleCode);
    if (role.scopeType !== "ENTERPRISE" || role.delegable !== true) {
      throw this.error(
        "Default administrator must use a delegable enterprise responsibility",
      );
    }
    return admin;
  },

  /** Requires an exact successful generated read; a failed read cannot imply missing staff. */
  setupRows: function (response) {
    if (!isCompleteGeneratedFind(response, response?.result?.length))
      throw this.error("Enterprise setup state could not be confirmed");
    return response.result;
  },

  /** Resolves a valid explicit nomination or one unambiguous associated email before any creation. */
  resolveSetupAdministrator: async function (request, input) {
    // This nomination is resolved before native creation, including when receipts are disabled.
    let policy;
    try {
      policy = await this.setupAdministratorPolicy();
    } catch (_) {
      throw new CLASSES.NodicsError("ERR_PROFILE_ENTERPRISE_SETUP_NOT_READY");
    }
    let email;
    if (
      input.adminEmail !== undefined &&
      !(typeof input.adminEmail === "string" && !input.adminEmail.trim())
    ) {
      if (typeof input.adminEmail !== "string")
        throw this.error("Administrator email must be a valid email address");
      email = this.normalizeEmail(input.adminEmail);
    } else {
      const contacts = input.contacts;
      if (
        !Array.isArray(contacts) ||
        !contacts.length ||
        contacts.length > policy.maximumContacts ||
        contacts.some(
          (code) =>
            typeof code !== "string" || !code.trim() || code.length > 128,
        ) ||
        new Set(contacts).size !== contacts.length
      ) {
        throw this.error(
          "Enter an administrator email or select the enterprise email contact",
        );
      }
      if (
        !SERVICE.DefaultContactService ||
        typeof SERVICE.DefaultContactService.get !== "function"
      ) {
        throw this.error("Enterprise email contact service is unavailable");
      }
      const rows = this.setupRows(
        await SERVICE.DefaultContactService.get({
          tenant: this.assignmentTenant(),
          authData: request.authData,
          query: { code: { $in: contacts } },
          options: { recursive: false, skipItemCache: true },
          searchOptions: {
            pageSize: policy.maximumContacts + 1,
            pageNumber: 1,
          },
        }),
      );
      if (
        rows.length !== contacts.length ||
        new Set(rows.map((row) => row.code)).size !== contacts.length ||
        rows.some((row) => !contacts.includes(row.code))
      )
        throw this.error("Enterprise email contacts could not be confirmed");
      const emails = new Set(
        rows
          .filter(
            (row) =>
              row.active === true && row.type === ENUMS.ContactType.EMAIL.key,
          )
          .map((row) => this.normalizeEmail(row.value)),
      );
      if (emails.size !== 1)
        throw this.error(
          "Choose an administrator email when the enterprise has no unique email contact",
        );
      email = [...emails][0];
    }
    if (
      typeof input.code !== "string" ||
      !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(input.code.trim())
    )
      throw this.error("Enterprise code is invalid");
    return {
      email,
      roleCode: policy.roleCode,
      assignmentCode: this.assignmentCode(input.code.trim(), email),
    };
  },

  /** Reuses the existing invitation owner and verifies persisted state without credential writes or replay downgrades. */
  prepareDefaultAdministrator: async function (
    request,
    enterprise,
    nomination,
  ) {
    if (!nomination) return;
    const policy = await this.setupAdministratorPolicy();
    const tenantCode =
      enterprise && typeof enterprise.tenant === "object"
        ? enterprise.tenant.code
        : enterprise && enterprise.tenant;
    if (
      !enterprise ||
      enterprise.active !== true ||
      enterprise.adminEmail !== nomination.email ||
      enterprise.defaultAdminAssignmentCode !== nomination.assignmentCode ||
      nomination.roleCode !== policy.roleCode
    ) {
      throw this.error(
        "Enterprise administrator nomination changed; review the saved enterprise",
      );
    }
    const query = { code: nomination.assignmentCode };
    const read = {
      tenant: this.assignmentTenant(),
      authData: request.authData,
      query,
      options: { recursive: false, skipItemCache: true },
      searchOptions: { pageSize: 2, pageNumber: 1 },
    };
    let assignments = this.setupRows(
      await SERVICE.DefaultEnterpriseAccessAssignmentService.get(read),
    );
    if (assignments.length > 1)
      throw this.error("Enterprise administrator association is ambiguous");
    if (!assignments.length) {
      await this.preAssignAccess({
        ...request,
        params: { enterpriseCode: enterprise.code },
        body: {
          email: nomination.email,
          roleCode: nomination.roleCode,
          idempotencyKey: "default-admin-" + nomination.assignmentCode,
        },
      });
      assignments = this.setupRows(
        await SERVICE.DefaultEnterpriseAccessAssignmentService.get(read),
      );
    }
    const assignment = assignments[0];
    const role = await this.rolePolicy(nomination.roleCode);
    if (
      assignments.length !== 1 ||
      !assignment ||
      assignment.code !== nomination.assignmentCode ||
      assignment.enterpriseCode !== enterprise.code ||
      assignment.tenantCode !== tenantCode ||
      assignment.normalizedEmail !== nomination.email ||
      assignment.roleCode !== nomination.roleCode ||
      assignment.scopeType !== "ENTERPRISE" ||
      assignment.scopeCode !== enterprise.code ||
      this.commandDigest(assignment.groupCodes) !==
        this.commandDigest(role.groupCodes) ||
      assignment.active !== true ||
      !["PENDING", "ACTIVE", "REGISTERED"].includes(assignment.status) ||
      (assignment.origin && assignment.origin !== "ADMIN_PRE_ENROLLED") ||
      (assignment.status !== "REGISTERED" &&
        assignment.expiresAt &&
        (!Number.isFinite(new Date(assignment.expiresAt).getTime()) ||
          new Date(assignment.expiresAt).getTime() <= Date.now()))
    ) {
      throw this.error(
        "Enterprise was saved but administrator setup requires review; retry the same setup after correction",
      );
    }
  },

  /** Validates one technical limit using the controlling Profile operation's default for omitted settings. */
  policyLimit: function (policy, section, key) {
    const value = policy[key] === undefined ? policyDefaults[section][key] : policy[key];
    const limit = typeof value === "string" && value.trim() ? Number(value) : value;
    if (!Number.isSafeInteger(limit) || limit < 1)
      throw this.error("Invalid Enterprise " + section + " limit " + key);
    return limit;
  },

  /** Returns effective layered enterprise-search policy. */
  policy: function () {
    return (CONFIG.get("enterpriseManagement") || {}).search || {};
  },

  /** Returns effective layered enterprise access-assignment policy. */
  accessPolicy: function () {
    return (CONFIG.get("enterpriseManagement") || {}).accessAssignments || {};
  },

  /** Creates a stable Profile validation error. */
  error: function (message) {
    return new CLASSES.NodicsError("ERR_PRFL_00003", message);
  },

  /** Requires an authenticated human access-token principal. */
  authorize: function (request) {
    let auth = (request && request.authData) || {};
    if (
      auth.tokenType !== "access" ||
      auth.principalType !== "human" ||
      auth.isSystem || auth.runtimeScope ||
      !this.actorEnterprise(auth) ||
      (auth.tenant !== undefined && request.tenant !== undefined && request.tenant !== auth.tenant) ||
      excludesHumanEligibilityByServiceGroup([].concat(auth.userGroups || [], auth.allUserGroupCodes || [])) ||
      !(auth.principalId || auth.loginId || auth.code)
    ) {
      throw this.error(
        "Enterprise management requires an authenticated human employee access token",
      );
    }
  },

  /** Resolves only consistent Enterprise claims on the authenticated actor. A request selector identifies a target. */
  actorEnterprise: function (auth) {
    const code = auth?.entCode ?? auth?.enterpriseCode;
    if (typeof code !== "string" || !code || code !== code.trim() ||
        [auth.entCode, auth.enterpriseCode].some(value => value !== undefined && value !== code)) return undefined;
    return code;
  },

  /** Requires a current direct administrator membership in the Platform Enterprise. */
  isPlatformAdministrator: function (auth) {
    return auth?.principalType === "human" && !auth.isSystem && !auth.runtimeScope &&
      this.actorEnterprise(auth) === (CONFIG.get("defaultEnterprise") || "default") &&
      !excludesHumanEligibilityByServiceGroup([].concat(auth.userGroups || [], auth.allUserGroupCodes || [])) &&
      hasAdministratorAppointment(auth.userGroups);
  },

  /** Returns the principal login/code used for audit fields. */
  principalCode: function (auth) {
    return (
      (auth &&
        (auth.loginId ||
          auth.principalId ||
          auth.code ||
          auth.principalCode)) ||
      "unknown"
    );
  },

  /** Requires platform admin or same-enterprise administrator scope for a target enterprise. */
  authorizeEnterpriseAccess: function (request, enterpriseCode) {
    this.authorize(request);
    let auth = (request && request.authData) || {};
    if (this.isPlatformAdministrator(auth)) return;
    if (this.actorEnterprise(auth) === enterpriseCode) return;
    throw this.error(
      "Enterprise access assignment is limited to the caller enterprise",
    );
  },

  /** Parses one positive bounded integer without silently changing caller intent. */
  boundedInteger: function (value, fallback, maximum, name) {
    if (value === undefined || value === null || value === "") return Math.min(fallback, maximum);
    let normalized = typeof value === "number" ? value : Number(String(value));
    if (
      !Number.isSafeInteger(normalized) ||
      normalized < 1 ||
      normalized > maximum
    ) {
      throw this.error(name + " is outside the configured boundary");
    }
    return normalized;
  },

  /** Validates and maps scalar HTTP filters to the authoritative generated-service query. */
  buildQuery: function (input, policy) {
    let allowed = ["code", "name", "active", "page", "limit"];
    if (
      !input ||
      typeof input !== "object" ||
      Array.isArray(input) ||
      Object.keys(input).some((key) => !allowed.includes(key)) ||
      Object.values(input).some(
        (value) => value !== null && typeof value === "object",
      )
    ) {
      throw this.error("Enterprise search filters are invalid");
    }
    let query = {};
    if (input.code !== undefined) {
      let code = String(input.code).trim();
      if (
        !code ||
        code.length > this.policyLimit(policy, "search", "maximumCodeLength") ||
        !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(code)
      ) {
        throw this.error("Enterprise code filter is invalid");
      }
      query.code = code;
    }
    if (input.name !== undefined) {
      let name = String(input.name).trim();
      if (!name || name.length > this.policyLimit(policy, "search", "maximumNameLength")) {
        throw this.error("Enterprise name filter is invalid");
      }
      query.name = name;
    }
    if (input.active !== undefined) {
      if (
        input.active !== true &&
        input.active !== false &&
        input.active !== "true" &&
        input.active !== "false"
      ) {
        throw this.error("Enterprise active filter must be true or false");
      }
      query.active = input.active === true || input.active === "true";
    }
    return query;
  },

  /** Preserves non-customizable private evidence exclusions even when later layers choose additional display fields. @param {string} field Requested projection key. @returns {boolean} Public field admission. */
  publicProjectionField: function (field) {
    return (
      typeof field === "string" &&
      ![
        "__proto__",
        "constructor",
        "prototype",
        "_id",
        "password",
        "authenticationIdentity",
        "setupRequestKey",
        "setupRequestHash",
        "setupContinuation",
        "defaultAdminAssignmentCode",
        "teamOperation",
        "teamRevision",
        "administrationConsent",
        "administrationHierarchyEpoch",
        "administrationHierarchyOperation",
        "administrationHierarchySerialOperation",
        "identityLinkRetirement",
        "membership",
        "membershipMutation",
        "invitationAuthority",
        "invitationWithdrawal",
        "lifecycleNotifications",
        "application",
      ].some((key) => field === key || field.startsWith(key + "."))
    );
  },
  /** Projects configured enterprise fields while always excluding private owner evidence. @param {Object} item Fresh owner record. @param {string[]} fields Layered display selection. @returns {Object} Explicit public projection. */
  project: function (item, fields) {
    return fields.reduce((result, field) => {
      if (
        !this.publicProjectionField(field) ||
        !item ||
        !Object.hasOwn(item, field) ||
        item[field] === undefined
      )
        return result;
      if (field === "tenant") {
        result.tenantCode =
          item.tenant && typeof item.tenant === "object"
            ? item.tenant.code
            : item.tenant;
      } else if (field === "superEnterprise") {
        result.superEnterpriseCode =
          item.superEnterprise && typeof item.superEnterprise === "object"
            ? item.superEnterprise.code
            : item.superEnterprise;
      } else {
        result[field] = item[field];
      }
      return result;
    }, {});
  },

  /** Projects only configured client-safe access assignment fields. */
  projectAssignment: function (item, fields) {
    return fields.reduce((result, field) => {
      if (
        !this.publicProjectionField(field) ||
        !item ||
        !Object.hasOwn(item, field) ||
        item[field] === undefined
      )
        return result;
      result[field] = item[field];
      return result;
    }, {});
  },

  /** Normalizes and validates one email address for invite lookup. */
  normalizeEmail: function (value) {
    let email = String(value || "")
      .trim()
      .toLowerCase();
    let policy = this.accessPolicy();
    if (
      !email ||
      email.length > this.policyLimit(policy, "accessAssignments", "maximumEmailLength") ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      throw this.error("Enterprise user email is invalid");
    }
    return email;
  },

  /** Resolves one fresh persisted enterprise responsibility; assignment authority stays independently enforced. */
  rolePolicy: async function (roleCode) {
    return SERVICE.DefaultIdentityCatalogueService.role(roleCode);
  },

  /** Builds an access-assignment lookup query without exposing recursive identity data. */
  buildAssignmentQuery: function (input, policy) {
    let allowed = [
      "code",
      "email",
      "enterpriseCode",
      "tenantCode",
      "roleCode",
      "status",
      "page",
      "limit",
    ];
    if (
      !input ||
      typeof input !== "object" ||
      Array.isArray(input) ||
      Object.keys(input).some((key) => !allowed.includes(key)) ||
      Object.values(input).some(
        (value) => value !== null && typeof value === "object",
      )
    ) {
      throw this.error("Enterprise access assignment filters are invalid");
    }
    let query = {};
    if (input.code !== undefined) query.code = String(input.code).trim();
    if (input.email !== undefined)
      query.normalizedEmail = this.normalizeEmail(input.email);
    ["enterpriseCode", "tenantCode", "roleCode"].forEach((key) => {
      if (input[key] === undefined) return;
      let value = String(input[key]).trim();
      if (
        !value ||
        value.length > 128 ||
        !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value)
      ) {
        throw this.error(
          "Enterprise access assignment filter is invalid: " + key,
        );
      }
      query[key] = value;
    });
    if (input.status !== undefined) {
      let status = String(input.status).trim();
      if (!status) return;
      if (
        !Array.isArray(policy.statuses) ||
        !policy.statuses.includes(status)
      ) {
        throw this.error("Enterprise access assignment status is invalid");
      }
      query.status = status;
    }
    return query;
  },

  /** Loads fresh exact active owner evidence without cached recursion. @param {string} enterpriseCode Exact enterprise. @param {Function} [privateReader] Explicit internal Team reader; never mapped from HTTP input. @returns {Promise<Object>} Fresh Enterprise/Tenant context. */
  retrieveEnterpriseForAccess: async function (enterpriseCode, privateReader) {
    if (privateReader !== undefined && typeof privateReader !== "function")
      throw this.error("Enterprise owner reader is invalid");
    let code = String(enterpriseCode || "").trim();
    if (
      !code ||
      code.length > 128 ||
      !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(code)
    ) {
      throw this.error("Enterprise code is invalid");
    }
    const owner = SERVICE.DefaultEnterpriseService;
    const enterprise = await owner.readHierarchyRecord(
      owner,
      code,
      privateReader,
    );
    const tenantCode = owner.hierarchyReferenceCode(enterprise.tenant);
    const tenant = await owner.readHierarchyRecord(
      SERVICE.DefaultTenantService,
      tenantCode,
    );
    return { enterprise: { ...enterprise, tenant }, tenantCode };
  },

  /**
   * Derives a bounded assignment identity from the exact enterprise/email tuple.
   * Reuses the canonical digest so punctuation-distinct emails cannot share a
   * lossy slug. Existing assignments retain their persisted code when refreshed.
   */
  assignmentCode: function (enterpriseCode, normalizedEmail) {
    return (
      "enterpriseAccess_" +
      this.commandDigest(["enterpriseAccess", enterpriseCode, normalizedEmail])
    );
  },

  /** Returns the Profile authority tenant for enterprise access-assignment registry state. */
  assignmentTenant: function () {
    return CONFIG.get("defaultTenant") || "default";
  },

  /** Creates the tenant backing a newly created enterprise when it is not already present. */
  ensureTenant: async function (tenantCode, request, enterpriseName, creation) {
    if (
      typeof SERVICE.DefaultTenantService?.get !== "function" ||
      typeof SERVICE.DefaultTenantService?.save !== "function"
    ) {
      throw new CLASSES.NodicsError("ERR_PROFILE_TENANT_PROVISIONING_HELD");
    }
    let persistenceTenant = CONFIG.get("defaultTenant") || "default";
    let existing = await SERVICE.DefaultTenantService.get({
      tenant: persistenceTenant,
      authData: request.authData,
      query: { code: tenantCode },
      options: { recursive: false, skipItemCache: true },
      searchOptions: { pageSize: 2, pageNumber: 1 },
    });
    const tenants = this.setupRows(existing);
    if (tenants.length > 1)
      throw new CLASSES.NodicsError("ERR_PROFILE_TENANT_PROVISIONING_HELD");
    if (tenants.length) return;
    await SERVICE.DefaultTenantProvisioningGuardService.invoke("save", {
      tenant: persistenceTenant,
      authData: request.authData,
      model: {
        code: tenantCode,
        active: true,
        description: "Tenant for " + enterpriseName,
        ...(tenantCode === persistenceTenant
          ? {}
          : {
              properties:
                await SERVICE.DefaultEnterpriseTenantProvisioningService.captureCreationProperties(
                  tenantCode,
                  creation,
                ),
            }),
      },
      idempotencyKey:
        request.body && request.body.idempotencyKey
          ? "tenant-" + request.body.idempotencyKey
          : undefined,
    });
  },

  /** Ensures the newly created enterprise tenant is addressable before registration begins. */
  activateEnterpriseRuntime: async function (enterprise, tenantCode) {
    if (
      !SERVICE.DefaultEnterpriseHandlerService ||
      typeof NODICS === "undefined" ||
      !NODICS.getActiveTenants ||
      !SERVICE.DefaultEnterpriseHandlerService.buildEnterprise
    ) {
      return;
    }
    let tenant =
      enterprise && enterprise.tenant && typeof enterprise.tenant === "object"
        ? enterprise.tenant
        : { code: tenantCode, active: true };
    if (tenant.active === false) return;
    await SERVICE.DefaultEnterpriseHandlerService.buildEnterprise([
      Object.assign({}, enterprise || {}, {
        tenant: tenant,
        active: !enterprise || enterprise.active !== false,
      }),
    ]);
  },

  /** Returns one fresh management task bound to the original signed enterprise; no public or query-selected scope is admitted. */
  getManagementWorkspace: async function (request) {
    this.authorize(request);
    const enterpriseCode = request.authData.entCode || request.authData.enterpriseCode;
    if (request.publicOnly === true || Object.keys(request.query || {}).length ||
        typeof enterpriseCode !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(enterpriseCode))
      throw this.error("Enterprise workspace requires the current authenticated scope without selectors");
    return { contractVersion: 1, kind: "ENTERPRISE_MANAGEMENT", enterpriseCode,
      workspace: await this.getAccessWorkspace(request) };
  },
  /** Returns the authorised workspace with fresh persisted role choices. */
  getAccessWorkspace: async function (request) {
    if (request?.publicOnly === true) return SERVICE.DefaultEnterpriseRegistrationService.workspace();
    this.authorize(request);
    const workspace = this.buildAccessWorkspace(request);
    const roles = await SERVICE.DefaultIdentityCatalogueService.roles();
    const businessAreas = SERVICE.DefaultIdentityCatalogueService.businessAreas(roles);
    const presentation = CONFIG.get("enterpriseManagement").businessAccessPresentation;
    if (!presentation || ["areaLabel", "levelLabel", "scopeLabel", "employeeLabel", "noAccess", "view", "edit", "fullControl", "advancedLabel"].some(key =>
      typeof presentation[key] !== "string" || !presentation[key].trim() || presentation[key].length > 192)) throw this.error("Business access presentation is unavailable");
    const responsibilities = Object.values(roles)
      .filter(role => role.active === true && role.delegable === true &&
        !SERVICE.DefaultIdentityCatalogueService.businessMetadata(role))
      .map(role => ({ value: role.code, label: role.label || role.name }));
    if (!businessAreas.length && !responsibilities.length)
      throw new CLASSES.NodicsError("ERR_PROFILE_ENTERPRISE_SETUP_NOT_READY");
    if (businessAreas.length) workspace.businessAccess = { contractVersion: 1, businessAreas, presentation };
    else delete workspace.businessAccess;
    const currentEnterprise = request.authData.entCode || request.authData.enterpriseCode;
    const platformAdministrator = this.isPlatformAdministrator(request.authData);
    const defaultScope = !platformAdministrator && typeof currentEnterprise === "string"
      ? currentEnterprise : undefined;
    // Setup inspection/resumption admits only native PASSWORD Platform humans.
    // Scope and proof must be reflected before Axis offers that task.
    if (!platformAdministrator || request.authData.principalType !== "human" ||
        request.authData.authenticationMethod !== "PASSWORD") delete workspace.setupContinuation;
    // Creation is admitted only from the Platform context by createFromModel.
    // Publish the same boundary in the current human's task, before any form opens.
    if (defaultScope) {
      workspace.tabs.forEach(tab => {
        tab.sections = tab.sections.filter(section =>
          !(section.endpoint?.method === "POST" &&
            section.endpoint.path === "/nodics/profile/v0/enterprises"));
      });
      workspace.tabs = workspace.tabs.filter(tab => tab.sections.length);
    }
    const apply = value => {
      if (!value || typeof value !== "object") return;
      if (value.name === "roleCode") {
        if (businessAreas.length) {
          value.type = "BUSINESS_ACCESS";
          value.businessAccess = workspace.businessAccess;
          delete value.options;
        } else {
          value.type = "SELECT";
          value.label = presentation.advancedLabel;
          value.options = responsibilities;
          delete value.businessAccess;
        }
        const allowed = businessAreas.length
          ? businessAreas.flatMap(area => area.levels.map(level => level.roleCode))
          : responsibilities.map(option => option.value);
        if (value.defaultValue !== undefined && !allowed.includes(value.defaultValue)) delete value.defaultValue;
      }
      if (value.name === "enterpriseCode" && defaultScope) value.defaultValue = defaultScope;
      for (const nested of Object.values(value)) if (nested && typeof nested === "object") {
        if (Array.isArray(nested)) nested.forEach(apply); else apply(nested);
      }
    };
    workspace.tabs.forEach(tab => tab.sections.forEach(section => {
      (section.filters || []).forEach(field => {
        if (field.name === "roleCode") {
          field.type = "SELECT";
          field.options = (field.options || []).filter(option => option.value === "")
            .concat(Object.values(roles).map(role => ({ value: role.code, label: role.label || role.name })));
        }
      });
      if ((section.fields || []).some(field => field.name === "roleCode")) {
        section.fields.forEach(apply);
        const employee = section.fields.find(field => field.name === "email"), scope = section.fields.find(field => field.name === "enterpriseCode");
        if (employee) employee.label = presentation.employeeLabel;
        if (scope) scope.label = presentation.scopeLabel;
        const ordered = [employee, section.fields.find(field => field.name === "roleCode"), scope].filter(Boolean);
        section.fields = [...ordered, ...section.fields.filter(field => !ordered.includes(field))];
      }
    }));
    if (businessAreas.length && responsibilities.length) {
      const invitation = workspace.tabs.flatMap(tab => tab.sections)
        .find(section => section.id === "assign-user" && section.type === "form");
      if (invitation) {
        const additional = JSON.parse(JSON.stringify(invitation));
        additional.id = "assign-additional-user";
        additional.title = presentation.advancedLabel;
        const field = additional.fields.find(value => value.name === "roleCode");
        field.type = "SELECT";
        field.label = presentation.advancedLabel;
        field.options = responsibilities;
        delete field.businessAccess;
        if (!responsibilities.some(option => option.value === field.defaultValue)) delete field.defaultValue;
        workspace.tabs.push({ id: "additional-responsibilities", label: presentation.advancedLabel, sections: [additional] });
      }
    }
    return workspace;
  },
  /** Builds static registration metadata without requiring initialized identity storage. */
  buildAccessWorkspace: function (request) {
    if (request && request.publicOnly === true)
      return SERVICE.DefaultEnterpriseRegistrationService.workspace();
    let workspace = (CONFIG.get("enterpriseManagement") || {}).workspace;
    if (!workspace)
      throw this.error("Enterprise access workspace is not configured");
    let effective = JSON.parse(JSON.stringify(workspace));
    const applications = CONFIG.get("enterpriseManagement")?.applications;
    if ((applications?.enabled === true || applications?.review?.enabled === true) && applications.reviewWorkspace)
      effective.tabs = (effective.tabs || []).concat(JSON.parse(JSON.stringify(applications.reviewWorkspace)));
    const clearRoles = value => {
      if (!value || typeof value !== "object") return;
      if (value.name === "roleCode") {
        value.type = "TEXT";
        const empty = (value.options || []).filter(option => option.value === "");
        if (empty.length) value.options = empty; else delete value.options;
      }
      for (const nested of Object.values(value)) if (nested && typeof nested === "object") {
        if (Array.isArray(nested)) nested.forEach(clearRoles); else clearRoles(nested);
      }
    };
    clearRoles(effective);
    const setupOwner = SERVICE.DefaultEnterpriseSetupContinuationService;
    if (
      typeof setupOwner?.workspaceDescriptor !== "function" &&
      CONFIG.get("enterpriseManagement")?.setupContinuation
        ?.inspectionQualified === true
    )
      throw this.error("Enterprise setup metadata is unavailable");
    if (typeof setupOwner?.workspaceDescriptor === "function")
      effective.setupContinuation = setupOwner.workspaceDescriptor();
    let publicOnly = request && request.publicOnly === true;
    if (!publicOnly) {
      effective.tabs = (effective.tabs || [])
        .map((tab) => ({
          ...tab,
          sections: (tab.sections || []).filter(
            (section) => section.public !== true,
          ),
        }))
        .filter((tab) => tab.sections.length);
      if (!effective.tabs.some((tab) => tab.id === effective.defaultTab))
        effective.defaultTab = effective.tabs[0] && effective.tabs[0].id;
      return effective;
    }
    effective.tabs = (effective.tabs || [])
      .map((tab) => {
        let sections = (tab.sections || []).filter(
          (section) => section.public === true,
        );
        return Object.assign({}, tab, { sections: sections });
      })
      .filter((tab) => tab.sections.length > 0);
    effective.defaultTab =
      (effective.tabs[0] && effective.tabs[0].id) || effective.defaultTab;
    return effective;
  },

  /**
   * Reads completed registration independently of invitation eligibility.
   * A registered assignment remains protected after its invitation expires and
   * cannot be hidden by a page of newer pending records. Preserve authority,
   * fresh owner reads and the existing generated-service response contract.
   */
  findRegisteredAssignment: async function (
    normalizedEmail,
    enterpriseCode,
    authData,
  ) {
    let response = await SERVICE.DefaultEnterpriseAccessAssignmentService.get({
      tenant: this.assignmentTenant(),
      authData: authData,
      query: {
        normalizedEmail: normalizedEmail,
        enterpriseCode: enterpriseCode,
        status: "REGISTERED",
      },
      options: { recursive: false, skipItemCache: true },
      searchOptions: { pageSize: 1, pageNumber: 1 },
    });
    if (!isCompleteGeneratedFind(response, 1) || response.result.some(row =>
        row.normalizedEmail !== normalizedEmail || row.enterpriseCode !== enterpriseCode || row.status !== "REGISTERED"))
      throw this.error("Enterprise registration state is unavailable");
    return response.result[0];
  },

  /** Finds active assignment candidates for one normalized email and enterprise. */
  findActiveAssignment: async function (
    normalizedEmail,
    enterpriseCode,
    authData,
  ) {
    let policy = this.accessPolicy();
    let activeStatuses = Array.isArray(policy.activeStatuses)
      ? policy.activeStatuses
      : ["PENDING", "ACTIVE"];
    const seen = new Set();
    let total;
    for (let pageNumber = 1; ; pageNumber++) {
      const response = await SERVICE.DefaultEnterpriseAccessAssignmentService.get({
        tenant: this.assignmentTenant(), authData,
        query: { normalizedEmail, enterpriseCode },
        options: { recursive: false, skipItemCache: true },
        searchOptions: { pageSize: 25, pageNumber, sort: { created: -1, code: 1 } },
      });
      const rows = this.managementPage(response, 25);
      const count = response.count ?? response.total ?? response.totalCount;
      if (pageNumber > 1 && total !== count) throw this.error("Enterprise assignment inventory changed");
      total = count;
      for (const row of rows) {
        if (seen.has(row.code) || row.normalizedEmail !== normalizedEmail || row.enterpriseCode !== enterpriseCode)
          throw this.error("Enterprise assignment inventory changed");
        seen.add(row.code);
      }
      if (total !== undefined && seen.size > total) throw this.error("Enterprise assignment inventory changed");
      const active = rows.find(row => activeStatuses.includes(row.status) &&
        (!row.expiresAt || new Date(row.expiresAt).getTime() >= Date.now()));
      if (active) return active;
      if (seen.size === total || (total === undefined && rows.length < 25)) return undefined;
      if (rows.length < 25) throw this.error("Enterprise assignment inventory is incomplete");
    }
  },

  /** Checks one generated search page; its total covers the entire selection. */
  managementPage: function (response, limit) {
    const rows = response?.result;
    const total = response?.count ?? response?.total ?? response?.totalCount;
    if (response?.code !== "SUC_FIND_00000" || !isAcknowledgedGeneratedFind(response) ||
        !Array.isArray(rows) || rows.length > limit || rows.some(row => !row?.code) ||
        new Set(rows.map(row => row.code)).size !== rows.length ||
        (total !== undefined && (!Number.isSafeInteger(total) || total < rows.length ||
          [response.count, response.total, response.totalCount].some(value => value !== undefined && value !== total))))
      throw this.error("Enterprise selection could not be confirmed");
    return rows;
  },

  /** Searches enterprises through the existing generated Profile service. */
  search: async function (request) {
    this.authorize(request);
    let policy = this.policy();
    let input = request.query || {};
    let limit = this.boundedInteger(
      input.limit,
      this.policyLimit(policy, "search", "defaultResultCount"),
      this.policyLimit(policy, "search", "maximumResultCount"),
      "limit",
    );
    let page = this.boundedInteger(
      input.page,
      1,
      this.policyLimit(policy, "search", "maximumPageNumber"),
      "page",
    );
    let enterpriseQuery = this.buildQuery(input, policy);
    let visibleCodes;
    if (!this.isPlatformAdministrator(request.authData)) {
      const consent =
        CONFIG.get("enterpriseManagement")?.administrationConsent || {};
      const codes =
        consent.enabled === true && consent.enforcementQualified === true
          ? await SERVICE.DefaultEnterpriseAdministrationConsentService.visibleEnterpriseCodes(
              request,
            )
          : [this.actorEnterprise(request.authData)];
      if (
        !codes.length ||
        codes.some((code) => typeof code !== "string" || !code)
      )
        throw this.error("Enterprise management search requires current scope");
      visibleCodes = new Set(codes);
      enterpriseQuery = { $and: [enterpriseQuery, { code: { $in: codes } }] };
    }
    let response = await SERVICE.DefaultEnterpriseService.get({
      tenant: CONFIG.get("defaultTenant") || "default",
      authData: request.authData,
      query: enterpriseQuery,
      options: { recursive: false },
      searchOptions: {
        pageSize: limit,
        pageNumber: page,
        sort: { code: 1 },
      },
    });
    const items = this.managementPage(response, limit);
    if (visibleCodes && items.some(item => !visibleCodes.has(item.code)))
      throw this.error("Enterprise management search returned an unadmitted Enterprise");
    let fields = Array.isArray(policy.projectedFields)
      ? policy.projectedFields
      : ["code", "name", "active", "tenant"];
    return {
      page: page,
      limit: limit,
      count: items.length,
      items: items.map((item) => this.project(item, fields)),
    };
  },

  /**
   * Adapts the schema editor's declared CREATE aggregate to Profile enterprise setup.
   * Tenant provisioning stays server-owned; later schema fields are accepted only
   * when the effective descriptor declares them writable. No client service names
   * or runtime coordinates are accepted.
   * @param {Object} request Authenticated aggregate request with payload.model.
   * @returns {Promise<Object>} Persisted enterprise, including reference identities.
   */
  createFromModel: async function (request) {
    if (CONFIG.get('commandReceipts')?.enabled === true && CONFIG.get('commandReceipts').owners?.profile === true) {
      // A missing reference prerequisite must refuse before claiming a durable command.
      // Native dispatch still repeats its fresh administrator checks after the claim.
      const receipts = SERVICE.DefaultEnterpriseCommandReceiptService;
      if (!receipts || typeof receipts.authorize !== "function")
        throw this.error("Native command receipts are unavailable");
      await receipts.authorize(request, "CREATE");
      try {
        await this.setupAdministratorPolicy();
      } catch (_) {
        throw new CLASSES.NodicsError("ERR_PROFILE_ENTERPRISE_SETUP_NOT_READY");
      }
      return receipts.execute(request, 'CREATE', () => this.createFromModelOriginal(request));
    }
    return this.createFromModelOriginal(request);
  },
  /** Executes the existing descriptor-validated enterprise setup; receipt wrapping never changes its native guards. @param {Object} request Trusted original aggregate. @returns {Promise<Object>} Native projection. */
  createFromModelOriginal: async function (request) {
    this.authorize(request);
    if (!this.isPlatformAdministrator(request.authData))
      throw this.error(
        "Enterprise creation is limited to the Platform Owner enterprise",
      );
    let schemaUtility = SERVICE.DefaultSchemaUtilityService;
    if (!schemaUtility || typeof schemaUtility.buildDescriptor !== "function") {
      throw this.error("Schema metadata is unavailable for enterprise setup");
    }
    let moduleObject = NODICS.getModule("profile");
    let descriptor = schemaUtility.buildDescriptor(
      request,
      moduleObject,
      "enterprise",
      "profile",
    );
    let input = request.payload && request.payload.model;
    if (
      !descriptor ||
      !descriptor.operations.includes("create") ||
      !input ||
      typeof input !== "object" ||
      Array.isArray(input)
    ) {
      throw this.error("Enterprise creation input is invalid");
    }
    let writable = new Set(
      descriptor.fields
        .filter((field) => !field.readOnly)
        .map((field) => field.name),
    );
    let reserved = new Set([
      "tenant",
      "capabilityScopes",
      "defaultAdminAssignmentCode",
      "setupRequestKey",
      "setupRequestHash",
      "setupContinuation",
      "administrationConsent",
      "administrationHierarchyEpoch",
      "administrationHierarchyOperation",
      "administrationHierarchySerialOperation",
    ]);
    if (
      Object.keys(input).some((key) => !writable.has(key) || reserved.has(key))
    ) {
      throw this.error(
        "Enterprise creation contains a managed or unavailable field",
      );
    }
    const idempotencyKey = schemaUtility.getIdempotencyKey(request);
    if (!idempotencyKey)
      throw this.error("Enterprise setup requires a valid Idempotency-Key");
    const administrator = await this.resolveSetupAdministrator(request, input);
    let {
      code,
      name,
      active,
      roleCodes,
      superEnterprise,
      adminEmail,
      ...additional
    } = input;
    await this.create(
      {
        ...request,
        body: {
          code,
          name,
          active,
          roleCodes,
          superEnterpriseCode: superEnterprise,
          tenantCode: code,
          idempotencyKey,
        },
      },
      additional,
      administrator,
    );
    let result = await SERVICE.DefaultEnterpriseService.get({
      tenant: CONFIG.get("defaultTenant") || "default",
      authData: request.authData,
      query: { code },
      options: { recursive: false, skipItemCache: true },
      searchOptions: { pageSize: 2, pageNumber: 1 },
    });
    const saved = result?.result?.[0];
    if (!isCompleteGeneratedFind(result, 1) || saved?.code !== code)
      throw this.error("Enterprise was created but could not be reloaded");
    return descriptor.fields.reduce((record, field) => {
      if (
        this.publicProjectionField(field.name) &&
        saved[field.name] !== undefined
      )
        record[field.name] = saved[field.name];
      return record;
    }, {});
  },

  /** Creates one enterprise; additionalModel is a server-only, descriptor-validated contribution. */
  create: async function (request, additionalModel, administrator) {
    this.authorize(request);
    if (!this.isPlatformAdministrator(request.authData)) {
      throw this.error(
        "Enterprise creation is limited to the Platform Owner enterprise",
      );
    }
    let policy = (CONFIG.get("enterpriseManagement") || {}).create || {};
    let input = request.body || {};
    let allowed = [
      "code",
      "name",
      "tenantCode",
      "superEnterpriseCode",
      "active",
      "roleCodes",
      "idempotencyKey",
    ];
    if (
      !input ||
      typeof input !== "object" ||
      Array.isArray(input) ||
      Object.keys(input).some((key) => !allowed.includes(key))
    ) {
      throw this.error("Enterprise creation input is invalid");
    }
    let code = String(input.code || "").trim();
    let name = String(input.name || "").trim();
    let tenantCode = String(
      input.tenantCode ||
        request.tenant ||
        CONFIG.get("defaultTenant") ||
        "default",
    ).trim();
    let persistenceTenant = CONFIG.get("defaultTenant") || "default";
    let requestKey = input.idempotencyKey
      ? this.commandDigest([
          this.principalCode(request.authData),
          String(input.idempotencyKey),
        ])
      : undefined;
    let requestHash = requestKey
      ? this.commandDigest({ input, additionalModel, administrator })
      : undefined;
    if (
      !code ||
      code.length > this.policyLimit(policy, "create", "maximumCodeLength") ||
      !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(code) ||
      !name ||
      name.length > this.policyLimit(policy, "create", "maximumNameLength") ||
      !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(tenantCode)
    ) {
      throw this.error("Enterprise creation fields are invalid");
    }
    const existingRead = {
      tenant: persistenceTenant,
      authData: request.authData,
      query: { code: code },
      options: { recursive: false, skipItemCache: true },
      searchOptions: { pageSize: 2, pageNumber: 1 },
    };
    const teamOwner = SERVICE.DefaultEnterpriseTeamAdministrationService;
    const setupOwner = SERVICE.DefaultEnterpriseSetupContinuationService;
    if (
      administrator &&
      requestKey &&
      (typeof setupOwner?.createSnapshot !== "function" ||
        typeof setupOwner.withCreationMutation !== "function" ||
        typeof setupOwner.readForCreation !== "function")
    )
      throw this.error("Enterprise setup continuation owner is unavailable");
    let existing =
      typeof setupOwner?.readForCreation === "function"
        ? await setupOwner.readForCreation(existingRead, request)
        : typeof teamOwner?.readEnterpriseEnvelope === "function"
          ? await teamOwner.readEnterpriseEnvelope(
              SERVICE.DefaultEnterpriseService,
              existingRead,
            )
          : await SERVICE.DefaultEnterpriseService.get(existingRead);
    const existingRows = this.setupRows(existing);
    if (
      existingRows.length > 1 ||
      (existingRows.length && existingRows[0].code !== code)
    )
      throw this.error("Enterprise lookup did not establish an exact result");
    if (existingRows.length) {
      let saved = existingRows[0];
      if (requestKey && saved.setupRequestKey === requestKey) {
        if (saved.setupRequestHash !== requestHash)
          throw this.error(
            "This setup request has changed. Open the existing enterprise before making further changes.",
          );
        if (saved.teamOperation && saved.teamOperation.phase !== "COMPLETE") {
          if (typeof setupOwner?.resume !== "function")
            throw this.error("Enterprise setup is held");
          await setupOwner.resume({
            ...request,
            query: {},
            params: { enterpriseCode: code },
            body: { expectedRevision: saved.setupContinuation?.revision },
          });
          return this.project(
            saved,
            policy.projectedFields || ["code", "name", "active", "tenant"],
          );
        }
        await this.activateEnterpriseRuntime(saved, tenantCode);
        await this.prepareDefaultAdministrator(request, saved, administrator);
        return this.project(
          saved,
          policy.projectedFields || ["code", "name", "active", "tenant"],
        );
      }
      throw new CLASSES.NodicsError("ERR_PROFILE_ENTERPRISE_DUPLICATE");
    }
    let tenantOwner = await SERVICE.DefaultEnterpriseService.get({
      tenant: persistenceTenant,
      authData: request.authData,
      query: { tenant: tenantCode },
      searchOptions: { pageSize: 2, pageNumber: 1 },
    });
    if (
      tenantOwner &&
      Array.isArray(tenantOwner.result) &&
      tenantOwner.result.length
    ) {
      throw this.error("Enterprise tenant is already assigned");
    }
    let model = Object.assign({}, additionalModel || {}, {
      code: code,
      name: name,
      tenant: tenantCode,
      active: input.active !== false,
    });
    if (requestKey) {
      model.setupRequestKey = requestKey;
      model.setupRequestHash = requestHash;
    }
    if (administrator) {
      model.adminEmail = administrator.email;
      model.defaultAdminAssignmentCode = administrator.assignmentCode;
    }
    if (
      input.superEnterpriseCode !== undefined &&
      input.superEnterpriseCode !== null &&
      input.superEnterpriseCode !== ""
    ) {
      model.superEnterprise = input.superEnterpriseCode;
    }
    if (
      model.superEnterprise !== undefined &&
      model.superEnterprise !== null &&
      model.superEnterprise !== ""
    ) {
      const parentCode =
        SERVICE.DefaultEnterpriseService.hierarchyReferenceCode(
          model.superEnterprise,
        );
      await SERVICE.DefaultEnterpriseService.hierarchy(parentCode, code);
      model.superEnterprise = parentCode;
    }
    if (Array.isArray(input.roleCodes) && input.roleCodes.length) {
      let allowedRoles = Array.isArray(policy.allowedRoleCodes)
        ? policy.allowedRoleCodes
        : [];
      let roleCodes = Array.from(
        new Set(
          input.roleCodes
            .map((item) => String(item || "").trim())
            .filter(Boolean),
        ),
      );
      if (roleCodes.some((role) => !allowedRoles.includes(role))) {
        throw this.error("Enterprise role code is invalid");
      }
      model.roleCodes = roleCodes;
    }
    const consentOwner = SERVICE.DefaultEnterpriseAdministrationConsentService;
    if (
      consentOwner &&
      CONFIG.get("enterpriseManagement")?.administrationConsent !== undefined
    )
      model = await consentOwner.prepareCreation(model, request);
    if (administrator && requestKey)
      model.setupContinuation = await setupOwner.createSnapshot(model, administrator);
    await this.ensureTenant(tenantCode, request, name, {
      enterpriseCode: code,
      setupRequestKey: requestKey,
      setupRequestHash: requestHash,
    });
    const creation = {
      tenant: persistenceTenant,
      authData: request.authData,
      model: model,
      idempotencyKey: input.idempotencyKey,
    };
    const saveCreation = () =>
      model.administrationConsent
        ? consentOwner.saveCreated(creation)
        : SERVICE.DefaultEnterpriseService.save(creation);
    let response = model.setupContinuation
      ? await setupOwner.withCreationMutation(
          creation,
          administrator,
          saveCreation,
          request,
        )
      : await saveCreation();
    const saved = confirmedGeneratedInsertRow(response);
    if (saved?.code !== code || (saved.tenant?.code ?? saved.tenant) !== tenantCode)
      throw this.error("Enterprise creation could not be confirmed");
    await this.activateEnterpriseRuntime(saved, tenantCode);
    await this.prepareDefaultAdministrator(request, saved, administrator);
    let fields = Array.isArray(policy.projectedFields)
      ? policy.projectedFields
      : ["code", "name", "active", "tenant"];
    return this.project(saved, fields);
  },

  /** Delegates bounded native setup inspection; no lost browser command is reconstructed. @param {Object} request Human operator request. @returns {Promise<Object>} Safe current setup. */
  inspectEnterpriseSetup: function (request) {
    return SERVICE.DefaultEnterpriseSetupContinuationService.inspect(request);
  },
  /** Delegates reviewed same-intent continuation through the existing serialized owner. @param {Object} request Human revision-bound command. @returns {Promise<Object>} Safe outcome. */
  resumeEnterpriseSetup: function (request) {
    return SERVICE.DefaultEnterpriseSetupContinuationService.resume(request);
  },

  /** Lists pre-assigned enterprise access records through the Profile-owned generated service. */
  searchAccessAssignments: async function (request) {
    this.authorize(request);
    let policy = this.accessPolicy();
    let input = request.query || {};
    let limit = this.boundedInteger(
      input.limit,
      this.policyLimit(policy, "accessAssignments", "defaultResultCount"),
      this.policyLimit(policy, "accessAssignments", "maximumResultCount"),
      "limit",
    );
    let page = this.boundedInteger(
      input.page,
      1,
      this.policyLimit(policy, "accessAssignments", "maximumPageNumber"),
      "page",
    );
    let query = this.buildAssignmentQuery(input, policy);
    if (!this.isPlatformAdministrator(request.authData)) {
      let callerEnterprise =
        request.authData &&
        (request.authData.entCode || request.authData.enterpriseCode);
      if (!callerEnterprise)
        throw this.error(
          "Enterprise assignment search requires caller enterprise scope",
        );
      if (query.enterpriseCode && query.enterpriseCode !== callerEnterprise) {
        throw this.error(
          "Enterprise assignment search is limited to the caller enterprise",
        );
      }
      query.enterpriseCode = callerEnterprise;
    }
    let response = await SERVICE.DefaultEnterpriseAccessAssignmentService.get({
      tenant: this.assignmentTenant(),
      authData: request.authData,
      query: query,
      options: { recursive: false },
      searchOptions: {
        pageSize: limit,
        pageNumber: page,
        sort: { created: -1 },
      },
    });
    const items = this.managementPage(response, limit);
    if (query.enterpriseCode && items.some(item => item.enterpriseCode !== query.enterpriseCode))
      throw this.error("Enterprise assignment search returned an unadmitted Enterprise");
    let fields = Array.isArray(policy.projectedFields)
      ? policy.projectedFields
      : ["code", "email", "enterpriseCode", "tenantCode", "roleCode", "status"];
    return {
      page: page,
      limit: limit,
      count: items.length,
      items: items.map((item) => this.projectAssignment(item, fields)),
    };
  },

  /** Creates or refreshes one email pre-assignment for enterprise employee registration. */
  preAssignAccess: async function (request) {
    if (request.params?.enterpriseCode && request.body?.enterpriseCode !== undefined &&
        request.params.enterpriseCode !== request.body.enterpriseCode)
      throw this.error("Enterprise invitation target is inconsistent");
    if (CONFIG.get('commandReceipts')?.enabled === true && CONFIG.get('commandReceipts').owners?.profile === true) {
      if (!SERVICE.DefaultEnterpriseCommandReceiptService) throw this.error('Native command receipts are unavailable');
      return SERVICE.DefaultEnterpriseCommandReceiptService.execute(request, 'INVITE', () => this.preAssignAccessOriginal(request));
    }
    return this.preAssignAccessOriginal(request);
  },
  /** Preserves the native invitation lifecycle and consent/role guards beneath optional receipt capture. @param {Object} request Original invitation. @returns {Promise<Object>} Native invitation projection. */
  preAssignAccessOriginal: async function (request) {
    this.authorize(request);
    const body = { ...request.body };
    const inviter = this.principalCode(request.authData);
    const actorEnterprise = request.authData?.entCode;
    let enterpriseCode = String(
      (request.params && request.params.enterpriseCode) ||
        body.enterpriseCode ||
        "",
    ).trim();
    if (
      this.actorEnterprise(request.authData) !== enterpriseCode &&
      !this.isPlatformAdministrator(request.authData)
    ) {
      await SERVICE.DefaultEnterpriseAdministrationConsentService.authorizeInvitation(
        request,
        enterpriseCode,
        body.roleCode,
        body.email,
      );
    } else this.authorizeEnterpriseAccess(request, enterpriseCode);
    let policy = this.accessPolicy();
    let normalizedEmail = this.normalizeEmail(body.email);
    let roleCode = String(body.roleCode || "").trim();
    let role = await this.rolePolicy(roleCode);
    let enterprise = await this.retrieveEnterpriseForAccess(enterpriseCode);
    let registered = await this.findRegisteredAssignment(
      normalizedEmail,
      enterpriseCode,
      request.authData,
    );
    if (registered) {
      if (
        registered.active === true &&
        !registered.invitationWithdrawal &&
        registered.scopeCode === enterpriseCode &&
        registered.scopeType === (role.scopeType || "ENTERPRISE") &&
        registered.roleCode === roleCode &&
        registered.tenantCode === enterprise.tenantCode &&
        SERVICE.DefaultEnterpriseRegistrationService.digest(
          registered.groupCodes,
        ) ===
          SERVICE.DefaultEnterpriseRegistrationService.digest(role.groupCodes)
      ) {
        return this.projectAssignment(
          registered,
          policy.projectedFields || [
            "code",
            "email",
            "enterpriseCode",
            "roleCode",
            "status",
          ],
        );
      }
      throw this.error(
        "Use the governed team lifecycle to change an existing responsibility",
      );
    }
    // A submitted application is not an invitation refresh. Preserve its review history.
    const applicationOwner = SERVICE.DefaultEnterpriseApplicationService;
    if (applicationOwner) {
      await applicationOwner.assertNoApplication(
        enterpriseCode,
        normalizedEmail,
      );
    }
    let existing = await this.findActiveAssignment(
      normalizedEmail,
      enterpriseCode,
      request.authData,
    );
    let expiresAt = body.expiresAt
      ? new Date(body.expiresAt)
      : new Date(
          Date.now() +
            this.policyLimit(policy, "accessAssignments", "defaultExpiryDays") * 24 * 60 * 60 * 1000,
        );
    if (!Number.isFinite(expiresAt.getTime()))
      throw this.error("Enterprise access expiry is invalid");
    if (expiresAt.getTime() <= Date.now())
      throw this.error("Enterprise access expiry must be a future time");
    let message =
      body.message === undefined ? undefined : String(body.message).trim();
    if (
      message &&
      message.length > this.policyLimit(policy, "accessAssignments", "maximumMessageLength")
    ) {
      throw this.error("Enterprise access message exceeds configured length");
    }
    if (existing && (existing.tenantCode !== enterprise.tenantCode || existing.active !== true ||
        existing.invitationWithdrawal || existing.identityClaimed))
      throw this.error("Enterprise invitation is no longer available");
    if (existing && (existing.registration || existing.membership))
      throw this.error(
        "Registration or membership acceptance is already in progress. Review its existing state.",
      );
    let model = {
      revision: (existing && existing.revision) || 0,
      code:
        (existing && existing.code) ||
        this.assignmentCode(enterpriseCode, normalizedEmail),
      email: String(body.email || "").trim(),
      normalizedEmail: normalizedEmail,
      enterpriseCode: enterpriseCode,
      tenantCode: enterprise.tenantCode,
      roleCode: roleCode,
      groupCodes: role.groupCodes,
      scopeType: role.scopeType || "ENTERPRISE",
      scopeCode: enterpriseCode,
      status: "PENDING",
      active: true,
      expiresAt: expiresAt,
      invitedBy: inviter,
    };
    if (message) model.message = message;
    const membershipOwner = SERVICE.DefaultEnterpriseMembershipService;
    if (membershipOwner && membershipOwner.enabled())
      model.invitationAuthority = await membershipOwner.invitationAuthority(
        request,
        enterpriseCode,
      );
    if (this.principalCode(request.authData) !== inviter || request.authData?.entCode !== actorEnterprise ||
        request.body?.roleCode !== body.roleCode || request.body?.email !== body.email ||
        expiresAt.getTime() <= Date.now())
      throw this.error("Enterprise invitation changed during authorization");
    const expected = structuredClone(model);
    const command = {
      tenant: this.assignmentTenant(),
      authData: request.authData,
      model: model,
      idempotencyKey: body.idempotencyKey,
    };
    let response = await SERVICE.DefaultEnterpriseAccessAssignmentService.save(
      model.invitationAuthority
        ? membershipOwner.invitationMutation(command)
        : command,
    );
    const confirmInvitation = (row) => {
      if (!row || row.code !== expected.code || row.enterpriseCode !== expected.enterpriseCode ||
          row.tenantCode !== expected.tenantCode || row.normalizedEmail !== expected.normalizedEmail ||
          row.email !== expected.email || row.invitedBy !== expected.invitedBy ||
          row.roleCode !== expected.roleCode || row.scopeCode !== expected.scopeCode || row.scopeType !== expected.scopeType ||
          row.status !== "PENDING" || row.active !== true || row.invitationWithdrawal || row.identityClaimed ||
          row.registration || row.membership || new Date(row.expiresAt).getTime() !== expected.expiresAt.getTime() ||
          this.commandDigest([row.groupCodes, row.invitationAuthority]) !==
            this.commandDigest([expected.groupCodes, expected.invitationAuthority]))
        throw this.error("Enterprise invitation could not be confirmed");
      return row;
    };
    let saved = confirmInvitation(confirmedGeneratedInsertRow(response));
    let fields = Array.isArray(policy.projectedFields)
      ? policy.projectedFields
      : ["code", "email", "enterpriseCode", "tenantCode", "roleCode", "status"];
    if (
      (CONFIG.get("enterpriseManagement") || {}).notifications?.enabled === true
    ) {
      await SERVICE.DefaultEnterpriseNotificationService.request(
        expected.code,
        "INVITATION",
        { revision: saved.revision, identity: SERVICE.DefaultEnterpriseNotificationService.assignmentIdentity(saved) },
      );
      saved = confirmInvitation(await membershipOwner.read(
        "DefaultEnterpriseAccessAssignmentService",
        this.assignmentTenant(),
        { code: expected.code },
      ));
    }
    return this.projectAssignment(saved, fields);
  },

  /** Resolves one public pre-assignment for the registration page without exposing private identity data. */
  resolvePreAssignedAccess: function () {
    // Legacy GET never discloses invitation, role or enterprise membership.
    return { verificationRequired: true };
  },

  /** Completes pre-approved employee registration and binds the new principal to its enterprise scope. */
  registerPreAssignedEmployee: function (request) {
    return SERVICE.DefaultEnterpriseRegistrationService.execute(
      request,
      "COMPLETE",
    );
  },
};
