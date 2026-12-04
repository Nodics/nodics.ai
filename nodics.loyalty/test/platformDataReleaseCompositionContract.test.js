/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

/**
 * @module nodics.loyalty/test/platformDataReleaseCompositionContract
 * @description Verifies exact Platform source-catalogue selectors without activating Loyalty capabilities.
 * @layer test
 * @owner nodics.loyalty
 * @override Verify an additional owner recipe with the module property reader and nImport discovery.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const bindings = require("../../nodics.foundation/modules/nConfig/src/service/defaultConfigurationBindingService");
const initializer = require("../../nodics.foundation/modules/nConfig/src/service/DefaultFrameworkInitializerService");
const framework = path.resolve(__dirname, "../..");
const context = { roots: { framework, project: framework } };
context.readModuleProperty = initializer.createModulePropertyReader(context);
const source = require("../config/properties");
const properties = bindings.merge({}, bindings.resolve(source, {}, context));
const walletRecipePath = "data.dataReleases.contributionDefaults.loyaltyWallet.accessDefinitions";
const walletRecipe = context.readModuleProperty("loyaltyWallet", walletRecipePath);
const manifest = require("../modules/loyaltyWallet/data/manifest.json");

test("Loyalty group selects the Wallet owner recipe for explicit receivers", () => {
  assert.deepEqual(
    source.data.dataReleases.contributions.entries.find(entry => entry.moduleName === "loyaltyWallet").sections,
    { $config: "ref", module: "loyaltyWallet", path: walletRecipePath },
  );
  assert.deepEqual(
    properties.data.dataReleases.contributions,
    [
      {
        moduleName: "loyaltyProgram",
        sections: ["partnerEligibilityAdministrationPermission"],
      },
      {
        moduleName: "loyaltyCore",
        sections: ["sample-enterprises"],
      },
      {
        moduleName: "loyaltyWallet",
        sections: walletRecipe,
      },
    ],
  );
  const program = require("../modules/loyaltyProgram/data/manifest.json").sections.partnerEligibilityAdministrationPermission;
  assert.equal(program.destinationRole, "PLATFORM");
  assert.equal(program.selectionPolicy, "DEFAULT");
  assert.equal(program.sourceRoot, "init-v001");
});

test("Wallet access definitions select explicit Profile releases with their Wallet prerequisites", () => {
  assert.equal(walletRecipe.length, 8);
  assert.equal(new Set(walletRecipe).size, walletRecipe.length);
  assert(walletRecipe.includes("permissionCatalogue"));
  assert(walletRecipe.includes("transferPermissions"));
  assert(!walletRecipe.includes("transferNotificationPermission"));
  for (const code of walletRecipe) {
    const section = manifest.sections[code];
    assert.equal(section.kind, "DATA_RELEASE");
    assert.equal(section.dataType, "init");
    assert.equal(section.destinationRole, "PLATFORM");
    assert.equal(section.selectionPolicy, "EXPLICIT");
    assert.equal(section.sourceRoot, "init-v001");
    for (const prerequisite of section.prerequisites || []) {
      if (prerequisite.moduleName === manifest.module) assert(walletRecipe.includes(prerequisite.sectionCode));
    }
  }
});
