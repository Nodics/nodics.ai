/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const assert = require('assert');

/** @module redisCache/test/RedisSentinelConfigurationContract @description Verifies direct compatibility and strict Sentinel option mapping.
 * @layer test
 * @owner redisCache
 * @override Add project-specific cases in the contributing module’s test suite.
 */

const service = require('../src/service/engine/defaultRedisCacheEngineService');
const adapter = require('../src/service/engine/defaultSentinelRedisClientAdapterService');

// Layer provider defaults and exercise the key consumer without connecting to Redis.
const merge = require('lodash/merge');
const cacheConfiguration = require('../../cache/src/service/config/defaultCacheConfigurationService');
const bindings = require('../../../nConfig/src/service/defaultConfigurationBindingService');
const definitions = require('../config/properties');
const baseline = merge({}, require('../../cache/config/properties'), bindings.resolve(definitions, {}, { environmentCode: 'local' }));
const engine = baseline.cache.default.engines.redis;
assert.strictEqual(engine.enabled, null);
assert.strictEqual(engine.options.prefix, 'localRuntimeAuth');
const enabled = merge({}, engine, { enabled: true });
const overridden = merge({}, enabled, { options: { prefix: 'isolatedRuntimeAuth' } });
const key = (engineOptions, tenant) => cacheConfiguration.createStorageKey({
    channel: { channelName: 'auth', engineOptions }, tenant, key: 'session'
});
assert.strictEqual(key(enabled, 'tenantA'), 'auth_localRuntimeAuth_tenantA_session');
assert.strictEqual(key(overridden, 'tenantA'), 'auth_isolatedRuntimeAuth_tenantA_session');
assert.notStrictEqual(key(overridden, 'tenantA'), key(overridden, 'tenantB'));
assert.strictEqual(overridden.options.host, engine.options.host);
assert.strictEqual(engine.options.prefix, 'localRuntimeAuth');
assert.strictEqual(engine.enabled, null);

assert.strictEqual(service.buildSentinelOptions({ url: 'redis://127.0.0.1:6379' }), null);
const sentinelDefaults = service.buildSentinelOptions(merge({}, engine.options, {
    sentinel: { enabled: true, name: 'independent-cache', endpoints: [{ host: 'sentinel.example.test', port: 26379 }] }
}));
assert.strictEqual(sentinelDefaults.db, 0);
assert.strictEqual(sentinelDefaults.retryStrategy(1), 250);
assert.strictEqual(sentinelDefaults.retryStrategy(100), 5000);
assert.strictEqual(sentinelDefaults.connectTimeout, 10000);
assert.strictEqual(sentinelDefaults.commandTimeout, 10000);
assert.throws(() => service.buildSentinelOptions({ sentinel: { enabled: true, endpoints: [] } }), /master name/);
assert.throws(() => service.buildSentinelOptions({ sentinel: { enabled: true, name: 'nodics', endpoints: [{ host: '', port: 0 }] } }), /valid host and port/);

const options = service.buildSentinelOptions({
    database: 2,
    username: 'runtime',
    password: 'secret',
    name: 'nodics-test',
    sentinel: {
        enabled: true,
        name: 'nodics',
        endpoints: [{ host: 'sentinel-a', port: 26379 }, { host: 'sentinel-b', port: '26380' }],
        username: 'sentinel-runtime',
        password: 'sentinel-secret',
        connectTimeout: 4000,
        commandTimeout: 5000,
        retryDelayMs: 100,
        maximumRetryDelayMs: 1000,
        tls: true
    }
});

assert.deepStrictEqual(options.sentinels, [{ host: 'sentinel-a', port: 26379 }, { host: 'sentinel-b', port: 26380 }]);
assert.strictEqual(options.name, 'nodics');
assert.strictEqual(options.db, 2);
assert.strictEqual(options.connectionName, 'nodics-test');
assert.strictEqual(options.sentinelUsername, 'sentinel-runtime');
assert.strictEqual(options.sentinelPassword, 'sentinel-secret');
assert.strictEqual(options.connectTimeout, 4000);
assert.strictEqual(options.commandTimeout, 5000);
assert.deepStrictEqual(options.sentinelTLS, {});
assert.strictEqual(options.retryStrategy(100), 1000);
assert.strictEqual(typeof adapter.createSentinelClient, 'function');
assert.strictEqual(typeof adapter.adaptClient, 'function');
assert.strictEqual(typeof adapter.adaptSubscriber, 'function');
assert.strictEqual(typeof adapter.scanIterator, 'function');
assert.strictEqual(typeof adapter.subscribe, 'function');

