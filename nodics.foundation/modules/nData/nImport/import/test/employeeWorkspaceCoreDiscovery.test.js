/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module import/test/EmployeeWorkspaceCoreDiscovery
 * @description Verifies exact receiver-side discovery of released employee workspace presentation, without installing data.
 * @layer test
 * @owner import
 * @override Extend with proof of the corresponding owner baseline and positive and denied deployment contexts.
 */
const assert = require("node:assert/strict");
const { test } = require("node:test");
const path = require("node:path");
const fs = require("node:fs");
const root = path.resolve(__dirname, "../../../../../..");
const policy = require("./helpers/releaseExecution");
const service = require("../src/service/release/defaultDataReleaseService");
const definitions = {
  axis: "nodics.platform/modules/axis",
  commercialAgreement: "nodics.commerce/modules/baseCommerce/modules/commercialAgreement",
  checkoutCore: "nodics.commerce/modules/checkout/modules/checkoutCore",
  loyaltyWallet: "nodics.loyalty/modules/loyaltyWallet",
};
const sections = {
  commercialAgreement: "agreementWorkspace",
  checkoutCore: "enterpriseSpendWorkspace",
  loyaltyWallet: "participationWorkspace",
};

test("only declared immutable workspace Core releases of locally hosted peers reach their selected Staged employee catalogue", () => {
  const modules = Object.fromEntries(Object.entries(definitions).map(([name, relative]) => {
    const directory = path.join(root, relative);
    return [name, { name, path: directory, metaData: require(path.join(directory, "package.json")) }];
  }));
  const { imports, installations } = policy({ modules });
  const configuration = service.configuration(), context = { projectCode: "partner", environmentCode: "qa", serverCode: "author" };
  const connections = (serverCode, code, publication, moduleNames) => ({
    ...context, serverCode, runtimeRole: { code, publication }, modules: moduleNames, remoteModules: [],
  });
  const source = connections("author", "WCMS_STAGED", "STAGED", ["cms"]);
  const online = connections("deliver", "WCMS_ONLINE", "ONLINE", ["cms"]);
  const peer = connections("business", "CUSTOM_COMMERCE", "OPERATIONAL", Object.keys(sections));
  let topology = [source, online, peer];
  let localModules = ["cms"];
  NODICS.getActiveModules = () => localModules;
  // Staged loads the employee baseline and CMS only. Business modules are installed on peer receivers.
  NODICS.getRawModule = name => name === "axis" ? modules.axis : undefined;
  const kinds = () => Object.keys(sections).map(moduleName => ({ moduleName, value: "capability" }));
  SERVICE.DefaultDeploymentModuleOwnershipService = { runtimeTopology: () => topology, selectedModuleMetadata: kinds };
  SERVICE.DefaultModuleRegistrationAgentService = { createOwnershipSourceResolver: () => name => modules[name] };
  SERVICE.DefaultFrameworkInitializerService = { getPropertyBindingContext: () => context };
  configuration.contributions = [{ moduleName: "axis", sections: ["axisBaseline"] }];
  const baseline = require(path.join(modules.axis.path, "config/properties")).cms.publication.baselines.axis;
  let selectedBaseline = baseline;
  const get = CONFIG.get;
  CONFIG.get = key => key === "cms" ? { publication: { baselines: { employee: selectedBaseline } } } : get(key);
  const releases = () => service.discoverReleases("core").filter(release => Object.hasOwn(sections, release.moduleName));
  const observed = () => releases().map(release => release.releaseCode).sort();
  const expected = Object.entries(sections).map(([owner, code]) => owner + ":" + code).sort();
  assert.deepEqual(observed(), expected);
  for (const [name, code] of Object.entries(sections)) {
    const rel = service.discoverManifestRelease({moduleName: name, sectionCode: code}, "core");
    assert.equal(rel.selectionPolicy, "EXPLICIT");
    assert.equal(rel.lifecycle, "PUBLISHABLE");
    assert.equal(service.releaseSourceOwner(rel).path, modules[name].path);
    assert.equal(NODICS.getRawModule(name), undefined);
    assert.match(rel.checksum, /^[a-f0-9]{64}$/);
  }
  assert.deepEqual(NODICS.getActiveModules(), ["cms"]);
  assert.deepEqual(imports, []); assert.deepEqual(installations, []);
  // A visually identical authenticated help page uses the same CMS schemas and renderer, with no owner adoption.
  const core = require(path.join(modules.commercialAgreement.path, "data/manifest.json")).sections.agreementWorkspace;
  const baselines = service.employeeWorkspaceBaselines(configuration, source.runtimeRole, topology);
  assert.equal(service.isEmployeeWorkspaceCore(core, "commercialAgreement", baselines), true);
  for (const delta of [
    {workspacePresentationFor: undefined}, {workspacePresentationFor: "other:unselected"},
    {owningDomain: "checkoutCore"}, {dataType:"init"}, {selectionPolicy:"DEFAULT"}, {lifecycle:"REFERENCE"},
    {versioningPolicy:"NONE"}, {initialPublicationPolicy:"NONE"}, {publicationPolicy:"NONE"},
    {environmentScope:["PROD"]}, {installer:"SPECIAL"},
    ...Object.entries({siteCode:"other",catalogCode:"other",sourceRole:"FOREIGN",targetRole:"FOREIGN"}).map(
      ([key,value]) => ({publicationReview:{...core.publicationReview,[key]:value}})),
  ]) assert.equal(service.isEmployeeWorkspaceCore({...core,...delta},"commercialAgreement",baselines),false,JSON.stringify(delta));
  for (const placements of [
    [source,online], [source,online,{...peer,environmentCode:"prod"}],
    [source,online,{...peer,projectCode:"another"}], [source,online,{...peer,remoteModules:peer.modules}],
    [source,peer], [source,{...online,remoteModules:["cms"]},peer], [source,online,{...online,serverCode:"other-delivery"},peer],
    [source,online,{...source,serverCode:"other-stage"},peer], [{...source,runtimeRole:online.runtimeRole},online,peer],
  ]) { topology=placements;assert.deepEqual(observed(),[]); }
  topology=[source,online,peer];
  for (const invalid of [{...baseline,rootCode:"wrong"}, {...baseline,releaseVersion:"6.0.1"}, {...baseline,employeeCompositionPaths:[]}]) {
    selectedBaseline=invalid;assert.deepEqual(observed(),[]);
  }
  selectedBaseline=baseline;
  const admitted = releases()[0];
  topology = [source,online];
  assert.throws(() => service.releaseSourceOwner(admitted), /not selected/);
  topology = [source,online,peer];
  configuration.contributionDefaults={checkoutCore:{workspacePresentations:["notSelected"]},loyaltyWallet:{workspacePresentations:[]}};
  assert.deepEqual(observed(), ["commercialAgreement:agreementWorkspace"]);
  configuration.contributions.push({moduleName:"commercialAgreement",sections:["permissionCatalogue"]});
  assert.deepEqual(observed(),[]);
  assert.throws(()=>service.discoverManifestRelease({moduleName:"commercialAgreement",sectionCode:"agreementWorkspace"},"core"), /not selected/);
  configuration.contributions=[];configuration.contributionDefaults={};assert.deepEqual(observed(),[]);
  configuration.contributions=[{moduleName:"axis",sections:["axisBaseline"]}];
  configuration.types.core.enabled=false;assert.deepEqual(observed(),[]);configuration.types.core.enabled=true;
  localModules=[];assert.deepEqual(observed(),[]);
});
