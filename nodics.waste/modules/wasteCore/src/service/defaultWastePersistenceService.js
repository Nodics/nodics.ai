/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

const { isDeepStrictEqual } = require("node:util");

/** @module wasteCore/service/defaultWastePersistenceService @description Uses generated Waste repositories with trusted runtime context and explicit optimistic revisions. @layer service @owner wasteCore @override Later modules may decorate persistence without replacing generated-service or tenant authority. */
module.exports = {
  /** Throws a stable domain error without returning record contents. */
  fail: function (code, message, readFailure) {
    const error =
      typeof CLASSES !== "undefined" && CLASSES.NodicsError
        ? new CLASSES.NodicsError(code, message)
        : new Error(message);
    error.code = code;
    if (readFailure) Object.defineProperty(error, "wasteReadFailure", { value: readFailure });
    throw error;
  },
  /** Resolves an owning generated repository; names are supplied by services, never HTTP payloads. */
  repository: function (schema) {
    const service =
      SERVICE[
        "Default" + schema[0].toUpperCase() + schema.slice(1) + "Service"
      ];
    if (!service || typeof service.get !== "function")
      this.fail(
        "ERR_WASTE_RUNTIME_UNAVAILABLE",
        "Waste storage is unavailable",
      );
    return service;
  },
  /** Detaches generated record envelopes into plain records. */
  records: function (response) {
    let value = response;
    for (let i = 0; i < 5 && value && !Array.isArray(value); i++) {
      if (value.result !== undefined) value = value.result;
      else if (value.data !== undefined) value = value.data;
      else if (value.items !== undefined) value = value.items;
      else if (value.records !== undefined) value = value.records;
      else break;
    }
    return JSON.parse(
      JSON.stringify(!value ? [] : Array.isArray(value) ? value : [value]),
    );
  },
  /** Builds a service-owned persistence envelope after the caller's domain authorization. */
  context: function (request) {
    const tenant =
      (request.authData && request.authData.tenant) || request.tenant;
    if (!tenant || typeof tenant !== "string" ||
        (request.tenant !== undefined && request.tenant !== tenant) ||
        (request.authData?.tenant !== undefined && request.authData.tenant !== tenant))
      this.fail(
        "ERR_WASTE_CONTEXT_REQUIRED",
        "Trusted runtime context is required",
      );
    return {
      tenant: tenant,
      transactionContext: request.transactionContext,
      authData: this.systemAuthority(),
    };
  },
  /** Canonical local authority follows domain admission; never fabricate a service principal or groups. */
  systemAuthority: function () {
    const identity = SERVICE.DefaultIdentityGovernanceService;
    if (typeof identity?.getSystemAuthData !== 'function')
      this.fail('ERR_WASTE_RUNTIME_UNAVAILABLE', 'Canonical persistence authority is unavailable');
    return identity.getSystemAuthData();
  },
  /** Checks one finite page of generated records before detaching its stored values. */
  readPage: function (response, context, page, limit) {
    const rows = response?.result;
    if (response?.code !== "SUC_FIND_00000" || !UTILS.isAcknowledgedGeneratedFind(response) ||
        !Array.isArray(rows) || rows.length > limit ||
        rows.some(row => !row || typeof row.code !== "string" || !row.code) ||
        (response.count !== undefined && (!Number.isSafeInteger(response.count) || response.count < 0 ||
          rows.length !== Math.min(limit, Math.max(0, response.count - (page - 1) * limit)))))
      this.fail("ERR_WASTE_RUNTIME_UNAVAILABLE", "The owning repository did not confirm the selected records");
    if (rows.some(row => (row.tenant !== undefined && row.tenant !== context.tenant) ||
        (row.tenantCode !== undefined && row.tenantCode !== context.tenant)))
      this.fail("ERR_WASTE_RUNTIME_UNAVAILABLE", "The owning repository did not confirm the selected records", "FOREIGN_TENANT");
    if (new Set(rows.map(row => row.code)).size !== rows.length)
      this.fail("ERR_WASTE_RUNTIME_UNAVAILABLE", "The owning repository did not confirm the selected records", "DUPLICATE_CODE");
    return this.records(rows);
  },
  /** Returns a bounded first page through the original tenant's generated repository. */
  list: async function (schema, request, query, limit) {
    const size = Math.min(500, limit || 100);
    const context = this.context(request);
    const response = await this.repository(schema).get({ ...context, query: query || {},
      searchOptions: { pageSize: size, pageNumber: 1 }, options: { recursive: false, skipItemCache: true } });
    return this.readPage(response, context, 1, size);
  },
  /** Returns the observed page and total for the caller's authorized query. */
  page: async function (schema, request, query, page, limit, sort = { code: 1 }) {
    const context = this.context(request);
    const tenant = request.tenant;
    const input = { ...context, query: structuredClone(query),
      searchOptions: { pageSize: limit, pageNumber: page, sort }, options: { recursive: false, skipItemCache: true } };
    const response = await this.repository(schema).get(input);
    if (request.tenant !== tenant || input.tenant !== context.tenant || !isDeepStrictEqual(input.query, query) ||
        !Number.isSafeInteger(response?.count) || response.count < 0 ||
        [response.total, response.totalCount].some(total => total !== undefined && total !== response.count))
      this.fail("ERR_WASTE_RUNTIME_UNAVAILABLE", "The owning repository did not return a reliable count");
    return { items: this.readPage(response, context, page, limit), total: response.count, page, limit };
  },
  /** Reads a unique code; the generated service also binds its effective tenant model on input. */
  readOne: async function (repository, input, code) {
    const response = await repository.get(Object.assign(input, { query: { code },
      searchOptions: { pageSize: 2, pageNumber: 1 }, options: { recursive: false, skipItemCache: true } }));
    if (!UTILS.isCompleteGeneratedFind(response, 1))
      this.fail("ERR_WASTE_RUNTIME_UNAVAILABLE", "Unable to confirm the selected record");
    const [row] = this.readPage(response, input, 1, 2);
    if (row && row.code !== code)
      this.fail("ERR_WASTE_RUNTIME_UNAVAILABLE", "The owning repository returned a different record");
    return row;
  },
  /** Reads one schema record by its original stable code. */
  one: function (schema, request, code) {
    return this.readOne(this.repository(schema), this.context(request), code);
  },
  /** Creates once using the registered schema's original managed or insert-only lifecycle. */
  create: async function (schema, request, model) {
    const repository = this.repository(schema);
    const context = this.context(request);
    const lookup = { ...context };
    const entry = { active: true, ...structuredClone(model) };
    const { code } = entry;
    if (await this.readOne(repository, lookup, code))
      this.fail("ERR_CONCURRENCY_00001", "The selected record already exists");
    const selected = lookup.schemaModel;
    if (!selected?.rawSchema || selected.versioned || typeof SERVICE.DefaultModelConcurrencyService?.getField !== "function")
      this.fail("ERR_WASTE_RUNTIME_UNAVAILABLE", "The owning creation model is unavailable");
    const counter = SERVICE.DefaultModelConcurrencyService.getField(selected.rawSchema);
    if (counter) delete entry[counter];
    const submitted = JSON.parse(JSON.stringify(entry));
    const result = await repository.save({ ...context, query: { code }, model: entry,
      options: { recursive: false, ...(counter ? {} : { insertOnly: true }) } });
    const persisted = UTILS.confirmedGeneratedInsertRow(result);
    if (persisted?.code !== code)
      this.fail("ERR_WASTE_RUNTIME_UNAVAILABLE", "The owning repository did not confirm creation");
    const stored = await this.readOne(repository, { ...context }, code);
    if (!stored || (counter && (persisted[counter] !== 1 || stored[counter] !== 1)) ||
        !this.matchesFields(stored, submitted))
      this.fail("ERR_WASTE_RUNTIME_UNAVAILABLE", "Unable to confirm the created record");
    return stored;
  },
  /** Compares submitted domain values after the established JSON readback normalization. */
  matchesFields: function (stored, model) {
    const normalized = JSON.parse(JSON.stringify(model));
    return Object.entries(normalized).every(([key, value]) => isDeepStrictEqual(stored[key], value));
  },
  /** Confirms both the existing revision update and its fresh scoped result, including a managed no-op. */
  update: async function (schema, request, current, patch) {
    if (!current || !Number.isSafeInteger(current.revision) || current.revision < 0)
      this.fail("ERR_WASTE_REVISION_CONFLICT", "Reload the record before making changes");
    const { code, revision } = current;
    // The same revision serializes release review with confirmation, replacement and promotion.
    if (schema==="wasteSubmission" && current.metadata?.photoRelease?.status==="FENCED" &&
        !(Object.keys(patch).length===1 && patch.metadata?.photoRelease?.status==="CANCELLED" &&
          patch.metadata.photoRelease.digest===current.metadata.photoRelease.digest &&
          require("node:util").isDeepStrictEqual({...patch.metadata,photoRelease:current.metadata.photoRelease},current.metadata)))
      this.fail("ERR_WASTE_REVISION_CONFLICT","The photo is in retention review");
    const submitted = JSON.parse(JSON.stringify({ ...patch, code, revision }));
    const repository = this.repository(schema);
    const context = this.context(request);
    const response = await repository.update({ ...context,
      query: { code, revision },
      model: { ...patch, code, revision }, options: { recursive: false, upsert: false } });
    const result = response?.result;
    const denied = value => !value || value.error || value.failed === true || value.success === false ||
      value.acknowledged === false || value.writeConcernError ||
      ["errors", "writeErrors", "writeConcernErrors"].some(key =>
        value[key] !== undefined && (!Array.isArray(value[key]) || value[key].length));
    if (response?.code !== "SUC_UPD_00000" || denied(response) || denied(result) || result.matchedCount !== 1 ||
        ![0, 1].includes(result.modifiedCount) || result.upsertedId != null || (result.upsertedCount ?? 0) !== 0)
      this.fail("ERR_WASTE_REVISION_CONFLICT", "The owning repository did not confirm the change");
    const stored = await this.readOne(repository, { ...context }, code);
    if (!stored || !this.matchesFields(stored, { ...submitted, revision: revision + result.modifiedCount }))
      this.fail("ERR_WASTE_REVISION_CONFLICT", "Unable to confirm the selected record revision");
    return stored;
  },
  /** Resolves the customer from authenticated context, never a submitted owner code. */
  customer: function (request) {
    const auth = request.authData || {};
    if (auth.principalType !== "customer" || !auth.loginId)
      this.fail("ERR_WASTE_CUSTOMER_REQUIRED", "Please sign in as a customer");
    return {
      module: "profile",
      schema: "customer",
      code: auth.code || auth.customerCode || auth.loginId,
    };
  },
  /** Rejects cross-customer access using the same not-found response as absent records. */
  owned: function (record, owner, field) {
    const ref = record && record[field || "submitterRef"];
    if (
      !ref ||
      ref.code !== owner.code ||
      ref.module !== "profile" ||
      ref.schema !== "customer"
    ) {
      this.fail(
        "ERR_WASTE_RECORD_NOT_FOUND",
        "The requested record was not found",
      );
    }
    return record;
  },
  /** Requires the exact revision that the customer reviewed. */
  revision: function (record, expected) {
    if (!Number.isSafeInteger(expected) || record.revision !== expected)
      this.fail(
        "ERR_WASTE_REVISION_CONFLICT",
        "Details changed. Reload and review before confirming",
      );
  },
};