require('node:test')('provider budgets, topology and TLS use the selected adapter settings', () => {
    const deployment = { enabled: true, name: 'fixture', endpoints: [{ host: 'fixture-sentinel', port: 26379 }] };
    assert.deepEqual(Object.keys(engine.options.sentinel).sort(), [
        'commandTimeout', 'connectTimeout', 'enableReadyCheck', 'enabled', 'endpoints', 'maximumRetryDelayMs',
        'maxRetriesPerRequest', 'name', 'retryDelayMs'
    ].sort());
    const primary = { ca: 'fixture-primary-ca', servername: 'fixture-primary' };
    const discovery = { ca: 'fixture-sentinel-ca' };
    const configured = { ...engine.options, tls: primary, sentinel: { ...deployment, maxRetriesPerRequest: 0, tls: discovery } };
    const selected = service.buildSentinelOptions(configured);
    assert.equal(selected.maxRetriesPerRequest, 0);
    assert.equal(selected.enableTLSForSentinelMode, true);
    assert.deepEqual(selected.tls, primary);
    assert.deepEqual(selected.sentinelTLS, discovery);
    assert.equal(service.buildSentinelOptions({ sentinel: { ...deployment, tls: discovery } }).enableTLSForSentinelMode, undefined);
    assert.equal(service.buildSentinelOptions({ tls: primary, sentinel: deployment }).sentinelTLS, undefined);
    const socket = { tls: true, ca: 'fixture-socket-ca', host: 'fixture-override', port: 6400 };
    assert.deepEqual(service.buildSentinelOptions({ socket, sentinel: deployment }).tls, { ca: socket.ca });
    assert.deepEqual(service.buildDirectOptions({ ...engine.options, socket }).socket, socket);
    assert.deepEqual(service.buildDirectOptions({ ...engine.options, tls: primary }).socket,
        { ...primary, host: engine.options.host, port: engine.options.port, tls: true });
    for (const [field, value] of [['connectTimeout', 0], ['commandTimeout', -1], ['retryDelayMs', 'invalid'],
        ['maximumRetryDelayMs', 2147483648], ['maxRetriesPerRequest', false], ['enableReadyCheck', 'false']]) {
        assert.throws(() => service.buildSentinelOptions({ sentinel: { ...deployment, [field]: value } }), /Invalid Redis Sentinel/);
    }
    assert.throws(() => service.buildSentinelOptions({ sentinel: { ...deployment, endpoints: [{host:'fixture',port:65536}] } }), /valid host and port/);
    assert.throws(() => service.buildSentinelOptions({ tls: { host: 'other' }, sentinel: deployment }), /Invalid Redis primary TLS/);
    assert.equal(service.buildSentinelOptions({ tls: primary, sentinel: { ...deployment, enabled: false } }), null);
});

console.log('Redis Sentinel configuration contract validated');

require('node:test')('the Redis provider derives its prefix from the selected environment', () => {
    const defaults = bindings.resolve(definitions, {}, { environmentCode: 'acceptanceBlue', serverCode: 'worker' });
    const redis = defaults.cache.default.engines.redis;
    assert.strictEqual(redis.enabled, null);
    assert.strictEqual(redis.options.prefix, 'acceptanceBlueRuntimeAuth');
    assert.strictEqual(key(redis, 'tenantA'), 'auth_acceptanceBlueRuntimeAuth_tenantA_session');
    const fallback = bindings.resolve(definitions).cache.default.engines.redis;
    assert.strictEqual(fallback.options.prefix, 'localRuntimeAuth');
    const override = bindings.merge(defaults, {
        cache: { default: { engines: { redis: { options: { prefix: 'installedNamespace' } } } } }
    }).cache.default.engines.redis;
    assert.strictEqual(key(override, 'tenantA'), 'auth_installedNamespace_tenantA_session');
    assert.strictEqual(redis.options.prefix, 'acceptanceBlueRuntimeAuth');
});

require('node:test')('required channels select Redis and preserve explicit engine denial', () => {
    const cache = merge({}, baseline.cache, {
        requiredMod: { channels: { auth: { enabled: true, fallback: false, engine: 'redis' } } },
        optionalMod: { channels: { auth: { enabled: true, fallback: true, engine: 'redis' } } },
        disabledMod: { channels: { auth: { enabled: false, fallback: false, engine: 'redis' } } },
        deniedMod: {
            channels: { auth: { enabled: true, fallback: false, engine: 'redis' } },
            engines: { redis: { enabled: false } }
        }
    });
    const resolve = name => cacheConfiguration.resolveModuleCacheConfiguration(name, cache).engines.redis.enabled;
    assert.strictEqual(resolve('requiredMod'), true);
    assert.strictEqual(resolve('optionalMod'), false);
    assert.strictEqual(resolve('disabledMod'), false);
    assert.strictEqual(resolve('deniedMod'), false);
    assert.strictEqual(cache.default.engines.redis.enabled, null);
});

