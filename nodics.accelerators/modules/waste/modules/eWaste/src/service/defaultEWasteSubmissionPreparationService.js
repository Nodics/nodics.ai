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

/** @module eWaste/service/defaultEWasteSubmissionPreparationService @description Analyzes transient image bytes before invoking Media and Waste persistence. @owner eWaste @layer service @override Projects supply trusted arrival/centre context and retain owner, content, cancellation and idempotency checks. */
module.exports = {
  /** Validates bounded temporary image input without accepting paths, media owners or analysis from the caller. */
  photo: function (request) {
    const photo = request.payload?.photo || {};
    const maximum = CONFIG.get("eWaste", request.tenant)?.preparation?.maximumPhotoBytes;
    if (!Number.isSafeInteger(maximum) || maximum <= 0 || typeof photo.contentBase64 !== "string" ||
      photo.contentBase64.length > Math.ceil(maximum / 3) * 4 || photo.contentBase64.length % 4 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(photo.contentBase64) || !/^image\/(jpeg|png|webp)$/.test(photo.mimeType || ""))
      SERVICE.DefaultWastePersistenceService.fail("ERR_WASTE_EVIDENCE_INVALID", "Choose a supported photo within the upload limit");
    const buffer = Buffer.from(photo.contentBase64, "base64");
    if (!buffer.length || buffer.length > maximum || buffer.toString("base64") !== photo.contentBase64)
      SERVICE.DefaultWastePersistenceService.fail("ERR_WASTE_EVIDENCE_INVALID", "Photo content is invalid or too large");
    const originalFileName = typeof photo.originalFileName === "string" && photo.originalFileName.length <= 255 ? photo.originalFileName.split(/[\\/]/).pop() : undefined;
    return { mimeType: photo.mimeType, contentBase64: photo.contentBase64, originalFileName,
      checksum: crypto.createHash("sha256").update(buffer).digest("hex") };
  },
  /** Stops disconnected preparation requests before any durable records are created. */
  assertActive: function (request) {
    if (request.isCancelled?.()) SERVICE.DefaultWastePersistenceService.fail("ERR_WASTE_INPUT_INVALID", "Preparation was cancelled");
  },
  /** Reuses a successful preparation, or analyzes before writing Media/evidence/submission records. */
  prepare: async function (request) {
    const store = SERVICE.DefaultWastePersistenceService, operations = SERVICE.DefaultWasteSubmissionOperationService;
    const owner = store.customer(request), photo = this.photo(request);
    const commandCode = operations.commandCode(owner, request.idempotencyKey);
    const code = request.code || commandCode;
    const scope = () => ({ tenant: request.tenant, auth: request.authData, authorization: request.authorization, code: request.code,
      applicationCode: applicationCode(CONFIG.get("eWaste", request.tenant)),
      preparationCentreCode: request.preparationCentreCode || request.payload.collectionPointCode,
      key: request.idempotencyKey, revision: request.expectedRevision, arrival: request.preparationArrival });
    const original = structuredClone(scope());
    const check = () => {
      this.assertActive(request);
      if (!isDeepStrictEqual(original, scope())) store.fail("ERR_WASTE_INPUT_INVALID", "Preparation details changed");
    };
    const context = { ...request, applicationCode: original.applicationCode,
      preparationCentreCode: original.preparationCentreCode, preparationChecksum: photo.checksum };
    const existing = await store.one("wasteSubmission", request, code);
    check();
    if (existing) store.owned(existing, owner);
    operations.submissionSource(context, existing);
    if (operations.preparationReplay(context, existing)) return existing;
    if (request.code && !existing) store.fail("ERR_WASTE_RECORD_NOT_FOUND", "The requested record was not found");
    let analysis;
    try {
      analysis = await SERVICE.DefaultWasteMetadataAnalysisService.inspect({ ...request, photo }, existing,
        original => SERVICE.DefaultEWasteJourneyService.photoMetadataConsent(original));
    } catch (error) {
      if (!SERVICE.DefaultWasteMetadataAnalysisService.isRecognitionUnavailable?.(error)) throw error;
      analysis = await SERVICE.DefaultWasteMetadataAnalysisService.manualReviewAnalysis({ ...request, photo }, existing);
    }
    check();
    await operations.validateFacts(request, { submittedFacts: { ...analysis.proposal, preferredCollectionPointCode: original.preparationCentreCode } });
    check();
    // Media resolves the same signed customer through Profile. Never send a selectable owner.
    const auth = request.authData;
    if (auth.principalType !== "customer" || auth.tokenType !== "access" || auth.tenant !== request.tenant ||
        !auth.entCode || auth.isSystem || auth.runtimeScope || !/^Bearer \S+$/i.test(request.authorization))
      store.fail("ERR_WASTE_EVIDENCE_INVALID", "Customer authorization is required");
    const response = await SERVICE.DefaultModuleService.invokeModule({
      header: { Authorization: request.authorization, "X-Enterprise-Code": auth.entCode },
      secureTransport: { required: true },
      followRedirects: false,
      local: false, moduleName: "media", connectionName: "wcms",
      targetAuthority: SERVICE.DefaultEWasteExperienceService.targetAuthority("wcms", request.tenant),
      apiName: "/submission/photos/encoded", methodName: "POST",
      tenant: request.tenant, request: { tenant: request.tenant }, timeoutMs: 30000, maxAttempts: 1,
      requestBody: { mimeType: photo.mimeType, contentBase64: photo.contentBase64, originalFileName: photo.originalFileName, idempotencyKey: commandCode + ":" + photo.checksum },
    });
    const media = SERVICE.DefaultEWasteExperienceService.unwrap(response);
    check();
    const algorithm = media?.checksumAlgorithm ?? "sha256";
    const checksum = algorithm === "sha256" ? photo.checksum : crypto.getHashes().includes(algorithm)
      ? crypto.createHash(algorithm).update(Buffer.from(photo.contentBase64, "base64")).digest("hex") : null;
    if (!checksum || media?.checksum !== checksum || media.mimeType !== photo.mimeType ||
        media.ownerReference !== owner.code || !media.code || (media.tenant !== undefined && media.tenant !== original.tenant))
      store.fail("ERR_WASTE_EVIDENCE_INVALID", "Media did not confirm the submitted photo");
    return operations.createPrepared({ ...context, mediaDescriptor: media, preparedAnalysis: analysis });
  },
};
