/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module database/test/nestedImportReplacementContract
 * @description Offline import-to-generated-nested-save-to-Mongo regression using real framework nodes and an in-memory driver; no runtime database or real credentials.
 * @layer test
 * @owner database
 * @override Exercise project-specific behavior in the contributing module’s tests and retain the database owner checks.
 */
const assert = require("node:assert/strict");
const { test } = require("node:test");
const _ = require("lodash");
const fs = require("node:fs");
const vm = require("node:vm");
const importer = require("../../../nData/nImport/import/src/service/process/model/defaultModelImportProcessService");
const nested = require("../src/service/model/defaultModelService");
const get = require("../src/service/procs/get/defaultModelsGetInitializerService");
const bulk = require("../src/service/procs/save/defaultModelsSaveInitializerService");
const single = require("../src/service/procs/save/defaultModelSaveInitializerService");
const query = require("../src/service/procs/query/defaultModelQueryBuilderPipelineService");
const validator = require("../src/service/model/defaultModelValidatorService");
const adapter = require("../../mongodb/src/schemas/model").default;
const versionedAdapter =
  require("../../mongodb/vMongodb/src/schemas/model").default;
const versionedSave = require("../../../nService/vService/src/service/procs/save/defaultModelSaveInitializerService");
const preparation = require("../../mongodb/src/service/model/defaultMongodbDatabaseModelHandlerService");
const base = require("../src/schemas/schemas").default;
global.ENUMS = {
  ContactType: Object.fromEntries(
    ["EMAIL", "PHONE", "FAX", "PAGER"].map((key) => [key, { key }]),
  ),
};
const profile =
  require("../../../../../nodics.platform/modules/profile/src/schemas/schemas").profile;

const log = { debug() {}, error() {}, warn() {} };
for (const owner of [
  importer,
  nested,
  bulk,
  single,
  query,
  validator,
  versionedSave,
])
  owner.LOG = log;
global.UTILS = {
  ...require("../src/utils/utils"),
  isBlank: (value) =>
    value == null ||
    (typeof value === "object" && Object.keys(value).length === 0),
};
global.CLASSES = {
  NodicsError: class extends Error {
    constructor(error, message, code) {
      super(message || "Offline fixture failure");
      this.code = code || error;
      if (error && typeof error === "object") this.cause = error;
    }
    add() {}
  },
};
global.CLASSES.DataImportError = global.CLASSES.NodicsError;
if (!String.prototype.toUpperCaseFirstChar)
  Object.defineProperty(String.prototype, "toUpperCaseFirstChar", {
    value() {
      return this.charAt(0).toUpperCase() + this.slice(1);
    },
    configurable: true,
  });

/** Driver-only stand-in; selection and write documents come from real framework nodes. */
function driver(rawSchema, seed = []) {
  const rows = _.cloneDeep(seed);
  const calls = { count: 0, updateMany: 0, insert: 0, upsert: 0 };
  const matches = (row, selector) =>
    Object.entries(selector || {}).every(([key, value]) =>
      _.isEqual(row[key], value),
    );
  return Object.assign({}, adapter, {
    rawSchema,
    tenant: "fixture",
    rows,
    calls,
    dataBase: { getOptions: () => ({}) },
    countDocuments: async (selector) => {
      calls.count++;
      return rows.filter((row) => matches(row, selector)).length;
    },
    updateMany: async (selector, update) => {
      calls.updateMany++;
      rows
        .filter((row) => matches(row, selector))
        .forEach((row) => Object.assign(row, _.cloneDeep(update.$set)));
      return { acknowledged: true };
    },
    find: (selector, options = {}) => {
      let sort = options.sort;
      return {
        sort(value) {
          sort = value;
          return this;
        },
        toArray: async () => {
          let result = _.cloneDeep(
            rows.filter((row) => matches(row, selector)),
          );
          if (sort)
            result = _.orderBy(
              result,
              Object.keys(sort),
              Object.values(sort).map((value) => (value < 0 ? "desc" : "asc")),
            );
          if (options.limit) result = result.slice(0, options.limit);
          if (options.projection?._id === 0)
            result.forEach((row) => delete row._id);
          return result;
        },
      };
    },
    findOneAndUpdate: async (selector, update) => {
      calls.upsert++;
      let row = rows.find((item) => matches(item, selector));
      if (!row) {
        row = { _id: "fixture-" + rows.length };
        rows.push(row);
      }
      Object.assign(row, _.cloneDeep(update.$set));
      return { ok: 1, value: _.cloneDeep(row) };
    },
    insertOne: async (model) => {
      calls.insert++;
      const insertedId = "fixture-" + rows.length;
      rows.push(Object.assign(_.cloneDeep(model), { _id: insertedId }));
      return { acknowledged: true, insertedId };
    },
  });
}

