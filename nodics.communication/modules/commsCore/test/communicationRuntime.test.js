/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module commsCore/test/communicationRuntime
 * @description Proves durable idempotency, competing claims, source isolation, suppression and safe Telegram
 *   uncertainty.
 * @layer test
 * @owner commsCore
 * @override Extend the commsCore test fixtures and expectations when this owner contract changes.
 */
const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const runtime = require("../src/service/defaultCommunicationRuntimeService"),
  core = require("../src/service/defaultCommunicationCoreService"),
  telegram = require("../src/service/defaultTelegramCommunicationProviderService"),
  runtimeCredential = require("../../../../nodics.foundation/modules/nSystem/src/service/config/defaultRuntimeCredentialService");
let db, policy, sends;
const request = {
  tenant: "t",
  authData: {
    tenant: "t",
    principalType: "service",
    entCode: "enterprise",
  },
};
const command = {
  sourceModule: "eWaste",
  sourceType: "wasteSubmission",
  sourceCode: "S1",
  templateCode: "outcome",
  recipientId: "CUSTOMER_CODE",
  recipientAddressReference: "LINK",
  purpose: "OUTCOME",
  channel: "IN_APP",
  locale: "en",
  idempotencyKey: "decision-1",
  variables: { comment: "Approved <b>literal</b>" },
};
beforeEach(() => {
  const privateEntries = new WeakSet();
  db = {};
  sends = 0;
  policy = {
    ...require("../config/properties").communication,
    templates: {
      outcome: {
        code: "outcome",
        version: 1,
        status: "ACTIVE",
        purpose: "OUTCOME",
        sourceModules: ["eWaste"],
        channels: ["IN_APP", "TELEGRAM"],
        declaredVariables: ["comment"],
        bodyTemplate: "{{comment}}",
      },
    },
    providers: { TELEGRAM: { service: "TelegramTest" } },
  };
  global.CONFIG = { get: () => policy };
  global.SERVICE = {
    DefaultRuntimeReceiverApprovalService: require("./helpers/communicationReceiverFixture").receiver({ intentSources: ["eWaste"] }),
    DefaultLoggerService: {
      runSensitiveOperation: async (request, operation) => {
        privateEntries.add(request);
        return operation();
      },
      assertSensitiveRequest: (request) =>
        assert(privateEntries.has(request)),
    },
    DefaultCommunicationCoreService: core,
    TelegramTest: {
      deliver: async () => {
        sends++;
        return { status: "DELIVERED", providerReference: "M1" };
      },
    },
  };
  for (const schema of [
    "CommsIntent",
    "CommsDeliveryAttempt",
    "CommsInboxMessage",
    "CommsSuppression",
    "CommsTemplate",
    "CommsTemplateVersion",
  ]) {
    db[schema] = new Map();
    SERVICE["Default" + schema + "Service"] = {
      get: async ({ tenant, query }) => ({
        code: "SUC_FIND_00000",
        result: [...db[schema].values()]
          .filter(
            (row) =>
              row.tenant === tenant &&
              Object.entries(query).every(
                ([key, val]) => row[key] === val,
              ),
          )
          .map((row) => structuredClone(row)),
      }),
      save: async ({ tenant, model, options }) => {
        if (schema === "CommsIntent") {
          assert.equal(model.revision, 0);
          assert.equal(options.upsert, false);
          assert.equal(options.insertOnly, undefined);
        } else {
          assert.equal(options.insertOnly, true);
        }
        const key = tenant + model.code;
        if (db[schema].has(key)) throw new Error("duplicate");
        db[schema].set(key, {
          ...structuredClone(model),
          tenant,
          revision: 1,
        });
        return {
          code: "SUC_SAVE_00000",
          result: structuredClone(db[schema].get(key)),
        };
      },
      update: async ({ tenant, query, model }) => {
        const row = db[schema].get(tenant + query.code);
        if (!row || row.revision !== query.revision)
          throw new Error("stale revision");
        Object.assign(row, structuredClone(model), {
          revision: row.revision + 1,
        });
        return { code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } };
      },
    };
  }
});
test("governed communication ingress denies revoked or changed receiver authority before persistence", async (t) => {
  const approval = require("../../../../nodics.foundation/modules/nAuth/src/service/identity/defaultRuntimeReceiverApprovalService");
  const rawSchema = require("../../commsSchema/src/schemas/schemas").commsSchema;
  const original = { NODICS: global.NODICS, CLASSES: global.CLASSES };
  t.after(() => Object.assign(global, original));
  global.CLASSES = { NodicsError: class extends Error {} };
  global.NODICS = { getModule: () => ({ rawSchema }), getEnvironmentName: () => "project",
    getSelectedEnvironmentName: () => "local", getServerName: () => "process" };
  CONFIG.get = name => name === "runtimeRole" ? { code: "PROCESS", publication: "OPERATIONAL" } : policy;
  let saved, revokeAfterOpen = false;
  SERVICE.DefaultModuleService = { isLocalModuleActive: name => name === "commsSchema" };
  SERVICE.DefaultIdentityGovernanceService = { getSystemAuthData: () => ({ isSystem: true }) };
  SERVICE.DefaultRuntimeReceiverApprovalService = approval;
  SERVICE.DefaultCommsSchemaRuntimeReceiverApprovalService = { async get(input) {
    approval.guardRead(input);
    const result = saved ? [structuredClone(saved)] : [];
    if (revokeAfterOpen) {
      revokeAfterOpen = false;
      saved.status = "REVOKED";
      saved.active = false;
      saved.revokedBy = "operator";
      saved.revocationSource = saved.adoptionSource;
    }
    return { code: "SUC_FIND_00000", count: result.length, result };
  } };
  const { code, receiver, scopeCode } = approval.scope("t", "commsSchema", "intentSources");
  const adoptionSource = { moduleName: "reference", releaseCode: "reference:processCommunicationApprovals",
    version: "0.0.1", checksum: "a".repeat(64) };
  saved = { code, tenant: "t", receiver, scopeCode, entries: ["eWaste"], digest: approval.digest(["eWaste"]),
    status: "APPROVED", active: true, adoptedBy: "operator", adoptionSource };
  revokeAfterOpen = true;
  await assert.rejects(runtime.request(request, { ...command, channel: "TELEGRAM" }), /ERR_AUTH_00003/);
  await assert.rejects(runtime.request(request, { ...command, channel: "TELEGRAM" }), /ERR_AUTH_00003/);
  assert.equal(db.CommsIntent.size, 0);
  assert.equal(sends, 0);
});

