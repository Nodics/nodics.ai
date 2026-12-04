/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module config/test/artifactOverrideTraceability
 * @description Verifies that layered service, facade, controller, pipeline, and related artifact contributions retain ordered source-module override trace metadata.
 * @layer test
 * @owner config
 * @override Project modules may add capability-specific traceability scenarios; the framework contract for ordered contribution history must remain unchanged.
 */
const assert = require('assert');

global.NODICS = {
    /** Resolves the synthetic Framework root for artifact provenance checks. */
    getNodicsHome: function () {
        return '/nodics';
    }
};

const loader = require('../src/service/defaultFilesLoaderService');

let serviceArtifact = {
    /** Provides the original lifecycle method used to verify override provenance. */
    init: function () {}
};

loader.recordArtifactContribution(serviceArtifact, {
    name: 'DefaultCatalogService',
    layer: 'service',
    sourceModule: 'catalog',
    action: 'create',
    contribution: { init() {}, calculate() {} },
    generatedBaseline: true,
    filePath: '/nodics/nodics.foundation/modules/nCatalog/src/service/DefaultCatalogService.js'
});

loader.recordArtifactContribution(serviceArtifact, {
    name: 'DefaultCatalogService',
    layer: 'service',
    sourceModule: 'customerCatalog',
    action: 'override',
    contribution: { calculate() {}, extra: true },
    filePath: '/nodics/customer/customerCatalog/src/service/DefaultCatalogService.js'
});

assert.strictEqual(serviceArtifact.xNodics.overrideTrace.length, 2);
assert.strictEqual(serviceArtifact.xNodics.overrideTrace[0].sourceModule, 'catalog');
assert.strictEqual(serviceArtifact.xNodics.overrideTrace[1].sourceModule, 'customerCatalog');
assert.strictEqual(serviceArtifact.xNodics.overrideTrace[1].action, 'override');
assert.strictEqual(serviceArtifact.xNodics.overrideTrace[1].file, './customer/customerCatalog/src/service/DefaultCatalogService.js');

assert.deepStrictEqual(serviceArtifact.xNodics.overrideTrace[0].members, ['init', 'calculate']);
assert.equal(serviceArtifact.xNodics.overrideTrace[0].generatedBaseline, true);
assert.equal(serviceArtifact.xNodics.memberOrigins.init.sourceModule, 'catalog');
assert.equal(serviceArtifact.xNodics.memberOrigins.calculate.sourceModule, 'customerCatalog');
assert.equal(serviceArtifact.xNodics.memberOrigins.calculate.firstSourceModule, 'catalog');
assert.equal(serviceArtifact.xNodics.memberOrigins.calculate.contributionIndex, 1);
assert.equal(serviceArtifact.xNodics.memberOrigins.calculate.kind, 'method');
assert.equal(serviceArtifact.xNodics.memberOrigins.extra.kind, 'property');
global.SERVICE = { DefaultCatalogService: serviceArtifact };
global.FACADE = {}; global.CONTROLLER = {}; global.PIPELINE = {};
const report = require('../../nDynamo/src/service/tooling/defaultGovernanceReportGeneratorService').collectArtifactSummary();
assert.equal(report.length, 1);
assert.equal(report[0].contributions[0].generatedBaseline, true);
assert.equal(report[0].memberOrigins.init.sourceModule, 'catalog');
assert.equal(report[0].memberOrigins.calculate.sourceModule, 'customerCatalog');
assert.equal(report[0].finalSourceModule, 'customerCatalog');
assert(!JSON.stringify(report).includes('function ()'), 'Reports must not serialize implementation bodies');
console.log('Artifact override traceability validated');

require('node:test').test('layered class constructors, static patches and generalizers follow module order', t => {
    const fs = require('node:fs');
    const path = require('node:path');
    const root = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'nodics-class-layers-'));
    const classes = require('../src/service/defaultClassesHandlerService');
    const previous = { NODICS: global.NODICS, CLASSES: global.CLASSES, UTILS: global.UTILS };
    const logs = [classes.LOG, loader.LOG];
    t.after(() => {
        Object.assign(global, previous);
        [classes.LOG, loader.LOG] = logs;
        fs.rmSync(root, { recursive: true, force: true });
    });
    const modules = ['owner', 'partner', 'extension'].map(name => ({ name, path: path.join(root, name) }));
    for (const module of modules) fs.mkdirSync(path.join(module.path, 'src/lib'), { recursive: true });
    const put = (layer, name, content) => fs.writeFileSync(path.join(modules[layer].path, 'src/lib', name + '.js'), content);
    put(0, 'item', 'module.exports = class Item { value() { return "base"; } }');
    put(1, 'item', 'module.exports = class PartnerItem extends CLASSES.Item { value() { return super.value() + "-partner"; } }');
    put(2, 'item', 'module.exports = { label: "extended" }');
    put(0, 'subclasses', 'module.exports = class Subclasses {}');
    put(2, 'classes', 'module.exports = { finish() { CLASSES.Item.loaded = true; } }');
    global.NODICS = { getNodicsHome: () => root, getIndexedModules: () => modules };
    global.CLASSES = {};
    global.UTILS = { getFileNameWithoutExtension: file => { const name = path.basename(file, '.js'); return name[0].toUpperCase() + name.slice(1); },
        getAllMethods: require('../src/utils/utils').getAllMethods };
    classes.LOG = loader.LOG = { debug() {} };
    classes.loadClasses();
    const base = require(path.join(modules[0].path, 'src/lib/item.js'));
    assert.equal(new CLASSES.Item().value(), 'base-partner');
    assert(new CLASSES.Item() instanceof base);
    assert.equal(CLASSES.Item.label, 'extended');
    assert.equal(CLASSES.Item.loaded, true);
    assert.equal(base.loaded, undefined);
    assert.equal(typeof CLASSES.Subclasses, 'function');
    assert.equal(CLASSES.Classes, undefined);
});
