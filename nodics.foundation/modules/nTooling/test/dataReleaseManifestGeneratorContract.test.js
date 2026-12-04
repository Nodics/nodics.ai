/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/test/dataReleaseManifestGeneratorContract
 * @description Protects order-independent immutable data-release comparison in the aggregate-manifest generator.
 * @layer test
 * @owner nTooling
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const source = fs.readFileSync(path.resolve(__dirname, '../bin/generate-data-release-manifests.js'), 'utf8');

const test = require('node:test');
const os = require('node:os');
const vm = require('node:vm');
const policy = require('../../nData/nImport/import/src/service/release/defaultDataReleaseService');
const planner = require('../src/service/project/defaultProjectDataManifestService');

test('generator preserves retained roots and rejects drift without inventing conventional releases', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'manifest-generator-retention-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const data = path.join(root, 'data');
    fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ name: 'example.inventory', nodics: { kind: 'module' } }));
    for (const sourceRoot of ['core-v001', 'core-v002']) {
        fs.mkdirSync(path.join(data, sourceRoot, 'records'), { recursive: true });
        fs.writeFileSync(path.join(data, sourceRoot, 'records/item.js'), 'module.exports = {};\n');
    }
    const manifest = planner.planForwardRelease({ dataRoot: data, sectionCode: 'inventory', sourceRoot: 'core-v002', version: '1.0.1', manifest: {
        contractVersion: 2, module: 'example.inventory', sections: { inventory: {
            kind: 'DATA_RELEASE', dataType: 'core', sourceRoot: 'core-v001', version: '1.0.0', files: policy.sourceRootFiles(data, 'core-v001')
        } }
    } });
    const manifestPath = path.join(data, 'manifest.json');
    fs.writeFileSync(manifestPath, JSON.stringify(manifest));
    const run = () => runGenerator(root);
    const before = fs.readFileSync(manifestPath);
    run();
    assert.deepStrictEqual(fs.readFileSync(manifestPath), before);
    assert.deepStrictEqual(Object.keys(JSON.parse(before).sections), ['inventory']);
    fs.writeFileSync(path.join(data, 'core-v001/records/item.js'), 'changed');
    assert.throws(run, /Retained release tree checksum/);
    assert.deepStrictEqual(fs.readFileSync(manifestPath), before);
});

function runGenerator(root, args = []) {
    return vm.runInNewContext(source, {
        require: require('node:module').createRequire(path.resolve(__dirname, '../bin/generate-data-release-manifests.js')),
        __dirname: path.join(root, 'a/b/c/d'), process: { argv: ['node', 'generator', ...args] }, console: { log() {} }
    });
}

test('generator uses the owner inventory, keeps exact historical source and validates every module before writing', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'framework-manifest-owners-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    function owner(folder, name) {
        const home = path.join(root, folder);
        const data = path.join(home, 'data');
        fs.mkdirSync(path.join(data, 'core-v001/records'), { recursive: true });
        fs.writeFileSync(path.join(home, 'package.json'), JSON.stringify({ name, nodics: { kind: 'module' } }));
        fs.writeFileSync(path.join(data, 'core-v001/records/items.js'), 'module.exports = { code: "reviewed" };');
        return data;
    }
    const a = owner('a', 'example.first'), b = owner('b', 'example.second'), fixture = owner('test/fixtures/sample', 'example.fixture');
    runGenerator(root);
    const read = data => JSON.parse(fs.readFileSync(path.join(data, 'manifest.json')));
    assert.equal(read(a).contractVersion, 2);
    assert.equal(fs.existsSync(path.join(fixture, 'manifest.json')), false);
    const previous = read(b), old = previous.sections['core-v001'];
    old.version = '1.0.0';
    fs.writeFileSync(path.join(b, 'manifest.json'), JSON.stringify(previous));
    const originalManifest = fs.readFileSync(path.join(a, 'manifest.json'));
    fs.writeFileSync(path.join(a, 'core-v001/records/added.js'), 'module.exports = {};');
    assert.throws(() => runGenerator(root, ['--release', 'example.second:core=1.0.1']), /distinct successor/);
    assert.deepEqual(fs.readFileSync(path.join(a, 'manifest.json')), originalManifest);
    fs.cpSync(path.join(b, 'core-v001'), path.join(b, 'core-v002'), { recursive: true });
    fs.writeFileSync(path.join(b, 'core-v002/records/items.js'), 'module.exports = { code: "next" };');
    runGenerator(root, ['--release', 'example.second:core=1.0.1']);
    assert.equal(read(b).sections['core-v001'].sourceRoot, 'core-v002');
    assert.deepEqual(read(b).retainedRoots['core-v001'].sections['core-v001'], old);
    assert.deepEqual(Object.keys(read(b).sections), ['core-v001']);
    assert.ok(read(a).sections['core-v001'].files['core-v001/records/added.js']);
});
