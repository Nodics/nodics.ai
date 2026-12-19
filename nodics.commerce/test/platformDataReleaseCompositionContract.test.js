/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

/**
 * @module nodics.commerce/test/platformDataReleaseCompositionContract
 * @description Verifies exact Platform source-catalogue selectors without activating Commerce capabilities.
 * @layer test
 * @owner nodics.commerce
 * @override Verify an additional owner recipe with the module property reader and nImport discovery.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const bindings = require("../../nodics.foundation/modules/nConfig/src/service/defaultConfigurationBindingService");
const fs = require('node:fs'), os = require('node:os');
const fixtureProject = fs.mkdtempSync(require('node:path').join(os.tmpdir(), 'nodics-group-defaults-'));
fs.writeFileSync(require('node:path').join(fixtureProject, 'package.json'), JSON.stringify({ name: 'independentReceiver', nodics: { kind: 'application' } }));
test.after(() => fs.rmSync(fixtureProject, { recursive: true, force: true }));
const context = { roots: { framework: require('node:path').resolve(__dirname, '../..'), project: fixtureProject } };
context.readModuleProperty = require('../../nodics.foundation/modules/nConfig/src/service/DefaultFrameworkInitializerService').createModulePropertyReader(context);
const properties = bindings.merge({}, bindings.resolve({ data: require("../config/properties").data }, {}, context));

const releases = [
  ["product", "accessGroups"],
  ["promotion", "accessGroups"],
  ["promotion", "permissionCatalogue"],
  ["order", "accessGroups"],
  ["inventory", "specialAccessRoles"],
  ["digitalCore", "permissionCatalogue"],
  ["digitalCore", "bundleParticipantPermissions"],
  ["digitalCore", "participantAccessGroups"],
];

test("Commerce exposes its exact selected identity and workflow release definitions", () => {
  const selected = properties.data.dataReleases.contributions;
  assert.equal(new Set(selected.map(item => item.moduleName)).size, selected.length);
  assert.equal(selected.reduce((sum, item) => sum + item.sections.length, 0), 38);
  for (const [moduleName, section] of releases) {
    assert(selected.find(item => item.moduleName === moduleName).sections.includes(section));
  }
  for (const owner of ['product', 'pricing', 'promotion', 'inventory', 'tax']) {
    const sections = selected.find(item => item.moduleName === owner).sections;
    assert(sections.includes(owner + 'PublicationWorkflow'));
    assert(sections.includes(owner + 'EmployeePublicationWorkflow'));
  }
  for (const [moduleName, sectionCode] of releases) {
    const modulePath =
      moduleName === "order"
        ? "../modules/checkout/modules/order"
        : moduleName === "digitalCore"
          ? "../modules/digitalCommerce/modules/digitalCore"
          : "../modules/baseCommerce/modules/" + moduleName;
    const section = require(modulePath + "/data/manifest.json").sections[
      sectionCode
    ];
    assert.equal(section.version, "0.0.0", moduleName);
    assert.equal(section.destinationRole, "PLATFORM", moduleName);
    assert.equal(section.selectionPolicy, "EXPLICIT", moduleName);
  }
});

// Exercise nImport discovery with Promotion inactive, matching the Waste detached-owner contract.
test("inactive Promotion exposes its catalogue through standard Platform discovery", t => {
  const path = require("node:path");
  const releaseService = require("../../nodics.foundation/modules/nData/nImport/import/src/service/release/defaultDataReleaseService");
  const previous = global.NODICS;
  t.after(() => { if (previous === undefined) delete global.NODICS; else global.NODICS = previous; });
  const owner = { name: "promotion", path: path.resolve(__dirname, "../modules/baseCommerce/modules/promotion") };
  global.NODICS = { getActiveModules: () => ["profile"], getRawModule: name => name === owner.name ? owner : undefined };
  const service = Object.create(releaseService);
  service.configuration = () => ({ contributions: properties.data.dataReleases.contributions });
  service.error = (code, message) => Object.assign(new Error(message), { code });
  const release = service.discoverManifestRelease({ moduleName: owner.name, sectionCode: "permissionCatalogue" }, "init");
  assert.equal(release.version, "0.0.0");
  assert.equal(release.sourceRoot, "init-v001");
  assert.equal(release.destinationRole, "PLATFORM");
  assert.equal(release.selectionPolicy, "EXPLICIT");
  assert.notEqual(service.discoveryOwners("init").find(item => item.moduleName === owner.name).active, true);
  assert.throws(() => service.discoverManifestRelease({ moduleName: owner.name, sectionCode: "acquisitionRefreshSchedule" }, "init"), /not selected/);
});


test("inactive Digital exposes its reminder permission catalogue on Platform", t => {
  const path = require("node:path");
  const releaseService = require("../../nodics.foundation/modules/nData/nImport/import/src/service/release/defaultDataReleaseService");
  const previous = global.NODICS;
  t.after(() => { if (previous === undefined) delete global.NODICS; else global.NODICS = previous; });
  const owner = { name: "digitalCore", path: path.resolve(__dirname, "../modules/digitalCommerce/modules/digitalCore") };
  global.NODICS = { getActiveModules: () => ["profile"], getRawModule: name => name === owner.name ? owner : undefined };
  const service = Object.create(releaseService);
  service.configuration = () => ({ contributions: properties.data.dataReleases.contributions });
  service.error = (code, message) => Object.assign(new Error(message), { code });
  const release = service.discoverManifestRelease({ moduleName: owner.name, sectionCode: "permissionCatalogue" }, "init");
  assert.equal(release.version, "0.0.0");
  assert.notEqual(service.discoveryOwners("init").find(item => item.moduleName === owner.name).active, true);
});
