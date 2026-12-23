/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";

/**
 * @module store/test/salesChannelOwnershipContract
 * @description Verifies authenticated application and channel ownership without modifying historical Order
 *   attribution.
 * @layer test
 * @owner store
 * @override Extend the store test fixtures and expectations when this owner contract changes.
 */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const channel = require("../src/service/defaultStoreSalesChannelService");
const store = require("../src/service/defaultStoreContextService");
const controller = require("../src/controller/defaultStoreSalesChannelController");
const routes = require("../src/router/routers").store.salesChannels;
const dispatcher = require("../../../../../../nodics.foundation/modules/nRouter/src/service/request/defaultRequestHandlerPipelineService");
const router = require("../../../../../../nodics.foundation/modules/nRouter/src/service/router/defaultRouterService");
const generatedRoutes = require("../../../../../../nodics.foundation/modules/nRouter/src/router/routers");
const salesChannelSchema = require("../src/schemas/schemas").store.salesChannel;

const publications = ["OPERATIONAL", "STAGED"];
const browser = { code: "browser", displayName: "Website", channelCode: "WEB", channelType: "WEB" };
const telegram = { code: "mobileEntry", displayName: "Telegram", channelCode: "TELEGRAM", channelType: "MOBILE", verification: {
  header: "x-partner-telegram-launch", path: "/marketplace/checkout-channel",
  serviceName: "DefaultPartnerMarketplaceService", operationName: "checkoutChannelSource",
} };
const source = { applicationCode: "PARTNER_BUSINESS", moduleName: "capability", code: "mobileEntry" };

/** Prepares a bounded fixture of the existing deployment, generated services and signed scopes. */
function fixture(t) {
  const earlier = Object.fromEntries(["CONFIG", "SERVICE", "CLASSES", "CONTROLLER", "UTILS"].map(key => [key, global[key]]));
  const state = { publication: publications[0], rows: [], writes: 0, active: true, stores: [
    { code: "store-1", name: "First Store", status: "ACTIVE", tenant: "tenant-1", enterpriseRef: { code: "merchant" } },
    { code: "store-2", name: "Foreign Store", status: "ACTIVE", tenant: "tenant-1", enterpriseRef: { code: "foreign" } },
  ], metadata: {
    salesChannelSources: [{ moduleName: "capability", value: [browser, telegram] }],
    salesChannelApplication: [
      { moduleName: "customer.app", value: { sourceModule: "capability", applicationCodePath: "application.code" } },
      { moduleName: "partner.sample", value: { sourceModule: "capability", applicationProfilePath: "initialization.profiles" } },
    ],
    extends: [{ moduleName: "partner.sample", value: ["capability"] }],
    displayName: [{ moduleName: "customer.app", value: "Partner Commerce" }, { moduleName: "partner.sample", value: "Second application" }],
  }, placements: [
    { runtimeRole: { publication: "OPERATIONAL" }, modules: ["customer.app", "capability"], remoteModules: [] },
    { runtimeRole: { publication: "OPERATIONAL" }, modules: ["partner.sample"], remoteModules: [] },
  ] };
  global.UTILS = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");
  const envelope = rows => ({ code: "SUC_FIND_00000", result: structuredClone(rows), count: rows.length, total: rows.length });
  const operator = { tenant: "tenant-1", authData: { tenant: "tenant-1", principalType: "human", tokenType: "access",
    principalId: "operator", entCode: "merchant", permissions: ["commerce.store.read", "commerce.salesChannel.manage"] } };
  const purchaser = { tenant: "tenant-1", enterpriseCode: "merchant", ownerId: "buyer",
    ownerRef: { module: "profile", schema: "customer", code: "buyer" },
    authData: { tenant: "tenant-1", entCode: "buyer-enterprise", principalType: "customer", tokenType: "access" } };
  global.CLASSES = { NodicsError: class extends Error {
    /** Retains the public Nodics error code and diagnostic message for assertions. */
    constructor(code, message) {
      super(message);
      this.code = code;
    }
  } };
  global.CONFIG = { get: key => key === "runtimeRole" ? { publication: state.publication } : undefined };
  global.CONTROLLER = { DefaultStoreSalesChannelController: controller };
  global.SERVICE = {
    DefaultStoreSalesChannelService: channel,
    DefaultStoreContextService: store,
    DefaultLoggerService: { isSensitiveRequest: () => false },
    DefaultCachePolicyService: { isApiCacheable: () => ({ cacheable: false }) },
    DefaultModuleService: { isLocalModuleActive: name => state.active && name === "store" },
    DefaultIdentityGovernanceService: { getSystemAuthData: () => ({ isSystem: true }) },
    DefaultSecuredRequestPipelineService: {
      getGrantedPermissions: request => request.authData.permissions,
      isPermissionGranted: (required, permissions) => permissions.includes(required),
    },
    DefaultDeploymentModuleOwnershipService: {
      runtimeTopology: () => state.placements,
      selectedModuleMetadata: (key, publication) => {
        assert.equal(publication, "OPERATIONAL");
        return state.metadata[key] || [];
      },
      readSelectedModuleProperty: (moduleName, path) => ({
        "customer.app:application.code": "PARTNER_BUSINESS",
        "customer.app:application.displayName": "Partner Commerce",
        "partner.sample:initialization.profiles": { secondApp: {} },
      })[moduleName + ":" + path],
    },
    DefaultStoreService: {
      get: async ({ query }) => envelope(state.stores.filter(row => row.tenant === query.tenant &&
        (query.code ? row.code === query.code : row.enterpriseRef.code === "merchant"))),
    },
    DefaultSalesChannelService: {
      get: async ({ query }) => envelope(state.rows.filter(row => row.tenant === query.tenant &&
        (!query.code || row.code === query.code) && (!query.storeCode || (typeof query.storeCode === "string"
          ? row.storeCode === query.storeCode : query.storeCode.$in.includes(row.storeCode))))),
      save: async ({ query, model }) => {
        state.writes++;
        if (state.failedWrite) return { code: "ERR_SAVE_00000" };
        const current = state.rows.find(row => row.code === query.code && row.tenant === query.tenant);
        assert.equal(query.revision, current?.revision);
        const saved = { ...model, revision: (query.revision ?? 0) + 1 };
        if (current) Object.assign(current, saved);
        else state.rows.push(saved);
        return { code: "SUC_SAVE_00000", result: structuredClone(saved) };
      },
    },
  };
  t.after(() => Object.assign(global, earlier));
  return { state, operator, purchaser };
}

