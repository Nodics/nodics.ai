/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module nSystem/test/LocalResetProviderService
 * @description Checks the reset provider’s admitted services, namespaces and search indexes and its refusal cases.
 * @layer test
 * @owner system
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require("assert");
const service = Object.assign(
  {},
  require("../src/service/operations/defaultLocalResetProviderService"),
);
class NodicsError extends Error {
  constructor(code, message) {
    super(message || code);
    this.code = code;
  }
}

(async function () {
  let policy = {
    enabled: true,
    environmentAllowlist: ["kickoffLocal"],
    confirmation: "RESET_LOCAL_NODICS_DATA",
    allowMissingModelServices: true,
    serviceNames: ["DefaultCatalogService"],
  };
  global.CLASSES = { NodicsError };
  global.CONFIG = {
    get: (key) => (key === "dataResetProvider" ? policy : undefined),
  };
  global.NODICS = { getSelectedEnvironmentName: () => "kickoffLocal" };
  global.SERVICE = {
    DefaultCatalogService: {
      remove: async () => {
        let error = new TypeError(
          "Cannot read properties of undefined (reading 'models')",
        );
        error.stack =
          "TypeError: Cannot read properties of undefined (reading 'models')\n    at module.exports.getModels";
        throw error;
      },
    },
  };
  await service.init();
  let result = await service.reset({
    tenant: "default",
    authData: { tokenType: "service" },
    confirmation: policy.confirmation,
    resetScope: "LOCAL_ACCEPTANCE",
  });
  assert.strictEqual(result.acknowledged, true);
  assert.strictEqual(result.serviceCount, 0);
  assert.strictEqual(result.skippedServiceCount, 1);
  assert.deepStrictEqual(result.skippedServices, ["DefaultCatalogService"]);

  SERVICE.DefaultCatalogService.remove = async () => {
    let error = new TypeError(
      "Cannot read properties of undefined (reading 'schemaName')",
    );
    error.stack =
      "TypeError: Cannot read properties of undefined (reading 'schemaName')\n" +
      "    at Object.applyPreInterceptors (defaultModelsRemoveInitializerService.js:219:46)";
    throw error;
  };
  result = await service.reset({
    tenant: "default",
    authData: { tokenType: "service" },
    confirmation: policy.confirmation,
    resetScope: "LOCAL_ACCEPTANCE",
  });
  assert.strictEqual(result.acknowledged, true);
  assert.strictEqual(result.serviceCount, 0);
  assert.strictEqual(result.skippedServiceCount, 1);

  delete SERVICE.DefaultCatalogService;
  result = await service.reset({
    tenant: "default",
    authData: { tokenType: "service" },
    confirmation: policy.confirmation,
    resetScope: "LOCAL_ACCEPTANCE",
  });
  assert.strictEqual(result.acknowledged, true);
  assert.strictEqual(result.serviceCount, 0);
  assert.strictEqual(result.skippedServiceCount, 1);
  assert.deepStrictEqual(result.skippedServices, ["DefaultCatalogService"]);

  SERVICE.DefaultCatalogService = {
    remove: async () => {
      let error = new TypeError(
        "Cannot read properties of undefined (reading 'schemaName')",
      );
      error.stack =
        "TypeError: Cannot read properties of undefined (reading 'schemaName')\n" +
        "    at Object.applyPreInterceptors (defaultModelsRemoveInitializerService.js:219:46)";
      throw error;
    },
  };
  policy.requiredServiceNames = ["DefaultCatalogService"];
  await assert.rejects(
    service.reset({
      tenant: "default",
      authData: { tokenType: "service" },
      confirmation: policy.confirmation,
      resetScope: "LOCAL_ACCEPTANCE",
    }),
    /Local reset did not clear every configured service/,
  );

  delete SERVICE.DefaultCatalogService;
  await assert.rejects(
    service.reset({
      tenant: "default",
      authData: { tokenType: "service" },
      confirmation: policy.confirmation,
      resetScope: "LOCAL_ACCEPTANCE",
    }),
    /Configured Local reset service is unavailable/,
  );

  SERVICE.DefaultCatalogService = {
    remove: async () => {
      let error = new TypeError(
        "Cannot read properties of undefined (reading 'schemaName')",
      );
      error.stack =
        "TypeError: Cannot read properties of undefined (reading 'schemaName')\n" +
        "    at Object.applyPreInterceptors (defaultModelsRemoveInitializerService.js:219:46)";
      throw error;
    },
  };
  policy.requiredServiceNames = [];
  policy.allowMissingModelServices = false;
  await assert.rejects(
    service.reset({
      tenant: "default",
      authData: { tokenType: "service" },
      confirmation: policy.confirmation,
      resetScope: "LOCAL_ACCEPTANCE",
    }),
    /Local reset did not clear every configured service/,
  );

  SERVICE.DefaultCatalogService.remove = async () => {
    throw new Error("database write denied");
  };
  await assert.rejects(
    service.reset({
      tenant: "default",
      authData: { tokenType: "service" },
      confirmation: policy.confirmation,
      resetScope: "LOCAL_ACCEPTANCE",
    }),
    /database write denied/,
  );

  const resetRequest = {
    tenant: "tenant-a",
    authData: { tokenType: "service" },
    confirmation: policy.confirmation,
    resetScope: "LOCAL_ACCEPTANCE",
    searchIndexes: [{ moduleName: "foreign", indexName: "foreign" }],
  };
  let databaseMutations = 0,
    calls = [],
    invalidations = [];
  SERVICE.DefaultCatalogService.remove = async () => {
    databaseMutations++;
    return true;
  };
  policy.searchIndexes = [
    { moduleName: "product", indexName: "productLocalized" },
  ];
  const indexOwner = require("../../nSearch/elastic/src/schemas/elasticSearchModel").default;
  const searchModel = { doRemoveByQuery() {}, doRefresh() {}, indexOperationConfirmed: indexOwner.indexOperationConfirmed };
  global.UTILS = require("../../nSearch/search/src/utils/utils");
  const searchResult = name => ({ code: "SUC_SRCH_00000", result: name === "doRefreshIndexInitializerPipeline"
    ? { _shards: { total: 1, successful: 1, failed: 0 } }
    : { deleted: 3, timed_out: false, version_conflicts: 0, failures: [] } });
  NODICS.getSearchModel = (moduleName, tenant, indexName) => {
    assert.equal(moduleName, "product");
    assert.equal(tenant, "tenant-a");
    assert.equal(indexName, "productLocalized");
    return searchModel;
  };
  SERVICE.DefaultPipelineService = {
    start: async (name, input) => {
      calls.push({ name, input });
      return searchResult(name);
    },
  };
  SERVICE.DefaultCacheService = {
    invalidateResource: async (input) => invalidations.push(input),
  };
  const searchReceipt = await service.reset(resetRequest);
  assert.deepEqual(searchReceipt.searchIndexes, policy.searchIndexes);
  assert.deepEqual(
    calls.map((call) => call.name),
    [
      "doRemoveModelsByQueryInitializerPipeline",
      "doRefreshIndexInitializerPipeline",
    ],
  );
  assert.deepEqual(calls[0].input.query, { tenant: "tenant-a" });
  assert.equal(calls[0].input.searchModel, searchModel);
  assert.equal(invalidations[0].tenant, "tenant-a");
  assert.equal(invalidations[0].resourceName, "productLocalized");
  assert.equal(databaseMutations, 1);
  NODICS.getSearchModel = () => undefined;
  await assert.rejects(
    service.reset(resetRequest),
    /search target is unavailable/,
  );
  assert.equal(
    databaseMutations,
    1,
    "Missing search configuration must fail before database deletion",
  );
  NODICS.getSearchModel = () => searchModel;
  policy.searchIndexes = [{ moduleName: "*", indexName: "productLocalized" }];
  await assert.rejects(service.reset(resetRequest), /search target is invalid/);
  policy.searchIndexes = Array.from({ length: 33 }, () => ({
    moduleName: "product",
    indexName: "productLocalized",
  }));
  await assert.rejects(
    service.reset(resetRequest),
    /search boundary is invalid/,
  );
  policy.searchIndexes = [
    { moduleName: "product", indexName: "productLocalized" },
  ];
  SERVICE.DefaultPipelineService.start = async () => ({
    success: { result: { failures: ["denied"] } },
  });
  await assert.rejects(service.reset(resetRequest), /requires reconciliation/);
  for (const receipt of [
    { code: "SUC_SRCH_00000", result: { _shards: { failed: 1, successful: 0, total: 1 } } },
    { code: "SUC_SAVE_00000", result: { _shards: { failed: 0, successful: 1, total: 1 } } }
  ]) {
    SERVICE.DefaultPipelineService.start = async name => name === "doRefreshIndexInitializerPipeline" ? receipt : searchResult(name);
    await assert.rejects(service.reset(resetRequest), /refresh requires reconciliation/);
  }
  SERVICE.DefaultPipelineService.start = async () => {
    throw new Error("search unavailable");
  };
  await assert.rejects(service.reset(resetRequest), /search unavailable/);
  await assert.rejects(
    service.reset({ ...resetRequest, authData: { tokenType: "access" } }),
    /requires a service token/,
  );
  // A record-reset receipt cannot silently become an offline deployment purge.
  policy.searchIndexes = [];
  for (const receipt of [
    {}, { code: "ERR_DEL_00000", acknowledged: true }, { acknowledged: true, ok: 0 },
    { acknowledged: true, deletedCount: 1, n: 0 },
    { code: "SUC_DEL_00000", result: { acknowledged: false, deletedCount: 0 } },
    { code: "SUC_DEL_00000", result: { acknowledged: true, deletedCount: 1 }, failed: true },
    { code: "SUC_DEL_00000", result: { ok: 1, n: 1, deletedCount: 3 } }
  ]) {
    SERVICE.DefaultCatalogService.remove = async () => receipt;
    await assert.rejects(service.reset(resetRequest), /model acknowledgement is unavailable/);
  }
  for (const result of [{ acknowledged: true, deletedCount: 0 }, { ok: 1, n: 2 }]) {
    SERVICE.DefaultCatalogService.remove = async () => ({ code: "SUC_DEL_00000", result });
    assert.equal((await service.reset(resetRequest)).acknowledged, true);
  }
  let recordRemovals = 0;
  SERVICE.DefaultCatalogService.remove = async (input) => {
    recordRemovals++;
    assert.equal(input.tenant, "tenant-a");
    assert.deepEqual(input.query, { _id: { $ne: null } });
    assert.equal(input.localResetAuthority, service._authority);
    return { acknowledged: true };
  };
  const forbiddenPurge = () => {
    throw new Error("Record reset must not purge deployment auth state");
  };
  SERVICE.DefaultCacheService = {
    flushCache: forbiddenPurge,
    flushByPrefix: forbiddenPurge,
    flushByKeys: forbiddenPurge,
  };
  const recordReceipt = await service.reset({
    ...resetRequest,
    dropDatabase: true,
    databaseNames: ["foreignDatabase"],
    cachePrefix: "foreignAuthNamespace",
    clearAuthenticationState: true,
  });
  assert.equal(recordRemovals, 1);
  assert.equal(recordReceipt.acknowledged, true);
  assert.deepEqual(recordReceipt.services, ["DefaultCatalogService"]);
  assert.deepEqual(recordReceipt.searchIndexes, []);
  assert.equal(recordReceipt.authenticationStateCleared, undefined);
  assert.equal(recordReceipt.databasesDropped, undefined);
  // Coordinate through the actual provider boundary using loaded-model and adapter doubles.
  const role = { code: "CONTENT", publication: "STAGED" };
  const environment = { code: "kickoffLocal", class: "LOCAL" };
  global.CONFIG.get = key => ({ dataResetProvider: policy, environment, runtimeRole: role })[key];
  Object.assign(NODICS, {
    getEnvironmentName: () => "partner", getServerName: () => "content",
    getNodeName: () => null, getActiveTenants: () => ["tenant-a"], getActiveChannel: () => "master",
  });
  const database = { getConnection: () => ({}) };
  const model = {
    modelName: "CatalogModel", moduleName: "catalog", tenant: "tenant-a", channel: "master",
    dataBase: database, removeItems: () => { throw new Error("Probe must never remove"); },
  };
  SERVICE.DefaultCatalogService.getLocalResetModel = () => model;
  SERVICE.DefaultModuleRegistrationAgentService = { getInstanceId: () => "content-one" };
  SERVICE.DefaultModuleService = { isLocalModuleActive: moduleName => moduleName === "system" };
  SERVICE.DefaultServiceTokenService = require("../../nAuth/src/service/identity/defaultServiceTokenService");
  let dbName = "localCatalog";
  SERVICE.DefaultDatabaseConfigurationService = {
    getDatabaseConfiguration: () => ({ options: { connectionHandler: "adapter" }, master: { databaseName: dbName } }),
    getAdmittedTenantDatabase: () => ({ master: database }),
    getTenantEndpointFingerprint: () => "provider-endpoint",
  };
  policy.requiredServiceNames = ["DefaultCatalogService"];
  policy.searchIndexes = [{ moduleName: "product", indexName: "productLocalized" }];
  const search = {
    doRemoveByQuery() {}, doRefresh() {}, indexOperationConfirmed: indexOwner.indexOperationConfirmed,
    searchEngine: { getOptions: () => ({ connectionHandler: "searchAdapter" }) },
  };
  NODICS.getSearchModel = () => search;
  let indexAvailable = true;
  SERVICE.searchAdapter = { inspectLocalResetIndex: async () => {
    if (!indexAvailable) throw new Error("provider details");
    return { index: "local_product", uuid: "index-uuid-value" };
  } };
  SERVICE.DefaultCacheService.invalidateResource = async () => true;
  SERVICE.DefaultPipelineService.start = async name => searchResult(name);
  const { policyDigest } = service.registrationEvidence();
  const scoped = {
    ...resetRequest,
    target: { projectCode: "partner", environmentCode: "kickoffLocal", serverCode: "content",
      runtimeRole: "CONTENT", publication: "STAGED", nodeCode: null, instanceId: "content-one", policyDigest },
    authData: { tokenType: "service", serviceId: "internal", entCode: "tenant-a", tenant: "tenant-a",
      runtimeInstanceId: "calling-instance", modules: ["system"],
      runtimeScope: { projectCode: "partner", environmentCode: "kickoffLocal", serverCode: "coordinator",
        instanceCode: "calling-instance", assignmentCode: "existing" } },
  };
  await assert.rejects(service.preflight({ ...scoped, target: { ...scoped.target, publication: "ONLINE" } }), /scope has changed/);
  await assert.rejects(service.preflight({ ...scoped, tenant: "foreign" }), /scoped runtime principal/);
  SERVICE.DefaultCatalogService.getLocalResetModel = () => undefined;
  await assert.rejects(service.preflight(scoped), /Required Local reset model/);
  SERVICE.DefaultCatalogService.getLocalResetModel = () => model;
  indexAvailable = false;
  await assert.rejects(service.preflight(scoped), /search index is unavailable/);
  indexAvailable = true;
  const proof = await service.preflight(scoped);
  assert.equal(recordRemovals, 1, "Read-only preflight did not remove models");
  dbName = "changedCatalog";
  await assert.rejects(service.executeTarget({ ...scoped, ...proof }), /preflight scope has changed/);
  assert.equal(recordRemovals, 1, "Storage drift prevented any removal");
  dbName = "localCatalog";
  const executed = await service.executeTarget({ ...scoped, ...proof });
  assert.equal(executed.executionDigest, proof.executionDigest);
  assert.equal(executed.acknowledged, true);
  assert.equal(recordRemovals, 2);
  const input = require("../src/controller/defaultLocalResetProviderController").input({
    tenant: "tenant-a", authData: scoped.authData,
    httpRequest: { body: { tenant: "foreign", authData: {}, confirmation: scoped.confirmation, target: scoped.target } },
  });
  assert.equal(input.tenant, "tenant-a");
  assert.equal(input.authData, scoped.authData);
  console.log("Local reset provider service contract validated");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
