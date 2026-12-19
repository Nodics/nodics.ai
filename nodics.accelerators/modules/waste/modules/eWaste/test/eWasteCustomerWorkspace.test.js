/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module eWaste/test/eWasteCustomerWorkspace @description Verifies customer scope, pagination, effective facts, safe projections and later-layer policy. @owner eWaste @layer test
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const workspace = require("../src/service/defaultEWasteCustomerWorkspaceService");
const listing = require("../src/service/defaultEWasteListingService");
const defaults = require("../config/properties").eWaste;
const persistence = require("../../../../../../nodics.waste/modules/wasteCore/src/service/defaultWastePersistenceService");
const certificate = require("../../../../../../nodics.waste/modules/wasteCore/src/service/defaultWasteCertificateBundleComponentService");
const descriptor = require("../../../../../../nodics.waste/modules/wasteMaterial/src/service/defaultWasteItemDescriptorService");
const materialDefaults = require("../../../../../../nodics.waste/modules/wasteMaterial/config/properties").wasteMaterial;
let records, calls, policy;
const request = (query = {}) => ({ tenant: "runtime-a", authData: { tenant: "runtime-a", principalType: "customer", loginId: "owner@example.test", code: "owner" }, query });
const row = (code, status = "SUBMITTED", owner = "owner") => ({ code, revision: 2, active: true, submissionStatus: status, submitterRef: { module: "profile", schema: "customer", code: owner }, submittedFacts: { name: code, categoryCode: "DEVICE" }, metadata: { submittedAt: "2026-09-10T10:00:00.000Z", privateReviewNotes: "PRIVATE", origin: { channel: "TELEGRAM", chatId: "PRIVATE" } }, updated: code });
const asset = (code, status = "OWNED", owner = "owner") => ({ code, revision: 3, active: true, assetStatus: status, ownerRef: { module: "profile", schema: "customer", code: owner }, sourceSubmissionCode: "SUB", metadata: { facts: { name: "Reviewed asset", categoryCode: "DEVICE" }, privateReviewNotes: "PRIVATE", illustrativeCarbonUnits: 0, openingReward: 0 } });
const get = (object, path) => path.split(".").reduce((value, key) => value?.[key], object);
function matches(record, query) {
 return Object.entries(query).every(([key, condition]) => {
  if (key === "$and") return condition.every(value => matches(record, value));
  if (key === "$or") return condition.some(value => matches(record, value));
  const value = get(record, key);
  if (condition === null) return value == null;
  if (typeof condition !== "object") return value === condition;
  return Object.entries(condition).every(([operator, expected]) => {
   if (operator === "$in") return expected.includes(value);
   if (operator === "$nin") return !expected.includes(value);
   if (operator === "$ne") return value !== expected;
   if (operator === "$exists") return (value !== undefined) === expected;
   if (operator === "$regex") return new RegExp(expected, condition.$options || "").test(value || "");
   if (operator === "$options") return true;
   if (operator === "$gte") return value >= expected;
   if (operator === "$lt") return value < expected;
   throw Error("Unsupported fixture operator " + operator);
  });
 });
}
beforeEach(() => {
  global.UTILS = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");
 records = { wasteSubmission: [], wasteAsset: [], wasteCollectionPoint: [] }; calls = [];
 policy = structuredClone(defaults);
 global.ENUMS = { WasteAssetStatus: Object.fromEntries(["OWNED", "SOLD", "GIFTED"].map(key => [key, { key }])) };
 global.CONFIG = { get: key => key === 'identityGovernance' ? require('../../../../../../nodics.foundation/modules/nAuth/config/properties').identityGovernance : key === "eWaste" ? policy : key === "wasteMaterial" ? materialDefaults : undefined };
 global.SERVICE = {
  DefaultWasteSubmissionOperationService: require("../../../../../../nodics.waste/modules/wasteSubmission/src/service/defaultWasteSubmissionOperationService"),
  DefaultIdentityGovernanceService: require('../../../../../../nodics.foundation/modules/nAuth/src/service/identity/defaultIdentityGovernanceService'),
  DefaultWastePersistenceService: { ...persistence, repository: schema => ({ get: async input => {
   calls.push({ schema, ...input });
   const rows = (records[schema] || []).filter(value => matches(value, input.query));
   const start = ((input.searchOptions.pageNumber || 1) - 1) * input.searchOptions.pageSize;
   return { code: "SUC_FIND_00000", count: rows.length, result: rows.slice(start, start + input.searchOptions.pageSize) };
  } }) },
  DefaultWasteItemDescriptorService: { ...descriptor, catalogue: async () => ({ categories: [{ code: "DEVICE", name: { en: "Devices" } }], items: [], families: [], materials: [] }) },
  DefaultWasteCertificateBundleComponentService: certificate,
  DefaultEWasteListingService: listing,
 };
});
afterEach(() => { delete global.UTILS; delete global.CONFIG; delete global.SERVICE; delete global.ENUMS; });
test("owner scope and paging precede limits and preserve exact counts beyond 100", async () => {
 records.wasteSubmission = [...Array.from({length: 200}, (_, i) => row("foreign-" + i, "APPROVED", "other")), ...Array.from({length: 125}, (_, i) => row("mine-" + i))];
 const result = await workspace.search(request({ page: "11" }));
 assert.equal(result.total, 125); assert.equal(result.items.length, 5); assert.equal(result.statuses.find(s => s.code === "PENDING").count, 125);
 assert(calls.every(call => call.tenant === "runtime-a"));
 assert(result.items.every(item => item.code.startsWith("mine-")));
 assert(!JSON.stringify(result).includes("PRIVATE"));
});
test("review states never become drafts and filters follow reviewed whole-facts precedence", async () => {
 const reviewed = row("reviewed", "APPROVED"); reviewed.metadata.reviewedFacts = { name: "Corrected display", categoryCode: "REVIEWED" };
 records.wasteSubmission = [row("reviewing", "UNDER_REVIEW"), row("changes", "CHANGES_REQUESTED"), row("draft", "DRAFT"), reviewed];
 assert.equal((await workspace.search(request({view:"drafts"}))).total, 1);
 assert.equal((await workspace.search(request({status:"PENDING"}))).total, 2);
 assert.equal((await workspace.search(request({q:"Corrected"}))).total, 1);
 assert.equal((await workspace.search(request({categoryCode:"DEVICE",status:"APPROVED"}))).total, 0);
 assert.equal((await workspace.search(request({q:"reviewed",status:"APPROVED"}))).total, 1); // stable code remains searchable
 assert.equal((await workspace.search(request({q:".*"}))).total, 0);
});
test("detail is independent of list pages and never exposes another owner's related asset", async () => {
 records.wasteSubmission = [row("SUB", "APPROVED"), row("OTHER", "APPROVED", "other")];
 records.wasteAsset = [asset("ASSET", "OWNED", "other")];
 const detail = await workspace.detail({...request(), code:"SUB"});
 assert.equal(detail.item.code,"SUB"); assert.equal(detail.relatedAsset,null);
 assert(!JSON.stringify(detail).includes("PRIVATE"));
 await assert.rejects(workspace.detail({...request(), code:"OTHER"}), {code:"ERR_WASTE_RECORD_NOT_FOUND"});
 await assert.rejects(workspace.detail({...request(), code:"ABSENT"}), {code:"ERR_WASTE_RECORD_NOT_FOUND"});
 records.wasteAsset[0].ownerRef.code = "owner";
 assert.equal((await workspace.detail({...request(), code:"SUB"})).relatedAsset.code,"ASSET");
});
test("uses current Digital admission and the Waste certificate owner for actionable rows", async () => {
 const owned = asset("OWNED"), giftable = asset("GIFTABLE", "GIFTED"), locked = asset("LOCKED");
 locked.metadata.pendingTransferCode = "PENDING";
 const historical = asset("HISTORICAL", "LISTING_REQUESTED"), published = asset("PUBLISHED", "LISTED");
 historical.metadata.listingIdempotencyKey = "same-command";
 historical.metadata.listingRewardPrice = 12;
 published.metadata.marketProductCode = "PRODUCT";
 records.wasteAsset = [owned, giftable, locked, historical, published, asset("OTHER", "OWNED", "other")];
 const original = { ...request({ view: "assets" }), authorization: "Bearer original-customer" };
 const ownerRef = owned.ownerRef;
 let context = { contractVersion: 1, ownerRef, listings: { state: "AVAILABLE", items: [{ code: "context", revision: 3 }] } };
 const remoteCalls = [];
 SERVICE.DefaultEWasteMarketplaceService = { customerRemote: async (...args) => { remoteCalls.push(args); return context; } };
 const result = await workspace.search(original);
 assert.deepEqual(remoteCalls, [[original, "digitalCore", "/bundles/composition-context", "POST", {}, { secureTransport: { required: true } }]]);
 assert.deepEqual(Object.fromEntries(result.items.map(item => [item.code, item.actions.map(action => action.code)])), {
  OWNED: ["LIST", "GIFT"], GIFTABLE: ["LIST", "GIFT"], LOCKED: [], HISTORICAL: [], PUBLISHED: ["OPEN_LISTING"],
 });
 const item = result.items.find(value => value.code === "OWNED");
 assert.equal(item.ownership.originalReward, 0);
 assert.equal(item.ownership.illustrativeCarbonUnits, 0);
 for (const state of ["DISABLED", "UNAVAILABLE", "AVAILABLE"]) {
  context = { ...context, listings: { state, items: [] } };
  assert.deepEqual((await workspace.detail({ ...original, code: "OWNED" })).item.actions.map(action => action.code), ["GIFT"]);
 }
 context = { ...context, ownerRef: { ...ownerRef, code: "other" } };
 assert.deepEqual((await workspace.detail({ ...original, code: "OWNED" })).item.actions, []);
 SERVICE.DefaultEWasteMarketplaceService.customerRemote = async () => { throw new Error("Owner unavailable"); };
 assert.deepEqual((await workspace.detail({ ...original, code: "OWNED" })).item.actions, []);
});
test("malformed query operators, owner overrides, invalid dates and excessive pages fail closed", async () => {
 for (const query of [{owner:"other"},{view:"wasteSubmission"},{q:{$ne:null}},{page:"1e2"},{limit:1000},{page:0},{sort:"arbitrary"},{dateFrom:"2026-02-30"},{dateFrom:"2026-09-10",dateTo:"2026-09-01"}]) await assert.rejects(workspace.search(request(query)), {code:"ERR_EWASTE_CUSTOMER_QUERY"});
 await assert.rejects(workspace.search({...request(),authData:{principalType:"employee",loginId:"staff"}}),{code:"ERR_WASTE_CUSTOMER_REQUIRED"});
});
test("later-layer labels and page defaults apply without changing owner scope", async () => {
 policy.customerWorkspace.defaultPageSize=2; policy.customerWorkspace.statuses.drafts[0].label="Saved progress";
 records.wasteSubmission = [row("1","DRAFT"),row("2","DRAFT"),row("3","DRAFT")];
 const result=await workspace.search(request({view:"drafts"}));
 assert.equal(result.items.length,2); assert.equal(result.statuses[0].label,"Saved progress");
});
test("unfinished submissions are partitioned before search, counts and pagination", async () => {
 const unfinished = ["DRAFT", "MEDIA_STAGED", "METADATA_SUGGESTED", "AWAITING_SUBMITTER_CONFIRMATION"];
 const lifecycle = SERVICE.DefaultWasteSubmissionOperationService;
 const persisted = require("../../../../../../nodics.waste/modules/wasteSubmission/src/schemas/schemas").wasteSubmission.wasteSubmission.definition.submissionStatus.enum;
 assert.deepEqual(persisted.filter(submissionStatus => lifecycle.editable({ submissionStatus })), unfinished);
 assert.deepEqual(lifecycle.editableStatuses(), unfinished);
 records.wasteSubmission = [
  ...Array.from({length: 17}, (_, i) => row("draft-" + i, unfinished[i % unfinished.length])),
  row("foreign-draft", "DRAFT", "other"), row("pending"), row("approved", "APPROVED"), row("rejected", "REJECTED"),
 ];
 const main = await workspace.search(request());
 assert.equal(main.total, 3); assert(main.items.every(item => !unfinished.includes(item.status.code)));
 assert.equal(main.statuses.find(item => item.code === "ALL").count, 3);
 assert(!main.statuses.some(item => item.code === "DRAFT"));
 const drafts = await workspace.search(request({view:"drafts", page:2}));
 assert.equal(drafts.total,17); assert.equal(drafts.items.length,5);
 assert(drafts.items.every(item => item.resource === "submissions" && item.actions[0].code === "CONTINUE"));
 assert.equal(drafts.statuses.find(item => item.code === "ALL").count,17);
 assert.equal((await workspace.search(request({view:"drafts",status:"DRAFT"}))).total,5);
 assert.equal((await workspace.search(request({q:"draft"}))).total,0);
 assert.equal((await workspace.search(request({view:"drafts",q:"approved"}))).total,0);
 await assert.rejects(workspace.search(request({status:"DRAFT"})),{code:"ERR_EWASTE_CUSTOMER_QUERY"});
 assert.equal((await workspace.detail({...request(),code:"draft-0"})).item.actions[0].code,"CONTINUE");
});
test("final evidence guidance preserves the recorded flag without inviting another submission", () => {
 const record=row("final","APPROVED");
 const result=SERVICE.DefaultWasteItemDescriptorService.describe(record,{});
 assert.equal(result.evidenceReview.manualApprovalRequired,true);
 assert(!result.evidenceReview.customerMessage.includes("continue submitting"));
 assert(SERVICE.DefaultWasteItemDescriptorService.describe(row("draft","DRAFT"),{}).evidenceReview.customerMessage.includes("continue submitting"));
});