test('read-only source eligibility suppresses withdrawn recipients without transport or rendering changes', async () => {
  policy.dispatchEligibilityOwners = { eWaste: { wasteSubmission: 'DefaultTestEligibilityService' } };
  SERVICE.DefaultTestEligibilityService = { isDispatchEligible: async r => {
    assert.equal(r.renderedContent, undefined);
    assert.equal(r.variables, undefined);
    return { ...r, eligible: false };
  } };
  const result = await runtime.request(request, { ...command, channel: 'TELEGRAM', requiresSourceEligibility: true });
  assert.equal(result.status, 'SUPPRESSED');
  assert.equal(sends, 0);
  assert.equal([...db.CommsIntent.values()][0].requiresSourceEligibility, true);
});

test('missing source owner is uncertainty before transport and retains the original accepted intent', async () => {
  await assert.rejects(runtime.request(request, { ...command, channel: 'TELEGRAM', requiresSourceEligibility: true }));
  assert.equal(sends, 0);
  const original = [...db.CommsIntent.values()][0];
  assert.equal(original.status, 'ACCEPTED');
  assert.equal(original.attempt, 0);
  await assert.rejects(runtime.request(request, { ...command, channel: 'TELEGRAM' }), /idempotency/);
});

test('recipient revoked after claim is suppressed at the final pre-send check', async () => {
  let reads = 0;
  policy.dispatchEligibilityOwners = { eWaste: { wasteSubmission: 'DefaultTestEligibilityService' } };
  SERVICE.DefaultTestEligibilityService = { isDispatchEligible: async r => ({ ...r, eligible: ++reads === 1 }) };
  const result = await runtime.request(request, { ...command, channel: 'TELEGRAM' });
  assert.equal(result.status, 'SUPPRESSED');
  assert.equal(reads, 2); assert.equal(sends, 0);
  assert.equal(db.CommsDeliveryAttempt.size, 1);
});

test('foreign eligibility evidence and unavailable source never authorize delivery', async () => {
  policy.dispatchEligibilityOwners = { eWaste: { wasteSubmission: 'DefaultTestEligibilityService' } };
  SERVICE.DefaultTestEligibilityService = { isDispatchEligible: async r => ({ ...r, tenant: 'foreign', eligible: true }) };
  await assert.rejects(runtime.request(request, { ...command, channel: 'TELEGRAM' }));
  assert.equal(sends, 0);
});

test('post-claim source timeout is retryable no-send, while provider uncertainty remains uncertain', async () => {
  let reads = 0;
  policy.dispatchEligibilityOwners = { eWaste: { wasteSubmission: 'DefaultTestEligibilityService' } };
  SERVICE.DefaultTestEligibilityService = { isDispatchEligible: async r => {
    if (++reads === 2) throw new Error('source unavailable');
    return { ...r, eligible: true };
  } };
  const result = await runtime.request(request, { ...command, channel: 'TELEGRAM' });
  assert.equal(result.status, 'RETRY_PENDING'); assert.equal(sends, 0);
  assert.equal([...db.CommsDeliveryAttempt.values()][0].responseCode, 'SOURCE_ELIGIBILITY_UNCONFIRMED');
});

test("Web inbox and rendered reviewer comment survive replay without duplicate records", async () => {
  const first = await runtime.request(request, command),
    again = await runtime.request(request, command);
  assert.equal(first.status, "DELIVERED");
  assert.equal(first.intentCode, again.intentCode);
  assert.equal(db.CommsInboxMessage.size, 1);
  assert.equal(
    [...db.CommsInboxMessage.values()][0].body,
    command.variables.comment,
  );
  assert.equal(db.CommsDeliveryAttempt.size, 1);
});
test("changed command under same key is rejected; another tenant stays isolated", async () => {
  await runtime.request(request, command);
  await assert.rejects(
    runtime.request(request, { ...command, recipientId: "OTHER" }),
    /idempotency conflict/,
  );
  const other = await runtime.request(
    { tenant: "other", authData: { tenant: "other" } },
    command,
  );
  assert.equal(other.status, "DELIVERED");
  assert.equal(db.CommsInboxMessage.size, 2);
});

