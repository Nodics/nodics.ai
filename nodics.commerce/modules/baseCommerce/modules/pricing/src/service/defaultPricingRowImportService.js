/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module pricing/service/defaultPricingRowImportService
 * @description Resolves imported price rows against their selected, persisted price book before nImport authorizes the generated write.
 * @layer service
 * @owner pricing
 * @override Extend through Pricing while preserving the original import partition, Enterprise scope and book identity.
 */
"use strict";

const { isCompleteGeneratedFind } = require("../../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");

module.exports = {
  /**
   * Derives scope once per book in the current batch. Explicit historical scope is
   * accepted only when it agrees with the owner. A row-only release can use its
   * admitted Enterprise or declare its original scope explicitly.
   * @param {Object} context Admitted import tenant, actor groups and optional signed header placement.
   * @param {Object[]} models Original authored rows.
   * @param {Object[]} sources Price books from the very same selected release.
   * @returns {Promise<Object[]>} New rows for normal property checks, persistence and publication.
   */
  prepareImportRows: async function (context, models, sources) {
    const { tenant, enterpriseCode: admittedEnterprise } = context;
    const identifier = value => typeof value === "string" && /^[A-Za-z0-9_.:-]{1,128}$/.test(value);
    if (!identifier(tenant) || !Array.isArray(models) || !Array.isArray(sources))
      throw new Error("Price row import requires a scoped Pricing request");
    const operation = context.operation || "saveAll";
    if (!["saveAll", "save", "update", "remove"].includes(operation) || operation !== "saveAll" && models.length !== 1)
      throw new Error("Unsupported price row import operation or cardinality");
    const verified = new Map(), result = [];
    for (const row of models) {
      const code = row?.priceBookCode;
      if (!identifier(row?.code) || !identifier(code) || row.tenant !== undefined && row.tenant !== tenant ||
          operation !== "saveAll" && (!identifier(row.tenant) || !identifier(row.enterpriseCode)))
        throw new Error("Price row does not match its import tenant or book");
      const matching = sources.filter(book => book.code === code);
      const candidates = matching.filter(book => book.tenant === tenant);
      if (matching.length && candidates.length !== 1)
        throw new Error("The selected release does not identify one book in the import tenant");
      const child = context.childScopes?.get(row.code);
      if (child && (child.parentCode !== code || child.tenant !== undefined && child.tenant !== tenant))
        throw new Error("Price row disagrees with the selected release");
      const enterpriseCode = candidates[0]?.enterpriseCode ?? admittedEnterprise ?? child?.enterpriseCode ?? context.actorEnterprise;
      if (!identifier(enterpriseCode) || candidates.some(book => book.enterpriseCode !== enterpriseCode) ||
          [admittedEnterprise, child?.enterpriseCode, row.enterpriseCode].some(value => value !== undefined && value !== enterpriseCode))
        throw new Error("Price row does not match its price book Enterprise");
      const key = JSON.stringify([code, enterpriseCode]);
      if (!verified.has(key)) {
        const query = { code, tenant, enterpriseCode };
        const receipt = await SERVICE.DefaultPriceBookService.get({
          tenant, authData: context.authData, query, options: { recursive: false, skipItemCache: true },
          searchOptions: { pageNumber: 1, pageSize: 2, limit: 2, projection: { code: 1, tenant: 1, enterpriseCode: 1 } }
        });
        if (!isCompleteGeneratedFind(receipt, 1) || receipt.count !== receipt.result.length)
          throw new Error("Pricing did not confirm a unique book");
        if (!receipt.result.length) {
          const error = new CLASSES.DataImportError("ERR_IMP_00001", "The scoped price book has not been imported");
          error.metadata = { ...error.metadata, importRetry: { kind: "DEPENDENCY", writeOutcome: "NOT_APPLIED" } };
          throw error;
        }
        const book = receipt.result[0];
        if (book.tenant !== tenant || book.enterpriseCode !== enterpriseCode || book.code !== code)
          throw new Error("Pricing returned a different book or scope");
        verified.set(key, book);
      }
      const book = verified.get(key);
      result.push({ ...row, tenant: book.tenant, enterpriseCode: book.enterpriseCode });
    }
    return result;
  },

  /** Carries the verified book identity into the actual generated write selector, preserving stricter authored filters. */
  scopedImportQuery: function (query, operation, rows) {
    const scoped = { ...query };
    for (const key of ["code", "tenant", "enterpriseCode", "priceBookCode"]) {
      if (Object.hasOwn(scoped, key) && scoped[key] !== "$" + key && !rows.every(row => row[key] === scoped[key]))
        throw new Error("Price row import selector conflicts with its verified scope");
      if (operation === "remove") scoped[key] = rows[0][key];
      else if (!Object.hasOwn(scoped, key)) scoped[key] = "$" + key;
    }
    return scoped;
  },
};
