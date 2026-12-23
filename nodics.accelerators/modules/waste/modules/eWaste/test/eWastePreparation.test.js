/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module eWaste/test/eWastePreparation @description Proves preparation failure/cancellation precedes persistence, and successful/replayed/replaced photos preserve ownership. @owner eWaste @layer test
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const preparation = require("../src/service/defaultEWasteSubmissionPreparationService");
const operation = require("../../../../../../nodics.waste/modules/wasteSubmission/src/service/defaultWasteSubmissionOperationService");
const analyzer = require("../../../../../../nodics.waste/modules/wasteSubmission/src/service/defaultWasteMetadataAnalysisService");
const persistence = require("../../../../../../nodics.waste/modules/wasteCore/src/service/defaultWastePersistenceService");
const descriptor = require("../../../../../../nodics.waste/modules/wasteMaterial/src/service/defaultWasteItemDescriptorService");
let records, writes, mediaCalls, inspect, cancelled;
const request = (extra = {}) => ({ tenant: "runtime", authorization: "Bearer shopper", authData: { tenant: "runtime", entCode: "shop", tokenType: "access", principalType: "customer", loginId: "owner@example.test", code: "owner" },
  idempotencyKey: "preparation-one", payload: { photo: { mimeType: "image/png", contentBase64: Buffer.from("test-photo").toString("base64") }, collectionPointCode: "CENTRE" },
  isCancelled: () => cancelled, ...extra });
const analysis = () => ({ proposal: { name: "My phone", itemTypeCode: "PHONE", categoryCode: "ELECTRONICS", quantity: 1, materials: [] },
  recognition: { assessment: "SUPPORTED" }, evidenceReview: { manualApprovalRequired: true }, provider: "provider", confidence: "0.8" });
