/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/** @module eWaste/test/eWasteInternalRouteRegistration @description Real nRouter preparation, registry refresh and controller dispatch regressions; no HTTP listener, native authorization or domain mutations. @layer test @owner eWaste
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const test = require("node:test"), assert = require("node:assert/strict");
const routes = require("../src/router/routers").eWaste;
const routerRoot = "../../../../../../nodics.foundation/modules/nRouter/src/service/";
const preparation = require(routerRoot + "router/defaultRouterService");
const operation = require(routerRoot + "router/defaultRouterOperationService");
const dispatch = require(routerRoot + "request/defaultRequestHandlerPipelineService");

function fixture(t, definitions = routes) {
  const keys = ["CONFIG", "NODICS", "SERVICE", "CONTROLLER"];
  const previous = Object.fromEntries(keys.map(key => [key, global[key]]));
  t.after(() => { for (const key of keys) {
    if (previous[key] === undefined) delete global[key]; else global[key] = previous[key];
  } });
  const registry = new Map(), bound = [], calls = [];
  global.CONFIG = { get: key => key === "servers" ? { options: { contextRoot: "nodics" } }
    : key === "cache" ? { cacheability: { logSkippedReason: false } } : undefined };
  global.NODICS = { addRouter: (name, value) => registry.set(name, value), getRouter: name => registry.get(name) };
  global.CONTROLLER = {
    DefaultEWasteDigitalSaleController: require("../src/controller/defaultEWasteDigitalSaleController"),
    DefaultEWasteDigitalListingController: require("../src/controller/defaultEWasteDigitalListingController"),
    DefaultEWasteDraftMediaRetentionController: require("../src/controller/defaultEWasteDraftMediaRetentionController"),
  };
  const observe = (owner, phase) => async input => { calls.push({ owner, phase, input }); return { owner, phase }; };
  global.SERVICE = {
    DefaultRouterOperationService: {},
    DefaultLoggerService: { isSensitiveRequest: () => true, hasPrivateCaptureProtection: () => true },
    DefaultEWasteDigitalSaleService: { invoke: (input, phase) => observe("sale", phase)(input) },
    DefaultEWasteDigitalListingService: { plan: observe("listing", "plan") },
    DefaultEWasteDraftMediaRetentionService: { run: observe("retention", "inspect") },
  };
  // Capture real prepared routes without binding sockets or replacing registry behavior.
  for (const verb of ["get", "post", "put", "delete", "patch", "head", "options"])
    SERVICE.DefaultRouterOperationService[verb] = (_router, definition) => bound.push(definition);
  for (const [groupName, group] of Object.entries(definitions)) for (const [routerName, routerDef] of Object.entries(group))
    if (routerDef?.method) preparation.prepareRouter({ groupName, routerName, routerDef, moduleName: "eWaste", urlPrefix: "eWaste", moduleRouter: {} });
  return { registry, bound, calls };
}

test("all internal owner routes retain unique identities, controllers and authority through real registry refresh", async t => {
  const f = fixture(t), authData = { tenant: "test", tokenType: "service" };
  const scenarios = [
    ["/internal/digital-sales/:phase", "ewaste_internaldigitalsale_internaldigitalsaleinvoke", "DefaultEWasteDigitalSaleController", "waste.asset.sale.transfer", "evidence", "sale"],
    ["/internal/digital-listings/:phase", "ewaste_internaldigitallisting_internaldigitallistinginvoke", "DefaultEWasteDigitalListingController", "waste.asset.marketplace.project", "plan", "listing"],
  ];
  for (const [key, identity, controller, permission, phase, owner] of scenarios) {
    const captured = f.bound.find(value => value.key === key);
    assert.equal(captured.routerName, identity);
    const result = await new Promise((resolve, reject) => {
      SERVICE.DefaultRequestHandlerService = { startRequestHandler(request, response, refreshed) {
        assert.equal(refreshed, captured);
        assert.equal(refreshed.controller, controller); assert.equal(refreshed.operation, "invoke");
        assert.equal(refreshed.permission, permission); assert.equal(refreshed.secured, true);
        assert.deepEqual(refreshed.authTokenTypes, ["service"]);
        assert.deepEqual(refreshed.accessGroups, ["serviceAccountUserGroup"]);
        assert.equal(refreshed.apiExposure, "wasteInternal");
        assert.deepEqual(refreshed.requestPrivacy, { sensitive: true });
        assert.deepEqual(refreshed.cache, { enabled: false });
        dispatch.handleRequest.call({ ...dispatch, LOG: { debug() {} } }, { ...request, router: refreshed }, response,
          { error: (_r, _s, error) => reject(error), nextSuccess: (_r, value) => resolve(value.success) });
      } };
      operation.bindOperation({ tenant: "test", authData, httpRequest: { params: { phase }, body: {} } }, {}, captured);
    });
    assert.deepEqual(result, { data: { owner, phase } });
    assert.equal(f.calls.at(-1).input.authData, authData);
  }
  assert.equal(f.calls.length, 2);
  assert.equal(f.bound.some(value => value.key.startsWith("/internal/order-reversals")), false);
});

test("reusing invoke across groups preserves isolated controllers and permissions", t => {
  const definitions = structuredClone(routes);
  for (const [group, name] of [["internalDigitalSale", "internalDigitalSaleInvoke"], ["internalDigitalListing", "internalDigitalListingInvoke"]]) {
    definitions[group].invoke = definitions[group][name]; delete definitions[group][name];
  }
  const f = fixture(t, definitions);
  const sale = f.bound.find(value => value.key === "/internal/digital-sales/:phase");
  const listing = f.bound.find(value => value.key === "/internal/digital-listings/:phase");
  assert.equal(sale.routerName, "ewaste_internaldigitalsale_invoke");
  assert.equal(listing.routerName, "ewaste_internaldigitallisting_invoke");
  assert.notEqual(sale.routerName, listing.routerName);
  assert.equal(sale.controller, "DefaultEWasteDigitalSaleController");
  assert.equal(f.registry.get(sale.routerName), sale);
  assert.equal(f.registry.get(sale.routerName).permission, "waste.asset.sale.transfer");
  assert.equal(f.registry.get(listing.routerName), listing);
  assert.equal(listing.controller, "DefaultEWasteDigitalListingController");
  assert.equal(listing.permission, "waste.asset.marketplace.project");
});

test("private retention inspection survives real route registration and dispatch with its original signed request", async t => {
  const f = fixture(t);
  const captured = f.bound.find(value => value.key === "/internal/draft-media/retention/inspect");
  assert.equal(captured.routerName, "ewaste_draftmediaretention_inspectdraftmediaretention");
  assert.equal(f.registry.get(captured.routerName), captured);
  assert.equal(captured.controller, "DefaultEWasteDraftMediaRetentionController");
  assert.equal(captured.operation, "inspect"); assert.equal(captured.permission, "waste.audit.read");
  assert.deepEqual(captured.authTokenTypes, ["service"]); assert.equal(captured.requestPrivacy.sensitive, true);
  assert.equal(captured.cache.enabled, false);
  const input = { tenant: "test", authData: { tenant: "test", tokenType: "service" }, router: captured,
    httpRequest: { body: { dryRun: true, limit: 1 } } };
  const result = await new Promise((resolve, reject) => dispatch.handleRequest.call({ ...dispatch, LOG: { debug() {} } }, input, {},
    { error: (_r, _s, error) => reject(error), nextSuccess: (_r, value) => resolve(value.success) }));
  assert.deepEqual(result, { data: { owner: "retention", phase: "inspect" } });
  assert.equal(f.calls[0].input, input);
});
