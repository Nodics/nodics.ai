/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

const { isCompleteGeneratedFind } = require("../../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");
const { applicationCode, conversationMessageLimit } = require("../utils/utils");

const locationDistance = require("../../../../../../../nodics.location/modules/locationCore/src/service/defaultLocationDistanceService");

/** @module eWaste/service/defaultEWasteJourneyService @description Orchestrates fresh arrival, evidence preparation and confirmation through Waste owners. @layer service @owner eWaste @override Later customer layers may refine policy and guidance through configured values and exported members. */
module.exports = {
  /** Delegates context help without changing the journey stage. */
  message: function (request) {
    return SERVICE.DefaultEWasteGuidanceService.message(request);
  },
  /** Resolves the accelerator's technical settings and inherited fallback. */
  settings: function (tenant) {
    return this.validateSettings((CONFIG.get("eWaste", tenant) || {}).journey || {});
  },
  /** Reads a single canonical application policy, including inactive owner evidence, from the routed tenant. */
  readPolicy: async function (request) {
    const owner = SERVICE.DefaultEWasteJourneyPolicyService;
    if (!owner?.get) return this.policyUnavailable();
    const { tenant, ...context } = this.store().context(request);
    const currentCode = () => applicationCode(CONFIG.get("eWaste", tenant));
    const code = currentCode();
    const matches = () => currentCode() === code &&
      [request.tenant, request.tenantCode, request.authData?.tenant, request.authData?.tenantCode]
        .every(value => value === undefined || value === tenant);
    if (typeof code !== "string" || !code || !matches()) return this.policyUnavailable();
    let response;
    try {
      response = await owner.get({
        ...context, tenant, query: { tenant, code },
        searchOptions: { pageSize: 2, pageNumber: 1 },
        options: { recursive: false, skipItemCache: true },
      });
    } catch {
      return this.policyUnavailable();
    }
    if (!isCompleteGeneratedFind(response, 1) || response.count !== response.result.length || !matches())
      return this.policyUnavailable();
    const rows = response.result;
    if (rows.length && (rows[0].tenant !== tenant || rows[0].code !== code)) return this.policyUnavailable();
    return rows[0];
  },
  /**
   * Resolves independent photo egress consent from the exact tenant and application journey policy.
   * @param {Object} request Original routed eWaste request.
   * @returns {Promise<Object>} Exact tenant, application code and optional boolean decision.
   */
  photoMetadataConsent: async function (request) {
    const tenant = request?.tenant, code = applicationCode(CONFIG.get("eWaste", tenant));
    if (typeof tenant !== "string" || !tenant || typeof code !== "string" || !code) return this.policyUnavailable();
    const row = await this.readPolicy(request);
    if (request.tenant !== tenant || applicationCode(CONFIG.get("eWaste", tenant)) !== code ||
      (row !== undefined && (row.tenant !== tenant || row.code !== code || row.active !== true)))
      return this.policyUnavailable();
    const hasDecision = row && Object.hasOwn(row, "photoMetadataSuggestionEnabled");
    if (hasDecision && typeof row.photoMetadataSuggestionEnabled !== "boolean") return this.policyUnavailable();
    return { tenant, applicationCode: code, enabled: hasDecision ? row.photoMetadataSuggestionEnabled : undefined };
  },
  /** Reads the exact application policy inside the routed tenant before an arrival or assignment decision. */
  settingsFor: async function (request) {
    const row = await this.readPolicy(request);
    const { arrivalRadiusOverrideMetres, ...defaults } = this.settings(request.tenant);
    const policy = row?.active === false ? undefined : row;
    const queue = policy?.reviewAssignment;
    const adoptedRadius = policy?.arrivalRadiusMetres;
    if ((adoptedRadius != null && (!Number.isSafeInteger(adoptedRadius) || adoptedRadius < 1)) ||
        (queue != null && (typeof queue.queueCode !== "string" || !/^[A-Za-z0-9_-]{1,96}$/.test(queue.queueCode) ||
          typeof queue.label !== "string" || !queue.label.trim() || queue.label.length > 160)))
      return this.policyUnavailable();
    return this.validateSettings({
      ...defaults,
      arrivalRadiusMetres: arrivalRadiusOverrideMetres ?? adoptedRadius ?? defaults.arrivalRadiusMetres,
      reviewAssignment: queue == null ? null : { queueCode: queue.queueCode, label: queue.label },
    });
  },
  /** Refuses malformed or unavailable owner data with the existing public error. */
  policyUnavailable: function () {
    return this.fail("ERR_EWASTE_JOURNEY_UNAVAILABLE", "The collection journey is temporarily unavailable.");
  },
  /** Validates effective configuration before any arrival decision. */
  validateSettings: function (policy) {
    if (
      ![
        "arrivalRadiusMetres",
        "maximumPositionAgeMs",
        "captureTimeoutMs",
      ].every((key) => Number.isFinite(policy[key]) && policy[key] > 0) ||
      !Number.isInteger(policy.nearestCentreCount) ||
      policy.nearestCentreCount < 3
    )
      this.policyUnavailable();
    return { ...policy, conversationMaximumCharacters: conversationMessageLimit(policy) };
  },
  /** Returns the owning domain facade. */
  domain: function () {
    return SERVICE.DefaultEWasteExperienceService;
  },
  /** Returns the domain-owned persistence adapter. */
  store: function () {
    return SERVICE.DefaultWastePersistenceService;
  },
  /** Returns a testable clock for freshness checks. */
  now: function () {
    return Date.now();
  },
  /** Validates a device observation without trusting a caller-provided arrival verdict. */
  position: function (value, tenant) {
    const p = value || {},
      policy = this.settings(tenant);
    if (
      !Number.isFinite(p.latitude) ||
      Math.abs(p.latitude) > 90 ||
      !Number.isFinite(p.longitude) ||
      Math.abs(p.longitude) > 180 ||
      !Number.isFinite(p.capturedAt)
    ) {
      this.fail(
        "ERR_EWASTE_POSITION_INVALID",
        "The device did not return a usable location. Please check location again.",
      );
    }
    if (
      p.capturedAt > this.now() + 5000 ||
      this.now() - p.capturedAt > policy.maximumPositionAgeMs
    )
      this.fail(
        "ERR_EWASTE_POSITION_STALE",
        "This location reading has expired. Check location again to continue.",
      );
    return {
      latitude: p.latitude,
      longitude: p.longitude,
      // Accuracy is optional observation metadata; arrival uses direct distance.
      accuracy:
        Number.isFinite(p.accuracy) && p.accuracy >= 0 ? p.accuracy : null,
      capturedAt: p.capturedAt,
    };
  },
  /** Uses Location's pure calculation without requiring its runtime on the Waste server. */
  distance: function (a, b) {
    return locationDistance.distance(a, b);
  },
  /** Maps domain errors for a trusted project adapter; request bodies cannot choose codes. */
  errorCode: function (code) {
    return code;
  },
  /** Preserves the owning persistence error contract. */
  fail: function (code, message) {
    return this.store().fail(this.errorCode(code), message);
  },
  /** Supplies channel provenance from trusted authentication context only. */
  origin: function (request) {
    return request.authData?.eWasteOrigin || { channel: "WEB" };
  },
  /**
   * Selects a centre's stored arrival distance or the effective journey default.
   * @param {Object} centre Current authorised collection centre.
   * @param {Object} policy Effective journey policy.
   * @returns {number|null} The distance in metres, or null for an invalid stored value.
   */
  arrivalRadius: function (centre, policy) {
    const distance = centre.arrivalRadiusMetres;
    if (distance === undefined) return policy.arrivalRadiusMetres;
    return Number.isSafeInteger(distance) && distance > 0 ? distance : null;
  },
  /** Verifies a freshly measured distance against the admitted centre policy. */
  withinArrivalRadius: function (centre, policy) {
    const radius = this.arrivalRadius(centre, policy);
    return radius !== null && Number.isFinite(centre.distanceMetres) && centre.distanceMetres <= radius;
  },
  /** Obtains live public collection points and their owning Location projection. */
  centres: async function (request, position, policy) {
    const result = await this.domain().experience(request, policy);
    return (result.centres || [])
      .map((centre) => {
        const coordinates = centre.location;
        if (
          !coordinates ||
          coordinates.status !== "ACTIVE" ||
          !Number.isFinite(coordinates.latitude) ||
          !Number.isFinite(coordinates.longitude)
        )
          return null;
        return Object.assign({}, centre, {
          distanceMetres: this.distance(position, coordinates),
        });
      })
      .filter(Boolean)
      .sort(
        (a, b) =>
          a.distanceMetres - b.distanceMetres || a.code.localeCompare(b.code),
      );
  },
  /** Checks location before a submission exists; closing this stage leaves no Waste record. */
  previewArrival: async function (request) {
    const position = this.position(request.payload.position, request.tenant);
    const policy = await this.settingsFor(request);
    const centres = await this.centres(request, position, policy);
    const nearby = centres.filter(centre => this.withinArrivalRadius(centre, policy));
    const choice = request.payload.collectionPointCode;
    const selected = choice
      ? nearby.find((centre) => centre.code === choice)
      : nearby.length === 1
        ? nearby[0]
        : null;
    if (choice && !selected)
      this.fail(
        "ERR_EWASTE_ARRIVAL_REQUIRED",
        "Choose a collection centre near your current location",
      );
    return {
      contractVersion: 1,
      draft: null,
      selectedCentre: selected || null,
      nearbyCentres: nearby,
      centres: centres.slice(0, policy.nearestCentreCount),
      policy: {
        arrivalRadiusMetres: selected ? this.arrivalRadius(selected, policy) : policy.arrivalRadiusMetres,
        maximumPositionAgeMs: policy.maximumPositionAgeMs,
        captureTimeoutMs: policy.captureTimeoutMs,
      },
      nextAction: selected
        ? "PHOTO"
        : nearby.length > 1
          ? "CHOOSE_CENTRE"
          : "TRAVEL",
    };
  },
  /** Applies fresh arrival policy before transient analysis and stores only a successful preparation. */
  prepareSubmission: async function (request) {
    const arrival = await this.previewArrival(request);
    if (!arrival.selectedCentre)
      this.fail(
        "ERR_EWASTE_ARRIVAL_REQUIRED",
        "Confirm your arrival before preparing the photo",
      );
    const position = this.position(request.payload.position, request.tenant);
    const prepared = await this.domain().prepareSubmission({
      ...request,
      preparationCentreCode: arrival.selectedCentre.code,
      preparationArrival: {
        position,
        collectionPointCode: arrival.selectedCentre.code,
        checkedAt: this.now(),
        distanceMetres: arrival.selectedCentre.distanceMetres,
      },
      preparationOrigin: this.origin(request),
    });
    return prepared;
  },
  /** Persists a fresh observation and the selected nearby centre on the existing owner-authorized draft. */
  arrival: async function (request) {
    const draft = await this.domain().readDraft(request);
    this.store().revision(draft, request.expectedRevision);
    const position = this.position(request.payload.position, request.tenant);
    const policy = await this.settingsFor(request);
    const centres = await this.centres(request, position, policy);
    const nearby = centres.filter(centre => this.withinArrivalRadius(centre, policy));
    const choice = request.payload.collectionPointCode;
    const selected = choice
      ? nearby.find((c) => c.code === choice)
      : nearby.length === 1
        ? nearby[0]
        : undefined;
    if (choice && !selected)
      this.fail(
        "ERR_EWASTE_ARRIVAL_REQUIRED",
        "Choose a collection centre within its allowed distance of your current location.",
      );
    const editable = [
      "DRAFT",
      "MEDIA_STAGED",
      "METADATA_SUGGESTED",
      "AWAITING_SUBMITTER_CONFIRMATION",
    ].includes(draft.submissionStatus);
    if (!editable)
      this.fail(
        "ERR_WASTE_SUBMISSION_IMMUTABLE",
        "This submission is already recorded.",
      );
    const changedCentre =
      selected &&
      draft.submittedFacts.preferredCollectionPointCode !== selected.code;
    const next = await this.store().update("wasteSubmission", request, draft, {
      submittedFacts: Object.assign(
        {},
        draft.submittedFacts,
        selected ? { preferredCollectionPointCode: selected.code } : {},
      ),
      metadata: Object.assign({}, draft.metadata, {
        arrival: selected
          ? {
              position,
              collectionPointCode: selected.code,
              checkedAt: this.now(),
              distanceMetres: selected.distanceMetres,
            }
          : null,
        ...(changedCentre
          ? SERVICE.DefaultWasteSubmissionOperationService.invalidateDraftEstimate()
          : {}),
      }),
    });
    return {
      contractVersion: 1,
      draft: next,
      selectedCentre: selected || null,
      nearbyCentres: nearby,
      centres: centres.slice(
        0,
        Math.max(3, policy.nearestCentreCount),
      ),
      policy: {
        arrivalRadiusMetres: selected ? this.arrivalRadius(selected, policy) : policy.arrivalRadiusMetres,
        maximumPositionAgeMs: policy.maximumPositionAgeMs,
        captureTimeoutMs: policy.captureTimeoutMs,
      },
      nextAction: selected
        ? "PHOTO"
        : nearby.length > 1
          ? "CHOOSE_CENTRE"
          : "TRAVEL",
    };
  },
  /** Revalidates current stored observation against current Location coordinates before evidence/submission. */
  assertArrival: async function (request, draft, policy) {
    const arrival = draft.metadata && draft.metadata.arrival;
    if (
      !arrival ||
      arrival.collectionPointCode !==
        draft.submittedFacts.preferredCollectionPointCode
    )
      this.fail(
        "ERR_EWASTE_ARRIVAL_REQUIRED",
        "Check your location at the collection centre before continuing.",
      );
    const position = this.position(arrival.position, request.tenant);
    const effective = policy ?? await this.settingsFor(request);
    const centre = (await this.centres(request, position, effective)).find(
      (c) => c.code === arrival.collectionPointCode,
    );
    if (!centre || !this.withinArrivalRadius(centre, effective))
      this.fail(
        "ERR_EWASTE_ARRIVAL_REQUIRED",
        "You need to be within the allowed distance of your selected collection centre.",
      );
    return centre;
  },
  /** Rejects early creation; the journey saves only after photo analysis succeeds. */
  createDraft: async function (request) {
    return this.fail(
      "ERR_WASTE_EVIDENCE_REQUIRED",
      "Add a photo and complete analysis before saving a submission",
    );
  },
  /** Enforces arrival before the domain attaches private Media evidence. */
  attachPhoto: async function (request) {
    await this.assertArrival(request, await this.domain().readDraft(request));
    return this.domain().attachPhoto(request);
  },
  /** Builds the editable preview automatically after provider analysis without changing final confirmation semantics. */
  analyzePhoto: async function (request) {
    await this.assertArrival(request, await this.domain().readDraft(request));
    const suggested = await this.domain().analyzePhoto(request);
    const facts =
      suggested.metadata &&
      suggested.metadata.suggestion &&
      suggested.metadata.suggestion.facts;
    if (!facts) return suggested;
    const updated = await this.domain().applyAnalysis(
      Object.assign({}, request, {
        expectedRevision: suggested.revision,
      }),
    );
    return this.prepare(
      Object.assign({}, request, { expectedRevision: updated.revision }),
    );
  },
  /** Validates essential facts and requires the domain assessment; provider failures remain retryable errors. */
  prepare: async function (request) {
    const draft = await this.domain().readDraft(request);
    this.store().revision(draft, request.expectedRevision);
    await SERVICE.DefaultWasteSubmissionOperationService.validateFacts(
      request,
      draft,
    );
    return this.domain().estimate(request);
  },
  /** Persists handoff context before confirmation so retry recovers the same receipt. */
  confirm: async function (request) {
    let draft = await this.domain().readDraft(request);
    if (
      draft.metadata.confirmationKey === request.idempotencyKey &&
      ["SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED"].includes(
        draft.submissionStatus,
      )
    )
      return draft;
    this.store().revision(draft, request.expectedRevision);
    const policy = await this.settingsFor(request);
    const centre = await this.assertArrival(request, draft, policy);
    const queue = policy.reviewAssignment;
    const instruction = policy.depositInstruction;
    if (typeof instruction !== "string" || !instruction.trim())
      this.fail(
        "ERR_EWASTE_JOURNEY_UNAVAILABLE",
        "The collection journey is temporarily unavailable.",
      );
    const label =
      typeof centre.name === "string"
        ? centre.name
        : (centre.name && centre.name.en) || centre.code;
    draft = await this.store().update("wasteSubmission", request, draft, {
      metadata: Object.assign({}, draft.metadata, {
        reviewAssignment:
          queue && queue.queueCode
            ? {
                queueCode: queue.queueCode,
                label: queue.label,
                status: "ASSIGNED",
                assignedAt: new Date(this.now()).toISOString(),
              }
            : { status: "PENDING" },
        depositInstruction: instruction.replace("{centreName}", label),
      }),
    });
    return this.domain().confirm(
      Object.assign({}, request, { expectedRevision: draft.revision }),
    );
  },
};
