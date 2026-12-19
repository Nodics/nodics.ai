/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

const { applicationCode } = require("../utils/utils");
const crypto = require("node:crypto");
const { isDeepStrictEqual } = require("node:util");

/**
 * @module eWaste/service/defaultEWasteDraftMediaRetentionService
 * @description Inspects draft/rejected media retention through canonical Waste repositories.
 * @owner eWaste @layer service
 * @override Later modules may narrow eligibility, tune bounded reads and supply reviewed retention
 * durations. Preserve runtime authority, scope, reference protection and the unconditional execution block.
 * @sideEffects Only employee review may write a reversible submission fence. No asset deletion or scheduler creation.
 * @returns Read-only observations, policy blockers and an optional navigation cursor, never deletion authority.
 */
module.exports = {
  /** Returns effective owner defaults; missing policy never acquires implicit retention periods. */
  settings: function (tenant) {
    return CONFIG.get("eWaste", tenant)?.acceptanceReadiness?.draftMedia?.cleanup || {};
  },
  /** Throws a stable, content-free error through Waste's existing error boundary. */
  fail: function (suffix) {
    const code = "ERR_EWASTE_MEDIA_CLEANUP_" + suffix;
    return SERVICE.DefaultWastePersistenceService.fail(code, SERVICE.DefaultStatusService?.get?.(code)?.message || "Protected eWaste media inspection could not complete");
  },
  /** Validates bounded persisted identities without accepting database operators or storage paths. */
  identifier: function (value) {
    return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9_.:@|-]{0,254}$/.test(value);
  },
  /** Obtains the inspection clock; callers cannot advance time through HTTP or scheduled-job payloads. */
  now: function () { return new Date(); },
  /** Returns a request-local fingerprint for navigation and change detection, not authorization. */
  digest: function (value) {
    return crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex");
  },
  /**
   * Admits only the original router-verified runtime principal and literal audit grant.
   * @param {Object} request Original private nRouter request. No body field selects tenant, enterprise or owner.
   * @returns {Object} Signed authority; rejects before generated reads on mismatch or missing capture protection.
   */
  authorize: function (request) {
    const auth = request.authData || {}, security = SERVICE.DefaultSecuredRequestPipelineService;
    if (SERVICE.DefaultLoggerService?.hasPrivateCaptureProtection?.(request) !== true ||
        !SERVICE.DefaultServiceTokenService?.requireRuntimePrincipal ||
        SERVICE.DefaultServiceTokenService.requireRuntimePrincipal(request, "eWaste") !== auth ||
        auth.principalType !== "service" || auth.isSystem || !this.identifier(auth.serviceId) ||
        !this.identifier(auth.tenant) || !this.identifier(auth.entCode) || request.tenant !== auth.tenant ||
        [request.tenantCode, auth.tenantCode].some(value => value !== undefined && value !== auth.tenant) ||
        [request.enterpriseCode, request.entCode, auth.enterpriseCode, request.httpRequest?.headers?.["x-enterprise-code"]]
          .some(value => value !== undefined && value !== auth.entCode) ||
        !Array.isArray(auth.permissions) || !auth.permissions.includes("waste.audit.read") ||
        !security?.isPermissionGranted("waste.audit.read", security.getGrantedPermissions(request), {})) return this.fail("FORBIDDEN");
    return auth;
  },
  /** Validates pure navigation selectors. No explicit execution request is ever converted to a preview. */
  selectors: function (input, policy) {
    if (!input || typeof input !== "object" || Array.isArray(input) ||
        Object.keys(input).some(key => !["dryRun", "limit", "cursor", "detached"].includes(key))) return this.fail("INPUT");
    if (input.detached !== undefined && typeof input.detached !== "boolean") return this.fail("INPUT");
    if (input.dryRun === false) return this.fail("EXECUTION_BLOCKED");
    if (input.dryRun !== undefined && input.dryRun !== true) return this.fail("INPUT");
    const limit = input.limit === undefined ? policy.batchSize : input.limit;
    if (![policy.batchSize, policy.maximumBatchSize, policy.maximumCollectionPoints, policy.maximumEvidencePerSubmission]
      .every(value => Number.isSafeInteger(value) && value > 0 && value <= 500) ||
        policy.batchSize > policy.maximumBatchSize || !Number.isSafeInteger(limit) || limit < 1 || limit > policy.maximumBatchSize ||
        input.cursor !== undefined && (typeof input.cursor !== "string" || !input.cursor.length || input.cursor.length > 2048)) return this.fail("INPUT");
    return { limit, cursor: input.cursor };
  },
  /** Rechecks original authority and effective configuration across every asynchronous generated read. */
  unchanged: function (request, pin) {
    this.authorize(request);
    if (!isDeepStrictEqual(request.authData, pin.auth) || !isDeepStrictEqual(this.settings(pin.auth.tenant), pin.policy) ||
        !isDeepStrictEqual(request.httpRequest?.body || {}, pin.input) || applicationCode(CONFIG.get("eWaste", pin.auth.tenant)) !== pin.applicationCode)
      return this.fail("FORBIDDEN");
  },
  /**
   * Reads through the existing Waste generated-service adapter, retaining tenant isolation and skipping cache.
   * @param {Object} request Original admitted request.
   * @param {Object} pin Request-local authority/configuration pin.
   * @param {string} schema Server-owned Waste schema name.
   * @param {Object} query Server-compiled query, never HTTP input.
   * @param {number} limit Bounded page size.
   * @returns {Promise<Object>} Strictly acknowledged ordered rows and remaining count; rejects failed/truncated envelopes.
   */
  read: async function (request, pin, schema, query, limit) {
    this.unchanged(request, pin);
    const store = SERVICE.DefaultWastePersistenceService;
    let result;
    try { result = await store.page(schema, request, query, 1, limit, { code: 1 }); }
    catch (_) { return this.fail("UNAVAILABLE"); }
    this.unchanged(request, pin);
    if (!Array.isArray(result?.items) || !Number.isSafeInteger(result.total) || result.total < 0 ||
        result.items.length !== Math.min(result.total, limit) ||
        result.items.some((row, index, rows) => !this.identifier(row?.code) || index > 0 && rows[index - 1].code >= row.code))
      return this.fail("UNAVAILABLE");
    return { items: structuredClone(result.items), total: result.total };
  },
  /** Compiles business scope from the signed enterprise's canonical collection points before scanning submissions. */
  scope: async function (request, pin) {
    const points = await this.read(request, pin, "wasteCollectionPoint", {
      "operatorEnterpriseRef.code": pin.auth.entCode,
    }, pin.policy.maximumCollectionPoints);
    if (points.total > pin.policy.maximumCollectionPoints || points.items.some(point =>
      !SERVICE.DefaultWasteOperationalAccessService.operatedBy(point, pin.auth.entCode))) return this.fail("UNAVAILABLE");
    // A centre can be moved and restored between pages under the same code.
    if (points.items.some(point => !Number.isSafeInteger(point.revision) || point.revision < 0))
      return this.fail("UNAVAILABLE");
    return points.items.map(({ code, revision }) => ({ code, revision }));
  },
  /** Decodes a navigation-only cursor and binds it to freshly resolved scope, policy and principal. */
  continuation: function (cursor, scopeDigest) {
    if (cursor === undefined) return null;
    let value;
    try {
      value = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"));
      if (Buffer.from(JSON.stringify(value)).toString("base64url") !== cursor) return this.fail("INPUT");
    } catch (_) { return this.fail("INPUT"); }
    if (!value || Object.keys(value).sort().join() !== "afterCode,scopeDigest" ||
        value.scopeDigest !== scopeDigest || !this.identifier(value.afterCode)) return this.fail("INPUT");
    return value.afterCode;
  },
  /** Classifies persisted lifecycle, never treating an old approved/reviewing submission as an abandoned draft. */
  category: function (submission, mediaCode) {
    if (submission.submissionStatus === "APPROVED" || submission.metadata?.reviewDecision === "APPROVED" ||
        submission.metadata?.approvedBy || submission.metadata?.approvedEstimate || submission.metadata?.rewardSettlement ||
        submission.receiptRef)
      return "ACCEPTED_OR_PROMOTED_EVIDENCE";
    if (submission.submissionStatus === "REJECTED") return "REJECTED_SUBMISSION";
    if (["DRAFT", "MEDIA_STAGED", "METADATA_SUGGESTED", "AWAITING_SUBMITTER_CONFIRMATION"].includes(submission.submissionStatus)) {
      if (submission.metadata?.submittedAt || submission.metadata?.reviewDecision) return "WORKFLOW_EVIDENCE";
      return mediaCode === submission.metadata?.photo?.code ? "UNSUBMITTED_DRAFT_OBSERVATION" : "REPLACED_DRAFT_MEDIA";
    }
    return "WORKFLOW_EVIDENCE";
  },
  /** Require the old Media and evidence codes and a committed replacement revision. */
  replacedAt: function (submission, evidence) {
    const changes = submission.metadata?.replacedDraftPhotos;
    if (!Array.isArray(changes) || !submission.metadata?.photo?.code || !evidence.code ||
        evidence.metadata?.submissionCode !== submission.code || evidence.evidenceType !== "PHOTO" ||
        submission.evidenceRefs?.some(ref => ref.code === evidence.code) ||
        !Number.isSafeInteger(submission.revision)) return null;
    const matches = changes.filter(entry => entry?.evidenceCode === evidence.code);
    const [entry] = matches;
    if (matches.length !== 1 || entry.mediaCode !== evidence.mediaRef?.code ||
        !Number.isSafeInteger(entry.revision) || entry.revision < 1 || entry.revision > submission.revision ||
        typeof entry.replacedAt !== "string" || !Number.isFinite(Date.parse(entry.replacedAt)) ||
        new Date(entry.replacedAt).toISOString() !== entry.replacedAt) return null;
    return entry.replacedAt;
  },
  /**
   * Calculates policy age separately from cleanup eligibility. References and unknown Media proof always block cleanup.
   * @param {Object} submission Fresh scoped Waste submission.
   * @param {Object} evidence Persisted Waste evidence or current-photo observation.
   * @param {Object} policy Effective cleanup policy; null/invalid durations mean undecided.
   * @param {Date} now Owner clock for this inspection.
   * @param {boolean} complete Whether all related Waste evidence was observed.
   * @returns {Object} Allowlisted observation without bytes, paths, owner PII or a mutation command.
   */
  eligibility: function (submission, evidence, policy, now, complete = true) {
    const mediaCode = evidence.mediaRef?.code || submission.metadata?.photo?.code;
    const category = this.category(submission, mediaCode), reasons = [];
    const durationKey = { UNSUBMITTED_DRAFT_OBSERVATION: "abandonedDraftMs", REJECTED_SUBMISSION: "rejectedSubmissionMs", REPLACED_DRAFT_MEDIA: "replacedDraftMediaMs" }[category];
    const duration = policy.retention?.[durationKey];
    // Capture time, general edits and inferred ages never establish a replacement.
    const rawAnchor = category === "UNSUBMITTED_DRAFT_OBSERVATION" ? submission.updated :
      category === "REJECTED_SUBMISSION" ? submission.metadata?.reviewedAt :
      category === "REPLACED_DRAFT_MEDIA" && complete ? this.replacedAt(submission, evidence) : null;
    const anchor = rawAnchor instanceof Date ? rawAnchor.getTime() : typeof rawAnchor === "string" ? Date.parse(rawAnchor) : NaN;
    const configured = Number.isSafeInteger(duration) && duration > 0;
    const eligibleTime = configured && Number.isFinite(anchor) ? anchor + duration : NaN;
    const comparable = Number.isSafeInteger(eligibleTime) && Math.abs(eligibleTime) <= 8640000000000000 &&
      anchor <= now.getTime();
    const ageEligible = comparable && eligibleTime <= now.getTime();
    const reviewAfter = comparable ? new Date(eligibleTime).toISOString() : null;
    if (!durationKey) reasons.push("LIFECYCLE_PROTECTED");
    else if (!configured) reasons.push("RETENTION_POLICY_UNDECIDED");
    if (durationKey && (!Number.isFinite(anchor) || anchor > now.getTime())) reasons.push("RETENTION_ANCHOR_UNAVAILABLE");
    else if (configured && !ageEligible) reasons.push("RETENTION_NOT_ELAPSED");
    if (!complete) reasons.push("WASTE_EVIDENCE_INCOMPLETE");
    if (evidence.missingReplacementEvidence === true) reasons.push("REPLACEMENT_EVIDENCE_UNCONFIRMED");
    if (submission.legalHold === true || submission.metadata?.legalHold === true) reasons.push("SUBMISSION_HOLD");
    if (evidence.legalHold === true || evidence.metadata?.legalHold === true) reasons.push("EVIDENCE_HOLD");
    if (evidence.mediaRef?.code || submission.metadata?.photo?.code === mediaCode) reasons.push("WASTE_MEDIA_REFERENCE_PROTECTED");
    if (evidence.active === false || evidence.status && evidence.status !== "ACTIVE") reasons.push("HISTORICAL_EVIDENCE_PROTECTED");
    reasons.push("PERMANENT_PACK_ORIGIN_UNCONFIRMED_PROTECTED", "MEDIA_PROTECTION_UNCONFIRMED", "OWNER_CLEANUP_CONTRACT_UNQUALIFIED");
    return { submissionCode: submission.code, submissionRevision: submission.revision, mediaCode,
      evidenceCode: evidence.code || null, category, ageEligible, cleanupEligible: false, protected: true,
      originStatus: "UNCONFIRMED_PROTECTED", userCreatedDraftConfirmed: false, futurePolicyCandidate: false,
      eligibleAt: reviewAfter,
      review: { period: durationKey || null, after: reviewAfter, status: !durationKey ||
        reasons.includes("SUBMISSION_HOLD") || reasons.includes("EVIDENCE_HOLD") ? "PROTECTED" :
        !configured ? "PERIOD_REQUIRED" : !comparable || !complete ? "EVIDENCE_REQUIRED" :
        ageEligible ? "OWNER_REVIEW_DUE" : "RETAIN" },
      reasons };
  },
  /** Observes current and replaced photos, retaining evidence rows even when inactive or no longer in evidenceRefs. */
  inspectSubmission: async function (request, pin, submission, now) {
    const referenced = new Set((submission.evidenceRefs || []).map(ref => ref.code));
    const query = { $or: [{ "metadata.submissionCode": submission.code }, { code: { $in: [...referenced] } }] };
    const evidence = await this.read(request, pin, "wasteEvidence", query, pin.policy.maximumEvidencePerSubmission);
    if (evidence.items.some(row => !isDeepStrictEqual(row.ownerRef, submission.submitterRef) ||
        (row.metadata?.submissionCode !== undefined ? row.metadata.submissionCode !== submission.code : !referenced.has(row.code)) ||
        (row.mediaRef != null && (row.mediaRef.module !== "media" || row.mediaRef.schema !== "media" ||
          !this.identifier(row.mediaRef.code))))) return this.fail("UNAVAILABLE");
    const records = evidence.items.filter(row => row.mediaRef?.module === "media" && row.mediaRef?.schema === "media" && this.identifier(row.mediaRef.code));
    const photo = submission.metadata?.photo?.code;
    if (photo && !this.identifier(photo)) return this.fail("UNAVAILABLE");
    if (photo && !records.some(row => row.mediaRef.code === photo)) records.push({ mediaRef: { code: photo } });
    const seen = new Set(evidence.items.map(row => row.code));
    const history = submission.metadata?.replacedDraftPhotos ?? [];
    if (!Array.isArray(history) || history.length > pin.policy.maximumEvidencePerSubmission ||
        new Set(history.map(entry => entry?.evidenceCode)).size !== history.length) return this.fail("UNAVAILABLE");
    let complete = evidence.total === evidence.items.length && [...referenced].every(code => seen.has(code));
    for (const change of history) {
      if (!this.identifier(change?.evidenceCode) || !this.identifier(change.mediaCode) ||
          !Number.isSafeInteger(change.revision) || change.revision < 1 || change.revision > submission.revision)
        return this.fail("UNAVAILABLE");
      const match = evidence.items.find(item => item.code === change.evidenceCode);
      if (match && match.mediaRef?.code !== change.mediaCode) return this.fail("UNAVAILABLE");
      if (match) continue;
      // A detached replacement is visible only within its already scoped parent. No storage authority is inferred.
      complete = false;
      records.push({ code:change.evidenceCode, mediaRef:{ code:change.mediaCode }, missingReplacementEvidence:true });
    }
    const observations = records.map(row => this.eligibility(submission, row, pin.policy, now, complete));
    // Evidence has its own lifecycle and may change without advancing the submission revision.
    const fresh = await this.read(request, pin, "wasteEvidence", query, pin.policy.maximumEvidencePerSubmission);
    if (!isDeepStrictEqual(fresh, evidence)) return this.fail("UNAVAILABLE");
    return { observations, complete };
  },
  /** Check interrupted photo writes using only the original intake placement. A missing parent never grants disposal. */
  detachedEvidence: async function (request,pin,inventory,selectors,readiness) {
    const points = inventory.map(point => point.code);
    const scopeDigest = this.digest([pin.auth,pin.policy,pin.applicationCode,inventory,"detached"]);
    const after = this.continuation(selectors.cursor,scopeDigest);
    const query = { evidenceType:"PHOTO", "metadata.intake.applicationCode":pin.applicationCode,
      "metadata.intake.enterpriseCode":pin.auth.entCode, "metadata.intake.collectionPointCode":{$in:points},
      ...(after ? {code:{$gt:after}} : {}) };
    const page = await this.read(request,pin,"wasteEvidence",query,selectors.limit);
    const records = [];
    for (const item of page.items) {
      const source = item.metadata?.intake, code = item.metadata?.submissionCode;
      if (!source || source.applicationCode !== pin.applicationCode || source.enterpriseCode !== pin.auth.entCode ||
          !points.includes(source.collectionPointCode) || !this.identifier(code) || item.evidenceType !== "PHOTO" ||
          item.ownerRef?.module !== "profile" || item.ownerRef.schema !== "customer" || !this.identifier(item.ownerRef.code) ||
          item.mediaRef?.module !== "media" || item.mediaRef.schema !== "media" || !this.identifier(item.mediaRef.code) ||
          (after && item.code <= after)) return this.fail("UNAVAILABLE");
      const parent = await this.read(request,pin,"wasteSubmission",{code},2);
      if (parent.total !== 0) continue;
      const fresh = await this.read(request,pin,"wasteEvidence",{code:item.code},2);
      if (fresh.total !== 1 || !isDeepStrictEqual(fresh.items[0],item) ||
          (await this.read(request,pin,"wasteSubmission",{code},2)).total !== 0) return this.fail("UNAVAILABLE");
      records.push({ evidenceCode:item.code, category:"MISSING_PARENT", protected:true, cleanupEligible:false,
        review:item.legalHold || item.metadata.legalHold ? "PROTECTED" : "RECONCILE_SUBMISSION" });
    }
    if (!isDeepStrictEqual(inventory,await this.scope(request,pin))) return this.fail("FORBIDDEN");
    this.unchanged(request,pin);
    return { contractVersion:1,status:"READ_ONLY_BLOCKED",dryRun:true,readiness,coverage:"SCOPED_PHOTO_INTAKE",
      scanned:page.items.length,records,deleted:0,saved:0,nextCursor:page.total > page.items.length ?
        Buffer.from(JSON.stringify({afterCode:page.items.at(-1).code,scopeDigest})).toString("base64url") : null };
  },
  /** Review a single private customer photo. A Waste review never authorizes a Media purge. */
  review: async function(request) {
    const auth=structuredClone(request.authData), body=structuredClone(request.httpRequest?.body);
    const token=request.httpRequest?.headers?.authorization;
    const store=SERVICE.DefaultWastePersistenceService, security=SERVICE.DefaultSecuredRequestPipelineService;
    const pin=structuredClone(this.settings(request.tenant));
    const app=applicationCode(CONFIG.get("eWaste",request.tenant));
    const denied=()=>this.fail("FORBIDDEN");
    const check=()=>{
      SERVICE.DefaultLoggerService.assertSensitiveRequest(request);
      if (!auth || auth.principalType!=="human" || auth.isSystem || auth.runtimeScope || auth.tokenType!=="access" ||
          !auth.loginId || !auth.entCode || !auth.tenant || auth.tenant!==request.tenant ||
          !/^Bearer [^ ]+$/i.test(token || "") || token!==request.httpRequest.headers.authorization ||
          !isDeepStrictEqual(request.authData,auth) || !isDeepStrictEqual(body,request.httpRequest.body) ||
          !isDeepStrictEqual(this.settings(request.tenant),pin) || !app || app!==applicationCode(CONFIG.get("eWaste",request.tenant)) ||
          [request.enterpriseCode,auth.enterpriseCode,request.httpRequest.headers["x-enterprise-code"]]
            .some(v=>v!==undefined && v!==auth.entCode) ||
          !["waste.review.approve","waste.review.evidence.read"].every(p=>
            security.isPermissionGranted(p,security.getGrantedPermissions(request),{}))) denied();
    };
    check();
    if (!body || !["REVIEW","FENCE","CANCEL"].includes(body.action) ||
        Object.keys(body).sort().join()!==(body.action==="REVIEW"?"action,evidenceCode,submissionCode":"action,digest,evidenceCode,submissionCode") ||
        !this.identifier(body.submissionCode) || !this.identifier(body.evidenceCode)) return this.fail("INPUT");
    const load=async()=>{
      const submission=await store.one("wasteSubmission",request,body.submissionCode);
      const site=submission?.submittedFacts?.preferredCollectionPointCode;
      if (!this.identifier(site) || submission.active!==true || submission.sourceContext?.applicationCode!==app ||
          submission.sourceContext.enterpriseCode!==auth.entCode || !Number.isSafeInteger(submission.revision)) denied();
      const point=await store.one("wasteCollectionPoint",request,site);
      if (!Number.isSafeInteger(point?.revision) || !SERVICE.DefaultWasteOperationalAccessService.operatedBy(point,auth.entCode)) denied();
      check();
      return {submission,point};
    };
    const initial=structuredClone(await load()), {submission,point}=initial;
    const existing=submission.metadata?.photoRelease;
    const result=item=>({status:item.status,digest:item.digest,category:item.category,version:item.version,deletionAuthorized:false});
    if (existing?.status==="FENCED") {
      if (existing.evidenceCode!==body.evidenceCode || existing.digest!==body.digest || existing.employee!==auth.loginId) denied();
      if (body.action==="FENCE") return result(existing);
      if (body.action!=="CANCEL") denied();
      const receipt={...existing,status:"CANCELLED",cancelledAt:this.now().toISOString()};
      await store.update("wasteSubmission",request,submission,{metadata:{...submission.metadata,photoRelease:receipt}});
      return result(receipt);
    }
    if (body.action==="CANCEL") denied();
    const evidence=structuredClone(await store.one("wasteEvidence",request,body.evidenceCode));
    const mediaCode=evidence?.mediaRef?.code, intake=evidence?.metadata?.intake;
    const customer=submission.submitterRef;
    if (!this.identifier(mediaCode) || evidence.mediaRef.module!=="media" || evidence.mediaRef.schema!=="media" ||
        evidence.evidenceType!=="PHOTO" || evidence.active!==true || evidence.status!=="ACTIVE" ||
        evidence.publicSafe!==false || evidence.metadata.submissionCode!==submission.code ||
        !Number.isSafeInteger(evidence.revision) || !/^[a-f0-9]{64}$/.test(evidence.metadata.checksum) ||
        customer?.module!=="profile" || customer.schema!=="customer" || !this.identifier(customer.code) ||
        !isDeepStrictEqual(evidence.ownerRef,customer) || !isDeepStrictEqual(evidence.metadata.ownerRef,customer) ||
        intake?.collectionPointCode!==point.code || intake.applicationCode!==app || intake.enterpriseCode!==auth.entCode ||
        evidence.code!==SERVICE.DefaultWasteSubmissionOperationService.photoEvidenceCode(submission.code,mediaCode)) denied();
    const unique=async()=>{
      const page=await store.page("wasteEvidence",request,{"mediaRef.code":mediaCode},1,2,{code:1});
      if (page.total!==1 || page.items.length!==1 || !isDeepStrictEqual(page.items[0],evidence)) denied();
    };
    await unique();
    const observation=this.eligibility(submission,evidence,pin,this.now());
    if (observation.review.status!=="OWNER_REVIEW_DUE" ||
        (observation.category!=="REPLACED_DRAFT_MEDIA" && (submission.metadata.photo?.code!==mediaCode ||
          !submission.evidenceRefs?.some(ref=>ref.code===evidence.code && ref.schema==="wasteEvidence")))) denied();
    const input={mediaCode,ownerReference:customer.code,checksum:evidence.metadata.checksum};
    const media=SERVICE.DefaultMediaLifecycleCoordinationService;
    check();
    const decision=media && CONFIG.get("runtimeRole")?.publication==="STAGED"
      ? await media.customerReleaseDecision(request,input)
      : await SERVICE.DefaultEWasteExperienceService.remote(request,"media","wcms","/cleanup/customer/review","POST",input,token);
    if (decision?.status!=="REVIEWABLE" || decision.mediaCode!==mediaCode || decision.checksum!==input.checksum ||
        typeof decision.versioned!=="boolean" || !Number.isSafeInteger(decision.version) || decision.version<0 || decision.tenant!==auth.tenant ||
        decision.enterpriseCode!==auth.entCode || decision.deletionAuthorized!==false) denied();
    await unique();
    if (!isDeepStrictEqual(initial,await load())) denied();
    const subject={...decision,submissionCode:submission.code,revision:submission.revision,applicationCode:app,
      pointCode:point.code,pointRevision:point.revision,employee:auth.loginId,evidenceCode:evidence.code,
      evidenceRevision:evidence.revision,category:observation.category,eligibleAt:observation.eligibleAt};
    const digest=this.digest([subject,pin.retention]);
    if (body.action==="REVIEW") return result({...subject,digest});
    if (body.digest!==digest) denied();
    const receipt={...subject,status:"FENCED",digest,at:this.now().toISOString()};
    const history=submission.metadata.photoReleaseHistory || [];
    if (!Array.isArray(history) || existing && (existing.status!=="CANCELLED" || history.length>=pin.maximumEvidencePerSubmission)) denied();
    await store.update("wasteSubmission",request,submission,{metadata:{...submission.metadata,photoRelease:receipt,
      photoReleaseHistory:existing?[...history,existing]:history}});
    return result(receipt);
  },
  /** Keep scheduled inspection read-only even when private staff review is available. */
  readiness: function (tenant) {
    const policy = this.settings(tenant);
    const missingRetentionPeriods = ["abandonedDraftMs", "rejectedSubmissionMs", "replacedDraftMediaMs"].filter(key =>
      !Number.isSafeInteger(policy.retention?.[key]) || policy.retention[key] <= 0);
    const retentionPolicyConfigured = missingRetentionPeriods.length === 0;
    return { ownerInspectionCapabilityAvailable: true, employeeReviewFenceAvailable: true, ownerCleanupCapabilityAvailable: false,
      inspectionEnabled: policy.enabled === true, dryRunOnly: true,
      executionEnabled: false, deletionEnabled: false, executionSupported: false,
      configuredExecutionRequested: policy.executionEnabled === true || policy.deletionEnabled === true,
      retentionPolicyConfigured, missingRetentionPeriods, retentionApprovalStatus: "NOT_ESTABLISHED",
      schedulerActivationStatus: "UNKNOWN_NOT_PROVISIONED_BY_EWASTE",
      permanentDemoDataPolicy: "PRESERVE_OWNER_DATA_PACKS_UNCONDITIONALLY",
      packProvenanceStatus: "UNAVAILABLE_THROUGH_SCOPED_WASTE_CONTRACT",
      blockers: [...(!retentionPolicyConfigured ? ["RETENTION_POLICY_UNDECIDED"] : []),
        "RETENTION_APPROVAL_NOT_ESTABLISHED", "PERMANENT_PACK_PROVENANCE_UNCONFIRMED",
        "SCHEDULER_ACTIVATION_UNCONFIRMED", "OWNER_CLEANUP_CONTRACT_UNQUALIFIED",
        "HISTORICAL_REPLACEMENT_TIMES_UNCONFIRMED", "UNLINKED_UPLOAD_DISCOVERY_UNAVAILABLE"] };
  },
  /**
   * Executes one bounded read-only inspection suitable for the existing Cron internal HTTP handler.
   * @param {Object} request Private router request with optional body {dryRun:true, limit, cursor}.
   * @returns {Promise<Object>} Fresh observations and a resumable navigation cursor. Retries repeat reads only.
   * @throws Rejects explicit execution, stale authority, invalid selectors, failed reads or changed scope.
   */
  run: async function (request) {
    const auth = this.authorize(request), policy = structuredClone(this.settings(auth.tenant));
    if (Object.keys(request.httpRequest?.query || {}).length || Object.keys(request.query || {}).length) return this.fail("INPUT");
    const input = structuredClone(request.httpRequest?.body || {}), selectors = this.selectors(input, policy);
    const code = applicationCode(CONFIG.get("eWaste", auth.tenant));
    if (!this.identifier(code)) return this.fail("INPUT");
    const pin = { auth: structuredClone(auth), policy, input, applicationCode: code };
    const readiness = this.readiness(auth.tenant);
    if (policy.enabled !== true) return { contractVersion: 1, status: "DISABLED", dryRun: true, readiness, records: [], scanned: 0, nextCursor: null, deleted: 0, saved: 0 };
    const now = this.now();
    if (!(now instanceof Date) || !Number.isFinite(now.getTime())) return this.fail("UNAVAILABLE");
    const inventory = await this.scope(request, pin);
    if (input.detached) return this.detachedEvidence(request,pin,inventory,selectors,readiness);
    const points = inventory.map(point => point.code);
    const scopeDigest = this.digest({ tenant: auth.tenant, enterprise: auth.entCode, serviceId: auth.serviceId, applicationCode: code, inventory, policy });
    const afterCode = this.continuation(selectors.cursor, scopeDigest);
    const query = { $and: [{ "sourceContext.applicationCode": code },
      SERVICE.DefaultWasteOperationalAccessService.pointQuery(points), ...(afterCode ? [{ code: { $gt: afterCode } }] : [])] };
    const page = await this.read(request, pin, "wasteSubmission", query, selectors.limit);
    const records = [];
    let incompleteSubmissionCount = 0;
    for (const submission of page.items) {
      if (submission.sourceContext?.applicationCode !== code ||
          !points.includes(SERVICE.DefaultWasteOperationalAccessService.pointCode(submission)) ||
          submission.submitterRef?.module !== "profile" || submission.submitterRef?.schema !== "customer" || !this.identifier(submission.submitterRef?.code) ||
          !Number.isSafeInteger(submission.revision) || submission.revision < 0 || afterCode && submission.code <= afterCode ||
          !Array.isArray(submission.evidenceRefs || []) || (submission.evidenceRefs || []).some(ref =>
            ref.module !== "wasteSubmission" || ref.schema !== "wasteEvidence" || !this.identifier(ref.code))) return this.fail("UNAVAILABLE");
      const inspection = await this.inspectSubmission(request, pin, submission, now);
      if (!inspection.complete) incompleteSubmissionCount++;
      records.push(...inspection.observations);
      const fresh = await this.read(request, pin, "wasteSubmission", { $and: [query, { code: submission.code }] }, 2);
      if (fresh.total !== 1 || !isDeepStrictEqual(fresh.items[0], submission)) return this.fail("UNAVAILABLE");
    }
    // A moved collection point cannot leave an apparently successful report under an obsolete enterprise scope.
    if (!isDeepStrictEqual(inventory, await this.scope(request, pin))) return this.fail("FORBIDDEN");
    this.unchanged(request, pin);
    return { contractVersion: 1, status: "READ_ONLY_BLOCKED", dryRun: true, inspectedAt: now.toISOString(), readiness,
      coverage: "APPLICATION_SUBMISSIONS_AT_ENTERPRISE_COLLECTION_POINTS", scanned: page.items.length, incompleteSubmissionCount, records, deleted: 0, saved: 0,
      nextCursor: page.total > page.items.length ? Buffer.from(JSON.stringify({ afterCode: page.items.at(-1).code, scopeDigest })).toString("base64url") : null };
  },
};
