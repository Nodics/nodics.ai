/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/test/projectDataManifestContract
 * @description Exercises arbitrary project module manifests, full-plan validation, immutable releases, and filesystem containment.
 * @layer test
 * @owner nTooling
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const service = require('../src/service/project/defaultProjectDataManifestService');
function fixture(t) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'project-manifest-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ name: 'example.application', nodics: { kind: 'application' } }));
    const data = path.join(root, 'modules/warehouse/data');
    fs.mkdirSync(path.join(data, 'core-v001/records'), { recursive: true });
    fs.writeFileSync(path.join(data, '../package.json'), JSON.stringify({ name: 'example.warehouse', nodics: { kind: 'module' } }));
    fs.writeFileSync(path.join(data, 'core-v001/records/items.js'), 'module.exports = { record0: { code: "warehouse-item" } };');
    const manifest = { contractVersion: 2, module: 'example.warehouse', sections: { core: {
        kind: 'DATA_RELEASE', dataType: 'core', version: '0.0.0', files: { 'core-v001/records/items.js': 'outdated' }
    } } };
    const manifestPath = path.join(data, 'manifest.json');
    const write = () => fs.writeFileSync(manifestPath, JSON.stringify(manifest));
    write();
    return { root, data, manifest, manifestPath, write };
}
test('source prerequisites read only the exact declared owner release without bootstrapping runtime configuration', t => {
    const f = fixture(t), root = path.dirname(f.data);
    Object.assign(f.manifest.sections.core, {
        sourceRoot: 'core-v001', owningDomain: 'example.warehouse', lifecycle: 'PUBLISHABLE',
        destinationRole: 'WCMS_STAGED', environmentScope: ['LOCAL'], sensitivity: 'PUBLIC',
        versioningPolicy: 'IMMUTABLE', publicationPolicy: 'REQUIRED',
        initialPublicationPolicy: 'ADMIN_INITIATED', removalPolicy: 'UNPUBLISH_OR_RETIRE'
    });
    f.write();
    service.run({ projectRoot: f.root });
    const selected = service.readReleasePayloads(root, 'core');
    assert.deepEqual(selected.records, { 'core-v001/records/items.js': { record0: { code: 'warehouse-item' } } });
    assert.equal(selected.release.releaseCode, 'example.warehouse:core');
    fs.writeFileSync(path.join(f.data, 'core-v001/records/unselected.js'), 'throw new Error("must never execute");');
    assert.deepEqual(service.readReleasePayloads(root, 'core').records, selected.records);
    assert.throws(() => service.readReleasePayloads(root, 'missing'), /existing owner data release/);
    fs.writeFileSync(path.join(f.data, 'core-v001/records/items.js'), 'module.exports = { changed: true };');
    assert.throws(() => service.readReleasePayloads(root, 'core'), /checksum drift/);
    const manifest = JSON.parse(fs.readFileSync(f.manifestPath));
    manifest.sections.core.version = '0.0.0';
    fs.writeFileSync(path.join(f.data, 'core-v001/records/items.js'), 'module.exports = (() => { throw new Error("must never execute"); })();');
    fs.writeFileSync(f.manifestPath, JSON.stringify(manifest));
    service.run({ projectRoot: f.root });
    assert.throws(() => service.readReleasePayloads(root, 'core'), /executable or unresolved configuration source/);
});
test('generic checksum command only refreshes declared development files in the selected module', t => {
    const f = fixture(t);
    assert.throws(() => service.run({ projectRoot: f.root, check: true }), /require refresh/);
    const result = service.run({ projectRoot: f.root, module: 'example.warehouse' });
    assert.deepEqual(result, [{ module: 'example.warehouse', changedFiles: 1 }]);
    assert.equal(service.run({ projectRoot: f.root, check: true })[0].changedFiles, 0);
    assert.throws(() => service.plan({ projectRoot: f.root, module: 'unavailable' }), /unavailable/);
    assert.equal(fs.existsSync(path.join(f.root, 'data')), false, 'No invented application pack');
});
test('generated project roots can check child manifests without adopting an application identity', t => {
    const f = fixture(t);
    const metadata = { name: 'example.project', nodics: { kind: 'project' } };
    const rootFile = path.join(f.root, 'package.json');
    fs.writeFileSync(rootFile, JSON.stringify(metadata));
    assert.throws(() => service.plan({ projectRoot: f.root }), /customer application project/);
    fs.writeFileSync(rootFile, JSON.stringify({ ...metadata, groupName: 'example' }));
    assert.equal(service.run({ projectRoot: f.root })[0].changedFiles, 1);
    assert.equal(service.run({ projectRoot: f.root, check: true })[0].changedFiles, 0);
    fs.writeFileSync(rootFile, JSON.stringify({ ...metadata, nodics: { kind: 'group' }, groupName: 'example' }));
    assert.throws(() => service.plan({ projectRoot: f.root }), /customer application project/);
});
test('an immutable or escaping release prevents every manifest write', t => {
    const f = fixture(t);
    f.manifest.sections.stable = { kind: 'DATA_RELEASE', version: '1.0.0', files: { 'core-v001/records/items.js': 'outdated' } };
    f.write();
    const before = fs.readFileSync(f.manifestPath, 'utf8');
    assert.throws(() => service.run({ projectRoot: f.root }), /Immutable release/);
    assert.equal(fs.readFileSync(f.manifestPath, 'utf8'), before);
    delete f.manifest.sections.stable;
    f.manifest.sections.core.files = { '../package.json': 'outdated' }; f.write();
    assert.throws(() => service.run({ projectRoot: f.root }), /leaves the owning/);
    const outside = path.join(f.root, 'outside.js'); fs.writeFileSync(outside, 'outside');
    fs.symlinkSync(outside, path.join(f.data, 'core-v001/records/escape.js'));
    f.manifest.sections.core.files = { 'core-v001/records/escape.js': 'outdated' }; f.write();
    assert.throws(() => service.run({ projectRoot: f.root }), /outside its owning/);
});

