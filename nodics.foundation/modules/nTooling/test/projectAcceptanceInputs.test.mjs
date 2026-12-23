/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module nTooling/test/projectAcceptanceInputs @description Proves generic acceptance-only data, existing binding reuse, exact environment evidence and inert command adoption. @layer test @owner nTooling @override Partners supply independent testing inputs through the established acceptance APIs. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { projectRuntimeAcceptanceContext, readProjectAcceptanceInputs, readProjectEnvironmentConfiguration } from '../src/service/project/defaultProjectEnvironmentConfigurationService.mjs';
import probe from '../src/service/project/defaultProjectConfigurationProbeService.js';
import { commerceProductPublicationFixtures } from '../../../../nodics.commerce/modules/baseCommerce/modules/product/src/service/acceptance/defaultCommercePublicationAcceptanceService.mjs';
import { runApplicationBootstrapAcceptance } from '../../../../nodics.platform/modules/backoffice/src/service/acceptance/defaultApplicationBootstrapAcceptanceService.mjs';

/** Creates an independent metadata-only partner project; no Framework provider or listener is started. @param {Object} t Test cleanup context. @returns {Object} Project paths and selected metadata. */
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-command-inputs-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (relative, data) => {
    const file = path.join(root, relative);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data));
  };
  write('package.json', { name: 'independent.partner', nodics: { kind: 'application', runtimeModule: true } });
  for (const env of ['acceptanceA', 'acceptanceB']) {
    write('envs/' + env + '/package.json', { name: env, nodics: { kind: 'group', runtimeModule: true } });
    write('envs/' + env + '/receiver/package.json', { name: 'receiver', nodics: { kind: 'server', runtimeModule: true } });
  }
  const runtime = { server: 'receiver' }, defaults = { suite: { timeout: 30000, enabled: false } };
  const properties = { existing: { value: 'owner-value' }, activeModules: { compositions: { solution: {
    environmentVariable: 'FIXTURE_DOMAINS', selection: 'all',
    domains: [{ code: 'one', projectPack: 'partner.one' }, { code: 'two', projectPack: 'partner.two' }],
  } } } };
  const read = (environment = 'acceptanceA', variables = {}) =>
    readProjectAcceptanceInputs(root, { environment }, runtime, defaults, properties, variables);
  return { root, write, read, runtime, defaults, properties };
}

test('a scoped command resolves only its receiver inputs and still rejects an unavailable selected composition', t => {
  const f = fixture(t);
  f.write('test/fixtures/acceptance.json', {
    suite: { enabled: true },
    optional: { $config: 'composition', name: 'missing', field: 'domains' },
  });
  const read = names => readProjectAcceptanceInputs(f.root, { environment: 'acceptanceA' },
    f.runtime, f.defaults, f.properties, {}, names);
  assert.deepEqual(read(['suite']), { suite: { timeout: 30000, enabled: true } });
  assert.deepEqual(read(['absent']), {});
  assert.throws(() => read(['optional']), /composition is unavailable/);
  assert.throws(() => f.read(), /composition is unavailable/);
});

