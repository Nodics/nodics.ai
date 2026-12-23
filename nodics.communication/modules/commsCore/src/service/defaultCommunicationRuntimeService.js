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

const settingReads = new WeakSet();

module.exports = {
  /** Read this domain's participation flag after the consumer has verified its original route or delivery context. */
  ownerSetting: async function (scope, owner) {
      const authority = SERVICE.DefaultRuntimeReceiverApprovalService;
      const { tenant, receiver, scopeCode } = scope;
      const model = SERVICE.DefaultCommsSchemaOperationControlService;
      if (!model || receiver.moduleName !== owner) authority.fail();
      const target = scopeCode;
      const code = 'operation-' + authority.digest([scope.code, target]);
      const input = { tenant, authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
          query: { code }, options: { recursive: false, skipItemCache: true }, searchOptions: { pageNumber: 1, pageSize: 2 } };
      let response;
      settingReads.add(input);
      try { response = await model.get(input); } finally { settingReads.delete(input); }
      if (!isCompleteGeneratedFind(response, 1) || response.count !== response.result.length || Object.hasOwn(response, 'data') ||
          authority.scope(tenant, owner, scopeCode).code !== scope.code) authority.fail();
      const [record] = response.result;
      if (!record) return;
      if (record.code !== code || record.active !== true || !Number.isSafeInteger(record.revision) || record.revision < 1 ||
          typeof record.enabled !== 'boolean' || (record.tenant !== undefined && record.tenant !== tenant) ||
          !isDeepStrictEqual(record.subject, { receiver, scopeCode, target }) ||
          typeof record.reason !== 'string' || !record.reason.trim() || typeof record.changedBy !== 'string' || !record.changedBy)
          authority.fail();
      return { enabled: record.enabled, reference: record.selection };
  },

    /** The only readers are this private projection and the signed administrator's existing guarded service. */
    guardSettingRead: function (input) {
        return settingReads.has(input) || SERVICE.DefaultRuntimeReceiverApprovalService.guardRead(input);
    },
  /** Offer only deployed Operational senders with an owner template or dispatch contract. */
  senderOptions: function (request, scope) {
    const policy = CONFIG.get("communication", request.tenant);
    const templates = SERVICE.DefaultCommunicationTemplateService;
    const candidates = new Set();
    for (const row of SERVICE.DefaultDeploymentModuleOwnershipService.runtimeTopology()) {
      if (row.projectCode !== NODICS.getEnvironmentName() || row.environmentCode !== NODICS.getSelectedEnvironmentName() ||
          row.runtimeRole?.publication !== "OPERATIONAL" || !row.remoteModuleGrants?.includes("commsApi")) continue;
      for (const name of row.modules) {
        if (row.remoteModules.includes(name)) continue;
        if (scope === "verificationSources") {
          if (name === "profile") candidates.add(name);
        } else if (scope === "intentSources") {
          const layer = NODICS.getRawModule(name);
          if (policy?.templateResources?.modules?.[name] === false) continue;
          if (Object.hasOwn(policy?.dispatchEligibilityOwners || {}, name) ||
              policy?.templateResources?.modules?.[name] === true ||
              (layer?.metaData?.nodics?.kind === "capability" && templates.localPath(layer, []))) candidates.add(name);
        }
      }
    }
    // Employee self-delivery reads the Staged owner with the employee bearer. No runtime grant follows.
    if (scope === "intentSources" && policy?.templateResources?.modules?.media !== false &&
        this.mediaNoticeReceiver() && templates.localPath(NODICS.getRawModule("media"), ["in_app","reference-rights"]))
      candidates.add("media");
    return [...candidates].sort();
  },
  /** Only a unique Staged Media owner within this deployment can supply a rights reminder. */
  mediaNoticeReceiver: function () {
    const rows = SERVICE.DefaultDeploymentModuleOwnershipService.runtimeTopology().filter(row =>
      row.projectCode === NODICS.getEnvironmentName() && row.environmentCode === NODICS.getSelectedEnvironmentName() &&
      row.runtimeRole?.publication === "STAGED" && row.modules.includes("media") && !row.remoteModules.includes("media"));
    return rows.length === 1 ? rows[0].serverCode : undefined;
  },
  /** The signed source and command permission are still required at invocation. */
  reviewSender: function (request, scope, name) {
    if (!this.senderOptions(request, scope).includes(name)) throw new Error("Communication source is unavailable");
    return { entry: name };
  },
  /** Opens one receiver scope. Its module selections never replace caller authentication. */
  sourceApproval: async function (request, sourceModule, scopeCode) {
    const fail = () => { throw new Error("Communication source is not configured"); };
    const authority = SERVICE.DefaultRuntimeReceiverApprovalService;
    if (!["intentSources", "verificationSources"].includes(scopeCode) || !authority?.open || !authority.assertCurrent) fail();
    const proof = await authority.open(request, "commsSchema", scopeCode);
    if (!Array.isArray(proof?.entries) || !proof.entries.every(source => typeof source === "string") ||
        !proof.entries.includes(sourceModule)) fail();
    return async () => {
      if (authority !== SERVICE.DefaultRuntimeReceiverApprovalService ||
          await authority.assertCurrent(proof, request, "commsSchema", scopeCode) !== true) fail();
    };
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
  /** A malformed historical decision must never be expanded by later selection. */
  validDelivery: function (channel, entry) {
    return channel === 'TELEGRAM'
      ? entry?.type === 'TELEGRAM' && Object.keys(entry).length === 2 &&
        typeof entry.credentialReference === 'string' && /^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(entry.credentialReference)
      : isDeepStrictEqual(entry, { type: 'SMTP', mode: 'SMTP', sandboxOnly: false });
  },

  /** Resolve one reviewed channel, preserving provider choices and explicit deployment denials. */
  manageParticipation: async function (request, owner, change) {
    const approval = SERVICE.DefaultRuntimeReceiverApprovalService;
    const operation = request.httpRequest?.params?.operation;
    if (owner !== 'commsSchema' || !['telegram', 'smtp'].includes(operation) ||
        CONFIG.get('runtimeRole')?.publication !== 'OPERATIONAL') approval.fail();
    const telegram = operation === 'telegram';
    const scope = telegram ? 'telegramOutboundDelivery' : 'employeeSmtpDelivery';
    let delivery;
    const result = await approval.manageSelection(request, change, owner, scope, 'communicationManagement', '*', async actor => {
      const prior = await approval.selectionDecision(request, owner, scope, scope);
      const [original] = prior.entries;
      if (prior.adopted && (prior.entries.length !== 1 || !this.validDelivery(telegram ? 'TELEGRAM' : 'EMAIL', original))) approval.fail();
      const policy = () => CONFIG.get('communication', request.tenant);
      const channel = telegram ? 'TELEGRAM' : 'EMAIL';
      const type = telegram ? 'TELEGRAM' : 'SMTP';
      const provider = policy()?.providers?.[channel];
      const references = provider?.credentialReferences;
      const suggestion = Array.isArray(references) && references.length === 1 ? references[0] : undefined;
      const eligible = reference => {
        const active = policy();
        if (!SERVICE[active?.providerTypes?.[type]?.service]) return false;
        try {
          // Evaluate the proposed binding with the same conflicts and provider limits as dispatch.
          return Boolean(this.resolveChannelSelection(request.tenant, active.providers?.[channel], channel,
            original, { enabled: true, reference }));
        } catch { return false; }
      };
      const enabled = prior.current.enabled ?? prior.adopted;
      const selection = telegram ? prior.current.selection ?? original?.credentialReference ??
        (eligible(suggestion) ? suggestion : undefined) : 'employeeMail';
      const setting = prior.current.revision ? { enabled, reference: prior.current.selection } : undefined;
      const canEnable = telegram && provider === undefined
        ? Boolean(SERVICE[policy()?.providerTypes?.[type]?.service]) : eligible(telegram ? suggestion : selection);
      return { current: prior.current, enabled, enterpriseCode: actor.entCode, selection,
        canChange: enabled || canEnable, accepts: eligible,
        verify: async () => {
          await prior.verify();
          if (change && request.httpRequest.body?.enabled && !eligible(request.httpRequest.body.selection)) approval.fail();
          delivery = this.deliveryStatus(request.tenant, policy(), channel, original, setting);
        } };
    });
    return { ...result, delivery };
  },

  /** Expose only selection state. Provider availability never attests credentials or a successful send. */
  deliveryStatus: function (tenant, policy, channel, original, setting) {
    const inherited = !setting && !original;
    let transport = 'UNAVAILABLE';
    try {
      const selected = this.resolveChannelSelection(tenant, policy?.providers?.[channel], channel, original, setting);
      if (selected === false || selected === null || selected?.enabled === false) transport = 'DISABLED';
      else if (!selected) transport = 'UNSELECTED';
      else {
        const provider = this.providerPolicy({ ...policy, providers: { [channel]: selected } }, channel);
        if (provider?.sandboxOnly === true || provider?.mode === 'SANDBOX') transport = 'SANDBOX';
        else if (SERVICE[provider?.service]) transport = 'SELECTED';
      }
    } catch {
      // A conflicting deployment prevents delivery. The operator may still withdraw its saved decision.
      transport = 'UNAVAILABLE';
    }
    return { inherited, transport };
  },

  /** Resolves exact transport selection independently of content, intent admission and credential values. */
  channelSelection: async function (tenant, policy, channel) {
    const selected = policy.providers?.[channel];
    const scopeCode = channel === "TELEGRAM" ? "telegramOutboundDelivery" :
      channel === "EMAIL" ? "employeeSmtpDelivery" : undefined;
    // A private Telegram or employee SMTP decision cannot replace another adaptor or upgrade a sandbox.
    if (!scopeCode) return selected;
    if (selected?.enabled === false) return false;
    if (selected === false || selected === null || typeof NODICS === "undefined" ||
        !NODICS.getModule?.("commsSchema")) return selected;

    const approval = SERVICE.DefaultRuntimeReceiverApprovalService;
    const scope = approval.scope(tenant, "commsSchema", scopeCode);
    const decision = await approval.read(scope);
    if (approval.scope(tenant, "commsSchema", scopeCode).code !== scope.code)
      throw new Error("COMMUNICATION_DELIVERY_SELECTION_INVALID");
    if (decision && (decision.status !== "APPROVED" || decision.entries.length !== 1))
      throw new Error("COMMUNICATION_DELIVERY_SELECTION_INVALID");
    const setting = await this.ownerSetting(scope, "commsSchema");
    if (!isDeepStrictEqual(decision, await approval.read(scope)) || setting?.enabled === false)
      throw new Error("COMMUNICATION_DELIVERY_SELECTION_INVALID");
    return this.resolveChannelSelection(tenant, selected, channel, decision?.entries[0], setting);
  },

  /** Resolve only verified owner values, identically for administration and dispatch. */
  resolveChannelSelection: function (tenant, selected, channel, original, setting) {
    const type = channel === "EMAIL" ? "SMTP" : "TELEGRAM";
    if (setting?.enabled === false || selected?.enabled === false || selected === false || selected === null) return false;
    if (!setting && !original) return selected;
    // Conflicting selections must never turn a sandbox into live delivery or silently switch providers.
    if (selected?.sandboxOnly === true || selected?.mode === "SANDBOX" ||
        (selected !== undefined && selected?.type !== type))
      throw new Error("COMMUNICATION_DELIVERY_SELECTION_INVALID");
    if (setting && original && !this.validDelivery(channel, original) ||
        setting && channel === 'EMAIL' && setting.reference !== 'employeeMail')
      throw new Error("COMMUNICATION_DELIVERY_SELECTION_INVALID");
    const entry = !setting ? original : channel === "TELEGRAM"
      ? { type: "TELEGRAM", credentialReference: setting.reference }
      : { type: "SMTP", mode: "SMTP", sandboxOnly: false };
    if (!this.validDelivery(channel, entry)) throw new Error("COMMUNICATION_DELIVERY_SELECTION_INVALID");
    if (channel === "TELEGRAM" && (!selected || (Array.isArray(selected.credentialReferences) &&
        selected.credentialReferences.length === 1 && selected.credentialReferences[0] === entry.credentialReference))) {
      return { ...selected, type: "TELEGRAM", credentialReferences: [entry.credentialReference] };
    }
    if (channel === "EMAIL") {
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
    if ((schema === "CommsSuppression" && (totals.some(total => total !== rows.length) ||
        (!totals.length && rows.length === limit))) ||
        rows.length > limit || (typeof query.code === "string" && !isCompleteGeneratedFind(response, 1)) ||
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
      await confirmAdmission();
      if (existing.commandHash !== commandHash)
        throw new Error("Communication idempotency conflict");
      // Only a committed owner replay can wake an inbox retry. External delivery requires separate recovery.
      if (existing.channel === "IN_APP" && command.channel === existing.channel &&
          existing.status === "RETRY_PENDING" && existing.requiresSourceEligibility === true &&
          command.requiresSourceEligibility === true && existing.nextAttemptAt &&
          new Date(existing.nextAttemptAt).getTime() <= Date.now()) return this.deliver(request, code);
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
        (reference.checksum && template.resourceIdentity?.checksum !== reference.checksum) ||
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
    await confirmAdmission();
    try {
      await this.create("CommsIntent", request, intent);
    } catch (error) {
      existing = await this.read(request, code);
      if (!existing) throw error;
      await confirmAdmission();
      if (existing.commandHash !== commandHash)
        throw new Error("Communication idempotency conflict");
      return this.project(existing);
    }
    await confirmAdmission();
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
    for (const field of ["nextAttemptAt", "expiresAt", "leaseExpiresAt"]) {
      const date = current[field];
      if (date === undefined && !(field === "leaseExpiresAt" && current.status === "DELIVERING")) continue;
      if ((!(date instanceof Date) && typeof date !== "string") || !Number.isFinite(new Date(date).getTime()))
        throw new Error("Communication delivery time is unconfirmed");
    }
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
    const suppressed = async () => {
      const rows = await this.list("CommsSuppression", request, {
        recipientId: current.recipientId,
        purpose: current.purpose,
        channel: current.channel,
      });
      return SERVICE.DefaultCommunicationCoreService.suppressed(current, rows);
    };
    if (await suppressed())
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
    // A failed check before transport is a known no-send. Never retry an ambiguous send here.
    const beforeSend = async () => {
      try {
        const latest = CONFIG.get("communication", request.tenant) || {};
        if (!await this.sourceEligible(request, current, latest))
          return { status: "SUPPRESSED", responseCode: "SOURCE_INELIGIBLE" };
        if (await suppressed())
          return { status: "SUPPRESSED", responseCode: "RECIPIENT_SUPPRESSED" };
        const now = Date.now();
        if (current.expiresAt && !(new Date(current.expiresAt).getTime() > now))
          return { status: "SUPPRESSED", responseCode: "INTENT_EXPIRED" };
        if (!(new Date(current.leaseExpiresAt).getTime() > now))
          return { status: "RETRY_PENDING", responseCode: "DELIVERY_LEASE_EXPIRED" };
      } catch (_) {
        return { status: "RETRY_PENDING", responseCode: "SOURCE_ELIGIBILITY_UNCONFIRMED" };
      }
    };
    try {
      if (current.channel === "IN_APP") {
        const inboxCode = "INBOX_" + current.code,
          found = (
            await this.list(
              "CommsInboxMessage",
              request,
              { code: inboxCode },
              1,
            )
          )[0];
        if (!found) outcome = await beforeSend();
        if (!found && !outcome) {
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
        outcome ??= { status: "DELIVERED", providerReference: inboxCode };
      } else {
        const { tenant, channel } = current;
        const deliveryPolicy = CONFIG.get("communication", tenant) || {};
        let selection;
        try {
          selection = await this.channelSelection(tenant, deliveryPolicy, channel);
        } catch (_) {
          outcome = { status: "RETRY_PENDING", responseCode: "DELIVERY_SELECTION_UNCONFIRMED" };
        }
        outcome ??= await beforeSend();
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
                return !await beforeSend() && isDeepStrictEqual(provider, this.providerPolicy({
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
      ].includes(outcome?.status)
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