/** Builds a managed request without accepting implementation identifiers from the caller. */
function create(operator, applicationCode = "PARTNER_BUSINESS", channelCode = "WEB", additional = {}) {
  return channel.create({ ...operator, payload: { applicationCode, channelCode, storeCode: "store-1", name: "Sales channel", ...additional } });
}

/** Sends a route through the real callback dispatch boundary. */
function dispatch(operator, route, body, code) {
  return new Promise((resolve, reject) => dispatcher.handleRequest.call({ ...dispatcher, LOG: { debug() {} } },
    { ...operator, router: route, httpRequest: { body, params: { code } } }, {}, {
      nextSuccess: (_request, result) => resolve(result.success.data),
      error: (_request, _result, error) => reject(error),
    }));
}

test("Sales Channel keeps its generated persistence with no generic record routes", () => {
  assert.equal(salesChannelSchema.model, true);
  assert.equal(salesChannelSchema.service.enabled, true);
  assert.equal(salesChannelSchema.router.groups.schemaOperations, false);
  assert.deepEqual(router.selectDefaultRouterGroups(salesChannelSchema, generatedRoutes), []);
  assert.equal(routes.list.permission, "commerce.store.read");
  assert.equal(routes.create.permission, "commerce.salesChannel.manage");
  assert.equal(routes.update.permission, "commerce.salesChannel.manage");
});

