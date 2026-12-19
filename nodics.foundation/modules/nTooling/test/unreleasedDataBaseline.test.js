/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module nTooling/test/unreleasedDataBaseline @description Current source-baseline assertions, never runtime release restrictions. @layer test @owner nTooling
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const service = require('../src/service/project/defaultProjectDataManifestService');
const release = require('../../nData/nImport/import/src/service/release/defaultDataReleaseService');
const importRoot = path.resolve(__dirname, '../../nData/nImport/import');

function fixture(t) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-unreleased-source-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ name: 'import', nodics: { kind: 'module' } }));
    const section = JSON.parse(fs.readFileSync(path.join(importRoot, 'data/manifest.json'))).sections.permissionCatalogue;
    for (const file of Object.keys(section.files)) {
        const destination = path.join(root, 'data', file);
        fs.mkdirSync(path.dirname(destination), { recursive: true });
        fs.copyFileSync(path.join(importRoot, 'data', file), destination);
    }
    const manifest = { contractVersion: 2, module: 'import', sections: { permissionCatalogue: section } };
    const write = () => fs.writeFileSync(path.join(root, 'data/manifest.json'), JSON.stringify(manifest));
    write();
    return { root, manifest, write, check: () => service.validateUnreleasedBaseline({ projectRoot: root }) };
}

test('baseline is read-only, preserves semantic versions and excludes deliberate test modules', t => {
    const f = fixture(t);
    f.manifest.sections.permissionCatalogue.version = '7.8.9'; f.write();
    const before = fs.readFileSync(path.join(f.root, 'data/manifest.json'));
    const excluded = path.join(f.root, 'test/fixtures/versioned');
    fs.mkdirSync(path.join(excluded, 'data/sample-v902'), { recursive: true });
    fs.writeFileSync(path.join(excluded, 'package.json'), JSON.stringify({ name: 'deliberateTest', nodics: { kind: 'module' } }));
    fs.writeFileSync(path.join(excluded, 'data/manifest.json'), '{invalid test-only manifest');
    const result = f.check();
    assert.equal(result.effects, false);
    assert.equal(result.sections[0].version, '7.8.9');
    assert.deepEqual(fs.readFileSync(path.join(f.root, 'data/manifest.json')), before);
});

test('baseline rejects non-v001 sources and retained snapshots including within v001', t => {
    const f = fixture(t);
    fs.mkdirSync(path.join(f.root, 'data/sample-v902'));
    assert.throws(f.check, /v001/);
    fs.rmdirSync(path.join(f.root, 'data/sample-v902'));
    f.manifest.retainedRoots = {}; f.write();
    assert.throws(f.check, /retained|retain/);
    delete f.manifest.retainedRoots;
    f.manifest.sections.permissionCatalogue.sourceRoot = 'init-v002'; f.write();
    assert.throws(f.check, /v001/);
});

test('canonical owner validation rejects missing files and checksum drift without refresh', t => {
    const f = fixture(t), file = Object.keys(f.manifest.sections.permissionCatalogue.files)[0];
    const absolute = path.join(f.root, 'data', file), before = fs.readFileSync(absolute);
    fs.unlinkSync(absolute);
    assert.throws(f.check);
    fs.writeFileSync(absolute, Buffer.concat([before, Buffer.from('\n// drift\n')]));
    assert.throws(f.check);
    fs.writeFileSync(absolute, before);
    assert.equal(f.check().effects, false);
});

test('superseded files left inside v001 are not shipping baseline payload', t => {
    const f = fixture(t);
    fs.writeFileSync(path.join(f.root, 'data/init-v001/superseded.js'), 'module.exports = {};');
    assert.throws(f.check, /Unselected baseline payload/);
});

test('canonical prerequisite pins detect missing targets, changed versions and changed hashes', t => {
    const f = fixture(t);
    const owner = Object.assign(Object.create(release), { configuration: () => require('../../nData/nImport/import/config/properties').data.dataReleases });
    const descriptor = owner.inspectManifest({ name: 'import', path: f.root }, 'init', path.join(f.root, 'data/manifest.json'), f.manifest.sections.permissionCatalogue, 'permissionCatalogue', true);
    const pin = { moduleName: 'import', sectionCode: 'permissionCatalogue', version: descriptor.version, checksum: descriptor.checksum };
    f.manifest.sections.consumer = { ...structuredClone(f.manifest.sections.permissionCatalogue), prerequisites: [pin] }; f.write();
    assert.equal(f.check().sections.length, 2);
    for (const patch of [{ sectionCode: 'missing' }, { version: '9.9.9' }, { checksum: '0'.repeat(64) }]) {
        f.manifest.sections.consumer.prerequisites = [{ ...pin, ...patch }]; f.write();
        assert.throws(f.check, /prerequisite drift/);
    }
});