test('release source selection and checksum tooling require the original owner paths', t => {
    const f = fixture(t), owner = { name: f.manifest.module, path: path.dirname(f.data) };
    const releases = service.sourceReleaseReader();
    const validator = require('../src/service/quality/defaultFrameworkRootValidationService');
    service.run({ projectRoot: f.root });
    const original = fs.readFileSync(f.manifestPath);
    assert.equal(releases.readAggregateManifest(owner, f.manifestPath).module, owner.name);
    validator.visitDataManifestFolder(owner.path, new Set(['DATA_RELEASE']), new Set());
    const records = path.join(f.data, 'core-v001/records');
    fs.renameSync(records, records + '-original');
    fs.symlinkSync(records + '-original', records, 'dir');
    assert.throws(() => service.run({ projectRoot: f.root }), /outside its owning/);
    assert.throws(() => validator.visitDataManifestFolder(owner.path, new Set(['DATA_RELEASE']), new Set()), /symbolic link/);
    assert.deepEqual(fs.readFileSync(f.manifestPath), original);
    fs.renameSync(f.manifestPath, f.manifestPath + '.retained');
    fs.symlinkSync(f.manifestPath + '.retained', f.manifestPath);
    assert.throws(() => releases.readAggregateManifest(owner, f.manifestPath), /symlink/);
});

test('manifest paths and section shapes are validated before writes', t => {
    const f = fixture(t);
    for (const invalid of [[], null, 'invalid']) {
        f.manifest.sections = invalid; f.write();
        assert.throws(() => service.plan({ projectRoot: f.root }), /contractVersion 2/);
    }
    f.manifest.sections = { core: null }; f.write();
    assert.throws(() => service.plan({ projectRoot: f.root }), /section must be an object/);
    const outside = path.join(f.root, 'external-manifest.json');
    fs.renameSync(f.manifestPath, outside);
    fs.symlinkSync(outside, f.manifestPath);
    assert.throws(() => service.run({ projectRoot: f.root }), /outside its owning project module/);
});