test("resource rendering is frozen for retries and replay survives resource removal", async () => {
  const templates = require("../src/service/defaultCommunicationTemplateService");
  const path = require("node:path");
  const profile = {
    name: "profile",
    path: path.resolve(
      __dirname,
      "../../../../nodics.platform/modules/profile",
    ),
  };
  const previous = global.NODICS;
  global.NODICS = {
    getIndexedModules: () => new Map([["profile", profile]]),
    getRawModule: () => profile,
  };
  try {
    SERVICE.DefaultRuntimeReceiverApprovalService = require("./helpers/communicationReceiverFixture").receiver({ intentSources: ["profile"] });
    policy.providers.EMAIL = { service: "EmailFixture" };
    SERVICE.DefaultCommunicationTemplateService = templates;
    const contents = [];
    SERVICE.EmailFixture = {
      deliver: async ({ intent }) => {
        contents.push(structuredClone(intent.renderedContent));
        return {
          status: contents.length === 1 ? "RETRY_PENDING" : "DELIVERED",
        };
      },
    };
    const email = {
      ...command,
      sourceModule: "profile",
      channel: "EMAIL",
      templateCode: "profile.employee.emailVerification",
      purpose: "EMPLOYEE_EMAIL_VERIFICATION",
      expiresAt: "2099-01-01T00:00:00Z",
      variables: {
        verificationCode: "123456",
        expiresAt: "2099-01-01T00:00:00Z",
      },
    };
    const result = await runtime.request(request, email);
    assert.equal(result.status, "RETRY_PENDING");
    assert.match(contents[0].html, /123456/);
    assert.match(contents[0].body, /01 Jan 2099, 00:00:00 UTC/);
    assert.equal(email.variables.expiresAt, email.expiresAt);
    assert.equal(
      db.CommsIntent.get("t" + result.intentCode).expiresAt,
      email.expiresAt,
    );
    assert.equal(
      db.CommsIntent.get("t" + result.intentCode).variablesHash,
      core.hash(email.variables),
    );
    policy.rendering = {
      ...policy.rendering,
      dateTime: { locale: "en-GB", timeZone: "Asia/Dubai" },
    };
    assert.match(contents[0].templateIdentity.checksum, /^[a-f0-9]{64}$/);
    SERVICE.DefaultCommunicationTemplateService = {
      resolve: () => {
        throw new Error("Resource removed");
      },
    };
    assert.equal(
      (await runtime.request(request, email)).intentCode,
      result.intentCode,
    );
    db.CommsIntent.get("t" + result.intentCode).nextAttemptAt = new Date(
      0,
    );
    assert.equal(
      (await runtime.retry(request, result.intentCode)).status,
      "DELIVERED",
    );
    assert.deepEqual(contents[1], contents[0]);
    assert.equal(JSON.stringify(result).includes("123456"), false);
  } finally {
    global.NODICS = previous;
  }
});
test("competing Telegram claims invoke the provider once", async () => {
  const results = await Promise.allSettled([
    runtime.request(request, { ...command, channel: "TELEGRAM" }),
    runtime.request(request, { ...command, channel: "TELEGRAM" }),
  ]);
  assert(results.some((r) => r.status === "fulfilled"));
  assert.equal(sends, 1);
  assert.equal(db.CommsIntent.size, 1);
});

test("SMS resource flows through durable claims, sandbox text transport and replay without resending", async () => {
  const path = require("node:path");
  const sms = require("../../smsCommsProvider/src/service/defaultSmsCommunicationProviderService");
  const templates = require("../src/service/defaultCommunicationTemplateService");
  const module = {
    name: "commsCore",
    path: path.resolve(__dirname, ".."),
  };
  const previous = global.NODICS;
  global.NODICS = {
    getIndexedModules: () => new Map([["commsCore", module]]),
    getRawModule: () => module,
  };
  try {
    SERVICE.DefaultRuntimeReceiverApprovalService = require("./helpers/communicationReceiverFixture").receiver({ intentSources: ["commsCore"] });
    policy.templateResources = structuredClone(policy.templateResources);
    policy.templateResources.selections.COMMUNICATION_RUNTIME_NOTICE = true;
    policy.providers.SMS = {
      service: "DefaultSmsCommunicationProviderService",
      enabled: true,
      sandboxOnly: true,
      liveQualified: false,
      endpoint: "https://sandbox.invalid",
      credentialReference: "fixture-secret",
      senderReference: "fixture-sender",
      sandboxTransportService: "SmsFixture",
    };
    SERVICE.DefaultCommunicationTemplateService = templates;
    SERVICE.DefaultSmsCommunicationProviderService = sms;
    let sent;
    SERVICE.SmsFixture = {
      resolveCredential: async () => "fixture-only",
      send: async (value) => {
        sends++;
        sent = value;
        return { reference: "fixture-accepted" };
      },
    };
    const message = {
      ...command,
      channel: "SMS",
      sourceModule: "commsCore",
      templateCode: "COMMUNICATION_RUNTIME_NOTICE",
      purpose: "TRANSACTIONAL",
      variables: { reference: "N1", message: "Fixture SMS only" },
    };
    const result = await runtime.request(request, message);
    assert.equal(result.status, "DELIVERED");
    assert.equal(sends, 1);
    assert.deepEqual(sent.rendered, { body: "Fixture SMS only\n" });
    assert.ok(
      [...db.CommsIntent.values()][0].renderedContent.templateIdentity,
    );
    assert.equal(
      (await runtime.request(request, message)).intentCode,
      result.intentCode,
    );
    assert.equal(sends, 1);
    SERVICE.SmsFixture.send = async () => {
      sends++;
      throw new Error("private network detail");
    };
    const uncertain = await runtime.request(request, {
      ...message,
      idempotencyKey: "another",
    });
    assert.equal(uncertain.status, "UNCERTAIN");
    await assert.rejects(
      runtime.retry(request, uncertain.intentCode),
      /operator review/,
    );
    assert.equal(sends, 2);
  } finally {
    global.NODICS = previous;
  }
});
test("explicit local delivery binds evidence to the frozen intent and preserves settled replay", async () => {
  const local = require("../../localCommsProvider/src/service/defaultLocalCommunicationProviderService");
  policy.providers.EMAIL = { code: "local", service: "DefaultLocalCommunicationProviderService" };
  policy.templates.outcome.channels.push("EMAIL");
  SERVICE.DefaultLocalCommunicationProviderService = local;
  const message = { ...command, channel: "EMAIL" };
  const first = await runtime.request(request, message);
  const other = await runtime.request(request, { ...message, idempotencyKey: "decision-2" });
  const secondTenant = { tenant: "another", authData: { ...request.authData, tenant: "another" } };
  const otherTenant = await runtime.request(secondTenant, message);
  const rows = [...db.CommsIntent.values()];
  assert.equal(rows.length, 3);
  assert(rows.every(row => row.status === "DELIVERED"));
  assert.equal(new Set(rows.map(row => row.providerReference)).size, 3);
  for (const [index, result] of [first, other, otherTenant].entries()) {
    const reference = await local.deliver({ intentCode: result.intentCode, idempotencyKey: rows[index].idempotencyKey });
    assert.equal(rows[index].providerReference, reference.providerReference);
  }
  assert.deepEqual(await runtime.request(request, message), first);
  assert.equal(db.CommsDeliveryAttempt.size, 3);
  await assert.rejects(local.deliver({ intent: {} }), /COMMUNICATION_LOCAL_INTENT_REQUIRED/);
});

