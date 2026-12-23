/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/** @module config/test/bootstrapCompositionDefaultOwnership @description Verifies actual early composition loading preserves Framework defaults below project/runtime choices without requiring copied definitions. @layer test @owner config
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const { captureTestProperties } = require('./helpers/propertyState.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const owner = require('../src/service/DefaultFrameworkInitializerService');
test('Framework and discovered defaults precede project/server/node composition overrides', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-composition-order-'));
    const framework = path.join(root, 'framework'), project = path.join(root, 'project'), server = path.join(root, 'server'), node = path.join(root, 'node');
    const write = (dir, value) => { fs.mkdirSync(path.join(dir, 'config'), { recursive: true }); fs.writeFileSync(path.join(dir, 'config/properties.js'), 'module.exports=' + JSON.stringify(value)); };
    write(path.join(framework, 'messages'), { activeModules: { compositions: { mail: { selection: 'none', domains: [{ code: 'employee' }] } } } });
    write(project, { activeModules: { compositions: { mail: { selection: 'none' } } } });
    for (const [name, index, selection] of [['alpha', '1.10', 'none'], ['zulu', '1.2', 'employee']]) {
        const directory = path.join(project, 'modules', name);
        write(directory, { activeModules: { compositions: { mail: { selection, retained: false } } } });
        fs.writeFileSync(path.join(directory, 'package.json'), JSON.stringify({ index }));
    }
    assert.deepEqual(owner.readBootstrapCompositionDefinitions({ roots: { project } }).mail,
        { selection: 'none', retained: false });
    const environmentRoot = path.join(root, 'environment');
    write(environmentRoot, { activeModules: { compositions: { mail: { selection: 'employee', sibling: true } } } });
    const layered = { project, environment: environmentRoot };
    assert.deepEqual(owner.readBootstrapCompositionDefinitions({ roots: layered }).mail,
        { selection: 'employee', retained: false, sibling: true });
    write(server, { activeModules: { compositions: { mail: { selection: 'employee' } } } });
    write(node, { activeModules: { compositions: { mail: { selection: 'none' } } } });
    assert.deepEqual(owner.readBootstrapCompositionDefinitions({ roots: { ...layered, server, node } }).mail,
        { selection: 'none', retained: false, sibling: true });
    fs.writeFileSync(path.join(server, 'package.json'), JSON.stringify({ nodics: { runtimeModuleRoots: ['messages'] } }));
    const restoreRuntime = captureTestProperties(global, 'NODICS');
    try {
        delete global.NODICS;
        const roots = { framework, project, server };
        assert.equal(owner.readBootstrapCompositionDefinitions({ roots }).mail.selection, 'employee');
        global.NODICS = { getRawModules: () => ({ messages: { path: path.join(framework, 'messages') } }) };
        assert.equal(owner.readBootstrapCompositionDefinitions({ roots }).mail.selection, 'employee');
        assert.equal(owner.readBootstrapCompositionDefinitions({ roots: { ...roots, node } }).mail.selection, 'none');
        assert.deepEqual(owner.readBootstrapCompositionDefinitions({ roots }).mail.domains, [{ code: 'employee' }]);
        const bindings = require('../src/service/defaultConfigurationBindingService');
        const contribution = { activeModules: { compositions: { mail: { selection: 'none', domains: [{ code: 'employee' }] } } }, selected: { $config: 'selected', name: 'mail', field: 'domains', includes: 'employee', value: true, otherwise: false } };
        const context = { roots, readBootstrapCompositionDefinitions: () => owner.readBootstrapCompositionDefinitions({ roots }) };
        assert.equal(bindings.resolve(contribution, {}, context).selected, true);
        assert.equal(bindings.resolve(contribution, {}, { ...context, readLayeredProperty: () => contribution.activeModules.compositions }).selected, false);
        const emptyProject = path.join(root, 'empty-project'), emptyServer = path.join(root, 'empty-server'), foreignServer = path.join(root, 'foreign-server');
        write(emptyProject, {}); write(emptyServer, {});
        fs.writeFileSync(path.join(emptyServer, 'package.json'), JSON.stringify({ nodics: { runtimeModuleRoots: ['messages'] } }));
        write(foreignServer, { activeModules: { compositions: { mail: { selection: 'employee' } } } });
        global.NODICS = { getRawModules: () => ({ foreign: { path: foreignServer, metaData: { nodics: { kind: 'server' } } } }) };
        assert.equal(owner.readBootstrapCompositionDefinitions({ roots: { framework, project: emptyProject, server: emptyServer } }).mail.selection, 'none');
    } finally { restoreRuntime(); fs.rmSync(root, { recursive: true, force: true }); }
});

test('reference pack composition and contributor identity use exact installed package metadata', t => {
    const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-composition-packs-')));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const framework = path.join(root, 'framework');
    const project = path.join(root, 'project');
    const environment = path.join(project, 'envs', 'isolated');
    const writePackage = (directory, name, kind, options = {}) => {
        fs.mkdirSync(directory, { recursive: true });
        fs.writeFileSync(path.join(directory, 'package.json'),
            JSON.stringify({ name, index: '1', nodics: { kind, runtimeModule: true, ...options } }));
    };
    writePackage(framework, 'framework-root', 'framework');
    writePackage(path.join(framework, 'modules', 'group-folder'), 'business.parcel', 'group');
    writePackage(project, 'project-root', 'application');
    writePackage(environment, 'isolated', 'group');
    const pack = path.join(project, 'modules', 'pack-folder');
    writePackage(path.join(project, 'modules', 'unselected'), 'customer.unselected', 'content-pack', { extends: ['parcel'] });
    const directory = path.join(pack, 'config');
    fs.mkdirSync(directory, { recursive: true });
    const contribution = {
        activeModules: { compositions: { receiving: { domains: { $config: 'domainPacks', groups: ['parcel'] } } } },
        selectedPack: [{ $config: 'composition', name: 'receiving', field: 'projectPacks', spread: true }],
        ownerCode: { $config: 'context', name: 'moduleCode' },
    };
    const file = path.join(directory, 'properties.js');
    fs.writeFileSync(file, 'module.exports=' + JSON.stringify(contribution));
    const context = () => owner.deploymentPropertyContext({ projectRoot: project, frameworkRoot: framework, environmentCode: 'isolated' });
    const bindings = require('../src/service/defaultConfigurationBindingService');
    const evaluate = (selection, field) => bindings.resolve({
        activeModules: { compositions: { shipping: { selection, domains: [{ code: 'dispatch', frameworkGroup: 'parcel' }] } } },
        chosen: { $config: 'composition', name: 'shipping', field },
    }, {}, context()).chosen;
    assert.deepEqual(evaluate('all', 'frameworkGroups'), ['parcel']);
    assert.throws(() => evaluate('all', 'referencePacks'), /one project reference pack/);
    writePackage(pack, 'customer.receiving', 'content-pack', { referenceDemo: true, extends: ['business.parcel'] });
    assert.deepEqual(evaluate('all', 'referencePacks'), ['customer.receiving']);
    const resolved = owner.readPropertyContribution(file, {}, context());
    assert.deepEqual(resolved.activeModules.compositions.receiving.domains,
        [{ code: 'business.parcel', frameworkGroup: 'business.parcel', projectPack: 'customer.receiving' }]);
    assert.deepEqual(resolved.selectedPack, ['customer.receiving']);
    assert.equal(resolved.ownerCode, 'customer.receiving');
    assert.equal(bindings.resolveLayeredProperty([{ directory, properties: contribution }], 'ownerCode', context()), 'customer.receiving');
    assert.deepEqual(bindings.resolve({ domains: { $config: 'domainPacks', groups: ['business.parcel'] } }, {}, context()).domains,
        [{ code: 'business.parcel', frameworkGroup: 'business.parcel', projectPack: 'customer.receiving' }]);
    assert.throws(() => bindings.resolve({ domains: { $config: 'domainPacks', groups: ['parcel', 'business.parcel'] } }, {}, context()),
        /distinct groups/);
    assert.throws(() => bindings.resolve({ domains: { $config: 'domainPacks', groups: ['missing'] } }, {}, context()),
        /one project reference pack for missing/);
    const receivingPreset = { packs: ['customer.receiving'], packDomains: { 'customer.receiving': 'freight' } };
    const builder = { presets: { first: receivingPreset, another: receivingPreset } };
    writePackage(project, 'project-root', 'application', { applicationBuilder: builder });
    const domains = () => bindings.resolve({ domains: { $config: 'domainPacks', groups: ['parcel'] } }, {}, context()).domains;
    assert.deepEqual(domains(), [{ code: 'business.parcel', frameworkGroup: 'business.parcel', projectPack: 'customer.receiving' }]);
    writePackage(path.join(framework, 'modules', 'group-folder'), 'business.parcel', 'group');
    const groupManifest = path.join(framework, 'modules', 'group-folder', 'package.json');
    const group = JSON.parse(fs.readFileSync(groupManifest, 'utf8'));
    group.requiredModules = ['dispatch'];
    fs.writeFileSync(groupManifest, JSON.stringify(group));
    writePackage(path.join(framework, 'modules', 'group-folder', 'modules', 'ship'), 'dispatch', 'capability');
    writePackage(pack, 'customer.receiving', 'content-pack', { referenceDemo: true, extends: ['parcel', 'dispatch'] });
    assert.deepEqual(domains(), [{ code: 'business.parcel', frameworkGroup: 'business.parcel', projectPack: 'customer.receiving' }]);
    writePackage(path.join(framework, 'modules', 'other'), 'other', 'capability');
    writePackage(pack, 'customer.receiving', 'content-pack', { referenceDemo: true, extends: ['parcel', 'other'] });
    assert.throws(domains, /one project reference pack/);
    assert.deepEqual(evaluate('all', 'frameworkGroups'), ['parcel']);
    assert.throws(() => evaluate('all', 'referencePacks'), /one project reference pack/);
    writePackage(pack, 'customer.receiving', 'content-pack', { referenceDemo: true, extends: ['parcel'] });
    builder.presets.another = { packs: ['customer.receiving'], packDomains: { 'customer.receiving': 'ground' } };
    writePackage(project, 'project-root', 'application', { applicationBuilder: builder });
    assert.deepEqual(domains(), [{ code: 'business.parcel', frameworkGroup: 'business.parcel', projectPack: 'customer.receiving' }],
        'Conflicting planning choices cannot rename or suppress an installed deployment pack');
    writePackage(project, 'project-root', 'application');
    writePackage(path.join(project, 'modules', 'competing'), 'customer.competing', 'content-pack',
        { referenceDemo: true, extends: ['parcel'] });
    assert.deepEqual(evaluate('all', 'frameworkGroups'), ['parcel']);
    assert.deepEqual(evaluate('none', 'referencePacks'), []);
    assert.throws(() => evaluate('all', 'referencePacks'), /one project reference pack for parcel/);
    assert.throws(() => owner.readPropertyContribution(file, {}, context()), /one project reference pack for parcel/);
});

test('group composition is identical with a missing, matching or conflicting Builder preset', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-domain-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const dir = path.join(root, 'config');
    fs.mkdirSync(dir);
    const source = (name, declaration) => {
        const file = path.join(dir, name + '.js');
        fs.writeFileSync(file, 'module.exports=' + JSON.stringify({ activeModules: { compositions: { shop: declaration } } }));
        return file;
    };
    const domains = [{ code: 'apparel', frameworkGroup: 'shop' }];
    const shop = source('shop', { environmentVariable: 'SHOP', domains, emptySelections: ['none', 'commerce'] });
    const missing = source('missing', { environmentVariable: 'SHOP' });
    const bindings = require('../src/service/defaultConfigurationBindingService');
    const read = file => owner.modulePropertySource(file).activeModules.compositions.shop;
    const preset = { domains: ['APPAREL'] };
    for (const presets of [undefined, { apparel: preset }, { apparel: preset, second: preset }]) {
        const nodics = { kind: 'group', owns: ['composition'] };
        if (presets) nodics.applicationBuilder = { presets };
        fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ name: 'shop', nodics }));
        assert.equal(read(missing).domains, undefined);
        assert.deepEqual(read(shop).domains, domains);
        for (const selection of ['all', 'apparel', 'none', 'commerce']) {
            const resolved = bindings.resolveDomainComposition(read(shop), '', { SHOP: selection });
            const enabled = ['all', 'apparel'].includes(selection);
            assert.deepEqual(resolved.frameworkGroups, enabled ? ['shop'] : []);
            assert.deepEqual(resolved.domains, enabled ? ['apparel'] : []);
            assert.deepEqual(resolved.projectPacks, []);
        }
        assert.throws(() => bindings.resolveDomainComposition(read(shop), 'second'), /Unsupported/);
    }
});
