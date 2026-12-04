/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const runtime = require("../src/service/defaultCommunicationRuntimeService");
const defaults = require("../config/properties").communication;

/**
 * @module commsCore/test/communicationProviderOwnership
 * @description Proves inert adapter defaults and explicit deployment selection.
 * @layer test
 * @owner commsCore
 * @override Extend the commsCore test fixtures and expectations when this owner contract changes.
 */
test("provider types do not select or credential a provider", () => {
  assert.deepEqual(defaults.providers, {});
  assert.equal(runtime.providerPolicy(defaults, "TELEGRAM"), undefined);
  assert.equal(defaults.providerTypes.TELEGRAM.credentialReferences, undefined);
});

test("independent customers inherit mechanics and replace credential scopes explicitly", () => {
  const inherited = runtime.providerPolicy({ ...defaults, providers: { TELEGRAM: { type: 'TELEGRAM', credentialReferences: ['partner.bot'] } } }, 'TELEGRAM');
  assert.equal(inherited.service, 'DefaultTelegramCommunicationProviderService');
  assert.equal(inherited.timeoutMilliseconds, 10000);
  assert.deepEqual(inherited.credentialReferences, ['partner.bot']);
  const selected = { type: "TELEGRAM", credentialReferences: ["partner.bot"], timeoutMilliseconds: 3000 };
  const result = runtime.providerPolicy({ ...defaults, providers: { TELEGRAM: selected } }, "TELEGRAM");
  assert.equal(result.service, "DefaultTelegramCommunicationProviderService");
  assert.equal(result.timeoutMilliseconds, 3000);
  assert.deepEqual(result.credentialReferences, ["partner.bot"]);
  assert.equal(selected.service, undefined);
  const legacy = { code: "custom", service: "PartnerProvider" };
  assert.equal(runtime.providerPolicy({ providers: { SMS: legacy } }, "SMS"), legacy);
});

test("invalid types and credential-bearing defaults cannot silently become providers", () => {
  assert.throws(() => runtime.providerPolicy({ ...defaults, providers: { TELEGRAM: { type: "absent" } } }, "TELEGRAM"), /TYPE_INVALID/);
  assert.throws(() => runtime.providerPolicy({
    providerTypes: { injected: { service: "Provider", credentialReferences: ["forbidden"] } },
    providers: { TELEGRAM: { type: "injected" } },
  }, "TELEGRAM"), /TYPE_INVALID/);
});

test('delivery bounds and retry plans reuse their owner defaults and reject invalid selections before contact', async () => {
  const core = require("../src/service/defaultCommunicationCoreService");
  const telegram = require("../src/service/defaultTelegramCommunicationProviderService");
  assert.equal(core.retry(0, 0, {}).nextAttemptAt.getTime(), defaults.baseRetryMilliseconds);
  const selected = { maximumAttempts: 3, baseRetryMilliseconds: 40, maximumRetryMilliseconds: 55 };
  assert.equal(core.retry(1, 0, selected).nextAttemptAt.getTime(), 55);
  assert.equal(core.retry(2, 0, selected).status, "DEAD_LETTER");
  for (const key of Object.keys(selected)) assert.throws(() => core.retry(0, 0, { ...selected, [key]: 0 }), /policy is invalid/);
  const result = await telegram.deliver({ request: {}, intent: {}, policy: { timeoutMilliseconds: -1 } },
    () => assert.fail("invalid selected timeout must stop delivery"));
  assert.deepEqual(result, { status: "UNCONFIGURED", responseCode: "TELEGRAM_CONFIGURATION_REQUIRED" });
});

test('SMTP and SMS use the implementing adapter deadline unless the selected channel overrides it', t => {
  const prior = global.CONFIG;
  t.after(() => { if (prior === undefined) delete global.CONFIG; else global.CONFIG = prior; });
  for (const [channel, type, owner, adapter] of [
    ['EMAIL', 'SMTP', 'smtpCommsProvider', 'defaultSmtpCommunicationProviderService'],
    ['SMS', 'SMS_SANDBOX', 'smsCommsProvider', 'defaultSmsCommunicationProviderService']
  ]) {
    const declared = require('../../' + owner + '/config/properties');
    const service = require('../../' + owner + '/src/service/' + adapter);
    global.CONFIG = { get: key => key === owner ? { timeoutMilliseconds: 7234 } : undefined };
    const selected = { providerTypes: declared.communication.providerTypes, providers: { [channel]: { type } } };
    assert.equal(service.runtimePolicy(runtime.providerPolicy(selected, channel)).timeoutMilliseconds, 7234);
    selected.providers[channel].timeoutMilliseconds = 8145;
    assert.equal(service.runtimePolicy(runtime.providerPolicy(selected, channel)).timeoutMilliseconds, 8145);
  }
});