/** Runs the actual generated single-save nodes, with only pipeline scheduling replaced. */
async function saveNodes(request) {
  let stopped = false;
  const response = {};
  const control = {
    nextSuccess() {},
    stop() {
      stopped = true;
    },
  };
  for (const name of [
    "buildFromOriginalQuery",
    "skipForCustomQuery",
    "buildIdQuery",
    "buildPrimeryQuery",
  ]) {
    query[name](request, response, control);
    if (stopped) break;
  }
  const effectiveSingle = request.schemaModel.versioned
    ? Object.assign({}, single, versionedSave)
    : single;
  const step = (name) =>
    new Promise((resolve, reject) =>
      effectiveSingle[name](request, response, {
        nextSuccess: resolve,
        error: (_request, _response, error) => reject(error),
      }),
    );
  await step("handleNestedModelsSave");
  await step("saveModel");
  return response.success;
}

function owners(modules) {
  global.NODICS = { getModule: (name) => modules[name] };
  global.CONFIG = { get: () => ({}) };
  global.SERVICE = {
    DefaultModelService: nested,
    DefaultModelValidatorService: validator,
    DefaultDatabaseConfigurationService: { toObjectId: (_schema, id) => id },
    DefaultPipelineService: {
      start: async (name, request) => {
        assert.equal(name, "modelSaveInitializerPipeline");
        return saveNodes(request);
      },
    },
  };
}

function getFromGeneratedService(model, request) {
  const initializer = Object.assign(Object.create(get), { LOG: { debug() {} } });
  initializer.buildOptions(request, {}, { nextSuccess() {}, error(_r, _s, error) { throw error; } });
  request.schemaModel = model;
  return new Promise((resolve, reject) => {
    initializer.executeQuery(request, {}, {
      nextSuccess: (_request, response) => resolve(response.success),
      error: (_request, _response, error) => reject(error),
    });
  });
}

function generated(model, observed) {
  return {
    saveAll: async (request) => {
      observed.push(request);
      request.schemaModel = model;
      if (!UTILS.isBlank(request.query))
        request.originalQuery = _.cloneDeep(request.query);
      const response = {};
      await bulk.handleModelsSave(request, response, request.models);
      if (response.failed) {
        const codes = [];
        let failure = response.failed[0];
        while (failure) {
          if (typeof failure.code === "string") codes.push(failure.code);
          if (failure instanceof TypeError) codes.push(failure.message);
          if (failure.message?.startsWith("Generated save failure:"))
            codes.push(failure.message);
          failure = failure.cause;
        }
        throw new Error("Generated save failure: " + codes.join(","));
      }
      return { code: "SUC_SAVE_00000", result: response.success };
    },
  };
}

test("actual Axis nested CMS associations have canonical codes before generated child query admission", async () => {
  const cms =
    require("../../../../../nodics.wcms/modules/cms/src/schemas/schemas").cms;
  const detailOwner = require("../../../../../nodics.wcms/modules/cms/src/service/interceptors/defaultCmsComponentDetailInterceptorService");
  const records = require("../../../../../nodics.platform/modules/axis/data/init-v001/records/axis/axisCmsComponentData");
  const detail = _.merge({}, base.super, base.base, cms.cmsComponentDetail);
  const component = _.merge(
    {},
    base.super,
    base.base,
    cms.cmsBase,
    cms.cmsComponent,
  );
  owners({
    cms: { rawSchema: { cmsComponent: component, cmsComponentDetail: detail } },
  });
  const detailWrapper = Object.assign(driver(detail), {
    moduleName: "cms",
    schemaName: "cmsComponentDetail",
  });
  const parentWrapper = Object.assign(driver(component), {
    moduleName: "cms",
    schemaName: "cmsComponent",
  });
  const childRequests = [];
  SERVICE.DefaultCmsComponentDetailInterceptorService = detailOwner;
  SERVICE.DefaultCmsComponentDetailService = generated(
    detailWrapper,
    childRequests,
  );
  const originalStart = SERVICE.DefaultPipelineService.start;
  SERVICE.DefaultPipelineService.start = async (name, request) => {
    if (request.schemaModel.schemaName === "cmsComponent") {
      await detailOwner.setCompDetailSourceForComp(request, {});
    }
    return originalStart(name, request);
  };
  const selected = Object.values(records).filter(
    (record) => record.subComponents,
  );
  assert.equal(selected.length, 4);
  const importerService = Object.assign({}, importer, {
    ensureLocalSchemaService: async () => generated(parentWrapper, []),
  });
  await importerService.insertLocalSchemaModel(
    {
      tenant: "fixture",
      importRun: { dataReleases: [{}] },
      options: {},
      header: {
        rawSchema: component,
        options: {
          moduleName: "cms",
          schemaName: "cmsComponent",
          operation: "saveAll",
        },
        query: { code: "$code" },
      },
    },
    _.cloneDeep(selected),
  );
  assert.equal(parentWrapper.rows.length, 4);
  assert.equal(detailWrapper.rows.length, 26);
  assert.equal(new Set(detailWrapper.rows.map((row) => row.code)).size, 26);
  assert(childRequests.every((request) => request.query?.code === "$code"));
  assert(
    detailWrapper.rows.every(
      (row) =>
        row.code === row.source + "2" + row.target.toUpperCaseFirstChar(),
    ),
  );
  assert.equal(parentWrapper.calls.updateMany, 0);
  assert.equal(detailWrapper.calls.updateMany, 0);
});