test("uncertain Telegram send cannot be retried blindly", async () => {
  SERVICE.TelegramTest.deliver = async () => {
    sends++;
    return { status: "UNCERTAIN", responseCode: "TIMEOUT" };
  };
  const result = await runtime.request(request, {
    ...command,
    channel: "TELEGRAM",
  });
  assert.equal(result.status, "UNCERTAIN");
  await assert.rejects(
    runtime.retry(request, result.intentCode),
    /operator review/,
  );
  assert.equal(sends, 1);
  assert.equal(
    [...db.CommsDeliveryAttempt.values()][0].status,
    "UNCERTAIN",
  );
});
test("expired external claims become uncertain without a new provider call", async () => {
  const result = await runtime.request(request, {
    ...command,
    channel: "TELEGRAM",
  });
  const row = db.CommsIntent.get("t" + result.intentCode);
  row.status = "DELIVERING";
  row.leaseExpiresAt = new Date(0);
  assert.equal(
    (await runtime.deliver(request, row.code)).status,
    "UNCERTAIN",
  );
  assert.equal(sends, 1);
});
test("known failed sends persist bounded retry and obey its earliest time", async () => {
  SERVICE.TelegramTest.deliver = async () => {
    sends++;
    return { status: "RETRY_PENDING" };
  };
  const first = await runtime.request(request, {
    ...command,
    channel: "TELEGRAM",
  });
  assert.equal(first.status, "RETRY_PENDING");
  await runtime.retry(request, first.intentCode);
  assert.equal(sends, 1);
  db.CommsIntent.get("t" + first.intentCode).nextAttemptAt = new Date(0);
  await runtime.retry(request, first.intentCode);
  assert.equal(sends, 2);
  assert.equal(db.CommsDeliveryAttempt.size, 2);
});
test("suppression prevents initial and pending delivery; future suppression does not apply early", async () => {
  db.CommsSuppression.set("x", {
    code: "x",
    tenant: "t",
    recipientId: command.recipientId,
    purpose: command.purpose,
    channel: "IN_APP",
    activeFrom: new Date(0),
  });
  assert.equal(
    (await runtime.request(request, command)).status,
    "SUPPRESSED",
  );
  assert.equal(db.CommsInboxMessage.size, 0);
  db.CommsSuppression.get("x").activeFrom = new Date(Date.now() + 60000);
  assert.equal(
    (
      await runtime.request(request, {
        ...command,
        idempotencyKey: "later",
      })
    ).status,
    "DELIVERED",
  );
});
test("undeclared variables, invalid channels and unauthorized sources do not persist intents", async () => {
  await assert.rejects(
    runtime.request(request, { ...command, sourceModule: "evil" }),
  );
  await assert.rejects(
    runtime.request(request, { ...command, variables: { secret: "no" } }),
  );
  await assert.rejects(
    runtime.request(request, { ...command, channel: "EMAIL" }),
  );
  assert.equal(db.CommsIntent.size, 0);
});
test("Telegram uses verified destination and plain text, handles accepted, rejected and uncertain transport", async () => {
  delete process.env.COMMS_TEST_TOKEN;
  SERVICE.DefaultModuleService = {
    invokeModule: async () => ({
      data: {
        allowed: true,
        provider: "TELEGRAM",
        subject: "42",
        applicationSubject: "123",
        credentialReference: "telegram.bot.circa",
      },
    }),
  };
  const args = {
    request,
    intent: { ...command, tenant: request.tenant, channel: "TELEGRAM", status: "DELIVERING",
      leaseExpiresAt: new Date(Date.now() + 60000), renderedContent: { body: "<b>literal</b>" } },
    policy: {
      credentialReferences: ["telegram.bot.circa"],
      credentials: {
        "telegram.bot.circa": { value: "123:source-placeholder" },
      },
    },
  };
  CONFIG.get = (key, tenant) =>
    key === "runtimeConfiguration" && tenant === request.tenant
      ? {
          credentials: {
            "telegram.bot.circa": { value: "123:runtime-placeholder" },
          },
        }
      : key === "communication"
        ? policy
        : undefined;
  const success = await telegram.deliver(args, async (url, options) => {
    assert.equal(
      url,
      "https://api.telegram.org/bot123:runtime-placeholder/sendMessage",
    );
    assert.equal(options.redirect, "error");
    const body = JSON.parse(options.body);
    assert.equal(body.chat_id, "42");
    assert.equal(body.parse_mode, undefined);
    assert.equal(body.text, "<b>literal</b>");
    return { json: async () => ({ ok: true, result: { message_id: 4 } }) };
  });
  assert.equal(success.status, "DELIVERED");
  const destination = SERVICE.DefaultModuleService.invokeModule;
  let transportCalls = 0;
  const verified = (await destination()).data;
  for (const reply of [
    { code: "ERR_PROFILE", data: verified },
    { result: verified, data: verified },
    { data: { acknowledged: false, result: verified } },
    { data: { ...verified, failed: true } },
  ]) {
    SERVICE.DefaultModuleService.invokeModule = async input => {
      assert.equal(input.header["X-Enterprise-Code"], "enterprise");
      return reply;
    };
    assert.deepEqual(await telegram.deliver(args, async () => { transportCalls++; }), {
      status: "RETRY_PENDING", responseCode: "DESTINATION_RESOLUTION_FAILED",
    });
  }
  SERVICE.DefaultModuleService.invokeModule = async () => ({ data: { allowed: false } });
  assert.deepEqual(await telegram.deliver(args, async () => { transportCalls++; }), {
    status: "SUPPRESSED", responseCode: "DESTINATION_UNAVAILABLE",
  });
  for (const context of [{ tenant: request.tenant }, { ...request, entCode: "other" }]) {
    assert.equal((await telegram.deliver({ ...args, request: context },
      async () => { transportCalls++; })).responseCode, "TELEGRAM_DELIVERY_CONTEXT_INVALID");
  }
  SERVICE.DefaultModuleService.invokeModule = async () => {
    throw new Error("private destination lookup failure");
  };
  assert.deepEqual(await telegram.deliver(args, async () => { transportCalls++; }), {
    status: "RETRY_PENDING",
    responseCode: "DESTINATION_RESOLUTION_FAILED",
  });
  assert.equal(transportCalls, 0);
  SERVICE.DefaultModuleService.invokeModule = destination;
  assert.deepEqual(await telegram.deliver({
    ...args, deliverySelectionIsCurrent: async () => false,
  }, async () => { transportCalls++; }), {
    status: "RETRY_PENDING",
    responseCode: "DELIVERY_SELECTION_UNCONFIRMED",
  });
  assert.equal(transportCalls, 0);
  assert.deepEqual(await telegram.deliver({...args, deliverySelectionIsCurrent: async () => { throw new Error("private"); }},
    async () => { transportCalls++; }), {status: "RETRY_PENDING", responseCode: "DELIVERY_SELECTION_UNCONFIRMED"});
  assert.deepEqual(await telegram.deliver({...args, deliverySelectionIsCurrent: async () => {
    args.intent.expiresAt = new Date(0); return true;
  }}, async () => { transportCalls++; }), {status: "SUPPRESSED", responseCode: "TELEGRAM_DELIVERY_EXPIRED"});
  delete args.intent.expiresAt;
  assert.deepEqual(await telegram.deliver({...args, deliverySelectionIsCurrent: async () => {
    args.intent.leaseExpiresAt = new Date(0); return true;
  }}, async () => { transportCalls++; }), {status: "FAILED", responseCode: "TELEGRAM_DELIVERY_CONTEXT_INVALID"});
  args.intent.leaseExpiresAt = new Date(Date.now() + 60000);
  let destinationReads = 0;
  SERVICE.DefaultModuleService.invokeModule = async () => { destinationReads++; return destination(); };
  for (const change of [{tenant: "foreign"}, {status: "CANCELLED"}, {channel: "IN_APP"}]) {
    const result = await telegram.deliver({...args, intent: {...args.intent, ...change}}, async () => { transportCalls++; });
    assert.deepEqual(result, {status: "FAILED", responseCode: "TELEGRAM_DELIVERY_CONTEXT_INVALID"});
  }
  assert.equal(destinationReads, 0);
  assert.equal(transportCalls, 0);
  for (const acknowledgement of [null, true, false, 0, 42, "accepted", [], {},
    {ok: true, result: {message_id: "unconfirmed"}}, {ok: true, result: {message_id: -2}}]) {
    let attempts = 0;
    const outcome = await telegram.deliver(args, async () => {
      attempts++;
      return { json: async () => acknowledgement };
    });
    assert.equal(attempts, 1);
    assert.deepEqual(outcome, {
      status: "UNCERTAIN",
      responseCode: "TELEGRAM_UNCERTAIN",
    });
  }
  assert.equal(
    (
      await telegram.deliver(args, async () => {
        throw new Error("network");
      })
    ).status,
    "UNCERTAIN",
  );
  assert.equal(
    (
      await telegram.deliver(args, async () => ({
        json: async () => ({ ok: false, error_code: 429 }),
      }))
    ).status,
    "RETRY_PENDING",
  );
  CONFIG.get = (key) => (key === "communication" ? policy : undefined);
  const unconfigured = await telegram.deliver(
    { ...args, policy: { credentialReferences: ["telegram.bot.circa"] } },
    async () => {
      throw new Error("must not send without configured credentials");
    },
  );
  assert.equal(unconfigured.status, "UNCONFIGURED");
  assert.equal(
    unconfigured.responseCode,
    "TELEGRAM_CONFIGURATION_REQUIRED",
  );
  delete process.env.COMMS_TEST_TOKEN;
});
test("Telegram launch input is limited to one admitted slot in the default tenant", async (testContext) => {
  const reference = "telegram.bot.circa";
  const definition = { name: "NODICS_TEST_TELEGRAM_BOT_TOKEN", type: "string", fallback: null };
  const previous = process.env[definition.name];
  process.env[definition.name] = "123:fixture-launch";
  testContext.after(() => {
    if (previous === undefined) delete process.env[definition.name];
    else process.env[definition.name] = previous;
  });
  SERVICE.DefaultRuntimeCredentialService = runtimeCredential;
  SERVICE.DefaultCommunicationRuntimeService = runtime;
  SERVICE.DefaultModuleService = {
    invokeModule: async () => ({ data: {
      allowed: true, provider: "TELEGRAM", subject: "42", applicationSubject: "123",
      credentialReference: reference,
    } }),
  };
  CONFIG.get = (key) => {
    if (key === "defaultTenant") return request.tenant;
    if (key === "communication") return {
      telegramDelivery: { launchCredential: definition },
      providers: { TELEGRAM: { credentialReferences: [reference] } },
    };
    return undefined;
  };
  const intent = { ...command, renderedContent: { body: "Ready" } };
  const deliver = (tenant, references, transport) => telegram.deliver({
    request: { ...request, tenant, authData: { ...request.authData, tenant } },
    intent: {...intent, tenant, channel: "TELEGRAM", status: "DELIVERING", leaseExpiresAt: new Date(Date.now()+60000)},
    policy: { credentialReferences: references },
  }, transport);
  const accepted = await deliver(request.tenant, [reference], async (url) => {
    assert.equal(url, "https://api.telegram.org/bot123:fixture-launch/sendMessage");
    return { json: async () => ({ ok: true, result: { message_id: 1 } }) };
  });
  assert.equal(accepted.status, "DELIVERED");
  let attempts = 0;
  const transport = async () => { attempts++; };
  assert.equal((await deliver("another-tenant", [reference], transport)).status, "UNCONFIGURED");
  assert.equal((await deliver(request.tenant, ["telegram.bot.another"], transport)).status, "UNCONFIGURED");
  assert.equal((await deliver(request.tenant, [reference, "telegram.bot.another"], transport)).status, "UNCONFIGURED");
  assert.equal(attempts, 0);
});
test("uncertain delivery needs a current revision, explicit decision and reason; resolution never sends", async () => {
  SERVICE.TelegramTest.deliver = async () => {
    sends++;
    return { status: "UNCERTAIN" };
  };
  const intent = await runtime.request(request, {
    ...command,
    channel: "TELEGRAM",
  });
  const decision = {
    expectedRevision: intent.revision,
    confirmed: true,
    action: "AUTHORIZE_RESEND",
    reason: "Checked chat; delivery could not be confirmed",
    operatorRef: {
      module: "profile",
      schema: "employee",
      code: "approver",
    },
    sourceModule: "eWaste",
    sourceCode: "S1",
  };
  await assert.rejects(
    runtime.resolveUncertain(request, intent.intentCode, {
      ...decision,
      confirmed: false,
    }),
  );
  await assert.rejects(
    runtime.resolveUncertain(request, intent.intentCode, {
      ...decision,
      expectedRevision: 999,
    }),
  );
  await assert.rejects(
    runtime.resolveUncertain(request, intent.intentCode, {
      ...decision,
      sourceCode: "OTHER",
    }),
  );
  const resolved = await runtime.resolveUncertain(
    request,
    intent.intentCode,
    decision,
  );
  assert.equal(resolved.status, "RETRY_PENDING");
  assert.equal(sends, 1);
  assert.equal(
    (await runtime.read(request, intent.intentCode)).reconciliation.length,
    1,
  );
  assert.deepEqual(await runtime.resolveUncertain(request, intent.intentCode, decision), resolved);
  for (const changed of [{ reason: "Changed reason" }, { action: "MARK_DELIVERED" },
    { operatorRef: { ...decision.operatorRef, code: "other" } }]) {
    await assert.rejects(runtime.resolveUncertain(request, intent.intentCode, { ...decision, ...changed }));
  }
  SERVICE.TelegramTest.deliver = async () => {
    sends++;
    return { status: "DELIVERED" };
  };
  await runtime.retry(request, intent.intentCode);
  assert.equal(sends, 2);
  assert.equal((await runtime.resolveUncertain(request, intent.intentCode, decision)).status, "DELIVERED");
  assert.equal((await runtime.read(request, intent.intentCode)).reconciliation.length, 1);
  assert.equal(sends, 2);
});
test("optional terminal fields remain valid typed values for Mongo validators", async () => {
  const result = await runtime.request(request, command);
  const record = await runtime.read(request, result.intentCode);
  assert.equal(record.status, "DELIVERED");
  assert.notEqual(record.nextAttemptAt, null);
  assert.notEqual(record.providerReference, null);
});

