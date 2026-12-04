/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module vService/test/VersionedSaveResponseContract
 * @description Verifies the vService save override preserves the standard model-save pipeline response contract for versioned and non-versioned schemas.
 * @layer test
 * @owner vService
 * @override Not applicable; this test protects the shared pipeline response boundary.
 */
const assert = require('assert');
global.UTILS = { isArray: Array.isArray };
global.CLASSES = { NodicsError: class NodicsError extends Error {} };
global.SERVICE = {};
const service = {
    ...require('../../../nDatabase/database/src/service/procs/save/defaultModelSaveInitializerService'),
    ...require('../src/service/procs/save/defaultModelSaveInitializerService'),
};
service.LOG = { debug: function () {}, error: function () {} };

function save(versioned) {
    const saved = { code: versioned ? 'versioned' : 'standard' };
    const response = {};
    const calls = [];
    return new Promise((resolve, reject) =>
        service.saveModel(
            {
                schemaModel: {
                    schemaName: saved.code,
                    versioned: versioned,
                    saveVersionedItems: async function () {
                        calls.push('saveVersionedItems');
                        return [saved];
                    },
                    saveItems: async function () {
                        calls.push('saveItems');
                        return saved;
                    },
                },
            },
            response,
            {
                nextSuccess: function () {
                    try {
                        assert.deepStrictEqual(calls, [versioned ? 'saveVersionedItems' : 'saveItems']);
                        assert.strictEqual(response.success.code, 'SUC_SAVE_00000');
                        assert.strictEqual(response.success.success, true);
                        assert.strictEqual(response.success.result, saved);
                        assert.strictEqual(response.model, undefined);
                        resolve(true);
                    } catch (error) {
                        reject(error);
                    }
                },
                error: function (request, output, error) {
                    reject(error);
                },
            },
        ),
    );
}

(async function () {
    await save(false);
    await save(true);
    console.log('vService save response contract validated');
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