test("deployment joins exact applications and semantic channels across placements", async t => {
  const { state, operator } = fixture(t);
  const listed = await dispatch(operator, routes.list);
  assert.deepEqual(listed.applications.map(item => item.code), ["PARTNER_BUSINESS", "secondApp"]);
  assert.equal(listed.stores.length, 1);
  assert.equal(listed.candidates.length, 4);
  assert.equal(listed.candidates.some(item => item.moduleName || item.verification), false);
  assert.equal(listed.candidates.find(item => item.channelCode === "TELEGRAM").canBeCheckoutDefault, false);
  assert.equal(listed.candidates.find(item => item.channelCode === "TELEGRAM").channelType, "MOBILE");
  assert.equal(channel.ownsSource(source).verification.header, "x-partner-telegram-launch");
  assert.equal(channel.ownsSource({ ...source, applicationCode: "missing" }), undefined);
  state.metadata.extends = [];
  assert.equal(channel.discoverSources().some(item => item.applicationCode === "secondApp"), false);
  state.placements[0].remoteModules.push("capability");
  assert.deepEqual(channel.discoverSources(), []);
});

test("Store uses the selected pack profile key and omits an excluded recipe without losing other channels", t => {
  const { state } = fixture(t);
  delete state.metadata.salesChannelApplication[1].value.applicationProfilePath;
  let profiles = { secondApp: { applicationCode: "family" } };
  SERVICE.DefaultDataReleaseService = { selectedStorefrontProfiles: name => {
    assert.equal(name, "partner.sample");
    return profiles;
  } };
  const applications = () => [...new Set(channel.applicationSources().map(source => source.applicationCode))];
  assert.deepEqual(applications(), ["PARTNER_BUSINESS", "secondApp"]);
  profiles = {};
  assert.deepEqual(applications(), ["PARTNER_BUSINESS"]);
  profiles = { a: {}, b: {} };
  assert.throws(applications);
});

test("Sales Channel owner metadata admits short selectors and retains the exact ingress identity", async t => {
  const { state, operator } = fixture(t);
  const previous = global.NODICS;
  t.after(() => { global.NODICS = previous; });
  const config = require("../../../../../../nodics.foundation/modules/nConfig/src/utils/utils");
  const canonical = "partner.capability";
  const modules = { [canonical]: { metaData: { nodics: { kind: "capability", runtimeModule: true } } } };
  global.NODICS = {
    resolveConfigurationModuleName: name => config.resolveConfigurationModuleName(name, modules),
    resolveModuleExtension: selector => config.resolveModuleExtension(selector, modules),
  };
  state.metadata.salesChannelSources[0].moduleName = canonical;
  state.metadata.salesChannelApplication[1].value.sourceModule = canonical;
  state.placements[0].modules[1] = canonical;
  const original = { ...source, moduleName: canonical };
  assert.equal(channel.ownsSource(source), undefined, "protected source references remain exact");
  assert.equal(channel.ownsSource(original).moduleName, canonical);
  assert.equal(channel.discoverSources().find(candidate => candidate.applicationCode === "secondApp").moduleName, canonical);
  const result = await create(operator);
  assert.equal(result.applicationCode, source.applicationCode);
  assert.deepEqual(state.rows[0].sourceRef, { ...original, code: "browser" });
  modules["unrelated.capability"] = modules[canonical];
  assert.throws(() => channel.discoverSources(), /Ambiguous configuration module name: capability/);
  // The app's explicit source is registered by the functional owner. Its pack can choose that owner
  // even with a capability and another group sharing the same final name.
  state.metadata.salesChannelApplication[0].value.sourceModule = canonical;
  modules[canonical] = { name: canonical, metaData: { name: canonical, nodics: {
    kind: "group", runtimeModule: true, functionalModule: { identity: canonical },
  } } };
  modules.capability = { name: "capability", metaData: { name: "capability", nodics: { kind: "capability" } } };
  state.metadata.extends[0].value = [{ functionalModule: "capability" }];
  assert.equal(channel.discoverSources().find(candidate => candidate.applicationCode === "secondApp").moduleName, canonical);
  assert.equal(channel.ownsSource(source), undefined);
  modules["unrelated.capability"] = { name: "unrelated.capability", metaData: { name: "unrelated.capability", nodics: {
    kind: "group", runtimeModule: true, functionalModule: { identity: "unrelated.capability" },
  } } };
  assert.throws(() => channel.discoverSources(), /ambiguous/i);
});