test("a failed canonical read cannot be interpreted as an absent delivery intent", async () => {
  SERVICE.DefaultCommsIntentService.get = async () => ({
    code: "ERR_STORAGE",
    result: [],
  });
  await assert.rejects(
    runtime.request(request, { ...command, channel: "TELEGRAM" }),
  );
  assert.equal(sends, 0);
  assert.equal(db.CommsIntent.size, 0);
});

test("zero-match claim acknowledgement never permits external delivery", async () => {
  const originalCreate = runtime.create;
  const owner = {
    ...runtime,
    create: async function (schema, context, model) {
      await originalCreate.call(this, schema, context, model);
      if (schema === "CommsIntent")
        SERVICE.DefaultCommsIntentService.update = async () => ({
          code: "SUC_STORAGE",
          result: { matchedCount: 0 },
        });
    },
  };
  await assert.rejects(
    owner.request(request, { ...command, channel: "TELEGRAM" }),
  );
  assert.equal(sends, 0);
});

test("a competing writer's identical claimed state is not proof that this dispatcher won", async () => {
  SERVICE.DefaultCommsIntentService.update = async ({
    tenant,
    query,
    model,
  }) => {
    const row = db.CommsIntent.get(tenant + query.code);
    const revision = row.revision + 1;
    Object.assign(row, structuredClone(model), {
      revision,
      lastMutationId: "another-writer",
    });
    return { code: "SUC_STORAGE", result: { matchedCount: 0 } };
  };
  await assert.rejects(
    runtime.request(request, { ...command, channel: "TELEGRAM" }),
  );
  assert.equal(sends, 0);
});

