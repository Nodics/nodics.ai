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