test("real import / nested generated writer / Mongo preserves admin and seven distinct credential references", async t => {
  const passwordSchema = _.merge({}, base.super, profile.password);
  // Use genuine provider preparation, and replay the pre-correction metadata separately.
  passwordSchema.indexes = {
    individual: { active: { enabled: true, name: "active" } },
  };
  await preparation.prepareDatabaseOptions({
    tntCode: "fixture",
    schemaName: "password",
    moduleObject: { rawSchema: { password: passwordSchema } },
    dataBase: { master: { getOptions: () => ({ schemaProperties: {} }) } },
  });
  assert.deepEqual(passwordSchema.schemaOptions.fixture.primaryKeys, []);
  assert.deepEqual(passwordSchema.schemaOptions.fixture.indexedFields,
    [{ fields: { active: 1 }, options: {} }]);
  for (const [name, keys] of [["current index preparation", []], ["retained historical index metadata", ["active"]]]) {
    await t.test(name, async () => {
      const ownedSchema = _.cloneDeep(passwordSchema);
      ownedSchema.schemaOptions.fixture.primaryKeys = keys;
      const employeeSchema = _.merge({}, base.super, base.base, {
        refSchema: {
          password: {
            enabled: true,
            type: "one",
            moduleName: "profile",
            schemaName: "password",
          },
        },
      });
      owners({
        profile: {
          rawSchema: { employee: employeeSchema, password: ownedSchema },
        },
      });
      const original = {
        _id: "fixture-admin",
        loginId: "fixture-admin",
        password: "not-a-real-credential",
        active: true,
      };
      const passwords = Object.assign(driver(ownedSchema, [original]), {
        moduleName: "profile",
        schemaName: "password",
      });
      const employees = Object.assign(driver(employeeSchema), {
        moduleName: "profile",
        schemaName: "employee",
      });
      const passwordRequests = [],
        employeeRequests = [];
      SERVICE.DefaultPasswordService = generated(passwords, passwordRequests);
      const employeeService = generated(employees, employeeRequests);
      const context = Object.assign({}, importer, {
        ensureLocalSchemaService: async () => employeeService,
      });
      const flags = {
        allowCmsAssociationReplacement: true,
        replaceAllMatchesByQuery: true,
        replaceArraysOnVersionMerge: true,
        governedVersionedImport: true,
        recursive: false,
      };
      const models = Array.from({ length: 7 }, (_, index) => ({
        code: "fixture-staff-" + index,
        password: {
          loginId: "fixture-staff-" + index,
          password: "not-a-real-credential-" + index,
          active: true,
        },
      }));
      await context.insertLocalSchemaModel(
        {
          tenant: "fixture",
          options: flags,
          importRun: { dataReleases: [{ releaseCode: "fixture:operations" }] },
          header: {
            rawSchema: employeeSchema,
            options: {
              moduleName: "profile",
              schemaName: "employee",
              operation: "saveAll",
              userGroups: ["fixture"],
            },
            query: { code: "$code" },
          },
        },
        models,
      );
      assert.deepEqual(passwords.rows[0], original);
      assert.equal(passwords.rows.length, 8);
      assert.equal(passwords.calls.insert, 7);
      assert.equal(passwords.calls.updateMany, 0);
      assert.equal(passwords.calls.count, 0);
      assert.equal(employees.rows.length, 7);
      assert.equal(new Set(employees.rows.map((row) => row.password)).size, 7);
      for (const row of employees.rows)
        assert.equal(
          passwords.rows.find((item) => item._id === row.password).loginId,
          row.code,
        );
      for (const request of [...employeeRequests, ...passwordRequests]) {
        for (const key of [
          "allowCmsAssociationReplacement",
          "replaceAllMatchesByQuery",
          "replaceArraysOnVersionMerge",
          "governedVersionedImport",
        ])
          assert.equal(request.options[key], undefined);
      }
      assert.deepEqual(flags, {
        allowCmsAssociationReplacement: true,
        replaceAllMatchesByQuery: true,
        replaceArraysOnVersionMerge: true,
        governedVersionedImport: true,
        recursive: false,
      });
    });
  }
});