test("management writes only approved business tuples and reads back the original revision", async t => {
  const { state, operator } = fixture(t);
  const first = await dispatch(operator, routes.create, { applicationCode: "PARTNER_BUSINESS",
    channelCode: "WEB", storeCode: "store-1", name: "Sales channel", defaultForCheckout: true });
  assert.equal(first.applicationCode, "PARTNER_BUSINESS");
  assert.equal(first.channelCode, "WEB");
  assert.notEqual(first.code, first.channelCode);
  assert.equal(first.sourceRef, undefined);
  assert.deepEqual(state.rows[0].sourceRef, { ...source, code: "browser" });
  assert.deepEqual(await create(operator, undefined, undefined, { defaultForCheckout: true }), first);
  assert.equal(state.writes, 1);
  await assert.rejects(create(operator, undefined, undefined, { storeCode: "store-2" }), /unavailable/);
  await assert.rejects(create(operator, undefined, undefined, { sourceRef: source }), /Invalid/);
  await assert.rejects(create({ ...operator, authData: { ...operator.authData, permissions: ["commerce.store.read"] } }));
  await assert.rejects(dispatch(operator, routes.update, { name: "Revised", expectedRevision: 0 }, first.code), /revision/);
  state.placements = [];
  const cleared = await dispatch(operator, routes.update, { name: "Revised", defaultForCheckout: false, expectedRevision: 1 }, first.code);
  assert.equal(cleared.revision, 2);
  assert.equal(cleared.canBeCheckoutDefault, false);
  assert.equal(cleared.defaultForCheckout, false);
  await assert.rejects(dispatch(operator, routes.update, { status: "ACTIVE", expectedRevision: 2 }, first.code));
  state.failedWrite = true;
  await assert.rejects(dispatch(operator, routes.update, { name: "Lost", expectedRevision: 2 }, first.code), /confirmed/);
});

test("Checkout separates managed business attribution, exact verified ingress, and historical unbound records", async t => {
  const { operator, purchaser, state } = fixture(t);
  assert.equal(await channel.resolveForCheckout(purchaser, "store-1"), undefined);
  state.rows.push({ tenant: "tenant-1", storeCode: "store-1", code: "legacy-web", name: "Legacy",
    channelType: "WEB", status: "ACTIVE", revision: 1 });
  assert.deepEqual(await channel.resolveForCheckout(purchaser, "store-1"), { code: "legacy-web", storeCode: "store-1", revision: 1 });
  const web = await create(operator, undefined, undefined, { defaultForCheckout: true });
  const mobile = await create(operator, "PARTNER_BUSINESS", "TELEGRAM");
  assert.deepEqual(await channel.resolveForCheckout(purchaser, "store-1", source), {
    applicationCode: "PARTNER_BUSINESS", channelCode: "TELEGRAM", code: mobile.code, revision: 1, storeCode: "store-1",
  });
  await assert.rejects(channel.resolveForCheckout(purchaser, "store-1", { ...source, applicationCode: "unrelated" }));
  assert.equal((await channel.resolveForCheckout(purchaser, "store-1")).code, web.code);
  const prior = state.rows[0];
  prior.defaultForCheckout = true;
  await assert.rejects(channel.resolveForCheckout(purchaser, "store-1"));
  delete prior.defaultForCheckout;
  state.rows.push({ ...state.rows.find(row => row.code === mobile.code), code: "duplicate-mobile" });
  await assert.rejects(channel.resolveForCheckout(purchaser, "store-1", source));
  assert.equal(state.rows.pop().code, "duplicate-mobile");
  await create(operator, "secondApp", "WEB");
  await assert.rejects(channel.resolveForCheckout(purchaser, "store-1"), /verified application/);
  assert.equal((await channel.resolveForCheckout(purchaser, "store-1", { ...source, code: "browser" })).code, web.code);
  await channel.update({ ...operator, code: web.code, payload: { expectedRevision: 1, status: "INACTIVE" } });
  await assert.rejects(channel.resolveForCheckout(purchaser, "store-1"));
  await channel.update({ ...operator, code: mobile.code, payload: { expectedRevision: 1, status: "INACTIVE" } });
  await assert.rejects(channel.resolveForCheckout(purchaser, "store-1", source));
  state.publication = publications[1];
  await assert.rejects(channel.resolveForCheckout(purchaser, "store-1"));
});

