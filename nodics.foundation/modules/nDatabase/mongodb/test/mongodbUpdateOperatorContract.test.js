/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module mongodb/test/mongodbUpdateOperatorContract
 * @description Validates MongoDB schema-model update operator passthrough so framework update services can use $set/$unset safely.
 * @layer test
 * @owner mongodb
 * @override Database adapter replacements must preserve the same update document contract.
 */
const assert = require('assert');

global.SERVICE = {};
global.UTILS = {
    isBlank: value => value === undefined || value === null ||
        (typeof value === 'object' && Object.keys(value).length === 0)
};
global.CLASSES = {
    NodicsError: class NodicsError extends Error {
        constructor(error, message, code) {
            super(message || (error && error.message) || String(error));
            this.code = code || error;
        }
    }
};

const model = require('../src/schemas/model').default;

async function run() {
    let writes = [];
    let context = Object.assign({}, model, {
        dataBase: { getOptions: () => ({}) },
        updateMany: (query, update, options) => {
            writes.push({ query, update, options });
            return Promise.resolve({ acknowledged: true, matchedCount: 1, modifiedCount: 1 });
        },
        find: () => ({
            toArray: callback => callback(null, [{
                code: 'runtimeConfigAdminUserGroup',
                permissions: ['old.permission'],
                apiKey: 'legacy-secret'
            }])
        })
    });

    await model.updateItems.call(context, {
        query: { code: 'runtimeConfigAdminUserGroup' },
        model: { permissions: ['payment.backoffice.read'] }
    });
    const defaults = require('../config/properties').database.default.mongodb.options;
    assert.deepStrictEqual(writes[0].options, defaults.modelUpdateOptions);
    const save = { ...context, findOneAndUpdate: async (_query, _update, options) => {
        assert.deepStrictEqual(options, { ...defaults.modelSaveOptions, includeResultMetadata: true });
        return { ok: 1, value: { code: 'new' } };
    } };
    assert.deepStrictEqual(await save.saveItems({ query: { code: 'new' }, model: { code: 'new' } }), { code: 'new' });
    assert.deepStrictEqual(writes[0].update, {
        $set: { permissions: ['payment.backoffice.read'] }
    });

    await model.updateItems.call(context, {
        query: { code: 'runtimeConfigAdminUserGroup' },
        model: {
            $set: { permissions: ['payment.backoffice.read', 'payment.backoffice.manage'] },
            $unset: { apiKey: 1 }
        }
    });
    assert.deepStrictEqual(writes[1].update, {
        $set: { permissions: ['payment.backoffice.read', 'payment.backoffice.manage'] },
        $unset: { apiKey: 1 }
    });

    await model.updateItems.call(context, {
        query: { code: 'runtimeConfigAdminUserGroup' },
        model: {
            updated: '2026-08-02T00:00:00.000Z',
            updatedBy: 'admin',
            $set: { permissions: ['payment.backoffice.read', 'payment.backoffice.manage'] },
            $unset: { apiKey: 1 }
        }
    });
    assert.deepStrictEqual(writes[2].update, {
        $set: {
            permissions: ['payment.backoffice.read', 'payment.backoffice.manage'],
            updated: '2026-08-02T00:00:00.000Z',
            updatedBy: 'admin'
        },
        $unset: { apiKey: 1 }
    });

    let dateContext = Object.assign({}, context, {
        rawSchema: {
            definition: {
                publishFrom: { type: 'date' },
                publishUntil: { type: 'date' },
                updatedBy: { type: 'string' }
            }
        }
    });
    await model.updateItems.call(dateContext, {
        query: { code: 'article' },
        model: {
            publishFrom: '2026-09-15T00:00:00.000Z',
            updatedBy: 'admin'
        }
    });
    assert.ok(writes[3].update.$set.publishFrom instanceof Date);
    assert.strictEqual(writes[3].update.$set.publishFrom.toISOString(), '2026-09-15T00:00:00.000Z');
    assert.strictEqual(writes[3].update.$set.updatedBy, 'admin');

    await model.updateItems.call(dateContext, {
        query: { code: 'article' },
        model: {
            $set: {
                publishUntil: '2026-12-20T00:00:00.000Z',
                updatedBy: 'admin'
            }
        }
    });
    assert.ok(writes[4].update.$set.publishUntil instanceof Date);
    assert.strictEqual(writes[4].update.$set.publishUntil.toISOString(), '2026-12-20T00:00:00.000Z');
    assert.strictEqual(writes[4].update.$set.updatedBy, 'admin');

    let result = await model.updateItems.call(context, {
        query: { code: 'runtimeConfigAdminUserGroup' },
        options: { returnModified: true },
        model: {
            $set: { permissions: ['payment.backoffice.read'] },
            $unset: { apiKey: 1 }
        }
    });
    assert.strictEqual(result.models[0].apiKey, undefined);
    assert.deepStrictEqual(result.models[0].permissions, ['payment.backoffice.read']);

    const original = { privateDetails: { stale: 1 }, locations: ['old', 'stale'],
        tree: { siblings: 1, nested: { old: 1 } }, tags: ['one', 'two'], stale: true };
    const normalized = dateContext.mergeUpdatedSnapshot(original, {
        $set: { privateDetails: {}, locations: ['new'], 'tree.nested': { current: 1 }, 'tags.3': 'four',
            'newRecord.0': 'field', publishFrom: '2026-09-15T00:00:00.000Z' },
        $unset: { 'tags.0': true }, stale: false
    });
    assert.deepEqual(normalized, {
        privateDetails: {}, locations: ['new'], tree: { siblings: 1, nested: { current: 1 } },
        tags: [null, 'two', null, 'four'], newRecord: { 0: 'field' }, stale: false,
        publishFrom: new Date('2026-09-15T00:00:00.000Z')
    });
    assert.equal(dateContext.mergeUpdatedSnapshot({ counter: 4 }, { $inc: { counter: 1 } }), null);
    for (const write of [{ acknowledged: true, matchedCount: 0, modifiedCount: 0 },
        { acknowledged: false }, { modifiedCount: 1 }]) {
        const missed = await model.updateItems.call({ ...context, updateMany: async () => ({ ...write }) },
            { query: { code: 'same', revision: 1 }, model: { revision: 2 }, options: { returnModified: true } });
        assert.deepEqual(missed.models, []);
    }

    const engineUpdateOptions = { upsert: true, returnDocument: 'after' };
    const conditional = Object.assign({}, context, {
        dataBase: { getOptions: () => ({ modelUpdateOptions: engineUpdateOptions }) },
    });
    const change = { query: { _id: 'conditional-owner' }, model: { active: true } };
    for (const returnModified of [false, true]) {
        await model.updateItems.call(conditional, {
            ...change, options: { returnModified, upsert: false },
        });
        assert.deepStrictEqual(writes.at(-1).options, { upsert: false, returnDocument: 'after' });
        await model.updateItems.call(conditional, { ...change, options: { returnModified } });
        assert.deepStrictEqual(writes.at(-1).options, { upsert: true, returnDocument: 'after' });
    }
    assert.deepStrictEqual(engineUpdateOptions, { upsert: true, returnDocument: 'after' });

    const promised = { ...context, find: () => ({ toArray: async () => [{ code: 'one' }] }),
        deleteMany: async () => ({ acknowledged: true, deletedCount: 1 }) };
    const request = { query: { code: 'one' }, model: { active: true }, options: { returnModified: true } };
    assert.deepStrictEqual((await promised.updateItems(request)).models, [{ code: 'one', active: true }]);
    assert.deepStrictEqual((await promised.removeItems(request)).models, [{ code: 'one' }]);
    const readFailure = { ...promised, find: () => ({ toArray: async () => { throw new Error('read failed'); } }) };
    await assert.rejects(readFailure.updateItems(request), { code: 'ERR_MDL_00000' });
    await assert.rejects(readFailure.removeItems(request), { code: 'ERR_MDL_00000' });

    let removedWithoutModified = await model.removeItems.call(Object.assign({}, context, {
        deleteMany: async (_query, options) => {
            assert.deepStrictEqual(options, defaults.modelRemoveOptions);
            return { deletedCount: 0, acknowledged: true };
        }
    }), {
        query: { nodeLevel: { $in: ['GROUP', 'SUBGROUP'] } }
    });
    assert.deepStrictEqual(removedWithoutModified, {
        deletedCount: 0,
        acknowledged: true
    });

    let removedWithModified = await model.removeItems.call(Object.assign({}, context, {
        deleteMany: async (_query, options) => {
            assert.deepStrictEqual(options, defaults.modelRemoveOptions);
            return { deletedCount: 1, acknowledged: true };
        },
        find: () => ({
            toArray: callback => callback(null, [{ code: 'legacy-navigation-node' }])
        })
    }), {
        query: { code: 'legacy-navigation-node' },
        options: { returnModified: true }
    });
    assert.strictEqual(removedWithModified.deletedCount, 1);
    assert.deepStrictEqual(removedWithModified.models, [{ code: 'legacy-navigation-node' }]);
}

run()
    .then(() => console.log('MongoDB update operator contract validated'))
    .catch(error => {
        console.error(error);
        process.exit(1);
    });