test("an explicit failed update does not authorize a send after a possibly committed claim", async () => {
  const update = SERVICE.DefaultCommsIntentService.update;
  SERVICE.DefaultCommsIntentService.update = async (command) => {
    await update(command);
    return { code: "ERR_STORAGE", result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } };
  };
  await assert.rejects(
    runtime.request(request, { ...command, channel: "TELEGRAM" }),
  );
  assert.equal(sends, 0);
});

test("sender context cannot disagree with authenticated tenant", async () => {
  await assert.rejects(
    runtime.request(
      { ...request, tenant: "other" },
      { ...command, channel: "TELEGRAM" },
    ),
  );
  assert.equal(sends, 0);
});

test("unconfigured delivery outcomes are representable by the existing intent and attempt schemas", () => {
  const schema =
    require("../../commsSchema/src/schemas/schemas").commsSchema;
  assert(
    schema.commsIntent.definition.status.enum.includes("UNCONFIGURED"),
  );
  assert(
    schema.commsDeliveryAttempt.definition.status.enum.includes(
      "UNCONFIGURED",
    ),
  );
});

test("new intents use only the authenticated tenant's channel policy and preserve its historical replay", async () => {
  const observed = [];
  const tenantPolicy = structuredClone(policy);
  global.CONFIG.get = (name, tenant) => {
    if (name !== "communication") return undefined;
    observed.push(tenant);
    return tenant === request.tenant ? tenantPolicy : { ...policy, allowedChannels: [] };
  };
  const initial = await runtime.request(request, command);
  assert.equal(initial.status, "DELIVERED");
  assert.ok(observed.every(tenant => tenant === request.tenant));
  tenantPolicy.allowedChannels = [];
  assert.equal((await runtime.request(request, command)).code, initial.code);
  await assert.rejects(runtime.request(request, {...command, idempotencyKey:"declined-channel"}), /channel is not allowed/);
  tenantPolicy.allowedChannels = "IN_APP";
  await assert.rejects(runtime.request(request, {...command, idempotencyKey:"invalid-channel"}), /channel is not allowed/);
  assert.equal(db.CommsInboxMessage.size, 1);
  assert.equal(sends, 0);
});

