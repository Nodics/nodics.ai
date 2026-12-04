/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module axis/test/documentationSetupProfiles.test
 * @description Checks exact documentation pack and Staged receiver admission during initialization.
 * @layer test
 * @owner axis
 * @override Extend the axis test fixtures and expectations when this owner contract changes.
 */

"use strict";

/** Verifies documentation setup availability from loaded packs and Staged ownership. */
const assert = require("node:assert/strict");
const merge = require("lodash/merge");
const test = require("node:test");
const defaults = require("../config/properties");
const consumer = require("../../backoffice/src/service/defaultBackofficeApplicationInitializationService");

test("documentation setup requires a matching pack and a Staged receiver by default", (t) => {
  const previous = { CONFIG: global.CONFIG, SERVICE: global.SERVICE };
  t.after(() => Object.assign(global, previous));
  const backoffice = require("../../backoffice/config/properties");
  const effective = merge({}, backoffice, defaults);
  const profiles = effective.backofficeApplicationInitialization.profiles;
  for (const code of ["axisdocs", "frameworkdocs"]) {
    assert.equal(Object.hasOwn(profiles[code], "baselineCode"), false);
  }
  global.CONFIG = { get: key => effective[key] };
  global.SERVICE = { DefaultDeploymentModuleOwnershipService: {} };
  assert.deepEqual(consumer.profiles(), []);
  assert.equal(consumer.resolveProfile(profiles.axisdocs, "axisdocs").enabled, false);

  global.SERVICE.DefaultDeploymentModuleOwnershipService.functionalModuleReceiver = (module, publication) => {
    assert.equal(module, "cms");
    assert.equal(publication, "STAGED");
    return { connectionName: "contentAuthoring" };
  };
  assert.equal(consumer.profile("axisdocs").enabled, true);
  assert.equal(consumer.resolveProfile(profiles.frameworkdocs, "frameworkdocs").enabled, false);
  effective.cms.publication.baselines.frameworkdocs = {
    contentPackCode: "nodicsDocumentation",
    rootCode: "nodicsDocumentationSite",
  };
  effective.data.contentPacks.packs.nodicsDocumentation = { manifestPack: "nodics.docs" };
  assert.equal(consumer.profile("frameworkdocs").enabled, true);
  assert(consumer.profiles().some(profile => profile.code === "frameworkdocs"));
  effective.data.contentPacks.defaults = { enabled: false };
  assert.equal(consumer.resolveProfile(profiles.frameworkdocs, "frameworkdocs").enabled, false);
  effective.data.contentPacks.packs.nodicsDocumentation.enabled = true;
  assert.equal(consumer.profile("frameworkdocs").enabled, true);
  effective.cms.publication.baselines.frameworkdocs.rootCode = "differentSite";
  assert.equal(consumer.resolveProfile(profiles.frameworkdocs, "frameworkdocs").enabled, false);

  const custom = merge({}, effective, { backofficeApplicationInitialization: { profiles: {
    frameworkdocs: { enabled: true, presentation: { title: "Operations Library" } },
    axisdocs: { enabled: false },
  } } });
  global.CONFIG = { get: key => custom[key] };
  const selected = consumer.profile("frameworkdocs");
  assert.equal(selected.owner, "nodics.docs");
  assert.equal(selected.contentPackCode, "nodicsDocumentation");
  assert.equal(selected.presentation.title, "Operations Library");
  assert.equal(selected.presentation.activationPolicy.approvalRequiredForOnline, true);
  assert.deepEqual(consumer.profiles().map(profile => profile.code), ["frameworkdocs"]);
});
