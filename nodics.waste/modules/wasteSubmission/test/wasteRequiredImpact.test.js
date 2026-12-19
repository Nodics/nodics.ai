/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/**
 * @module wasteSubmission/test/wasteRequiredImpact
 * @description Proves required assessment enforcement at persistence and confirmation boundaries.
 * @layer test
 * @owner wasteSubmission
 * @override Extend the wasteSubmission test fixtures and expectations when this owner contract changes.
 */
const {test,beforeEach}=require("node:test");
const assert=require("node:assert/strict");
const operation=require("../src/service/defaultWasteSubmissionOperationService");
let required, result, writes, confirmed, current, scoped;
const valid=()=>({metadata:{environmentalAssessment:{status:"ESTIMATED",methodology:{isMock:false},indicators:[{key:"recyclingInputMass",status:"ESTIMATED",value:".5"}]}}});
beforeEach(()=>{
 required=true;result=valid();writes=0;confirmed=0;
 current={code:"D",revision:3,submissionStatus:"METADATA_SUGGESTED",submittedFacts:{},evidenceRefs:[{code:"PHOTO"}],metadata:{}};
 global.CONFIG={get:()=>({requireEnvironmentalAssessment:required})};
 global.SERVICE={DefaultWastePersistenceService:{revision:(record,revision)=>assert.equal(record.revision,revision),fail:(code,message)=>{throw Object.assign(Error(message),{code})},one:async()=>({status:"ACTIVE"}),update:async(_s,_r,old,patch)=>{writes++;return {...old,...patch}}},
 DefaultWasteImpactCalculationService:{calculate:async()=>result},
 DefaultWasteSubmissionLifecycleService:{confirmFacts:()=>{confirmed++;return {submissionStatus:"SUBMITTED"}}}};
 scoped={...operation,read:async()=>current,validateFacts:async()=>({facts:{},item:{impactProfileCode:"P"}})};
});
test("required assessment rejects missing, failed, illustrative and empty results before writing",async()=>{
 for(const env of [undefined,{status:"FAILED"},{status:"ILLUSTRATIVE"},{status:"ESTIMATED",methodology:{isMock:true},indicators:[]},{status:"ESTIMATED",methodology:{isMock:false},indicators:[]}]) {
  result={metadata:{environmentalAssessment:env}};
  await assert.rejects(scoped.estimate({expectedRevision:3}),{code:"ERR_WASTE_IMPACT_INPUT_INVALID"});
 }
 assert.equal(writes,0);
});
test("confirmation cannot bypass a required assessment for single items or bundles",async()=>{
 for(const submissionUnit of [undefined,"BUNDLE"]) {
  current.submittedFacts={submissionUnit};
  await assert.rejects(scoped.confirm({expectedRevision:3,confirmed:true}),{code:"ERR_WASTE_IMPACT_INPUT_INVALID"});
 }
 assert.equal(confirmed,0);assert.equal(writes,0);
 current.metadata.estimate=valid();
 await scoped.confirm({expectedRevision:3,confirmed:true});
 assert.equal(confirmed,1);
});
test("successful assessment clears pending marker; domains may retain optional policy",async()=>{
 current.metadata.estimatePending=true;
 const saved=await scoped.estimate({expectedRevision:3});
 assert.equal(saved.metadata.estimatePending,false);
 assert.equal(saved.metadata.estimate,result);
 required=false;
 current.metadata.estimate=null;
 await scoped.confirm({expectedRevision:3,confirmed:true});
 assert.equal(confirmed,1);
});
test("idempotent confirmation replay does not require a new assessment",async()=>{
 current.submissionStatus="SUBMITTED";current.metadata.confirmationKey="same";
 assert.equal(await scoped.confirm({idempotencyKey:"same"}),current);
 assert.equal(writes,0);
});

test("a dedicated tenant can require an assessment and cannot weaken a mandatory domain", async () => {
 for (const domain of [false, true]) {
  CONFIG.get = (_, tenant) => ({requireEnvironmentalAssessment: tenant === "dedicated" ? !domain : domain});
  await assert.rejects(scoped.confirm({tenant:"dedicated",expectedRevision:3,confirmed:true}), {code:"ERR_WASTE_IMPACT_INPUT_INVALID"});
 }
 assert.equal(confirmed,0);assert.equal(writes,0);
});