beforeEach(() => {
  records = new Map(); writes = []; mediaCalls = 0; cancelled = false; inspect = async () => analysis();
  global.CONFIG = { get: key => key === "eWaste" ? { preparation: { maximumPhotoBytes: 1024 }, applicationCode: "example" } :
    key === "wasteSubmission" ? { metadataSuggestion: { manualReviewFallback: true, fallbackItemTypeCode: "UNKNOWN_ELECTRONIC_ITEM", allowedFamilyCodes: ["ELECTRONICS"] } } :
    key === "wasteMaterial" ? { descriptor: { maximumMaterials: 24, maximumWeightKg: 10000, maximumDimensionCm: 10000 } } : {} };
  global.SERVICE = {
    DefaultWastePersistenceService: { ...persistence,
      one: async (schema, req, code) => records.get(schema + ":" + code) || ({
        wasteItemType: code === "UNKNOWN_ELECTRONIC_ITEM" ? { code: "UNKNOWN_ELECTRONIC_ITEM", categoryCode: "ELECTRONICS", status: "ACTIVE", allowedConditionGrades: ["UNKNOWN"] } : { code: "PHONE", categoryCode: "ELECTRONICS", status: "ACTIVE" },
        wasteCategory: { code: "ELECTRONICS", status: "ACTIVE", familyCode: "ELECTRONICS" },
        wasteCollectionPoint: { code: "CENTRE", operatingStatus: "ACTIVE", publicVisibility: "PUBLIC" },
      })[schema],
      create: async (schema, req, record) => {
        if (schema === "wasteSubmission") record = { ...record, revision: 1 };
        writes.push(schema); records.set(schema + ":" + record.code, JSON.parse(JSON.stringify(record))); return record; },
      update: async (schema, req, old, patch) => { const record = { ...old, ...patch, revision: old.revision + 1 }; writes.push(schema); records.set(schema + ":" + record.code, JSON.parse(JSON.stringify(record))); return record; },
    },
    DefaultWasteSubmissionOperationService: operation,
    DefaultWasteMetadataAnalysisService: { ...analyzer, inspect: (...args) => inspect(...args) },
    DefaultWasteItemDescriptorService: descriptor,
    DefaultEWasteExperienceService: { unwrap: value => value, targetAuthority: (connection, tenant) => {
      assert.equal(connection, "wcms"); assert.equal(tenant, "runtime");
      return { publication: "STAGED" };
    } },
    DefaultModuleService: { invokeModule: async options => {
      assert.deepEqual(options.targetAuthority, { publication: "STAGED" });
      assert.deepEqual(options.secureTransport, { required: true });
      assert.equal(options.tenant, "runtime");
      assert.equal(options.requestBody.owner, undefined);
      assert.equal(options.apiName, "/submission/photos/encoded");
      assert.equal(options.header.Authorization, "Bearer shopper");
      assert.ok(["shop", "first"].includes(options.header["X-Enterprise-Code"]));
      mediaCalls++; return { code: "PHOTO", ownerReference: "owner", mimeType: "image/png",
        checksum: require("node:crypto").createHash("sha256").update(Buffer.from(options.requestBody.contentBase64, "base64")).digest("hex") }; } },
  };
});
afterEach(() => { delete global.CONFIG; delete global.SERVICE; });
test("failed analysis and cancelled preparations create no Media, Waste or suggestion records", async () => {
  inspect = async () => { throw Object.assign(Error("Unclear photo"), { code: "ERR_WASTE_RECOGNITION_INVALID" }); };
  await assert.rejects(preparation.prepare(request()), { code: "ERR_WASTE_RECOGNITION_INVALID" });
  inspect = async () => { cancelled = true; return analysis(); };
  await assert.rejects(preparation.prepare(request()));
  assert.equal(mediaCalls, 0); assert.deepEqual(writes, []);
});
test("successful analysis precedes every write and replay returns one prepared record", async () => {
  inspect = async () => { assert.equal(mediaCalls, 0); assert.deepEqual(writes, []); return analysis(); };
  const first = await preparation.prepare(request());
  assert.equal(first.submissionStatus, "METADATA_SUGGESTED");
  assert.equal(first.submittedFacts.name, "My phone");
  assert.equal(first.metadata.suggestion.recognition.evidenceRef.code, "PHOTO");
  assert.equal(first.metadata.evidenceReview.flaggedEvidenceRef.code, "PHOTO");
  assert.deepEqual(writes, ["wasteEvidence", "wasteMetadataSuggestion", "wasteSubmission"]);
  assert.equal((await preparation.prepare(request())).code, first.code);
  assert.equal(mediaCalls, 1); assert.equal(writes.length, 3);
});
test("recognition provider unavailability saves the photo for manual review fallback", async () => {
  inspect = async () => { throw Object.assign(Error("Photo recognition is unavailable"), { code: "ERR_WASTE_RECOGNITION_UNAVAILABLE" }); };
  const prepared = await preparation.prepare(request());
  assert.equal(prepared.submissionStatus, "METADATA_SUGGESTED");
  assert.equal(prepared.submittedFacts.itemTypeCode, "UNKNOWN_ELECTRONIC_ITEM");
  assert.equal(prepared.metadata.manualReviewRequired, true);
  assert.equal(prepared.metadata.suggestion.provider, null);
  assert.equal(prepared.metadata.suggestion.recognition.analysisStatus, "UNAVAILABLE");
  assert.equal(prepared.metadata.suggestion.recognition.evidenceRef.code, "PHOTO");
  assert.equal(prepared.metadata.evidenceReview.manualApprovalRequired, true);
  assert.deepEqual(writes, ["wasteEvidence", "wasteMetadataSuggestion", "wasteSubmission"]);
  assert.equal(mediaCalls, 1);
});
test("an adopted photo opt-out keeps Media and manual review without running recognition", async () => {
  const journey = require("../src/service/defaultEWasteJourneyService");
  const provider = require("../../../../../../nodics.waste/modules/wasteSubmission/src/service/defaultWastePhotoMetadataProviderService");
  const get = CONFIG.get;
  CONFIG.get = key => key === "wasteSubmission" ? { metadataSuggestion: { ...get(key).metadataSuggestion, enabled: true } } : get(key);
  SERVICE.DefaultWastePhotoMetadataProviderService = { ...provider, invoke: () => assert.fail("Photo opt-out cannot reach the provider") };
  SERVICE.DefaultEWasteJourneyService = { ...journey, readPolicy: async original => {
    assert.equal(original.tenant, "runtime");
    return { tenant: "runtime", code: "example", active: true, photoMetadataSuggestionEnabled: false };
  } };
  inspect = (...args) => analyzer.inspect(...args);
  const submission = await preparation.prepare(request());
  assert.equal(submission.metadata.manualReviewRequired, true);
  assert.equal(submission.metadata.suggestion.recognition.analysisStatus, "UNAVAILABLE");
  assert.equal(submission.metadata.suggestion.recognition.evidenceRef.code, "PHOTO");
  assert.deepEqual(writes, ["wasteEvidence", "wasteMetadataSuggestion", "wasteSubmission"]);
  assert.equal(mediaCalls, 1);
});
test("the authenticated tenant upload bound applies before recognition and Media transport", async () => {
  const get = CONFIG.get;
  CONFIG.get = (key, tenant) => key === "eWaste" && tenant === "runtime"
    ? { ...get(key), preparation: { maximumPhotoBytes: 1 } } : get(key, tenant);
  inspect = async () => assert.fail("Oversized dedicated-tenant photo reached recognition");
  await assert.rejects(preparation.prepare(request()), { code: "ERR_WASTE_EVIDENCE_INVALID" });
  assert.equal(mediaCalls, 0);
  assert.deepEqual(writes, []);
});
test("invalid input and rejected collection eligibility leave no records", async () => {
  await assert.rejects(preparation.prepare(request({ payload: { photo: { mimeType: "image/png", contentBase64: "invalid" } } })));
  SERVICE.DefaultWasteSubmissionOperationService = { ...operation, validateFacts: async () => { throw Error("Centre does not accept the item"); } };
  await assert.rejects(preparation.prepare(request()));
  assert.equal(mediaCalls, 0); assert.deepEqual(writes, []);
});
test("failed replacement preserves the previously saved photo and facts", async () => {
  const existing = await preparation.prepare(request());
  const before = structuredClone(records.get("wasteSubmission:" + existing.code));
  inspect = async () => { throw Error("Unclear new photo"); };
  await assert.rejects(preparation.prepare(request({ code: existing.code, expectedRevision: existing.revision, idempotencyKey: "replacement-one" })));
  assert.deepEqual(records.get("wasteSubmission:" + existing.code), before);
  assert.equal(mediaCalls, 1);
});
test("foreign owners and finalized submissions cannot replace prepared evidence", async () => {
  const existing = await preparation.prepare(request());
  await assert.rejects(preparation.prepare(request({ code: existing.code, idempotencyKey: "replacement-one", expectedRevision: existing.revision, authData: { principalType: "customer", loginId: "other@example.test", code: "other" } })), { code: "ERR_WASTE_RECORD_NOT_FOUND" });
  records.get("wasteSubmission:" + existing.code).submissionStatus = "SUBMITTED";
  await assert.rejects(preparation.prepare(request({ code: existing.code, idempotencyKey: "replacement-one", expectedRevision: existing.revision })), { code: "ERR_WASTE_SUBMISSION_IMMUTABLE" });
  assert.equal(mediaCalls, 1);
});