test("read scope and original insert identity are verified by the Communication runtime", async () => {
  const repository = SERVICE.DefaultCommsIntentService;
  const source = { code: "intent", recipientId: "person", tenant: request.tenant };
  for (const patch of [{ code: "SUC_SAVE_00000" }, { failed: true }, { totalCount: 3 }]) {
    repository.get = async () => ({ code: "SUC_FIND_00000", count: 1, result: [source], ...patch });
    await assert.rejects(() => runtime.list("CommsIntent", request, { code: "intent" }, 1));
  }
  for (const field of ["code", "tenant", "recipientId"]) {
    repository.get = async () => ({ code: "SUC_FIND_00000", result: [{ ...source, [field]: "foreign" }] });
    await assert.rejects(() => runtime.list("CommsIntent", request, { code: { $in: ["intent"] }, recipientId: "person" }, 2));
  }
  repository.save = async input => {
    assert.equal(input.options.insertOnly, undefined);
    return { code: "SUC_SAVE_00000", result: { ...input.model, tenant: "foreign" } };
  };
  await assert.rejects(() => runtime.create("CommsIntent", request, source), /initial revision zero/);
  await assert.rejects(() => runtime.create("CommsIntent", request, { ...source, revision: 0 }), /write could not be confirmed/);
});

test("a new purpose-specific suppression after claim prevents transport", async () => {
  let reads = 0;
  policy.dispatchEligibilityOwners = { eWaste: { wasteSubmission: "DefaultTestEligibilityService" } };
  SERVICE.DefaultTestEligibilityService = { isDispatchEligible: async input => {
    if (++reads === 2) db.CommsSuppression.set("late", {
      code: "late",
      tenant: request.tenant, recipientId: command.recipientId,
      purpose: command.purpose, channel: "TELEGRAM", activeFrom: new Date(0),
    });
    return { ...input, eligible: true };
  } };
  const result = await runtime.request(request, { ...command, channel: "TELEGRAM" });
  assert.equal(result.status, "SUPPRESSED");
  assert.equal(sends, 0);
  assert.equal(db.CommsDeliveryAttempt.size, 1);
});

