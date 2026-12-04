/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module digitalCore/test/digitalBundlePublicationAcceptance
 * @description Verifies the Digital-owned bundle publication acceptance runner and framework registration.
 * @layer test
 * @owner digitalCore
 * @override Extend the digitalCore test fixtures and expectations when this owner contract changes.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import defaults from '../config/properties.js';
import probe from '../../../../../../nodics.foundation/modules/nTooling/src/service/project/defaultProjectConfigurationProbeService.js';
import {
  digitalBundlePublicationAcceptanceArgument,
  digitalBundlePublicationSelection,
  runDigitalBundlePublicationAcceptance,
  runConfiguredDigitalBundlePublicationAcceptance,
  selectDigitalBundlePublicationAcceptance,
} from '../src/service/acceptance/defaultDigitalBundlePublicationAcceptanceService.mjs';

const hex = character => character.repeat(64);
const ownerRef = { module: 'profile', schema: 'customer', code: 'owner' };
const certificate = { kind: 'CERTIFICATE', reference: { module: 'wasteCore', schema: 'wasteAsset', code: 'certificate' },
  quantity: '1', expectedRevision: 3 };
const carbon = { kind: 'REALIZED_CARBON', reference: { module: 'wasteCarbon', schema: 'wasteCarbonLot', code: 'carbon-lot' },
  quantity: '2.50', expectedRevision: 7, unitOfMeasure: 'KG_CO2E' };

function selection() {
  return {
    contractVersion: 1, approvalReference: 'approved', localDemo: true, isolatedPartition: true,
    tenant: 'tenant', runCode: 'run', owner: { ownerRef, enterpriseCode: 'participant-enterprise' },
    manifest: { idempotencyKey: 'manifest-key', components: [certificate, carbon] },
    listing: { idempotencyKey: 'listing-key', listingContextRef: { code: 'context', revision: 2 },
      storeEnterpriseCode: 'store-enterprise', name: 'Certificate and carbon bundle', description: 'Reviewed fixture',
      categoryCodes: ['circular'], storeCode: 'store', saleMode: 'FIXED', amount: '10.00', currency: 'POINTS',
      priceBookCode: 'rewards', reward: { programCode: 'program', rewardTypeCode: 'points', scale: 2 },
      startsAt: '2026-10-21T00:00:00.000Z', endsAt: null },
  };
}

function options(overrides = {}) {
  return { execute: true, selection: selection(), maximumComponents: 100, requestTimeoutMs: 30000,
    digitalBaseUrl: 'https://localhost:4350', productBaseUrl: 'https://localhost:4352',
    sessions: {
      participant: { authorization: 'Bearer participant', enterpriseCode: 'participant-enterprise' },
      digitalRuntime: { authorization: 'Bearer digital', enterpriseCode: 'store-enterprise' },
      productRuntime: { authorization: 'Bearer product', enterpriseCode: 'store-enterprise' },
    }, ...overrides };
}

test('registers one Digital-owned command and reusable acceptance bound', () => {
  assert.deepEqual(defaults.tooling.commands['acceptance:digital-bundle-publication'], {
    acceptanceContract: true, projectHome: true, handler: '@nTooling/node-script',
    script: 'src/service/acceptance/defaultDigitalBundlePublicationAcceptanceService.mjs', policy: { requestTimeoutMs: 30000 },
  });
  assert.deepEqual(defaults.tooling.commands['acceptance:digital-bundle-publication'].policy, { requestTimeoutMs: 30000 });
});

test('admits certificate-only, carbon-only and mixed selections without weakening component checks', () => {
  assert.equal(digitalBundlePublicationSelection(options()).selection.manifest.components.length, 2);
  const withoutDescription = selection();
  delete withoutDescription.listing.description;
  assert.equal(digitalBundlePublicationSelection(options({ selection: withoutDescription })).selection.listing.description, undefined);
  for (const components of [
    [],
    [certificate, certificate],
    [{ ...certificate, quantity: '2' }],
    [certificate, { ...carbon, kind: 'PROSPECTIVE_CARBON' }],
    [certificate, carbon, { kind: 'REWARD', reference: certificate.reference, quantity: '1', expectedRevision: 1 }],
  ]) assert.throws(() => digitalBundlePublicationSelection(options({ selection: {
    ...selection(), manifest: { ...selection().manifest, components },
  } })), /COMPONENT|CARBON|PUBLICATION|QUANTITY/);
  for (const components of [[certificate], [carbon]]) {
    assert.deepEqual(digitalBundlePublicationSelection(options({ selection: {
      ...selection(), manifest: { ...selection().manifest, components },
    } })).selection.manifest.components, components);
  }
  assert.throws(() => digitalBundlePublicationSelection(options({ maximumComponents: 1 })), /MANIFEST/);
  assert.throws(() => digitalBundlePublicationSelection(options({ sessions: {
    ...options().sessions, digitalRuntime: { authorization: 'Bearer digital', enterpriseCode: 'foreign' },
  } })), /SESSION/);
});