test("ambiguous or malformed declarations and missing owner proof fail closed", t => {
  const { state } = fixture(t);
  state.metadata.salesChannelSources[0].value = [{ ...telegram, verification: { ...telegram.verification, header: "x-forwarded-for" } }];
  assert.throws(() => channel.discoverSources());
  state.metadata.salesChannelSources[0].value = [browser, { ...browser, code: "duplicate" }];
  assert.throws(() => channel.discoverSources());
  state.active = false;
  assert.throws(() => channel.discoverSources());
});


test("legacy association preserves the recorded Store channel and is idempotent for the exact original revision", async t => {
  const { operator, purchaser, state } = fixture(t);
  const legacy = { tenant: "tenant-1", storeCode: "store-1", code: "original-web", name: "Saved website",
    channelType: "WEB", status: "ACTIVE", defaultForCheckout: true, revision: 4, active: true };
  state.rows.push({ ...legacy });
  const command = { expectedRevision: legacy.revision, applicationCode: "PARTNER_BUSINESS", channelCode: "WEB" };
  await assert.rejects(dispatch(operator, routes.update, { ...command, expectedRevision: 3 }, legacy.code), /revision/);
  await assert.rejects(dispatch(operator, routes.update, { ...command, channelCode: "TELEGRAM" }, legacy.code));
  await assert.rejects(dispatch(operator, routes.update, { ...command, name: "Do not change" }, legacy.code));
  await assert.rejects(dispatch(operator, routes.update, { expectedRevision: 4, applicationCode: "PARTNER_BUSINESS" }, legacy.code));
  assert.equal(state.writes, 0);
  const saved = await dispatch(operator, routes.update, command, legacy.code);
  assert.equal(saved.revision, 5);
  assert.equal(saved.code, legacy.code);
  assert.equal(saved.storeCode, legacy.storeCode);
  assert.equal(saved.defaultForCheckout, true);
  assert.equal(saved.status, legacy.status);
  assert.equal(saved.channelType, legacy.channelType);
  assert.equal(saved.name, legacy.name);
  assert.deepEqual(await dispatch(operator, routes.update, command, legacy.code), saved);
  assert.equal(state.writes, 1);
  assert.deepEqual(await channel.resolveForCheckout(purchaser, "store-1"), {
    applicationCode: "PARTNER_BUSINESS", channelCode: "WEB", code: legacy.code, revision: 5, storeCode: legacy.storeCode,
  });
  await assert.rejects(dispatch(operator, routes.update, { ...command, expectedRevision: 5 }, legacy.code), /already/);
  await assert.rejects(dispatch(operator, routes.update, { ...command, applicationCode: "secondApp", expectedRevision: 5 }, legacy.code), /already/);
  assert.equal(state.writes, 1);
});

test("legacy association is confined to Store, tenant, matching type, and a nonconflicting approved candidate", async t => {
  const { operator, state } = fixture(t);
  const legacy = { tenant: "tenant-1", storeCode: "store-1", code: "original-web", name: "Saved website",
    channelType: "WEB", status: "ACTIVE", defaultForCheckout: true, revision: 4, active: false };
  const managed = await create(operator);
  const existing = state.rows.find(row => row.code === managed.code);
  state.rows.push({ ...legacy }, { ...legacy, code: "wrong-store", storeCode: "store-2" },
    { ...legacy, code: "wrong-tenant", tenant: "tenant-2" },
    { ...legacy, code: "unknown-type", channelType: undefined, defaultForCheckout: true });
  const command = { expectedRevision: 4, applicationCode: "PARTNER_BUSINESS", channelCode: "WEB" };
  await assert.rejects(dispatch(operator, routes.update, command, legacy.code), /already/);
  await assert.rejects(dispatch(operator, routes.update, command, "wrong-store"));
  await assert.rejects(dispatch(operator, routes.update, command, "wrong-tenant"));
  await assert.rejects(dispatch(operator, routes.update, { ...command, channelCode: "TELEGRAM" }, "unknown-type"));
  existing.defaultForCheckout = true;
  await assert.rejects(dispatch(operator, routes.update, { ...command, applicationCode: "secondApp" }, legacy.code), /conflicting/);
  assert.equal(state.writes, 1);
  delete existing.defaultForCheckout;
  state.rows = state.rows.filter(row => row.code !== "unknown-type");
  const result = await dispatch(operator, routes.update, { ...command, applicationCode: "secondApp" }, legacy.code);
  assert.equal(result.status, "INACTIVE");
  assert.equal(state.rows.find(row => row.code === legacy.code).active, false);
});