test("only a current estimated assessment may supplement the refreshed environmental result", async () => {
  const experience = require("../src/service/defaultEWasteExperienceService");
  const previous = { estimatedReward: { rewardAmount: "25" }, estimatedRewardAssessmentRef: { code: "old" } };
  const draft = { code: "draft", revision: 4, submittedFacts: { name: "Item" },
    metadata: { ...previous, ...operation.invalidateDraftEstimate(), estimate: { code: "impact" } } };
  SERVICE.DefaultWasteSubmissionOperationService = { ...operation, estimate: async () => structuredClone(draft) };
  let changes = 0;
  SERVICE.DefaultWastePersistenceService.update = async (_schema, _request, current, patch) => {
    changes++;
    return { ...current, ...patch };
  };
  const match = { code: "assessment", assessmentType: "ESTIMATED", submissionCode: draft.code,
    sourceRevision: 4, rewardAmount: "7", policyCode: "owner", policyVersion: 2 };
  for (const result of [null, { ...match, sourceRevision: 3 }, { ...match, assessmentType: "CONFIRMED" },
    { ...match, submissionCode: "other" }, { ...match, tenantCode: "foreign" }, { ...match, active: false },
    { ...match, policyVersion: undefined }, new Error("No effective policy")]) {
    SERVICE.DefaultEWasteRewardAssessmentOperationService = { assessEstimated: async () => {
      if (result instanceof Error) throw result;
      return result;
    } };
    const current = await experience.estimate(request());
    assert.equal(current.rewardAssessmentStatus, "UNAVAILABLE");
    assert.equal(current.metadata.estimate.code, "impact");
    assert.equal(current.metadata.estimatedReward, null);
    assert.equal(current.metadata.estimatedRewardAssessmentRef, null);
  }
  assert.equal(changes, 0);
  SERVICE.DefaultEWasteRewardAssessmentOperationService = { assessEstimated: async () => match };
  const saved = await experience.estimate(request());
  assert.equal(saved.metadata.estimatedReward.advisory, true);
  assert.equal(saved.metadata.estimatedReward.sourceRevision, 4);
  assert.equal(saved.metadata.estimatedReward.rewardAmount, "7");
  assert.equal(saved.metadata.estimatedRewardAssessmentRef.code, "assessment");
  assert.equal(changes, 1);
});

