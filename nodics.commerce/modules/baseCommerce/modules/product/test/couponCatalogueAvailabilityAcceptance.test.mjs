/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module product/test/couponCatalogueAvailabilityAcceptance.test
 * @description Checks that Product’s catalogue API omits sold-out coupons through its own availability
 *   contract.
 * @layer test
 * @owner product
 * @override Extend the product test fixtures and expectations when this owner contract changes.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import properties from '../config/properties.js';
import { runCouponCatalogueAvailabilityAcceptance, selectCouponCatalogueAvailabilityAcceptance } from
  '../src/service/acceptance/defaultCouponCatalogueAvailabilityAcceptanceService.mjs';

const selection = { contractVersion: 1, approvalReference: 'e08-catalogue-review', tenant: 'default', storeCode: 'main', locale: 'en',
  availableProductCodes: ['coupon-available'], soldOutProductCodes: ['coupon-sold-out'] };

function harness(fault = {}) {
  const calls = [];
  const fetch = async url => {
    const parsed = new URL(url); calls.push(parsed);
    const scope = { tenant: selection.tenant, storeCode: selection.storeCode, locale: selection.locale };
    if (parsed.pathname.endsWith('/coupon-sold-out')) return new Response(JSON.stringify({ data: { ...scope, ...(fault.detailScope || {}), product: {
      productCode: 'coupon-sold-out', availability: { available: false, status: 'OUT_OF_STOCK' } } } }), { status: 200 });
    const products = [{ productCode: 'coupon-available', availability: { available: true, status: 'IN_STOCK' } },
      ...(fault.leakSoldOut ? [{ productCode: 'coupon-sold-out', availability: { available: true, status: 'IN_STOCK' } }] : [])];
    const pageSize = Number(parsed.searchParams.get('pageSize')), page = Number(parsed.searchParams.get('page'));
    const total = fault.incomplete ? products.length + 1 : products.length;
    return new Response(JSON.stringify({ result: { ...scope, ...(fault.listScope || {}), products, page, pageSize, total,
      pagination: { page, pageSize, total, hasNextPage: fault.incomplete === true, ...fault.pagination } } }), { status: 200 });
  };
  return { calls, options: { execute: true, baseUrl: 'https://localhost:4350', selection, fetch } };
}

test('Product acceptance proves sold-out omission using Product APIs only', async () => {
  const h = harness(), result = await runCouponCatalogueAvailabilityAcceptance(h.options);
  assert.equal(result.state, 'PASSED');
  assert.deepEqual(result.omittedSoldOutProductCodes, ['coupon-sold-out']);
  assert.equal(result.purchasedRightsEvidence, 'NOT_READ_BY_PRODUCT');
  assert.equal(h.calls.length, 2);
  assert(h.calls.every(url => url.pathname.startsWith('/nodics/product/v0/')));
  assert(!h.calls.some(url => /entitlement|digital|checkout/i.test(url.pathname)));
  assert.equal(h.calls[1].searchParams.get('view'), 'AVAILABLE_SHOP');
});

test('sold-out Product appearing in AVAILABLE_SHOP fails acceptance', async () => {
  await assert.rejects(runCouponCatalogueAvailabilityAcceptance(harness({ leakSoldOut: true }).options),
    /SOLD_OUT_COUPON_REMAINS_IN_AVAILABLE_SHOP/);
});

test('a short nonterminal catalogue page fails instead of qualifying partial omission', async () => {
  await assert.rejects(runCouponCatalogueAvailabilityAcceptance(harness({ incomplete: true }).options),
    /AVAILABLE_SHOP_PAGINATION_INCOMPLETE/);
});

test('the Product response must confirm the reviewed tenant, Store and locale on detail and discovery', async () => {
  for (const key of ['detailScope', 'listScope']) {
    for (const field of ['tenant', 'storeCode', 'locale']) {
      await assert.rejects(runCouponCatalogueAvailabilityAcceptance(harness({ [key]: { [field]: 'different' } }).options),
        /PRODUCT_CATALOGUE_SCOPE_UNCONFIRMED/);
    }
  }
});

test('a full page with a contradictory continuation or echoed page does not establish catalogue omission', async () => {
  for (const pagination of [{ hasNextPage: true }, { page: 2 }, { pageSize: 2 }, { total: 2 }]) {
    const h = harness({ pagination });
    await assert.rejects(runCouponCatalogueAvailabilityAcceptance({ ...h.options, policy: { pageSize: 1 } }),
      /AVAILABLE_SHOP_PAGINATION/);
  }
});

test('framework defaults, registration and exact profile reject entitlement ownership fields', async () => {
  assert.deepEqual(properties.product.acceptance.couponCatalogueAvailability,
    { requestTimeoutMs: 30000, pageSize: 50, maximumPages: 20 });
  assert.equal(properties.tooling.commands['acceptance:coupon-catalogue-availability'].script,
    'src/service/acceptance/defaultCouponCatalogueAvailabilityAcceptanceService.mjs');
  assert.equal(selectCouponCatalogueAvailabilityAcceptance({ couponCatalogueAvailability: selection }), selection);
  await assert.rejects(runCouponCatalogueAvailabilityAcceptance({ ...harness().options,
    selection: { ...selection, entitlementCodes: ['outside-product'] } }), /REVIEWED_COUPON_CATALOGUE_SELECTION/);
  const script = new URL('../src/service/acceptance/defaultCouponCatalogueAvailabilityAcceptanceService.mjs', import.meta.url).pathname;
  const result = spawnSync(process.execPath, [script, '--help'], { cwd: '/', encoding: 'utf8', env: { PATH: process.env.PATH } });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /outside Product/);
});