test('absence of command inputs inherits defaults without creating project/runtime configuration', t => {
  const f = fixture(t);
  const result = f.read();
  assert.deepEqual(result, f.defaults);
  result.suite.enabled = true;
  assert.equal(f.defaults.suite.enabled, false);
  assert.equal(fs.existsSync(path.join(f.root, 'config/properties.js')), false);
});
test('common input and only the selected environment evidence use existing replace/ref/env/composition semantics', t => {
  const f = fixture(t);
  f.write('test/fixtures/acceptance.json', {
    suite: { expected: ['first', 'second'], source: { $config: 'ref', path: 'existing.value' },
      operatorEvidence: { $config: 'env', name: 'FIXTURE_EVIDENCE', fallback: '' } },
    qualification: { releaseModules: { $config: 'replace', value: { $config: 'composition', name: 'solution', field: 'projectPacks' } } },
  });
  f.write('test/fixtures/acceptance/acceptanceA.json', { suite: { expected: { $config: 'replace', value: ['scoped'] },
    receipt: { code: 'approved-A', rootCode: 'root-A', sourceVersion: '1', targetVersion: 'exact-A' } } });
  const first = f.read('acceptanceA', { FIXTURE_DOMAINS: 'two', FIXTURE_EVIDENCE: 'operator-selected' });
  assert.deepEqual(first.suite, { timeout: 30000, enabled: false, expected: ['scoped'], source: 'owner-value',
    operatorEvidence: 'operator-selected', receipt: { code: 'approved-A', rootCode: 'root-A', sourceVersion: '1', targetVersion: 'exact-A' } });
  assert.deepEqual(first.qualification.releaseModules, ['partner.two']);
  const second = f.read('acceptanceB', { FIXTURE_DOMAINS: 'none' });
  assert.deepEqual(second.suite.expected, ['first', 'second']);
  assert.equal(second.suite.receipt, undefined);
  assert.deepEqual(second.qualification.releaseModules, []);
  assert.equal(f.defaults.suite.receipt, undefined);
  assert.deepEqual(f.properties.existing, { value: 'owner-value' });
});
test('invalid selected input fails rather than falling back to runtime fixtures or another environment', t => {
  const f = fixture(t);
  f.write('test/fixtures/acceptance.json', { suite: { fromCommon: true } });
  f.write('test/fixtures/acceptance/acceptanceA.json', '{ malformed');
  assert.throws(() => f.read(), SyntaxError);
  assert.equal(f.read('acceptanceB').suite.fromCommon, true);
  f.write('test/fixtures/acceptance/acceptanceA.json', []);
  assert.throws(() => f.read(), /named input object/);
  f.write('test/fixtures/acceptance/acceptanceA.json', '{"__proto__":{"escalated":true}}');
  assert.throws(() => f.read(), /Unsafe configuration/);
  assert.equal({}.escalated, undefined);
});
test('a symlink or non-file at the testing input path cannot redirect selected evidence', t => {
  const f = fixture(t);
  f.write('other.json', { suite: { receipt: 'outside-selected-source' } });
  fs.mkdirSync(path.join(f.root, 'test/fixtures'), { recursive: true });
  fs.symlinkSync(path.join(f.root, 'other.json'), path.join(f.root, 'test/fixtures/acceptance.json'));
  assert.throws(() => f.read(), /regular project-owned testing file/);
  fs.unlinkSync(path.join(f.root, 'test/fixtures/acceptance.json'));
  fs.mkdirSync(path.join(f.root, 'test/fixtures/acceptance.json'));
  assert.throws(() => f.read(), /regular project-owned testing file/);
});
test('missing property references remain failures and no source value can manufacture receipt evidence', t => {
  const f = fixture(t);
  f.write('test/fixtures/acceptance.json', { suite: { missing: { $config: 'ref', path: 'existing.missing' } } });
  assert.throws(() => f.read(), /unavailable/);
  f.write('test/fixtures/acceptance.json', { suite: { sourceVersion: { $config: 'ref', path: 'existing.value' } } });
  const result = f.read();
  assert.equal(result.suite.sourceVersion, 'owner-value');
  assert.equal(result.suite.targetVersion, undefined);
  assert.equal(result.suite.receipt, undefined);
});
test('the existing Product receipt array accepts a full 61-root input and refuses a representative receipt', t => {
  const f = fixture(t);
  const productCodes = Array.from({ length: 61 }, (_, index) => 'independent-product-' + index);
  const receipts = productCodes.map((rootCode, index) => ({ code: 'approved-' + index, rootCode, sourceVersion: 'v1', targetVersion: 'exact-' + index }));
  f.write('test/fixtures/acceptance.json', { catalogue: { catalogs: [{ productCodes, publications: { product: [] } }] } });
  assert.throws(() => commerceProductPublicationFixtures(f.read().catalogue.catalogs[0]), /exact Product publication receipts/);
  f.write('test/fixtures/acceptance/acceptanceA.json', { catalogue: { catalogs: [{ publications: { product: receipts } }] } });
  const catalog = f.read().catalogue.catalogs[0];
  assert.equal(commerceProductPublicationFixtures(catalog).length, 61);
  assert.throws(() => commerceProductPublicationFixtures({ ...catalog, publications: { product: [receipts[0]] } }), /coverage is missing/);
});
test('testing data cannot enable bootstrap execution or publication approval', async t => {
  const f = fixture(t);
  f.write('test/fixtures/acceptance.json', { applicationBootstrap: { execute: true, approvePublications: true } });
  const acceptanceConfiguration = f.read();
  for (const flags of [{}, { execute: true }, { approvePublications: true }]) {
    await assert.rejects(runApplicationBootstrapAcceptance({ ...flags, acceptanceConfiguration,
      fetch: () => assert.fail('input data must not grant execution') }), /--execute --approve-publications/);
  }
});

test('owner projection, topology and testing inputs use the same caller environment', t => {
  const f = fixture(t);
  const binding = { $config: 'env', name: 'ACCEPTANCE_TEST_BINDING', fallback: 'absent' };
  const supplied = { ACCEPTANCE_TEST_BINDING: 'supplied' };
  f.write('envs/acceptanceA/config/properties.js', 'module.exports = ' + JSON.stringify({
    tooling: { acceptance: { inheritedMarker: binding } },
    servers: { default: { endpoint: { httpHost: binding, httpPort: 4100 } } },
  }));
  f.write('test/fixtures/acceptance.json', { fixtureMarker: binding });
  f.write('package.json', { name: 'independent.partner', nodics: { kind: 'application', runtimeModule: false } });
  const direct = readProjectEnvironmentConfiguration(f.root, 'acceptanceA', supplied);
  assert.equal(direct.acceptance.inheritedMarker, 'supplied');
  assert.equal(direct.topology.groups.backends[0].host, 'supplied');
  const observed = [];
  t.mock.method(probe, 'read', options => {
    const child = probe.childRequest(options);
    observed.push(child.options.env.ACCEPTANCE_TEST_BINDING);
    assert.equal(child.args.join(' ').includes('supplied'), false);
    assert.equal(child.options.env.S, 'receiver');
    return { properties: { servers: { default: { endpoint: { httpPort: 4100 } } },
      tooling: { acceptance: { ownerMarker: child.options.env.ACCEPTANCE_TEST_BINDING } } } };
  });
  f.write('package.json', { name: 'independent.partner', nodics: { kind: 'application', runtimeModule: true } });
  const metadata = readProjectEnvironmentConfiguration(f.root, 'acceptanceA', supplied);
  const result = projectRuntimeAcceptanceContext(f.root, metadata, { server: 'receiver' }, supplied);
  assert.deepEqual(observed, ['supplied', 'supplied']);
  assert.equal(result.acceptance.inheritedMarker, 'supplied');
  assert.equal(result.acceptance.ownerMarker, 'supplied');
  assert.equal(result.acceptance.fixtureMarker, 'supplied');
});