test("a new assessment invalidates the old draft reward while retaining the original receipt", async () => {
  const receipt = { code: "previous" };
  current.metadata = { estimatedReward: { rewardAmount: "5" }, estimatedRewardAssessmentRef: receipt,
    confirmationRevision: 3, evidenceReview: { manualApprovalRequired: true } };
  const saved = await scoped.estimate({ expectedRevision: 3 });
  assert.equal(saved.metadata.estimatedReward, null);
  assert.equal(saved.metadata.estimatedRewardAssessmentRef, null);
  assert.equal(saved.metadata.confirmationRevision, null);
  assert.equal(saved.metadata.evidenceReview.manualApprovalRequired, true);
  assert.equal(current.metadata.estimatedRewardAssessmentRef, receipt);
  assert.equal(writes, 1);
});

test("ordinary intake cannot authorize specialist handling or use an inactive centre or taxonomy", async () => {
  const draft = { submittedFacts: { name: "Example", itemTypeCode: "item", categoryCode: "category",
    preferredCollectionPointCode: "point", quantity: 1 } };
  const point = { code: "point", active: true, operatingStatus: "ACTIVE", publicVisibility: "PUBLIC" };
  const category = { code: "category", status: "ACTIVE" };
  const item = { code: "item", categoryCode: "category", status: "ACTIVE" };
  SERVICE.DefaultWastePersistenceService.one = async schema =>
    ({ wasteItemType: item, wasteCategory: category, wasteCollectionPoint: point })[schema];
  const validate = () => operation.validateFacts({}, draft);
  const denied = { code: "ERR_WASTE_COLLECTION_NOT_ACCEPTED" };
  assert.equal((await validate()).centre, point);
  category.hazardFlags = ["SPECIALIST_REVIEW"];
  await assert.rejects(validate(), denied);
  point.metadata = { acceptedCategoryCodes: ["category"] };
  await assert.rejects(validate(), denied);
  category.hazardFlags = {};
  await assert.rejects(validate(), denied);
  category.hazardFlags = [];
  category.metadata = { specialistOnly: true };
  await assert.rejects(validate(), denied);
  category.metadata = {};
  for (const value of [[], "category", null]) {
    point.metadata.acceptedCategoryCodes = value;
    await assert.rejects(validate(), denied);
  }
  point.metadata.acceptedCategoryCodes = ["category"];
  await validate();
  point.active = false;
  await assert.rejects(validate(), { code: "ERR_WASTE_COLLECTION_UNAVAILABLE" });
  point.active = true;
  for (const row of [category, item]) {
    row.active = false;
    await assert.rejects(validate(), { code: "ERR_WASTE_TAXONOMY_INVALID" });
    row.active = true;
  }
  assert.equal(writes, 0);
});

test("a customer draft preserves the original Enterprise without adopting a later actor or payload", () => {
  const input = { tenant: "a", applicationCode: "shop", authData: { principalType: "customer", tenant: "a", entCode: "original" },
    payload: { enterpriseCode: "another" } };
  const sourceContext = scoped.submissionSource(input);
  assert.deepEqual(sourceContext, { applicationCode: "shop", enterpriseCode: "original" });
  assert.deepEqual(scoped.submissionSource(input, { sourceContext: { applicationCode: "shop" } }), { applicationCode: "shop" });
  assert.throws(() => scoped.submissionSource({ ...input, authData: { ...input.authData, entCode: "another" } }, { sourceContext }));
  assert.throws(() => scoped.submissionSource({ ...input, tenant: "other" }));
});
test("photo replacement is committed only on the exact draft update and repeated attachment keeps its date", async () => {
  const original = "first";
  const code = "source";
  const owner = { code: "customer", module: "profile", schema: "customer" };
  const draft = { code, submitterRef: owner, revision: 3, submissionStatus: "MEDIA_STAGED",
    submittedFacts: { preferredCollectionPointCode: "point" }, metadata: { photo: { code: original } },
    evidenceRefs: [{ module: "wasteSubmission", schema: "wasteEvidence", code: scoped.photoEvidenceCode(code, original) }] };
  const service = { ...scoped, read: async () => draft };
  const input = { expectedRevision: 3, mediaDescriptor: { code: "second", mimeType: "image/jpeg" } };
  const next = await service.attachEvidence(input);
  const changes = next.metadata.replacedDraftPhotos;
  assert.equal(changes.length, 1);
  assert.equal(changes[0].mediaCode, original);
  assert.equal(changes[0].revision, 4);
  assert.equal(changes[0].evidenceCode, draft.evidenceRefs[0].code);
  assert.equal(draft.metadata.replacedDraftPhotos, undefined);
  const repeated = await service.attachEvidence.call({ ...service, read: async () => ({ ...next, revision: 4 }) },
    { ...input, expectedRevision: 4 });
  assert.deepEqual(repeated.metadata.replacedDraftPhotos, changes);
});
