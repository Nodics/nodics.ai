/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module nTooling/test/applicationBuilderAcceleratorPackContract @description Verifies accelerator pack provenance, planning and duplicate-owner rejection without runtime startup. @layer test @owner nTooling
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const catalogueService = require('../src/service/applicationBuilder/defaultApplicationBuilderCatalogueService');
const guidedService = require('../src/service/applicationBuilder/defaultApplicationBuilderGuidedService');
const planningService = require('../src/service/applicationBuilder/defaultApplicationBuilderPlanningService');
const workspace = require('./helpers/applicationBuilderWorkspace')();
const input = { framework: path.resolve(__dirname, '../../../..'), frontend: workspace.frontend, customer: workspace.customer };
const catalogue = catalogueService.discover(input);
const manifestFile = path.join(workspace.customer, 'package.json');
const originalManifest = fs.readFileSync(manifestFile, 'utf8');
try {
  const project = JSON.parse(originalManifest);
  const builder = project.nodics.applicationBuilder;
  const frontend = builder.frontends[0];
  frontend.stores = ['shared'];
  delete builder.defaultPreset;
  builder.presets = {
    base: { storefront: frontend.code }, sibling: { storefront: frontend.code },
    override: { storefront: frontend.code, stores: [] }, independent: { storefront: 'other' }
  };
  fs.writeFileSync(manifestFile, JSON.stringify(project));
  const presets = catalogueService.readBuilderMetadata(workspace.customer).presets;
  assert.deepEqual(presets.base.stores, ['shared']);
  presets.base.stores.push('extra');
  assert.deepEqual(presets.sibling.stores, ['shared']);
  assert.deepEqual(presets.override.stores, []);
  assert.equal(presets.independent.stores, undefined);
} finally {
  fs.writeFileSync(manifestFile, originalManifest);
}
// A new customer has a repository but no reference composition. Standard plans have no implicit Sample or CORS.
const generation = require('../src/service/applicationBuilder/defaultApplicationBuilderGenerationService');
const unselected = path.join(workspace.customer, 'modules/optional.reference');
const previousDomains = process.env.NODICS_AGORA_DOMAINS;
try {
  fs.mkdirSync(path.join(unselected, 'data'), { recursive: true });
  fs.writeFileSync(path.join(unselected, 'package.json'), JSON.stringify({
    name: 'optional.reference', nodics: { kind: 'content-pack', referenceDemo: true, extends: ['agora'] },
  }));
  fs.writeFileSync(path.join(unselected, 'data/manifest.json'), JSON.stringify({ sections: { sample: {} } }));
  fs.writeFileSync(manifestFile, JSON.stringify({ name: 'independent.customer', nodics: { kind: 'application' } }));
  process.env.NODICS_AGORA_DOMAINS = 'none';
  const standard = catalogueService.discover(input);
  const unsupported = { ...catalogueService, readOwnerComposition: () => ({ domains: [] }) };
  assert.throws(() => unsupported.discover(input), /Unsupported Builder preset domain: apparel/,
    'A planning preset must not invent support when the owner stops declaring the domain');
  assert.equal(standard.defaultPreset, 'commerce');
  assert.deepEqual(standard.customerDataPacks.map(pack => pack.code), ['agora.apparel']);
  assert.deepEqual(standard.frameworkDataPacks.map(pack => pack.code), ['nexus.web']);
  assert(standard.frontendCompositions.every(item => item.evidence === 'DECLARED_FRAMEWORK_COMPOSITION'));
  assert.deepEqual(standard.capabilities.find(item => item.code === 'agora').domains, ['apparel']);
  assert.equal(guidedService.createAnswersTemplate({}, standard).preset, 'commerce');
  for (const preset of ['commerce', 'apparel']) {
    const answers = guidedService.createAnswersTemplate({ preset }, standard);
    const { solution, plan } = guidedService.guide(answers, standard);
    assert.equal(plan.approval.state, 'PENDING');
    assert.deepEqual(solution.security.corsOrigins, []);
    assert.deepEqual(solution.data.packs, []);
    assert.deepEqual(solution.experience.routes, preset === 'commerce' ? ['/', '/products'] : ['/', '/apparel']);
    assert.equal(plan.backendGraph.nodes.includes('agora'), preset === 'apparel');
    const reviewed = generation.approvePlan(plan, 'template-review', plan.createdAt);
    const output = path.join(workspace.root, 'starter-' + preset);
    const generated = generation.generate(reviewed, solution, standard, output, {
      now: plan.createdAt, protectedRoots: Object.values(input),
    });
    assert.equal(generated.generated, true);
    const handoff = JSON.parse(fs.readFileSync(path.join(output, 'builder-handoff.json'), 'utf8'));
    assert.deepEqual(handoff.selected.frontends, ['STOREFRONT']);
    assert.deepEqual(handoff.selected.activeDomains, preset === 'commerce' ? [] : ['APPAREL']);
    assert.deepEqual(handoff.selected.dataPacks, []);
    assert.equal(handoff.builder.qualificationState, 'NOT_RUN');
    assert.equal(generation.validateApprovedPlan(reviewed, solution, catalogue, plan.createdAt).valid, false);
  }
  const custom = JSON.parse(originalManifest);
  const choices = custom.nodics.applicationBuilder;
  delete choices.defaultPreset;
  for (const preset of Object.values(choices.presets)) {
    for (const key of ['selected', 'domains', 'composition', 'routes', 'packs']) delete preset[key];
  }
  for (const composition of choices.compositions) delete composition.domains;
  choices.compositions[0].evidence = 'DECLARED_FRAMEWORK_COMPOSITION';
  choices.compositions[1].rendererKeys = ['retail.style.card'];
  choices.presets.apparel.renderers = ['retail.style.card'];
  choices.presets.apparel.rendererByDomain = { apparel: 'retail.style.card' };
  choices.presets.apparel.stores = ['anotherStore'];
  choices.presets.apparel.market = { country: 'GB', locale: 'en-GB', currency: 'GBP' };
  fs.writeFileSync(manifestFile, JSON.stringify(custom));
  const selected = catalogueService.discover(input);
  assert.equal(selected.defaultPreset, 'commerce');
  assert(selected.frontendCompositions.every(item => item.evidence === 'DECLARED_CUSTOMER_COMPOSITION'));
  const apparel = guidedService.guide(guidedService.createAnswersTemplate({ preset: 'apparel' }, selected), selected);
  assert.deepEqual(apparel.solution.commerce.stores, ['anotherStore']);
  assert.deepEqual(apparel.solution.commerce.currencies, ['GBP']);
  assert.deepEqual(apparel.solution.commerce.catalogs, choices.presets.apparel.catalogs);
  assert.deepEqual(apparel.solution.experience.rendererKeys, choices.presets.apparel.renderers);
  assert.deepEqual(apparel.solution.data.packs, ['agora.apparel']);
  delete choices.presets.apparel;
  choices.compositions = [choices.compositions[0]];
  fs.writeFileSync(manifestFile, JSON.stringify(custom));
  assert.deepEqual(Object.keys(catalogueService.discover(input).presets), ['commerce']);
  fs.writeFileSync(manifestFile, JSON.stringify({ name: 'malformed', nodics: { applicationBuilder: null } }));
  assert.throws(() => catalogueService.discover(input), /Invalid nodics.applicationBuilder/);
  const owner = { name: 'group', nodics: { kind: 'group', applicationBuilder: { presets: { example: {} } } } };
  assert.throws(() => catalogueService.builderGroups([owner], () => ({
    domains: [{ code: 'example', frameworkGroup: 'other' }],
  })), /Unsupported Builder preset domain/);
  assert.throws(() => catalogueService.resolveBuilderPresets(undefined, [
    { name: 'first', presets: { example: {} } }, { name: 'second', presets: { example: {} } },
  ]), /Ambiguous Builder preset owner/);
} finally {
  if (previousDomains === undefined) delete process.env.NODICS_AGORA_DOMAINS;
  else process.env.NODICS_AGORA_DOMAINS = previousDomains;
  fs.rmSync(unselected, { recursive: true, force: true });
  fs.writeFileSync(manifestFile, originalManifest);
}
const reference = catalogue.customerDataPacks.find(item => item.code === 'agora.apparel');
assert(reference);
assert.equal(reference.moduleRoot, 'modules/agora.apparel');
assert(!catalogue.frameworkDataPacks.some(item => item.code === reference.code));
const pack = catalogue.frameworkDataPacks.find(item => item.code === 'nexus.web');
assert(pack);
assert.equal(pack.moduleRoot, 'nodics.accelerators/modules/nexus/modules/nexus.web');
assert.deepEqual(pack.extends, ['nexus']);
assert.equal(catalogue.customerDataPacks.some(item => item.code === 'nexus.web'), false);
const answers = guidedService.createAnswersTemplate({ projectCode: 'independentSite', customerCode: 'independent', preset: 'apparel' }, catalogue);
answers.frontends.push('NEXUS');
const result = guidedService.guide(answers, catalogue);
assert(result.solution.data.packs.includes('nexus.web'));
assert(result.plan);
const duplicate = path.join(workspace.customer, 'modules/nexus.web');
fs.mkdirSync(duplicate, { recursive: true });
fs.writeFileSync(path.join(duplicate, 'package.json'), JSON.stringify({name:'nexus.web',nodics:{applicationBuilder:{dataPack:true}}}));
assert.throws(() => catalogueService.discover(input), /multiple source owners/);
fs.rmSync(duplicate, { recursive: true });
const framework = path.join(workspace.root, 'framework');
const writePackage = (directory, name, nodics) => {
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, 'package.json'), JSON.stringify({ name, nodics }));
};
writePackage(framework, 'fixture.framework', { kind: 'framework' });
const addModule = (directory, name, extendsModules = []) => writePackage(
  path.join(framework, 'modules', directory), name, { kind: 'group', runtimeModule: true, extends: extendsModules });