test("canonical CMS associations retain replacement but non-CMS children never inherit it", async () => {
  const definition = { code: { type: "string", primary: true } };
  const root = {
    definition,
    refSchema: {
      details: { enabled: true, type: "many", schemaName: "componentDetail", propertyName: "code" },
      external: {
        enabled: true,
        type: "one",
        moduleName: "profile",
        schemaName: "password",
      },
    },
  };
  const child = { definition };
  owners({ cms: { rawSchema: { page: root, componentDetail: child } } });
  const observed = [];
  SERVICE.DefaultComponentDetailService = {
    saveAll: async (request) => {
      observed.push(request);
      return {
        result: request.models.map((model, index) => ({
          ...model,
          _id: "detail-" + index,
        })),
      };
    },
  };
  SERVICE.DefaultPasswordService = {
    saveAll: async (request) => {
      observed.push(request);
      return { result: [{ _id: "external" }] };
    },
  };
  const request = {
    tenant: "fixture",
    schemaModel: { moduleName: "cms", schemaName: "page", rawSchema: root },
    options: {
      allowCmsAssociationReplacement: true,
      replaceAllMatchesByQuery: true,
      replaceArraysOnVersionMerge: true,
      governedVersionedImport: true,
      recursive: false,
    },
  };
  const model = {
    details: [{ code: "detail-one", source: "fixture-component" }],
    external: { loginId: "fixture-only" },
  };
  await nested.saveNestedModels({
    request,
    model,
    propertiesList: ["details", "external"],
  });
  assert.equal(observed[0].options.replaceAllMatchesByQuery, true);
  assert.deepEqual(observed[0].query, { code: "$code" });
  assert.deepEqual(observed[1].options, { recursive: false });
  assert.equal(observed[1].query, undefined);
  assert.equal(observed[1].models[0].accessGroups, undefined);
  assert.equal(request.options.governedVersionedImport, true);
  request.schemaModel.rawSchema = _.cloneDeep(root);
  await nested.saveNestedModels({
    request,
    model: { details: [{ code: "unproved", source: "fixture-component" }] },
    propertiesList: ["details"],
  });
  assert.equal(observed[2].options.replaceAllMatchesByQuery, undefined);
});

test("canonical versioned CMS children pin current revisions and recover identical partial-run replays", async () => {
  const detail = {
    isVersionedEnabled: true,
    definition: {
      code: { type: "string", primary: true },
      versionId: { type: "long" },
      active: { type: "bool" },
      title: { type: "string" },
    },
  };
  const page = {
    definition: { code: { type: "string", primary: true } },
    refSchema: {
      details: { enabled: true, type: "many", schemaName: "componentDetail", propertyName: "code" },
    },
  };
  owners({ cms: { rawSchema: { page, componentDetail: detail } } });
  const wrapper = Object.assign(
    driver(detail, [{ _id: "detail-v0", code: "detail-one", versionId: 0, active: true, title: "old" }]),
    versionedAdapter,
    { moduleName: "cms", schemaName: "componentDetail", primaryKey: "code", versioned: true },
  );
  const observed = [];
  SERVICE.DefaultComponentDetailService = Object.assign(generated(wrapper, observed), {
    get: (request) => getFromGeneratedService(wrapper, request),
  });
  const request = {
    tenant: "fixture",
    authData: { userGroups: ["fixture"] },
    schemaModel: { moduleName: "cms", schemaName: "page", rawSchema: page },
    options: {
      allowCmsAssociationReplacement: true,
      replaceAllMatchesByQuery: true,
      replaceArraysOnVersionMerge: true,
      governedVersionedImport: true,
    },
  };
  await nested.saveNestedModels({
    request,
    model: { code: "page-one", details: [{ code: "detail-one", active: true, title: "new" }] },
    propertiesList: ["details"],
  });
  assert.equal(wrapper.rows.length, 2);
  assert.equal(wrapper.rows[1].versionId, 1);
  assert.equal(wrapper.rows[1].title, "new");
  await nested.saveNestedModels({
    request,
    model: { code: "page-one", details: [{ code: "detail-one", active: true, title: "new" }] },
    propertiesList: ["details"],
  });
  assert.equal(wrapper.rows.length, 2);
  assert.equal(observed[0].options.governedVersionedImport, undefined);
  assert.equal(observed[0].options.allowCmsAssociationReplacement, true);
});

test("Mongo refuses empty, broad, operator and mismatched replacements before driver operations", async () => {
  owners({});
  const model = driver({ definition: { code: { primary: true } } }, [
    { code: "other", active: true },
  ]);
  for (const selector of [
    undefined,
    {},
    { active: true },
    { code: undefined },
    { code: "" },
    { code: "$code" },
    { code: { $ne: null } },
    { $or: [{ code: "one" }] },
    { code: "one", active: { $ne: false } },
    { code: "other" },
    { _id: null },
  ]) {
    await assert.rejects(
      model.saveItems({
        query: selector,
        model: { code: "one" },
        options: { replaceAllMatchesByQuery: true },
      }),
    );
  }
  assert.deepEqual(model.calls, {
    count: 0,
    updateMany: 0,
    insert: 0,
    upsert: 0,
  });
  assert.equal(model.rows.length, 1);
  const indexedOnly = driver({
    definition: { active: { type: "bool" } },
    schemaOptions: { fixture: { primaryKeys: ["active"] } },
  });
  await assert.rejects(
    indexedOnly.saveItems({
      query: { active: true },
      model: { active: true },
      options: { replaceAllMatchesByQuery: true },
    }),
  );
  assert.equal(indexedOnly.calls.count, 0);
});

