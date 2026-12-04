/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nSearch/elastic/test/elasticConnectionHandlerContract
 * @description Verifies the Elastic connection handler registers provider model definitions and reads cluster index metadata through the configured engine connection.
 * @layer test
 * @owner elastic
 * @override Project search providers may use their own connection handler, but must publish raw model definitions and index metadata through nSearch configuration services.
 */

const assert = require('assert');

global.CLASSES = {
    SearchError: class SearchError extends Error {
        constructor(error, message, code) {
            super(message || error && error.message || String(error));
            this.code = code || (typeof error === 'string' ? error : error && error.code);
        }
    }
};

const loadedPaths = [];
const rawDefinitions = [];

global.SERVICE = {
    DefaultFilesLoaderService: {
        loadFiles: function (path, target) {
            loadedPaths.push(path);
            target.default = { marker: 'elastic-definition' };
        }
    },
    DefaultSearchConfigurationService: {
        addRawSearchModelDefinition: function (engine, definition) {
            rawDefinitions.push({ engine, definition });
        }
    }
};

const service = Object.assign({}, require('../src/service/connection/defaultElasticSearchEngineConnectionHandlerService'), {
    LOG: {
        debug: function () {}
    }
});

(async function run() {
    service.loadRawSearchModelDefinition();

    assert.deepStrictEqual(loadedPaths, ['/src/schemas/elasticSearchModel.js']);
    assert.strictEqual(rawDefinitions.length, 1);
    assert.strictEqual(rawDefinitions[0].engine, 'elastic');
    assert.deepStrictEqual(rawDefinitions[0].definition.default, { marker: 'elastic-definition' });

    assert.deepStrictEqual(service.getClientOptions({
        hosts: ['http://localhost:9200'],
        log: 'info',
        deadTimeout: 1000,
        maxRetries: 2
    }, 5000), {
        nodes: ['http://localhost:9200'],
        maxRetries: 2,
        requestTimeout: 5000
    });
    assert.deepStrictEqual(service.getClientOptions({
        node: 'http://localhost:9201'
    }), {
        node: 'http://localhost:9201'
    });

    const stateCalls = [];
    const indexes = await service.getIndexes({
        getConnection: function () {
            return {
                cluster: {
                    state: function (query, callback) {
                        stateCalls.push(query);
                        callback(null, {
                            metadata: {
                                indices: {
                                    enterprise: { aliases: {} },
                                    product: { aliases: {} }
                                }
                            }
                        });
                    }
                }
            };
        }
    });

    assert.deepStrictEqual(stateCalls, [{}]);
    assert.deepStrictEqual(Object.keys(indexes).sort(), ['enterprise', 'product']);

    await assert.rejects(() => service.getIndexes({
        getConnection: function () {
            return {
                cluster: {
                    state: function (query, callback) {
                        callback(new Error('cluster unavailable'));
                    }
                }
            };
        }
    }), error => {
        assert.strictEqual(error.code, 'ERR_SRCH_00000');
        return true;
    });

    global.CONFIG = { get(_key, tenant) { assert.equal(tenant, 'tenantA'); return { requestTimeout: 200 }; } };
    CLASSES.SearchEngine = require('../../search/src/lib/searchEngine');
    const sdkPath = require.resolve('@elastic/elasticsearch');
    const sdk = require('@elastic/elasticsearch');
    const previous = require.cache[sdkPath].exports;
    let failedAt = 'ping';
    let closes = 0;
    class Client {
        constructor(options) { assert.equal(options.requestTimeout, 200); }
        ping() { return failedAt === 'ping' ? Promise.reject(new Error('ping failed')) : Promise.resolve(true); }
        get cluster() {
            return { state: () => failedAt === 'state' ? Promise.reject(new Error('state failed')) :
                Promise.resolve({ metadata: { indices: { books: { aliases: {} } } } }) };
        }
        async close() { closes++; }
    }
    try {
        require.cache[sdkPath].exports = { ...sdk, Client };
        const request = { tntCode: 'tenantA', options: {}, connection: { node: 'http://localhost:9200' } };
        for (failedAt of ['ping', 'state']) {
            await assert.rejects(service.createSearchConnection(request), { code: 'ERR_SRCH_00009' });
        }
        assert.strictEqual(closes, 2);
        failedAt = undefined;
        const ready = await service.createSearchConnection({ ...request, tntCode: undefined, tenant: 'tenantA' });
        await assert.rejects(service.createSearchConnection({ ...request, tenant: 'other' }), { code: 'ERR_SRCH_00000' });
        assert.strictEqual(ready.isActive(), true);
        assert.deepStrictEqual(ready.getIndex('books'), { aliases: {} });
        assert.strictEqual(closes, 2);
    } finally {
        require.cache[sdkPath].exports = previous;
    }
    console.log('Elastic connection handler contract validated');
})().catch(error => {
    console.error(error);
    process.exit(1);
});
