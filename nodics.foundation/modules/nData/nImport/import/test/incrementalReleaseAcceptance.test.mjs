/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
/** @module import/test/incrementalReleaseAcceptance @description Source qualification and isolated acceptance-coordinator sequencing; not live evidence. @layer test @owner import @override Extend the owner-port scenarios and add exact archived pins for future fixture releases. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { incrementalAcceptance as spec, incrementalAcceptanceSource, incrementalAcceptanceApiClient, runIncrementalReleaseAcceptance as run }
  from './helpers/defaultIncrementalReleaseAcceptanceService.mjs';
const require = createRequire(import.meta.url);

test('shipping Import catalogue does not discover isolated acceptance releases', () => {
  const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
  const owner = require('../src/service/release/defaultDataReleaseService');
  require('./helpers/releaseExecution')({ modules: { import: { name: 'import', path: root, index: '1' } }, runtimeRole: 'PLATFORM' });
  assert(!owner.discoverReleases('sample').some(release => release.releaseCode === spec.releaseCode));
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'data/manifest.json')));
  assert.equal(manifest.sections[spec.sectionCode], undefined);
  assert.equal(manifest.retainedRoots, undefined);
  for (const name of ['sample-v901', 'sample-v902', 'sample-v903', 'sample-v904', 'sample-v905', 'sample-v906']) assert.equal(fs.existsSync(path.join(root, 'data', name)), false);
});

test('API adapter reads only exact fixture codes and uses conditional owner updates', async () => {
  const calls = [];
  const original = { _id: 'fixture', code: spec.codes[1], moduleName: 'import', schemaName: 'importDefinition', enabled: false, description: spec.initial };
  const changed = { ...original, description: spec.businessEdit };
  const client = incrementalAcceptanceApiClient(async (url, options) => {
    calls.push({ url, options });
    if (options?.method === 'PATCH') return { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: 1, modifiedCount: 1, models: [changed] } };
    if (url.includes('/run/history')) return { code: 'SUC_IMP_00000', data: [] };
    return { code: 'SUC_FIND_00000', result: [], count: 0 };
  });
  assert.deepEqual(await client.readRecords(spec.codes), []);
  assert(calls.every(call => call.url.startsWith('/nodics/import/v0/importdefinition/code/nodicsImportAcceptance')));
  await client.updateDescription(original, spec.businessEdit);
  assert.equal(calls[2].options.method, 'PATCH');
  assert.deepEqual(calls[2].options.body.query, original);
  await assert.rejects(client.updateDescription({ code: 'unrelated', enabled: false }, spec.changed));
  assert.deepEqual(await client.history(spec.releaseCode), []);
  assert(calls.at(-1).url.includes('/run/history?dataType=sample&moduleName=' + spec.moduleName));
});

test('record and release ports reject negative, unrelated and incomplete receipts', async () => {
  const row = { _id: 'fixture', code: spec.codes[1], moduleName: 'import', schemaName: 'importDefinition', enabled: false, description: spec.initial };
  const find = { code: 'SUC_FIND_00000', count: 1, result: [row] };
  for (const receipt of [find, { ...find, success: false }, { ...find, count: 2 }, { ...find, code: 'SUC_IMP_00000' }])
    await assert.rejects(incrementalAcceptanceApiClient(async () => receipt).readRecords(spec.codes));
  const changed = { ...row, description: spec.businessEdit };
  const update = { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: 1, modifiedCount: 1, models: [changed] } };
  for (const receipt of [{ ...update, failed: true }, { ...update, result: { ...update.result, modifiedCount: 0 } },
    { ...update, result: { ...update.result, models: [row] } }, { ...update, result: { ...update.result, models: [{ ...changed, _id: 'another' }] } }])
    await assert.rejects(incrementalAcceptanceApiClient(async () => receipt).updateDescription(row, spec.businessEdit));
  const data = { releases: [], importRun: { runId: 'original' }, result: { releases: [] } };
  assert.deepEqual(await incrementalAcceptanceApiClient(async () => ({ code: 'SUC_IMP_00000', data })).install({}), data);
  for (const receipt of [{ code: 'SUC_FIND_00000', data: [] }, { code: 'SUC_IMP_00000', failed: true, data: [] },
    { code: 'SUC_IMP_00000', data: [], result: [] }])
    await assert.rejects(incrementalAcceptanceApiClient(async () => receipt).catalogue());
});

test('fixture successor retains predecessor bytes, release identity and explicit Local scope', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-incremental-contract-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const owner = require('../src/service/release/defaultDataReleaseService');
  require('./helpers/releaseExecution')({ modules: { [spec.moduleName]: { name: spec.moduleName, path: root, index: '1' } }, runtimeRole: 'PLATFORM' });
  const before = incrementalAcceptanceSource('predecessor');
  const after = incrementalAcceptanceSource('successor');
  for (const [name, bytes] of Object.entries(before.files)) assert.equal(after.files[name], bytes);
  for (const source of Object.values(after.files)) {
    for (const tag of ['@module', '@description', '@layer', '@owner', '@override']) assert.ok(source.includes(tag));
  }
  let predecessor;
  for (const fixture of [before, after]) {
    for (const [name, bytes] of Object.entries(fixture.files)) {
      const target = path.join(root, 'data', name);
      fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, bytes);
    }
    fs.writeFileSync(path.join(root, 'data/manifest.json'), JSON.stringify({ contractVersion: 2, module: spec.moduleName,
      sections: { [spec.sectionCode]: fixture.section }, retainedRoots: fixture.retainedRoots }));
    const releases = owner.discoverReleases('sample');
    assert.equal(releases.length, 1);
    const release = releases[0];
    assert.equal(release.invalidManifest, undefined);
    assert.equal(release.releaseCode, spec.releaseCode);
    assert.equal(release.selectionPolicy, 'EXPLICIT');
    assert.deepEqual(release.environmentScope, ['LOCAL']);
    assert.equal(release.destinationRole, 'PLATFORM');
    if (!predecessor) predecessor = release;
    else {
      assert.equal(release.version, spec.successor);
      assert.equal(owner.installationCode('default', predecessor), owner.installationCode('default', release));
      assert.equal(owner.toCatalogueItem(release, { version: predecessor.version, checksum: predecessor.checksum, status: 'CURRENT' }, false).status, 'UPDATE_AVAILABLE');
    }
  }
});

const historicalFixtures = [
  {
    archive: 'historical-sources.json',
    manifestSha256: 'edc61634a9bd96213a3c43b366c2bdc6f79655fa46ed1e2b2ba50b8f4a35bf41',
    pins: {
      '1.0.0': '66dfb64736863be23f0f33edee73e71824fb69ebe41620977ff5a2859789ef64',
      '1.0.1': 'cd60ab019351d3fe1a51e85a742a0b5bf1321e0e555eb7d0041fd35aac129446',
    },
  },
  {
    archive: 'historical-sources-1.0.2-1.0.3.json',
    manifestSha256: '04809289f2e7b16ba9aa3f8aff9cc70804f74dc4b0cffd4660d3a5fcc5d301dc',
    pins: {
      '1.0.2': 'bea75d0e85ce2ac3d5f249071763c61dc76b45f750ca853350af0580da69ec6e',
      '1.0.3': 'e45462876cbf261087c885206ed9fa281392ec19929d31e08110afefebf870ed',
    },
  },
];

for (const history of historicalFixtures) {
  test(`original releases ${Object.keys(history.pins).join(' and ')} replay and reject any changed member`, t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-historical-import-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const owner = require('../src/service/release/defaultDataReleaseService');
    require('./helpers/releaseExecution')({ modules: { [spec.moduleName]: { name: spec.moduleName, path: root, index: '1' } }, runtimeRole: 'PLATFORM' });
    const archive = JSON.parse(fs.readFileSync(new URL('./fixtures/incrementalAcceptance/' + history.archive, import.meta.url)));
    const manifest = JSON.parse(archive.manifest);
    const data = path.join(root, 'data');
    const manifestFile = path.join(data, 'manifest.json');
    assert.equal(createHash('sha256').update(archive.manifest).digest('hex'), history.manifestSha256);
    for (const [name, source] of Object.entries(archive.files)) {
      const destination = path.join(data, name);
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      fs.writeFileSync(destination, source);
    }
    fs.writeFileSync(manifestFile, archive.manifest);
    const pins = history.pins;
    const sections = [...Object.values(manifest.retainedRoots).map(retained => retained.sections[spec.sectionCode]), manifest.sections[spec.sectionCode]];
    assert.deepEqual(sections.map(section => section.version), Object.keys(pins));
    assert.deepEqual(Object.keys(archive.files).sort(), sections.flatMap(section => Object.keys(section.files)).sort());
    for (const section of sections) {
      const inspect = () => owner.inspectSourceManifest({ name: spec.moduleName }, manifestFile, section, spec.sectionCode);
      assert.equal(inspect().checksum, pins[section.version]);
      for (const [name, digest] of Object.entries(section.files)) {
        const member = path.join(data, name);
        assert.equal(createHash('sha256').update(fs.readFileSync(member)).digest('hex'), digest);
        fs.appendFileSync(member, '\n');
        assert.throws(inspect, error => error.code === 'ERR_IMP_00003');
        fs.writeFileSync(member, archive.files[name]);
      }
      const retained = { version: section.version, checksum: pins[section.version], status: 'CURRENT' };
      assert.equal(owner.toCatalogueItem(inspect(), retained, false).status, 'CURRENT');
    }
  });
}

function fixture() {
  let release = { releaseCode: spec.releaseCode, dataType: spec.dataType, destinationRole: spec.destinationRole,
    status: 'NOT_INSTALLED', version: spec.predecessor, checksum: 'a'.repeat(64) };
  let rows = [], runs = [], writes = 0;
  const client = {
    catalogue: async () => [structuredClone(release)],
    readRecords: async codes => { assert.deepEqual(codes, spec.codes); return structuredClone(rows); },
    updateDescription: async (original, description) => {
      writes++; const row = rows.find(item => item._id === original._id);
      assert.equal(row.description, original.description); row.description = description; return structuredClone(row);
    },
    validate: async plan => { assert.deepEqual(plan.releaseCodes, [spec.releaseCode]); return { validation: { ready: true, importExecuted: false, skipped: release.status === 'CURRENT' } }; },
    install: async () => {
      if (release.status === 'CURRENT') throw Object.assign(new Error('Duplicate request'), { code: 'ERR_IMP_00003' });
      writes++;
      if (release.version === spec.predecessor) {
        rows = spec.codes.map((code, index) => ({ _id: 'fixture-' + index, code, enabled: false,
          moduleName: 'import', schemaName: 'importDefinition', description: spec.initial }));
        release.status = 'CURRENT'; release.installedVersion = spec.predecessor;
      } else {
        for (const row of rows) if ([spec.initial, spec.changed].includes(row.description)) row.description = spec.changed;
        release.status = rows.every(row => row.description === spec.changed) ? 'CURRENT' : 'FAILED';
        if (release.status === 'CURRENT') release.installedVersion = spec.successor;
      }
      runs.push({ runId: 'run-' + writes, status: release.status, dataReleases: [structuredClone(release)] });
      if (release.status === 'FAILED') throw Object.assign(new Error('Conditional update did not match'), { code: 'ERR_IMP_00001' });
      return { runId: runs.at(-1).runId };
    },
    history: async () => structuredClone(runs),
  };
  return { client, writes: () => writes, rows: () => rows, promote: () => {
    release = { ...release, status: 'UPDATE_AVAILABLE', version: spec.successor, checksum: 'b'.repeat(64) };
  } };
}

test('explicit sequence proves predecessor upgrade, edited-row conflict, partial effect and unchanged-source retry', async () => {
  const f = fixture();
  await run({ client: f.client }); assert.equal(f.writes(), 0);
  await assert.rejects(run({ client: f.client, phase: 'install-predecessor' }), /Explicit/);
  const execute = phase => run({ client: f.client, phase, execute: true });
  const first = await execute('install-predecessor');
  await execute('edit'); f.promote();
  const failed = await execute('attempt-successor');
  assert.equal(failed.conflictPreserved, true);
  assert.equal(failed.after[1].description, spec.businessEdit);
  assert.equal(failed.after[0]._id, first.after[0]._id);
  const resolved = await run({ client: f.client, phase: 'resolve-conflict', execute: true, prior: failed });
  const retried = await run({ client: f.client, phase: 'retry-successor', execute: true, prior: resolved });
  const writes = f.writes();
  const current = await execute('verify-current');
  assert.equal(current.replayRejected, true);
  assert.equal(current.failureCode, 'ERR_IMP_00003');
  assert.equal(f.writes(), writes);
  assert.deepEqual(current.after, retried.after);
  assert.equal(f.rows().length, 2);
  assert.equal(current.history.length, 3);
});

test('existing records, unadopted source and absent prior failure cannot authorize an overwrite', async () => {
  const f = fixture();
  await run({ client: f.client, phase: 'install-predecessor', execute: true });
  const writes = f.writes();
  await assert.rejects(run({ client: f.client, phase: 'install-predecessor', execute: true }));
  await assert.rejects(run({ client: f.client, phase: 'attempt-successor', execute: true }));
  assert.equal(f.writes(), writes);
});

test('blocked, missing or mutating preflight cannot invoke installation', async () => {
  for (const validation of [undefined, { ready: false, importExecuted: false }, { ready: true, importExecuted: true }]) {
    const f = fixture();
    f.client.validate = async () => ({ validation });
    await assert.rejects(run({ client: f.client, phase: 'install-predecessor', execute: true }));
    assert.equal(f.writes(), 0);
  }
});

async function currentFixture() {
  const f = fixture();
  await run({ client: f.client, phase: 'install-predecessor', execute: true });
  await run({ client: f.client, phase: 'edit', execute: true });
  f.promote();
  const failed = await run({ client: f.client, phase: 'attempt-successor', execute: true });
  const resolved = await run({ client: f.client, phase: 'resolve-conflict', execute: true, prior: failed });
  await run({ client: f.client, phase: 'retry-successor', execute: true, prior: resolved });
  return f;
}

test('current replay rejects changed owner records even with the expected rejection', async () => {
  const f = await currentFixture();
  f.client.install = async () => { f.rows()[0].active = false; throw Object.assign(new Error('Rejected'), { code: 'ERR_IMP_00003' }); };
  await assert.rejects(run({ client: f.client, phase: 'verify-current', execute: true }), /Current replay changed/);
});

test('current replay propagates unrelated errors and rejects successful installation responses', async () => {
  for (const code of ['ERR_AUTH_00001', 'ERR_IMP_00010', undefined]) {
    const f = await currentFixture();
    const error = Object.assign(new Error('Selected data releases are already current'), { code });
    f.client.install = async () => { throw error; };
    await assert.rejects(run({ client: f.client, phase: 'verify-current', execute: true }), actual => actual === error);
  }
  const f = await currentFixture();
  f.client.install = async () => ({ skipped: true });
  await assert.rejects(run({ client: f.client, phase: 'verify-current', execute: true }), /must reject duplicate/);
});

test('current replay requires skipped preflight before dispatch', async () => {
  const f = await currentFixture();
  f.client.validate = async () => ({ validation: { ready: true, importExecuted: false } });
  let dispatched = false;
  f.client.install = async () => { dispatched = true; };
  await assert.rejects(run({ client: f.client, phase: 'verify-current', execute: true }), /preflight must skip/);
  assert.equal(dispatched, false);
});

test('current replay rejects history or source drift after expected rejection', async () => {
  for (const drift of ['history', 'version', 'checksum', 'status']) {
    const f = await currentFixture();
    const install = f.client.install;
    const history = f.client.history;
    const catalogue = f.client.catalogue;
    let attempted = false;
    f.client.install = async plan => { attempted = true; return install(plan); };
    f.client.history = async () => {
      const rows = await history();
      if (attempted && drift === 'history') rows[0].status = 'CHANGED';
      return rows;
    };
    f.client.catalogue = async () => {
      const rows = await catalogue();
      if (attempted && drift !== 'history') rows[0][drift] = 'CHANGED';
      return rows;
    };
    await assert.rejects(run({ client: f.client, phase: 'verify-current', execute: true }), { code: 'ERR_ASSERTION' });
  }
});
