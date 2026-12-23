/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

const { confirmedModuleResponsePayload } = require("../../../../../../../nodics.foundation/modules/nService/src/utils/utils");
const { applicationCode } = require("../utils/utils");
const reviewDiagnostics = require("../utils/reviewDiagnostics");

/** @module eWaste/service/defaultEWasteExperienceService @description Composes authenticated customer journeys through Waste, Profile, Media, Loyalty and Commerce authorities. @layer service @owner eWaste @override Project modules supply policy and presentation deltas through CONFIG. */
/** Media owns inspection of the submitted photo reference. */
const mediaLookup = require("../utils/utils").wastePhotoReference();

/** Merchant integration preserves Commerce ownership. */
module.exports = {
  /** Discards only a legacy draft with no saved photo, analysis or item text. */
  discardEmptyDraft: function (request) {
    return SERVICE.DefaultWasteSubmissionOperationService.discardEmptyDraft(request);
  },
  /** Defers durable submission creation until image analysis succeeds. */
  prepareSubmission: async function (request) {
    const draft = await SERVICE.DefaultEWasteSubmissionPreparationService.prepare(request);
    if (!["METADATA_SUGGESTED", "AWAITING_SUBMITTER_CONFIRMATION"].includes(draft.submissionStatus)) return draft;
    return this.estimate({ ...request, code: draft.code, expectedRevision: draft.revision });
  },
  /** Reads a paginated customer collection through the owner-scoped workspace. */
  accountItems: function (request) {
    return SERVICE.DefaultEWasteCustomerWorkspaceService.search(request);
  },
  /** Reads an independently addressable, authorized customer item. */
  accountItem: function (request) {
    return SERVICE.DefaultEWasteCustomerWorkspaceService.detail(request);
  },
  /** Delegates manual purchase review to the Order owner. */
  requestOrderReview: function (request) {
    return SERVICE.DefaultEWasteMarketplaceService.requestOrderReview(request);
  },
  /** Delegates manual purchase review to the Order owner. */
  orderReviews: function (request) {
    return SERVICE.DefaultEWasteMarketplaceService.orderReviews(request);
  },
  /** Delegates the customer merchant operation to Commerce. */
  claimCoupon: function (request) {
    return SERVICE.DefaultEWasteMarketplaceService.claimCoupon(request);
  },
  /** Delegates the customer merchant operation to Commerce. */
  couponMerchants: function (request) {
    return SERVICE.DefaultEWasteMarketplaceService.couponMerchants(request);
  },
  /** Returns private Customer/Enterprise auction history from Bidding without converting identity. */
  bids: function (request) {
    return SERVICE.DefaultEWasteMarketplaceService.bids(request);
  },

  /** Returns effective application configuration. */
  settings: function (tenant) {
    return CONFIG.get("eWaste", tenant) || {};
  },
  /** Returns the Waste persistence boundary. */
  store: function () {
    return SERVICE.DefaultWastePersistenceService;
  },
  /** Unwraps standard transport envelopes without changing record values. */
  unwrap: function (value) {
    const payload = confirmedModuleResponsePayload(value, 5);
    if (payload === undefined) this.store().fail("ERR_WASTE_EVIDENCE_INVALID", "Owner response was not acknowledged");
    return payload;
  },
  /** Selects the configured publication context without granting authority from a physical runtime label. */
  targetAuthority: function (connectionName, tenant) {
    const target = this.settings(tenant).targetAuthorities?.[connectionName];
    const publication = { engagement: "OPERATIONAL", commerce: "OPERATIONAL", commerceStaged: "STAGED", wcms: "STAGED" }[connectionName];
    if (publication && (target?.publication !== publication || Object.entries(target).some(([key, value]) =>
        !["publication", "server", "environment"].includes(key) || typeof value !== "string" ||
        !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(value))))
      this.store().fail("ERR_WASTE_EVIDENCE_INVALID", "Owner publication target is unavailable");
    return target === undefined ? undefined : structuredClone(target);
  },
  /** Invokes a named owning API; a trusted explicit bearer preserves caller-owned Profile reads. */
  remote: async function (
    request,
    moduleName,
    connectionName,
    apiName,
    methodName,
    body,
    authorization,
    { authorityName = connectionName, secureTransport, params } = {},
  ) {
    const enterpriseCode = request.authData?.enterpriseCode || request.authData?.entCode;
    if ([request.authData?.enterpriseCode, request.authData?.entCode].some(value => value !== undefined && value !== enterpriseCode))
      this.store().fail("ERR_WASTE_EVIDENCE_INVALID", "Enterprise context is inconsistent");
    const result = await SERVICE.DefaultModuleService.invokeModule({
      requireInternalAuth: !authorization,
      local: false,
      targetAuthority: this.targetAuthority(authorityName, request.tenant),
      moduleName: moduleName,
      connectionName: connectionName,
      apiName: apiName,
      ...(params ? { params } : {}),
      methodName: methodName,
      tenant: request.tenant,
      request: { tenant: request.tenant },
      requestBody: body || {},
      header: {
        ...(authorization ? { Authorization: authorization } : {}),
        ...(enterpriseCode ? { "X-Enterprise-Code": enterpriseCode } : {}),
        "Idempotency-Key": request.idempotencyKey,
        "X-Correlation-Id": request.correlationId || request.idempotencyKey,
      },
      timeoutMs: 15000,
      maxAttempts: 1,
      secureTransport: secureTransport ?? { required: true },
      followRedirects: false,
    });
    return this.unwrap(result);
  },
  /** Returns public taxonomy, Location-enriched centres and application presentation. */
  publicJourney: function (policy = SERVICE.DefaultEWasteJourneyService.settings()) {
    const { reviewAssignment, arrivalRadiusOverrideMetres, ...publicSettings } = policy;
    return publicSettings;
  },
  /** Reads presentation from the selected Sample pack and honors later application overrides. */
  presentation: function (settings) {
    const configured = settings.presentation || {};
    const pack = settings.application?.projectModuleName;
    const source = pack && SERVICE.DefaultDataReleaseService?.activeContentPackSampleSource?.(
      pack, "eWasteExperiencePresentation");
    if (!source) return configured;
    const resolved = { ...source, ...configured };
    if (source.walletLabels && configured.walletLabels)
      resolved.walletLabels = { ...source.walletLabels, ...configured.walletLabels };
    return resolved;
  },
  /** Projects domain collections and configured presentation without private review routing. */
  experience: async function (request, policy) {
    const context = this.store().context(request);
    const [categories, itemTypes, centres, journey] = await Promise.all([
      this.store().list("wasteCategory", request, { status: "ACTIVE" }, 100),
      this.store().list("wasteItemType", request, { status: "ACTIVE" }, 500),
      SERVICE.DefaultWasteCollectionCentreService.search(
        Object.assign(context, {
          payload: {
            filters: { active: true, operatingStatus: "ACTIVE", publicVisibility: "PUBLIC" },
            pageSize: 100,
          },
        }),
      ),
      policy ?? SERVICE.DefaultEWasteJourneyService.settingsFor(request),
    ]);
    const settings = this.settings(request.tenant);
    return {
      application: { ...settings.application, enabled: true },
      presentation: this.presentation(settings),
      journey: this.publicJourney(journey),
      categories: categories,
      itemTypes: itemTypes,
      centres: centres.records,
      unavailableSources: centres.unavailableSources,
    };
  },
  /** Resolves the canonical Profile code from the authenticated login, since access tokens may omit business codes. */
  resolveCustomer: async function (request) {
    const auth = request.authData;
    if (!auth || auth.principalType !== "customer" || !auth.loginId)
      return request;
    if (typeof request.tenant !== "string" || !request.tenant ||
        [request.tenantCode, auth.tenant, auth.tenantCode].some(value => value !== undefined && value !== request.tenant))
      this.store().fail("ERR_WASTE_CUSTOMER_REQUIRED", "Customer tenant is inconsistent");
    if (typeof request.authorization !== "string" || !/^Bearer\s+\S+$/i.test(request.authorization))
      this.store().fail("ERR_WASTE_CUSTOMER_REQUIRED", "Customer bearer authorization is required");
    const response = await this.remote(
      request,
      "profile",
      "profile",
      "/customer",
      "POST",
      {
        query: { loginId: auth.loginId },
        options: { recursive: false },
        searchOptions: { pageSize: 2 },
      },
      request.authorization,
    );
    const customer = Array.isArray(response) ? response.length === 1 && response[0] : response;
    if (!customer || typeof customer.code !== "string" || !customer.code.trim() || customer.loginId !== auth.loginId || customer.active === false ||
        (customer.tenant !== undefined && customer.tenant !== request.tenant))
      this.store().fail(
        "ERR_WASTE_CUSTOMER_REQUIRED",
        "Customer identity is unavailable",
      );
    request.authData = Object.assign({}, auth, { code: customer.code });
    return request;
  },
  /** Returns only the authenticated customer's persisted records. */
  account: async function (request) {
    const owner = this.store().customer(request);
    const [submissions, assets, events] = await Promise.all([
      this.store().list(
        "wasteSubmission",
        request,
        { "submitterRef.code": owner.code },
        100,
      ),
      this.store().list(
        "wasteAsset",
        request,
        { "ownerRef.code": owner.code },
        100,
      ),
      this.store().list(
        "wasteAssetOwnershipEvent",
        request,
        {
          $or: [
            { "fromOwnerRef.code": owner.code },
            { "toOwnerRef.code": owner.code },
          ],
        },
        100,
      ),
    ]);
    return {
      customer: { code: owner.code, loginId: request.authData.loginId },
      submissions: submissions,
      assets: assets,
      events: events,
    };
  },
  /** Finds the authenticated customer's saved application journey without relying on browser storage; filtering precedes bounded pagination. */
  resumeJourney: async function (request) {
    const workspace = SERVICE.DefaultEWasteCustomerWorkspaceService, verify = workspace.customerRead(request);
    const page = Number(request.query?.page ?? 1);
    if (!Number.isSafeInteger(page) || page < 1 || page > 10000)
      this.store().fail("ERR_WASTE_INPUT_INVALID", "Choose a valid saved-journey page");
    const application = applicationCode(this.settings(request.tenant));
    const scope = { ...workspace.scope(request, "submissions"), active: true, "sourceContext.applicationCode": application };
    const read = async (statuses, pageNumber, size) => {
      const result = await this.store().page("wasteSubmission", request, { ...scope, submissionStatus: { $in: statuses } },
        pageNumber, size, { updated: -1, code: 1 });
      verify();
      for (const record of result.items) {
        verify(record, "submissions", { active: true });
        if (record.sourceContext?.applicationCode !== application || !statuses.includes(record.submissionStatus))
          this.store().fail("ERR_WASTE_RECORD_NOT_FOUND", "The requested record was not found");
      }
      return result;
    };
    const drafts = await read(SERVICE.DefaultWasteSubmissionOperationService.editableStatuses(), page, 10);
    const summary = record => ({ code: record.code, name: record.submittedFacts?.name || "Your recycling item", status: record.submissionStatus, updated: record.updated });
    let latestSubmission = null;
    if (drafts.total === 0) {
      const recent = await read(["SUBMITTED", "UNDER_REVIEW", "CHANGES_REQUESTED", "APPROVED", "REJECTED"], 1, 1);
      if (recent.items[0]) latestSubmission = summary(recent.items[0]);
    }
    verify();
    return { drafts: { items: drafts.items.map(summary), total: drafts.total, page, pageSize: 10 }, latestSubmission };
  },
  /** Returns the owner's real wallet, balances and ledger history. */
  wallet: async function (request) {
    const owner = this.store().customer(request);
    const auth = request.authData;
    if (auth?.principalType !== "customer" || auth.tenant !== request.tenant ||
        !auth.entCode || typeof request.authorization !== "string" || !/^Bearer \S+$/i.test(request.authorization))
      this.store().fail("ERR_WASTE_CUSTOMER_REQUIRED", "Customer wallet authorization is required");
    const result = await this.remote(request, "loyaltyApi", "loyalty", "/participant/wallet",
      "GET", undefined, request.authorization);
    if (result?.owner?.ownerType !== "CUSTOMER" || result.owner.ownerCode !== owner.code ||
        (result.wallet !== null && (result.wallet?.ownerCode !== owner.code || result.wallet.ownerType !== "CUSTOMER")))
      this.store().fail("ERR_WASTE_EVIDENCE_INVALID", "Wallet owner mismatch");
    return { wallet: result.wallet, balances: result.balances, entries: result.entries };
  },
  /** Creates a customer-scoped draft. */
  createDraft: function (request) {
    request.applicationCode = applicationCode(this.settings(request.tenant));
    return SERVICE.DefaultWasteSubmissionOperationService.createDraft(request);
  },
  /** Reads a customer-scoped draft. */
  readDraft: function (request) {
    return SERVICE.DefaultWasteSubmissionOperationService.read(request);
  },
  /** Updates editable facts using the reviewed revision. */
  /** Applies the current persisted recognition proposal; request bodies cannot supply classification. */
  applyAnalysis: function (request) {
    return SERVICE.DefaultWasteSubmissionOperationService.applyAnalysis(request);
  },
  /** Delegates draft edits to Waste-owned authorization, revision and persistence rules. */
  updateDraft: function (request) {
    return SERVICE.DefaultWasteSubmissionOperationService.updateDraft(request);
  },
  /** Verifies the Media owner before linking photo evidence. */
  attachPhoto: async function (request) {
    const owner = this.store().customer(request);
    await SERVICE.DefaultWasteSubmissionOperationService.read(request);
    const code = request.payload.mediaCode;
    if (typeof code !== "string" || code.length > 200)
      this.store().fail(
        "ERR_WASTE_EVIDENCE_INVALID",
        "A photo reference is required",
      );
    const descriptor = await this.remote(
      request,
      mediaLookup.moduleName,
      "wcms",
      mediaLookup.apiName,
      "POST",
      {
        referenceType: "MEDIA",
        referenceCode: code,
        ownerReference: owner.code,
      },
    );
    if (
      !descriptor ||
      descriptor.ownerType !== "CUSTOMER" ||
      descriptor.ownerReference !== owner.code
    )
      this.store().fail(
        "ERR_WASTE_EVIDENCE_INVALID",
        "The photo does not belong to this customer",
      );
    request.mediaDescriptor = descriptor;
    return SERVICE.DefaultWasteSubmissionOperationService.attachEvidence(
      request,
    );
  },
  /** Reads the original from Media using the customer's own authenticated session, then requests advisory recognition. */
  analyzePhoto: async function (request) {
    const draft =
      await SERVICE.DefaultWasteSubmissionOperationService.read(request);
    const code =
      draft.metadata && draft.metadata.photo && draft.metadata.photo.code;
    if (!code)
      this.store().fail(
        "ERR_WASTE_EVIDENCE_REQUIRED",
        "Add a photo before requesting suggestions",
      );
    const result = await SERVICE.DefaultModuleService.invokeModule({
      secureTransport: { required: true },
      followRedirects: false,
      local: false,
      moduleName: "media",
      connectionName: "wcms",
      targetAuthority: this.targetAuthority("wcms", request.tenant),
      apiName: "/customer/photos/" + encodeURIComponent(code),
      methodName: "GET",
      tenant: request.tenant,
      header: { Authorization: request.authorization },
      requestBody: {},
      timeoutMs: 15000,
      maxAttempts: 1,
    });
    request.photo = this.unwrap(result);
    return SERVICE.DefaultWasteMetadataAnalysisService.suggest(request,
      original => SERVICE.DefaultEWasteJourneyService.photoMetadataConsent(original));
  },
  /** Calculates advisory impact and, when a governed reward policy is active, persists an immutable estimated reward assessment. */
  estimate: async function (request) {
    let submission = await SERVICE.DefaultWasteSubmissionOperationService.estimate(request);
    if (!SERVICE.DefaultEWasteRewardAssessmentOperationService) return submission;
    try {
      const assessment = await SERVICE.DefaultEWasteRewardAssessmentOperationService.assessEstimated({
        ...request,
        submission,
        facts: submission.confirmedFacts || submission.submittedFacts || {},
        descriptor: submission.metadata && submission.metadata.suggestion,
        impact: submission.metadata && submission.metadata.estimate,
        sourceRevision: submission.revision,
        idempotencyKey: (request.idempotencyKey || submission.code) + ":estimated-reward",
      });
      // A prior attempt can have an immutable receipt for an earlier draft revision.
      if (!assessment?.code || assessment.active === false || assessment.assessmentType !== "ESTIMATED" ||
          [assessment.tenant, assessment.tenantCode].some(value => value !== undefined && value !== request.tenant) ||
          !assessment.policyCode || !Number.isSafeInteger(assessment.policyVersion) || assessment.policyVersion < 0 ||
          assessment.submissionCode !== submission.code || assessment.sourceRevision !== submission.revision)
        return { ...submission, rewardAssessmentStatus: "UNAVAILABLE" };
      const summary = {
        assessmentCode: assessment.code,
        assessmentType: assessment.assessmentType,
        advisory: true,
        sourceRevision: assessment.sourceRevision,
        rewardScore: assessment.finalScore,
        scoreBandCode: assessment.scoreBandCode,
        rewardTypeCode: assessment.rewardTypeCode,
        rewardAmount: assessment.rewardAmount,
        policyCode: assessment.policyCode,
        policyVersion: assessment.policyVersion,
        calculatedAt: assessment.calculatedAt,
      };
      submission = await this.store().update("wasteSubmission", request, submission, {
        metadata: {
          ...(submission.metadata || {}),
          estimatedRewardAssessmentRef: {
            module: "wasteReward",
            schema: "wasteRewardAssessment",
            code: assessment.code,
          },
          estimatedReward: summary,
        },
      });
    } catch (error) {
      // Reward configuration is optional for submission preparation. Environmental
      // assessment remains authoritative and the customer can still submit the item.
      submission.rewardAssessmentStatus = "UNAVAILABLE";
      submission.rewardAssessmentMessage =
        "A reward estimate is not available for the current programme configuration.";
    }
    return submission;
  },
  /** Confirms submission facts and preserves original evidence. */
  confirm: function (request) {
    return SERVICE.DefaultWasteSubmissionOperationService.confirm(request);
  },
  /** Handles a customer message against the canonical draft. */
  message: function (request) {
    return SERVICE.DefaultEWasteConversationService.message(request);
  },
  /** Delegates a confirmed asset gift. */
  giftAsset: function (request) {
    return SERVICE.DefaultEWasteAssetOperationService.gift(request);
  },
  /** Reveals an owned coupon. */
  revealCoupon: function (request) {
    return SERVICE.DefaultEWasteMarketplaceService.reveal(request);
  },
  /** Publishes an asset listing according to the configured publication policy. */
  listAsset: function (request) {
    return SERVICE.DefaultEWasteListingService.list(request);
  },
  /** Reads published available marketplace offers. */
  marketplace: function (request) {
    return SERVICE.DefaultEWasteMarketplaceService.list(request);
  },
  /** Reads customer purchase history. */
  purchases: function (request) {
    return SERVICE.DefaultEWasteMarketplaceService.purchases(request);
  },
  /** Returns evidence only after checking the owning asset, submission, or staff review context. */
  evidencePhoto: async function (request) {
    const store = this.store();
    let record;
    if (request.resourceType === "review") {
      await SERVICE.DefaultWasteVerificationOperationService.authorize(
        request,
        "waste.review.evidence.read",
      );
      record = await store.one("wasteSubmission", request, request.code);
      if (record)
        await SERVICE.DefaultWasteOperationalAccessService.assertRecord(
          request,
          "waste.review.evidence.read",
          record,
        );
    } else if (request.resourceType === "asset") {
      const owner = store.customer(request);
      record = store.owned(
        await store.one("wasteAsset", request, request.code),
        owner,
        "ownerRef",
      );
    } else
      record =
        await SERVICE.DefaultWasteSubmissionOperationService.read(request);
    if (!record) store.fail("ERR_WASTE_RECORD_NOT_FOUND", "Record not found");
    const photo = record.metadata && record.metadata.photo;
    if (!photo || !photo.code) return { url: photo && photo.url };
    if (typeof request.authorization !== "string" || !/^Bearer \S+$/i.test(request.authorization))
      this.store().fail("ERR_WASTE_EVIDENCE_INVALID", "Evidence requires the original user session");
    return this.remote(
      request, "media", "wcms", "/customer/photos/" + encodeURIComponent(photo.code),
      "GET", undefined, request.authorization, { secureTransport: { required: true } },
    );
  },
  /** Projects permitted staff actions from backend-owned authorization. */
  operationsContext: function (request) {
    return SERVICE.DefaultWasteOperationalAccessService.describe(request);
  },
  /** Persists independent verification through the owning Waste service. */
  verify: function (request) {
    return SERVICE.DefaultWasteVerificationOperationService.verify(request);
  },
  /** Reads scoped immutable review evidence through the owning Waste service. */
  audit: function (request) {
    return SERVICE.DefaultWasteVerificationOperationService.audit(request);
  },
  /** Resumes the immutable pending decision before repeating settlement with its existing references. */
  reviewRecovery: async function (request) {
    request.assetCreationPolicyCode = this.settings(request.tenant).assetCreationPolicyCode;
    const result = await SERVICE.DefaultWasteVerificationOperationService.recoverReview(request);
    return result.decisionBasis === "EVIDENCE_ONLY"
      ? this.notifyEvidenceRejection(request, result)
      : this.finishReview(request, result);
  },
  /** Rejects unusable evidence without verification, reward assessment or settlement orchestration. */
  rejectEvidence: async function (request) {
    return this.notifyEvidenceRejection(request, await SERVICE.DefaultWasteVerificationOperationService.rejectEvidence(request));
  },
  /** Delivers the existing rejected-review outcome only; notification recovery cannot repeat the decision. */
  notifyEvidenceRejection: async function (request, result) {
    if (result.decisionBasis !== "EVIDENCE_ONLY" || result.submission?.submissionStatus !== "REJECTED" || result.asset)
      this.store().fail("ERR_WASTE_REVIEW_CONFLICT", "An evidence-only rejection result is required");
    if (SERVICE.DefaultEWasteOutcomeCommunicationService) {
      try {
        result.submission = await SERVICE.DefaultEWasteOutcomeCommunicationService.notify(request, result.submission);
      } catch (_) { result.notificationStatus = "PENDING"; }
    }
    return result;
  },
  /** Returns scoped paginated review search/counts through Waste ownership. */
  reviewSearch: function (request) {
    return SERVICE.DefaultWasteReviewWorkspaceService.search(request);
  },
  /** Returns one scope-checked review detail. */
  reviewDetail: async function (request) {
    const detail = await SERVICE.DefaultWasteReviewWorkspaceService.detail(request);
    if (detail.submissionStatus === "APPROVED" &&
      typeof SERVICE.DefaultEWasteRewardAssessmentOperationService?.savedConfirmed === "function") {
      try {
        await SERVICE.DefaultWasteOperationalAccessService.authorize(request, "waste.review.approve");
        const submission = await this.store().one("wasteSubmission", request, detail.code);
        await SERVICE.DefaultWasteOperationalAccessService.assertRecord(request, "waste.review.approve", submission);
        try {
          const scoped = { ...request, expectedRevision: detail.revision };
          const asset = await SERVICE.DefaultWasteVerificationOperationService.approvedAsset(scoped, submission);
          if (asset.metadata?.confirmedRewardAssessmentRef === undefined && asset.metadata?.settlementStatus === "PENDING") {
            await SERVICE.DefaultEWasteRewardAssessmentOperationService.savedConfirmed(scoped, submission, asset);
            detail.savedRewardRecovery = {
              available: true,
              message: "Original saved reward evidence is verified. Restore its reference and retry the original settlement without calculating a replacement reward.",
            };
          }
        } catch (error) {
          const diagnostic = reviewDiagnostics.savedRewardRecovery(error);
          detail.savedRewardRecovery = { available: false, message: diagnostic.message, diagnostic };
        }
      } catch (_) { /* Read permission does not confer recovery authority. */ }
    }
    return SERVICE.DefaultEWasteOutcomeCommunicationService?.inspectDiagnostic
      ? SERVICE.DefaultEWasteOutcomeCommunicationService.inspectDiagnostic(request, detail)
      : detail;
  },
  /** Reads immutable assessment history through Waste's scoped owner. */
  impactRecover: function (request) { return SERVICE.DefaultWasteImpactAssessmentService.recover(request); },
  /** Reads immutable assessment history through Waste's scoped owner. */
  impactHistory: function (request) { return SERVICE.DefaultWasteImpactAssessmentService.history(request); },
  /** Creates a new candidate assessment without changing the accepted result. */
  impactReassess: function (request) { return SERVICE.DefaultWasteImpactAssessmentService.reassess(request); },
  /** Explicitly accepts a saved candidate without changing any reward settlement. */
  impactSelect: function (request) { return SERVICE.DefaultWasteImpactAssessmentService.select(request); },
  /** Assigns a review through Waste's revisioned owner command. */
  reviewAssignment: function (request) {
    return SERVICE.DefaultWasteReviewWorkspaceService.assign(request);
  },
  /** Returns the staff review queue. */
  reviews: async function (request) {
    const queue =
      await SERVICE.DefaultWasteVerificationOperationService.queue(request);
    const pending = await this.store().list(
      "wasteAsset",
      request,
      { "metadata.settlementStatus": "PENDING" },
      100,
    );
    for (const asset of pending) {
      if (queue.some((item) => item.code === asset.sourceSubmissionCode))
        continue;
      const submission = await this.store().one(
        "wasteSubmission",
        request,
        asset.sourceSubmissionCode,
      );
      if (submission && submission.submissionStatus === "APPROVED")
        queue.push(submission);
    }
    return SERVICE.DefaultWasteOperationalAccessService.visible(
      request,
      "waste.review.queue.read",
      queue,
    );
  },
  /** Loads the immutable confirmed Rules assessment that exclusively authorizes approval settlement. */
  confirmedRewardAssessment: async function (request, asset) {
    const reference = asset.metadata?.confirmedRewardAssessmentRef;
    const assessment = reference?.code
      ? await this.store().one("wasteRewardAssessment", request, reference.code)
      : undefined;
    if (!assessment || !assessment.code || assessment.assessmentType !== "CONFIRMED")
      this.store().fail(
        "ERR_EWASTE_REWARD_ASSESSMENT_REQUIRED",
        "A persisted confirmed reward assessment is required",
      );
    if (!asset.code || assessment.assetCode !== asset.code)
      this.store().fail(
        "ERR_EWASTE_REWARD_ASSESSMENT_CONFLICT",
        "The confirmed reward assessment belongs to a different asset",
      );
    if (reference?.code && reference.code !== assessment.code)
      this.store().fail(
        "ERR_EWASTE_REWARD_ASSESSMENT_CONFLICT",
        "The asset references a different confirmed reward assessment",
      );
    return assessment;
  },
  /** Restores only a missing pointer to qualified immutable evidence, with actor audit and asset revision fencing. */
  recoverSavedRewardReference: async function (request, submission, asset) {
    const store = this.store();
    const owner = SERVICE.DefaultEWasteRewardAssessmentOperationService;
    if (request.confirmed !== true)
      store.fail("ERR_WASTE_REVIEW_CONFLICT", "Explicit recovery confirmation is required");
    if (typeof owner?.savedConfirmed !== "function")
      store.fail("ERR_EWASTE_REWARD_ASSESSMENT_UNCONFIRMED", "The saved reward evidence owner is unavailable");
    const assessment = await owner.savedConfirmed(request, submission, asset);
    const currentSubmission = await store.one("wasteSubmission", request, submission.code);
    store.revision(currentSubmission, request.expectedRevision);
    if (currentSubmission.metadata?.reviewDigest !== submission.metadata?.reviewDigest ||
      currentSubmission.metadata?.reviewKey !== submission.metadata?.reviewKey)
      store.fail("ERR_EWASTE_REWARD_RECOVERY_CONFLICT", "The original approval changed during recovery");
    await SERVICE.DefaultWasteOperationalAccessService.assertRecord(request, "waste.review.approve", currentSubmission);
    const current = await SERVICE.DefaultWasteVerificationOperationService.approvedAsset(request, currentSubmission);
    store.revision(current, asset.revision);
    if (current.metadata?.confirmedRewardAssessmentRef !== undefined ||
      current.metadata?.settlementStatus !== "PENDING" ||
      JSON.stringify(current.ownerRef) !== JSON.stringify(asset.ownerRef))
      store.fail("ERR_EWASTE_REWARD_RECOVERY_CONFLICT", "Asset settlement evidence changed during recovery");
    await owner.assertRecoverySettlementEvidence(request, currentSubmission, current);
    const reference = { module: "wasteReward", schema: "wasteRewardAssessment", code: assessment.code };
    const recovered = await store.update("wasteAsset", request, current, {
      metadata: {
        ...current.metadata,
        confirmedRewardAssessmentRef: reference,
        confirmedReward: {
          assessmentCode: assessment.code, assessmentType: assessment.assessmentType,
          rewardScore: assessment.finalScore, scoreBandCode: assessment.scoreBandCode,
          rewardTypeCode: assessment.rewardTypeCode, rewardAmount: assessment.rewardAmount,
          policyCode: assessment.policyCode, policyVersion: assessment.policyVersion,
          calculatedAt: assessment.calculatedAt,
        },
        confirmedRewardRecovery: {
          assessmentRef: reference, sourceHash: assessment.sourceHash,
          sourceRevision: assessment.sourceRevision, submissionRevision: submission.revision,
          assetRevision: current.revision, verificationRef: assessment.sourceVerificationRef,
          principalRef: { module: "profile", schema: "employee", code: request.authData.loginId },
          recoveredAt: new Date().toISOString(),
          idempotencyKey: assessment.code + ":restore-reference",
        },
      },
    });
    if (recovered?.metadata?.confirmedRewardAssessmentRef?.code !== assessment.code ||
      recovered?.metadata?.confirmedRewardRecovery?.sourceHash !== assessment.sourceHash)
      store.fail("ERR_EWASTE_REWARD_RECOVERY_CONFLICT", "Saved reference recovery could not be confirmed");
    return recovered;
  },
  /** Settles exactly one persisted confirmed Rules outcome through the Loyalty-owned wallet API. */
  settle: async function (request, asset) {
    const tenant = request.authData?.tenant;
    const assetCode = asset.code;
    const assessment = await this.confirmedRewardAssessment(request, asset);
    if (asset.metadata?.settlementStatus === "COMPLETED") {
      if (asset.metadata.rewardSettlement?.assessmentCode !== assessment.code)
        this.store().fail(
          "ERR_EWASTE_REWARD_SETTLEMENT_CONFLICT",
          "Completed reward settlement is bound to different assessment evidence",
        );
      return asset;
    }
    const owner = SERVICE.DefaultEWasteRewardAssessmentOperationService;
    const sameTenant = row => [row?.tenant, row?.tenantCode].every(value => value === undefined || value === tenant);
    const originalScope = () => typeof tenant === "string" && !!tenant && request.tenant === tenant &&
      request.authData?.tenant === tenant && sameTenant(request) && sameTenant(request.authData) &&
      asset.code === assetCode && sameTenant(asset) && sameTenant(assessment) && asset.active !== false && assessment.active !== false;
    if (!originalScope()) this.store().fail("ERR_EWASTE_REWARD_ASSESSMENT_CONFLICT", "The reward settlement scope changed");
    let amount, positive;
    try {
      amount = owner.normalizedAmount({ rewardAmount: assessment.rewardAmount });
      positive = owner.compareRewardAmounts(amount, "0") > 0;
    } catch {
      this.store().fail("ERR_EWASTE_REWARD_OUTCOME_INVALID", "The confirmed reward amount is invalid");
    }
    let wallet;
    let ledgerReference;
    if (positive) {
      const terms = owner.recordedSettlementTerms(assessment);
      const beneficiary = await owner.settlementBeneficiary(request, asset, assessment);
      const { open, earn } = require("../utils/utils").reviewRewards();
      wallet = await this.remote(
        request, open.moduleName, "loyalty", open.apiName, open.methodName,
        { ownerType: "CUSTOMER", ownerCode: beneficiary.code },
      );
      if (!originalScope() || !sameTenant(wallet) || typeof wallet?.code !== "string" || !wallet.code ||
          wallet.ownerType !== "CUSTOMER" || wallet.ownerCode !== beneficiary.code || wallet.status !== "OPEN" || wallet.active === false)
        this.store().fail(
          "ERR_EWASTE_REWARD_SETTLEMENT_INVALID",
          "Loyalty did not confirm the original beneficiary wallet",
        );
      const earning = {
          walletCode: wallet.code,
          programCode: terms.programCode,
          rewardTypeCode: assessment.rewardTypeCode,
          amount: amount,
          scale: terms.scale,
          sourceType: "WASTE_REWARD_ASSESSMENT",
          sourceCode: assessment.code,
          targetType: "WASTE_ASSET",
          targetCode: assetCode,
          reasonCode: "APPROVED_SUBMISSION",
          idempotencyKey: assessment.code + ":wallet-settlement",
          correlationId: request.correlationId || assessment.correlationId,
          metadata: {
            assessmentCode: assessment.code,
            policyCode: assessment.policyCode,
            policyVersion: assessment.policyVersion,
            bandSetCode: assessment.bandSetCode,
            bandSetVersion: assessment.bandSetVersion,
            scoreBandCode: assessment.scoreBandCode,
            sourceHash: assessment.sourceHash,
          },
      };
      const result = await this.remote({ ...request, idempotencyKey: earning.idempotencyKey },
        earn.moduleName, "loyalty", earn.apiName, earn.methodName, { ...earning });
      const ledgerEntry = result?.ledgerEntry;
      let sameAmount = false;
      try {
        sameAmount = typeof ledgerEntry?.amount === "string" && owner.compareRewardAmounts(ledgerEntry.amount, amount) === 0;
      } catch { /* Malformed owner amounts cannot confirm a posting. */ }
      if (!originalScope() || !sameTenant(result) || !sameTenant(ledgerEntry) || result?.operation !== "EARN" ||
          typeof ledgerEntry?.code !== "string" || !ledgerEntry.code || ledgerEntry.entryType !== "EARN" ||
          ledgerEntry.active === false || !sameAmount ||
          ["walletCode", "programCode", "rewardTypeCode", "sourceType", "sourceCode", "targetType", "targetCode",
            "reasonCode", "idempotencyKey"].some(key => ledgerEntry[key] !== earning[key]))
        this.store().fail(
          "ERR_EWASTE_REWARD_SETTLEMENT_INVALID",
          "Loyalty did not return append-only ledger evidence",
        );
      ledgerReference = {
        module: "loyaltyLedger",
        schema: "rewardLedgerEntry",
        code: ledgerEntry.code,
        rewardTypeCode: assessment.rewardTypeCode,
        assessmentCode: assessment.code,
      };
    }
    return this.store().update("wasteAsset", request, asset, {
      rewardSettlementRefs: ledgerReference ? [ledgerReference] : [],
      metadata: Object.assign({}, asset.metadata, {
        settlementStatus: "COMPLETED",
        rewardSettlement: {
          assessmentCode: assessment.code,
          walletCode: wallet?.code,
          ledgerEntryCode: ledgerReference?.code,
          rewardTypeCode: assessment.rewardTypeCode,
          rewardAmount: amount,
          policyCode: assessment.policyCode,
          policyVersion: assessment.policyVersion,
          settledAt: new Date(),
        },
      }),
    });
  },
  /** Retries only settlement for an already approved record; never writes or replaces a review decision. */
  retrySettlement: async function (request) {
    const access = SERVICE.DefaultWasteOperationalAccessService;
    await access.authorize(request, "waste.review.approve");
    const submission = await this.store().one(
      "wasteSubmission",
      request,
      request.code,
    );
    if (!submission)
      this.store().fail(
        "ERR_WASTE_RECORD_NOT_FOUND",
        "Submission was not found",
      );
    await access.assertRecord(request, "waste.review.approve", submission);
    this.store().revision(submission, request.expectedRevision);
    if (
      submission.submissionStatus !== "APPROVED" ||
      request.confirmed !== true
    )
      this.store().fail(
        "ERR_WASTE_REVIEW_CONFLICT",
        "Only an approved submission can retry settlement",
      );
    let asset = await SERVICE.DefaultWasteVerificationOperationService.approvedAsset(request, submission);
    try {
      try {
        await this.confirmedRewardAssessment(request, asset);
      } catch (error) {
        if (error?.code !== "ERR_EWASTE_REWARD_ASSESSMENT_REQUIRED" ||
          asset.metadata?.confirmedRewardAssessmentRef !== undefined) throw error;
        asset = await this.recoverSavedRewardReference(request, submission, asset);
        await this.confirmedRewardAssessment(request, asset);
      }
    } catch (error) {
      const diagnostic = reviewDiagnostics.reward("REWARD_ASSESSMENT", error);
      return {
        submission: await this.saveReviewDiagnostic(
          request,
          submission,
          diagnostic,
        ),
        settlementStatus: "BLOCKED",
        settlementMessage: diagnostic.message,
        reviewDiagnostic: diagnostic,
      };
    }
    try {
      const settled = await this.settle(request, asset);
      return {
        submission: await this.saveReviewDiagnostic(request, submission, null),
        asset: settled,
        settlementStatus: "COMPLETED",
      };
    } catch (error) {
      const diagnostic = reviewDiagnostics.reward("REWARD_SETTLEMENT", error);
      return {
        submission: await this.saveReviewDiagnostic(
          request,
          submission,
          diagnostic,
        ),
        settlementStatus: "PENDING",
        settlementMessage: diagnostic.message,
        reviewDiagnostic: diagnostic,
      };
    }
  },
  /** Persists staff review then settles approved rewards with stable replay keys. */
  review: async function (request) {
    request.assetCreationPolicyCode = this.settings(request.tenant).assetCreationPolicyCode;
    const result =
      await SERVICE.DefaultWasteVerificationOperationService.review(request);
    return this.finishReview(request, result);
  },
  /** Delegates explicit notification uncertainty resolution. */
  outcomeResolve: function (request) {
    return SERVICE.DefaultEWasteOutcomeCommunicationService.resolve(request);
  },
  /** Retries only notification for a scope-authorized recorded decision through the Communication adapter. */
  outcomeRetry: function (request) {
    return SERVICE.DefaultEWasteOutcomeCommunicationService.retry(request);
  },
  /** Saves a content-free stage projection on the original recorded decision, not another lifecycle or error log. */
  saveReviewDiagnostic: async function (request, submission, diagnostic) {
    const store = this.store(),
      current = await store.one("wasteSubmission", request, submission.code);
    if (
      !current ||
      current.submissionStatus !== submission.submissionStatus ||
      current.metadata?.reviewKey !== submission.metadata?.reviewKey
    )
      store.fail(
        "ERR_WASTE_REVIEW_CONFLICT",
        "The recorded decision changed during recovery",
      );
    if (
      JSON.stringify(current.metadata?.reviewDiagnostic || null) ===
      JSON.stringify(diagnostic)
    )
      return current;
    return store.update("wasteSubmission", request, current, {
      metadata: { ...current.metadata, reviewDiagnostic: diagnostic },
    });
  },
  /** Completes eWaste post-review orchestration. Confirmed reward assessment is recorded before the existing settlement seam is invoked. */
  finishReview: async function (request, result) {
    let diagnostic;
    if (result.asset && result.submission) {
      try {
        if (result.asset.metadata?.confirmedRewardAssessmentRef) {
          result.rewardAssessment = await this.confirmedRewardAssessment(
            request,
            result.asset,
          );
        } else {
          if (result.replayed === true)
            this.store().fail(
              "ERR_EWASTE_REWARD_ASSESSMENT_REQUIRED",
              "Completed review replay cannot evaluate a replacement Rules policy",
            );
          if (!SERVICE.DefaultEWasteRewardAssessmentOperationService)
            this.store().fail(
              "ERR_EWASTE_REWARD_ASSESSMENT_UNCONFIRMED",
              "Confirmed reward assessment owner is unavailable",
            );
          const verificationCode =
            result.submission.verificationRef &&
            result.submission.verificationRef.code;
          const verification = verificationCode
            ? await this.store().one(
                "wasteVerification",
                request,
                verificationCode,
              )
            : undefined;
          const facts =
            (result.submission.metadata &&
              result.submission.metadata.reviewedFacts) ||
            (verification && verification.verifiedFacts) ||
            result.submission.confirmedFacts ||
            result.submission.submittedFacts ||
            {};
          const assessment =
            await SERVICE.DefaultEWasteRewardAssessmentOperationService.assessConfirmed(
              {
                ...request,
                submission: result.submission,
                asset: result.asset,
                facts,
                descriptor:
                  result.submission.metadata &&
                  result.submission.metadata.suggestion,
                impact:
                  result.impact ||
                  (result.submission.metadata &&
                    result.submission.metadata.approvedEstimate),
                verification,
                sourceRevision: result.submission.revision,
                idempotencyKey:
                  (request.idempotencyKey || result.submission.code) +
                  ":confirmed-reward",
              },
            );
          if (assessment && assessment.code) {
            const summary = {
              assessmentCode: assessment.code,
              assessmentType: assessment.assessmentType,
              rewardScore: assessment.finalScore,
              scoreBandCode: assessment.scoreBandCode,
              rewardTypeCode: assessment.rewardTypeCode,
              rewardAmount: assessment.rewardAmount,
              policyCode: assessment.policyCode,
              policyVersion: assessment.policyVersion,
              calculatedAt: assessment.calculatedAt,
            };
            result.asset = await this.store().update(
              "wasteAsset",
              request,
              result.asset,
              {
                metadata: {
                  ...(result.asset.metadata || {}),
                  confirmedRewardAssessmentRef: {
                    module: "wasteReward",
                    schema: "wasteRewardAssessment",
                    code: assessment.code,
                  },
                  confirmedReward: summary,
                },
              },
            );
            result.rewardAssessment = assessment;
          } else
            this.store().fail(
              "ERR_EWASTE_REWARD_ASSESSMENT_UNCONFIRMED",
              "Confirmed reward evidence was not returned",
            );
        }
      } catch (error) {
        // Approval remains authoritative even when a reward programme is not yet
        // configured. Settlement accepts only persisted CONFIRMED evidence.
        result.rewardAssessmentStatus = "PENDING";
        diagnostic = reviewDiagnostics.reward("REWARD_ASSESSMENT", error);
        result.rewardAssessmentMessage = diagnostic.message;
      }
    }
    if (result.asset && !diagnostic) {
      try {
        result.asset = await this.settle(request, result.asset);
      } catch (error) {
        result.settlementStatus = "PENDING";
        diagnostic = reviewDiagnostics.reward("REWARD_SETTLEMENT", error);
        result.settlementMessage = diagnostic.message;
      }
    } else if (result.asset && diagnostic) {
      result.settlementStatus = "BLOCKED";
      result.settlementMessage = diagnostic.message;
    }
    if (result.submission && result.asset) {
      result.submission = await this.saveReviewDiagnostic(
        request,
        result.submission,
        diagnostic || null,
      );
      if (diagnostic) result.reviewDiagnostic = diagnostic;
    }
    if (result.submission && SERVICE.DefaultEWasteOutcomeCommunicationService) {
      try {
        result.submission =
          await SERVICE.DefaultEWasteOutcomeCommunicationService.notify(
            request,
            result.submission,
          );
      } catch (error) {
        result.notificationStatus = "PENDING";
      }
    }
    return result;
  },
};
