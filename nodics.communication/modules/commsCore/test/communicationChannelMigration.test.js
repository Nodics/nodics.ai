/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";
/**
 * @module commsCore/test/communicationChannelMigration
 * @description Proves all current email/SMS adoption records select resources, source gating and legacy text
 *   use one renderer, and v001 business releases remain separate from documentation.
 * @layer test
 * @owner commsCore
 * @override Extend the commsCore test fixtures and expectations when this owner contract changes.
 */
const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const crypto = require("node:crypto");
const fs = require("node:fs");
const templates = require("../src/service/defaultCommunicationTemplateService");
const runtime = require("../src/service/defaultCommunicationRuntimeService");
const core = require("../src/service/defaultCommunicationCoreService");
const root = path.resolve(__dirname, "../../../..");
let policy, saved, modules;
beforeEach(() => {
  saved = {
    NODICS: global.NODICS,
    CONFIG: global.CONFIG,
    SERVICE: global.SERVICE,
  };
  modules = Object.fromEntries(
    [
      "commsCore",
      "contactSubmission",
      "customerFeedback",
      "customerReview",
      "testimonial",
    ].map((name) => [
      name,
      {
        name,
        path: path.join(
          root,
          name === "commsCore" ? "nodics.communication" : "nodics.engagement",
          "modules",
          name,
        ),
      },
    ]),
  );
  global.NODICS = {
    getIndexedModules: () => new Map(Object.entries(modules)),
    getRawModule: (name) => modules[name],
  };
  policy = structuredClone(require("../config/properties").communication);
  global.CONFIG = { get: () => policy };
  global.SERVICE = {
    DefaultCommunicationCoreService: core,
    DefaultCommunicationTemplateService: templates,
  };
});
afterEach(() => Object.assign(global, saved));
const manifest = require("../data/manifest.json");
const dataReleases = Object.values(manifest.sections).filter(
  (section) => section.kind === "DATA_RELEASE",
);
const templateReleases = [
  manifest.sections["runtime-defaults"],
  manifest.sections["sample-templates"],
];
assert.deepEqual(templateReleases.map(({ kind, dataType, sourceRoot }) => ({ kind, dataType, sourceRoot })), [
  { kind: "DATA_RELEASE", dataType: "core", sourceRoot: "core-v001" },
  { kind: "DATA_RELEASE", dataType: "sample", sourceRoot: "sample-v001" },
]);
test("permission catalogue is an independent Profile identity release, not a template adoption", () => {
  const section = manifest.sections.permissionCatalogue;
  assert.equal(section.kind, "DATA_RELEASE");
  assert.equal(section.dataType, "init");
  assert.equal(section.sourceRoot, "init-v001");
  assert.equal(section.destinationRole, "PLATFORM");
  assert.equal(section.selectionPolicy, "EXPLICIT");
  const headerFile = "init-v001/headers/identity/commsCorePermissionHeader.js";
  const dataFile = "init-v001/records/identity/commsCorePermissionData.js";
  assert.deepEqual(Object.keys(section.files).sort(), [headerFile, dataFile].sort());
  const header = require(path.join(__dirname, "../data", headerFile));
  assert.deepEqual(Object.keys(header), ["profile"]);
  assert.deepEqual(Object.keys(header.profile), ["commsCorePermission"]);
  const options = header.profile.commsCorePermission.options;
  assert.equal(options.schemaName, "permission");
  assert.equal(options.operation, "ensureReferenceAll");
  assert.equal(options.dataFilePrefix, "commsCorePermissionData");
  const records = Object.values(require(path.join(__dirname, "../data", dataFile)));
  assert.ok(records.length > 0);
  for (const record of records) {
    assert.equal(record.ownerModule, "commsCore");
    assert.match(record.code, /^communication\./);
    assert.equal(record.templateCode, undefined);
    assert.equal(record.resourceCode, undefined);
  }
  for (const templateRelease of templateReleases)
    assert.ok(Object.keys(templateRelease.files).every(file => !Object.hasOwn(section.files, file)));
});
for (const section of templateReleases) {
  const files = Object.keys(section.files).filter((name) =>
    name.endsWith("TemplateVersionData.js"),
  );
  assert.equal(files.length, 1, "Each business release must test its template versions");
  const records = require(path.join(__dirname, "../data", files[0]));
  const channelRecords = Object.values(records).filter((row) =>
    ["EMAIL", "SMS"].includes(row.channel),
  );
  assert.equal(channelRecords.length, section.dataType === "core" ? 2 : 4);
  for (const record of channelRecords) {
    test(
      "current release selects a complete optional resource: " + record.code,
      () => {
        assert.equal(record.subjectTemplate, undefined);
        assert.equal(record.bodyTemplate, undefined);
        assert.equal(record.resourceCode, record.templateCode);
        const command = {
          templateCode: record.templateCode,
          channel: record.channel,
          locale: record.locale,
        };
        assert.equal(
          templates.resolve(command, policy),
          undefined,
          "optional files cannot auto-activate",
        );
        policy.templateResources.selections[record.templateCode] = true;
        const template = templates.resolve(command, policy);
        assert.equal(template.version, record.version);
        assert.equal(template.resourceIdentity.checksum, record.checksum);
        const variables = Object.fromEntries(
          Object.keys(template.parameters).map((name) => [
            name,
            "FAKE <value>",
          ]),
        );
        const output = templates.render(template, variables, policy);
        assert.ok(!output.body.includes("{{"));
        if (record.channel === "EMAIL")
          assert.match(output.html, /&lt;value&gt;/);
        else assert.equal(output.html, undefined);
      },
    );
  }
}
test("published reference activation requires matching source, version and a complete resource", async () => {
  const parent =
    require("../data/sample-v001/records/communication/commsSampleTemplateData").record0;
  const version =
    require("../data/sample-v001/records/communication/commsSampleTemplateVersionData").record0;
  SERVICE.DefaultRuntimeReceiverApprovalService = require("./helpers/communicationReceiverFixture").receiver({ intentSources: ["contactSubmission", "customerReview"] });
  let stored,
    creates = 0;
  const owner = {
    ...runtime,
    read: async () => undefined,
    list: async (schema) =>
      schema === "CommsTemplate"
        ? [parent]
        : schema === "CommsTemplateVersion"
          ? [version]
          : [],
    create: async (schema, request, model) => {
      creates++;
      stored = model;
    },
    deliver: async () => ({ status: "ACCEPTED" }),
  };
  const command = {
    sourceModule: "contactSubmission",
    sourceType: "CONTACT",
    sourceCode: "C1",
    templateCode: parent.code,
    purpose: parent.purpose,
    channel: "EMAIL",
    locale: "en",
    recipientId: "C1",
    recipientAddressReference: "recipient@example.test",
    idempotencyKey: "C1",
    variables: { reference: "C1" },
  };
  await owner.request({ tenant: parent.tenant }, command);
  assert.match(stored.renderedContent.html, /C1/);
  assert.equal(stored.templateVersion, 2);
  assert.equal(creates, 1);
  await assert.rejects(
    owner.request(
      { tenant: parent.tenant },
      { ...command, sourceModule: "customerReview" },
    ),
    /unavailable/,
  );
  const wrongVersion = {
    ...owner,
    list: async (schema) =>
      schema === "CommsTemplate"
        ? [parent]
        : schema === "CommsTemplateVersion"
          ? [{ ...version, version: 99 }]
          : [],
  };
  await assert.rejects(
    wrongVersion.request({ tenant: parent.tenant }, command),
    /version identity is invalid/,
  );
  assert.equal(creates, 1);
});
test("legacy compatibility delegates to the effective renderer and never upgrades markup", () => {
  let calls = 0;
  SERVICE.DefaultCommunicationTemplateService = {
    ...templates,
    render: function (...args) {
      calls++;
      return templates.render.apply(this, args);
    },
  };
  const legacy = {
    declaredVariables: ["reference"],
    subjectTemplate: "Received {{reference}}",
    bodyTemplate: "{{reference}}",
  };
  assert.deepEqual(core.render(legacy, { reference: "<b>text</b>" }, policy), {
    subject: "Received <b>text</b>",
    body: "<b>text</b>",
  });
  assert.equal(calls, 1);
  assert.throws(
    () =>
      core.render(
        { ...legacy, bodyTemplate: "{{{reference}}}" },
        { reference: "x" },
        policy,
      ),
    /prohibited/,
  );
  assert.throws(
    () =>
      core.render(
        { ...legacy, htmlTemplate: "<b>{{reference}}</b>" },
        { reference: "x" },
        policy,
      ),
    /invalid/,
  );
});
test("published records cannot bypass source ownership or mix resource and inline content", async () => {
  const parent =
    require("../data/sample-v001/records/communication/commsSampleTemplateData").record0;
  const version =
    require("../data/sample-v001/records/communication/commsSampleTemplateVersionData").record0;
  SERVICE.DefaultRuntimeReceiverApprovalService = require("./helpers/communicationReceiverFixture").receiver({ intentSources: ["contactSubmission"] });
  const command = {
    sourceModule: "contactSubmission",
    sourceType: "CONTACT",
    sourceCode: "C1",
    templateCode: parent.code,
    purpose: parent.purpose,
    channel: "EMAIL",
    locale: "en",
    recipientId: "C1",
    recipientAddressReference: "fake@example.test",
    idempotencyKey: "C1",
    variables: { reference: "C1" },
  };
  for (const [selectedParent, selectedVersion] of [
    [{ ...parent, sourceModules: undefined }, version],
    [{ ...parent, tenant: "foreignTenant" }, version],
    [{ ...parent, code: "OTHER" }, version],
    [parent, { ...version, tenant: "foreignTenant" }],
    [parent, { ...version, templateCode: "OTHER" }],
    [parent, { ...version, locale: "fr" }],
    [parent, { ...version, channel: "SMS" }],
    [parent, { ...version, bodyTemplate: "inline" }],
    [parent, { ...version, resourceCode: "OTHER" }],
  ]) {
    const owner = {
      ...runtime,
      read: async () => undefined,
      list: async (schema) =>
        schema === "CommsTemplate"
          ? [selectedParent]
          : schema === "CommsTemplateVersion"
            ? [selectedVersion]
            : [],
      create: async () => assert.fail("invalid reference must not persist"),
    };
    await assert.rejects(
      owner.request({ tenant: parent.tenant }, command),
      /unavailable|inline presentation|identity is invalid/,
    );
  }
});
test("an active published reference selects only its own inactive source in a split runtime", async () => {
  const source = "contactSubmission";
  const parent = require("../data/sample-v001/records/communication/commsSampleTemplateData").record0;
  const version = require("../data/sample-v001/records/communication/commsSampleTemplateVersionData").record0;
  NODICS.getIndexedModules = () => new Map([["commsCore", modules.commsCore]]);
  SERVICE.DefaultRuntimeReceiverApprovalService = require("./helpers/communicationReceiverFixture").receiver({ intentSources: [source, "customerReview"] });
  policy.templateResources.modules = {};
  const command = {
    sourceModule: source, sourceType: "CONTACT", sourceCode: "CONTACT1",
    templateCode: parent.code, purpose: parent.purpose, channel: "EMAIL", locale: "en",
    recipientId: "CONTACT1", recipientAddressReference: "recipient@example.test",
    idempotencyKey: "CONTACT1", variables: { reference: "CONTACT1" },
  };
  let published = false, retired = false, persisted;
  const owner = {
    ...runtime,
    read: async () => undefined,
    list: async name => name === "CommsTemplate" ? [{ ...parent, ...(retired ? { status: "RETIRED" } : {}) }] :
      name === "CommsTemplateVersion" && published ? [version] : [],
    create: async (_name, _request, intent) => { persisted = intent; },
    deliver: async () => ({ status: "ACCEPTED" }),
  };
  await assert.rejects(owner.request({ tenant: parent.tenant }, command), /unavailable/);
  assert.equal(persisted, undefined);
  published = true;
  await owner.request({ tenant: parent.tenant }, command);
  assert.equal(persisted.renderedContent.templateIdentity.ownerModule, source);
  assert.equal(persisted.renderedContent.templateIdentity.checksum, version.checksum);
  assert.deepEqual(policy.templateResources.modules, {});
  policy.templateResources.modules[source] = true;
  policy.templateResources.selections[command.templateCode] = true;
  retired = true;
  persisted = undefined;
  await assert.rejects(owner.request({ tenant: parent.tenant }, command), /unavailable/);
  assert.equal(persisted, undefined, "A retired governed template never falls back to its configured resource");
  retired = false;
  policy.templateResources.modules[source] = false;
  await assert.rejects(owner.request({ tenant: parent.tenant }, command), /unavailable/);
});
test("current v001 business releases remain separate from documentation content packs", () => {
  for (const section of dataReleases) {
    assert.match(section.sourceRoot, /-v001$/);
    assert.ok(
      Object.keys(section.files).every((file) =>
        file.startsWith(section.sourceRoot + "/"),
      ),
    );
  }
  assert.equal(manifest.sections.documentation.kind, "CONTENT_PACK");
  assert.equal(manifest.sections.documentation.contentPath, "docs-v001");
  const documentation = manifest.sections.documentation;
  const contentFiles = Object.entries(documentation.generatedHashes);
  assert.ok(contentFiles.length > 0);
  const businessFiles = new Set(dataReleases.flatMap(section => Object.keys(section.files)));
  for (const [file, digest] of contentFiles) {
    assert.ok(file.startsWith(documentation.contentPath + "/"), file);
    assert.equal(businessFiles.has(file), false, file);
    const contents = fs.readFileSync(path.join(__dirname, "../data", file));
    assert.equal(crypto.createHash("sha256").update(contents).digest("hex"), digest, file);
  }
  assert.ok(
    fs.existsSync(
      path.join(
        __dirname,
        "../data/core-v001/records/communication/commsRuntimeDefaultTemplateVersionData.js",
      ),
    ),
  );
});
test("legacy parameter declarations and source sizes remain bounded", () => {
  for (const name of ["constructor", "__proto__", "lookup", "nested.value"]) {
    assert.throws(
      () =>
        core.render(
          { declaredVariables: [name], bodyTemplate: "text" },
          {},
          policy,
        ),
      /declaration is invalid/,
    );
  }
  assert.throws(
    () =>
      core.render(
        {
          declaredVariables: [],
          bodyTemplate: "x".repeat(policy.rendering.maximumRenderedBytes + 1),
        },
        {},
        policy,
      ),
    /exceeds limits/,
  );
});
