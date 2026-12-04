/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module paymentCore/test/paymentReadEvidenceContract.test
 * @description Checks read projections over authoritative Payment entries and the admission boundary for
 *   generated access.
 * @layer test
 * @owner paymentCore
 * @override Extend the paymentCore test fixtures and expectations when this owner contract changes.
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const owner = require("../src/service/defaultPaymentReadEvidenceService");
const routes = require("../src/router/routers").paymentCore.evidence;
const paymentSchemas = require("../src/schemas/schemas").paymentCore;
const authoringPolicy = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/service/schema/defaultSchemaAuthoringPolicyService");

test("authoritative Payment entries allow read projection and refuse generic financial mutations", t => {
    const previous = Object.fromEntries(["CLASSES", "CONFIG", "NODICS"].map(key => [key, global[key]]));
    t.after(() => { for (const [key, value] of Object.entries(previous)) if (value === undefined) delete global[key]; else global[key] = value; });
    global.CLASSES = { NodicsError: Error };
    global.CONFIG = { get: () => ({ publication: "OPERATIONAL" }) };
    global.NODICS = { getModule: code => code === "paymentCore" ? { rawSchema: paymentSchemas } : undefined };
    const schema = paymentSchemas.paymentTransactionEntry;
    assert.deepEqual(schema.backoffice.operations, ["search", "read"]);
    assert.equal(schema.service.enabled, true);
    assert.equal(authoringPolicy.describe(schema).authoringAllowed, false);
    for (const operation of ["create", "update", "delete"])
        assert.throws(() => authoringPolicy.assertMutationAllowed("paymentCore", "paymentTransactionEntry", operation), /ERR_AUTH_00003/);
});

test("Payment evidence reads one exact journey and returns only bounded safe fields", async t => {
    const previous = Object.fromEntries(["SERVICE"].map(key => [key, global[key]]));
    t.after(() => { for (const [key, value] of Object.entries(previous)) if (value === undefined) delete global[key]; else global[key] = value; });
    const auth = { tenant: "default", entCode: "default", principalType: "service", isSystem: false,
        permissions: ["commerce.payment.read"] };
    global.SERVICE = {
        DefaultPaymentProviderSelectionService: require("../src/service/defaultPaymentProviderSelectionService"),
        DefaultLoggerService: { hasPrivateCaptureProtection: () => true },
        DefaultServiceTokenService: { requireRuntimePrincipal: request => request.authData },
        DefaultPaymentTransactionEntryService: { get: async input => ({ code: "SUC_FIND_00000", count: 2, result: [
            { tenant: "default", enterpriseCode: "merchant", ownerId: "customer", orderCode: "order", cartCode: "cart",
                code: "authorize", status: "AUTHORIZED", correlationId: "correlation",
                evidence: { paymentIntent: { amount: "2.00" }, operation: "AUTHORIZE", methodCode: "LOYALTY_REWARD", providerCode: "loyalty-reward-points", providerReference: "reservation", walletCode: "wallet", programCode: "circa", rewardTypeCode: "points" } },
            { tenant: "default", enterpriseCode: "merchant", ownerId: "customer", orderCode: "order", cartCode: "cart",
                code: "capture", status: "CAPTURED", totalAmount: "2.00", correlationId: "correlation",
                evidence: { operation: "CAPTURE", methodCode: "LOYALTY_REWARD", providerCode: "loyalty-reward-points", providerReference: "redemption", walletCode: "wallet", programCode: "circa", rewardTypeCode: "points" } },
        ] }) },
    };
    const request = { tenant: "default", authData: auth, payload: { orderCode: "order", cartCode: "cart", ownerId: "customer" }, query: {} };
    const result = await owner.query(request);
    assert.equal(result.contractVersion, 1);
    assert.deepEqual(result.transactions.map(row => [row.operation, row.status]), [["AUTHORIZE", "AUTHORIZED"], ["CAPTURE", "CAPTURED"]]);
    assert.deepEqual(result.transactions.map(row => row.totalAmount), ["2.00", "2.00"]);
    assert.equal(Object.hasOwn(result.transactions[0], "evidence"), false);
    assert.equal(routes.query.permission, "commerce.payment.read");
    assert.equal(routes.query.apiExposure, "moduleInternal");
});

test("Payment evidence refuses caller queries, human principals, ambiguity and foreign journey rows", async t => {
    const previous = Object.fromEntries(["SERVICE"].map(key => [key, global[key]]));
    t.after(() => { for (const [key, value] of Object.entries(previous)) if (value === undefined) delete global[key]; else global[key] = value; });
    const auth = { tenant: "default", entCode: "default", principalType: "service", isSystem: false,
        permissions: ["commerce.payment.read"] };
    let rows = [], failed = false;
    global.SERVICE = {
        DefaultPaymentProviderSelectionService: require("../src/service/defaultPaymentProviderSelectionService"),
        DefaultLoggerService: { hasPrivateCaptureProtection: () => true },
        DefaultServiceTokenService: { requireRuntimePrincipal: request => request.authData },
        DefaultPaymentTransactionEntryService: { get: async () => ({ code: "SUC_FIND_00000", count: rows.length, result: rows, failed }) },
    };
    const request = () => ({ tenant: "default", authData: structuredClone(auth), payload: { orderCode: "order", cartCode: "cart", ownerId: "customer" }, query: {} });
    await assert.rejects(owner.query(request()), /unavailable/);
    const human = request(); human.authData.principalType = "customer";
    await assert.rejects(owner.query(human), /unavailable/);
    const query = request(); query.query = { orderCode: "other" };
    await assert.rejects(owner.query(query), /unavailable/);
    rows = [{ tenant: "default", enterpriseCode: "merchant", ownerId: "other", orderCode: "order", cartCode: "cart", code: "capture",
        evidence: { operation: "CAPTURE", methodCode: "LOYALTY_REWARD", providerCode: "provider" } }];
    await assert.rejects(owner.query(request()), /unavailable/);
    rows[0].ownerId = "customer";
    failed = true;
    await assert.rejects(owner.query(request()), /unavailable/);
    failed = false;
    rows.push(structuredClone(rows[0]));
    await assert.rejects(owner.query(request()), /unavailable/);
    rows.pop();
    rows[0].evidence.providerReference = { internal: "fixture" };
    await assert.rejects(owner.query(request()), /unavailable/);
    const wrongTenant = request();
    wrongTenant.tenant = "other";
    await assert.rejects(owner.query(wrongTenant), /unavailable/);
});