addModule('supplies', 'retail.supplies');
addModule('receipt', 'retail.receipt', ['supplies']);
writePackage(path.join(workspace.customer, 'modules', 'agora.apparel'), 'agora.apparel',
  { kind: 'content-pack', runtimeModule: true, extends: ['supplies'], applicationBuilder: { dataPack: true } });

const synthetic = () => catalogueService.discover({ ...input, framework });
const readPack = catalogue => catalogue.customerDataPacks.find(item => item.code === 'agora.apparel');
let projected = synthetic();
assert.deepEqual(readPack(projected).extends, ['retail.supplies']);
let dependencies = planningService.resolveCapabilities(['retail.receipt'], projected);
assert.deepEqual(dependencies.errors, []);
assert.deepEqual(dependencies.edges, [{ from: 'retail.receipt', to: 'retail.supplies', relation: 'EXTENDS' }]);
addModule('other', 'partner.supplies');
assert.throws(synthetic, /Ambiguous configuration module name: supplies/);
addModule('exact', 'supplies');
projected = synthetic();
assert.deepEqual(readPack(projected).extends, ['supplies']);
assert.equal(planningService.resolveCapabilities(['retail.receipt'], projected).edges[0].to, 'supplies');
// The exact supplies group stays selectable. A typed extension requests the registered functional owner.
const functional = name => ({ kind: 'group', runtimeModule: true, functionalModule: { identity: name } });
writePackage(path.join(framework, 'modules/supplies'), 'retail.supplies', functional('retail.supplies'));
const functionalEdge = { functionalModule: 'supplies' };
addModule('receipt', 'retail.receipt', [functionalEdge]);
writePackage(path.join(workspace.customer, 'modules/agora.apparel'), 'agora.apparel',
  { kind: 'content-pack', runtimeModule: true, extends: [functionalEdge], applicationBuilder: { dataPack: true } });
projected = synthetic();
assert.deepEqual(readPack(projected).extends, ['retail.supplies']);
const extensionPlan = planningService.resolveCapabilities(['retail.receipt'], projected);
assert.deepEqual(extensionPlan.edges, [{ from: 'retail.receipt', to: 'retail.supplies', relation: 'EXTENDS' }]);
assert(!extensionPlan.capabilities.some(item => item.code === 'supplies'));
const shadow = path.join(workspace.customer, 'modules/shadow');
writePackage(shadow, 'partner.supplies', functional('unrelated.identity'));
assert.deepEqual(readPack(synthetic()).extends, ['retail.supplies'], 'unrelated duplicate coordinates cannot select this owner');
writePackage(shadow, 'retail.supplies', functional('unrelated.identity'));
assert.throws(synthetic, /Ambiguous functional module package/, 'the canonical edge must identify exactly one source');
fs.rmSync(shadow, { recursive: true });
writePackage(path.join(framework, 'modules/other'), 'partner.supplies', functional('partner.supplies'));
assert.throws(synthetic, /ambiguous/i);
console.log('Accelerator data-pack provenance and planning validated');