test('forward planning retains exact historical metadata and files without writing or changing identity', t => {
    const f = fixture(t);
    service.run({ projectRoot: f.root });
    const manifest = JSON.parse(fs.readFileSync(f.manifestPath));
    manifest.sections.core.sourceRoot = 'core-v001';
    manifest.sections.core.version = '1.0.0';
    fs.writeFileSync(path.join(f.data, 'core-v001/release.descriptor.json'), '{}\n');
    fs.cpSync(path.join(f.data, 'core-v001'), path.join(f.data, 'core-v002'), { recursive: true });
    fs.writeFileSync(path.join(f.data, 'core-v002/records/items.js'), 'module.exports = { record0: { code: "next" } };');
    const before = fs.readFileSync(f.manifestPath);
    const next = service.planForwardRelease({ dataRoot: f.data, manifest, sectionCode: 'core', sourceRoot: 'core-v002', version: '1.0.1' });
    assert.deepEqual(fs.readFileSync(f.manifestPath), before);
    assert.deepEqual(next.retainedRoots['core-v001'].sections.core, manifest.sections.core);
    assert(next.retainedRoots['core-v001'].files['core-v001/release.descriptor.json']);
    assert.equal(next.sections.core.version, '1.0.1');
    assert.equal(manifest.sections.core.version, '1.0.0');
    fs.writeFileSync(f.manifestPath, JSON.stringify(next));
    assert.equal(service.run({ projectRoot: f.root, check: true })[0].changedFiles, 0);
    fs.cpSync(path.join(f.data, 'core-v002'), path.join(f.data, 'core-v003'), { recursive: true });
    const third = service.planForwardRelease({ dataRoot: f.data, manifest: next, sectionCode: 'core', sourceRoot: 'core-v003', version: '1.0.2' });
    assert.deepEqual(Object.keys(third.retainedRoots), ['core-v001', 'core-v002']);
    assert.deepEqual(third.retainedRoots['core-v001'], next.retainedRoots['core-v001']);
    assert.deepEqual(third.retainedRoots['core-v002'].sections.core, next.sections.core);
    for (const options of [ { version: '1.0.0' }, { sourceRoot: 'core-v001' }, { sourceRoot: '../escape' } ]) {
        assert.throws(() => service.planForwardRelease({ dataRoot: f.data, manifest, sectionCode: 'core', sourceRoot: 'core-v002', version: '1.0.1', ...options }));
    }
    fs.writeFileSync(path.join(f.data, 'core-v001/records/items.js'), 'changed');
    assert.throws(() => service.planForwardRelease({ dataRoot: f.data, manifest, sectionCode: 'core', sourceRoot: 'core-v002', version: '1.0.1' }), /Immutable release/);
    assert.throws(() => service.run({ projectRoot: f.root }), /checksum/);
    assert.deepEqual(JSON.parse(fs.readFileSync(f.manifestPath)), next);
});

test('section-scoped forward planning leaves shared-root siblings active and independently mutable', t => {
    const f = fixture(t);
    service.run({ projectRoot: f.root });
    const manifest = JSON.parse(fs.readFileSync(f.manifestPath));
    manifest.sections.core.sourceRoot = 'core-v001';
    manifest.sections.core.version = '1.0.0';
    fs.writeFileSync(path.join(f.data, 'core-v001/records/sibling.js'), 'module.exports = {};');
    const policy = require('../../nData/nImport/import/src/service/release/defaultDataReleaseService');
    manifest.sections.sibling = { ...manifest.sections.core, version: '0.0.0', files: {
        'core-v001/records/sibling.js': policy.sourceRootFiles(f.data, 'core-v001')['core-v001/records/sibling.js']
    } };
    fs.mkdirSync(path.join(f.data, 'core-v002/records'), { recursive: true });
    fs.copyFileSync(path.join(f.data, 'core-v001/records/items.js'), path.join(f.data, 'core-v002/records/items.js'));
    const next = service.planForwardRelease({ dataRoot: f.data, manifest, sectionCode: 'core', sourceRoot: 'core-v002', version: '1.0.1', retentionScope: 'SECTIONS' });
    assert.deepEqual(next.sections.sibling, manifest.sections.sibling);
    assert.deepEqual(next.retainedRoots['core-v001'].files, manifest.sections.core.files);
    assert.equal(next.retainedRoots['core-v001'].scope, 'SECTIONS');
    assert(!Object.keys(next.sections.core.files).some(file => file.endsWith('sibling.js')));
    fs.writeFileSync(path.join(f.data, 'core-v001/records/sibling.js'), 'module.exports = { changed: true };');
    assert.doesNotThrow(() => policy.validateRetainedRoots(f.data, next));
    fs.writeFileSync(f.manifestPath, JSON.stringify(next));
    assert.equal(service.run({ projectRoot: f.root })[0].changedFiles, 1);
    assert.deepEqual(JSON.parse(fs.readFileSync(f.manifestPath)).retainedRoots, next.retainedRoots);
});

