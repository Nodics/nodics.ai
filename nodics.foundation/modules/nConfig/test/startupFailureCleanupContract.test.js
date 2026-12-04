/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nConfig/test/startupFailureCleanupContract
 * @description Exercises awaited startup and acquired-resource cleanup using the existing lifecycle owner.
 * @layer test
 * @owner config
 * @override Exercise project-specific behavior in the contributing module’s tests and retain the config owner checks.
 */
const assert = require('node:assert/strict');
const test = require('node:test');
const framework = require('../../../nodics');
const lifecycle = require('../src/service/DefaultRuntimeLifecycleService');

function fixture() {
    lifecycle.reset();
    let state = 'starting';
    const calls = [];
    lifecycle.LOG = { error: error => calls.push(error.message) };
    global.CONFIG = { get: name => name === 'runtimeLifecycle' ? {
        installSignalHandlers: false, contributorTimeoutMs: 15, shutdownTimeoutMs: 150
    } : undefined };
    global.NODICS = { getServerState: () => state, setServerState: value => { state = value; },
        setEndTime() {}, getStartDuration: () => 1, LOG: { info() {} } };
    global.SERVICE = { DefaultRuntimeLifecycleService: lifecycle,
        DefaultRouterService: { startServers: async () => { calls.push('listen'); } } };
    const runtime = Object.assign({}, framework, { initFramework: async () => { calls.push('init'); } });
    return { runtime, calls, state: () => state };
}

test('startup promise waits for initialization and listener completion', async () => {
    const f = fixture();
    let release;
    f.runtime.initFramework = () => new Promise(resolve => { release = resolve; });
    const started = f.runtime.start({});
    await Promise.resolve();
    assert.deepEqual(f.calls, []);
    assert.equal(f.state(), 'starting');
    release();
    assert.equal(await started, true);
    assert.deepEqual(f.calls, ['listen']);
    assert.equal(f.state(), 'started');
});

test('partial initialization closes acquired resources before rejecting the original error', async () => {
    const f = fixture();
    const original = new Error('required import failed');
    let close;
    f.runtime.initFramework = async () => {
        lifecycle.registerContributor('openedDatabase', { shutdown: () => new Promise(resolve => { close = resolve; }) });
        throw original;
    };
    let rejected = false;
    const started = f.runtime.start({}).catch(error => { rejected = true; assert.equal(error, original); });
    while (!close) await new Promise(resolve => setImmediate(resolve));
    assert.equal(rejected, false);
    assert.equal(f.state(), 'stopping');
    close();
    await started;
    assert.equal(f.state(), 'stopped');
    assert.deepEqual(f.calls, []);
});

test('listener failure drains in owner order, tolerates a cleanup failure and timeout, and retains the first error', async () => {
    const f = fixture();
    const original = new Error('listener occupied');
    SERVICE.DefaultRouterService.startServers = async () => { throw original; };
    lifecycle.registerContributor('http', { order: 100, drain: () => f.calls.push('http:drain'),
        shutdown: () => { f.calls.push('http:close'); throw new Error('close failed'); } });
    lifecycle.registerContributor('hung', { order: 200, timeoutMs: 2, shutdown: () => new Promise(() => {}) });
    lifecycle.registerContributor('database', { order: 600, shutdown: () => f.calls.push('database:close') });
    await assert.rejects(f.runtime.start({}), error => error === original);
    assert.equal(f.state(), 'stopped');
    assert(f.calls.indexOf('http:drain') < f.calls.indexOf('http:close'));
    assert(f.calls.indexOf('http:close') < f.calls.indexOf('database:close'));
    assert(f.calls.some(value => value.includes('timed out')));
    assert(f.calls.includes('close failed'));
    lifecycle.reset();
});


