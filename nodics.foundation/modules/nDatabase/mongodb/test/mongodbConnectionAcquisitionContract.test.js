/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module mongodb/test/mongodbConnectionAcquisitionContract.test
 * @description Checks MongoDB connection acquisition, provider capability discovery and one-time client cleanup after failure.
 * @layer test
 * @owner mongodb
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { MongoClient } = require('mongodb');
const handler = require('../src/service/connection/defaultMongodbDatabaseConnectionHandlerService');
const coordinator = require('../../database/src/service/connection/defaultDatabaseConnectionHandlerService');

for (const mode of ['ready', 'connect failure', 'discovery failure', 'discovery and cleanup failure']) {
    test('MongoDB acquisition and cleanup: ' + mode, async t => {
        const messages = [];
        const log = value => messages.push(value);
        const owner = { ...handler, LOG: { debug: log, error: log } };
        global.SERVICE = { DefaultDatabaseConnectionHandlerService: coordinator };
        global.CLASSES = { NodicsError: class extends Error {
            constructor(error, context, code) { super(context, { cause: error }); this.code = code; }
        } };
        const cause = new Error(mode);
        const db = {
            listCollections(selector, options) {
                assert.deepEqual(selector, {}); assert.deepEqual(options, { nameOnly: true });
                return { toArray: async () => {
                    if (mode.startsWith('discovery')) throw cause;
                    return [{ name: 'existing' }];
                } };
            },
            command: async () => ({ isWritablePrimary: true, maxWireVersion: 13 })
        };
        t.mock.method(MongoClient.prototype, 'connect', async function () {
            if (mode === 'connect failure') throw cause;
            return this;
        });
        t.mock.method(MongoClient.prototype, 'db', name => { assert.equal(name, 'contract'); return db; });
        let closes = 0;
        t.mock.method(MongoClient.prototype, 'close', async () => {
            closes += 1;
            if (mode.endsWith('cleanup failure') && closes === 1) throw new Error('cleanup busy');
        });
        const operation = owner.createConnection({ URI: 'mongodb://fixture:private-marker@127.0.0.1:1', databaseName: 'contract' });
        if (mode === 'ready') {
            const acquired = await operation;
            assert.equal(acquired.connection, db);
            assert.equal(acquired.capabilities.transaction.multiRecordAtomic, false);
            assert.deepEqual(acquired.collections, [{ name: 'existing' }]);
            assert.equal(closes, 0);
            await owner.closeConnection({ getClient: () => acquired.client });
        } else {
            await assert.rejects(operation, error => error.cause === cause && error.code === 'ERR_DBS_00000');
        }
        assert.equal(closes, 1);
        await coordinator.closeRejectedAcquisitions();
        await coordinator.closeRejectedAcquisitions();
        assert.equal(closes, mode.endsWith('cleanup failure') ? 2 : 1);
        assert.doesNotMatch(messages.join(' '), /private-marker|mongodb:\/\//);
    });
}

test('Profile initialization requires a confirmed empty Enterprise read', async () => {
    const owner = { ...handler, LOG: { error() {}, info() {} } };
    global.CONFIG = { get: key => key === 'defaultTenant' ? 'default' : 'profile' };
    for (const [result, expected] of [[null, true], [{ code: 'default' }, false], [new Error('unavailable'), false]]) {
        const master = { getCollectionList: () => ['EnterpriseModel'], getConnection: () => ({
            collection: name => {
                assert.equal(name, 'EnterpriseModel');
                return { findOne: async (...args) => {
                    assert.deepEqual(args, [{}]);
                    if (result instanceof Error) throw result;
                    return result;
                } };
            }
        }) };
        global.SERVICE = { DefaultDatabaseConfigurationService: { getTenantDatabase: () => ({ master }) } };
        assert.equal(await owner.isInitRequired(), expected);
    }
});
