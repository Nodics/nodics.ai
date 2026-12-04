/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
/** @module import/test/isolatedIncrementalAcceptanceHarness @description Canonical package discovery, isolation and exact retained-source adoption without live providers. @layer test @owner import
 * @override Add project-specific cases in the contributing module’s test suite.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createIsolatedDeployment, inspectDeployment, adoptSource, removeTestSource, runIsolatedIncrementalAcceptance } from './helpers/isolatedIncrementalAcceptanceHarness.mjs';
import { incrementalAcceptance as spec, incrementalAcceptanceSource } from './helpers/defaultIncrementalReleaseAcceptanceService.mjs';
const require = createRequire(import.meta.url);
function fixture(t) {
  const c = createIsolatedDeployment({ ports: { mongo: 59021, redis: 59022, http: 59023, https: 59024 } });
  t.after(() => { c.runtimeRunning = false; removeTestSource(c); });
  return c;
}
function evidence(c) {
  const owner = Object.assign(Object.create(require('../src/service/release/defaultDataReleaseService')), { configuration: () => require('../config/properties').data.dataReleases });
  const release = owner.inspectSourceManifest({ name: spec.moduleName }, path.join(c.moduleRoot, 'data/manifest.json'), incrementalAcceptanceSource('predecessor').section, spec.sectionCode);
  return { phase: 'edit', executed: true, release: { ...release, status: 'CURRENT' }, after: spec.codes.map((code, i) => ({ code, _id: 'test-' + i, description: i ? spec.businessEdit : spec.initial })) };
}
test('real nConfig discovers fixture alongside Import without a registry shadow or security bypass', t => {
  const c = fixture(t), result = inspectDeployment(c);
  assert.equal(result.discovered, true); assert.equal(result.implementingOwner, 'import');
  assert.equal(result.moduleName, 'importAcceptanceFixture');
  assert.equal(result.authenticationBypass, false);
  const source = fs.readFileSync(path.join(c.root, 'envs', c.environmentName, 'config/properties.js'), 'utf8');
  assert(!source.includes('mandatoryBootstrapServices')); assert(!source.includes('servicePrincipalScopes'));
  assert(!source.includes('principalScopeAssignment')); assert(!source.includes('kickoffLocal'));
  for (const inherited of ['securityStamp', 'requireDistributedCache', 'cacheModuleName', 'requestPrivacy', 'fallback']) assert(!source.includes(inherited));
});
test('adoption preserves predecessor bytes and canonical owner receipt identity', t => {
  const c = fixture(t), before = incrementalAcceptanceSource('predecessor');
  const result = adoptSource(c, 'successor', evidence(c));
  assert.equal(result.stage, 'successor');
  for (const [file, bytes] of Object.entries(before.files)) assert.equal(fs.readFileSync(path.join(c.moduleRoot, 'data', file), 'utf8'), bytes);
  assert.equal(inspectDeployment(c).stage, 'successor');
});
test('missing, stale or different receipt cannot adopt and running runtime cannot be changed', t => {
  const c = fixture(t), valid = evidence(c);
  for (const invalid of [undefined, { ...valid, executed: false }, { ...valid, release: { ...valid.release, checksum: '0'.repeat(64) } }, { ...valid, release: { ...valid.release, status: 'NOT_INSTALLED' } }])
    assert.throws(() => adoptSource(c, 'successor', invalid));
  c.runtimeRunning = true; assert.throws(() => adoptSource(c, 'successor', valid), /Stop only/); c.runtimeRunning = false;
  assert.throws(() => adoptSource({ ...c }, 'successor', valid), /Only this harness/);
});
test('changed predecessor bytes refuse promotion without repairing hashes', t => {
  const c = fixture(t), valid = evidence(c), file = Object.keys(incrementalAcceptanceSource('predecessor').files)[0];
  fs.appendFileSync(path.join(c.moduleRoot, 'data', file), '\n// drift');
  assert.throws(() => adoptSource(c, 'successor', valid)); assert.equal(c.stage, 'predecessor');
});
test('the private receiver verifies its certificate and preserves the original origin', async t => {
  const https = await import('node:https');
  const os = await import('node:os');
  const { once } = await import('node:events');
  const { createFixtureTls, createFixtureRequest } = require('../../../../nTooling/test/helpers/runtimeAcceptance/loopbackTls.cjs');
  const { fetchAcceptanceReceiver, parseAcceptanceResponse } = await import('../../../../nTooling/src/service/project/defaultProjectAcceptanceService.mjs');
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-import-tls-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const tls = createFixtureTls(directory);
  const server = https.createServer({ key: fs.readFileSync(tls.keyFile), cert: fs.readFileSync(tls.certificateFile) }, (req, res) => {
    if (req.url === '/redirect') res.writeHead(302, { Location: '/elsewhere' }).end();
    else res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ ok: req.method === 'POST' }));
  });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const origin = 'https://127.0.0.1:' + server.address().port;
  const send = createFixtureRequest(origin, tls.certificateFile);
  const options = { method: 'POST', body: '{}' };
  assert.deepEqual(await parseAcceptanceResponse(await fetchAcceptanceReceiver(origin, '/test', options, send)), { ok: true });
  await assert.rejects(parseAcceptanceResponse(await fetchAcceptanceReceiver(origin, '/redirect', options, send)), /HTTP 302/);
  assert.throws(() => createFixtureRequest(origin.replace('https:', 'http:'), tls.certificateFile), /disposable HTTPS/);
  await assert.rejects(send(new URL('https://localhost/'), { redirect: 'error' }), /original disposable receiver/);
  const second = fs.mkdtempSync(path.join(directory, 'other-'));
  const untrusted = createFixtureRequest(origin, createFixtureTls(second).certificateFile);
  await assert.rejects(fetchAcceptanceReceiver(origin, '/test', options, untrusted), error =>
    ['DEPTH_ZERO_SELF_SIGNED_CERT', 'SELF_SIGNED_CERT_IN_CHAIN', 'CERT_SIGNATURE_FAILURE'].includes(error.code));
});

test('explicit execution is required before providers or project creation', async () => {
  await assert.rejects(runIsolatedIncrementalAcceptance({ execute: false }), /Explicit isolated/);
});
test('the native workflow requires the original explicit private capture attestation before opening a provider', async t => {
  const prior = process.env.NODICS_PRIVATE_CAPTURE_QUALIFIED;
  t.after(() => { if (prior === undefined) delete process.env.NODICS_PRIVATE_CAPTURE_QUALIFIED; else process.env.NODICS_PRIVATE_CAPTURE_QUALIFIED = prior; });
  delete process.env.NODICS_PRIVATE_CAPTURE_QUALIFIED;
  await assert.rejects(runIsolatedIncrementalAcceptance({ execute: true }), /Explicit private-capture launch qualification/);
});
test('offline cleanup refuses provider state and retains source on failed attempts', t => {
  const c = fixture(t), provider = path.join(c.root, 'mongo');
  fs.mkdirSync(provider);
  fs.writeFileSync(path.join(provider, 'retained-test-marker'), 'offline test');
  try {
    assert.throws(() => removeTestSource(c), /Retain provider state/);
    assert.equal(fs.readFileSync(path.join(provider, 'retained-test-marker'), 'utf8'), 'offline test');
    assert(fs.existsSync(path.join(c.root, 'selection.json')));
  } finally { fs.rmSync(provider, { recursive: true }); }
});
