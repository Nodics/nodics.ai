/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module pricing/test/pricingRowImportOwnership
 * @description Verifies that scoped book evidence supplies row ownership, while conflicting records fail and absent books use dependency recovery.
 * @layer test
 * @owner pricing
 * @override Retain exact book, caller and partition checks when extending the Pricing import contract.
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const pricing = require("../src/service/defaultPricingRowImportService");

test("import derives ownership before persistence and retains explicit historical rows", async t => {
  const tenant = "dedicatedA", enterpriseCode = "merchantA", authData = { userGroups: ["writer"] };
  const book = { code: "retail", enterpriseCode, tenant };
  const row = { code: "sku-price", priceBookCode: book.code, unitAmount: "23.45", currency: "USD" };
  const calls = [];
  const before = { SERVICE: global.SERVICE, CLASSES: global.CLASSES };
  t.after(() => Object.assign(global, before));
  global.CLASSES = { DataImportError: class extends Error { constructor(code, message) { super(message); this.code = code; } } };
  let receipt = { code: "SUC_FIND_00000", count: 1, result: [book] };
  global.SERVICE = { DefaultPriceBookService: { get: async request => { calls.push(request); return receipt; } } };
  const context = { tenant, authData };
  const explicit = { ...row, tenant, enterpriseCode };
  assert.deepEqual(await pricing.prepareImportRows(context, [row, explicit], [book]), [explicit, explicit]);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].query, { code: book.code, tenant, enterpriseCode });
  assert.equal(calls[0].authData, authData);
  await assert.rejects(pricing.prepareImportRows(context, [explicit], []));
  const childScopes = new Map([[row.code, { tenant, enterpriseCode, parentCode: book.code }]]);
  assert.deepEqual(await pricing.prepareImportRows({ ...context, childScopes }, [explicit], []), [explicit]);
  assert.deepEqual(await pricing.prepareImportRows({ ...context, actorEnterprise: enterpriseCode }, [row],
    [{ ...book, code: "unrelated" }]), [explicit]);
  assert.deepEqual(await pricing.prepareImportRows({ ...context, enterpriseCode }, [row], []), [explicit]);
  await assert.rejects(pricing.prepareImportRows(context, [row], []));
  await assert.rejects(pricing.prepareImportRows(context, [row], [{ ...book, tenant: "foreign" }]));
  await assert.rejects(pricing.prepareImportRows(context, [row], [book, { ...book, enterpriseCode: "other" }]));
  await assert.rejects(pricing.prepareImportRows(context, [{ ...row, tenant: "foreign" }], [book]));
  await assert.rejects(pricing.prepareImportRows(context, [{ ...row, enterpriseCode: "other" }], [book]));
  await assert.rejects(pricing.prepareImportRows({ ...context, enterpriseCode: "other" }, [row], [book]));
  for (const changed of [{ ...book, tenant: "foreign" }, { ...book, enterpriseCode: "other" }, { ...book, code: "other" }]) {
    receipt = { code: "SUC_FIND_00000", count: 1, result: [changed] };
    await assert.rejects(pricing.prepareImportRows(context, [row], [book]));
  }
  receipt = { code: "SUC_FIND_00000", count: 2, result: [book, book] };
  await assert.rejects(pricing.prepareImportRows(context, [row], [book]));
  receipt = { code: "SUC_FIND_00000", count: 0, result: [] };
  await assert.rejects(pricing.prepareImportRows(context, [row], [book]), error =>
    error.metadata?.importRetry?.kind === "DEPENDENCY" && error.metadata.importRetry.writeOutcome === "NOT_APPLIED");
  receipt = { code: "SUC_FIND_00000", count: 1, result: [book] };
  assert.deepEqual(await pricing.prepareImportRows(context, [row], [book]), [explicit]);
  for (const operation of ["save", "update", "remove"]) {
    await assert.rejects(pricing.prepareImportRows({ ...context, operation }, [row], [book]));
    assert.deepEqual(await pricing.prepareImportRows({ ...context, operation }, [explicit], [book]), [explicit]);
  }
  assert.deepEqual(pricing.scopedImportQuery({ code: "$code", active: true }, "saveAll", [explicit]), {
    code: "$code", active: true, tenant: "$tenant", enterpriseCode: "$enterpriseCode", priceBookCode: "$priceBookCode" });
  assert.deepEqual(pricing.scopedImportQuery({}, "remove", [explicit]), {
    code: row.code, tenant, enterpriseCode, priceBookCode: book.code });
  assert.throws(() => pricing.scopedImportQuery({ enterpriseCode: "other" }, "saveAll", [explicit]));
  assert(!Object.hasOwn(row, "tenant"));
});
