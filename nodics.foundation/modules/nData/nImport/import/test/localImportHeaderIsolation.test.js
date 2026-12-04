/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module import/test/localImportHeaderIsolation
 * @description Verifies each local file import receives its own working header and keeps the declared module and group defaults.
 * @layer test
 * @owner import
 * @override Customer imports may provide their own header defaults through the same local input path.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const initializer = require('../src/service/local/defaultLocalDataImportInitializerService');
test('a successful initializer callback can reject once without reentering the error branch', async t => {
    const local = require('../src/service/local/defaultLocalDataImportInitializerService');
    const prev = global.SERVICE;
    t.after(() => { global.SERVICE = prev; });
    global.SERVICE = { DefaultImportUtilityService: { getLocalHeaderFiles: async () => ({}) } };
    const failure = new Error('downstream completion'), seen = [];
    const process = { nextSuccess() { seen.push('success'); throw failure; }, error() { seen.push('error'); } };
    await assert.rejects(local.loadHeaderFileList.call({ LOG: { debug() {} } },
        { inputPath: { headerPath: 'fixture' }, data: {} }, {}, process), error => error === failure);
    assert.deepEqual(seen, ['success']);
});


test('local header state belongs to one import and its nested defaults are reusable', t => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-import-headers-'));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    const file = path.join(dir, 'header.js');
    const source = {
        owner: {
            products: {
                options: { enabled: true, schemaName: 'product', moduleName: 'catalogOwner', userGroups: ['catalogueReaders'] },
                query: { code: '$code' },
            },
        },
    };
    fs.writeFileSync(file, 'module.exports = ' + JSON.stringify(source));
    const reader = Object.assign(Object.create(initializer), { LOG: { debug() {} } });
    const load = authData => {
        const request = { authData, data: { headerFiles: { catalog: [file] } } };
        let completed = false;
        reader.buildHeaderInstances(request, {}, {
            nextSuccess() { completed = true; },
            error(_request, _response, error) { throw error; },
        });
        assert(completed);
        return request.data.headers.products;
    };
    const first = load({ userGroups: ['operatorReaders'] });
    first.dataFiles.earlier = { processed: true };
    first.query.code = 'one-run-selector';
    const next = load();
    assert.equal(first.options.moduleName, 'catalogOwner');
    assert.deepEqual(first.options.userGroups, ['operatorReaders']);
    assert.deepEqual(next.options.userGroups, source.owner.products.options.userGroups);
    assert.deepEqual(next.query, source.owner.products.query);
    assert.equal(next.options.finalizeData, true);
    assert.deepEqual(next.dataFiles, {});
    assert.deepEqual(require(file), source);
});
