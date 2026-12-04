/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/** @module nConfig/test/loggerElasticsearchSinkContract
 * @description Checks independent logger endpoints, SDK options and shutdown without network requests.
 * @layer test @owner config
 * @override Exercise project-specific behavior in the contributing module’s tests and retain the config owner checks.
 */
const { captureTestProperties } = require('./helpers/propertyState.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Transport } = require('@elastic/elasticsearch');
const winston = require('winston');
const defaults = require('../config/properties');
const logger = require('../src/service/DefaultLoggerService');
const lifecycleOwner = require('../src/service/DefaultRuntimeLifecycleService');

test('installed Elasticsearch client accepts the owner defaults, preserves explicit endpoints and isolates different identities', async t => {
    t.after(() => logger.closeElasticLogTransports());
    const consoleSettings = defaults.log.transports.console.consoleTransport;
    assert.equal(Object.hasOwn(consoleSettings, 'format'), false);
    const [consoleSink] = logger.createTransports('receiver', { transports: { console: { consoleSettings } } });
    const consoleInfo = consoleSink.format.transform({ level: 'info', [Symbol.for('level')]: 'info',
        message: 'visible password=fixture-private' });
    assert.match(consoleInfo[Symbol.for('message')], /receiver.*visible/);
    assert.doesNotMatch(consoleInfo[Symbol.for('message')], /fixture-private/);
    consoleSink.end();
    const recorder = defaults.log.transports.elastic.elasticLogRecorder;
    assert.equal(Object.hasOwn(recorder, 'format'), false);
    assert.deepEqual(logger.createTransports('test', { transports: { elastic: { recorder } } }), []);
    const config = recorder.client;
    const original = structuredClone(config);
    const owner = logger.createElasticLoggerClient(config);
    const same = logger.createElasticLoggerClient({ nodes: [...config.hosts] });
    assert.equal(owner, same);
    const pick = client => client.connectionPool.connections.map(connection => connection.url.port);
    assert.deepEqual(pick(owner), [new URL(config.hosts[0]).port]);
    const explicit = logger.createElasticLoggerClient({ ...config, node: 'https://127.0.0.1:9311' });
    const multiple = logger.createElasticLoggerClient({ ...config, nodes: ['https://127.0.0.1:9312', 'https://127.0.0.1:9313'] });
    const independent = logger.createElasticLoggerClient({ ...config, auth: { apiKey: 'fixture-one' } });
    assert.deepEqual(pick(explicit), ['9311']);
    assert.deepEqual(pick(multiple), ['9312', '9313']);
    assert.equal(new Set([owner, explicit, multiple, independent]).size, 4);
    assert.deepEqual(config, original);
});

test('Winston sink lifecycle finishes each selected transport and closes only its acquired client once', async t => {
    const restoreRegistry = captureTestProperties(global, 'SERVICE', 'CONFIG');
    const lifecycle = { ...lifecycleOwner, _contributors: {}, _installedHandlers: {} };
    global.SERVICE = { DefaultRuntimeLifecycleService: lifecycle };
    global.CONFIG = { get: key => key === 'runtimeLifecycle' ? defaults.runtimeLifecycle : defaults.log };
    t.after(async () => {
        try { await logger.closeElasticLogTransports(); } finally { restoreRegistry(); }
    });
    const activity = [];
    class InProcessTransport extends Transport {
        /** Supplies only the installed writer's cluster readiness response without a remote SDK call. */
        async request(params) {
            assert.equal(params.path, '/_cluster/health');
            activity.push('health');
            return { status: 'green' };
        }
    }
    const descriptor = { node: 'https://127.0.0.1:9310', Transport: InProcessTransport };
    const acquired = logger.createElasticLoggerClient(descriptor);
    const close = acquired.close.bind(acquired);
    acquired.close = async () => { activity.push('owned-close'); await close(); };
    const borrowed = {
        cluster: { health: async () => { activity.push('borrowed-health'); return { status: 'green' }; } },
        bulk: async () => { throw new Error('No entries should be sent'); },
        close: async () => { activity.push('borrowed-close'); },
    };
    const [one, two, three] = logger.createTransports('test-entity', { transports: { elastic: {
        first: { enabled: true, client: descriptor, options: { ...defaults.log.transports.elastic.elasticLogRecorder.options, ensureIndexTemplate: false } },
        second: { enabled: true, options: { client: descriptor, ensureIndexTemplate: false } },
        borrowed: { enabled: true, client: borrowed, options: { ensureIndexTemplate: false } },
        disabled: { enabled: false, client: {} },
    } } });
    for (const transport of [one, two, three]) {
        winston.createLogger({ transports: [transport] });
        transport.on('finish', () => activity.push('finished'));
    }
    assert.equal(one.level, defaults.log.transports.elastic.elasticLogRecorder.options.level);
    assert.equal(one.getIndexName(one.opts), defaults.log.transports.elastic.elasticLogRecorder.options.index);
    const elasticEntry = one.opts.transformer({ level: 'info', message: 'visible', meta: { password: 'fixture-private' } });
    assert.match(JSON.stringify(elasticEntry), /visible/);
    assert.doesNotMatch(JSON.stringify(elasticEntry), /fixture-private/);
    assert.equal(one.client, acquired);
    assert.equal(two.client, acquired);
    assert.equal(three.client, borrowed);
    assert.equal(lifecycle.getContributors().filter(entry => entry.name === 'elasticLogSinks').length, 1);
    const [receipt] = await lifecycle.executePhase('shutdown', { reason: 'fixture' });
    assert.equal(receipt.completed, true);
    assert.equal(activity.filter(x => x === 'finished').length, 3);
    assert.equal(activity.filter(x => x === 'owned-close').length, 1);
    assert.equal(activity.at(-1), 'owned-close');
    assert(!activity.includes('borrowed-close'));
    await logger.closeElasticLogTransports();
    assert.equal(activity.filter(x => x === 'owned-close').length, 1);
});

test('startup cleanup retains the original failure and a rejected SDK close remains eligible for cleanup', async t => {
    const client = logger.createElasticLoggerClient({ node: 'https://127.0.0.1:9320' });
    const close = client.close.bind(client);
    let attempts = 0;
    client.close = async () => {
        if (++attempts === 1) throw new Error('private diagnostic');
        await close();
    };
    t.after(() => logger.closeElasticLogTransports());
    const framework = require('../../../nodics');
    t.after(captureTestProperties(global, 'SERVICE'));
    global.SERVICE = undefined;
    const originalError = new Error('boot failure before lifecycle registration');
    await assert.rejects(framework.start.call({ resolveOptions: () => ({}), initFramework: async () => { throw originalError; } }, {}), error => error === originalError);
    assert.equal(attempts, 1);
    await logger.closeElasticLogTransports();
    assert.equal(attempts, 2);
});
