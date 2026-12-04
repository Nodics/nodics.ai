/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module validator/test/validatorSampleRelease
 * @description Verifies the shipping and original validator Samples through the same import manifest and handler contracts.
 * @owner validator
 * @layer test
 * @override Keep project-owned Sample releases and their exact evidence in the contributing module's tests.
 */
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const owner = require('../../nData/nImport/import/src/service/release/defaultDataReleaseService');
const providers = require('../src/service/validator/defaultSampleValidatorService');
const archive = require('./fixtures/preproductionValidatorSample/history.json');

test('release zero preserves the original scoped Sample operations and active pre-save rules', t => {
    const moduleRoot = path.resolve(__dirname, '..');
    const historyRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-validator-history-'));
    t.after(() => fs.rmSync(historyRoot, { recursive: true, force: true }));
    const historicManifest = path.join(historyRoot, 'data', 'manifest.json');
    assert.equal(crypto.createHash('sha256').update(archive.manifest).digest('hex'), 'c9e4592ceb739e942f284596e2a061999da4f400fb7f671f360cd7a4a7261544');
    for (const [file, source] of Object.entries(archive.files)) {
        const target = path.join(historyRoot, 'data', file);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, source);
    }
    fs.writeFileSync(historicManifest, archive.manifest);
    const original = JSON.parse(archive.manifest).sections['sample-v001'];
    const source = require('../data/manifest.json').sections['sample-v001'];
    const module = { name: 'validator', path: moduleRoot, index: '1' };
    require('../../nData/nImport/import/test/helpers/releaseExecution')({ modules: { validator: module }, runtimeRole: 'PLATFORM' });
    const receipt = owner.inspectSourceManifest({ ...module, path: historyRoot }, historicManifest, original, 'sample-v001');
    assert.equal(receipt.version, '0.0.1');
    assert.equal(receipt.checksum, '6733c7f2a7df3c1e547cab7d81fc02a86de418244efd15c351283271f23b52b8');
    const active = owner.discoverReleases('sample');
    assert.equal(active.length, 1);
    assert.equal(active[0].version, '0.0.0');
    assert.equal(active[0].releaseCode, receipt.releaseCode);
    assert.equal(active[0].checksum, '3f74cacc6a81b66f0318e0066a303e63528b932a6a3cbf01cda2d23b439821d9');
    assert.deepEqual({ ...source, version: original.version, files: original.files }, original);
    assert.deepEqual(Object.keys(source.files).sort(), Object.keys(archive.files).sort());
    for (const file of Object.keys(source.files)) {
        const current = path.join(moduleRoot, 'data', file);
        const historic = path.join(historyRoot, 'data', file);
        assert.deepEqual(require(current), require(historic));
        const currentBytes = fs.readFileSync(current, 'utf8');
        for (const tag of ['@module', '@description', '@owner', '@layer', '@override']) assert.ok(currentBytes.includes(tag));
        fs.appendFileSync(historic, '\n');
        assert.throws(() => owner.inspectSourceManifest({ ...module, path: historyRoot }, historicManifest, original, 'sample-v001'),
            error => error.code === 'ERR_IMP_00003');
        fs.writeFileSync(historic, archive.files[file]);
    }
    const header = require('../data/sample-v001/headers/validator/defaultSampleValidatorHeader').validator.defaultSampleValidator;
    assert.deepEqual(header.query, { code: '$code' });
    assert.equal(header.options.operation, 'saveAll');
    const definitions = require('../data/sample-v001/records/validator/' + header.options.dataFilePrefix);
    for (const definition of Object.values(definitions)) {
        const [service, method] = definition.handler.split('.');
        assert.equal(service, 'DefaultSampleValidatorService');
        assert.equal(typeof providers[method], 'function');
        assert.equal(definition.trigger, 'preSave');
        assert.equal(definition.active, true);
    }
});