test('initial runtime credentials use the same approved provider path before enterprise loading', async t => {
    const config = require('..');
    const originals = {};
    for (const key of ['start', 'initUtilities', 'loadModules', 'initEntities', 'finalizeEntities', 'finalizeModules']) {
        originals[key] = config[key];
        config[key] = async () => true;
    }
    t.after(() => Object.assign(config, originals));
    const calls = [];
    global.CONFIG = { get: key => key === 'defaultTenant' ? 'company-tenant' : undefined };
    global.NODICS = { getActiveModules: () => ['profile'], isInitRequired: () => false,
        addInternalAuthToken: (tenant, token) => { assert.equal(tenant, 'company-tenant'); assert.equal(token, 'approved'); calls.push('token'); } };
    global.SERVICE = {
        DefaultScriptsHandlerService: { executePostScripts: async () => calls.push('scripts') },
        DefaultDataReleaseService: { installStartupReleases: async () => calls.push('init') },
        DefaultInternalAuthenticationProviderService: {
            fetchInternalAuthToken: async tenant => { assert.equal(tenant, 'company-tenant'); calls.push('proof-and-grant'); return { authToken: 'approved' }; },
            scheduleInternalAuthTokenRefresh: () => calls.push('renewal')
        },
        DefaultEnterpriseHandlerService: { buildEnterprises: async () => calls.push('enterprises') },
        DefaultServiceTokenService: { issue: () => assert.fail('startup must not bypass runtime approval') }
    };
    const runtime = { ...framework, executeMandatoryBootstrapServices: async () => calls.push('reconcile') };
    await runtime.initFramework({});
    assert.deepEqual(calls, ['scripts', 'init', 'reconcile', 'proof-and-grant', 'token', 'enterprises', 'renewal']);
    calls.length = 0;
    const denied = new Error('runtime grant missing');
    SERVICE.DefaultInternalAuthenticationProviderService.fetchInternalAuthToken = async () => { throw denied; };
    await assert.rejects(runtime.initFramework({}), error => error === denied);
    assert.deepEqual(calls, ['scripts', 'init', 'reconcile']);
});

test('generator callers receive the owner completion or the original refusal', async t => {
    const config = require('..');
    for (const name of ['start', 'initUtilities', 'loadModules']) {
        const original = config[name];
        config[name] = async () => true;
        t.after(() => { config[name] = original; });
    }
    const original = global.SERVICE;
    t.after(() => { global.SERVICE = original; });
    const retired = require('../../nCommon/src/service/infra/defaultInfraService');
    const methods = {
        genApp: 'generateApp', genGroup: 'generateModuleGroup', genModule: 'generateModule',
        genReactModule: 'generateReactModule', genVueModule: 'generateVueModule'
    };
    for (const [entry, member] of Object.entries(methods)) {
        global.SERVICE = { DefaultInfraService: retired };
        await assert.rejects(framework[entry]({}), /retired.*structure:plan/);
        global.SERVICE = { DefaultInfraService: { [member]: async options => options.CUSTOM_HOME } };
        assert.equal(await framework[entry]({ CUSTOM_HOME: '/test/project' }), '/test/project');
    }
});

const initializer = require('../src/service/DefaultFrameworkInitializerService');

for (const [registry, group] of [['SERVICE', 'Services'], ['FACADE', 'Facades'], ['CONTROLLER', 'Controllers']]) {
    for (const [entry, hook] of [['init', 'init'], ['finalize', 'postInit']]) {
        test(entry + group + ' awaits every invoked hook and retains the first observed error', async t => {
            const previous = global[registry];
            t.after(() => { global[registry] = previous; });
            const earlier = new Error('first refusal');
            const later = new Error('later failure');
            let release;
            const seen = [];
            const service = { ...initializer, LOG: { error: (...args) => seen.push(args) } };
            global[registry] = {
                First: { [hook]: () => Promise.reject(earlier) },
                Skipped: {},
                Slow: { [hook]: () => new Promise((resolve, reject) => { release = () => reject(later); }) }
            };
            let finished = false;
            const outcome = service[entry + group]().then(
                () => assert.fail('required hook failure'),
                error => { finished = true; assert.equal(error, earlier); }
            );
            await new Promise(resolve => setImmediate(resolve));
            assert.equal(finished, false);
            release();
            await outcome;
            assert.equal(seen.length, 1);
            assert.match(seen[0][0], /Slow/);
            assert.equal(seen[0][1], later);
        });
    }
}

