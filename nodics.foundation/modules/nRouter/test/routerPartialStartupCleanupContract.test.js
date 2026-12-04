/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nRouter/test/routerPartialStartupCleanupContract
 * @description Verifies listener rollback, ordered middleware inheritance and effective application setup.
 * @layer test
 * @owner router
 * @override Exercise both shared and dedicated Express application topologies when changing setup.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const EventEmitter = require('node:events');
const http = require('node:http');
const source = require('../src/service/router/defaultRouterService');
const config = require('../src/service/config/defaultRouterConfigurationService');
const routerModule = require('../nodics');

test('missing default app rejects the awaited router startup before registration', async t => {
    t.mock.method(process, 'exit', () => assert.fail('Only the launcher may exit after cleanup'));
    global.NODICS = { getModules: () => ({ default: {} }) };
    global.CONFIG = { get: key => key === 'servers' ? { options: { runAsDefault: true } } : undefined };
    global.SERVICE = {
        DefaultFilesLoaderService: { loadRouterFiles: () => ({}), loadFiles: () => ({}) },
        DefaultRouterInitializerService: { initializeRouters: async () => {} },
        DefaultRouterService: {
            prepareModulesConfiguration: async () => {},
            registerRouter: () => assert.fail('Invalid app configuration must prevent router registration')
        },
        DefaultRouterConfigurationService: { ...config, LOG: { debug() {}, error() {} } }
    };
    await assert.rejects(routerModule.postInit({}), /Default router application is missing/);
});

test('one failed bind closes a sibling whose listening event arrives later and opens no unconfigured HTTPS port', async () => {
    const original = new Error('occupied port');
    const created = [];
    const createServer = http.createServer;
    let registered = false;
    class Listener extends EventEmitter {
        constructor(index) { super(); this.index = index; this.listening = false; }
        listen() {
            assert(registered, 'cleanup owner is registered before resources open');
            if (this.index === 0) setImmediate(() => { this.listening = true; this.emit('listening'); });
            else process.nextTick(() => this.emit('error', original));
        }
        close(callback) { this.listening = false; this.closed = true; callback(); }
        closeAllConnections() { this.forced = true; }
    }
    const app = Object.assign(() => {}, { use() {} });
    global.NODICS = { getModules: () => ({ one: { app, moduleRouter: {} }, two: { app, moduleRouter: {} } }) };
    global.UTILS = { isRouterEnabled: () => true };
    global.CONFIG = { get: () => ({ httpDrainTimeoutMs: 5 }) };
    global.SERVICE = { DefaultRuntimeLifecycleService: { registerContributor: () => { registered = true; } } };
    const configs = {};
    const service = Object.assign({}, source, { runtimeServers: [], lifecycleContributorRegistered: false,
        LOG: { info() {}, error() {} }, getModulesPool: () => ({ isAvailableModuleConfig: () => true }),
        getModuleServerConfig: name => configs[name] ||= { running: false,
            getOptions: () => ({}), getEndpoint: () => ({ getHttpPort: () => 5000, getHttpsPort: () => undefined }),
            isServerRunning() { return this.running; }, setIsServerRunning(value) { this.running = value; } } });
    http.createServer = () => { const server = new Listener(created.length); created.push(server); return server; };
    try {
        await assert.rejects(service.startServers(), error => error === original);
        assert.equal(created.length, 2);
        assert.equal(created[0].listening, false);
        assert.equal(created[0].closed, true);
        assert.equal(created[0].forced, true);
    } finally { http.createServer = createServer; }
});

test('co-located module endpoint aliases share the consolidated default listener', async () => {
    const created = [];
    const createServer = http.createServer;
    let registered = false;
    class Listener extends EventEmitter {
        constructor() { super(); this.listening = false; }
        listen() { setImmediate(() => { this.listening = true; this.emit('listening'); }); }
        close(callback) { this.listening = false; callback(); }
    }
    const defaultApp = Object.assign(() => {}, { uses: [], use(path, router) { this.uses.push({ path, router }); } });
    const moduleApp = Object.assign(() => {}, { uses: [], use(path, router) { this.uses.push({ path, router }); } });
    global.NODICS = { getModules: () => ({
        default: { app: defaultApp, moduleRouter: { code: 'default' } },
        profile: { app: moduleApp, moduleRouter: { code: 'profile' } },
        backoffice: { app: moduleApp, moduleRouter: { code: 'backoffice' } }
    }) };
    global.UTILS = { isRouterEnabled: () => true };
    global.CONFIG = { get: () => ({ httpDrainTimeoutMs: 5 }) };
    global.SERVICE = { DefaultRuntimeLifecycleService: { registerContributor: () => { registered = true; } } };
    const endpoint = { getHttpPort: () => 4300, getHttpsPort: () => undefined };
    const configs = {};
    const descriptor = name => configs[name] ||= { running: false,
        getOptions: () => ({}), getEndpoint: () => endpoint,
        isServerRunning() { return this.running; }, setIsServerRunning(value) { this.running = value; } };
    const service = Object.assign({}, source, { runtimeServers: [], lifecycleContributorRegistered: false,
        LOG: { info() {}, error() {} }, getModulesPool: () => ({ isAvailableModuleConfig: () => true }),
        getModuleServerConfig: descriptor });
    http.createServer = () => { const server = new Listener(); created.push(server); return server; };
    try {
        await service.startServers();
        assert.equal(registered, true);
        assert.equal(created.length, 1);
        assert.deepEqual(defaultApp.uses.map(item => item.router.code), ['default', 'profile', 'backoffice']);
        assert.equal(moduleApp.uses.length, 0);
    } finally {
        await service.closeRuntimeServers(true);
        http.createServer = createServer;
    }
});

