/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/** @module nService/test/authorityContextDefaults @description Proves bounded authority defaults without expanding the selected module scope. @layer test @owner nService
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('node:assert/strict');
const test = require('node:test');
const agent = require('../src/service/module/defaultModuleRegistrationAgentService');
test('only explicitly selected modules use the shared context and higher-priority claims remain authoritative', () => {
    let settings = {
        default: 'warehouse.operational',
        modules: { stock: true, pricing: 'pricing.staged' },
        schemas: { 'stock.reservation': 'stock.reservation.special' },
    };
    global.CONFIG = { get: () => settings };
    assert.equal(agent.getAuthorityContext('stock', 'item', {}), 'warehouse.operational');
    assert.equal(agent.getAuthorityContext('unselected', 'item', {}), 'unselected.item');
    assert.equal(agent.getAuthorityContext('pricing', 'row', {}), 'pricing.staged');
    assert.equal(agent.getAuthorityContext('stock', 'reservation', {}), 'stock.reservation.special');
    assert.equal(
        agent.getAuthorityContext('stock', 'reservation', {
            authorityContext: 'schema.override',
        }),
        'schema.override',
    );
    settings.default = 'anotherCustomer.staged';
    assert.equal(agent.getAuthorityContext('stock', 'item', {}), 'anotherCustomer.staged');
    settings.modules.stock = false;
    assert.equal(agent.getAuthorityContext('stock', 'item', {}), 'stock.item');
    settings = { modules: { stock: true } };
    assert.throws(() => agent.getAuthorityContext('stock', 'item', {}), /explicit default/);
});

test('nService supplies safe empty authority-context defaults before deployment selections', t => {
    const defaults = require('../config/properties').runtimeAuthorityContexts;
    assert.deepEqual(defaults, { default: null, modules: {}, schemas: {} });
    const previous = global.CONFIG;
    t.after(() => { if (previous === undefined) delete global.CONFIG; else global.CONFIG = previous; });
    global.CONFIG = { get: () => defaults };
    assert.equal(agent.getAuthorityContext('stock', 'item', {}), 'stock.item');
    const bindings = require('../../nConfig/src/service/defaultConfigurationBindingService');
    const later = bindings.merge(defaults, { modules: { stock: true } });
    global.CONFIG = { get: () => later };
    assert.throws(() => agent.getAuthorityContext('stock', 'item', {}), /explicit default/);
    later.default = 'partner.operational';
    assert.equal(agent.getAuthorityContext('stock', 'item', {}), 'partner.operational');
    assert.deepEqual(defaults.modules, {}, 'deployment selection never mutates owner defaults');
});

test('an explicit group selection uses only active direct members and honors more specific choices', t => {
    const previousRuntime = global.NODICS;
    const previousConfig = global.CONFIG;
    t.after(() => {
        global.CONFIG = previousConfig;
        if (previousRuntime === undefined) delete global.NODICS; else global.NODICS = previousRuntime;
    });
    const stock = { parent: 'warehouse' };
    const modules = {
        warehouse: { metaData: { nodics: { kind: 'group' }, requiredModules: ['stock', 'inactive', 'foreign'] } },
        stock, inactive: stock, indirect: { parent: 'stock' }, undeclared: stock,
        foreign: { parent: 'differentGroup' },
    };
    const active = new Set(Object.keys(modules).filter(name => name !== 'inactive'));
    global.NODICS = { getRawModule: name => modules[name], isModuleActive: name => active.has(name) };
    const settings = { default: 'warehouse.operational', modules: { warehouse: { includeMembers: true } } };
    global.CONFIG = { get: () => settings };
    assert.equal(agent.getAuthorityContext('stock', 'item', {}), 'warehouse.operational');
    for (const name of ['warehouse', 'indirect', 'inactive', 'undeclared', 'foreign']) {
        assert.equal(agent.getAuthorityContext(name, 'item', {}), name + '.item');
    }
    assert.equal(agent.getAuthorityContext('stock', 'item', { authorityContext: 'schema.override' }), 'schema.override');
    settings.modules.stock = 'stock.staged';
    assert.equal(agent.getAuthorityContext('stock', 'item', {}), 'stock.staged');
    settings.modules.stock = false;
    assert.equal(agent.getAuthorityContext('stock', 'item', {}), 'stock.item');
    delete settings.modules.stock;
    active.delete('warehouse');
    assert.equal(agent.getAuthorityContext('stock', 'item', {}), 'stock.item');
    active.add('warehouse');
    settings.default = null;
    assert.throws(() => agent.getAuthorityContext('stock', 'item', {}), /explicit default/);
    settings.default = 'warehouse.operational';
    settings.modules.warehouse = true;
    assert.equal(agent.getAuthorityContext('stock', 'item', {}), 'stock.item');
    assert.equal(agent.getAuthorityContext('warehouse', 'item', {}), 'warehouse.operational');
});

test('installed owners derive a shared context only for declared publications and participating modules', t => {
    const previous = { CONFIG: global.CONFIG, NODICS: global.NODICS };
    t.after(() => Object.assign(global, previous));
    const family = { code: 'warehouse', publications: ['STAGED', 'OPERATIONAL'] };
    const modules = {
        'nodics.warehouse': { metaData: { name: 'nodics.warehouse', nodics: { kind: 'group', authorityContextFamily: family } } },
        storage: { metaData: {
            requiredModules: ['stock', 'inactive', 'foreign'],
            nodics: { kind: 'group', authorityContextOwner: 'nodics.warehouse' },
        } },
        stock: { parent: 'storage', metaData: { nodics: { kind: 'capability' } } },
        inactive: { parent: 'storage', metaData: { nodics: { kind: 'capability' } } },
        foreign: { parent: 'other', metaData: { nodics: { kind: 'capability' } } },
        undeclared: { parent: 'storage', metaData: { nodics: { kind: 'capability' } } },
        descendant: { parent: 'stock', metaData: { nodics: { kind: 'capability' } } },
        rates: { metaData: { nodics: { kind: 'capability', authorityContextOwner: 'nodics.warehouse' } } },
    };
    const active = new Set(Object.keys(modules).filter(name => name !== 'inactive'));
    const settings = { default: null, modules: {}, schemas: {} };
    const runtimeRole = { code: 'UNRELATED_DISPLAY_ROLE', publication: 'STAGED' };
    global.NODICS = { getRawModule: name => modules[name], isModuleActive: name => active.has(name) };
    global.CONFIG = { get: name => ({ runtimeAuthorityContexts: settings, runtimeRole })[name] };

    const resolve = (name, schema = {}) => agent.getAuthorityContext(name, 'item', schema);
    assert.equal(resolve('stock'), 'warehouse.staged');
    assert.equal(resolve('rates'), 'warehouse.staged');
    for (const name of ['inactive', 'foreign', 'undeclared', 'descendant', 'storage'])
        assert.equal(resolve(name), name + '.item');
    runtimeRole.publication = 'ONLINE';
    assert.equal(resolve('rates'), 'rates.item');
    runtimeRole.publication = 'OPERATIONAL';
    assert.equal(resolve('rates'), 'warehouse.operational');
    active.delete('nodics.warehouse');
    assert.equal(resolve('rates'), 'rates.item');
    active.add('nodics.warehouse');
    active.delete('storage');
    assert.equal(resolve('stock'), 'stock.item');
    active.add('storage');

    settings.default = 'partner.shared';
    assert.equal(resolve('stock'), 'partner.shared');
    settings.modules.storage = false;
    assert.equal(resolve('stock'), 'stock.item');
    assert.equal(resolve('rates'), 'partner.shared');
    settings.modules.stock = 'stock.override';
    assert.equal(resolve('stock'), 'stock.override');
    settings.modules.stock = false;
    assert.equal(resolve('stock'), 'stock.item');
    settings.schemas['stock.item'] = 'schema.configured';
    assert.equal(resolve('stock'), 'schema.configured');
    assert.equal(resolve('stock', { runtimeAuthority: 'schema.legacy', authorityContext: 'schema.owner' }), 'schema.owner');

    family.publications.push('OPERATIONAL');
    assert.throws(() => resolve('rates'), /Invalid authority context family/);
});

test('shared participants need one active family for their publication and preserve explicit exclusions', t => {
    const previous = { CONFIG: global.CONFIG, NODICS: global.NODICS };
    t.after(() => Object.assign(global, previous));
    const staged = { code: 'content', publications: ['STAGED', 'ONLINE'], sharedModules: ['publish', 'index'] };
    const operational = { code: 'engagement', publications: ['OPERATIONAL'], sharedModules: ['publish'] };
    const modules = {
        content: { metaData: { name: 'content', nodics: { kind: 'group', authorityContextFamily: staged } } },
        engagement: { metaData: { name: 'engagement', nodics: { kind: 'group', authorityContextFamily: operational } } },
        publish: { metaData: { nodics: { kind: 'publish' } } },
        index: { metaData: { requiredModules: ['config', 'foreign'], nodics: { kind: 'group' } } },
        config: { parent: 'index', metaData: { nodics: { kind: 'capability' } } },
        foreign: { parent: 'separate', metaData: { nodics: { kind: 'capability' } } },
        unrelated: { parent: 'index', metaData: { nodics: { kind: 'capability' } } },
    };
    const active = new Set(Object.keys(modules));
    global.NODICS = {
        getRawModule: name => modules[name],
        isModuleActive: name => active.has(name),
        getActiveModules: () => [...active],
    };
    const runtimeAuthorityContexts = { modules: {}, schemas: {} };
    const runtimeRole = { publication: 'STAGED' };
    global.CONFIG = { get: name => ({ runtimeAuthorityContexts, runtimeRole })[name] };
    const resolve = name => agent.getAuthorityContext(name, 'item', {});

    assert.equal(resolve('publish'), 'content.staged');
    assert.equal(resolve('config'), 'content.staged');
    for (const name of ['index', 'foreign', 'unrelated'])
        assert.equal(resolve(name), name + '.item');
    active.delete('index');
    assert.equal(resolve('config'), 'config.item');
    active.add('index');
    runtimeAuthorityContexts.modules.index = false;
    assert.equal(resolve('config'), 'config.item');
    assert.equal(resolve('publish'), 'content.staged');
    runtimeAuthorityContexts.modules.publish = false;
    assert.equal(resolve('publish'), 'publish.item');
    delete runtimeAuthorityContexts.modules.publish;

    runtimeRole.publication = 'OPERATIONAL';
    assert.equal(resolve('publish'), 'engagement.operational');
    assert.equal(resolve('config'), 'config.item');
    staged.publications.push('OPERATIONAL');
    assert.equal(resolve('publish'), 'publish.item', 'a co-host cannot select an authority by activation order');
    runtimeAuthorityContexts.modules.publish = 'explicit.operational';
    assert.equal(resolve('publish'), 'explicit.operational');
    runtimeAuthorityContexts.schemas['publish.item'] = 'explicit.schema';
    assert.equal(resolve('publish'), 'explicit.schema');
});

test('enrolled WCMS packages select their family while the exact WCMS capability keeps its own scope', t => {
    const Registry = require('../../nConfig/bin/nodics');
    const owner = require('../../../../nodics.wcms/package.json');
    const previous = { CONFIG: global.CONFIG, NODICS: global.NODICS };
    t.after(() => Object.assign(global, previous));
    const runtime = new Registry();
    global.NODICS = runtime;
    const role = { publication: 'STAGED' };
    const policy = { default: null, modules: {}, schemas: {} };
    global.CONFIG = { get: key => ({ runtimeAuthorityContexts: policy, runtimeRole: role })[key] };
    const enrolled = ['cms', 'editorial', 'media', 'wcmsExperience'];
    const packages = { [owner.name]: { name: owner.name, metaData: owner } };
    for (const name of [...enrolled, 'wcms', 'cmsStaged']) {
        const metaData = require('../../../../nodics.wcms/modules/' + name + '/package.json');
        packages[name] = { name, parent: owner.name, metaData };
    }
    runtime.addRawModules(packages);
    runtime.setActiveModules(Object.keys(packages));
    assert.equal(runtime.resolveConfigurationModuleName('wcms'), 'wcms');
    for (const publication of ['STAGED', 'ONLINE', 'OPERATIONAL']) {
        role.publication = publication;
        for (const name of Object.keys(packages)) {
            const context = enrolled.includes(name) && publication !== 'OPERATIONAL'
                ? 'wcms.' + publication.toLowerCase() : name + '.item';
            assert.deepEqual(agent.buildAuthorityClaims(name, { rawSchema: { item: { model: true, service: { enabled: true } } } }),
                ['schema', 'service'].map(kind => ({ kind, moduleName: name, claimName: 'item', authorityContext: context })));
        }
    }
    role.publication = 'STAGED';
    runtime.setActiveModules(Object.keys(packages).filter(name => name !== owner.name));
    assert.equal(agent.getAuthorityContext('cms', 'item', {}), 'cms.item');

    runtime.setActiveModules(Object.keys(packages));
    const unrelated = { name: 'wcms', metaData: { name: 'wcms', nodics: { kind: 'group',
        authorityContextFamily: { code: 'exact', publications: ['STAGED'] } } } };
    runtime.addRawModules({ ...packages, wcms: unrelated });
    assert.equal(agent.getAuthorityContext('cms', 'item', {}), 'wcms.staged');
    assert.equal(agent.getAuthorityFamilyContext('wcms', 'STAGED', 'cms'), 'exact.staged');
    const withoutFamily = { ...packages, wcms: unrelated };
    delete withoutFamily[owner.name];
    runtime.addRawModules(withoutFamily);
    assert.equal(agent.getAuthorityContext('cms', 'item', {}), 'cms.item');
    runtime.addRawModules({ ...packages, [owner.name]: { name: owner.name, metaData: { ...owner, nodics: {
        ...owner.nodics, authorityContextFamily: { code: 'wcms', publications: ['INVALID'] },
    } } } });
    assert.throws(() => agent.getAuthorityContext('cms', 'item', {}), /Invalid authority context family/);
    runtime.addRawModules({ ...packages, wcms: unrelated });
    assert.equal(agent.getAuthorityFamilyContext({ family: 'missing' }, 'STAGED', 'cms'), undefined);
    assert.throws(() => agent.getAuthorityFamilyContext({ family: 'WCMS' }, 'STAGED', 'cms'), /Invalid authority context owner/);
    assert.throws(() => agent.getAuthorityFamilyContext({ family: 'wcms', module: 'wcms' }, 'STAGED', 'cms'), /Invalid authority context owner/);
    unrelated.metaData.nodics.authorityContextFamily.code = 'wcms';
    assert.throws(() => agent.getAuthorityContext('cms', 'item', {}), /Ambiguous installed configuration owner/);
    unrelated.metaData.nodics.authorityContextFamily.code = 'exact';
    runtime.addRawModules(packages);

    const other = { name: 'partner.content', metaData: { name: 'partner.content', nodics: {
        kind: 'group', authorityContextFamily: { code: 'wcms', publications: ['STAGED'] },
    } } };
    const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
    const project = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-authority-family-'));
    t.after(() => fs.rmSync(project, { recursive: true, force: true }));
    fs.writeFileSync(path.join(project, 'package.json'), JSON.stringify({ name: 'partner', nodics: { kind: 'application' } }));
    const source = path.join(project, 'modules', 'extra-family');
    fs.mkdirSync(source, { recursive: true });
    fs.writeFileSync(path.join(source, 'package.json'), JSON.stringify(other.metaData));
    runtime.init({ NODICS_HOME: path.resolve(__dirname, '../../..'), CUSTOM_HOME: project });
    runtime.setActiveModules(Object.keys(packages));
    assert.equal(runtime.getRawModule(other.name), undefined);
    assert.throws(() => agent.getAuthorityContext('cms', 'item', {}), /Ambiguous installed configuration owner/);
    assert.equal(runtime.getRawModule(other.name), undefined);
    assert.equal(agent.getAuthorityFamilyContext(owner.name, 'STAGED', 'cms'), 'wcms.staged');
    policy.modules.cms = false;
    assert.equal(agent.getAuthorityContext('cms', 'item', {}), 'cms.item');
    delete policy.modules.cms;
    assert.equal(agent.getAuthorityContext('cms', 'item', { authorityContext: 'explicit.schema' }), 'explicit.schema');
});