test("customer assessment pagination remains behind current asset ownership", async () => {
 records.wasteAsset.push(asset('OWNED'), asset('FOREIGN', 'OWNED', 'another'));
 const seen=[];
 SERVICE.DefaultWasteImpactAssessmentService={historyForAsset: async (req, record)=>{seen.push({page:req.query.page, code:record.code});return {page:Number(req.query.page),items:[]};}};
 const result=await workspace.detail({...request({view:'assets',assessmentPage:'2'}),code:'OWNED'});
 assert.equal(result.impactHistory.page,2);
 await assert.rejects(workspace.detail({...request({view:'assets',assessmentPage:'2'}),code:'FOREIGN'}),{code:'ERR_WASTE_RECORD_NOT_FOUND'});
 for(const query of [{view:'assets',assessmentPage:'0'},{view:'assets',assessmentPage:'abc'},{view:'submissions',assessmentPage:'2'},{view:'assets',provider:'other'}])await assert.rejects(workspace.detail({...request(query),code:'OWNED'}));
 assert.deepEqual(seen,[{page:'2',code:'OWNED'}]);
});

test("workspace validates returned owner, entered tenant and related submission identity before disclosure", async () => {
 const store = SERVICE.DefaultWastePersistenceService, selected = request(), original = row("original");
 store.page = async () => ({ items: [row("foreign", "SUBMITTED", "other")], total: 1 });
 await assert.rejects(workspace.search(selected), /not found/i);
 const detail = { ...selected, code: original.code };
 store.list = async () => [{ ...original, code: "unrelated" }];
 await assert.rejects(workspace.detail(detail), /not found/i);
 store.list = async () => [{ ...original, tenant: "other" }];
 await assert.rejects(workspace.detail(detail), /not found/i);
 store.list = async () => { detail.authData.code = "other"; return [original]; };
 await assert.rejects(workspace.detail(detail), /not found/i);
});

test("unresolved authored Product hints never open a different listing or grant a listing action", async () => {
 const record=asset("MINE","LISTED");
 record.metadata.commerceProductRef={code:"unverified"};
 records.wasteAsset=[record];
 const input=request({view:"assets"});
 const actions=async()=> (await workspace.search(input)).items[0].actions;
 assert.deepEqual(await actions(),[]);
 SERVICE.DefaultEWasteCatalogueService={listedProducts:async(_,selected)=>new Map(selected.map(row=>[row.code,"CURRENT"]))};
 const selected=await actions();
 assert.deepEqual(selected.map(row=>[row.code,row.targetCode]),[["OPEN_LISTING","CURRENT"]]);
 SERVICE.DefaultEWasteCatalogueService.listedProducts=async()=>{throw Error("unavailable");};
 assert.deepEqual(await actions(),[]);
});