test("Store publishes sales channels through the installed native Axis workspace", () => {
  const previous = global.SERVICE;
  try {
    global.SERVICE = { DefaultBackofficeCapabilityDefinitionService:
      require("../../../../../../nodics.foundation/modules/nService/src/service/module/defaultBackofficeCapabilityDefinitionService") };
    const owner = require("../src/service/defaultStoreBackofficeCapabilityService");
    const metadata = owner.getCapability().navigation.find(item => item.id === "sales-channels");
    assert.equal(metadata.workbenchTarget, undefined);
    assert.equal(metadata.backendWorkspace.workspaceCode, "store.salesChannels");
    assert.equal(metadata.backendWorkspace.viewCode, "administration");
    assert.deepEqual(metadata.backendWorkspace.ownerSelector, { publicationRole: "OPERATIONAL" });
  } finally {
    if (previous === undefined) delete global.SERVICE;
    else global.SERVICE = previous;
  }
});

test("SalesChannel retains the reviewed original row and requires complete typed Store reads", async t => {
  const { state, operator, purchaser } = fixture(t);
  const rows = SERVICE.DefaultStoreService.get;
  for (const extra of [{ code: "SUC_OTHER" }, { data: [] }, { count: 8 }, { failed: true }]) {
    SERVICE.DefaultStoreService.get = async input => ({ ...await rows(input), ...extra });
    await assert.rejects(create(operator)); assert.equal(state.writes, 0);
  }
  SERVICE.DefaultStoreService.get = rows;
  const original = SERVICE.DefaultSalesChannelService.save;
  SERVICE.DefaultSalesChannelService.save = async input => {
    assert.equal(Object.hasOwn(input.query, "revision"), false);
    input.model.name = "Changed after approval";
    return original(input);
  };
  await assert.rejects(create(operator), /confirmed/);
  await assert.rejects(channel.resolveForCheckout({ ...purchaser, tenantCode: "other" }, "store-1"));
});

test("SalesChannel compiles independent scoped constraints without changing the primary index", async () => {
  const _ = require("lodash");
  const compiler = require("../../../../../../nodics.foundation/modules/nDatabase/mongodb/src/service/model/defaultMongodbDatabaseModelHandlerService");
  const owner = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/service/schema/defaultDatabaseSchemaHandlerService");
  const base = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/schemas/schemas").default;
  const schema = owner.resolveSchemaDependancy({ mergedSchema: {}, rawSchema: { ...base, salesChannel: salesChannelSchema },
    schemaName: "salesChannel", schema: salesChannelSchema });
  const before = global.UTILS;
  global.UTILS = { isBlank: _.isEmpty };
  try {
    await compiler.prepareDatabaseOptions({ moduleObject: { rawSchema: { salesChannel: schema } }, schemaName: "salesChannel",
      tntCode: "test", dataBase: { master: { getOptions: () => ({}) } } });
    const options = schema.schemaOptions.test;
    assert.deepEqual(options.primaryKeys, ["code"]);
    assert.deepEqual(options.indexedFields[0], { fields: { code: 1 }, options: { unique: true } });
    assert.deepEqual(options.indexedFields.slice(1).map(index => [index.options.name, Object.keys(index.fields), index.options.partialFilterExpression]), [
      ["salesChannelStoreApplicationChannel", ["tenant", "storeCode", "applicationCode", "channelCode"],
        { applicationCode: { $type: "string" }, channelCode: { $type: "string" } }],
      ["salesChannelStoreCheckoutDefault", ["tenant", "storeCode"], { defaultForCheckout: true }],
    ]);
  } finally {
    global.UTILS = before;
  }
});

