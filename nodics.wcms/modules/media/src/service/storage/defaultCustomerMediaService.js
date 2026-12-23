/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
const crypto = require("node:crypto");
const { isDeepStrictEqual } = require("node:util");

const mediaPolicy = require('../../utils/utils');

/** @module media/service/defaultCustomerMediaService @description Stores immutable customer photos through existing multipart intake and provider storage, with owner-scoped reads. @layer service @owner media @override Customer upload limits and folders use layered media configuration. */
module.exports = {
  /** Returns the trusted customer identity. */
  owner: async function (request) {
    const auth = request.authData || {};
    const { tenant, loginId, entCode } = auth;
    const requestTenant = request.tenant;
    const authorization = request.authorization;
    if (auth.principalType !== "customer" || auth.tokenType !== "access" || auth.isSystem ||
        !loginId || !tenant || !entCode || (request.tenant && request.tenant !== tenant) ||
        (auth.enterpriseCode !== undefined && auth.enterpriseCode !== entCode) ||
        typeof authorization !== "string" || !/^Bearer \S+$/i.test(authorization))
      throw new CLASSES.NodicsError("ERR_MED_00007", "A customer session is required");
    const claims = structuredClone(auth);
    const response = await SERVICE.DefaultModuleService.invokeModule({
      local: false,
      secureTransport: { required: true },
      followRedirects: false,
      moduleName: "profile",
      connectionName: "profile",
      apiName: "/customer/identity",
      methodName: "GET",
      tenant,
      header: { Authorization: authorization, "X-Enterprise-Code": entCode },
      request: { tenant },
      maxAttempts: 1,
    });
    const identity = response?.data;
    if (!isDeepStrictEqual(request.authData, claims) || request.tenant !== requestTenant || request.authorization !== authorization ||
        response?.code !== "SUC_PRFL_00000" || response.success === false || response.error ||
        (response.errors !== undefined && (!Array.isArray(response.errors) || response.errors.length)) ||
        (response.responseCode !== undefined && (!Number.isInteger(Number(response.responseCode)) ||
          Number(response.responseCode) < 200 || Number(response.responseCode) >= 300)) ||
        identity?.contractVersion !== 1 || identity.tenant !== tenant || identity.enterpriseCode !== entCode ||
        identity.customer?.loginId !== loginId || typeof identity.customer.code !== "string" || !identity.customer.code.trim())
      throw new CLASSES.NodicsError("ERR_MED_00007", "Customer identity is unavailable");
    return identity.customer.code;
  },
  /** Creates a generated-service context after customer authorization. */
  context: function (request) {
    const tenant = request.tenant || request.authData.tenant || CONFIG.get("defaultTenant");
    return {
      tenant,
      authData: {
        tenant,
        entCode: request.authData?.entCode,
        principalType: "service",
        code: "customerMediaService",
        loginId: "customerMediaService",
        userGroups: ["serviceAccountUserGroup"],
        groups: ["serviceAccountUserGroup"],
      },
    };
  },
  /** Copies safe descriptor fields; physical storage addresses stay private. */
  project: function (item) {
    return {
      code: item.code,
      mimeType: item.mimeType,
      originalFileName: item.originalFileName,
      sizeBytes: item.sizeBytes,
      checksum: item.checksum,
      checksumAlgorithm: item.checksumAlgorithm,
      ownerReference: item.ownerReference,
    };
  },
  /** Accepts bounded encoded bytes for service-orchestrated customer uploads after domain preparation. Storage remains Media-owned. */
  uploadEncoded: async function (request) {
    const input = request.payload || {};
    if (Object.hasOwn(input, "owner")) throw new CLASSES.NodicsError("ERR_MED_00007", "The signed customer owns the upload");
    const owner = await this.owner(request);
    return this.uploadEncodedForOwner(request, owner, input);
  },
  /** Stores bounded encoded bytes for an already-authorized owner. */
  uploadEncodedForOwner: async function (request, owner, input) {
    const maximum = mediaPolicy.mediaPolicyInteger(CONFIG.get('media', request.tenant)?.customerUploads, 'customerUploads', 'maximumBytes');
    if (typeof input.contentBase64 !== "string" || input.contentBase64.length > Math.ceil(maximum / 3) * 4 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(input.contentBase64) || input.contentBase64.length % 4 ||
      !/^image\/(jpeg|png|webp)$/.test(input.mimeType || "") || typeof input.idempotencyKey !== "string" || input.idempotencyKey.length < 8 || input.idempotencyKey.length > 200)
      throw new CLASSES.NodicsError("ERR_MED_00007", "A supported photo and upload reference are required");
    const buffer = Buffer.from(input.contentBase64, "base64");
    if (!buffer.length || buffer.length > maximum || buffer.toString("base64") !== input.contentBase64)
      throw new CLASSES.NodicsError("ERR_MED_00007", "Photo content is invalid or too large");
    const code = "PHOTO_" + crypto.createHash("sha256").update(owner + ":" + input.idempotencyKey).digest("hex").slice(0, 32).toUpperCase();
    let existing;
    try { existing = await SERVICE.DefaultMediaReferenceLookupService.loadReference(this.context(request), "MEDIA", code); }
    catch (error) { if (error.code !== "ERR_MED_00008") throw error; }
    if (existing) {
      const checksum = crypto.createHash(existing.checksumAlgorithm || "sha256").update(buffer).digest("hex");
      if (existing.code !== code || existing.ownerType !== "CUSTOMER" || existing.ownerReference !== owner ||
          (existing.enterpriseCode && existing.enterpriseCode !== request.authData.entCode) ||
          existing.mimeType !== input.mimeType || existing.checksum !== checksum)
        throw new CLASSES.NodicsError("ERR_MED_00007", "The upload reference is already in use");
      return this.project(existing);
    }
    const extension = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[input.mimeType];
    const originalFileName = typeof input.originalFileName === "string" && input.originalFileName.length <= 255
      ? input.originalFileName.split(/[\\/]/).pop() : "item-photo." + extension;
    return this.uploadForOwner({ ...request, mediaCode: code, files: [{ buffer, mimeType: input.mimeType, sizeBytes: buffer.length,
      originalFileName, fileName: originalFileName }] }, owner);
  },
  /** Persists exactly one original photo; callers cannot select the storage path or owner. */
  upload: async function (request) {
    const owner = await this.owner(request);
    return this.uploadForOwner(request, owner);
  },
  /** Bind one intake path to the authenticated Enterprise. Legacy revocations always take precedence. */
  intakeDecision: async function (request, scopeCode) {
    const owner = SERVICE.DefaultRuntimeReceiverApprovalService;
    const tenant = request.tenant, enterpriseCode = request.authData?.entCode;
    const target = { enterpriseCode };
    const scope = [request, "media", scopeCode];
    const fail = () => { throw new CLASSES.NodicsError("ERR_MED_00007", "Customer upload access is unavailable"); };
    const check = () => {
      const auth = request.authData;
      if (!["customerUpload", "delegatedCustomerUpload"].includes(scopeCode) ||
          !tenant || tenant !== request.tenant || tenant !== auth?.tenant || !enterpriseCode ||
          auth.entCode !== enterpriseCode || (auth.enterpriseCode !== undefined && auth.enterpriseCode !== enterpriseCode) ||
          !NODICS.getActiveEnterprises().includes(enterpriseCode) || NODICS.getTenantForEnterprise(enterpriseCode) !== tenant ||
          CONFIG.get("runtimeRole")?.publication !== "STAGED" ||
          CONFIG.get("media")?.publication?.runtimeRole !== "STAGED" ||
          CONFIG.get("media")?.customerUploads?.enabled === false ||
          CONFIG.get("media", tenant)?.customerUploads?.enabled === false) fail();
    };
    check();
    const proof = await owner.open(...scope);
    if (!isDeepStrictEqual(proof.entries, []) && !isDeepStrictEqual(proof.entries, ["ENABLED"])) fail();
    const control = await owner.operationControl(...scope, target);
    const verify = async () => {
      if (await owner.assertCurrent(proof, ...scope) !== true ||
          !isDeepStrictEqual(control, await owner.operationControl(...scope, target))) fail();
      check();
    };
    await verify();
    return { target, control, verify, enabled: control.enabled ?? (proof.entries.length === 1) };
  },
  /** Inspect or change one path under the original administrator and its observed receiver revision. */
  manageIntake: async function (request, change) {
    const owner = SERVICE.DefaultRuntimeReceiverApprovalService;
    const scopeCode = request.httpRequest?.params?.scopeCode;
    const authorize = () => owner.administration(request, "mediaManagement", "media.folder.policy.manage", change,
      { moduleName: "media", scopeCode, enterpriseCode: request.authData?.entCode });
    const access = authorize();
    const command = structuredClone(request.httpRequest?.body);
    const fail = () => { throw new CLASSES.NodicsError("ERR_MED_00007", "Customer upload access could not be confirmed"); };
    const check = () => {
      if (owner !== SERVICE.DefaultRuntimeReceiverApprovalService || !isDeepStrictEqual(access, authorize()) ||
          scopeCode !== request.httpRequest?.params?.scopeCode || !isDeepStrictEqual(command, request.httpRequest?.body)) fail();
    };
    check();
    let decision = await this.intakeDecision(request, scopeCode);
    check();
    if (change) {
      if (!command || !isDeepStrictEqual(Object.keys(command).sort(), ["enabled","expectedCode","expectedRevision","reason"]) ||
          command.expectedCode !== decision.control.code || command.enabled === decision.enabled) fail();
      const { enabled, expectedRevision, reason } = command;
      const saved = await owner.changeOperationControl(request, "media", scopeCode, decision.target,
        { enabled, expectedRevision, reason }, async () => { await decision.verify(); check(); }, access);
      check();
      decision = await this.intakeDecision(request, scopeCode);
      if (!isDeepStrictEqual(saved, decision.control) || decision.enabled !== enabled) fail();
      check();
    }
    return { ...decision.target, scopeCode, enabled: decision.enabled, canChange: access.canChange,
      expectedCode: decision.control.code, revision: decision.control.revision };
  },
  /** The verified route identity selects the path. No payload can opt into delegation. */
  uploadsEnabled: async function (request, legacySelection) {
    if (legacySelection === false) return false;
    if (typeof NODICS === "undefined" || !NODICS.getModule?.("media")) return legacySelection === true;
    const auth = request.authData;
    if (auth?.tokenType !== "access" || auth.principalType !== "customer" || auth.isSystem || auth.runtimeScope) return false;
    try {
      const decision = await this.intakeDecision(request, request.submissionUpload === true ? "delegatedCustomerUpload" : "customerUpload");
      return decision.enabled;
    } catch (_) {
      return false;
    }
  },
  /** Persists exactly one original photo for an already-authorized owner. */
  uploadForOwner: async function (request, owner) {
    const media = CONFIG.get("media", request.tenant) || {},
      policy = media.customerUploads || {};
    if (!await this.uploadsEnabled(request, policy.enabled))
      throw new CLASSES.NodicsError(
        "ERR_MED_00007",
        "Customer uploads are not enabled",
      );
    const files = Array.isArray(request.files)
      ? request.files
      : Object.values(request.files || {}).flat();
    const file = files[0];
    if (
      files.length !== 1 ||
      !file ||
      !/^image\/(jpeg|png|webp)$/.test(file.mimeType || file.mimetype || "") ||
      !Buffer.isBuffer(file.buffer) ||
      file.buffer.length > mediaPolicy.mediaPolicyInteger(policy, 'customerUploads', 'maximumBytes')
    )
      throw new CLASSES.NodicsError(
        "ERR_MED_00007",
        "Choose one JPEG, PNG or WebP photo within the upload limit",
      );
    const result = await SERVICE.DefaultMediaUploadService.upload(
      Object.assign(this.context(request), {
        files: files,
        mediaCode:
          request.mediaCode || "PHOTO_" + crypto.randomUUID().replace(/-/g, "").toUpperCase(),
        folderCode: policy.folderCode,
        formatCode: "original",
        ownerType: "CUSTOMER",
        enterpriseCode: request.authData.entCode,
        ownerReference: owner,
        businessPurpose: "CUSTOMER_SUBMISSION",
        reusable: false,
      }),
    );
    return this.project(result);
  },
  /** Reads one bounded photo for its owner or an authorized staff reviewer. */
  read: async function (request) {
    const auth = request.authData || {};
    const security = SERVICE.DefaultSecuredRequestPipelineService;
    const internalServiceRead = request.internalEvidenceRead === true;
    if (internalServiceRead) {
      SERVICE.DefaultServiceTokenService.requireRuntimePrincipal(request, "media");
      if (!Array.isArray(auth.permissions) || !auth.permissions.includes("media.evidence.read"))
        throw new CLASSES.NodicsError("ERR_MED_00008", "Photo was not found");
    }
    const staff = internalServiceRead || (auth.principalType === "human" && auth.tokenType === "access" &&
      !auth.runtimeScope && !auth.isSystem && auth.tenant === request.tenant && !!auth.entCode &&
      security?.getEffectiveUserGroupCodes?.(auth.userGroups).some(g => ["adminGroup", "employeeUserGroup"].includes(g)) &&
      security.hasRoutePermission({
        ...request, router: { permission: "media.customer.read" },
      }));
    const owner = staff ? undefined : await this.owner(request);
    const context = this.context(request);
    const item = await SERVICE.DefaultMediaReferenceLookupService.loadReference(
      context,
      "MEDIA",
      request.code,
    );
    const policy = (CONFIG.get("media", context.tenant) || {}).evidenceRead || {};
    if (item.code !== request.code || (item.tenant !== undefined && item.tenant !== context.tenant) ||
        (auth.enterpriseCode !== undefined && auth.enterpriseCode !== auth.entCode) ||
        (item.enterpriseCode && item.enterpriseCode !== auth.entCode))
      throw new CLASSES.NodicsError("ERR_MED_00008", "Photo was not found");
    const publicPreview =
      (staff || (owner && auth.tokenType === "access" && auth.principalType === "customer")) &&
      item.ownerType !== "CUSTOMER" &&
      item.access === "PUBLIC" &&
      (policy.publicPreviewMimeTypes || []).includes(item.mimeType);
    if (!publicPreview && (
      item.ownerType !== "CUSTOMER" || !auth.entCode || item.enterpriseCode !== auth.entCode ||
      (!staff && item.ownerReference !== owner)
    ))
      throw new CLASSES.NodicsError("ERR_MED_00008", "Photo was not found");
    const buffer =
      await SERVICE.DefaultMediaStorageProviderRegistryService.read({
        tenant: context.tenant,
        providerCode: item.providerCode,
        storageKey: item.storageKey,
        maximumBytes: mediaPolicy.mediaPolicyInteger(policy, 'evidenceRead', 'maximumBytes'),
      });
    return Object.assign(this.project(item), {
      previewType: publicPreview ? "PUBLIC_MEDIA" : "CUSTOMER_ORIGINAL",
      contentBase64: buffer.toString("base64"),
    });
  },
};
