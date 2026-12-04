/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
/**
 * @module commsCore/test/telegramRuntimeConfiguration
 * @description Exercises delivery schema ownership and customization through real nConfig contribution
 *   resolution without runtime-role projection. Synthetic in-memory fixtures only.
 * @layer test
 * @owner commsCore
 * @override Extend the commsCore test fixtures and expectations when this owner contract changes.
 */
const assert = require("node:assert/strict");
const test = require("node:test");
const path = require("node:path");
const lodash = require("lodash");
const bindings = require("../../../../nodics.foundation/modules/nConfig/src/service/defaultConfigurationBindingService");
const initializer = require("../../../../nodics.foundation/modules/nConfig/src/service/DefaultFrameworkInitializerService");
const schemaOwner = require("../../../../nodics.foundation/modules/nSystem/src/service/config/defaultRuntimeConfigurationSchemaService");
const runtimeCredential = require("../../../../nodics.foundation/modules/nSystem/src/service/config/defaultRuntimeCredentialService");
const delivery = require("../src/service/defaultTelegramCommunicationProviderService");
const runtime = require("../src/service/defaultCommunicationRuntimeService");
const file = path.resolve(__dirname, "../config/properties.js");
const referencePath = [
  "communication",
  "providers",
  "TELEGRAM",
  "credentialReferences",
  "0",
];

/** Resolves one owner contribution and later application delta without starting a runtime. */
function compose(role, overlay = {}) {
  const framework = path.resolve(__dirname, "../../../..");
  const context = { environmentVariables: {}, roots: { framework, project: framework } };
  context.readModuleProperty = initializer.createModulePropertyReader(context);
  let properties = initializer.readPropertyContribution(file, {}, context);
  properties = bindings.merge(
    properties,
    bindings.resolve(overlay, properties, context),
  );
  return bindings.merge(properties, { runtimeRole: { code: role } });
}

function activateSchemaReaders(t, effective) {
  const prior = { CONFIG: global.CONFIG, SERVICE: global.SERVICE, _: global._ };
  t.after(() => Object.assign(global, prior));
  global.CONFIG = { get: (key) => effective[key] };
  global.SERVICE = {
    DefaultCommunicationRuntimeService: runtime,
    DefaultRuntimeCredentialService: runtimeCredential,
  };
  global._ = lodash;
}

test("Communication declares an inert delivery contract independently of the hosting runtime role", async (t) => {
  const engagement = compose("ENGAGEMENT");
  activateSchemaReaders(t, engagement);
  const schema = await schemaOwner.resolveSchema("telegramDelivery");
  assert.equal(schema.ownerModule, "commsCore");
  assert.equal(schema.fields[0].credentialReference, "telegram.bot.delivery");
  assert.equal(schema.fields[0].path, undefined);
  assert.deepEqual(schemaOwner.resolveFieldPath(schema.fields[0]), [
    "credentials",
    "telegram.bot.delivery",
    "value",
  ]);
  assert.deepEqual(engagement.communication.providers, {});
  assert.equal(
    runtime.providerPolicy(engagement.communication, "TELEGRAM"),
    undefined,
  );
  assert.equal(
    engagement.communication.providerTypes.TELEGRAM.credentialReferences,
    undefined,
  );
  assert.equal(engagement.credentials, undefined);
  assert.equal(engagement.runtimeConfigurationSecurity, undefined);
  assert.equal(
    compose("PLATFORM").runtimeConfigurationSchemas.telegramDelivery.ownerModule,
    "commsCore",
  );
});