test('portable native credential sources are checked without executing records or disclosing values', t => {
    const f = fixture(t), section = f.manifest.sections.core;
    const filename = 'core-v001/records/items.js';
    const source = path.join(f.data, filename);
    const secret = require('node:crypto').randomUUID();
    section.environmentScope = ['ALL'];
    f.write();
    const declared = fs.readFileSync(f.manifestPath, 'utf8');
    fs.writeFileSync(source, 'throw new Error("record executed"); const value = ' + JSON.stringify(secret) +
        '; const credential = { password: value }; module.exports = { a: { password: credential }, b: { password: { password: value } } };');
    assert.throws(() => service.run({ projectRoot: f.root }), error =>
        /records[/]items.js: 2 authored native password literal/.test(error.message) &&
        !error.message.includes(secret) && !error.message.includes('record executed'));
    assert.equal(fs.readFileSync(f.manifestPath, 'utf8'), declared);
    for (const scope of [['LOCAL'], ['TEST']]) {
        section.environmentScope = scope; f.write();
        assert.doesNotThrow(() => service.plan({ projectRoot: f.root }));
    }
    section.environmentScope = ['PRODUCTION']; f.write();
    fs.writeFileSync(source, 'throw new Error("record executed"); module.exports = { a: { password: { password: governed.privateValue } }, b: { password: "existing-record-id" } };');
    assert.doesNotThrow(() => service.plan({ projectRoot: f.root }));
    const jsonFile = 'core-v001/records/portable.json';
    fs.writeFileSync(path.join(f.data, jsonFile), JSON.stringify({ row: { password: { password: secret } } }));
    assert.doesNotThrow(() => service.plan({ projectRoot: f.root }));
    section.files[jsonFile] = 'outdated'; f.write();
    assert.throws(() => service.run({ projectRoot: f.root, check: true }), error =>
        /records[/]portable.json: 1 authored native password literal/.test(error.message) && !error.message.includes(secret));
});

test('a renamed Sample is selected by owner, destination and enabled schema binding', t => {
    const f = fixture(t), root = path.dirname(f.data);
    const select = { owningDomain: 'example.warehouse', destinationRole: 'WCMS_STAGED', environmentClass: 'LOCAL' };
    assert.deepEqual(service.sampleSections(root, select), []);
    fs.renameSync(path.join(f.data, 'core-v001'), path.join(f.data, 'sample-v001'));
    fs.mkdirSync(path.join(f.data, 'sample-v001/headers'));
    const binding = { example: { warehouse: { options: {
        enabled: true, schemaName: 'warehouse', dataFilePrefix: 'items'
    } } } };
    fs.writeFileSync(path.join(f.data, 'sample-v001/headers/setup.js'), 'module.exports = ' + JSON.stringify(binding) + ';');
    f.manifest.sections = { openingStock: {
        kind: 'DATA_RELEASE', dataType: 'sample', version: '0.0.0', selectionPolicy: 'EXPLICIT',
        sourceRoot: 'sample-v001', owningDomain: select.owningDomain, lifecycle: 'PUBLISHABLE',
        destinationRole: select.destinationRole, environmentScope: ['LOCAL'], sensitivity: 'PUBLIC',
        versioningPolicy: 'IMMUTABLE', publicationPolicy: 'REQUIRED',
        initialPublicationPolicy: 'ADMIN_INITIATED', removalPolicy: 'UNPUBLISH_OR_RETIRE',
        files: { 'sample-v001/records/items.js': 'outdated', 'sample-v001/headers/setup.js': 'outdated' }
    } };
    f.write();
    service.run({ projectRoot: f.root });
    assert.deepEqual(service.sampleSections(root, select), ['openingStock']);
    for (const drift of [{ destinationRole: 'WCMS_ONLINE' }, { environmentClass: 'PRODUCTION' },
        { owningDomain: 'anotherOwner' }, { installer: 'ANOTHER_INSTALLER' }]) {
        const changed = { ...select, ...drift };
        assert.deepEqual(service.sampleSections(root, changed), []);
        assert.throws(() => service.readReleasePayloads(root, 'openingStock', ['warehouse'], changed),
            /no longer matches/);
    }
    assert.equal(service.readReleasePayloads(root, 'openingStock', ['warehouse'], select).headers.length, 1);
    const read = schema => service.readReleasePayloads(root, 'openingStock', [schema]);
    assert.deepEqual(read('other').records, {});
    assert.equal(read('warehouse').records['sample-v001/records/items.js'].record0.code, 'warehouse-item');
    fs.appendFileSync(path.join(f.data, 'sample-v001/headers/setup.js'), ' ');
    assert.throws(() => read('warehouse'), /checksum drift/);
});
