/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cache/test/cacheOptionalProviderLoading.test
 * @description Covers the case “inactive local and Hazelcast services load without their optional SDKs; selection requires the chosen SDK”.
 * @layer test
 * @owner cache
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');

test('inactive local and Hazelcast services load without their optional SDKs; selection requires the chosen SDK', async t => {
    const sdkNames = new Set(['node-cache', 'hazelcast-client']);
    const load = Module._load;
    const requests = [];
    t.mock.method(Module, '_load', function (name, parent, isMain) {
        if (sdkNames.has(name)) {
            requests.push(name);
            throw new Error('Optional fixture SDK is absent');
        }
        return load.call(this, name, parent, isMain);
    });
    const local = require('../../nodeCache/src/service/engine/defaultLocalCacheEngineService');
    const hazelcast = require('../../hazelcastCache/src/service/engine/defaultHazelcastCacheEngineService');
    const map = require('../../hazelcastCache/src/service/cache/defaultHazelcastCacheService');
    await Promise.all([local.init(), hazelcast.init(), map.init()]);
    assert.deepEqual(requests, []);
    global.CLASSES = { CacheError: class extends Error {
        constructor(error, message) { super(message, { cause: error }); }
    } };
    await assert.rejects(local.initCache({}), error => /SDK is absent/.test(error.cause.message));
    const owner = { ...hazelcast, LOG: { info() {} } };
    const options = { clusterName: 'test', clusterMembers: ['test'], connectionTimeoutMs: 1000 };
    await assert.rejects(owner.initCache({ options }, 'test'), error => /SDK is absent/.test(error.cause.message));
    assert.deepEqual(requests, ['node-cache', 'hazelcast-client']);
});
