/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
/**
 * @module digitalCore/test/digitalPersistenceAndReservationContract
 * @description Covers failed owner evidence, bounded acquisition and partial compensation handoff.
 * @layer test
 * @owner digitalCore
 * @override Extend the digitalCore test fixtures and expectations when this owner contract changes.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const checkout = require('../src/service/defaultDigitalCommerceCheckoutService');
const entitlement = require('../src/service/defaultDigitalCommerceEntitlementService');

test('digital confirmation preserves the trusted checkout Store for Promotion', async () => {
    global.SERVICE = {
        DefaultPromotionOperationService: { confirmCouponCodeSale: async request => {
            assert.equal(request.storeCode, 'published-store');
            assert.equal(request.tenant, 'tenant-a');
            return { code: 'coupon-a', status: 'SOLD' };
        } },
        DefaultDigitalCommerceEntitlementService: { createFromCouponSales: async () => [
            { code: 'entitlement-a', providerCode: 'coupon-a' },
        ] },
    };
    const result = await checkout.confirmSale({ tenant: 'tenant-a', storeCode: 'published-store', payload: { storeCode: 'forged-store' } },
        { code: 'order-a' }, [{ code: 'coupon-a', idempotencyKey: 'purchase-a' }]);
    assert.equal(result[0].entitlementCode, 'entitlement-a');
});

test('missing generated entitlement owner rejects instead of constructing success', async () => {
    await assert.rejects(
        entitlement.save(undefined, {}, { code: 'e' }),
        /owner is unavailable/,
    );
    await assert.rejects(
        entitlement.update(undefined, {}, { revision: 0 }, {}),
        /owner is required/,
    );
});

test('failed generated read envelopes are not interpreted as empty stock', async () => {
    const service = { get: async () => ({ code: 'ERR_READ', result: [] }) };
    await assert.rejects(
        entitlement.readRecords(service, { tenant: "tenant", authData: {} }, { tenant: "tenant" }),
        /unconfirmed/,
    );
});

test('partial digital acquisitions remain available to checkout compensation', async () => {
    global.CONFIG = { get: () => ({ maximumCouponUnitsPerCheckout: 100 }) };
    let acquired = 0;
    global.SERVICE = {
        DefaultPromotionOperationService: {
            reserveCouponCodeForCheckout: async () => {
                if (++acquired === 2) throw new Error('Reservation uncertain');
                return {
                    code: 'unit1',
                    status: 'RESERVED',
                    idempotencyKey: 'purchase:digital:entry:0',
                };
            },
        },
    };
    const request = {
        tenant: 't',
        ownerId: 'buyer',
        idempotencyKey: 'purchase',
        payload: { orderCode: 'order' },
    };
    const calculation = {
        entries: [
            {
                code: 'entry',
                quantity: 2,
                availability: {
                    inventoryStrategy: 'COUPON_CODE_POOL',
                    couponBatchCode: 'batch',
                },
            },
        ],
    };
    await assert.rejects(
        checkout.reserveForCheckout(request, calculation),
        (error) => {
            assert.equal(error.digitalReservationRecoveryRequired, true);
            assert.equal(error.digitalReservations.length, 1);
            return true;
        },
    );
});

test('fractional coupon quantities fail before reservation', () => {
    global.CONFIG = { get: () => ({ maximumCouponUnitsPerCheckout: 100 }) };
    assert.throws(
        () =>
            checkout.couponUnits({
                entries: [
                    {
                        quantity: 1.5,
                        availability: { digitalDeliveryType: 'COUPON_CODE' },
                    },
                ],
            }),
        /positive integer/,
    );
});

test('a sold coupon is not reported as successfully released', async () => {
    global.SERVICE = {
        DefaultPromotionOperationService: {
            releaseCouponCodeReservation: async () => ({
                code: 'c',
                status: 'SOLD',
            }),
        },
    };
    const outcomes = await checkout.releaseReservations({}, [{ code: 'c' }]);
    assert.equal(outcomes[0].status, 'FAILED');
});

test('aggregate quantity is bounded before expanding another entry', () => {
    global.CONFIG = { get: () => ({ maximumCouponUnitsPerCheckout: 100 }) };
    const entry = {
        quantity: 60,
        availability: { digitalDeliveryType: 'COUPON_CODE' },
    };
    assert.throws(
        () => checkout.couponUnits({ entries: [entry, entry] }),
        /unit bound/,
    );
});

test('entitlement selectors cannot replace the runtime tenant', async () => {
    let observed;
    global.SERVICE = {
        DefaultDigitalEntitlementService: {
            get: async (request) => {
                observed = request.query;
                return { code: 'SUC_FIND_00000', count: 0, result: [] };
            },
        },
    };
    await entitlement.listEntitlements(
        { tenant: 'current', enterpriseCode: 'target' },
        { tenant: 'foreign', enterpriseCode: 'other' },
    );
    assert.equal(observed.tenant, 'current');
    assert.equal(observed.enterpriseCode, 'target');
});

test('an oversized digital result is rejected rather than partially reversed', async () => {
    const service = {
        get: async () => {
          const selectedRows = Array.from({ length: 101 }, (_, index) => ({
                code: String(index),
            }));
          return { code: 'SUC_FIND_00000', count: selectedRows.length, result: selectedRows };
        },
    };
    await assert.rejects(
        entitlement.readRecords(service, { tenant: "tenant" }, { tenant: "tenant" }),
        /complete-read bound/,
    );
});

test('database timestamps may advance while Digital verifies exact business dates and revision', async () => {
    const r = {tenant:'tenant', enterpriseCode:'enterprise'};
    const effectTime = new Date('2026-10-08T00:00:00.123Z');
    const storageTime = new Date('2026-10-08T00:00:09.999Z');
    let row, tamper = false;
    const store = {
        get:async () => ({code:'SUC_FIND_00000', count: row ? 1 : 0, result:row ? [structuredClone(row)] : []}),
        save:async ({model}) => {
            model.updated = storageTime;
            row = structuredClone(model);
            return {code:'SUC_SAVE_00000', result:row};
        },
        update:async ({model,query}) => {
            assert.equal(query.revision, row.revision);
            assert.equal(query.tenant, r.tenant);
            model.updated = new Date(storageTime.getTime()+1000);
            if (tamper) model.revokedAt = new Date(effectTime.getTime()+1);
            Object.assign(row,structuredClone(model));
            return {code:'SUC_UPD_00000', result:{acknowledged:true,matchedCount:1,modifiedCount:1}};
        }
    };
    const created = await entitlement.save(store,r,{code:'item',...r,status:'ACTIVE',revision:0});
    assert.deepEqual(created.updated,storageTime);
    const revoked = await entitlement.update(store,r,created,{status:'REVOKED',revokedAt:effectTime});
    assert.equal(revoked.revision,1);
    assert.deepEqual(revoked.revokedAt,effectTime);
    assert.deepEqual(revoked.updated,new Date(storageTime.getTime()+1000));
    tamper = true;
    await assert.rejects(entitlement.update(store,r,revoked,{revokedAt:effectTime}), /readback changed/);
});

test("confirmed entitlement reads bind each returned record to the complete original tenant and owner selection", async () => {
  const reader = require("../src/service/defaultDigitalCommerceEntitlementService");
  const request = { tenant: "tenant", enterpriseCode: "merchant", authData: { tenant: "tenant" } };
  const query = { tenant: "tenant", ownerId: "customer", "evidence.purchase": { $exists: true } };
  const row = { code: "entitlement", tenant: "tenant", ownerId: "customer", evidence: { purchase: "purchase" } };
  const get = response => ({ get: async () => response });
  const response = { code: "SUC_FIND_00000", count: 1, result: [row] };
  assert.deepEqual(await reader.readRecords(get(response), request, query), [row]);
  for (const change of [{ code: "SUC_SAVE_00000" }, { failed: true }, { count: 2 },
    { result: [{ ...row, tenant: "other" }] }, { result: [{ ...row, ownerId: "other" }] },
    { result: [{ ...row, evidence: {} }] }]) {
    await assert.rejects(reader.readRecords(get({ ...response, ...change }), request, query));
  }
});

test("Digital binds the insert and revision receipts to the exact dispatched operation", async () => {
  const reader = require("../src/service/defaultDigitalCommerceEntitlementService");
  const r = { tenant: "t", enterpriseCode: "e", authData: { tenantCode: "t" } };
  const row = { tenant: "t", enterpriseCode: "e", code: "one", revision: 0, status: "ACTIVE" };
  const empty = { code: "SUC_FIND_00000", result: [], count: 0 };
  let calls = 0;
  const untouched = { get: async () => { calls++; }, save: async () => { calls++; }, update: async () => { calls++; } };
  await assert.rejects(reader.save(untouched, r, { ...row, enterpriseCode: "foreign" }), /scope changed/);
  await assert.rejects(reader.update(untouched, { ...r, tenantCode: "foreign" }, row, {}), /scope changed/);
  await assert.rejects(reader.update(untouched, r, row, { tenant: "other" }), /scope changed/);
  assert.equal(calls, 0);
  const moved = structuredClone(r);
  const changing = { get: untouched.get, update: async () => {
    moved.tenant = "other"; moved.authData.tenantCode = "other";
    return { code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } };
  } };
  await assert.rejects(reader.update(changing, moved, row, {}), /scope changed/);
  assert.equal(calls, 0);
  for (const receipt of [{ code: "SUC_FIND_00000", result: row },
      { code: "SUC_SAVE_00000", result: { ...row, code: "other" } },
      { code: "SUC_SAVE_00000", result: row, data: row }]) {
    let reads = 0;
    const service = { get: async () => { reads++; return empty; }, save: async input => {
      assert.equal(input.options.insertOnly, true); return receipt;
    } };
    await assert.rejects(reader.save(service, r, row), /not confirmed/);
    assert.equal(reads, 1);
  }
  for (const receipt of [{ code: "SUC_SAVE_00000", result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } },
      { code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: 1, modifiedCount: 0 } }]) {
    const service = { update: async input => {
      assert.equal(input.options.upsert, false); assert.equal(input.query.revision, row.revision); return receipt;
    } };
    await assert.rejects(reader.update(service, r, row, { status: "REVOKED" }), /not confirmed/);
  }
});