test("two Native connections enforce Store association and default approval including retained history", {
  skip: !process.env.NODICS_COMMERCE_NATIVE_MONGO_URI, timeout: 40000,
}, async t => {
  const { MongoClient } = require("mongodb");
  const { randomUUID } = require("node:crypto");
  const { AsyncLocalStorage } = require("node:async_hooks");
  const _ = require("lodash");
  const compiler = require("../../../../../../nodics.foundation/modules/nDatabase/mongodb/src/service/model/defaultMongodbDatabaseModelHandlerService");
  const rawOwner = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/service/schema/defaultDatabaseSchemaHandlerService");
  const base = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/schemas/schemas").default;
  const concurrency = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/service/schema/defaultModelConcurrencyService");
  const provider = require("../../../../../../nodics.foundation/modules/nDatabase/mongodb/src/schemas/model").default;
  const validator = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/service/model/defaultModelValidatorService");
  const { operator, purchaser } = fixture(t);
  const clients = [0, 1].map(() => new MongoClient(process.env.NODICS_COMMERCE_NATIVE_MONGO_URI));
  const name = "nodics_store_channels_" + randomUUID().replaceAll("-", "");
  const database = clients[0].db(name);
  t.after(async () => { try { await database.dropDatabase(); } finally { await Promise.all(clients.map(client => client.close())); } });
  await Promise.all(clients.map(client => client.connect()));
  global.UTILS = { ...UTILS, isBlank: _.isEmpty };
  SERVICE.DefaultNodicsPromiseService = require("../../../../../../nodics.foundation/modules/nCommon/src/service/promise/defaultNodicsPromiseService");
  SERVICE.DefaultModelValidatorService = { ...validator, LOG: { debug() {} } };
  SERVICE.DefaultModelConcurrencyService = concurrency;
  const schema = rawOwner.resolveSchemaDependancy({ mergedSchema: {}, rawSchema: { ...base, salesChannel: salesChannelSchema },
    schemaName: "salesChannel", schema: salesChannelSchema });
  const databaseOptions = { defaultIndexes: ["_id"], cleanOrphan: false };
  const databaseWrapper = { getOptions: () => databaseOptions, getConnection: () => database };
  await compiler.prepareDatabaseOptions({ moduleObject: { rawSchema: { salesChannel: schema } }, schemaName: "salesChannel",
    tntCode: "tenant-1", dataBase: { master: databaseWrapper } });
  const model = clients.map(client => Object.assign(client.db(name).collection("SalesChannelModel"), provider, {
    moduleName: "store", schemaName: "salesChannel", modelName: "SalesChannelModel", primaryKey: "code",
    tenant: "tenant-1", channel: "master", rawSchema: schema, dataBase: databaseWrapper,
  }));
  const dates = { created: new Date(), updated: new Date() };
  const legacy = (code, storeCode, extra = {}) => ({ code, tenant: "tenant-1", storeCode,
    name: "Legacy website", channelType: "WEB", status: "ACTIVE", revision: 1, ...dates, ...extra });
  await model[0].insertMany([legacy("legacy-a", "store-1"), legacy("legacy-b", "store-1", { defaultForCheckout: false }),
    legacy("retained", "old", { applicationCode: "PARTNER_BUSINESS", channelCode: "WEB", defaultForCheckout: true, active: false }),
    legacy("conflict", "old", { applicationCode: "PARTNER_BUSINESS", channelCode: "WEB", defaultForCheckout: true })]);
  await model[0].createIndex({ code: 1 }, { unique: true });
  await model[0].createIndex({ name: 1 }, { name: "untouchedName" });
  const original = await model[0].indexes();
  await assert.rejects(compiler.createIndexes(model[0], false));
  assert.deepEqual(await model[0].indexes(), original);
  assert.equal(await model[0].countDocuments({}), 4);
  // Dispose of only the deliberately contradictory fixture row, leaving its inactive reservation untouched.
  await model[0].deleteOne({ code: "conflict" });
  await compiler.createIndexes(model[0], false);
  await compiler.createIndexes(model[0], false);
  const evidence = await compiler.inspectIndexes(model[0]);
  assert.equal(evidence.indexes.length, original.length + 2);
  assert.ok(original.every(previous => evidence.indexes.some(row => row.name === previous.name &&
    _.isEqual(row.key, previous.key) && row.unique === previous.unique)));
  await assert.rejects(model[1].insertOne(legacy("foreign-reuse", "old", { applicationCode: "PARTNER_BUSINESS", channelCode: "WEB" })), { code: 11000 });
  await model[1].insertOne(legacy("independent-store", "other-store", { applicationCode: "PARTNER_BUSINESS", channelCode: "WEB", defaultForCheckout: true }));
  await model[1].insertOne(legacy("independent-tenant", "old", { tenant: "tenant-2", applicationCode: "PARTNER_BUSINESS", channelCode: "WEB", defaultForCheckout: true }));
  const connection = new AsyncLocalStorage();
  let ready;
  let release;
  function synchronizeReads() {
    let reads = 0;
    const gate = new Promise(resolve => { release = resolve; });
    ready = async () => {
      if (++reads === 2) release();
      await gate;
    };
  }
  SERVICE.DefaultSalesChannelService = {
    get: async input => {
      const collection = connection.getStore() || model[0];
      const rows = await collection.find(input.query).toArray();
      if (ready && typeof input.query.storeCode === "string") await ready();
      return { code: "SUC_FIND_00000", count: rows.length, result: rows };
    },
    save: async input => {
      input.schemaModel = connection.getStore() || model[0];
      if (!Object.hasOwn(input.query, "revision")) Object.assign(input.model, dates);
      return { code: "SUC_SAVE_00000", result: await concurrency.execute(input, "save") };
    },
  };
  async function race(actions) {
    synchronizeReads();
    const outcomes = await Promise.allSettled(actions.map((action, index) => connection.run(model[index], action)));
    ready = undefined;
    const approved = outcomes.filter(row => row.status === "fulfilled");
    assert.equal(approved.length, 1, JSON.stringify(outcomes.map(row => row.reason?.message || row.status)));
    assert.deepEqual(outcomes.filter(row => row.status === "rejected").map(row => row.reason.code), ["ERR_CONCURRENCY_00001"]);
    return approved[0].value;
  }
  const bind = code => channel.update({ ...operator, code, payload: { expectedRevision: 1,
    applicationCode: "PARTNER_BUSINESS", channelCode: "WEB" } });
  const selected = await race([() => bind("legacy-a"), () => bind("legacy-b")]);
  assert.equal(selected.revision, 2);
  assert.deepEqual(await bind(selected.code), selected);
  const second = await create(operator, "secondApp");
  await assert.rejects(channel.resolveForCheckout(purchaser, "store-1"), /verified application/);
  const makeDefault = row => channel.update({ ...operator, code: row.code,
    payload: { expectedRevision: row.revision, defaultForCheckout: true } });
  const winning = await race([() => makeDefault(selected), () => makeDefault(second)]);
  assert.equal(await model[0].countDocuments({ tenant: "tenant-1", storeCode: "store-1", defaultForCheckout: true }), 1);
  const withdrawn = await channel.update({ ...operator, code: winning.code, payload: { expectedRevision: winning.revision, status: "INACTIVE" } });
  assert.equal(withdrawn.status, "INACTIVE");
  await assert.rejects(channel.resolveForCheckout(purchaser, "store-1"));
  const other = winning.code === selected.code ? second : selected;
  await assert.rejects(makeDefault(other), { code: "ERR_CONCURRENCY_00001" });
  await channel.update({ ...operator, code: winning.code, payload: { expectedRevision: withdrawn.revision, defaultForCheckout: false } });
  assert.equal((await makeDefault(other)).code, other.code);
  assert.equal((await channel.resolveForCheckout(purchaser, "store-1")).code, other.code);
});
