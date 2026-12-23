/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/** @module router/test/apiExposureOwnershipContract @description Proves explicit capability category ownership and broad exposure policy overrides without changing route authorization. @layer test @owner router
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const acorn = require('acorn');
const bindings = require('../../nConfig/src/service/defaultConfigurationBindingService');
const configUtils = require('../../nConfig/src/utils/utils');
const pipeline = require('../src/service/request/defaultRequestHandlerPipelineService');
const root = path.resolve(__dirname, '../../../..');
function visit(node, action) {
    if (!node || typeof node !== 'object') return;
    action(node);
    for (const item of Object.values(node))
        if (Array.isArray(item)) item.forEach((child) => visit(child, action));
        else if (item && typeof item === 'object') visit(item, action);
}
function routers(directory, result = []) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        if (['node_modules', '.git', 'generated', 'gen', 'dist', 'data', 'test', 'llm'].includes(entry.name))
            continue;
        const file = path.join(directory, entry.name);
        if (entry.isDirectory()) routers(file, result);
        else if (file.includes('/src/router/') && file.endsWith('.js')) result.push(file);
    }
    return result;
}
function apiPolicies(owner) {
    const directory = path.join(owner, 'config');
    const file = path.join(directory, 'properties.js');
    if (!fs.existsSync(file)) return {};
    const properties = require(file);
    if (!properties.apiExposure?.categories) return {};
    return bindings.resolveLayeredProperty(
        [{ directory, properties }],
        'apiExposure.categories',
        {
            environmentVariables: {},
            readRuntimeProperty: (_, property) =>
                property.join('.') === 'runtimeRole.publication' ? 'OPERATIONAL' : undefined
        }
    );
}

test('literal API categories declare policy in the owning capability, a required capability, the functional group or nRouter', () => {
    const shared = require('../config/properties').apiExposure.categories;
    const index = configUtils.readInstalledSourceIndex({ framework: root, project: root });
    const resolveSource = configUtils.createInstalledSourceResolver(undefined, index);
    const selectedSource = name =>
        resolveSource(configUtils.resolveConfigurationModuleName(name, index.modules));
    const violations = [];
    let count = 0;
    for (const file of routers(root)) {
        const source = fs.readFileSync(file, 'utf8');
        const owner = file.split('/src/router/')[0];
        const group = path.join(root, path.relative(root, owner).split(path.sep)[0]);
        const metadataPath = path.join(owner, 'package.json');
        const metadata = fs.existsSync(metadataPath) ? require(metadataPath) : {};
        const policies = { ...shared };
        for (const name of metadata.requiredModules || []) {
            Object.assign(policies, apiPolicies(selectedSource(name).path));
        }
        for (const name of metadata.nodics?.extends || []) {
            const parent = resolveSource(configUtils.resolveModuleExtension(name, index.modules)).path;
            if (path.dirname(parent) === root) Object.assign(policies, apiPolicies(parent));
        }
        Object.assign(policies, apiPolicies(group), apiPolicies(owner));
        visit(acorn.parse(source, { ecmaVersion: 'latest' }), (node) => {
            if (node.type !== 'Property' || (node.key.name || node.key.value) !== 'apiExposure') return;
            const value =
                node.value.type === 'Literal'
                    ? node.value
                    : node.value.type === 'ObjectExpression'
                      ? node.value.properties.find((item) => (item.key.name || item.key.value) === 'category')
                            ?.value
                      : null;
            if (!value || typeof value.value !== 'string') return;
            count++;
            const inherited = node.value.type === 'ObjectExpression' && node.value.properties.some(item =>
                (item.key.name || item.key.value) === 'requireAdmission' && item.value.value === false);
            const policy = policies[value.value] ?? (inherited ? {} : undefined);
            if (!policy || typeof policy !== 'object' || Array.isArray(policy) || (Object.prototype.hasOwnProperty.call(policy, 'enabled') && typeof policy.enabled !== 'boolean') || (Object.prototype.hasOwnProperty.call(policy, 'inheritUnknown') && typeof policy.inheritUnknown !== 'boolean'))
                violations.push(path.relative(root, file) + ': ' + value.value);
        });
    }
    assert.ok(count > 100, 'inspect the actual route inventory');
    assert.deepEqual(violations, []);
});
test('unknown categories follow default exposure; explicit deployment and node overrides remain authoritative', (t) => {
    const original = global.CONFIG;
    t.after(() => { if (original === undefined) delete global.CONFIG; else global.CONFIG = original; });
    let exposure = {
        default: { enabled: true },
        categories: { sample: { enabled: true } },
    };
    global.CONFIG = { get: () => exposure };
    assert.equal(pipeline.isApiExposureEnabled('sample'), true);
    assert.equal(pipeline.isApiExposureEnabled('absent'), true);
    exposure.categories.sample.enabled = false;
    assert.equal(pipeline.isApiExposureEnabled('sample'), false);
    exposure.categories.sample.enabled = 'true';
    assert.equal(pipeline.isApiExposureEnabled('sample'), false);
    exposure.unknown = { enabled: false };
    assert.equal(pipeline.isApiExposureEnabled('absent'), false, 'explicit compatibility policy can still deny unknown categories');
    exposure = undefined;
    assert.equal(pipeline.isApiExposureEnabled('absent'), false);
});

test('owner declarations inherit actual router defaults without granting public access', (t) => {
    const original = global.CONFIG;
    t.after(() => { if (original === undefined) delete global.CONFIG; else global.CONFIG = original; });
    const defaults = require('../config/properties').apiExposure;
    const exposure = { ...defaults, categories: { ...defaults.categories }, unknown: { enabled: false } };
    global.CONFIG = { get: () => exposure };
    assert.equal(pipeline.isApiExposureEnabled('dataImport'), false);
    for (const routes of [require('../../nData/nImport/import/src/router/routers'), require('../../nSystem/src/router/routers')]) {
        const selected = Object.values(routes).flatMap(groups => Object.values(groups).flatMap(group => Object.values(group)))
            .filter(route => route.apiExposure?.category === 'dataImport');
        assert.ok(selected.length);
        for (const route of selected) {
            assert.equal(pipeline.isApiExposureEnabled('dataImport', { route }), true);
            assert.equal(pipeline.isApiExposureEnabled('dataImport', { route, requireAdmission: true }), false);
            exposure.categories.dataImport = { enabled: false };
            assert.equal(pipeline.isApiExposureEnabled('dataImport', { route }), false);
            delete exposure.categories.dataImport;
        }
    }
    exposure.categories.dataExport = require('../../nData/nExport/export/config/properties').apiExposure.categories.dataExport;
    assert.equal(pipeline.isApiExposureEnabled('dataExport'), false, 'unselected export stays closed under the broad default');
    const originalLodash = global._;
    global._ = require('lodash');
    t.after(() => { if (originalLodash === undefined) delete global._; else global._ = originalLodash; });
    assert.equal(pipeline.isPublicRequest({ apiExposure: { category: 'dataImport' } }), false);
    exposure.default = { enabled: false };
    assert.equal(pipeline.isApiExposureEnabled('dataImport'), false);
    exposure.categories.dataImport = { enabled: true };
    assert.equal(pipeline.isApiExposureEnabled('dataImport'), true);
    exposure.categories.dataImport = {};
    for (const value of [undefined, {}, { enabled: 'true' }, { enabled: null }]) {
        exposure.default = value;
        assert.equal(pipeline.isApiExposureEnabled('dataImport'), false);
        assert.equal(pipeline.isApiExposureEnabled('unregistered'), false);
    }
});


test('the shared gate and Profile policy compose on the same runtime with a separate opt-in', (t) => {
    const previous = global.CONFIG;
    t.after(() => { if (previous === undefined) delete global.CONFIG; else global.CONFIG = previous; });
    const defaults = require('../config/properties').apiExposure;
    const profile = require(path.join(root, 'nodics.platform/modules/profile/config/properties')).apiExposure;
    const discovery = require(path.join(root, 'nodics.discovery/modules/discoveryConfig/config/properties')).apiExposure;
    const merge = require('../../nConfig/src/service/defaultConfigurationBindingService').merge;
    for (const owner of [profile, discovery]) assert.equal(owner?.categories?.moduleInternal, undefined);
    const configuration = merge(merge(defaults, profile || {}), discovery || {});
    global.CONFIG = { get: () => configuration };
    assert.equal(pipeline.isApiExposureEnabled('moduleInternal'), true);
    assert.equal(pipeline.isApiExposureEnabled('profileInternal'), false);
    configuration.unknown = { enabled: false };
    assert.equal(pipeline.isApiExposureEnabled('moduleInternal'), false);
    configuration.categories.profileInternal = { enabled: true };
    assert.equal(pipeline.isApiExposureEnabled('profileInternal'), true);
    assert.equal(pipeline.isApiExposureEnabled('moduleInternal'), false);
});

test('neutral category inheritance validates metadata and preserves ordinary declared-category behavior', (t) => {
    const previous = global.CONFIG;
    t.after(() => { if (previous === undefined) delete global.CONFIG; else global.CONFIG = previous; });
    const exposure = { default: { enabled: true }, unknown: { enabled: false }, categories: { normal: {}, neutral: { inheritUnknown: true } } };
    global.CONFIG = { get: () => exposure };
    assert.equal(pipeline.isApiExposureEnabled('normal'), true, 'existing declared categories still inherit the common default');
    assert.equal(pipeline.isApiExposureEnabled('neutral'), false);
    for (const value of ['true', 1, null, {}]) {
        exposure.categories.neutral.inheritUnknown = value;
        assert.equal(pipeline.isApiExposureEnabled('neutral'), false, 'invalid inheritance declaration is denied');
    }
    exposure.categories.neutral.inheritUnknown = true;
    for (const defaultValue of [undefined, {}, { enabled: false }, { enabled: 'true' }]) {
        exposure.default = defaultValue;
        delete exposure.unknown;
        assert.equal(pipeline.isApiExposureEnabled('neutral'), false);
    }
});

test('malformed explicit category policies cannot fall through to enabled defaults', t => {
    const previous = global.CONFIG;
    t.after(() => { if (previous === undefined) delete global.CONFIG; else global.CONFIG = previous; });
    const exposure = { default: { enabled: true }, categories: { sample: {} } };
    global.CONFIG = { get: () => exposure };
    for (const invalid of [null, false, true, 0, 'enabled', []]) {
        exposure.categories.sample = invalid;
        assert.equal(pipeline.isApiExposureEnabled('sample'), false, 'invalid category is a denial, not an omitted default');
    }
});

test('Profile browser routes require exact selected admission before special authentication handlers', (t) => {
    const previous = { CONFIG: global.CONFIG, CLASSES: global.CLASSES, _: global._ };
    t.after(() => Object.assign(global, previous));
    global._ = require('lodash');
    global.CLASSES = { NodicsError: class extends Error {
        constructor(code, message) { super(message); this.code = code; }
    } };
    const profile = require('../../../../nodics.platform/modules/profile/config/properties');
    const routes = require('../../../../nodics.platform/modules/profile/src/router/routers').profile.authenticate;
    const category = 'profileCustomerBrowserSession';
    const exposed = { default: { enabled: true }, categories: structuredClone(profile.apiExposure.categories) };
    const properties = { apiExposure: exposed, profileCustomerBrowserSession: {} };
    global.CONFIG = { get: key => properties[key] };

    const nodes = require('../src/pipelines/pipelines').requestHandlerPipeline;
    assert.equal(nodes.startNode, 'validateApiExposure');
    assert.equal(nodes.nodes.parseBody.success, 'handleSpecialRequest');
    const router = routes.authenticateCustomerBrowser;
    assert.deepEqual(router.apiExposure, { category, requireAdmission: true });
    assert.equal(router.handler, 'DefaultCustomerBrowserSessionController');
    const handoff = routes.prepareExternalBrowserSession;
    assert.deepEqual(handoff.apiExposure, { category, requireAdmission: true });
    assert.equal(handoff.secured, true);
    assert.deepEqual(handoff.authTokenTypes, ['service']);
    assert.equal(handoff.permission, 'profile.externalIdentity.prepare');
    assert.equal(routes.externalDestination.apiExposure, undefined);

    let error;
    pipeline.validateApiExposure({ router }, {}, {
        nextSuccess: () => assert.fail('Unselected browser route reached the authentication branch'),
        error: (_request, _response, failure) => { error = failure; },
    });
    assert.equal(error?.code, 'ERR_AUTH_00003');
    const ownerCategory = exposed.categories[category];
    delete exposed.categories[category];
    assert.equal(pipeline.isApiExposureEnabled(category), true, 'Compatibility default would otherwise enable absent categories');
    assert.equal(pipeline.isApiExposureEnabled(category, { requireAdmission: true }), false);
    exposed.categories[category] = ownerCategory;

    exposed.categories[category].receiverSelected = true;
    assert.equal(pipeline.isApiExposureEnabled(category), true);
    assert.equal(pipeline.isApiExposureEnabled('profileEmployeeBrowserSession'), false);
    properties.profileCustomerBrowserSession.enabled = false;
    assert.equal(pipeline.isApiExposureEnabled(category), false);
    properties.profileCustomerBrowserSession.enabled = true;
    exposed.categories[category].enabled = false;
    assert.equal(pipeline.isApiExposureEnabled(category), false);
    delete exposed.categories[category].enabled;
    delete exposed.categories[category].receiverSelected;
    assert.equal(pipeline.isApiExposureEnabled(category), true, 'Explicit legacy opt-in still works');
});
