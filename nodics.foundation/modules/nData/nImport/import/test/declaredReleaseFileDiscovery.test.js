/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
/** @module import/test/declaredReleaseFileDiscovery @description Preserves manifest-qualified sibling paths sharing basenames without importing unselected siblings. @layer test @owner import
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const utility = require('../src/service/import/defaultImportUtilityService');

test('local candidate discovery keeps input intact for conflicting selections and preserves shallow header scope', async t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-normal-import-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const previous = { CONFIG: global.CONFIG, SERVICE: global.SERVICE, CLASSES: global.CLASSES };
    t.after(() => Object.assign(global, previous));
    global.CONFIG = { get: () => ({}) };
    const claims = [];
    global.CLASSES = { DataImportError: Error };
    global.SERVICE = { DefaultFileHandlerService: { moveSyncToProcessing(file) { claims.push(file); return file; } } };
    for (const subdir of ['one', 'two']) {
        const folder = path.join(root, subdir);
        fs.mkdirSync(folder);
        fs.writeFileSync(path.join(folder, 'selection.js'), '');
        fs.writeFileSync(path.join(folder, 'localHeader.js'), '');
    }
    assert.deepEqual(await utility.getLocalHeaderFiles(root, 'tenant'), {});
    assert.deepEqual(await utility.getImportFiles(root), {});
    assert.throws(() => utility.getAllFrefixFiles(root, {}, 'selection'), /Duplicate/);
    assert.equal(claims.length, 0);
});

test('governed discovery collects exact paths before grouping same-named files', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-declared-discovery-'));
    const releases = ['first', 'second', 'unselected'].map(section => ({ moduleName: 'owner', sourceRoot: 'sample-v001',
        declaredFiles: ['headers/sharedHeader.js', 'records/sharedData.js'].map(file => 'sample-v001/' + section + '/' + file) }));
    for (const release of releases) for (const file of release.declaredFiles) {
        const target = path.join(root, 'data', file);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, 'module.exports = {};\n');
    }
    global.NODICS = { getRawModule: () => ({ name: 'owner', path: root }) };
    try {
        for (const [folder, key, index] of [['headers', 'sharedHeader', 0], ['data', 'sharedData_js', 1]]) {
            const discover = folder === 'headers' ? 'getSystemDataHeaders' : 'getSystemDataFiles';
            const selected = await utility[discover](['owner'], 'sample', [releases[0]]);
            assert.deepEqual(selected[key], [path.join(root, 'data', releases[0].declaredFiles[index])]);
            const layered = await utility[discover](['owner'], 'sample', releases.slice(0, 2));
            assert.deepEqual(layered[key], releases.slice(0, 2).map(release => path.join(root, 'data', release.declaredFiles[index])));
            assert.equal(JSON.stringify(layered).includes('unselected'), false);
        }
        assert.throws(() => utility.declaredReleaseFiles(['owner'], [{ moduleName: 'owner', declaredFiles: ['../headers/escapeHeader.js'] }], 'headers'));
        assert.throws(() => utility.declaredReleaseFiles(['owner'], [{ moduleName: 'owner', declaredFiles: ['sample-v001/headers/missingHeader.js'] }], 'headers'));
    } finally {
        delete global.NODICS;
        fs.rmSync(root, { recursive: true, force: true });
    }
});

test('release discovery expands the dataset name and ignores prefix-like payload fields', t => {
    const owner = require('../src/service/release/defaultDataReleaseService');
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-header-prefix-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const header = 'core-v001/headers/selectionHeader.js';
    const selected = 'core-v001/records/selectedRows01.js';
    const unrelated = 'core-v001/records/unselectedRows01.js';
    fs.mkdirSync(path.join(root, 'core-v001/headers'), {recursive: true});
    fs.mkdirSync(path.join(root, 'core-v001/records'), {recursive: true});
    fs.writeFileSync(path.join(root, header), 'module.exports = ' + JSON.stringify({
        owner: {selectedRows: {
            options: {schemaName: 'entry', operation: 'saveAll'},
            query: {code: '$code'},
            local: {options: {dataFilePrefix: 'unselectedRows'}}
        }}
    }));
    for (const file of [selected, unrelated]) fs.writeFileSync(path.join(root, file), 'module.exports = {};');
    const files = owner.currentReleaseFiles({name: 'owner'}, root, 'core-v001', {[header]: 'previous'}, true);
    assert.deepEqual(Object.keys(files).sort(), [header, selected].sort());
});

test('source discovery reads asset descriptors only from the selected media datasets', t => {
    const owner = require('../src/service/release/defaultDataReleaseService');
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-release-media-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const paths = {
        header: 'core-v001/headers/selectionHeader.js',
        unrelated: 'core-v001/records/employee.js',
        media: 'core-v001/records/pictures.js',
        selectedAsset: 'core-v001/assets/owner.png',
        unrelatedAsset: 'core-v001/assets/other.png',
        sameSuffix: 'core-v001/other/assets/owner.png'
    };
    const data = new Map([
        [paths.header, 'module.exports = ' + JSON.stringify({
            profile: {employee: {options: {schemaName: 'employee', operation: 'saveAll'}}},
            media: {pictures: {options: {schemaName: 'media', operation: 'saveAll'}}}
        })],
        [paths.unrelated, 'throw new Error("private bootstrap belongs to execution");'],
        [paths.media, 'module.exports = ' + JSON.stringify({one: {
            code: 'owner', sourceFile: 'assets/owner.png',
            unrelatedMetadata: {asset: {sourceFile: 'assets/other.png'}}
        }})],
        [paths.selectedAsset, 'selected'], [paths.unrelatedAsset, 'unselected'], [paths.sameSuffix, 'another file']
    ]);
    for (const [file, contents] of data) {
        fs.mkdirSync(path.dirname(path.join(root,file)), {recursive:true});
        fs.writeFileSync(path.join(root,file), contents);
    }
    const selected = owner.currentReleaseFiles({name:'owner'}, root, 'core-v001', {[paths.header]: 'previous'}, true);
    assert.deepEqual(Object.keys(selected).sort(), [paths.header, paths.unrelated, paths.media, paths.selectedAsset].sort());
});

test('release inventory accepts only ordinary files before content is opened', t => {
    const release = require('../src/service/release/defaultDataReleaseService');
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-release-members-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const member = path.join(root, 'record.js');
    fs.writeFileSync(member, '');
    assert.deepEqual(release.collectReleaseFiles(root), ['record.js']);
    const realStat = fs.lstatSync;
    t.mock.method(fs, 'lstatSync', (name, ...args) => name === member ? {
        isFile: () => false, isDirectory: () => false, isSymbolicLink: () => false
    } : realStat(name, ...args));
    const owner = { ...release, error: (code, message) => Object.assign(new Error(message), { code }) };
    assert.throws(() => owner.collectReleaseFiles(root), { code: 'ERR_IMP_00003' });
});