for (const selectedComponents of [[certificate], [carbon], [certificate, carbon]]) {
test('proves exact reservations and Product delegation for ' + selectedComponents.map(value => value.kind).join('+'), async () => {
  const manifestCode = 'bundle:' + hex('a'), operationCode = 'bundle-operation:' + hex('b');
  const components = [...selectedComponents].sort((left, right) =>
    JSON.stringify(left.reference).localeCompare(JSON.stringify(right.reference)));
  const product = { confirmed: true, publicationCode: operationCode, productCode: 'product', variantCode: 'variant',
    sku: 'sku', versionId: 0 };
  const terms = { storeCode: 'store', currency: 'POINTS', priceBookCode: 'rewards',
    reward: { programCode: 'program', rewardTypeCode: 'points', scale: 2 }, saleMode: 'FIXED',
    name: 'Certificate and carbon bundle', description: 'Reviewed fixture', amount: '10',
    startsAt: '2026-10-21T00:00:00.000Z', endsAt: null, categoryCodes: ['circular'] };
  const responses = [
    { code: manifestCode, status: 'ACTIVE', revision: 0, ownerRef, components, digest: hex('c') },
    { confirmed: true, operationCode, publicationCode: operationCode, status: 'PUBLISHED', quantity: '1',
      biddingMode: 'FIXED', listingContextRef: { code: 'context', revision: 2 }, ...product, bindingCode: 'binding' },
    { confirmed: true, enterpriseCode: 'store-enterprise', operationCode, ownerRef, termsDigest: hex('d'), terms,
      manifest: { code: manifestCode, revision: 0, digest: hex('c') }, product,
      price: { confirmed: true, receiptCode: 'price' }, release: null },
    { confirmed: true, status: 'ONLINE', publicationCode: operationCode, productCode: 'product', variantCode: 'variant',
      storeCode: 'store', targetVersion: 'version', receiptCode: 'receipt' },
  ];
  const calls = [];
  const fetch = async (url, init) => {
    calls.push({ url: String(url), init, body: JSON.parse(init.body) });
    return { ok: true, status: 200, json: async () => ({ data: responses.shift() }) };
  };
  const selected = selection();
  selected.manifest.components = selectedComponents;
  const result = await runDigitalBundlePublicationAcceptance(options({ fetch, selection: selected }));
  assert.equal(result.state, 'PASSED');
  assert.equal(result.componentReservationsConfirmed, true);
  assert.equal(result.rewardsIncludedInBundle, false);
  assert.equal(result.productPublicationConfirmed, true);
  assert.deepEqual(result.componentKinds, [...new Set(selectedComponents.map(value => value.kind))].sort());
  assert.equal(calls.length, 4);
  assert.match(calls[0].url, /\/nodics\/digitalCore\/v0\/bundles$/);
  assert.deepEqual(calls[0].body.components, selectedComponents);
  assert.equal(calls[0].body.components.some(component => /REWARD/i.test(component.kind)), false);
  assert.deepEqual(calls[0].body.composition, { mode: 'FIXED', operationKey: 'listing-key',
    terms: { listingContextRef: { code: 'context', revision: 2 }, name: 'Certificate and carbon bundle',
      description: 'Reviewed fixture', categoryCodes: ['circular'], storeCode: 'store', saleMode: 'FIXED',
      amount: '10.00', currency: 'POINTS', priceBookCode: 'rewards',
      reward: { programCode: 'program', rewardTypeCode: 'points', scale: 2 },
      startsAt: '2026-10-21T00:00:00.000Z', endsAt: null } });
  assert.match(calls[1].url, /\/nodics\/digitalCore\/v0\/bundle-listings$/);
  assert.match(calls[2].url, /\/nodics\/digitalCore\/v0\/internal\/bundle-listings\/proof$/);
  assert.match(calls[3].url, /\/nodics\/product\/v0\/internal\/products\/bundle-listings\/inspect$/);
  assert.equal(calls[0].init.headers.Authorization, 'Bearer participant');
  assert.equal(calls[2].init.headers.Authorization, 'Bearer digital');
  assert.equal(calls[3].init.headers.Authorization, 'Bearer product');
  assert.equal(responses.length, 0);
});
}