test("import grants replacement only to exact effective CMS schema, never a copied schema or Profile target", async () => {
  const rawSchema = { definition: { code: { primary: true } } };
  owners({
    cms: { rawSchema: { page: rawSchema } },
    profile: { rawSchema: { employee: rawSchema } },
  });
  const observed = [];
  const context = Object.assign({}, importer, {
    ensureLocalSchemaService: async () => ({
      saveAll: async (request) => {
        observed.push(request);
        return { result: request.models };
      },
    }),
  });
  for (const [moduleName, schemaName, schema] of [
    ["cms", "page", rawSchema],
    ["cms", "page", _.cloneDeep(rawSchema)],
    ["profile", "employee", rawSchema],
  ]) {
    await context.insertLocalSchemaModel(
      {
        tenant: "fixture",
        importRun: { dataReleases: [{}] },
        options: {
          allowCmsAssociationReplacement: true,
          replaceAllMatchesByQuery: true,
          replaceArraysOnVersionMerge: true,
        },
        header: {
          rawSchema: schema,
          options: { moduleName, schemaName, operation: "saveAll" },
          query: { code: "$code" },
        },
      },
      [{ code: "fixture-one" }],
    );
  }
  for (const flag of [
    "allowCmsAssociationReplacement",
    "replaceAllMatchesByQuery",
    "replaceArraysOnVersionMerge",
  ]) {
    assert.equal(observed[0].options[flag], true);
    assert.equal(observed[1].options[flag], undefined);
    assert.equal(observed[2].options[flag], undefined);
  }
});

test("explicit query templates retain every dotted identity predicate before generated save", async () => {
  const template = { code: "$sourceCode", "scope.rank": "$rank", "scope.allowed": "$allowed" };
  const model = { sourceCode: "original", scope: { rank: 0, allowed: false } };
  const request = { query: template, model };
  let stops = 0;
  const control = { stop() { stops++; }, nextSuccess() { assert.fail("explicit query must finish here"); } };
  query.buildFromOriginalQuery(request, {}, control);
  assert.deepEqual(request.query, { code: "original", "scope.rank": 0, "scope.allowed": false });
  assert.equal(stops, 1);
  for (const scope of [{ rank: 0 }, undefined, { rank: "", allowed: false }, Object.create(model.scope)]) {
    const incomplete = { query: template, model: { ...model, scope } };
    assert.throws(() => query.buildFromOriginalQuery(incomplete, {}, control), /valid property scope/);
    assert.equal(incomplete.query, template);
  }
  assert.equal(stops, 1);
});

test("incomplete implicit identity retains insert intent; replacement still requires all keys and preserves zero", () => {
  owners({});
  const schemaModel = {
    rawSchema: {
      definition: { code: { primary: true }, active: { type: "bool" } },
      schemaOptions: { fixture: { primaryKeys: ["code", "active"] } },
    },
  };
  const process = { stop() {}, nextSuccess() {} };
  for (const code of [undefined, null, ""]) {
    const insert = {
      tenant: "fixture",
      schemaModel,
      model: { code, active: true },
    };
    query.buildPrimeryQuery(insert, {}, process);
    assert.equal(insert.query, undefined);
    assert.throws(() =>
      query.buildPrimeryQuery(
        {
          tenant: "fixture",
          schemaModel,
          model: { code, active: true },
          options: { replaceAllMatchesByQuery: true },
        },
        {},
        process,
      ),
    );
  }
  const request = {
    tenant: "fixture",
    schemaModel,
    model: { code: 0, active: true },
  };
  query.buildPrimeryQuery(request, {}, process);
  assert.deepEqual(request.query, { code: 0 });
});

test("real default-value and preSave generation after query building remain insert-only without ordinary-index lookups", async () => {
  for (const mechanism of ["default", "preSave", "primaryFree"]) {
    const rawSchema = {
      definition:
        mechanism === "primaryFree"
          ? { title: { type: "string" } }
          : {
              code: {
                type: "string",
                primary: true,
                ...(mechanism === "default"
                  ? { default: "DefaultFixtureIdentityService.generate" }
                  : {}),
              },
              title: { type: "string" },
            },
      schemaOptions: { fixture: { primaryKeys: ["title"], defaultValues: {} } },
    };
    owners({});
    const wrapper = Object.assign(driver(rawSchema), {
      moduleName: "fixture",
      schemaName: "fixtureItem",
    });
    SERVICE.DefaultFixtureIdentityService = {
      generate: () => "owner-generated",
    };
    SERVICE.DefaultDatabaseConfigurationService.getSchemaInterceptors = () =>
      mechanism === "preSave" ? { preSave: ["owner.generate"] } : {};
    SERVICE.DefaultInterceptorService = {
      executeInterceptors: async (_hooks, request) => {
        request.model.code = SERVICE.DefaultFixtureIdentityService.generate(
          request.model,
        );
      },
    };
    const request = {
      tenant: "fixture",
      schemaModel: wrapper,
      model: { title: "new" },
      options: {},
    };
    const response = {};
    const step = (owner, name) =>
      new Promise((resolve, reject) =>
        owner[name](request, response, {
          nextSuccess: resolve,
          stop: resolve,
          error: (_request, _response, error) => reject(error),
        }),
      );
    await step(query, "buildPrimeryQuery");
    assert.equal(request.query, undefined);
    await step(single, "applyDefaultValues");
    await step(single, "applyPreInterceptors");
    if (mechanism !== "primaryFree")
      assert.equal(request.model.code, "owner-generated");
    await step(single, "saveModel");
    assert.equal(wrapper.rows.length, 1);
    assert.equal(wrapper.calls.insert, 1);
    assert.equal(wrapper.calls.count, 0);
    assert.equal(wrapper.calls.updateMany, 0);
    assert.equal(wrapper.calls.upsert, 0);
  }
});

