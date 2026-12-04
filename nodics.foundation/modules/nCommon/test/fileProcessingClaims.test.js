/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nCommon/test/fileProcessingClaims
 * @description Verifies exclusive named processing claims, retryable archives and the normal nImport file scan.
 * @owner nCommon
 * @layer test
 * @override Extend project-specific import behavior through the owner's existing file service.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const helper = require('../src/service/file/defaultFileHandlerService');
const imports = require('../../nData/nImport/import/src/service/import/defaultImportUtilityService');

test('a distinct worker cannot replace an in-flight file and failed archives can resume', async t => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'nodics-claim-'));
    t.after(() => fs.rm(root, { recursive: true, force: true }));
    const service = { ...helper, LOG: { debug() {} } };
    const file = path.join(root, 'items.csv_processing_notes.csv');
    const claim = path.join(root, 'items.csv_processing_notes_processing.csv');
    await fs.writeFile(file, 'first');
    assert.equal(await service.moveToProcessing(file), claim);
    await fs.writeFile(file, 'second');
    assert.throws(() => service.moveSyncToProcessing(file), { code: 'EEXIST' });
    await assert.rejects(service.moveToProcessing(file), { code: 'EEXIST' });
    assert.equal(await fs.readFile(claim, 'utf8'), 'first');
    assert.equal(await fs.readFile(file, 'utf8'), 'second');
    assert.throws(() => service.moveSyncToProcessing(claim), /already marked/);

    const archive = path.join(root, 'archive'), missing = path.join(root, 'remaining.csv');
    const queue = [claim, missing];
    await assert.rejects(service.moveFile(queue, archive), { code: 'ENOENT' });
    assert.deepEqual(queue, [missing]);
    const [name] = await fs.readdir(archive);
    assert.match(name, /^items\.csv_processing_notes_\d+\.csv$/);
    assert.equal(await fs.readFile(path.join(archive, name), 'utf8'), 'first');
    assert.equal(service.moveSyncToProcessing(file), claim);
    assert.equal(await fs.readFile(claim, 'utf8'), 'second');

    const peers = await Promise.all(['a', 'b'].map(async directory => {
        const dir = path.join(root, directory);
        await fs.mkdir(dir);
        const pending = path.join(dir, 'equal_processing.csv');
        await fs.writeFile(pending, directory);
        return [pending];
    }));
    const time = Date.now;
    let completed;
    try {
        Date.now = () => 1;
        completed = await Promise.allSettled(peers.map(queue => service.moveFile(queue, archive)));
    } finally { Date.now = time; }
    const winner = completed.findIndex(result => result.status === 'fulfilled');
    assert.notEqual(winner, -1);
    assert.equal(completed[1 - winner].reason.code, 'EEXIST');
    assert.equal(peers[winner].length, 0);
    assert.equal(await fs.readFile(path.join(archive, 'equal_1.csv'), 'utf8'), ['a','b'][winner]);
    assert.equal(await fs.readFile(peers[1 - winner][0], 'utf8'), ['a','b'][1-winner]);

    const saved = global.SERVICE;
    t.after(() => { if (saved === undefined) delete global.SERVICE; else global.SERVICE = saved; });
    global.SERVICE = { DefaultFileHandlerService: service };
    assert.deepEqual(await imports.getImportFiles(root), {});
    assert.equal(await fs.readFile(claim, 'utf8'), 'second');
    await fs.writeFile(path.join(root, 'daily.one.csv'), 'one');
    await fs.writeFile(path.join(root, 'daily.two.csv'), 'two');
    const selected = await imports.getImportFiles(root);
    assert.deepEqual(Object.keys(selected).sort(), ['daily.one_csv', 'daily.two_csv']);
    assert.equal(await fs.readFile(selected['daily.one_csv'], 'utf8'), 'one');
    assert.equal(await fs.readFile(selected['daily.two_csv'], 'utf8'), 'two');

    const utility = require('../src/utils/utils');
    for (const directory of ['headA', 'headB']) {
        await fs.mkdir(path.join(root, directory));
        await fs.writeFile(path.join(root, directory, directory + 'Header.js'), 'header');
    }
    const headers = {};
    utility.getHeaderFiles(root, headers, 1, true);
    assert.equal(Object.keys(headers).length, 1);
    assert.match(Object.values(headers)[0], /_processing\.js$/);
    const retained = {};
    utility.getHeaderFiles(root, retained, 1, false);
    assert.equal(Object.keys(retained).length, 1);
    assert.notEqual(Object.keys(headers)[0], Object.keys(retained)[0]);
});

test('ordinary import discovery uses real directories within the registered module', async t => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'nodics-data-source-'));
    t.after(() => fs.rm(root, { recursive: true, force: true }));
    const utility = require('../src/utils/utils');
    const data = path.join(root, 'owner', 'data');
    const sample = path.join(data, 'sample');
    await fs.mkdir(sample, { recursive: true });
    await fs.writeFile(path.join(sample, 'openingHeader.js'), 'header');
    const registered = path.join(root, 'registered-owner');
    await fs.symlink(path.dirname(data), registered, 'dir');
    assert.deepEqual(imports.defaultReleaseRoots({ path: registered }, 'sample'), ['sample']);
    const selected = {};
    utility.getHeaderFiles(path.join(registered, 'data', 'sample'), selected);
    assert.deepEqual(Object.keys(selected), ['openingHeader']);
    const linked = path.join(sample, 'linked');
    await fs.symlink(sample, linked, 'dir');
    for (const method of ['getHeaderFiles', 'getDataFiles', 'getAllFiles'])
        assert.throws(() => utility[method](linked, {}), /regular directory/);
    assert.throws(() => utility.getHeaderFiles(sample, {}), /regular files or directories/);
    await fs.symlink(sample, path.join(data, 'sample-v001'), 'dir');
    assert.throws(() => imports.defaultReleaseRoots({ path: registered }, 'sample'), /regular directory/);
    assert.throws(() => imports.defaultReleaseRoots({ path: registered }, '../other'), /directory name/);
    await fs.mkdir(path.join(root, 'other'));
    await fs.symlink(data, path.join(root, 'other', 'data'), 'dir');
    assert.throws(() => imports.defaultReleaseRoots({ path: path.join(root, 'other') }, 'sample'), /regular directory/);
});