test("missing provider response records uncertainty without blind retry", async () => {
  SERVICE.TelegramTest.deliver = async () => { sends++; };
  const result = await runtime.request(request, { ...command, channel: "TELEGRAM" });
  assert.equal(result.status, "UNCERTAIN");
  await assert.rejects(runtime.retry(request, result.intentCode), /operator review/);
  assert.equal(sends, 1);
  assert.equal(db.CommsDeliveryAttempt.size, 1);
});

test("unconfirmed suppression history never opens a delivery channel", async () => {
  const row = { tenant: request.tenant, recipientId: command.recipientId, purpose: command.purpose,
    channel: command.channel, code: "optout" };
  db.CommsSuppression.set(row.code, { ...row, activeUntil: "unconfirmed" });
  assert.equal((await runtime.request(request, command)).status, "SUPPRESSED");
  SERVICE.DefaultCommsSuppressionService.get = async () => ({
    code: "SUC_FIND_00000", result: [row], total: 2,
  });
  await assert.rejects(runtime.request(request, { ...command, idempotencyKey: "truncated" }));
  assert.equal(db.CommsInboxMessage.size, 0);
});

test("malformed retry, expiry or lease evidence never starts transport", async () => {
  const result = await runtime.request(request, {...command, channel: "TELEGRAM"});
  const row = db.CommsIntent.get("t" + result.intentCode);
  const original = {...row};
  for (const field of ["nextAttemptAt", "expiresAt", "leaseExpiresAt"]) {
    Object.assign(row, original, {status: field === "leaseExpiresAt" ? "DELIVERING" : "RETRY_PENDING",
      nextAttemptAt: new Date(0), expiresAt: new Date(Date.now()+60000), [field]: "unknown"});
    await assert.rejects(runtime.retry(request, row.code), /UNCONFIRMED/);
  }
  assert.equal(sends, 1);
});

test("exact inbox replay wakes a due retry only through fresh eligibility and one inbox identity", async () => {
  policy.dispatchEligibilityOwners = { eWaste: { wasteSubmission: "DefaultTestEligibilityService" } };
  let eligible = true;
  SERVICE.DefaultTestEligibilityService = { isDispatchEligible: async r => ({...r, eligible}) };
  const first = await runtime.request(request, command);
  const row = db.CommsIntent.get("t" + first.intentCode);
  Object.assign(row, {status: "RETRY_PENDING", nextAttemptAt: new Date(Date.now()+60000)});
  assert.equal((await runtime.request(request, command)).status, "RETRY_PENDING");
  row.nextAttemptAt = new Date(0);
  await assert.rejects(runtime.request(request, {...command, recipientId: "other"}), /conflict/);
  assert.equal((await runtime.request(request, command)).status, first.status);
  assert.equal(db.CommsInboxMessage.size, 1);
  const pending = db.CommsIntent.get("t" + first.intentCode);
  Object.assign(pending, {status: "RETRY_PENDING", nextAttemptAt: new Date(0), attempt: 1});
  eligible = false;
  assert.equal((await runtime.request(request, command)).status, "SUPPRESSED");
  assert.equal(sends, 0);
});

test("delivery status reports conflicts without leaking bindings or bypassing dispatch decisions", () => {
  const original = { type: "TELEGRAM", credentialReference: "approvedSlot" };
  SERVICE.DefaultTelegramCommunicationProviderService = telegram;
  const status = (provider, setting) => runtime.deliveryStatus("t",
    { ...policy, providers: { TELEGRAM: provider } }, "TELEGRAM", original, setting);
  const selected = { type: "TELEGRAM", credentialReferences: ["approvedSlot"] };
  assert.deepEqual(status(selected), { inherited: false, transport: "SELECTED" });
  for (const conflict of [
    { ...selected, credentialReferences: ["different"] },
    { ...selected, credentialReferences: ["approvedSlot", "second"] },
    { ...selected, sandboxOnly: true },
    { type: "OTHER" },
  ]) {
    assert.deepEqual(status(conflict), { inherited: false, transport: "UNAVAILABLE" });
    assert.throws(() => runtime.resolveChannelSelection("t", conflict, "TELEGRAM", original),
      /COMMUNICATION_DELIVERY_SELECTION_INVALID/);
  }
  assert.deepEqual(status(selected, { enabled: false, reference: "approvedSlot" }),
    { inherited: false, transport: "DISABLED" });
  assert.deepEqual(status({ ...selected, enabled: false }), { inherited: false, transport: "DISABLED" });
  delete SERVICE.DefaultTelegramCommunicationProviderService;
  assert.deepEqual(status(selected), { inherited: false, transport: "UNAVAILABLE" });
  assert.equal(sends, 0);
});
