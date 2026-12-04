/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
"use strict";

/**
 * @module commerce/test/versionedPublicationSource
 * @description Exercises inherited Staged source qualification with isolated storage.
 * @layer test
 * @owner commerce
 * @override Place a project-specific fixture in the project test tree and import it from the tests that require it.
 */
const assert = require("node:assert/strict");
const load = file => require("../../../nodics.foundation/modules/" + file);

module.exports = async function verifyDerivedPublicationSource(t, fixture, request, moduleName) {
  const before = { CONFIG: global.CONFIG, NODICS: global.NODICS, SERVICE: global.SERVICE, UTILS: global.UTILS };
  t.after(() => Object.assign(global, before));
  const category = moduleName + "PublicationAuthoring";
  const exposure = { default: { enabled: true }, categories: {} };
  const role = { publication: "STAGED" };
  const settings = { ...fixture.source.publicationSettings(request.tenant), sourceVersioningQualified: null };
  fixture.source.publicationSettings = () => settings;
  global.CONFIG = { get: (key, tenant) => key === "apiExposure" ? exposure : key === "runtimeRole" ? role : before.CONFIG?.get?.(key, tenant) };
  global.UTILS = { ...before.UTILS, createModelName: name => name };
  let local = true, installed = true, inspecting;
  const models = Object.fromEntries(Object.keys(fixture.sources).map(schema => [schema, {
    tenant: request.tenant, moduleName, schemaName: schema, primaryKey: "code", versioned: true,
    rawSchema: { versionedReadMode: "CURRENT" },
    getCurrentVersionItems() {}, getItems() {}, saveVersionedItems() {}, updateVersionedItems() {},
  }]));
  global.NODICS = { ...before.NODICS, getModels: (owner, tenant) => owner === moduleName && tenant === request.tenant ? models : {} };
  global.SERVICE = { ...before.SERVICE,
    DefaultModuleService: { isLocalModuleActive: owner => owner === moduleName && local },
    DefaultRequestHandlerPipelineService: load("nRouter/src/service/request/defaultRequestHandlerPipelineService"),
    DefaultPublicationSourceReadinessService: load("nPublish/src/service/defaultPublicationSourceReadinessService"),
    DefaultModelsGetInitializerService: {
      ...load("nDatabase/database/src/service/procs/get/defaultModelsGetInitializerService"),
      ...load("nService/vService/src/service/procs/get/defaultModelsGetInitializerService"),
    },
    DefaultModelSaveInitializerService: load("nService/vService/src/service/procs/save/defaultModelSaveInitializerService"),
    DefaultModelsUpdateInitializerService: load("nService/vService/src/service/procs/update/defaultModelsUpdateInitializerService"),
    DefaultDatabaseModelHandlerService: { inspectIndexes: async model => {
      assert.equal(model, models[model.schemaName]);
      inspecting?.();
      return { versioned: true, recordCount: 1, missingVersionCount: installed ? 0 : 1,
        indexes: [{ name: "keyVersion", key: { code: 1, versionId: 1 }, unique: true }] };
    } },
  };
  await assert.rejects(fixture.release(), /immutable source is not qualified/);
  const receiver = exposure.categories[category] = { receiverSelectable: true };
  await assert.rejects(fixture.release(), /immutable source is not qualified/);
  receiver.receiverSelected = true;
  local = false;
  await assert.rejects(fixture.release(), /immutable source is not qualified/);
  local = true;
  role.publication = "OPERATIONAL";
  await assert.rejects(fixture.release(), /immutable source is not qualified/);
  role.publication = "STAGED";
  receiver.enabled = false;
  await assert.rejects(fixture.release(), /immutable source is not qualified/);
  delete receiver.enabled;
  settings.sourceVersioningQualified = false;
  await assert.rejects(fixture.release(), /immutable source is not qualified/);
  settings.sourceVersioningQualified = null;
  installed = false;
  await assert.rejects(fixture.release(), /installed versioning is unconfirmed/);
  installed = true;
  inspecting = () => { receiver.enabled = false; };
  await assert.rejects(fixture.release(), /immutable source is not qualified/);
  inspecting = undefined;
  delete receiver.enabled;
  assert.equal(fixture.sourceStore.release.rows.size, 0);
  const release = await fixture.release();
  global.NODICS.getModels = () => assert.fail("Retained replay must not depend on the current writer");
  const retained = await fixture.source.getVersion({ ...fixture.input, domain: moduleName, sourceVersion: release.code }, request);
  assert.deepEqual(retained, release);
};