test('registration failure reaches the startup owner before later routers or persisted overrides', async t => {
    t.mock.method(process, 'exit', () => assert.fail('The launcher owns exit after cleanup'));
    const failure = new Error('route could not bind');
    const seen = [];
    global.NODICS = { getModules: () => ({
        default: { moduleRouter: {} }, disabled: {}, broken: {}, later: {}
    }) };
    global.UTILS = { isRouterEnabled: name => name !== 'disabled' };
    global.SERVICE = {
        DefaultFilesLoaderService: { loadRouterFiles: () => ({}) },
        DefaultRouterInitializerService: { initializeRouters: async () => {} },
        DefaultRouterService: { ...source, LOG: { error() {} }, prepareModulesConfiguration: async () => {},
            activateRouters: async (router, owner, name) => {
                seen.push(name);
                if (name === 'broken') throw failure;
            } },
        DefaultRouterConfigurationService: { setRawRouters() {}, getRawRouters: () => ({}),
            configureRouters: async () => {}, loadPersistedRouters: () => assert.fail('registration failed') }
    };
    await assert.rejects(routerModule.postInit({}), error => error === failure);
    assert.deepEqual(seen, ['default', 'broken']);
});

for (const runAsDefault of [false, true]) {
    test('applies common hooks once per selected Express app, runAsDefault=' + runAsDefault, () => {
        const shared = { name: 'shared' };
        const dedicated = { name: 'dedicated' };
        const inactive = { name: 'inactive' };
        const modules = {
            default: { app: shared },
            noHooks: { app: dedicated },
            withHooks: { app: dedicated },
            usesShared: {},
            inactive: { app: inactive }
        };
        const configByModule = { default: 'common', withHooks: 'specific', usesShared: 'extra' };
        global.NODICS = { getModules: () => modules };
        global.UTILS = { isRouterEnabled: name => name !== 'inactive', isBlank: value => !value };
        global.CONFIG = { get: () => ({ options: { runAsDefault } }) };
        global.SERVICE = { DefaultFilesLoaderService: { loadFiles: () => configByModule } };
        const calls = [];
        const router = { ...config, LOG: { debug() {} },
            executeRouterConfig: (app, hooks) => calls.push([app.name, hooks]) };
        router.configureRouters();
        assert.deepEqual(calls, runAsDefault
            ? [['shared', 'common'], ['shared', 'specific'], ['shared', 'extra']]
            : [['shared', 'common'], ['dedicated', 'common'], ['dedicated', 'specific'], ['shared', 'extra']]);
    });
}

test('an earlier middleware contribution survives all unused default slots', () => {
    const loader = { ...require('../../nConfig/src/service/defaultFilesLoaderService'), LOG: { debug() {} } };
    const path = require('node:path');
    const root = path.resolve(__dirname, '..');
    global.NODICS = { getIndexedModules: () => [{path: root}], getNodicsHome: () => root };
    const events = [];
    const app = { use() { events.push('use'); } };
    global.SERVICE = {
        DefaultLoggerService: { runRequestPrivacy() {} },
        DefaultHttpHardeningService: {
            applyAppProperties() { events.push('properties'); },
            applyHttpMiddleware() { events.push('hardening'); },
            getUrlencodedParserOptions() { events.push('parser'); return { extended: true }; }
        },
        DefaultRouterOperationService: { privacyParserError() {} }
    };
    const extension = ['initSession', 'initLogger', 'initCache', 'initHeaders', 'initErrorRoutes', 'initExtras'];
    const inherited = Object.fromEntries(extension.map(name => [name, () => events.push(name)]));
    const effective = loader.loadFiles('/src/router/appConfig.js', { default: { ...inherited } });
    for (const name of extension) assert.equal(effective.default[name], inherited[name]);
    config.executeRouterConfig(app, effective.default);
    assert.deepEqual(events, [
        'use', 'properties', 'hardening', 'initSession', 'initLogger', 'initCache',
        'parser', 'use', 'initHeaders', 'initErrorRoutes', 'initExtras'
    ]);
});