test("partial composite primary identity never becomes a partial update selector", () => {
  owners({});
  const request = {
    model: { tenantCode: "fixture", active: true },
    schemaModel: {
      rawSchema: {
        definition: {
          tenantCode: { primary: true },
          code: { primary: true },
          active: { type: "bool" },
        },
      },
    },
  };
  query.buildPrimeryQuery(request, {}, { stop() {} });
  assert.equal(request.query, undefined);
  request.options = { replaceAllMatchesByQuery: true };
  assert.throws(() => query.buildPrimeryQuery(request, {}, { stop() {} }), {
    code: "ERR_SAVE_00003",
  });
});

test("CMS canonical identity replacement updates its versions only; explicit id and ordinary insert remain valid", async () => {
  owners({});
  const model = driver({ definition: { code: { primary: true } } }, [
    { _id: "one-v1", code: "one", versionId: 1 },
    { _id: "one-v2", code: "one", versionId: 2 },
    { _id: "other", code: "other" },
  ]);
  await model.saveItems({
    query: { code: "one" },
    model: { code: "one", title: "replacement" },
    options: { replaceAllMatchesByQuery: true },
  });
  assert.equal(model.calls.updateMany, 1);
  assert.equal(
    model.rows.filter((row) => row.title === "replacement").length,
    2,
  );
  assert.deepEqual(model.rows[2], { _id: "other", code: "other" });
  await model.saveItems({
    query: { _id: "other" },
    model: { title: "exact" },
    options: { replaceAllMatchesByQuery: true },
  });
  assert.equal(model.rows[2].title, "exact");
  await model.saveItems({ model: { code: "new" }, options: {} });
  assert.equal(model.rows.length, 4);
});

test("native versioned CMS import uses effective registry and scalar identity/version queries without replacement of history", async () => {
  const rawSchema = {
    isVersionedEnabled: true,
    definition: {
      code: { type: "string", primary: true },
      versionId: { type: "long" },
      active: { type: "bool" },
    },
  };
  // A later-layer customization is represented by the registry's effective object,
  // not an alias or a second schema registry.
  const effective = _.merge({}, rawSchema, {
    definition: { title: { type: "string" } },
  });
  owners({ cms: { rawSchema: { cmsPage: effective } } });
  const wrapper = Object.assign(
    driver(effective, [
      {
        _id: "fixture-cms-v0",
        code: "fixture-page",
        versionId: 0,
        active: true,
        title: "old",
      },
    ]),
    versionedAdapter,
    {
      moduleName: "cms",
      schemaName: "cmsPage",
      primaryKey: "code",
      versioned: true,
    },
  );
  const observed = [];
  const service = Object.assign(generated(wrapper, observed), {
    get: (request) => getFromGeneratedService(wrapper, request),
  });
  const context = Object.assign({}, importer, {
    ensureLocalSchemaService: async () => service,
  });
  const request = {
    tenant: "fixture",
    importRun: { dataReleases: [{}] },
    options: {},
    header: {
      options: {
        moduleName: "cms",
        schemaName: "cmsPage",
        operation: "saveAll",
      },
      query: { code: "$code", active: true },
    },
  };
  context.loadRawSchema(request, {}, { nextSuccess() {} });
  assert.equal(
    request.header.rawSchema,
    NODICS.getModule("cms").rawSchema.cmsPage,
  );
  const start = SERVICE.DefaultPipelineService.start;
  const saveQueries = [];
  SERVICE.DefaultPipelineService.start = async (name, input) => {
    saveQueries.push(_.cloneDeep(input.query));
    wrapper.assertReplacementIdentity(input);
    return start(name, input);
  };
  const result = await context.insertLocalSchemaModel(request, [
    { code: "fixture-page", active: true, title: "new" },
  ]);
  assert.deepEqual(saveQueries, [
    { code: "fixture-page", active: true, versionId: 0 },
  ]);
  assert.equal(observed[0].options.allowCmsAssociationReplacement, true);
  assert.equal(observed[0].options.governedVersionedImport, true);
  assert.equal(result[0].versionId, 1);
  assert.equal(wrapper.rows.length, 2);
  assert.equal(wrapper.rows[0].title, "old");
  assert.equal(wrapper.rows[0].versionId, 0);
  assert.equal(wrapper.rows[1].title, "new");
  assert.equal(wrapper.calls.updateMany, 0);
  assert.equal(wrapper.calls.insert, 1);
  const replay = await context.insertLocalSchemaModel(request, [
    { code: "fixture-page", active: true, title: "new" },
  ]);
  assert.equal(replay[0].versionId, 1);
  assert.equal(wrapper.rows.length, 2);
  assert.equal(wrapper.calls.insert, 1);
});

