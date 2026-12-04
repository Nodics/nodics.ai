/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";
const { isAcknowledgedGeneratedFind, isCompleteGeneratedFind, confirmedGeneratedInsertRow, isConfirmedGeneratedRevisionUpdate } = require('../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
const { confirmedModuleResponsePayload } = require('../../../../../nodics.foundation/modules/nService/src/utils/utils');
const ownerDefaults = require('../../config/properties').communication;

/**
 * @module commsCore/service/defaultCommunicationRuntimeService
 * @description Binds Communication intents to generated storage, delivery claims and configured transports. Optional read-only source checks precede dispatch; retries never repeat domain mutations or rendering.
 * @owner commsCore @layer service
 * @override Deployments configure templates, transports and recipient resolvers. Preserve tenant isolation, immutable command identity and uncertain-send handling.
 */
const { intentCode: communicationIntentCode } = require("./defaultCommunicationCoreService");
const crypto = require("node:crypto");
const { isDeepStrictEqual } = require("node:util");
module.exports = {
  /** Opens one receiver scope. Its module selections never replace caller authentication. */
  sourceApproval: function (request, sourceModule, scopeCode) {
    const verification = scopeCode === "verificationSources";
    const fail = () => { throw new Error("Communication source is not configured"); };
    if (!verification && scopeCode !== "intentSources") fail();
    const authority = SERVICE.DefaultRuntimeReceiverApprovalService;
    if (authority) {
      return authority.open(request, "commsSchema", scopeCode).then(proof => {
        if (!proof.entries.every(source => typeof source === "string") || !proof.entries.includes(sourceModule)) fail();
        return () => authority.assertCurrent(proof, request, "commsSchema", scopeCode);
      });
    }
    // A framework runtime must use nAuth's acknowledged lookup. Standalone
    // service composition has no NODICS schema registry or persisted scope.
    if (typeof NODICS !== "undefined" && typeof NODICS.getModule === "function") fail();
    const tenant = request.authData?.tenant || request.tenant;
    const configured = verification ? CONFIG.get("communicationVerification", tenant)?.stored?.trustedSourceModules :
      CONFIG.get("communication", tenant)?.trustedSourceModules;
    if (!Array.isArray(configured) || !configured.includes(sourceModule)) fail();
  },
  /** Resolves an explicitly selected provider type; definitions never enroll credentials or enable channels. */
  providerPolicy: function (policy, channel) {
    const selected = policy.providers?.[channel];
    if (!selected || selected.type === undefined) return selected;
    const types = policy.providerTypes || {};
    if (
      typeof selected.type !== "string" ||
      !Object.hasOwn(types, selected.type)
    )
      throw new Error("COMMUNICATION_PROVIDER_TYPE_INVALID");
    const defaults = types[selected.type];
    if (
      !defaults ||
      typeof defaults !== "object" ||
      Array.isArray(defaults) ||
      Object.keys(defaults).some(
        (key) => !["code", "service", "timeoutMilliseconds"].includes(key),
      )
    )
      throw new Error("COMMUNICATION_PROVIDER_TYPE_INVALID");
    return { ...defaults, ...selected };
  },
  /** Resolves exact transport selection independently of content, intent admission and credential values. */
  channelSelection: async function (tenant, policy, channel) {
    const selected = policy.providers?.[channel];
    const scopeCode = channel === "TELEGRAM" ? "telegramOutboundDelivery" :
      channel === "EMAIL" ? "employeeSmtpDelivery" : undefined;
    if (!scopeCode || selected === false || selected === null ||
        (typeof NODICS === "undefined" || !NODICS.getModule?.("commsSchema"))) return selected;

    const approval = SERVICE.DefaultRuntimeReceiverApprovalService;
    const scope = approval.scope(tenant, "commsSchema", scopeCode);
    const decision = await approval.read(scope);
    if (approval.scope(tenant, "commsSchema", scopeCode).code !== scope.code)
      throw new Error("COMMUNICATION_DELIVERY_SELECTION_INVALID");
    if (!decision) return selected;
    if (decision.status !== "APPROVED" || decision.entries.length !== 1)
      throw new Error("COMMUNICATION_DELIVERY_SELECTION_INVALID");

    const entry = decision.entries[0];
    if (channel === "TELEGRAM" && entry?.type === "TELEGRAM" &&
        Object.keys(entry).length === 2 && typeof entry.credentialReference === "string" &&
        /^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(entry.credentialReference) &&
        (!selected || (selected.type === "TELEGRAM" && selected.credentialReferences?.length === 1 &&
          selected.credentialReferences[0] === entry.credentialReference))) {
      return { ...selected, type: "TELEGRAM", credentialReferences: [entry.credentialReference] };
    }
    if (channel === "EMAIL" && entry?.type === "SMTP" && entry.mode === "SMTP" && entry.sandboxOnly === false &&
        Object.keys(entry).length === 3 && (!selected || selected.type === "SMTP")) {
      const smtp = CONFIG.get("smtpCommsProvider", tenant);
      if (smtp?.senderReference === "employeeMail" && smtp?.credentialReference === "employeeMail")
        return { ...selected, type: "SMTP", mode: "SMTP", sandboxOnly: false };
    }
    throw new Error("COMMUNICATION_DELIVERY_SELECTION_INVALID");
  },

  /**
   * Resolves the nSystem delivery field from the sole approved Telegram slot.
   * @param {string} schemaCode Runtime configuration schema identity.
   * @param {string} fieldCode Sensitive token field identity.
   * @param {string} [tenant] Effective configuration tenant.
   * @returns {string|undefined} Unique slot or the schema's inherited default.
   * @throws {Error} An invalid schema, field or selected credential.
   */
  resolveRuntimeCredentialReference: async function (schemaCode, fieldCode, tenant = CONFIG.get("defaultTenant") || "default") {
    if (schemaCode !== "telegramDelivery" || fieldCode !== "botToken") {
      throw new CLASSES.NodicsError("ERR_SYS_00002", "Communication credential schema is invalid");
    }
    const policy = CONFIG.get("communication", tenant) || {};
    const references = (await this.channelSelection(tenant, policy, "TELEGRAM"))?.credentialReferences;
    if (!Array.isArray(references) || references.length !== 1) return undefined;
    if (typeof references[0] !== "string") {
      throw new CLASSES.NodicsError("ERR_SYS_00002", "Telegram delivery credential selector is invalid");
    }
    return references[0];
  },
  /** Resolves the launch value only for the tenant's sole admitted Telegram delivery slot. */
  resolveRuntimeCredentialLaunchValue: async function (schemaCode, fieldCode, reference, tenant) {
    const selectedReference = await this.resolveRuntimeCredentialReference(schemaCode, fieldCode, tenant);
    if (selectedReference === undefined) return undefined;
    return SERVICE.DefaultRuntimeCredentialService?.resolveLaunchValue({
      reference,
      selectedReference,
      tenant,
      definition: CONFIG.get("communication", tenant)?.telegramDelivery?.launchCredential,
    });
  },
  /** Detaches the generated persistence result. */
  rows: function (response) {
    if (response?.code !== "SUC_FIND_00000" || !isAcknowledgedGeneratedFind(response) || !Array.isArray(response.result)) {
      throw new Error("Communication storage read could not be confirmed");
    }
    return JSON.parse(JSON.stringify(response.result));
  },
  /** Builds owner storage context after caller authorization. */
  context: function (request) {
    const tenant = request.authData?.tenant || request.tenant;
    if (
      typeof tenant !== "string" ||
      !tenant ||
      (request.tenant && request.tenant !== tenant)
    )
      throw new Error("Trusted communication context is required");
    return {
      tenant,
      authData: {
        tenant,
        principalType: "service",
        principalId: "communicationRuntime",
        code: "communicationRuntime",
        loginId: "communicationRuntime",
        groups: ["serviceAccountUserGroup"],
        userGroups: ["serviceAccountUserGroup"],
      },
    };
  },
  /** Reads only within the trusted tenant using generated repositories. */
  list: async function (schema, request, query, limit = 100) {
    const context = this.context(request);
    const selection = { ...query, tenant: context.tenant };
    const response = await SERVICE["Default" + schema + "Service"].get({
      ...context, query: selection, searchOptions: { pageSize: limit, pageNumber: 1 },
      options: { recursive: false, skipItemCache: true },
    });
    const rows = this.rows(response);
    const totals = [response.count, response.total, response.totalCount].filter(value => value !== undefined);
    if (rows.length > limit || (typeof query.code === "string" && !isCompleteGeneratedFind(response, 1)) ||
        totals.some(total => !Number.isSafeInteger(total) || total < rows.length || total !== totals[0]) ||
        new Set(rows.map(row => row?.code)).size !== rows.length ||
        rows.some(row => typeof row?.code !== "string" || !row.code ||
          Object.entries(selection).some(([key, value]) => Array.isArray(value?.$in)
            ? !value.$in.includes(row[key]) : !isDeepStrictEqual(row[key], value)))) {
      throw new Error("Communication storage selection could not be confirmed");
    }
    return rows;
  },
  /** Loads a private intent by exact stable code. */
  read: async function (request, code) {
    return (await this.list("CommsIntent", request, { code }, 1))[0];
  },
  /** Creates a unique record without upsert so a competing request cannot overwrite evidence. */
  create: async function (schema, request, model) {
    const context = this.context(request);
    const managedIntent = schema === "CommsIntent";
    if (managedIntent && model.revision !== 0)
      throw new Error("A new communication intent requires initial revision zero");
    const options = managedIntent
      ? { recursive: false, upsert: false }
      : { recursive: false, insertOnly: true };
    const response = await SERVICE["Default" + schema + "Service"].save({
      ...context, model: { ...model, tenant: context.tenant, active: true }, options,
    });
    this.assertWrite(response, model.code, context.tenant);
  },
  /** Confirms the exact identity returned by the generated insert. */
  assertWrite: function (response, code, tenant) {
    const row = confirmedGeneratedInsertRow(response);
    if (!row || !code || !tenant || row.code !== code || row.tenant !== tenant)
      throw new Error("Communication storage write could not be confirmed");
  },
  /** Claims an exact revision and proves this writer by private marker/readback before invoking transport. */
  update: async function (request, current, patch) {
    if (
      !current ||
      !Number.isSafeInteger(current.revision) ||
      current.revision < 0
    )
      throw new Error("Communication revision is required");
    const context = this.context(request);
    if (current.tenant !== context.tenant)
      throw new Error("Communication context changed");
    const lastMutationId = crypto.randomBytes(32).toString("hex");
    const response = await SERVICE.DefaultCommsIntentService.update({
      ...context,
      query: {
        code: current.code,
        revision: current.revision,
        status: current.status,
      },
      model: {
        ...patch,
        code: current.code,
        revision: current.revision,
        lastMutationId,
      },
      options: { recursive: false },
    });
    if (!isConfirmedGeneratedRevisionUpdate(response)) throw new Error("Communication claim was not applied");
    const saved = await this.read(request, current.code);
    if (
      !saved ||
      saved.code !== current.code ||
      saved.tenant !== context.tenant ||
      saved.revision !== current.revision + 1 ||
      saved.lastMutationId !== lastMutationId ||
      Object.entries(patch).some(([key, value]) =>
        value instanceof Date
          ? new Date(saved[key]).getTime() !== value.getTime()
          : JSON.stringify(saved[key]) !== JSON.stringify(value),
      )
    ) {
      throw new Error("Communication claim could not be confirmed");
    }
    return saved;
  },
  /** Exposes safe delivery evidence without content or recipient addresses. */
  project: function (intent) {
    return {
      intentCode: intent.code,
      status: intent.status,
      attempt: intent.attempt || 0,
      revision: intent.revision,
      nextAttemptAt:
        intent.status === "RETRY_PENDING" ? intent.nextAttemptAt : undefined,
      correlationId: intent.correlationId,
    };
  },
  /** Persists an immutable command using an active configured or published template. */
  request: async function (request, command) {
    const context = this.context(request),
      policy = CONFIG.get("communication", context.tenant) || {},
      core = SERVICE.DefaultCommunicationCoreService;
    command = { ...command, tenant: context.tenant };
    const confirmAdmission = await this.sourceApproval(request, command.sourceModule, "intentSources");
    if (command.requiresSourceEligibility !== undefined && command.requiresSourceEligibility !== true)
      throw new Error('Communication source eligibility selection is invalid');
    if (policy.dispatchEligibilityOwners?.[command.sourceModule]?.[command.sourceType])
      command = { ...command, requiresSourceEligibility: true };
    for (const key of [
      "sourceType",
      "sourceCode",
      "templateCode",
      "recipientId",
      "recipientAddressReference",
      "purpose",
      "channel",
      "locale",
      "idempotencyKey",
    ])
      if (
        typeof command[key] !== "string" ||
        !command[key] ||
        command[key].length > 512
      )
        throw new Error("Communication command is incomplete");
    const code = communicationIntentCode(context.tenant, command.idempotencyKey);
    const commandHash = core.hash([
      command.sourceModule,
      command.sourceType,
      command.sourceCode,
      command.templateCode,
      command.recipientId,
      command.recipientAddressReference,
      command.purpose,
      command.channel,
      command.locale,
      command.variables,
      ...(command.requiresSourceEligibility === true ? [{ requiresSourceEligibility: true }] : []),
    ]);
    let existing = await this.read(request, code);
    if (existing) {
      await confirmAdmission?.();
      if (existing.commandHash !== commandHash)
        throw new Error("Communication idempotency conflict");
      return this.project(existing);
    }
    const configured = policy.templates?.[command.templateCode];
    const parents = await this.list("CommsTemplate", request, { code: command.templateCode }, 2);
    if (parents.length > 1) throw new Error("Communication template identity is ambiguous");
    const [parent] = parents;
    if (parent && (parent.tenant !== context.tenant || parent.code !== command.templateCode))
      throw new Error("Communication template identity is invalid");
    let template;
    if (!parent) {
      template = configured || SERVICE.DefaultCommunicationTemplateService?.resolve(command, policy);
    } else if (parent.status === "ACTIVE" && parent.active !== false) {
      const versions = await this.list(
        "CommsTemplateVersion",
        request,
        { templateCode: parent.code, version: parent.currentVersion, locale: command.locale, channel: command.channel },
        2,
      );
      if (versions.length > 1) throw new Error("Communication template version is ambiguous");
      const [version] = versions;
      if (version &&
          (version.tenant !== context.tenant || version.templateCode !== parent.code ||
            version.version !== parent.currentVersion || version.locale !== command.locale ||
            version.channel !== command.channel))
        throw new Error("Communication template version identity is invalid");
      if (version?.status === "ACTIVE" && version.active !== false)
        template = {
          ...version,
          declaredVariables: parent.declaredVariables,
          purpose: parent.purpose,
          channels: parent.channels,
          sourceModules: parent.sourceModules,
        };
    }
    if (
      !template ||
      template.status !== "ACTIVE" ||
      template.purpose !== command.purpose ||
      !template.channels.includes(command.channel) ||
      !template.sourceModules?.includes(command.sourceModule)
    )
      throw new Error("Communication template is unavailable for this source");
    if (template.resourceCode) {
      if (
        template.bodyTemplate !== undefined ||
        template.subjectTemplate !== undefined
      )
        throw new Error(
          "Communication resource reference cannot contain inline presentation",
        );
      if (template.resourceCode !== command.templateCode)
        throw new Error("Communication template resource identity is invalid");
      const reference = template;
      const templates = SERVICE.DefaultCommunicationTemplateService;
      const selected = {
        ...policy,
        templateResources: {
          ...policy.templateResources,
          selections: {
            ...policy.templateResources?.selections,
            [command.templateCode]: true,
          },
        },
      };
      template = templates.resolve(command, selected) ||
        templates.resolve(command, selected, command.sourceModule);
      if (
        !template ||
        template.version !== reference.version ||
        template.purpose !== command.purpose ||
        !template.sourceModules.includes(command.sourceModule)
      )
        throw new Error(
          "Communication template resource reference is unavailable",
        );
    }
    const rendered = template.resourceIdentity
      ? SERVICE.DefaultCommunicationTemplateService.render(
          template,
          command.variables,
          policy,
        )
      : core.render(template, command.variables, policy);
    const suppressions = await this.list("CommsSuppression", request, {
      recipientId: command.recipientId,
      purpose: command.purpose,
      channel: command.channel,
    });
    const prepared = core.intent(command, template, suppressions, null, policy);
    const intent = {
      ...prepared.intent,
      code,
      commandHash,
      renderedContent: rendered,
      attempt: 0,
      revision: 0,
      correlationId: command.correlationId || code,
      ...(command.requiresSourceEligibility === true ? { requiresSourceEligibility: true } : {}),
    };
    await confirmAdmission?.();
    try {
      await this.create("CommsIntent", request, intent);
    } catch (error) {
      existing = await this.read(request, code);
      if (!existing) throw error;
      await confirmAdmission?.();
      if (existing.commandHash !== commandHash)
        throw new Error("Communication idempotency conflict");
      return this.project(existing);
    }
    await confirmAdmission?.();
    return prepared.suppressed ? this.project(intent) : this.deliver(request, code);
  },
  /** Sends one persisted command; an expired external-send claim is uncertain and never blindly replayed. */
  deliver: async function (request, code) {
    try {
      const envelope = this.context(request);
      const enterpriseCode = request.authData?.entCode || request.entCode;
      if (enterpriseCode !== undefined) {
        if (
          typeof enterpriseCode !== "string" ||
          !/^[A-Za-z0-9_.:@-]{1,128}$/.test(enterpriseCode)
        )
          throw new Error("COMMUNICATION_PRIVATE_CONTEXT_INVALID");
        envelope.entCode = enterpriseCode;
      }
      return await SERVICE.DefaultLoggerService.runSensitiveOperation(
        envelope,
        () => this.deliverPrivate(envelope, code),
      );
    } catch {
      throw new Error("COMMUNICATION_PRIVATE_DELIVERY_UNCONFIRMED");
    }
  },
  /** Reads private persisted content and invokes providers only after exact non-HTTP capture admission. Keeps existing claims, retries and immutable intent semantics. @param {Object} request Detached protected owner context. @param {string} code Original intent code. @returns {Promise<Object>} Content-free delivery projection. */
  deliverPrivate: async function (request, code) {
    SERVICE.DefaultLoggerService.assertSensitiveRequest(request);
    let current = await this.read(request, code);
    if (!current) throw new Error("Communication intent not found");
    const policy = CONFIG.get("communication", request.tenant) || {};
    if (current.status === "DELIVERING") {
      if (new Date(current.leaseExpiresAt).getTime() > Date.now())
        return this.project(current);
      current = await this.update(request, current, {
        status: current.channel === "IN_APP" ? "RETRY_PENDING" : "UNCERTAIN",
      });
    }
    if (!["ACCEPTED", "RETRY_PENDING"].includes(current.status))
      return this.project(current);
    if (
      current.nextAttemptAt &&
      new Date(current.nextAttemptAt).getTime() > Date.now()
    )
      return this.project(current);
    if (
      current.expiresAt &&
      new Date(current.expiresAt).getTime() <= Date.now()
    )
      return this.project(
        await this.update(request, current, { status: "CANCELLED" }),
      );
    const suppressions = await this.list("CommsSuppression", request, {
      recipientId: current.recipientId,
      purpose: current.purpose,
      channel: current.channel,
    });
    if (
      suppressions.some(
        (s) =>
          (!s.activeFrom || new Date(s.activeFrom) <= new Date()) &&
          (!s.activeUntil || new Date(s.activeUntil) > new Date()),
      )
    )
      return this.project(
        await this.update(request, current, { status: "SUPPRESSED" }),
      );
    const { maximumAttempts } = SERVICE.DefaultCommunicationCoreService.validateRetryPolicy(policy);
    const { deliveryLeaseMilliseconds = ownerDefaults.deliveryLeaseMilliseconds } = policy;
    if (!Number.isSafeInteger(deliveryLeaseMilliseconds) || deliveryLeaseMilliseconds < 1) {
      throw new Error("Communication delivery lease policy is invalid");
    }
    if ((current.attempt || 0) >= maximumAttempts)
      return this.project(
        await this.update(request, current, { status: "DEAD_LETTER" }),
      );
    if (!await this.sourceEligible(request, current, policy))
      return this.project(await this.update(request, current, { status: 'SUPPRESSED' }));
    current = await this.update(request, current, {
      status: "DELIVERING",
      attempt: (current.attempt || 0) + 1,
      leaseExpiresAt: new Date(
        Date.now() + deliveryLeaseMilliseconds,
      ),
    });
    let outcome,
      providerCode = "in-app";
    // A pre-transport read failure proves no send occurred; preserve provider uncertainty separately.
    try {
      if (!await this.sourceEligible(request, current, policy)) outcome = { status: 'SUPPRESSED', responseCode: 'SOURCE_INELIGIBLE' };
    } catch (_) { outcome = { status: 'RETRY_PENDING', responseCode: 'SOURCE_ELIGIBILITY_UNCONFIRMED' }; }
    try {
      if (outcome) {
        // Keep the frozen command and record the known pre-send outcome below.
      } else if (current.channel === "IN_APP") {
        const inboxCode = "INBOX_" + current.code,
          found = (
            await this.list(
              "CommsInboxMessage",
              request,
              { code: inboxCode },
              1,
            )
          )[0];
        if (!found) {
          try {
            await this.create("CommsInboxMessage", request, {
              code: inboxCode,
              recipientId: current.recipientId,
              intentCode: current.code,
              title: current.renderedContent.subject || "Update",
              body: current.renderedContent.body,
              status: "UNREAD",
              createdAt: new Date(),
              correlationId: current.correlationId,
            });
          } catch (error) {
            if (
              !(
                await this.list(
                  "CommsInboxMessage",
                  request,
                  { code: inboxCode },
                  1,
                )
              )[0]
            )
              throw error;
          }
        }
        outcome = { status: "DELIVERED", providerReference: inboxCode };
      } else {
        const { tenant, channel } = current;
        const deliveryPolicy = CONFIG.get("communication", tenant) || {};
        let selection;
        try {
          selection = await this.channelSelection(tenant, deliveryPolicy, channel);
        } catch (_) {
          outcome = { status: "RETRY_PENDING", responseCode: "DELIVERY_SELECTION_UNCONFIRMED" };
        }
        const provider = outcome ? undefined : this.providerPolicy({
          ...deliveryPolicy, providers: { [channel]: selection },
        }, channel);
        providerCode = provider?.code || current.channel;
        const adapter = provider && SERVICE[provider.service];
        if (!outcome && !adapter)
          outcome = {
            status: "RETRY_PENDING",
            responseCode: "PROVIDER_UNAVAILABLE",
          };
        else if (!outcome)
          outcome = await adapter.deliver({
            request,
            intent: current,
            policy: provider,
            deliverySelectionIsCurrent: async () => {
              try {
                const latestPolicy = CONFIG.get("communication", tenant) || {};
                const latestSelection = await this.channelSelection(tenant, latestPolicy, channel);
                return isDeepStrictEqual(provider, this.providerPolicy({
                  ...latestPolicy, providers: { [channel]: latestSelection },
                }, channel));
              } catch (_) {
                return false;
              }
            },
          });
      }
    } catch (error) {
      outcome = {
        status: current.channel === "IN_APP" ? "RETRY_PENDING" : "UNCERTAIN",
        responseCode: "DELIVERY_INTERRUPTED",
      };
    }
    if (
      ![
        "DELIVERED",
        "RETRY_PENDING",
        "FAILED",
        "UNCERTAIN",
        "SUPPRESSED",
        "UNCONFIGURED",
      ].includes(outcome.status)
    )
      outcome = {
        status: "UNCERTAIN",
        responseCode: "INVALID_PROVIDER_OUTCOME",
      };
    if (outcome.status === "RETRY_PENDING") {
      const retry = SERVICE.DefaultCommunicationCoreService.retry(current.attempt - 1, Date.now(), policy);
      outcome.status = retry.status;
      if (retry.nextAttemptAt) outcome.nextAttemptAt = retry.nextAttemptAt;
    }
    const evidence = SERVICE.DefaultCommunicationCoreService.outcome(
      current.code,
      providerCode,
      current.channel,
      current.attempt,
      outcome,
      { tenant: current.tenant, correlationId: current.correlationId },
    );
    await this.create("CommsDeliveryAttempt", request, {
      ...evidence,
      code: current.code + "_" + current.attempt,
      nextAttemptAt: outcome.nextAttemptAt,
    });
    return this.project(
      await this.update(request, current, {
        status: outcome.status,
        nextAttemptAt: outcome.nextAttemptAt || new Date(0),
        ...(outcome.providerReference
          ? { providerReference: outcome.providerReference }
          : {}),
      }),
    );
  },
  /** Uses the local owner service or verified HTTPS for the explicitly contributed domain owner. */
  moduleSourceEligibility: async function (request, owner, input) {
    const p = CONFIG.get('communication', input.tenant)?.sourceEligibilityTransport;
    const bytes = p?.validation?.responseBytes;
    const authority = owner?.targetAuthority;
    if (!owner || Object.keys(owner).sort().join(',') !== 'apiName,moduleName,serviceName,targetAuthority' ||
        owner.moduleName !== input.sourceModule || !/^[A-Za-z][A-Za-z0-9]*$/.test(owner.moduleName) ||
        !/^Default[A-Za-z0-9]+Service$/.test(owner.serviceName) ||
        !authority || typeof authority !== 'object' || Array.isArray(authority) || authority.publication !== 'OPERATIONAL' ||
        Object.keys(authority).some(key => !['publication', 'server', 'environment'].includes(key)) ||
        ['server', 'environment'].some(key => authority[key] !== undefined && (typeof authority[key] !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(authority[key]))) ||
        !/^\/internal\/[A-Za-z0-9/-]+$/.test(owner.apiName) || owner.apiName.includes('..') ||
        !p || !Number.isSafeInteger(p.validation?.minimum) || !Number.isSafeInteger(p.validation?.maximum) ||
        p.validation.minimum < 1 || p.validation.minimum > p.validation.maximum ||
        !Number.isSafeInteger(p.timeoutMs) || p.timeoutMs < p.validation.minimum || p.timeoutMs > p.validation.maximum ||
        !Number.isSafeInteger(bytes?.minimum) || !Number.isSafeInteger(bytes?.maximum) ||
        bytes.minimum < 1 || bytes.minimum > bytes.maximum ||
        !Number.isSafeInteger(p.maxResponseBytes) || p.maxResponseBytes < bytes.minimum || p.maxResponseBytes > bytes.maximum) throw new Error('COMMUNICATION_SOURCE_ELIGIBILITY_UNCONFIRMED');
    const { tenant, authData, ...body } = input;
    const call = { moduleName: owner.moduleName, serviceName: owner.serviceName, operationName: 'isDispatchEligible',
      targetAuthority: structuredClone(authority), tenant, request: { ...body, tenant, authData }, requireInternalAuth: true,
      methodName: 'POST', apiName: owner.apiName, requestBody: body, timeoutMs: p.timeoutMs,
      maxAttempts: 1, followRedirects: false, maxResponseBytes: p.maxResponseBytes,
      secureTransport: { required: true } };
    const response = await SERVICE.DefaultLoggerService.runSensitiveOperation(call, () => SERVICE.DefaultModuleService.invokeModule(call));
    const evidence = confirmedModuleResponsePayload(response, 5);
    if (!evidence || Array.isArray(evidence)) throw new Error('COMMUNICATION_SOURCE_ELIGIBILITY_UNCONFIRMED');
    return evidence;
  },
  /** Calls only a framework-contributed read-only owner using original frozen intent coordinates, never content or caller handlers. */
  sourceEligible: async function (request, intent, policy) {
    const ownerName = policy.dispatchEligibilityOwners?.[intent.sourceModule]?.[intent.sourceType];
    if (!intent.requiresSourceEligibility && ownerName === undefined) return true;
    if (intent.tenant !== request.tenant) throw new Error('COMMUNICATION_SOURCE_ELIGIBILITY_UNCONFIRMED');
    const input = { tenant: request.tenant,
      authData: structuredClone(request.authData), intentCode: intent.code, sourceModule: intent.sourceModule,
      sourceType: intent.sourceType, sourceCode: intent.sourceCode, recipientId: intent.recipientId,
      recipientAddressReference: intent.recipientAddressReference, purpose: intent.purpose, channel: intent.channel,
      idempotencyKey: intent.idempotencyKey, expiresAt: intent.expiresAt };
    let evidence;
    if (typeof ownerName === 'string') {
      if (!/^Default[A-Za-z0-9]+Service$/.test(ownerName) || typeof SERVICE[ownerName]?.isDispatchEligible !== 'function')
        throw new Error('COMMUNICATION_SOURCE_ELIGIBILITY_UNCONFIRMED');
      evidence = await SERVICE[ownerName].isDispatchEligible(input);
    } else {
      evidence = await this.moduleSourceEligibility(request, ownerName, input);
    }
    if (!evidence || typeof evidence.eligible !== 'boolean' || evidence.tenant !== intent.tenant ||
        evidence.sourceCode !== intent.sourceCode || evidence.recipientId !== intent.recipientId ||
        evidence.recipientAddressReference !== intent.recipientAddressReference)
      throw new Error('COMMUNICATION_SOURCE_ELIGIBILITY_UNCONFIRMED');
    return evidence.eligible;
  },
  /** Records an explicit operator decision on an uncertain send without silently retrying it. */
  resolveUncertain: async function (request, code, decision) {
    const current = await this.read(request, code);
    if (
      decision.confirmed !== true ||
      !["MARK_DELIVERED", "AUTHORIZE_RESEND", "CANCEL"].includes(
        decision.action,
      ) ||
      typeof decision.reason !== "string" ||
      !decision.reason.trim() ||
      decision.reason.length > 1000 ||
      !decision.operatorRef?.code
    )
      throw new Error("Explicit operator confirmation and reason are required");
    if (
      !current || (decision.sourceCode &&
      (current.sourceCode !== decision.sourceCode ||
        current.sourceModule !== decision.sourceModule))
    )
      throw new Error("Communication source mismatch");
    // Recover an acknowledged-or-lost original decision without granting another send.
    const original = (current.reconciliation || []).find(entry =>
      entry.intentRevision === decision.expectedRevision);
    if (original && Number.isSafeInteger(decision.expectedRevision) &&
      current.revision > decision.expectedRevision) {
      if (original.action !== decision.action || original.reason !== decision.reason.trim() ||
        ["module", "schema", "code"].some(key => original.operatorRef?.[key] !== decision.operatorRef?.[key]))
        throw new Error("Communication reconciliation command changed");
      return this.project(current);
    }
    if (current.status !== "UNCERTAIN" || current.revision !== decision.expectedRevision)
      throw new Error("Communication outcome changed; reload before reconciliation");
    const evidence = {
      action: decision.action,
      reason: decision.reason.trim(),
      operatorRef: decision.operatorRef,
      at: new Date().toISOString(),
      intentRevision: current.revision,
    };
    const history = (current.reconciliation || []).concat(evidence);
    if (history.length > 10)
      throw new Error("Communication reconciliation limit reached");
    if (decision.action === "AUTHORIZE_RESEND") {
      const policy = CONFIG.get("communication", this.context(request).tenant);
      const { maximumAttempts } = SERVICE.DefaultCommunicationCoreService.validateRetryPolicy(policy);
      if (current.attempt >= maximumAttempts) throw new Error("Delivery attempt budget is exhausted");
    }
    const status =
      decision.action === "MARK_DELIVERED"
        ? "DELIVERED"
        : decision.action === "CANCEL"
          ? "CANCELLED"
          : "RETRY_PENDING";
    return this.project(
      await this.update(request, current, {
        status,
        reconciliation: history,
        nextAttemptAt: new Date(0),
      }),
    );
  },
  /** Bounded retry reads only persisted state and refuses uncertain or exhausted external sends. */
  retry: async function (request, code) {
    const current = await this.read(request, code);
    if (
      !current ||
      !["ACCEPTED", "RETRY_PENDING", "DELIVERING"].includes(current.status)
    )
      throw new Error("Delivery needs operator review or is not retryable");
    return this.deliver(request, code);
  },
};
