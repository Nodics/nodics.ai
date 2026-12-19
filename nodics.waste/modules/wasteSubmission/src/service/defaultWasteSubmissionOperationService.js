/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

const crypto = require("node:crypto");

/** @module wasteSubmission/service/defaultWasteSubmissionOperationService @description Persists customer-scoped drafts and immutable confirmed evidence through Waste-owned lifecycle and generated repositories. @layer service @owner wasteSubmission @override Later modules may refine facts and policy while retaining authorization, confirmation and persistence checks. */
module.exports = {
  /** Resolves the effective domain persistence helper. */
  store: function () {
    return SERVICE.DefaultWastePersistenceService;
  },
  /**
   * Clears dependent draft projections together on a fact, photo or centre change.
   * @returns {Object} Metadata patch only. Immutable award assessments and confirmed facts remain intact.
   * @override Preserve invalidation of dependent projections when extending draft inputs.
   */
  invalidateDraftEstimate: function () {
    return { estimate: null, confirmationRevision: null, estimatedReward: null, estimatedRewardAssessmentRef: null };
  },
  /** Derives the stable evidence identity used by both supported photo paths. */
  photoEvidenceCode: function (submissionCode, mediaCode) {
    return submissionCode + "_PHOTO_" + crypto.createHash("sha256").update(mediaCode).digest("hex").slice(0, 12);
  },
  /** Stamp only a change to an existing linked photo, inside the submission's conditional write.
   * Keep one last supersession per evidence record. An upload alone proves no replacement.
   */
  replacementMetadata: function (current, nextCode) {
    const previous = current?.metadata?.photo?.code;
    if (!previous || previous === nextCode) return {};
    const evidenceCode = this.photoEvidenceCode(current.code, previous);
    if (!current.evidenceRefs?.some(ref => ref.module === "wasteSubmission" &&
        ref.schema === "wasteEvidence" && ref.code === evidenceCode)) return {};
    const history = current.metadata.replacedDraftPhotos ?? [];
    if (!Array.isArray(history) || !Number.isSafeInteger(current.revision) || current.revision < 0 ||
        current.revision === Number.MAX_SAFE_INTEGER)
      this.store().fail("ERR_WASTE_EVIDENCE_INVALID", "Reload the draft and check the previous photo");
    return { replacedDraftPhotos: [
      ...history.filter(entry => entry.evidenceCode !== evidenceCode),
      { evidenceCode, mediaCode: previous, revision: current.revision + 1, replacedAt: new Date().toISOString() },
    ] };
  },
  /** Returns the submission lifecycle states currently admitted for draft preparation or draft inventory. */
  editableStatuses: function () {
    return ["DRAFT", "MEDIA_STAGED", "METADATA_SUGGESTED", "AWAITING_SUBMITTER_CONFIRMATION"];
  },
  /** Identifies unfinished submissions that can still be prepared. */
  editable: function (record) {
    return this.editableStatuses().includes(record.submissionStatus);
  },
  /** Creates a deterministic command identity scoped to the authenticated owner. */
  commandCode: function (owner, key) {
    if (typeof key !== "string" || key.length < 8 || key.length > 200)
      this.store().fail(
        "ERR_WASTE_IDEMPOTENCY_REQUIRED",
        "A valid command reference is required",
      );
    return (
      "WST_" +
      crypto
        .createHash("sha256")
        .update(owner.code + ":" + key)
        .digest("hex")
        .slice(0, 24)
        .toUpperCase()
    );
  },
  /** Copies customer text only. Analysis and business classification cannot be overwritten through customer commands. */
  customerFacts: function (payload = {}) {
    const transport = ['expectedRevision', 'confirmed', 'idempotencyKey'];
    if (!payload || typeof payload !== 'object' || Array.isArray(payload) || Object.keys(payload).some(key => !['name', 'description', ...transport].includes(key)))
      this.store().fail('ERR_WASTE_CUSTOMER_FIELD_READ_ONLY', 'Only the item name and description can be edited. Other properties are reviewed by the collection team.');
    return this.facts({ name: payload.name, description: payload.description });
  },
  /** Copies authorized domain facts; callers must enforce their customer or employee field policy first. */
  facts: function (payload) {
    const source = payload || {},
      result = {};
    for (const field of [
      "name",
      "description",
      "categoryCode",
      "itemTypeCode",
      "conditionGrade",
      "brand",
      "model",
      "preferredCollectionPointCode",
    ]) {
      if (source[field] !== undefined) {
        if (
          typeof source[field] !== "string" ||
          source[field].length > (field === "description" ? 2000 : 180)
        )
          this.store().fail(
            "ERR_WASTE_INPUT_INVALID",
            "An item detail is invalid",
          );
        result[field] = source[field].trim();
      }
    }
    if (source.sizeClass !== undefined) {
      if (!["SMALL", "MEDIUM", "LARGE", "BULKY", "HEAVY", "UNKNOWN"].includes(source.sizeClass))
        this.store().fail(
          "ERR_WASTE_INPUT_INVALID",
          "Choose a supported handling class",
        );
      result.sizeClass = source.sizeClass;
    }
    if (source.quantity !== undefined) {
      if (
        !Number.isInteger(source.quantity) ||
        source.quantity < 1 ||
        source.quantity > 100
      )
        this.store().fail(
          "ERR_WASTE_INPUT_INVALID",
          "Quantity must be between 1 and 100",
        );
      result.quantity = source.quantity;
    }
    if (source.weight !== undefined) {
      if (
        !["number", "string"].includes(typeof source.weight) ||
        !/^(?:\d+\.?\d*|\.\d+)$/.test(String(source.weight)) ||
        Number(source.weight) <= 0 ||
        Number(source.weight) > 10000
      )
        this.store().fail(
          "ERR_WASTE_INPUT_INVALID",
          "Enter a valid weight in kilograms",
        );
      result.weight = String(source.weight);
      result.weightProvenance = { basis: "CUSTOMER_DECLARED", unit: "KG" };
    }
    for (const key of ['materials', 'weightEstimate', 'dimensionsEstimate', 'environment'])
      if (source[key] !== undefined) result[key] = source[key];
    if (source.submissionUnit === "BUNDLE") result.submissionUnit = "BUNDLE";
    return result;
  },
  /** Removes properties owned by a previous photo analysis while retaining customer text, location and later-layer fields. */
  clearAnalysisFacts: function (facts = {}) {
    const result = { ...facts };
    for (const key of ['submissionUnit', 'categoryCode', 'itemTypeCode', 'conditionGrade', 'conditionProvenance', 'brand', 'model', 'quantity', 'sizeClass', 'sizeProvenance', 'weight', 'weightProvenance', 'materials', 'weightEstimate', 'dimensionsEstimate', 'environment']) delete result[key];
    return result;
  },
  /** Applies a stored analysis proposal without accepting provider facts from the caller. */
  applyAnalysis: async function (request) {
    const current = await this.read(request);
    this.store().revision(current, request.expectedRevision);
    const suggestion = current.metadata && current.metadata.suggestion;
    if (current.submissionStatus !== 'METADATA_SUGGESTED' || !suggestion || !suggestion.facts)
      this.store().fail('ERR_WASTE_RECOGNITION_INVALID', 'Analyze the current photo before preparing the item');
    return this.store().update('wasteSubmission', request, current, {
      submittedFacts: { ...this.clearAnalysisFacts(current.submittedFacts), ...this.facts(suggestion.facts), sizeProvenance: suggestion.recognition?.size || suggestion.facts.sizeProvenance },
      metadata: { ...current.metadata, ...this.invalidateDraftEstimate() },
    });
  },
  /** Reads a customer-owned draft/submission. */
  read: async function (request) {
    const owner = this.store().customer(request);
    const record = this.store().owned(
      await this.store().one("wasteSubmission", request, request.code),
      owner,
    );
    this.submissionSource(request, record);
    return record;
  },
  /** Removes only an empty owner-authorized legacy draft, with revision and emptiness enforced again by the delete query. */
  discardEmptyDraft: async function (request) {
    const store = this.store(), current = await this.read(request);
    store.revision(current, request.expectedRevision);
    if (current.submissionStatus !== "DRAFT" || current.evidenceRefs?.length || current.metadataSuggestionRefs?.length || current.metadata?.photo || current.metadata?.suggestion || current.submittedFacts?.name || current.submittedFacts?.description)
      store.fail("ERR_WASTE_SUBMISSION_IMMUTABLE", "Only an empty draft without photos or item details can be discarded here");
    for (const schema of ["wasteEvidence", "wasteMetadataSuggestion"]) {
      const query = schema === "wasteEvidence" ? { "metadata.submissionCode": current.code } : { submissionCode: current.code };
      if ((await store.list(schema, request, query, 1)).length) store.fail("ERR_WASTE_SUBMISSION_IMMUTABLE", "This draft has saved evidence and must be retained");
    }
    await store.repository("wasteSubmission").remove({ ...store.context(request),
      query: { code: current.code, revision: current.revision, submissionStatus: "DRAFT", "metadata.photo": null, "metadata.suggestion": null,
        "submittedFacts.name": { $in: [null, ""] }, "submittedFacts.description": { $in: [null, ""] },
        "evidenceRefs.0": { $exists: false }, "metadataSuggestionRefs.0": { $exists: false },
        "submitterRef.module": current.submitterRef.module, "submitterRef.schema": current.submitterRef.schema, "submitterRef.code": current.submitterRef.code },
      options: { recursive: false },
    });
    if (await store.one("wasteSubmission", request, current.code)) store.fail("ERR_WASTE_REVISION_CONFLICT", "The draft changed before it could be discarded");
    return { code: current.code, discarded: true };
  },
  /** Capture the original signed customer Enterprise once. Never reassign an existing draft during preparation. */
  submissionSource: function (request, existing) {
    const source = existing?.sourceContext;
    const auth = request.authData;
    const enterprise = auth?.entCode ?? auth?.enterpriseCode;
    if (source?.applicationCode && request.applicationCode !== undefined && source.applicationCode !== request.applicationCode ||
        auth?.enterpriseCode !== undefined && auth.enterpriseCode !== enterprise ||
        auth?.tenant !== undefined && auth.tenant !== request.tenant ||
        auth?.tenantCode !== undefined && auth.tenantCode !== request.tenant ||
        source?.enterpriseCode !== undefined && source.enterpriseCode !== enterprise)
      this.store().fail("ERR_WASTE_RECORD_NOT_FOUND", "The requested record was not found");
    if (existing) return { ...source, applicationCode: source?.applicationCode ?? request.applicationCode };
    return { applicationCode: request.applicationCode,
      ...(auth?.principalType === "customer" && typeof enterprise === "string" && enterprise.trim() && { enterpriseCode: enterprise }) };
  },
  /** Keep the verified intake coordinates with the evidence even if its parent insert is interrupted. */
  photoOrigin: function (request, source, centre) {
    const auth = request.authData;
    if (!source?.applicationCode || !centre || auth?.principalType !== "customer" || !auth.entCode ||
        source.enterpriseCode !== auth.entCode || auth.tenant !== request.tenant || auth.isSystem || auth.runtimeScope) return {};
    return { intake: { applicationCode:source.applicationCode, enterpriseCode:source.enterpriseCode,
      collectionPointCode:centre } };
  },
  /** Creates a draft with idempotent identity; initial values remain editable. */
  createDraft: async function (request) {
    const owner = this.store().customer(request),
      code = this.commandCode(owner, request.idempotencyKey);
    const existing = await this.store().one("wasteSubmission", request, code);
    if (existing) {
      this.store().owned(existing, owner);
      this.submissionSource(request, existing);
      return existing;
    }
    return this.store().create("wasteSubmission", request, {
      code: code,
      submitterRef: owner,
      submissionChannel: "CUSTOMER_APP",
      submissionStatus: "DRAFT",
      submittedFacts: this.customerFacts(request.payload),
      evidenceRefs: [],
      revision: 0,
      sourceContext: this.submissionSource(request),
      correlationId: request.correlationId,
      idempotencyKey: request.idempotencyKey,
      metadata: { draftCreatedAt: new Date().toISOString() },
    });
  },
  /** Recognize only the same saved photo command at its original centre, before analysis and again before saving. */
  preparationReplay: function (request, existing) {
    if (!existing) return false;
    const store = this.store();
    if (existing.metadata?.preparationKey === request.idempotencyKey) {
      if (existing.metadata.preparationChecksum !== request.preparationChecksum ||
          existing.submittedFacts?.preferredCollectionPointCode !== request.preparationCentreCode)
        store.fail("ERR_WASTE_INPUT_INVALID", "This preparation reference belongs to a different photo or centre");
      return true;
    }
    if (!request.code) store.fail("ERR_WASTE_INPUT_INVALID", "This preparation reference has already been used");
    store.revision(existing, request.expectedRevision);
    if (!this.editable(existing)) store.fail("ERR_WASTE_SUBMISSION_IMMUTABLE", "Submitted evidence cannot be replaced");
    return false;
  },
  /** Commits a fully analyzed preparation supplied by the trusted orchestration layer; HTTP fields cannot supply analysis. */
  createPrepared: async function (request) {
    const store = this.store(), owner = store.customer(request);
    const code = request.code || this.commandCode(owner, request.idempotencyKey);
    const media = request.mediaDescriptor, analysis = request.preparedAnalysis;
    if (!media?.code || media.ownerReference !== owner.code || !analysis?.proposal?.itemTypeCode || analysis.recognition?.assessment !== "SUPPORTED")
      store.fail("ERR_WASTE_EVIDENCE_REQUIRED", "A photo and successful analysis are required before saving");
    const existing = await store.one("wasteSubmission", request, code);
    if (existing) store.owned(existing, owner);
    const sourceContext = this.submissionSource(request, existing);
    if (this.preparationReplay(request, existing)) return existing;
    if (request.code && !existing) store.fail("ERR_WASTE_RECORD_NOT_FOUND", "The requested record was not found");
    const evidenceRef = { module: "media", schema: "media", code: media.code };
    analysis.recognition.evidenceRef = evidenceRef;
    analysis.evidenceReview.evidenceRef = evidenceRef;
    if (analysis.evidenceReview.manualApprovalRequired && !analysis.evidenceReview.flaggedEvidenceRef?.code) analysis.evidenceReview.flaggedEvidenceRef = evidenceRef;
    const current = { code, revision: existing?.revision || 0, submitterRef: owner, submissionStatus: "METADATA_SUGGESTED",
      submittedFacts: { ...this.facts(analysis.proposal), sizeProvenance: analysis.recognition?.size || analysis.proposal.sizeProvenance, preferredCollectionPointCode: request.preparationCentreCode },
      metadata: { ...existing?.metadata, draftCreatedAt: existing?.metadata?.draftCreatedAt || new Date().toISOString(), preparationChecksum: request.preparationChecksum, preparationKey: request.idempotencyKey, ...this.invalidateDraftEstimate(),
        manualReviewRequired: Boolean(analysis.manualReviewRequired || analysis.evidenceReview?.manualApprovalRequired),
        photo: { code: media.code }, arrival: request.preparationArrival, origin: existing?.metadata?.origin || request.preparationOrigin,
        evidenceReview: analysis.evidenceReview,
        suggestion: { recognition: analysis.recognition, facts: analysis.proposal, confidence: analysis.confidence, provider: analysis.provider, model: analysis.model, advisory: true } } };
    await this.validateFacts(request, current);
    const evidenceCode = this.photoEvidenceCode(code, media.code);
    const suggestion = SERVICE.DefaultWasteMetadataAnalysisService.suggestion({ ...request, photo: media }, current, analysis);
    const evidence = {
      code: evidenceCode, ownerRef: owner, evidenceType: "PHOTO", mediaRef: evidenceRef, status: "ACTIVE", publicSafe: false,
      metadata: { ...this.photoOrigin(request, sourceContext, request.preparationCentreCode), submissionCode: code,
        checksum: media.checksum, originalFileName: media.originalFileName, mimeType: media.mimeType, ownerRef: owner },
    };
    const savedPhoto = await store.one("wasteEvidence", request, evidenceCode);
    const savedSuggestion = await store.one("wasteMetadataSuggestion", request, suggestion.code);
    // A failed parent write may leave these two children. Never attach a different attempt at this revision.
    if ((savedPhoto && (savedPhoto.active === false || !store.matchesFields(savedPhoto, evidence))) ||
        (savedSuggestion && (!savedPhoto || savedSuggestion.active === false ||
          savedSuggestion.submissionCode !== code || savedSuggestion.metadata?.photoCode !== media.code ||
          savedSuggestion.status !== suggestion.status || savedSuggestion.rawSummary !== suggestion.rawSummary)))
      store.fail("ERR_WASTE_EVIDENCE_INVALID", "Saved photo or suggestion does not match this preparation");
    if (!savedPhoto) await store.create("wasteEvidence", request, { ...evidence, capturedAt: new Date(), revision: 0 });
    if (!savedSuggestion) await store.create("wasteMetadataSuggestion", request, suggestion);
    const model = { ...current,
      metadata: { ...current.metadata, ...this.replacementMetadata(existing, media.code) },
      submissionChannel: "CUSTOMER_APP", sourceContext,
      correlationId: request.correlationId, idempotencyKey: request.idempotencyKey,
      evidenceRefs: [{ module: "wasteSubmission", schema: "wasteEvidence", code: evidenceCode }],
      metadataSuggestionRefs: [{ module: "wasteSubmission", schema: "wasteMetadataSuggestion", code: suggestion.code }],
    };
    return existing ? store.update("wasteSubmission", request, existing, model) : store.create("wasteSubmission", request, model);
  },
  /** Applies a reviewed correction only while the draft is editable. */
  updateDraft: async function (request) {
    const current = await this.read(request);
    this.store().revision(current, request.expectedRevision);
    if (
      ![
        "DRAFT",
        "MEDIA_STAGED",
        "METADATA_SUGGESTED",
        "AWAITING_SUBMITTER_CONFIRMATION",
      ].includes(current.submissionStatus)
    )
      this.store().fail(
        "ERR_WASTE_SUBMISSION_IMMUTABLE",
        "Submitted evidence and facts cannot be changed",
      );
    const facts = Object.assign({}, current.submittedFacts || {}, this.customerFacts(request.payload));
    const policy = CONFIG.get('wasteSubmission', request.tenant)?.metadataSuggestion || {};
    let manualReviewRequired = Boolean(current.metadata?.manualReviewRequired);
    if (!facts.itemTypeCode && facts.name && current.evidenceRefs?.length && policy.manualReviewFallback === true) {
      const fallback = await SERVICE.DefaultWasteMetadataAnalysisService.fallbackItem(request, policy, this.store());
      Object.assign(facts, { itemTypeCode: fallback.code, categoryCode: fallback.categoryCode, quantity: 1, conditionGrade: 'UNKNOWN', sizeClass: 'UNKNOWN' });
      manualReviewRequired = true;
    }
    return this.store().update("wasteSubmission", request, current, {
      submittedFacts: facts,
      metadata: Object.assign({}, current.metadata, {
        manualReviewRequired,
        ...this.invalidateDraftEstimate(),
      }),
    });
  },
  /** Validates taxonomy and collection eligibility against current owning records. */
  validateFacts: async function (request, draft) {
    const facts = draft.submittedFacts || {};
    if (
      !facts.name ||
      !facts.itemTypeCode ||
      !facts.categoryCode ||
      !facts.preferredCollectionPointCode ||
      !facts.quantity
    )
      this.store().fail(
        "ERR_WASTE_INPUT_INVALID",
        "Complete item name, category, type, quantity and collection centre",
      );
    const [item, category, centre] = await Promise.all([
      this.store().one("wasteItemType", request, facts.itemTypeCode),
      this.store().one("wasteCategory", request, facts.categoryCode),
      this.store().one(
        "wasteCollectionPoint",
        request,
        facts.preferredCollectionPointCode,
      ),
    ]);
    if (
      !item ||
      !category ||
      item.active === false || category.active === false ||
      item.categoryCode !== category.code ||
      item.status !== "ACTIVE" ||
      category.status !== "ACTIVE"
    )
      this.store().fail(
        "ERR_WASTE_TAXONOMY_INVALID",
        "Select a supported category and matching item",
      );
    const familyRestrictions = [CONFIG.get('wasteSubmission'), CONFIG.get('wasteSubmission', request.tenant)]
      .map(policy => policy?.metadataSuggestion?.allowedFamilyCodes);
    if (familyRestrictions.some(families => Array.isArray(families) && families.length && !families.includes(category.familyCode)))
      this.store().fail('ERR_WASTE_TAXONOMY_INVALID', 'This item is outside the supported waste families for this journey');
    if (
      !centre ||
      centre.active === false || (centre.status !== undefined && centre.status !== "ACTIVE") ||
      centre.operatingStatus !== "ACTIVE" ||
      centre.publicVisibility !== "PUBLIC"
    )
      this.store().fail(
        "ERR_WASTE_COLLECTION_UNAVAILABLE",
        "Choose an available collection centre",
      );
    const accepted = centre.metadata?.acceptedCategoryCodes;
    // A directory listing can narrow intake. It cannot authorize specialist handling
    // through the ordinary customer path, even when the listing is absent or stale.
    if (category.metadata?.specialistOnly === true ||
        (category.hazardFlags != null && (!Array.isArray(category.hazardFlags) || category.hazardFlags.includes("SPECIALIST_REVIEW"))) ||
        (accepted !== undefined && (!Array.isArray(accepted) || !accepted.includes(category.code))))
      this.store().fail(
        "ERR_WASTE_COLLECTION_NOT_ACCEPTED",
        "This centre does not accept the selected item",
      );
    return { facts: facts, item: item, category: category, centre: centre };
  },
  /** Attaches only a Media-validated owner descriptor supplied by the orchestration layer. */
  attachEvidence: async function (request) {
    const current = await this.read(request);
    this.store().revision(current, request.expectedRevision);
    if (
      ![
        "DRAFT",
        "MEDIA_STAGED",
        "METADATA_SUGGESTED",
        "AWAITING_SUBMITTER_CONFIRMATION",
      ].includes(current.submissionStatus)
    )
      this.store().fail(
        "ERR_WASTE_SUBMISSION_IMMUTABLE",
        "Submitted evidence cannot be replaced",
      );
    if (
      !current.submittedFacts ||
      !current.submittedFacts.preferredCollectionPointCode
    )
      this.store().fail(
        "ERR_WASTE_LOCATION_REQUIRED",
        "Choose a collection centre before adding a photo",
      );
    const media = request.mediaDescriptor;
    if (
      !media ||
      !media.code ||
      !/^image\/(jpeg|png|webp)$/.test(media.mimeType || "")
    )
      this.store().fail(
        "ERR_WASTE_EVIDENCE_INVALID",
        "A supported photo is required",
      );
    const evidenceCode = this.photoEvidenceCode(current.code, media.code);
    let evidence = await this.store().one(
      "wasteEvidence",
      request,
      evidenceCode,
    );
    if (!evidence)
      evidence = await this.store().create("wasteEvidence", request, {
        code: evidenceCode,
        ownerRef: current.submitterRef,
        evidenceType: "PHOTO",
        mediaRef: { module: "media", schema: "media", code: media.code },
        status: "ACTIVE",
        publicSafe: false,
        capturedAt: new Date(),
        revision: 0,
        metadata: {
          ...this.photoOrigin(request,current.sourceContext,current.submittedFacts?.preferredCollectionPointCode),
          submissionCode: current.code,
          checksum: media.checksum,
          originalFileName: media.originalFileName,
          mimeType: media.mimeType,
          ownerRef: current.submitterRef,
        },
      });
    return this.store().update("wasteSubmission", request, current, {
      submissionStatus: "MEDIA_STAGED",
      submittedFacts: this.clearAnalysisFacts(current.submittedFacts),
      metadataSuggestionRefs: [],
      evidenceRefs: [
        {
          module: "wasteSubmission",
          schema: "wasteEvidence",
          code: evidenceCode,
        },
      ],
      metadata: Object.assign({}, current.metadata, {
        ...this.replacementMetadata(current, media.code),
        photo: { code: media.code, url: media.accessUrl || media.url },
        suggestion: null,
        ...this.invalidateDraftEstimate(),
      }),
    });
  },
  /** Determines the effective requirement without weakening an accelerator's mandatory assessment. */
  requiresEnvironmentalAssessment: function (tenant) {
    return CONFIG.get("wasteSubmission")?.requireEnvironmentalAssessment === true ||
      (tenant != null && CONFIG.get("wasteSubmission", tenant)?.requireEnvironmentalAssessment === true);
  },
  /** Enforces domain-selected assessment policy without inventing unavailable metrics or credits. */
  assertEnvironmentalAssessment: function (assessment, tenant) {
    if (!this.requiresEnvironmentalAssessment(tenant)) return;
    const environment = assessment?.metadata?.environmentalAssessment;
    if (!environment || !["ESTIMATED", "CONFIRMED", "RECALCULATED"].includes(environment.status) ||
        environment.methodology?.isMock !== false || !Array.isArray(environment.indicators) ||
        !environment.indicators.some(item => item.value !== null && item.value !== undefined &&
          String(item.value).trim() !== "" && Number.isFinite(Number(item.value)) &&
          ["ESTIMATED", "CONFIRMED", "RECALCULATED"].includes(item.status)))
      this.store().fail("ERR_WASTE_IMPACT_INPUT_INVALID", "Update the environmental impact assessment before submitting. Your photo and details are saved.");
  },
  /** Calculates advisory impact through the configured provider and persists its provenance. */
  estimate: async function (request) {
    const current = await this.read(request);
    this.store().revision(current, request.expectedRevision);
    if (
      ![
        "MEDIA_STAGED",
        "METADATA_SUGGESTED",
        "AWAITING_SUBMITTER_CONFIRMATION",
      ].includes(current.submissionStatus)
    )
      this.store().fail(
        "ERR_WASTE_EVIDENCE_REQUIRED",
        "Add a photo before requesting an estimate",
      );
    const validated = await this.validateFacts(request, current);
    const profile = await this.store().one(
      "wasteImpactProfile",
      request,
      validated.item.impactProfileCode,
    );
    if (!profile || profile.status !== "ACTIVE")
      this.store().fail(
        "ERR_WASTE_IMPACT_PROFILE_INVALID",
        "An impact profile is not available for this item",
      );
    const assessment =
      await SERVICE.DefaultWasteImpactCalculationService.calculate(
        {
          sourceRef: {
            module: "wasteSubmission",
            schema: "wasteSubmission",
            code: current.code,
          },
          profile: profile,
          facts: validated.facts,
          evidenceRefs: current.evidenceRefs,
          idempotencyKey: request.idempotencyKey,
          correlationId: request.correlationId,
        },
        request,
        true,
      );
    this.assertEnvironmentalAssessment(assessment, request.tenant);
    return this.store().update("wasteSubmission", request, current, {
      submissionStatus: "AWAITING_SUBMITTER_CONFIRMATION",
      metadata: Object.assign({}, current.metadata, this.invalidateDraftEstimate(), { estimate: assessment, estimatePending: false }),
    });
  },
  /** Persists an explicitly confirmed draft and returns its authoritative receipt. */
  confirm: async function (request) {
    const current = await this.read(request);
    if (
      current.submissionStatus === "SUBMITTED" &&
      current.metadata &&
      current.metadata.confirmationKey === request.idempotencyKey
    )
      return current;
    this.store().revision(current, request.expectedRevision);
    if (request.confirmed !== true)
      this.store().fail(
        "ERR_WASTE_CONFIRMATION_REQUIRED",
        "Review the details and confirm submission",
      );
    if (
      ![
        "MEDIA_STAGED",
        "METADATA_SUGGESTED",
        "AWAITING_SUBMITTER_CONFIRMATION",
      ].includes(current.submissionStatus) ||
      !current.evidenceRefs ||
      !current.evidenceRefs.length
    )
      this.store().fail(
        "ERR_WASTE_EVIDENCE_REQUIRED",
        "Add a photo before submitting",
      );
    const validated = await this.validateFacts(request, current);
    this.assertEnvironmentalAssessment(current.metadata?.estimate, request.tenant);
    const next = SERVICE.DefaultWasteSubmissionLifecycleService.confirmFacts(
      current,
      validated.facts,
      request,
    );
    return this.store().update(
      "wasteSubmission",
      request,
      current,
      Object.assign({}, next, {
        categoryCode: validated.facts.categoryCode,
        itemTypeCode: validated.facts.itemTypeCode,
        quantity: validated.facts.quantity,
        weight: validated.facts.weight,
        preferredCollectionPointCode:
          validated.facts.preferredCollectionPointCode,
        metadata: Object.assign({}, current.metadata, {
          confirmationKey: request.idempotencyKey,
          submittedAt: new Date().toISOString(),
          reviewAssignment: {
            type: "QUEUE",
            queueCode: ((CONFIG.get("waste", request.authData?.tenant) || {}).operations || {})
              .defaultReviewQueue,
            assignedAt: new Date().toISOString(),
          },
        }),
      }),
    );
  },
};