test("a prepared replacement records the displaced photo with its committed revision", async () => {
  const first = await preparation.prepare(request());
  const invoke = SERVICE.DefaultModuleService.invokeModule;
  SERVICE.DefaultModuleService.invokeModule = async options => ({ ...await invoke(options), code: "PHOTO2" });
  const replace = request({ code: first.code, expectedRevision: first.revision, idempotencyKey: "replacement-two" });
  const second = await preparation.prepare(replace);
  assert.notEqual(second.metadataSuggestionRefs[0].code, first.metadataSuggestionRefs[0].code);
  assert.equal(records.get("wasteMetadataSuggestion:" + second.metadataSuggestionRefs[0].code).metadata.photoCode, "PHOTO2");
  const history = second.metadata.replacedDraftPhotos;
  assert.equal(history.length, 1);
  assert.equal(history[0].mediaCode, "PHOTO");
  assert.equal(history[0].revision, second.revision);
  assert.equal(new Date(history[0].replacedAt).toISOString(), history[0].replacedAt);
  assert.deepEqual(records.get("wasteSubmission:" + first.code).metadata.replacedDraftPhotos, history);
});

test("changing Enterprise cannot replay a preparation for the same customer and command", async () => {
  const authData = { ...request().authData, entCode: "first" };
  const first = await preparation.prepare(request({ authData }));
  assert.equal(first.sourceContext.enterpriseCode, "first");
  const count = writes.length;
  const changed = request({ authData: { ...authData, entCode: "second" } });
  await assert.rejects(preparation.prepare(changed), { code: "ERR_WASTE_RECORD_NOT_FOUND" });
  await assert.rejects(operation.read({ ...changed, code: first.code }), { code: "ERR_WASTE_RECORD_NOT_FOUND" });
  assert.equal(writes.length, count);
  assert.equal(mediaCalls, 1);
});

test("a preparation key cannot change centre or replace its original photo", async () => {
  const first = await preparation.prepare(request());
  const moved = request();
  moved.payload.collectionPointCode = "OTHER";
  await assert.rejects(preparation.prepare(moved), { code: "ERR_WASTE_INPUT_INVALID" });
  const changed = request({ code: first.code, expectedRevision: first.revision });
  changed.payload.photo.contentBase64 = Buffer.from("changed").toString("base64");
  await assert.rejects(preparation.prepare(changed), { code: "ERR_WASTE_INPUT_INVALID" });
  assert.equal(mediaCalls, 1);
});

test("only Media confirmation of the analyzed bytes can create Waste evidence", async () => {
  const invoke = SERVICE.DefaultModuleService.invokeModule;
  for (const change of [{ checksum: "wrong" }, { ownerReference: "other" }, { mimeType: "image/jpeg" },
    { tenant: "other" }, { checksumAlgorithm: "unknown" }]) {
    SERVICE.DefaultModuleService.invokeModule = async input => ({ ...await invoke(input), ...change });
    await assert.rejects(preparation.prepare(request()), { code: "ERR_WASTE_EVIDENCE_INVALID" });
  }
  for (const cancel of [false, true]) {
    const current = request();
    SERVICE.DefaultModuleService.invokeModule = async input => {
      if (cancel) cancelled = true;
      else current.authData.code = "changed";
      return invoke(input);
    };
    await assert.rejects(preparation.prepare(current), { code: "ERR_WASTE_INPUT_INVALID" });
  }
  assert.deepEqual(writes, []);
  cancelled = false;
  SERVICE.DefaultModuleService.invokeModule = async input => ({ ...await invoke(input), checksumAlgorithm: "sha512",
    checksum: require("node:crypto").createHash("sha512").update("test-photo").digest("hex") });
  await preparation.prepare(request());
  assert.equal(writes.length, 3);
});

test("interrupted preparation checks both saved children before attaching either", async () => {
  const store = SERVICE.DefaultWastePersistenceService, create = store.create;
  store.create = async (...args) => {
    if (args[0] === "wasteSubmission") throw Error("interrupted");
    return create(...args);
  };
  await assert.rejects(preparation.prepare(request()), /interrupted/);
  store.create = create;
  const [evidence, suggestion] = [...records.values()];
  evidence.metadata.checksum = "wrong";
  await assert.rejects(preparation.prepare(request()), { code: "ERR_WASTE_EVIDENCE_INVALID" });
  evidence.metadata.checksum = preparation.photo(request()).checksum;
  suggestion.metadata.photoCode = "foreign";
  await assert.rejects(preparation.prepare(request()), { code: "ERR_WASTE_EVIDENCE_INVALID" });
  suggestion.metadata.photoCode = "PHOTO";
  await preparation.prepare(request());
  assert.deepEqual(writes, ["wasteEvidence", "wasteMetadataSuggestion", "wasteSubmission"]);
});

test("missing shopper credential cannot become a runtime upload", async () => {
  await assert.rejects(preparation.prepare(request({ authorization: undefined })));
  assert.equal(mediaCalls, 0);
});
