/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
"use strict";
const { isDeepStrictEqual } = require("node:util");

/**
 * @module publish/service/defaultPublicationSourceReadinessService
 * @description Checks explicit Staged source admission and generated versioned persistence for fresh source work.
 * @layer service
 * @owner publish
 * @override Preserve exact owner, tenant and deployment admission. Never use this technical check as a publication approval.
 */
module.exports = {
  /** Selects only an explicitly admitted local Staged source. */
  admitted: function (moduleName, category) {
    return CONFIG.get("runtimeRole")?.publication === "STAGED" &&
      SERVICE.DefaultModuleService?.isLocalModuleActive?.(moduleName) === true &&
      SERVICE.DefaultRequestHandlerPipelineService?.isApiExposureEnabled?.(category, { requireAdmission: true }) === true;
  },

  /** Confirms actual generated CURRENT, history and versioned write dispatch for one exact source schema. */
  model: function (moduleName, tenant, schema) {
    const model = NODICS.getModels(moduleName, tenant)?.[UTILS.createModelName(schema)];
    const read = SERVICE.DefaultModelsGetInitializerService;
    const save = SERVICE.DefaultModelSaveInitializerService;
    const update = SERVICE.DefaultModelsUpdateInitializerService;
    if (!model || model.moduleName !== moduleName || model.schemaName !== schema || model.tenant !== tenant ||
        model.versioned !== true || model.primaryKey !== "code" || model.rawSchema?.versionedReadMode !== "CURRENT" ||
        ["getCurrentVersionItems", "getItems", "saveVersionedItems", "updateVersionedItems"].some(method => typeof model[method] !== "function") ||
        read?.resolveReadMethod?.({ schemaModel: model, query: {} }) !== "getCurrentVersionItems" ||
        read?.resolveReadMethod?.({ schemaModel: model, query: { versionId: 0 } }) !== "getItems" ||
        save?.resolveSaveMethod?.({ schemaModel: model }) !== "saveVersionedItems" ||
        update?.resolveUpdateMethod?.({ schemaModel: model }) !== "updateVersionedItems")
      throw new Error("Publication source requires qualified CURRENT versioned storage: " + schema);
    return model;
  },

  /** Inspects the installed provider without changing indexes or creating migration evidence. */
  assertInstalled: async function (moduleName, tenant, schemas, assertAdmitted) {
    const database = SERVICE.DefaultDatabaseModelHandlerService;
    if (typeof tenant !== "string" || !tenant || typeof database?.inspectIndexes !== "function")
      throw new Error("Publication source installed persistence is unavailable");
    for (const schema of schemas) {
      assertAdmitted();
      const model = this.model(moduleName, tenant, schema);
      const observed = await database.inspectIndexes(model);
      assertAdmitted();
      if (this.model(moduleName, tenant, schema) !== model || observed?.versioned !== true ||
          !Number.isSafeInteger(observed.recordCount) || observed.recordCount < 0 || observed.missingVersionCount !== 0 ||
          !Array.isArray(observed.indexes) || !observed.indexes.some(index =>
            index.unique === true && !index.sparse && !index.partialFilterExpression &&
            index.expireAfterSeconds === undefined && (!index.collation || index.collation.locale === "simple") &&
            index.key?.code === 1 && index.key.versionId === 1 && Object.keys(index.key).length === 2) ||
          observed.indexes.some(index => index.unique === true && index.name !== "_id_" && !Object.hasOwn(index.key || {}, "versionId")))
        throw new Error("Publication source installed versioning is unconfirmed: " + schema);
    }
  },

  /** Pins source readiness for a new capture or a versioned write; retained replay uses its original evidence. */
  captureAdmission: async function (moduleName, tenant, schemas, settings, requireSource) {
    const selected = structuredClone(settings());
    const role = structuredClone(CONFIG.get("runtimeRole"));
    const models = schemas.map(schema => this.model(moduleName, tenant, schema));
    const assertAdmitted = () => {
      requireSource();
      if (selected.sourceVersioningQualified !== null || !isDeepStrictEqual(selected, settings()) ||
          !isDeepStrictEqual(role, CONFIG.get("runtimeRole")) ||
          schemas.some((schema, index) => this.model(moduleName, tenant, schema) !== models[index]))
        throw new Error("Publication source qualification changed");
    };
    await this.assertInstalled(moduleName, tenant, schemas, assertAdmitted);
    return assertAdmitted;
  },
};