require('node:test')('module cache consumers inherit capabilities and later deployment overrides', async () => {
    const previousConfig = global.CONFIG;
    const previousNodics = global.NODICS;
    const selected = merge({}, baseline, {
        cache: { default: { engines: { redis: { enabled: true } } } }
    });
    const consumer = { ...cacheConfiguration, channels: {}, engines: {} };
    try {
        global.CONFIG = { get: key => selected[key] };
        global.NODICS = { getModules: () => ({ independentModule: {}, otherModule: {} }) };
        await consumer.loadCacheConfiguration();
        const inherited = consumer.getCacheEngine('independentModule', 'redis');
        assert.strictEqual(inherited.enabled, true);
        assert.strictEqual(inherited.options.prefix, 'localRuntimeAuth');
        assert.strictEqual(inherited.distributed, true);
        assert.strictEqual(inherited.atomicConsume, true);
        selected.cache.default.engines.redis.options.prefix = 'isolatedRuntimeAuth';
        selected.cache.default.engines.redis.ttl = 270;
        selected.cache.otherModule = { engines: { redis: { enabled: false } } };
        await consumer.loadCacheConfiguration();
        const changed = consumer.getCacheEngine('independentModule', 'redis');
        assert.strictEqual(changed.options.prefix, 'isolatedRuntimeAuth');
        assert.strictEqual(changed.ttl, 270);
        assert.strictEqual(consumer.getCacheEngine('otherModule', 'redis').enabled, false);
        assert.strictEqual(consumer.getCacheEngine('inactiveModule', 'redis'), null);
        assert.strictEqual(inherited.options.prefix, 'localRuntimeAuth');
        assert.strictEqual(engine.enabled, null);
        assert.strictEqual(engine.options.prefix, 'localRuntimeAuth');
    } finally {
        global.CONFIG = previousConfig;
        global.NODICS = previousNodics;
    }
});

require("node:test")("Sentinel readiness tracks connection loss and explicit shutdown", () => {
    const provider = { status: "wait" };
    const facade = adapter.adaptClient(provider);
    assert.strictEqual(facade.isOpen, false);
    assert.strictEqual(facade.isReady, false);
    for (const status of ["connecting", "connect", "reconnecting", "close"]) {
        provider.status = status;
        assert.strictEqual(facade.isReady, false);
    }
    provider.status = "ready";
    assert.strictEqual(facade.isOpen, true);
    assert.strictEqual(facade.isReady, true);
    provider.status = "end";
    assert.strictEqual(facade.isOpen, false);
    assert.strictEqual(facade.isReady, false);
});

require("node:test")("awaited Sentinel shutdown exposes closed state before the socket close event", async () => {
    let disconnects = 0;
    const provider = Object.assign(new (require('node:events').EventEmitter)(), {
        status: 'ready', quit: async () => 'OK',
        disconnect() { disconnects++; setImmediate(() => { this.status = 'end'; this.emit('end'); }); },
        async connect() { assert.equal(this.status, 'end'); this.status = 'ready'; }
    });
    const client = adapter.adaptClient(provider);
    assert.equal(await client.quit(), "OK");
    assert.equal(client.isReady, false);
    assert.equal(client.isOpen, false);
    assert.equal(disconnects, 1);
    assert.equal(provider.status, 'end', 'shutdown waits for the provider close event');
    await client.connect();
    assert.equal(client.isReady, true);
    client.disconnect();
    assert.equal(client.isReady, false);
    assert.equal(client.isOpen, false);
});

require("node:test")("closing a lazy Sentinel client uses the installed SDK's local shutdown path", async () => {
    const IORedis = require("ioredis");
    const raw = new IORedis({ lazyConnect: true });
    let connections = 0;
    raw.connect = async () => { connections++; throw new Error("unexpected connection"); };
    const selected = adapter.adaptClient(raw);
    assert.equal(raw.status, 'wait');
    assert.equal(await selected.quit(), 'OK');
    assert.equal(raw.status, 'end');
    assert.equal(selected.isOpen, false);
    assert.equal(connections, 0);
});