test("delivery schema derives the sole admitted credential without a customer schema patch", async (t) => {
  const effective = compose("PROCESS");
  activateSchemaReaders(t, effective);
  for (const reference of ["first.application.bot", "second.application.bot"]) {
    const selected = { type: "TELEGRAM", credentialReferences: [reference] };
    effective.communication.providers = { TELEGRAM: selected };
    const { fields: [field], ownerModule } = await schemaOwner.resolveSchema("telegramDelivery");
    assert.equal(ownerModule, "commsCore");
    assert.equal(field.sensitive, true);
    assert.equal(field.required, true);
    assert.deepEqual(schemaOwner.resolveFieldPath(field), ["credentials", reference, "value"]);
    assert.deepEqual(runtime.providerPolicy(effective.communication, "TELEGRAM").credentialReferences, [reference]);
    assert.equal(selected.service, undefined);
    effective.credentials = { [reference]: { value: null } };
    effective.runtimeConfiguration = {};
    assert.equal((await schemaOwner.getEffectiveConfiguration({ schemaCode: "telegramDelivery" })).data.status, "UNCONFIGURED");
    assert.equal(delivery.configuredCredential(reference, {}), undefined);

    const synthetic = "123456:synthetic-test-only";
    effective.runtimeConfiguration = { credentials: { [reference]: { value: synthetic } } };
    assert.equal((await schemaOwner.getEffectiveConfiguration({ schemaCode: "telegramDelivery" })).data.status, "CONFIGURED");
    assert.equal(delivery.configuredCredential(reference, {}), synthetic);
    assert.equal(schemaOwner.getSecretPersistenceReadiness({ fields: [field] }).ready, false);
  }
});

test("multiple allowed delivery slots preserve the generic default and explicit owner overrides", async (t) => {
  const effective = compose("PROCESS", { communication: { providers: { TELEGRAM: {
    type: "TELEGRAM", credentialReferences: ["bot.first", "bot.second"],
  } } } });
  activateSchemaReaders(t, effective);
  const schema = await schemaOwner.resolveSchema("telegramDelivery");
  assert.equal(schema.fields[0].credentialReference, "telegram.bot.delivery");
  const definition = effective.runtimeConfigurationSchemas.telegramDelivery;
  const explicit = { ...definition, fields: [{ ...definition.fields[0], credentialReference: "bot.second" }] };
  const resolved = await schemaOwner.resolveSchemaCredentials("telegramDelivery", explicit);
  assert.equal(resolved.fields[0].credentialReference, "bot.second");
});

test("effective delivery status masks a sole-slot launch credential in the default tenant", async (t) => {
  const reference = "fixture.bot";
  const effective = compose("PROCESS", {
    defaultTenant: "tenant-a",
    communication: { providers: { TELEGRAM: { credentialReferences: [reference] } } },
  });
  activateSchemaReaders(t, effective);
  const { name } = effective.communication.telegramDelivery.launchCredential;
  const original = process.env[name];
  t.after(() => {
    if (original === undefined) delete process.env[name];
    else process.env[name] = original;
  });
  const synthetic = "123456:synthetic-launch-fixture";
  process.env[name] = synthetic;
  const status = await schemaOwner.getEffectiveConfiguration({ schemaCode: "telegramDelivery", tenant: "tenant-a" });
  assert.equal(status.data.status, "CONFIGURED");
  assert.equal(status.data.values.botToken.sensitive, true);
  assert.equal(JSON.stringify(status).includes(synthetic), false);
  assert.equal(effective.runtimeConfiguration, undefined);
  const other = await schemaOwner.getEffectiveConfiguration({ schemaCode: "telegramDelivery", tenant: "tenant-b" });
  assert.equal(other.data.status, "UNCONFIGURED");
  effective.communication.providers.TELEGRAM.credentialReferences.push("other.bot");
  const multiple = await schemaOwner.getEffectiveConfiguration({ schemaCode: "telegramDelivery", tenant: "tenant-a" });
  assert.equal(multiple.data.status, "UNCONFIGURED");
});

test("a binding with no selected credential fails resolution rather than inventing one", () => {
  assert.throws(
    () =>
      compose("ENGAGEMENT", {
        runtimeConfigurationSchemas: {
          telegramDelivery: { fields: [{
            credentialReference: { $config: "ref", path: referencePath },
          }] },
        },
      }),
    /Configuration reference is unavailable/,
  );
});
