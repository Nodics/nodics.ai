/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
/** @module nService/test/runtimeCredentialLifecycleContract @description Verifies explicit runtime identities, bounded tenant renewal, expiry-aware scheduling and drain completion. @layer test @owner nService
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { clientRequests, serviceClient } = require('../src/utils/utils');
const source = require('../src/service/authentication/defaultInternalAuthenticationProviderService');
global.CLASSES = { NodicsError: class NodicsError extends Error { constructor(code, message) { super(message || code); } } };
const configuration = { runtimeIdentity: { instanceCode: 'jobs-1' }, authSecurity: { internalToken: { maximumLifetimeSeconds: 300, renewalConcurrency: 2 }, jwt: { serviceTokenRefreshIntervalMs: 600000 } } };
global.CONFIG = { get: key => configuration[key] };
global.NODICS = { getEnvironmentName: () => 'warehouse.project', getSelectedEnvironmentName: () => 'qa', getServerName: () => 'jobs', getActiveModules: () => ['cronjob'] };
test('runtime declaration uses configured identity and refuses process-derived fallback', () => {
    assert.equal(source.buildRuntimeIdentityHeaders()['x-nodics-runtime-instance'], 'jobs-1');
    assert.equal(source.buildRuntimeIdentityHeaders()['x-nodics-project'], 'warehouse.project');
    configuration.runtimeIdentity = {}; assert.throws(() => source.buildRuntimeIdentityHeaders(), /approved instanceCode/);
    configuration.runtimeIdentity = { instanceCode: 'jobs-1' };
});
test('tenant renewal is bounded and waits for all started work before reporting a failure', async () => {
    const tokens = Object.fromEntries(Array.from({ length: 9 }, (_, i) => ['tenant-' + i, 'old']));
    NODICS.getInternalAuthTokens = () => tokens; NODICS.addInternalAuthToken = (tenant, token) => { tokens[tenant] = token; };
    let active = 0, maximum = 0, completed = 0;
    const instance = { ...source, fetchInternalAuthToken: async tenant => {
        active++; maximum = Math.max(maximum, active); await new Promise(setImmediate); active--; completed++;
        if (tenant === 'tenant-1') throw new Error('renewal-denied'); return { authToken: 'new' };
    } };
    await assert.rejects(instance.refreshInternalAuthTokens(), /renewal-denied/);
    assert.equal(maximum, 2); assert.equal(active, 0); assert.equal(completed, 9); assert.equal(tokens['tenant-1'], 'old');
});
test('renewal runs before expiry and stopping drains the in-flight batch without rescheduling', async t => {
    const originalSet = global.setTimeout, originalClear = global.clearTimeout;
    const timers = []; global.setTimeout = (fn, delay) => { const timer = { fn, delay, unref() {} }; timers.push(timer); return timer; };
    global.clearTimeout = timer => { timer.cleared = true; };
    t.after(() => { global.setTimeout = originalSet; global.clearTimeout = originalClear; });
    const token = ['e30', Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 30 })).toString('base64url'), 'signature'].join('.');
    NODICS.getInternalAuthTokens = () => ({ tenant: token });
    let release; const instance = { ...source, LOG: { error() {} }, refreshInternalAuthTokens: () => new Promise(resolve => { release = resolve; }) };
    instance.scheduleInternalAuthTokenRefresh(); assert(timers[0].delay >= 1000 && timers[0].delay <= 15000);
    timers[0].fn(); let drained = false; const stopped = instance.stopInternalAuthTokenRefresh().then(() => { drained = true; });
    await Promise.resolve(); assert.equal(drained, false); release(); await stopped; assert.equal(timers.length, 1);
    instance._refreshFailures = 10; assert.equal(instance.getInternalTokenRefreshDelay(), 30000);
});


test('revocation lookup distinguishes absent markers from unavailable or malformed authority responses', async () => {
    const authentication = require('../src/service/authentication/defaultAuthenticationProviderService');
    assert.equal(await authentication.isTokenRevoked(null), true);
    const owner = { ...authentication, findToken: async () => ({ revoked: true }) };
    assert.equal(await owner.isTokenRevoked('identifier'), true);
    owner.findToken = async () => { throw Object.assign(new Error('missing'), { code: 'ERR_CACHE_00001' }); };
    assert.equal(await owner.isTokenRevoked('identifier'), false);
    for (const failure of [new Error('provider unavailable'), new SyntaxError('invalid cached JSON'), Object.assign(new Error('channel disabled'), { code: 'ERR_CACHE_00008' })]) {
        owner.findToken = async () => { throw failure; };
        await assert.rejects(owner.isTokenRevoked('identifier'), error => error === failure);
    }
});

test('explicit remote capability requests preserve local composition and remain bounded', () => {
    configuration.runtimeIdentity = { instanceCode: 'jobs-1', remoteModules: ['profile', 'inventory', 'cronjob'] };
    assert.equal(source.buildRuntimeIdentityHeaders()['x-nodics-modules'], 'cronjob,inventory,profile');
    assert.deepEqual(NODICS.getActiveModules(), ['cronjob'], 'Remote API requests never activate source modules');
    for (const remoteModules of ['profile', ['bad/code'], Array(513).fill('profile')]) {
        configuration.runtimeIdentity.remoteModules = remoteModules;
        assert.throws(() => source.buildRuntimeIdentityHeaders(), /bounded module codes/);
    }
    configuration.runtimeIdentity = { instanceCode: 'jobs-1' };
});

test('revocation reads and writes share the configured security-stamp namespace without changing Profile ownership', async () => {
    const authentication = require('../src/service/authentication/defaultAuthenticationProviderService');
    configuration.authSecurity.securityStamp = { cacheModuleName: 'auth' };
    const namespaces = [];
    const owner = { ...authentication, findToken: async module => { namespaces.push(module); }, addToken: async module => { namespaces.push(module); } };
    assert.equal(await owner.isTokenRevoked('identifier'), true);
    await owner.revokeAccessToken({ jti: 'identifier', tenant: 'tenant-a' });
    assert.deepEqual(namespaces, ['auth', 'auth']);
    delete configuration.authSecurity.securityStamp;
    assert.equal(owner.getAuthStateCacheModuleName(), 'profile');
});

test('remote credential exchange requires verified HTTPS independently of tenant provisioning', async (t) => {
    const previous = { CONFIG: global.CONFIG, SERVICE: global.SERVICE, CLASSES: global.CLASSES };
    t.after(() => Object.assign(global, previous));
    const transport = require('../src/service/module/defaultModuleService');
    global.CLASSES = { NodicsError: class extends Error { constructor(code) { super(code); this.code = code; } } };
    const originalHeaders = { 'x-nodics-instance': 'worker' };
    const issuer = { ...require('../src/service/authentication/defaultInternalAuthenticationProviderService'),
        buildRuntimeIdentityHeaders: () => originalHeaders };
    let provisioning, origin, sent;
    global.CONFIG = { get: key => ({ profileModuleName: 'profile',
        profile: { tenantProvisioning: { enabled: provisioning } },
        defaultAuthDetail: { apiKey: 'fixture-api-key', entCode: 'enterprise-a' } })[key] };
    global.SERVICE = { DefaultModuleService: {
        isLocalModuleActive: () => false,
        buildRequest(options) {
            assert.equal(options.moduleName, 'profile');
            assert.equal(options.apiName, '/auth/token/tenant-a');
            assert.deepEqual(options.header, { ...originalHeaders, 'x-api-key': 'fixture-api-key', 'x-enterprise-code': 'enterprise-a' });
            assert.deepEqual(options.secureTransport, { required: true });
            assert.equal(options.followRedirects, false);
            return { ...options, uri: origin + options.apiName };
        },
        async fetch(request) {
            transport.assertSecureTransport(request);
            sent++;
            return { code: 'SUC_AUTH_00000', result: { authToken: 'fixture-token' } };
        },
    } };
    const issued = { code: 'SUC_AUTH_00000', result: { authToken: 'fixture-token' } };
    for (const receipt of [{ ...issued, success: false }, { ...issued, acknowledged: false },
        { ...issued, code: 'SUC_FIND_00000' }, { ...issued, result: { authToken: {} } }]) {
        assert.throws(() => issuer.confirmIssuedToken(receipt), { code: 'ERR_AUTH_00001' });
    }
    for (provisioning of [false, true]) {
        origin = 'http://127.0.0.1'; sent = 0;
        await assert.rejects(issuer.fetchInternalAuthToken('tenant-a'), { code: 'ERR_AUTH_00001' });
        assert.equal(sent, 0);
        origin = 'https://profile.example.test';
        assert.deepEqual(await issuer.fetchInternalAuthToken('tenant-a'), { authToken: 'fixture-token' });
        assert.equal(sent, 1);
    }
});

test('renewal reads the layered owner defaults and refuses malformed controls before issuing credentials', async t => {
    const original = global.CONFIG, nodics = global.NODICS;
    t.after(() => { global.CONFIG = original; global.NODICS = nodics; });
    const defaults = require('../../nAuth/config/properties').authSecurity;
    const policy = { internalToken: { ...defaults.internalToken }, jwt: { ...defaults.jwt } };
    global.CONFIG = {get: key => key === 'authSecurity' ? policy : 'default'};
    global.NODICS = {getInternalAuthTokens: () => ({})};
    const owner = {...source, _refreshFailures: 0, fetchInternalAuthToken() { assert.fail('unexpected credential issuance'); }};
    assert.ok(owner.getInternalTokenRefreshDelay() >= 1000);
    for (const invalid of [undefined, null, false, true, 0, '', Infinity]) {
        policy.internalToken.renewalConcurrency = invalid;
        await assert.rejects(owner.refreshInternalAuthTokens(), /Invalid runtime renewal concurrency/);
        policy.jwt.serviceTokenRefreshIntervalMs = invalid;
        assert.throws(() => owner.getInternalTokenRefreshDelay(), /Invalid runtime renewal interval/);
    }
    policy.jwt.serviceTokenRefreshIntervalMs = defaults.jwt.serviceTokenRefreshIntervalMs;
    for (const invalid of [undefined, null, true, 0, '300', Infinity]) {
        policy.internalToken.maximumLifetimeSeconds = invalid;
        assert.throws(() => owner.getInternalTokenRefreshDelay(), /Invalid runtime renewal interval/);
    }
});

test('discovery requires the active service and a unique peer and respects explicit narrowing', () => {
    const scopes = require('../src/service/authentication/defaultRuntimeRemoteScopeService');
    const context = { readModuleProperty: name => name === 'config' ? 'profile' :
        { enabled: true, moduleName: 'backoffice' } };
    const caller = { identity: {}, server: 'worker', modules: ['nService'], remoteModules: [], publication: 'OPERATIONAL' };
    const rows = ['profile', 'backoffice', 'orders'].map(moduleName => ({ moduleName, publication: 'OPERATIONAL', server: 'apps' }));
    const candidates = (owners = rows, settings = {}) =>
        scopes.project(caller, owners, context, (key, fallback) => settings[key] ?? fallback, () => undefined).names;
    assert.deepEqual(candidates(), ['backoffice', 'profile']);
    caller.identity.remoteModules = Object.freeze(['profile', 'backoffice']);
    assert.deepEqual(candidates([...rows].reverse()), ['backoffice', 'profile']);
    assert.deepEqual(candidates([...rows, rows[1]]), ['profile']);
    assert.deepEqual(candidates(rows, { backofficeRegistration: { enabled: false } }), ['profile']);
    caller.identity.remoteModules = ['profile', 'orders'];
    assert.deepEqual(candidates(), ['profile']);
    caller.identity.remoteModules = [];
    assert.deepEqual(candidates(), []);
    for (const invalid of [['profile', 'profile'], ['@unknown'], 'profile']) {
        caller.identity.remoteModules = invalid;
        assert.throws(() => candidates(), /Invalid/);
    }
    caller.identity = {};
    caller.modules = [];
    assert.deepEqual(candidates(), []);
});

test('Workflow scope sorts eligible owners independently of placement order and excludes unreviewed or redirected actions', () => {
    const scopes = require('../src/service/authentication/defaultRuntimeRemoteScopeService');
    const targets = ['cms', 'digitalCore', 'editorial', 'inventory', 'media', 'pricing', 'product', 'promotion', 'rulesApi', 'tax'];
    const declarations = {};
    const owners = [];
    for (const moduleName of targets) {
        const root = ['editorial', 'cms', 'media'].includes(moduleName) ? 'nodics.wcms/modules' :
            moduleName === 'rulesApi' ? 'nodics.rulesEngine/modules' :
            moduleName === 'digitalCore' ? 'nodics.commerce/modules/digitalCommerce/modules' :
                'nodics.commerce/modules/baseCommerce/modules';
        const { definitions } = require('../../../../' + root + '/' + moduleName + '/config/properties').process.actionAdapters;
        declarations[moduleName] = structuredClone(definitions);
        const publications = new Set(Object.values(definitions).map(action =>
            (action.remote || action.callbackTarget).targetAuthority.publication));
        for (const publication of publications) owners.push({ moduleName, publication, server: 'owner' });
    }
    const context = { readModuleProperty: owner => declarations[owner] };
    declarations.product['unreviewed.applyDecision'] = { remote: { target: 'unreviewed' } };
    const runtime = { identity: {}, server: 'jobs', modules: ['workflow'], remoteModules: [] };
    const project = (caller, rows) => scopes.project(caller, rows, context, undefined, () => undefined);
    const collect = () => project(runtime, owners).names;
    assert.deepEqual(project(runtime, owners).integrations, [], 'no receiver source can supply a service permission');
    assert.deepEqual(collect(), targets);
    assert.deepEqual(project(runtime, owners.slice(1)).names, targets.slice(1));
    assert.deepEqual(project({ ...runtime, modules: [] }, owners).names, []);
    const product = declarations.product['product.applyPublicationDecision'];
    const other = structuredClone(product);
    other.remote.target = 'catalogue';
    declarations.catalogue = { 'catalogue.applyPublicationDecision': other };
    const staged = { moduleName: 'catalogue', publication: 'STAGED', server: 'secondary' };
    assert.deepEqual(project(runtime, [staged, ...owners]).names, ['catalogue', ...targets]);
    assert.deepEqual(project(runtime, [{ ...staged, publication: 'OPERATIONAL' }]).names, []);
    assert.deepEqual(project(runtime, [staged, { ...staged, server: 'other' }]).names, []);
    other.enabled = false;
    assert.deepEqual(project(runtime, [staged]).names, []);
    for (const change of [{ governedOnly: true }, { apiName: '/internal/products/listings' }, { target: 'foreign' }, { targetAuthority: { publication: 'ONLINE' } }]) {
        declarations.product['product.applyPublicationDecision'] = { remote: { ...product.remote, ...change } };
        assert.throws(collect, /Changed reviewed/);
    }
    delete declarations.product['product.applyPublicationDecision'];
    assert.deepEqual(collect(), targets.filter(name => name !== 'product'), 'an absent action cannot contribute a target');
    declarations.product['product.applyPublicationDecision'] = { remote: { ...product.remote, requiresCompletedTask: false } };
    assert.deepEqual(collect(), targets.filter(name => name !== 'product'));
    declarations.product['product.applyPublicationDecision'] = product;
    assert.deepEqual(project(runtime, [...owners].reverse()).names, targets, 'registration order cannot change signed scope');
});

test('Workflow orders actual actions without granting unrelated, disabled, subject-only or foreign callbacks', () => {
    const registry = require('../../../../nodics.process/modules/workflow/src/service/operation/defaultProcessActionAdapterRegistryService');
    const declarations = {
        'owner.finish': { requiresScheduledTrigger: true, remote: {
            target: 'owner', apiName: '/workflow/actions/finish', targetAuthority: { publication: 'OPERATIONAL' }
        } },
        'owner.manual': { remote: { target: 'owner', apiName: '/workflow/actions/manual' } },
        'owner.private': { remote: { governedOnly: true } },
        'different.finish': { requiresScheduledTrigger: true },
    };
    const action = declarations['owner.finish'];
    const read = () => declarations;
    const placements = [{ moduleName: 'owner', publication: 'OPERATIONAL' }];
    const selected = () => [{ read: () => declarations }];
    const project = (reverse, peers = selected) => registry.reviewedRemoteTargets(read, placements, peers, reverse)
        .map(item => item.operation);
    assert.deepEqual(project(), ['finish']);
    assert.deepEqual(project('other'), []);
    assert.deepEqual(project(false, () => [...selected(), { read: () => ({}) }]), []);
    action.scheduledSubjectPermission = 'human.schedule';
    assert.deepEqual(project(), []);
    assert.deepEqual(project(true), ['finish']);
    action.scheduledSubjectPermission = '';
    assert.deepEqual(project(true), []);
    delete action.scheduledSubjectPermission;
    action.remote.requiresCompletedTask = true;
    assert.deepEqual(project(), []);
});

test('only the active client builder projects requests and discovery never invokes unrelated owner code', () => {
    const read = serviceClient(() => ({ moduleName: 'records', apiName: '/read' }), { when: d => d.active });
    const fail = () => assert.fail('unexpected owner code at startup');
    const owner = Object.create({ inherited: read });
    Object.assign(owner, { init: fail, helper: fail, read });
    Object.defineProperty(owner, 'value', { get: fail, enumerable: true });
    const requests = (active = true, publication = 'OPERATIONAL') => clientRequests(owner, publication, { active });
    assert.deepEqual(requests(), [read()]);
    assert.deepEqual(requests(false), []);
    assert.deepEqual(requests(true, 'STAGED'), []);
    delete owner.read;
    assert.deepEqual(requests(), []);
});

test('standard enrollment requires a unique secured service route and a local caller', () => {
    const scope = require('../src/service/authentication/defaultRuntimeRemoteScopeService');
    const route = { key: '/evidence', method: 'POST', secured: true, authTokenTypes: ['service'], permission: 'record.read' };
    const probe = { ...scope, source: (owner, file) => {
        if (file === 'src/router/routers.js') return { receiver: { records: { read: route } } };
        if (owner === 'caller') return { fetchRecord: serviceClient(() => ({ moduleName: 'receiver', apiName: '/evidence' })) };
    } };
    const runtime = { identity: {}, server: 'a', publication: 'OPERATIONAL', modules: ['caller'], remoteModules: [] };
    const peers = ['profile', 'receiver'].map(moduleName => ({ server: 'b', moduleName, publication: 'OPERATIONAL' }));
    const project = (rows = peers) => probe.project(runtime, rows, {}, undefined, name => name).integrations;
    assert.deepEqual(project(), [{ name: 'receiver', permissions: ['record.read'] }]);
    assert.deepEqual(project([...peers, peers[1]]), []);
    assert.deepEqual(project([...peers, { ...peers[0], moduleName: 'caller' }]), []);
    runtime.identity.remoteModules = [];
    assert.deepEqual(project(), []);
    delete runtime.identity.remoteModules;
    for (const change of [{ method: 'GET' }, { authTokenTypes: ['access'] }, { permission: '*' }, { secured: false }, { active: false }]) {
        const previous = { ...route };
        Object.assign(route, change);
        assert.throws(() => project(), /Invalid service/);
        Object.assign(route, previous);
    }
});

test('only active owner requests on their unique peer can seed service permissions', () => {
    const scope = require('../src/service/authentication/defaultRuntimeRemoteScopeService');
    const route = { key: '/evidence', method: 'POST', secured: true, authTokenTypes: ['service'], permission: 'record.read' };
    const router = { receiver: { records: { read: route, write: { ...route, key: '/change', permission: 'record.write' } } } };
    const caller = { fetchRecord: serviceClient(() => ({ moduleName: 'receiver', apiName: route.key }), { authority: 'records.target' }) };
    const probe = { ...scope, source: (name, file) => file === 'src/router/routers.js' ? router :
        name === 'caller' ? caller : undefined };
    const runtime = { identity: {}, server: 'jobs', environment: 'deployment', publication: 'OPERATIONAL', modules: ['caller'], remoteModules: [] };
    const peers = ['profile', 'receiver'].map(moduleName =>
        ({ moduleName, publication: 'OPERATIONAL', server: 'renamed', environment: runtime.environment }));
    const authority = { publication: 'OPERATIONAL', server: 'renamed', environment: 'deployment' };
    const project = (entry = () => true) => probe.project(runtime, peers,
        { readModuleProperty: () => authority }, undefined, name => name, { entry }).integrations;
    assert.deepEqual(project(), [{ name: 'receiver', permissions: ['record.read'] }]);
    assert.deepEqual(project(() => false), []);
    authority.server = 'other';
    assert.deepEqual(project(), []);
    authority.server = 'renamed';
    authority.environment = 'other';
    assert.deepEqual(project(), []);
    authority.environment = runtime.environment;
    runtime.remoteModules.push('caller');
    assert.deepEqual(project(), []);
    runtime.remoteModules = [];
    runtime.modules.push('receiver');
    peers[1].server = runtime.server;
    assert.deepEqual(project(), []);
});

test('provider selection requires the exact namespace, path, authority and contributing module', () => {
    const scope = require('../src/service/authentication/defaultRuntimeRemoteScopeService');
    const selector = { moduleName: 'provider', namespace: 'orders', path: ['source'] };
    const target = { moduleName: 'provider', targetAuthority: { publication: 'OPERATIONAL' } };
    const resolve = (list, active = true) => scope.contribution('orders.source.owner', list, () => target, () => active);
    assert.deepEqual(resolve([selector]), target);
    assert.equal(resolve([]), undefined);
    assert.equal(resolve([selector], false), undefined);
    assert.equal(resolve([{ ...selector, path: ['other'] }]), undefined);
    assert.equal(resolve([{ ...selector, namespace: 'products' }]), undefined);
    assert.throws(() => resolve([selector, selector]), /Ambiguous/);
    assert.throws(() => resolve([{ ...selector, moduleName: 'redirect' }]), /Unexpected/);
    target.targetAuthority.publication = 'STAGED';
    assert.throws(() => resolve([selector]), /Unexpected/);
});

test('first-use requests follow the effective client gates and keep listing independent from sale', () => {
    const product = require('../../../../nodics.commerce/modules/baseCommerce/modules/product/src/utils/utils');
    const digital = require('../../../../nodics.commerce/modules/digitalCommerce/modules/digitalCore/src/utils/utils');
    const defaults = require('../../../../nodics.commerce/modules/digitalCommerce/modules/digitalCore/config/properties').digitalCore;
    const integration = require('../../../../nodics.accelerators/modules/waste/modules/eWaste/config/properties');
    const waste = require('../../../../nodics.accelerators/modules/waste/modules/eWaste/src/utils/utils');
    const ownership = { ...defaults.digitalOwnership, ...integration.digitalCore.digitalOwnership };
    const proof = { ...require('../../../../nodics.commerce/modules/baseCommerce/modules/product/config/properties')
        .product.marketplaceAuthoring.intentSource, ...integration.product.marketplaceAuthoring.intentSource };
    const routes = require('../../../../nodics.accelerators/modules/waste/modules/eWaste/src/router/routers');
    let employee = true, evidence = true;
    const properties = {
        marketplaceAuthoring: { catalogVersion: null },
        digitalOwnership: ownership,
        'bundles.carbon': defaults.bundles.carbon,
        'marketplace.digitalOwnership': { ...integration.eWaste.marketplace.digitalOwnership, qualified: false }
    };
    let listable = true;
    const discovery = {
        setting: (owner, namespace, key) => properties[key],
        contributions: [{ moduleName: 'eWaste', namespace: 'digitalCore', path: ['digitalOwnership'] }],
        contribution: path => path === 'product.marketplaceAuthoring.intentSource' ? proof :
            path.split('.').reduce((row, part) => row?.[part], integration),
        ownerRoute: (name, group, key) => routes[name][group][key],
        receiverEnabled: () => true,
        acceptsEmployee: () => employee,
        callback: () => false,
        available: () => false,
        accepts: (name, route) => name === 'product' ? evidence :
            route.controller !== 'DefaultEWasteDigitalListingController' || listable
    };
    const calls = (entry, moduleName, role = 'OPERATIONAL') => clientRequests(entry, role, discovery)
        .filter(item => item.moduleName === moduleName).map(item => item.apiName);
    assert.deepEqual(calls(product, 'eWaste', 'STAGED'), ['/internal/listing-requests/proof']);
    employee = false;
    assert.equal(calls(product, 'eWaste', 'STAGED').length, 1);
    evidence = false;
    assert.deepEqual(calls(product, 'eWaste', 'STAGED'), []);
    employee = true;
    assert.equal(calls(product, 'eWaste', 'STAGED').length, 1);
    const timeout = proof.timeoutMs;
    proof.timeoutMs = 0;
    assert.deepEqual(calls(product, 'eWaste', 'STAGED'), []);
    proof.timeoutMs = timeout;
    properties.marketplaceAuthoring.enabled = false;
    assert.deepEqual(calls(product, 'eWaste', 'STAGED'), []);
    properties.marketplaceAuthoring = { catalogVersion: 'current' };
    assert.deepEqual(calls(product, 'eWaste', 'STAGED'), []);
    properties.marketplaceAuthoring.enabled = true;
    assert.deepEqual(calls(product, 'eWaste'), []);
    assert.equal(calls(digital, 'wasteCarbon').length, 5);
    assert.deepEqual(calls(digital, 'eWaste'), ['/internal/digital-sales/:phase', '/internal/digital-listings/:phase']);
    properties['bundles.carbon'] = { ...defaults.bundles.carbon, qualified: false };
    assert.deepEqual(calls(digital, 'wasteCarbon'), []);
    for (const override of [{ enabled: false }, { qualified: false }, { timeoutMilliseconds: 0 }]) {
        properties.digitalOwnership = { ...ownership, ...override };
        assert.deepEqual(calls(digital, 'eWaste'), ['/internal/digital-listings/:phase']);
    }
    assert.deepEqual(calls(waste, 'profile'), ['/internal/customer-evidence']);
    discovery.receiverEnabled = () => false;
    assert.deepEqual(calls(waste, 'profile'), []);
    discovery.receiverEnabled = () => true;
    assert.deepEqual(calls(waste, 'loyaltyApi'), []);
    assert.equal(calls(waste, 'pricing').length, 1);
    listable = false;
    assert.deepEqual(calls(waste, 'profile'), []);
    assert.deepEqual(calls(waste, 'pricing'), []);
    properties['marketplace.digitalOwnership'].qualified = null;
    assert.deepEqual(calls(waste, 'profile'), ['/internal/customer-evidence']);
    assert.equal(calls(waste, 'loyaltyApi').length, 2);
});

test('recovery uses its own admitted CMS and Comms methods without granting the rest of the API', () => {
    const scope = require('../src/service/authentication/defaultRuntimeRemoteScopeService');
    const backoffice = require('../../../../nodics.platform/modules/backoffice/src/utils/utils');
    const waste = require('../../../../nodics.accelerators/modules/waste/modules/eWaste/src/utils/utils');
    const path = require('node:path');
    const discovery = { available: () => true, accepts: () => false, acceptsEmployee: () => false, setting: () => null };
    const project = (caller, name) => clientRequests(caller, 'OPERATIONAL', discovery).filter(item => item.moduleName === name);
    const admit = (name, directory, calls, active) => {
        const root = path.resolve(__dirname, '../../../..', directory);
        const routers = structuredClone(require(root + '/src/router/routers'));
        for (const group of Object.values(routers[name])) {
            for (const route of Object.values(group)) if (route.operation !== active) route.active = false;
        }
        const read = key => key === 'apiExposure' ? { default: { enabled: true } } : 'auth.internal.token.read';
        return scope.permissions(name, root, calls, undefined, [{ routers, read }]);
    };
    const cms = project(backoffice, 'cms');
    assert.equal(cms.length, 6);
    assert.equal(cms.filter(op => op.methodName === 'GET').length, 1);
    const baseline = active => admit('cms', 'nodics.wcms/modules/cms', cms, active);
    for (const op of ['status', 'initiate', 'reconcileApproval', 'installContentPack', 'rollback', 'retire'])
        assert.deepEqual(baseline(op), []);
    assert.equal(baseline('applyDecision'), null);
    const comms = calls => active => admit('commsApi', 'nodics.communication/modules/commsApi', calls, active);
    const all = project(waste, 'commsApi');
    assert.equal(all.length, 4);
    for (const op of ['diagnoseDelivery', 'resolveDelivery', 'retryDelivery', 'requestCommunication'])
        assert.deepEqual(comms(all)(op), ['communication.request']);
    assert.equal(comms(all)('inspectDelivery'), null);
    discovery.setting = () => false;
    const recovery = comms(project(waste, 'commsApi'));
    assert.deepEqual(recovery('diagnoseDelivery'), ['communication.request']);
    assert.deepEqual(recovery('resolveDelivery'), ['communication.request']);
    assert.equal(recovery('requestCommunication'), null);
    assert.equal(recovery('retryDelivery'), null);
    discovery.available = () => false;
    assert.deepEqual(project(backoffice, 'cms'), []);
    assert.deepEqual(project(waste, 'commsApi'), []);
});

test('only an admitted owner callback can request the reverse Workflow claim, never an internal start', () => {
    const scope = require('../src/service/authentication/defaultRuntimeRemoteScopeService');
    const path = require('node:path');
    const framework = path.resolve(__dirname, '../../../..');
    const locations = {
        rulesApi: 'nodics.rulesEngine/modules/rulesApi',
        editorial: 'nodics.wcms/modules/editorial',
        workflow: 'nodics.process/modules/workflow',
        digitalCore: 'nodics.commerce/modules/digitalCommerce/modules/digitalCore',
        publish: 'nodics.foundation/modules/nPublish',
        product: 'nodics.commerce/modules/baseCommerce/modules/product'
    };
    const directory = name => locations[name] && path.join(framework, locations[name]);
    const property = (name, key) => (Array.isArray(key) ? key : key.split('.'))
        .reduce((parent, field) => parent?.[field], require(directory(name) + '/config/properties'));
    const project = (name, publication, change = {}) => {
        const modules = name === 'product' ? ['publish', name] : [name];
        const peers = ['profile', 'workflow'].map(moduleName => ({ moduleName, publication: 'OPERATIONAL', server: 'peer' }));
        const callback = { moduleName: name, publication, server: 'worker' };
        const runtime = { modules, publication, server: 'worker', remoteModules: [], identity: {} };
        const receivers = row => {
            const owner = row.server === 'peer' ? 'workflow' : name;
            const routers = require(directory(owner) + '/src/router/routers');
            const definitions = { ...property(owner, 'process.actionAdapters.definitions') };
            const [key] = Object.keys(definitions);
            if (owner === name) {
                for (const code of Object.keys(definitions)) {
                    if (change.disabled || change.disableOnly === code) definitions[code] = { ...definitions[code], enabled: false };
                    if (change.missing) delete definitions[code];
                }
            }
            if (owner === name && change.redirect)
                definitions[key] = { ...definitions[key], remote: { ...definitions[key].remote, target: 'other' } };
            const read = field => {
                if (field === 'apiExposure') return { default: { enabled: true },
                    categories: { productPublicationSource: { enabled: !change.noExposure } } };
                if (field === 'authSecurity.internalToken.routePermission') return 'auth.internal.token.read';
                if (field === 'process.actionAdapters.definitions') return definitions;
                if (field === 'process.actionAdapters.enabled') return !change.adaptersOff;
            };
            if (change.denied !== owner) return [{ routers, read }];
            const other = structuredClone(routers);
            for (const group of Object.values(other[owner])) {
                for (const route of Object.values(group)) {
                    if (route.key?.startsWith('/workflow/actions/') || route.operation === 'claimRemoteAction')
                        route.active = false;
                }
            }
            return [{ routers, read }, { routers: other, read }];
        };
        const setting = key => {
            if (key === 'publish.approvalWorkflow.domains' && change.noDomains) return {};
            if (key === 'rulesEngine.approval.actionAuthority' && change.pinned)
                return { targetAuthority: { publication: 'OPERATIONAL', server: 'other' } };
            return property(name, key) ?? (name === 'product' ? property('publish', key) : undefined);
        };
        return scope.project(runtime, change.unowned ? peers : [...peers, callback],
            { readModuleProperty: property }, undefined, directory, { setting, receivers, kind: () => change.kind || 'capability' }).integrations;
    };
    const claim = [{ name: 'workflow', permissions: [] }];
    for (const [owner, role] of [['rulesApi', 'OPERATIONAL'], ['editorial', 'STAGED'],
        ['digitalCore', 'OPERATIONAL'], ['product', 'STAGED']]) {
        assert.deepEqual(project(owner, role), claim, owner);
        assert.deepEqual(project(owner, 'ONLINE'), []);
        for (const change of [{ unowned: true }, { disabled: true }, { missing: true }, { adaptersOff: true },
            { denied: owner }, { denied: 'workflow' }]) {
            assert.deepEqual(project(owner, role, change), [], owner + JSON.stringify(change));
        }
        assert.throws(() => project(owner, role, { redirect: true }), /Changed reviewed Workflow/);
    }
    for (const disableOnly of ['editorial.applyDecision', 'editorial.publishApproved'])
        assert.deepEqual(project('editorial', 'STAGED', { disableOnly }), claim);
    assert.deepEqual(project('product', 'STAGED', { kind: 'group' }), []);
    assert.deepEqual(project('product', 'STAGED', { noDomains: true }), []);
    assert.deepEqual(project('product', 'STAGED', { noExposure: true }), []);
    assert.deepEqual(project('rulesApi', 'OPERATIONAL', { pinned: true }), []);
});

test('only the requested projection on every enabled receiver can supply a first-use duty', () => {
    const scope = require('../src/service/authentication/defaultRuntimeRemoteScopeService');
    const route = { key: '/reference', method: 'GET', controller: 'Reference', operation: 'read',
        secured: true, authTokenTypes: ['service'], permissions: ['reference.public', 'reference.private'],
        apiExposure: { category: 'selected', requireAdmission: true } };
    const operation = { moduleName: 'records', apiName: route.key, methodName: 'GET', permissionPath: 'reference.public.permission' };
    const router = entry => ({ records: { references: { read: entry } } });
    const probe = { ...scope, source: (owner, path) => path === 'src/utils/utils.js' ?
        { readRecord: serviceClient(() => operation) } : router(route) };
    const runtime = { identity: {}, server: 'a', publication: 'OPERATIONAL', modules: ['caller'], remoteModules: [] };
    const peers = ['profile', 'records'].map(moduleName => ({ moduleName, publication: 'OPERATIONAL', server: 'b' }));
    const projection = (enabled, changes = {}, permission = 'reference.public') => ({
        routers: router({ ...route, ...changes }), read: key => key === 'apiExposure'
            ? { categories: { selected: { enabled } } } : permission
    });
    const project = peer => probe.project(runtime, peers, { readModuleProperty: () => 'reference.public' },
        undefined, name => name, { receivers: () => [projection(true), peer] });
    assert.deepEqual(project(projection(true)), { names: ['records'], startup: [], integrations: [
        { name: 'records', permissions: ['reference.public'] }] });
    for (const peer of [projection(false), projection(true, { active: false }), projection(true, { method: 'POST' })])
        assert.deepEqual(project(peer), { names: [], startup: [], integrations: [] });
    for (const peer of [projection(true, {}, 'reference.private'), projection(true, { operation: 'change' }),
        projection(true, { secured: false }), projection(true, { authTokenTypes: ['access'] })])
        assert.throws(() => project(peer), /Invalid service route/);
    delete operation.permissionPath;
    assert.throws(() => project(projection(true)), /Invalid service route/);
});

test('Knowledge starts require selected callers, owner assignments and a reachable trigger', () => {
    const owner = require('../../../../nodics.copilot/modules/copilotKnowledge/src/utils/utils');
    const settings = { 'api.enabled': true, 'knowledge.workflowRefresh.enabled': true,
        'knowledge.workflowRefresh.assignments': [{}], 'knowledge.workflowRefresh.manualEnabled': false,
        'knowledge.eventRefresh.enabled': true, 'knowledge.eventRefresh.publishers': [] };
    const project = (api = true) => clientRequests(owner, 'OPERATIONAL', {
        local: name => api && name === 'copilotApi', setting: (owner, namespace, key) => settings[key]
    });
    assert.deepEqual(project(), []);
    settings['knowledge.workflowRefresh.manualEnabled'] = true;
    assert.deepEqual(project().map(item => item.apiName), ['/internal/instances']);
    assert.deepEqual(project(false), []);
    settings['knowledge.workflowRefresh.manualEnabled'] = false;
    settings['knowledge.eventRefresh.publishers'] = ['source'];
    assert.equal(project().length, 1);
    settings['knowledge.eventRefresh.publishers'] = Array(101).fill('source');
    assert.deepEqual(project(), []);
    settings['knowledge.workflowRefresh.manualEnabled'] = true;
    assert.equal(project().length, 1);
    settings['knowledge.workflowRefresh.assignments'] = Array(101).fill({});
    assert.deepEqual(project(), []);
    settings['knowledge.workflowRefresh.assignments'] = [];
    assert.deepEqual(project(), []);
});

test('Profile review start and retirement follow separate effective selections', () => {
    const owner = require('../../../../nodics.platform/modules/profile/src/utils/utils');
    const configured = { ...require('../../../../nodics.platform/modules/profile/config/properties')
        .enterpriseManagement.applications.review, connectionName: 'process' };
    const calls = (review, callback = false) => clientRequests(owner, 'OPERATIONAL', {
        accepts: () => false, callback: () => callback,
        setting: (_, namespace, key) => key === 'applications.review' ? review : undefined
    }).filter(item => item.moduleName === 'workflow').map(item => item.apiName);
    assert.deepEqual(calls({ enabled: false, retirementQualified: true }), []);
    assert.deepEqual(calls({ enabled: true }), []);
    assert.deepEqual(calls({ ...configured, enabled: true, timeoutMilliseconds: 0 }), []);
    assert.deepEqual(calls({ ...configured, enabled: true }), ['/internal/instances']);
    assert.deepEqual(calls({ ...configured, enabled: true }, true),
        ['/internal/instances', '/instances/:instanceCode/actions/claim']);
    assert.deepEqual(calls({ ...configured, enabled: true, retirementQualified: true }),
        ['/internal/instances', '/internal/instances/retire-review']);
});

test('named service operations cannot reuse public, employee-only or foreign URL transports', () => {
    const { servicePost } = require('../src/utils/utils');
    const route = { method: 'POST', key: '/internal/selected', secured: true, authTokenTypes: ['service'] };
    assert.deepEqual(servicePost('partner', route), { moduleName: 'partner', apiName: route.key, methodName: 'POST' });
    for (const change of [{ secured: false }, { method: 'GET' }, { authTokenTypes: ['access'] },
        { key: '//other/internal' }, { key: '/internal/../other' }]) {
        assert.throws(() => servicePost('partner', { ...route, ...change }), /Invalid internal operation/);
    }
});

test('employee reachability requires the same owner, action and permission on every replica', () => {
    const scope = require('../src/service/authentication/defaultRuntimeRemoteScopeService');
    const route = require('../../../../nodics.commerce/modules/baseCommerce/modules/product/src/router/routers')
        .product.operator.createHumanListing;
    const peer = (change, enabled = true) => ({
        routers: { product: { operator: { createHumanListing: { ...route, ...change } } } },
        read: key => key === 'apiExposure' ? { categories: { productPublicationSource: { enabled } } } : undefined
    });
    assert.equal(scope.acceptsEmployee('product', route, [peer(), peer({}, false)]), false);
    assert.equal(scope.acceptsEmployee('product', route, [peer(), peer()]), true);
    for (const change of [{ active: false }, { controller: 'Other' }, { permission: 'other' },
        { operation: 'other' }, { authTokenTypes: ['service'] }, { apiExposure: 'other' }]) {
        assert.equal(scope.acceptsEmployee('product', route, [peer(), peer(change)]), false);
    }
    assert.equal(scope.acceptsEmployee('product', route, []), false);
});

test('Profile only requests reminder proof when its inbound service is reachable', () => {
    const owner = require('../../../../nodics.platform/modules/profile/src/utils/utils');
    const project = active => clientRequests(owner, 'OPERATIONAL', {
        setting: () => undefined,
        accepts: (name, route) => active && name === 'profile' && route.operation === 'resolve'
    }).map(operation => operation.moduleName);
    assert.deepEqual(project(true), ['commsApi', 'digitalCore']);
    assert.deepEqual(project(false), ['commsApi']);
});

test('review, recovery and retry can each settle independently of Material Value without bypassing its pin', () => {
    const waste = require('../../../../nodics.accelerators/modules/waste/modules/eWaste/src/utils/utils');
    const reward = require('../../../../nodics.waste/modules/wasteReward/src/utils/utils');
    const material = structuredClone(require('../../../../nodics.waste/modules/wasteReward/config/properties').wasteMaterialValue);
    const requests = (owner, active) => clientRequests(owner, 'OPERATIONAL', {
        available: (name, _, pin) => name === 'loyaltyApi' && !pin?.server,
        accepts: () => false,
        acceptsEmployee: (_, route) => route.controller === 'DefaultEWasteExperienceController' && route.operation === active,
        setting: (_, namespace, key) => namespace === 'wasteMaterialValue'
            ? key.split('.').reduce((row, part) => row[part], material) : undefined
    }).filter(op => op.moduleName === 'loyaltyApi').map(op => op.apiName).sort();
    const expected = ['/reward-earnings', '/wallets'];
    assert.deepEqual(requests(reward), expected);
    material.loyalty.timeoutMs = 0;
    assert.deepEqual(requests(reward), []);
    for (const trigger of ['review', 'reviewRecovery', 'retrySettlement'])
        assert.deepEqual(requests(waste, trigger), expected);
    assert.deepEqual(requests(waste, 'reviewDraftPhoto'), []);
    material.loyalty.targetAuthority.server = 'wrong';
    assert.deepEqual(requests(waste, 'review'), []);
});
