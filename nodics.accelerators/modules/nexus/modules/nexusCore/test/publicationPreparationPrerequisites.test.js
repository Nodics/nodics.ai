/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nexusCore/test/publicationPreparationPrerequisites
 * @description Protects explicit Media approval prerequisites without selecting grants or Commerce domains.
 * @layer test
 * @owner nexusCore
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require("node:assert/strict");
const { test } = require("node:test");
const path = require("node:path");
const fs = require("node:fs");
const properties = require("../config/properties");
test("Nexus declares only its actual Media workflow before content preparation", (t) => {
  const steps =
    properties.backofficeApplicationInitialization.profiles.nexus.dataPackages
      .value;
  assert.deepEqual(
    steps
      .filter((step) => step.useOwnerRelease === true)
      .map((step) => step.code),
    ["media:mediaPublicationWorkflow"],
  );
  assert.equal(steps[0].code, "media:mediaPublicationWorkflow");
  assert.equal(steps[0].useOwnerRelease, true);
  assert.ok(steps.filter(step => step.targetRuntimeRole === "WCMS_STAGED")
    .every(step => !Object.hasOwn(step, "targetServer")));
  assert.equal(Object.hasOwn(steps[0], "targetServer"), false);
  assert.equal(Object.hasOwn(steps[0], "targetRuntimeRole"), false);
  const ownerRoot = path.resolve(
    __dirname,
    "../../../../../../nodics.wcms/modules/media",
  );
  const manifest = JSON.parse(
    fs.readFileSync(path.join(ownerRoot, "data/manifest.json"), "utf8"),
  );
  const declared = require(path.join(ownerRoot, "config/properties")).backofficeApplicationInitialization
    .preparationReleases.media[steps[0].code];
  assert.equal(Object.hasOwn(declared, "dataType"), false);
  const importRoot = path.resolve(__dirname, "../../../../../../nodics.foundation/modules/nData/nImport/import");
  const importer = Object.create(require(path.join(importRoot, "src/service/release/defaultDataReleaseService")));
  importer.configuration = () => require(path.join(importRoot, "config/properties")).data.dataReleases;
  const original = Object.getOwnPropertyDescriptor(global, "NODICS");
  t.after(() => {
    if (original) Object.defineProperty(global, "NODICS", original);
    else delete global.NODICS;
  });
  global.NODICS = {
    getRawModule: (name) => name === "media" ? { name, path: ownerRoot, metaData: require(path.join(ownerRoot, "package.json")) } : undefined,
  };
  assert.deepEqual(importer.preparationReleaseMetadata(steps[0].code), {
    dataType: "init",
    destinationRole: "PROCESS",
  });
  assert.equal(declared.required, true);
  assert.equal(declared.trigger, "USER");
  const release = manifest.sections.mediaPublicationWorkflow;
  assert.equal(manifest.module, "media");
  assert.equal(release.destinationRole, "PROCESS");
  assert.equal(release.selectionPolicy, "EXPLICIT");
  assert.equal(release.installer, "PROCESS_DEFINITION");
  assert(
    Object.keys(release.files).every(
      (file) =>
        file.includes("/records/process/") &&
        !/grant|permission|accessGroup/i.test(file),
    ),
  );
});