test("actual inactive bootstrap Customer data and header retain nested insert semantics through Mongo nodes", async () => {
  const recordPath =
    require.resolve("../../../../../nodics.platform/modules/profile/data/init-v001/records/user/defaultCutomerData");
  const box = { exports: {} };
  vm.runInNewContext(fs.readFileSync(recordPath, "utf8"), {
    module: box,
    require: (name) => {
      assert.equal(name, "crypto");
      return { randomBytes: () => Buffer.from("offline-fixture-only") };
    },
  });
  // VM objects are normalized exactly as portable data objects entering generated nodes.
  const models = JSON.parse(JSON.stringify(Object.values(box.exports)));
  assert.equal(models.length, 1);
  assert.equal(models[0].active, false);
  const headers = require("../../../../../nodics.platform/modules/profile/data/init-v001/headers/identityBootstrap/preservedUsersHeader");
  const header = Object.values(headers)
    .map((group) => group.defaultCustomer)
    .find(Boolean);
  assert.ok(header);
  const passwordSchema = _.merge({}, base.super, profile.password);
  const customerSchema = _.merge(
    {},
    base.super,
    base.base,
    profile.user,
    profile.customer,
  );
  owners({
    profile: {
      rawSchema: { customer: customerSchema, password: passwordSchema },
    },
  });
  const passwords = Object.assign(driver(passwordSchema), {
    moduleName: "profile",
    schemaName: "password",
  });
  const customers = Object.assign(driver(customerSchema), {
    moduleName: "profile",
    schemaName: "customer",
  });
  const observed = [];
  SERVICE.DefaultPasswordService = generated(passwords, observed);
  const customerOwner = require("../../../../../nodics.platform/modules/profile/src/service/customer/defaultCustomerService");
  SERVICE.DefaultMandatoryIdentityBootstrapService = require("../../../../../nodics.platform/modules/profile/src/service/identity/defaultMandatoryIdentityBootstrapService");
  SERVICE.DefaultCustomerService = Object.assign({}, customerOwner, {
    // Isolate the collision-read port; writes still traverse the actual generated nodes.
    get: async (request) => {
      assert.deepEqual(request.options, { recursive: false, skipItemCache: true });
      assert.deepEqual(request.searchOptions, { pageSize: 2, pageNumber: 1 });
      assert.deepEqual(Object.keys(request.query), ["$or"]);
      const rows = customers.rows.filter((row) => request.query.$or.some((selector) =>
        Object.entries(selector).every(([key, value]) => _.isEqual(row[key], value))));
      return { code: "SUC_FIND_00000", count: rows.length, result: _.cloneDeep(rows) };
    },
    save: (request) => {
      assert.equal(request.options.insertOnly, true);
      return saveNodes({ ...request, schemaModel: customers });
    },
  });
  const context = Object.assign({}, importer, {
    ensureLocalSchemaService: async () => SERVICE.DefaultCustomerService,
  });
  assert.equal(header.options.operation, "ensureBootstrapAll");
  const execute = (records) => require("../../../../../nodics.platform/modules/profile/test/helpers/bootstrapReleaseExecution")(
    "customer", "default", (admitted) => context.insertLocalSchemaModel(
    {
      tenant: "default",
      importRun: admitted.importRun,
      options: {},
      header: {
        ..._.cloneDeep(header),
        rawSchema: customerSchema,
        options: { ...header.options, ...admitted.header.options },
      },
    },
    records,
    ), { importDispatch: true },
  );
  const result = await execute(models);
  assert.deepEqual(result, [{ code: models[0].code }]);
  assert.equal(customers.rows.length, 1);
  assert.equal(customers.rows[0].active, false);
  assert.equal(passwords.rows.length, 1);
  assert.equal(passwords.rows[0].loginId, customers.rows[0].loginId);
  assert.equal(customers.rows[0].password, passwords.rows[0]._id);
  assert.equal(passwords.calls.insert, 1);
  assert.equal(passwords.calls.updateMany, 0);
  assert.equal(passwords.calls.upsert, 0);
  assert.equal(observed[0].options.replaceAllMatchesByQuery, undefined);
  const retained = _.cloneDeep({ customers: customers.rows, passwords: passwords.rows,
    customerWrites: customers.calls, passwordWrites: passwords.calls });
  await execute([{ ...models[0], active: true, password: { loginId: models[0].loginId, password: "must-not-replace" } }]);
  assert.deepEqual(customers.rows, retained.customers);
  assert.deepEqual(passwords.rows, retained.passwords);
  for (const name of ["insert", "upsert", "updateMany"]) {
    assert.equal(customers.calls[name], retained.customerWrites[name]);
    assert.equal(passwords.calls[name], retained.passwordWrites[name]);
  }
  await assert.rejects(SERVICE.DefaultCustomerService.ensureBootstrapAll({
    tenant: "default", authData: { isSystem: true }, models,
  }), { code: "ERR_PROFILE_CREDENTIAL_OWNERSHIP" });
});