test('offline inspection never evaluates bootstrap records or replaces runtime discovery', t => {
    const f = fixture(t);
    const section = f.manifest.sections.permissionCatalogue;
    const dataRoot = path.join(f.root, 'data');
    const manifestPath = path.join(dataRoot, 'manifest.json');
    const addProbe = (code, file) => {
        const absolute = path.join(dataRoot, file);
        fs.mkdirSync(path.dirname(absolute), { recursive: true });
        const content = 'throw new Error("unexpected evaluation of ' + code + '");';
        fs.writeFileSync(absolute, content);
        const hash = require('node:crypto').createHash('sha256').update(content).digest('hex');
        f.manifest.sections[code] = { ...structuredClone(section), files: { [file]: hash } };
    };
    addProbe('bootstrapRecord', 'init-v001/records/bootstrapProbe.js');
    addProbe('bootstrapHeader', 'init-v001/headers/bootstrapProbeHeader.js');
    f.write();
    const original = release.currentReleaseFiles;
    assert.equal(f.check().sections.length, 3);
    assert.equal(release.currentReleaseFiles, original);
    const owner = Object.assign(Object.create(release), { configuration: () => require('../../nData/nImport/import/config/properties').data.dataReleases });
    const inspect = code => owner.inspectManifest({ name: 'import', path: f.root }, 'init',
        manifestPath, f.manifest.sections[code], code, true);
    assert.doesNotThrow(() => inspect('bootstrapRecord'));
    assert.throws(() => inspect('bootstrapHeader'), /unexpected evaluation of bootstrapHeader/);
});

test('current framework shipping manifests use the unreleased owner baseline', () => {
    const frameworkRoot = path.resolve(__dirname, '../../../..');
    const result = service.validateUnreleasedBaseline({ projectRoot: frameworkRoot });
    assert.ok(result.sections.length > 0);
    for (const section of result.sections) assert.equal(section.version, '0.0.0', section.module + ':' + section.section);
});

test('authored releases require a manifest even when other owners have a valid baseline', t => {
    const f = fixture(t);
    const mod = path.join(f.root, 'modules', 'catalogue');
    const records = path.join(mod, 'data', 'sample-v001', 'records');
    fs.mkdirSync(records, { recursive: true });
    fs.writeFileSync(path.join(mod, 'package.json'), JSON.stringify({ name: 'example.catalogue', nodics: { kind: 'module' } }));
    assert.equal(f.check().sections.length, 1);
    fs.writeFileSync(path.join(records, 'sample.js'), 'throw new Error("must never execute");');
    assert.throws(f.check, /Missing data\/manifest.json for example.catalogue\/sample-v001/);
});

test('non-executable contributions require confined, checksum-matched source bytes', t => {
    const f = fixture(t);
    const sourceRoot = 'example.custom/backoffice', file = sourceRoot + '/view.js';
    const source = 'throw new Error("do not execute contribution");';
    fs.mkdirSync(path.join(f.root, 'data', sourceRoot), { recursive: true });
    const target = path.join(f.root, 'data', file);
    fs.writeFileSync(target, source);
    const pin = require('node:crypto').createHash('sha256').update(source).digest('hex');
    const contribution = f.manifest.sections.view = {
        kind: 'SOURCE_CONTRIBUTION', sourceRoot, version: '0.0.0', files: { [file]: pin },
    };
    f.write();
    assert.equal(f.check().sections.length, 2);
    fs.appendFileSync(target, ' ');
    assert.throws(f.check, /contribution checksum drift/);
    fs.unlinkSync(target);
    assert.throws(f.check);
    const outside = path.join(f.root, 'view.js');
    fs.writeFileSync(outside, source);
    fs.symlinkSync(outside, target);
    assert.throws(f.check);
    contribution.sourceRoot = '..';
    contribution.files = { '../view.js': pin };
    f.write();
    assert.throws(f.check, /Invalid source contribution/);
    contribution.kind = 'OTHER';
    f.write();
    assert.throws(f.check, /Unsupported baseline section/);
});