test('a synchronous hook failure stops new starts and already-acquiring resources are drained before rejection', async () => {
    const f = fixture();
    const original = new Error('synchronous refusal');
    const lateFailure = new Error('late cleanup failed');
    let release;
    const order = [];
    f.runtime.initFramework = () => initializer.runEntityHooks({
        Opening: { init: () => new Promise(resolve => { release = () => {
            lifecycle.registerContributor('opened-late', { shutdown: () => { order.push('close'); throw lateFailure; } });
            order.push('open'); resolve(true);
        }; }) },
        Refused: { init() { throw original; } },
        Unstarted: { init() { assert.fail('new peer started after synchronous refusal'); } }
    }, 'init');
    const guarded = assert.rejects(f.runtime.start({}), error => error === original);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(f.state(), 'starting');
    assert.deepEqual(order, []);
    release();
    await guarded;
    assert.deepEqual(order, ['open', 'close']);
    assert.equal(f.state(), 'stopped');
    assert(f.calls.includes(lateFailure.message));
    lifecycle.reset();
});

test('controller and event compatibility entry points return the actual selected owner completion', async t => {
    const previous = global.SERVICE;
    t.after(() => { global.SERVICE = previous; });
    const refused = new Error('selected owner denied');
    for (const [owner, method, entry] of [
        ['DefaultInfraService', 'buildControllers', require('../../nController').genController],
        ['DefaultEventService', 'registerEventListeners', require('../../nEvent').loadListeners]
    ]) {
        const selected = Promise.resolve({ owner });
        global.SERVICE = { [owner]: { [method]: () => selected } };
        assert.equal(entry(), selected);
        global.SERVICE[owner][method] = () => Promise.reject(refused);
        await assert.rejects(entry(), error => error === refused);
    }
});

test('Copilot registers its active service once and uses the independent API exposure setting', async t => {
    const capability = require('../../../../nodics.copilot/modules/copilotApi/src/service/defaultCopilotBackofficeCapabilityService');
    const copilot = require('../../../../nodics.copilot/modules/copilotApi');
    const before = { SERVICE: global.SERVICE, CONFIG: global.CONFIG };
    t.after(() => Object.assign(global, before));
    const seen = [];
    global.SERVICE = { DefaultCopilotBackofficeCapabilityService: capability, DefaultModuleRegistrationAgentService: {
        registerBackofficeCapabilityProvider: (...args) => seen.push(args)
    } };
    global.CONFIG = { get: () => ({ api: { enabled: false } }) };
    await initializer.initServices();
    await copilot.postInit();
    assert.deepEqual(seen, [['copilotApi', capability]]);
    assert.equal(capability.getCapability().enabled, false);
    global.CONFIG.get = () => ({ api: { enabled: true } });
    assert.equal(capability.getCapability().enabled, true);
});

test('a postInit-only module receives its owner logger and preserves artifact order and rejection', async t => {
    const fs = require('node:fs');
    const path = require('node:path');
    const os = require('node:os');
    const logger = require('../src/service/DefaultLoggerService');
    const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-module-hook-'));
    const file = path.join(temporary, 'nodics.js');
    fs.writeFileSync(file, 'module.exports = { postInit(owner) { this.LOG.debug(owner.name); if (owner.refusal) throw owner.refusal; } };');
    const module = { name: 'partnerAudit', path: temporary };
    const previous = global.NODICS;
    const original = logger.createLogger;
    const calls = [];
    t.after(() => {
        global.NODICS = previous;
        logger.createLogger = original;
        delete require.cache[file];
        fs.rmSync(temporary, { recursive: true, force: true });
    });
    global.NODICS = { getRawModule: name => { assert.equal(name, module.name); return module; } };
    logger.createLogger = name => {
        calls.push(name);
        return { debug: message => calls.push(message) };
    };
    const loader = { ...initializer, LOG: { debug() {} } };
    for (const method of ['loadServices', 'loadPipelinesDefinition', 'loadFacades', 'loadControllers']) {
        loader[method] = async definition => { assert.equal(definition, module); calls.push(method); };
    }
    await loader.loadModule(module.name);
    assert.deepEqual(calls, ['Module-partnerAudit', 'loadServices', 'loadPipelinesDefinition', 'loadFacades', 'loadControllers']);
    await loader.finalizeModule(module.name);
    assert.equal(calls.at(-1), module.name);
    module.refusal = new Error('partner finalizer refused');
    await assert.rejects(loader.finalizeModule(module.name), error => error === module.refusal);
});