test("recursive reads preserve stored reference identity, owner scope and the caller's projection", async () => {
  const schema = { enabled: true, type: "one", moduleName: "fixture", schemaName: "target", propertyName: "code" };
  const request = { tenant: "tenant-a", authData: { tenant: "tenant-a", serviceId: "reader" },
    options: {recursive: true, skipItemCache: true}, searchOptions: {projection:{title:1},pageNumber:8,pageSize:1},
    schemaModel: { rawSchema: { refSchema: { reference: schema } } } };
  const model = {reference:{module:"fixture",schema:"target",tenant:"tenant-a",code:"wanted"}};
  owners({});
  SERVICE.DefaultTargetService = { get: async input => {
    assert.equal(input.tenant, request.tenant);
    assert.equal(input.authData, request.authData);
    assert.equal(input.options, request.options);
    assert.deepEqual(input.query,{code:"wanted"});
    assert.deepEqual(input.searchOptions.projection,{title:1,code:1});
    assert.deepEqual([input.searchOptions.pageSize,input.searchOptions.pageNumber],[2,1]);
    return {code:"SUC_FIND_00000",count:1,result:[{code:"wanted",title:"Title"}]};
  }};
  const populate = () => nested.populateNestedModels({request,model,propertiesList:["reference"]});
  await populate();
  assert.deepEqual(model.reference,{title:"Title"});
  assert.deepEqual(request.searchOptions,{projection:{title:1},pageNumber:8,pageSize:1});
  model.reference = "wanted";
  for (const receipt of [{success:false,result:[{code:"wanted"}]}, {code:"SUC_FIND_00000",count:1,result:[]},
    {code:"SUC_FIND_00000",result:[{code:"other"}]}, {code:"SUC_FIND_00000",result:[{code:"wanted"},{code:"wanted"}]}]) {
    SERVICE.DefaultTargetService.get = async () => receipt;
    await assert.rejects(populate());
    assert.equal(model.reference,"wanted");
  }
  schema.type = "many";
  model.reference = ["wanted", "second"];
  request.searchOptions = {projection:{code:0,secret:0},pageNumber:1,pageSize:5};
  SERVICE.DefaultTargetService.get = async input => {
    assert.deepEqual(input.query,{code:{$in:["wanted","second"]}});
    assert.deepEqual(input.searchOptions.projection,{secret:0});
    return {code:"SUC_FIND_00000",result:[{code:"second",title:"Second"},{code:"wanted",title:"First"}]};
  };
  await populate();
  assert.deepEqual(model.reference,[{title:"Second"},{title:"First"}]);
  schema.type = "one";
  model.reference = {module:"fixture", schema:"target", tenant:"another", code:"wanted"};
  SERVICE.DefaultTargetService.get = () => assert.fail("a foreign descriptor must not dispatch");
  await assert.rejects(populate(), {code:"ERR_FIND_00003"});
});

test("CMS history and child saves require exact affirmative identity before the parent records a reference", async () => {
  owners({});
  const input = {schema:{isVersionedEnabled:true},request:{tenant:"fixture"},options:{allowCmsAssociationReplacement:true},
    models:[{code:"detail"}],service:{}};
  for (const receipt of [{success:false,result:[]}, {code:"SUC_FIND_00000",count:1,result:[]},
      {code:"SUC_FIND_00000",result:[{code:"other",versionId:5}]}]) {
    input.service.get = async () => receipt;
    await assert.rejects(nested.reconcileNestedCmsVersions(input));
    assert.equal(input.models[0].versionId,undefined);
  }
  const reference = {enabled:true,type:"many",schemaName:"target",propertyName:"code"};
  const request = {tenant:"fixture",schemaModel:{rawSchema:{refSchema:{references:reference}}}};
  for (const receipt of [{success:false,code:"SUC_SAVE_00001",result:[{code:"first"}]}, {result:[{code:"first"}]},
      {result:[{code:"second"},{code:"first"}]}, {result:[null,{code:"second"}]}]) {
    const model = {references:[{code:"first",title:"First"},{code:"second",title:"Second"}]};
    SERVICE.DefaultTargetService = { saveAll:async () => receipt };
    await assert.rejects(nested.saveNestedModels({request,model,propertiesList:["references"]}),{code:"ERR_SAVE_00007"});
    assert.deepEqual(model.references.map(value=>value.title),["First","Second"]);
  }
});