test('returns recovery-required evidence without retrying an uncertain publication', async () => {
  let calls = 0;
  const result = await runDigitalBundlePublicationAcceptance(options({ fetch: async () => {
    calls += 1;
    throw new Error('unknown');
  } }));
  assert.deepEqual(result, { contractVersion: 1, state: 'RECOVERY_REQUIRED', stage: 'digitalCore:POST:/bundles',
    reasonCode: 'BUNDLE_PUBLICATION_HTTP_OUTCOME_UNCONFIRMED' });
  assert.equal(calls, 1);
});

test('selects only own project profiles and exposes explicit CLI help', () => {
  const fixture = selection();
  assert.equal(selectDigitalBundlePublicationAcceptance({ digitalBundlePublication: fixture }), fixture);
  assert.equal(digitalBundlePublicationAcceptanceArgument([]), 'digitalBundlePublication');
  assert.equal(digitalBundlePublicationAcceptanceArgument(['--acceptance=anotherPublication']), 'anotherPublication');
  assert.throws(() => selectDigitalBundlePublicationAcceptance(Object.create({ inherited: fixture }), 'inherited'), /UNAVAILABLE/);
  assert.throws(() => digitalBundlePublicationAcceptanceArgument(['--acceptance']), /SELECTION_INVALID/);
  const script = new URL('../src/service/acceptance/defaultDigitalBundlePublicationAcceptanceService.mjs', import.meta.url).pathname;
  const result = spawnSync(process.execPath, [script, '--help'], { cwd: '/', encoding: 'utf8', env: { PATH: process.env.PATH } });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /acceptance:digital-bundle-publication --execute/);
  assert.equal(result.stderr, '');
});

test('configured command takes its component limit and timeout from the selected Commerce receiver', async t => {
  const selected = options();
  delete selected.maximumComponents;
  delete selected.requestTimeoutMs;
  const configuration = { environment: 'partnerNative', topology: { groups: { backends: [
    { server: 'retail', role: 'COMMERCE' },
  ] } } };
  const received = [];
  const properties = { digitalCore: { bundles: { maximumComponents: 1 } }, tooling: {
    commands: { 'acceptance:digital-bundle-publication': { policy: { requestTimeoutMs: 17 } } },
  } };
  t.mock.method(probe, 'read', input => {
    received.push(input);
    return { properties };
  });
  const invoke = () => runConfiguredDigitalBundlePublicationAcceptance({ ...selected,
    projectRoot: process.cwd(), configuration, environment: { AXIS_ORIGIN: 'https://axis.invalid' },
    fetch: () => assert.fail('invalid policy must refuse before transport'),
  });
  await assert.rejects(invoke, { code: 'REVIEWED_BUNDLE_PUBLICATION_MANIFEST_REQUIRED' });
  properties.digitalCore.bundles.maximumComponents = 2;
  properties.tooling.commands['acceptance:digital-bundle-publication'].policy.requestTimeoutMs = 0;
  await assert.rejects(invoke, { code: 'BUNDLE_PUBLICATION_TIMEOUT_INVALID' });
  assert.equal(received.length, 2);
  for (const input of received) {
    assert.equal(input.environment, 'partnerNative');
    assert.equal(input.server, 'retail');
    assert.deepEqual(input.variables, { AXIS_ORIGIN: 'https://axis.invalid' });
    assert.notEqual(input.inheritEnvironment, true);
  }
});

test('the reviewed manifest rejects a second occurrence of the same holding with reordered reference fields', () => {
  const input = options();
  const original = structuredClone(input.selection.manifest.components[0]);
  const { module, schema, code } = original.reference;
  input.selection.manifest.components = [original, { ...original, reference: { code, schema, module } }];
  assert.throws(() => digitalBundlePublicationSelection(input), /DUPLICATE_BUNDLE_PUBLICATION_COMPONENT/);
});
