/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module commerceSearchCore/test/commerceSearchRankingAcceptance.test
 * @description Exercises the read-only ranking acceptance runner against repeatable ordering, deduplication
 *   and owner evidence.
 * @layer test
 * @owner commerceSearchCore
 * @override Extend the commerceSearchCore test fixtures and expectations when this owner contract changes.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import properties from '../config/properties.js';
import { commerceSearchData, runCommerceSearchRankingAcceptance,
  selectCommerceSearchRankingAcceptance } from '../src/service/acceptance/defaultCommerceSearchRankingAcceptanceService.mjs';

const selection = { contractVersion: 1, approvalReference: 'ranking-review', tenant: 'default', enterpriseCode: 'partner',
  storeCode: 'shop', locale: 'en', query: { categoryCode: 'coupons' },
  expectedDefaultOrder: ['boosted', 'ordinary'], explicitSort: { code: 'name-asc', expectedOrder: ['ordinary', 'boosted'] } };
const session = { authorization: 'Bearer customer', enterpriseCode: 'partner' };

function harness(fault = {}) {
  const calls = [];
  const fetch = async (url, input) => {
    const parsed = new URL(url), explicit = parsed.searchParams.has('sort'); calls.push({ parsed, input });
    let codes = explicit ? ['ordinary', 'boosted'] : ['boosted', 'ordinary'];
    if (fault.unstable && calls.length === 2) codes.reverse();
    if (fault.duplicate) codes = ['boosted', 'boosted'];
    return new Response(JSON.stringify({ data: { products: codes.map(productCode => ({ productCode })),
      discovery: { source: fault.database ? 'DATABASE' : 'SEARCH_INDEX' } } }), { status: 200 });
  };
  return { calls, options: { execute: true, baseUrl: 'https://localhost:4350', selection, session, fetch } };
}

test('read-only owner runner proves stable boost order, deduplication and explicit sort bypass', async t => {
  const deadline = t.mock.method(AbortSignal, 'timeout', AbortSignal.timeout);
  const h = harness(), result = await runCommerceSearchRankingAcceptance(h.options);
  assert.deepEqual(deadline.mock.calls.map(call => call.arguments[0]), [30000, 30000, 30000]);
  assert.equal(result.state, 'PASSED'); assert.deepEqual(result.defaultOrder, ['boosted', 'ordinary']);
  assert.deepEqual(result.explicitOrder, ['ordinary', 'boosted']); assert.equal(h.calls.length, 3);
  assert(h.calls.every(value => value.input.method === 'GET'));
  assert.equal(h.calls[2].parsed.searchParams.get('sort'), 'name-asc');
});

test('unstable, duplicate and non-index evidence refuse without publication writes', async () => {
  await assert.rejects(runCommerceSearchRankingAcceptance(harness({ unstable: true }).options), /UNSTABLE/);
  await assert.rejects(runCommerceSearchRankingAcceptance(harness({ duplicate: true }).options), /DEDUPLICATION/);
  const database = harness({ database: true });
  await assert.rejects(runCommerceSearchRankingAcceptance(database.options), /SEARCH_INDEX/);
  assert(database.calls.every(value => value.input.method === 'GET'));
});

test('execution, local target, exact selection and original session are mandatory', async () => {
  await assert.rejects(runCommerceSearchRankingAcceptance({}), /EXPLICIT_EXECUTION_REQUIRED/);
  await assert.rejects(runCommerceSearchRankingAcceptance({ ...harness().options, baseUrl: 'https://example.com' }), /LOCAL_HTTP_TARGET_REQUIRED/);
  await assert.rejects(runCommerceSearchRankingAcceptance({ ...harness().options,
    session: { ...session, enterpriseCode: 'foreign' } }), /ORIGINAL_SEARCH_SESSION_REQUIRED/);
  assert.throws(() => selectCommerceSearchRankingAcceptance(Object.create({ commerceSearchRanking: selection })), /UNAVAILABLE/);
  assert.throws(() => commerceSearchData({ data: {}, result: {} }), /AMBIGUOUS/);
});

test('command defaults bound the evidence and honor explicit policy within the ranking limit', async t => {
  const h = harness();
  const oversizedSelection = {
    ...selection, expectedDefaultOrder: Array.from({ length: 1001 }, (_, index) => 'product-' + index),
  };
  await assert.rejects(runCommerceSearchRankingAcceptance({ ...h.options, selection: oversizedSelection }),
    /COMMERCE_SEARCH_ACCEPTANCE_POLICY_REQUIRED/);
  for (const maximumExpectedProducts of [1, properties.commerceSearch.ranking.maximumCandidateProducts + 1]) {
    await assert.rejects(runCommerceSearchRankingAcceptance({ ...h.options, policy: { maximumExpectedProducts } }),
      /COMMERCE_SEARCH_ACCEPTANCE_POLICY_REQUIRED/);
  }
  assert.equal(h.calls.length, 0);
  const deadline = t.mock.method(AbortSignal, 'timeout', AbortSignal.timeout);
  const result = await runCommerceSearchRankingAcceptance({
    ...h.options, policy: { requestTimeoutMs: 5000, maximumExpectedProducts: 2 },
  });
  assert.equal(result.state, 'PASSED');
  assert.deepEqual(deadline.mock.calls.map(call => call.arguments[0]), [5000, 5000, 5000]);
});

test('framework owner registers the acceptance command', () => {
  assert.deepEqual(properties.tooling.commands['acceptance:commerce-search-ranking'], { acceptanceContract: true,
    projectHome: true, handler: '@nTooling/node-script',
    script: 'src/service/acceptance/defaultCommerceSearchRankingAcceptanceService.mjs' });
  assert.equal(Object.hasOwn(properties.commerceSearch.ranking, 'acceptance'), false);
  const script = new URL('../src/service/acceptance/defaultCommerceSearchRankingAcceptanceService.mjs', import.meta.url).pathname;
  const result = spawnSync(process.execPath, [script, '--help'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr); assert.match(result.stdout, /read-only installed Product discovery/);
});
