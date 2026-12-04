/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module checkoutCore/test/basketClaimFixture
 * @description Models Cart's execution claim and a conditional checkpoint repository for focused Checkout consumer tests.
 * @layer test
 * @owner checkoutCore
 * @override Extend this fixture with the Cart or generated checkpoint contract.
 */
const assert = require('node:assert/strict');
const { isDeepStrictEqual } = require('node:util');
const { createHash } = require('node:crypto');

/** Creates an exact handle for fixtures which start at or after commercial execution. */
function basketClaim(request, cartRevision = 1) {
    const { cartCode, orderCode } = request.payload;
    const commandDigest = createHash('sha256').update(JSON.stringify([
        request.tenant, request.enterpriseCode, request.ownerId, request.idempotencyKey, cartCode, orderCode
    ])).digest('hex');
    return { cartCode, orderCode, cartRevision, commandDigest, epoch: 1 };
}

/** Exercises the real Checkout checkpoint transitions while isolating the Cart owner response. */
function cartPort(request, onClose = async () => ({ cartClosed: true, cartCode: request.payload.cartCode, orderedEntryCount: 1 })) {
    const claim = basketClaim(request);
    return {
        acquireCheckoutClaim: async (input, order) => {
            assert.deepEqual(basketClaim(input), claim);
            assert.equal(order, claim.orderCode);
            return claim;
        },
        startCheckoutEffects: async (input, handle) => assert.deepEqual(handle, claim),
        releaseCheckoutClaim: async (input, handle) => assert.deepEqual(handle, claim),
        retainedCheckoutClaim: async (input, order) => {
            assert.deepEqual(basketClaim(input), claim);
            assert.equal(order, claim.orderCode);
            return claim;
        },
        finishCheckoutClaim: async (input, handle) => {
            assert.deepEqual(handle, claim);
            return onClose(input);
        },
    };
}

/** Models an insert-only and conditional-update repository with exact scoped readback. */
function checkpointRepository(read, write) {
    const match = (row, query) => row && Object.entries(query).every(([key, value]) => isDeepStrictEqual(row[key], value));
    return {
        get: async ({ query }) => {
            const row = read();
            const result = match(row, query) ? [structuredClone(row)] : [];
            return { code: 'SUC_FIND_00000', count: result.length, result };
        },
        save: async ({ model }) => {
            if (read()) throw Error('duplicate checkpoint');
            write(structuredClone(model));
            return { code: 'SUC_SAVE_00000', result: structuredClone(model) };
        },
        update: async ({ query, model, options }) => {
            assert.equal(options.upsert, false);
            const row = read(), matched = match(row, query) ? 1 : 0;
            if (matched) write({ ...row, ...structuredClone(model.$set || model) });
            return { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: matched, modifiedCount: matched } };
        },
    };
}

module.exports = { basketClaim, cartPort, checkpointRepository };
