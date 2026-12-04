/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

const crypto = require("crypto");
const { isDeepStrictEqual } = require("node:util");

/**
 * @module nodics.process/modules/workflow/src/service/definition/defaultProcessDefinitionLifecycleService
 * @description Owns governed process definition draft, validation, publish, archive, and delete-draft lifecycle over generated persistence services.
 * @layer service
 * @owner workflow
 * @override Customer process overlays may override individual lifecycle methods for policy, approvals, or versioning while preserving backend validation and audit rules.
 */
const { isAcknowledgedGeneratedFind, isCompleteGeneratedFind, isConfirmedGeneratedRevisionUpdate } = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");

module.exports = {
  /**
   * Rejects malformed or non-success generated-service envelopes.
   *
   * @param {Object} response Generated-service response.
   * @returns {Object} Verified response.
   */
  assertResponse: function (response, expectedCode) {
    if (!expectedCode || response?.code !== expectedCode || [response, response.result].some(value =>
      !value || value.error || value.failed === true || value.success === false || value.acknowledged === false ||
      (value.errors !== undefined && (!Array.isArray(value.errors) || value.errors.length)))) {
      throw new CLASSES.NodicsError("ERR_PROCESS_00027", "Process definition persistence was not acknowledged");
    }
    return response;
  },

  /** Validates the generated receipt and the original tenant, filter and request bounds before exposing definitions. */
  readSelection: async function (service, input, unique = false) {
    const response = await service.get(input);
    const records = response?.result;
    const totals = [response?.count, response?.total, response?.totalCount].filter(value => value !== undefined);
    if (response?.code !== "SUC_FIND_00000" || !isAcknowledgedGeneratedFind(response) ||
        !Array.isArray(records) || records.length > input.searchOptions.pageSize ||
        totals.some(total => !Number.isSafeInteger(total) || total < records.length || total !== totals[0]) ||
        (unique && !isCompleteGeneratedFind(response, 1)) ||
        records.some(row => typeof row?.code !== "string" || !row.code ||
          (row.tenant !== undefined && row.tenant !== input.tenant) ||
          Object.entries(input.query).some(([key, value]) =>
            !key.startsWith("$") && !key.includes(".") && (value === null || typeof value !== "object") && row[key] !== value)) ||
        new Set(records.map(row => row.code)).size !== records.length)
      throw new CLASSES.NodicsError("ERR_PROCESS_00027", "Process definition selection was not confirmed");
    return records;
  },

  /**
   * Requires an exact-one generated mutation acknowledgement.
   *
   * @param {Object} response Generated-service response.
   * @returns {Object} Verified response.
   */
  assertOneWrite: function (response, expectedCode = "SUC_UPD_00000") {
    this.assertResponse(response, expectedCode);
    const confirmed = expectedCode === "SUC_DEL_00000"
      ? response.result.acknowledged === true && response.result.deletedCount === 1
      : isConfirmedGeneratedRevisionUpdate(response);
    if (!confirmed) throw new CLASSES.NodicsError("ERR_PROCESS_00027", "Process definition changed concurrently");
    return response;
  },

  /**
   * Reads exactly one fresh definition by stable code.
   *
   * @param {Object} request Nodics request context.
   * @param {string} code Definition code.
   * @returns {Promise<Object>} Fresh owner record.
   */
  readDefinition: async function (request, code) {
    const row = await this.findDefinition(request, code);
    if (!row) {
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00027",
        "Process definition identity is uncertain",
      );
    }
    return row;
  },
  /**
   * Resolves the tenant for process definition operations without crossing request authorization.
   *
   * @param {Object} request Nodics request context.
   * @returns {string} Tenant code.
   */
  getTenant: function (request) {
    const signed = request?.authData?.tenant;
    if (signed && request.tenant && signed !== request.tenant)
      throw new CLASSES.NodicsError("ERR_PROCESS_00027", "Process definition tenant does not match its authorized request");
    return request?.tenant || signed || CONFIG.get("defaultTenant") || "default";
  },

  /**
   * Resolves the authenticated actor for audit fields.
   *
   * @param {Object} request Nodics request context.
   * @returns {string|undefined} Actor identifier when available.
   */
  getActor: function (request) {
    let auth = (request && request.authData) || {};
    return auth.loginId || auth.serviceId || auth.code || auth.userId;
  },

  /**
   * Builds a generated-service request preserving tenant and authentication context.
   *
   * @param {Object} request Nodics request context.
   * @param {Object} additions Generated-service request additions.
   * @returns {Object} Generated-service request.
   */
  serviceRequest: function (request, additions) {
    return Object.assign(
      {
        tenant: this.getTenant(request),
        authData: request && request.authData,
        options: { recursive: false },
      },
      additions || {},
    );
  },

  /**
   * Returns the process definition generated service.
   *
   * @returns {Object} Generated process definition service.
   */
  definitionService: function () {
    return SERVICE.DefaultProcessDefinitionService;
  },

  /**
   * Returns the process definition version generated service.
   *
   * @returns {Object} Generated process definition version service.
   */
  versionService: function () {
    return SERVICE.DefaultProcessDefinitionVersionService;
  },

  /**
   * Normalizes a model from API body or direct service request.
   *
   * @param {Object} request Nodics request context.
   * @returns {Object} Process definition model.
   */
  modelOf: function (request) {
    return (
      (request &&
        (request.processDefinition || request.model || request.body)) ||
      {}
    );
  },

  /**
   * Validates a stable process definition code.
   *
   * @param {*} value Candidate definition code.
   * @returns {boolean} Whether the code is valid.
   */
  isCode: function (value) {
    return (
      typeof value === "string" &&
      /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(value)
    );
  },

  /**
   * Throws a process request error when a definition code is invalid.
   *
   * @param {*} code Candidate code.
   * @returns {string} Valid code.
   * @throws {CLASSES.NodicsError} When code is invalid.
   */
  assertCode: function (code) {
    if (!this.isCode(code))
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00001",
        "Process definition code is invalid",
      );
    return code;
  },

  /**
   * Finds one definition by code.
   *
   * @param {Object} request Nodics request context.
   * @param {string} code Definition code.
   * @returns {Promise<Object|undefined>} Matching definition.
   */
  findDefinition: async function (request, code) {
    const rows = await this.readSelection(this.definitionService(), this.serviceRequest(request, {
      query: { code: this.assertCode(code) }, options: { recursive: false, skipItemCache: true },
      searchOptions: { pageSize: 2, pageNumber: 1 },
    }), true);
    return rows[0];
  },

  /**
   * Requires one definition by code.
   *
   * @param {Object} request Nodics request context.
   * @param {string} code Definition code.
   * @returns {Promise<Object>} Matching definition.
   * @throws {CLASSES.NodicsError} When definition does not exist.
   */
  requireDefinition: async function (request, code) {
    let definition = await this.findDefinition(request, code);
    if (!definition)
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00002",
        "Process definition was not found",
      );
    return definition;
  },

  /**
   * Loads the latest immutable published version for one definition.
   *
   * @param {Object} request Nodics request context.
   * @param {Object} definition Process definition aggregate.
   * @returns {Promise<Object>} Latest immutable version.
   * @throws {CLASSES.NodicsError} When no published version exists.
   */
  requireLatestVersion: async function (request, definition) {
    const [version] = await this.readSelection(this.versionService(), this.serviceRequest(request, {
      query: { definitionCode: definition.code, version: Number(definition.currentVersion || 0) },
      options: { recursive: false, skipItemCache: true }, searchOptions: { pageSize: 2, pageNumber: 1 },
    }), true);
    if (!version)
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00002",
        "Process definition version was not found",
      );
    return version;
  },

  /**
   * Returns a stable checksum for an immutable published graph.
   *
   * @param {Object} definition Process definition.
   * @returns {string} SHA-256 checksum.
   */
  checksum: function (definition) {
    return crypto
      .createHash("sha256")
      .update(
        JSON.stringify({
          code: definition.code,
          version: definition.currentVersion,
          graph: definition.graph,
        }),
      )
      .digest("hex");
  },

  /**
   * Lists definitions using a bounded query.
   *
   * @param {Object} request Nodics request context.
   * @returns {Promise<Object>} Process definitions.
   */
  listDefinitions: async function (request) {
    const options = request.searchOptions || {};
    const pageSize = Math.min(Number(options.pageSize ?? options.limit ?? 100), 100);
    const pageNumber = Number(options.pageNumber ?? 1);
    if (!Number.isSafeInteger(pageSize) || pageSize < 1 || !Number.isSafeInteger(pageNumber) || pageNumber < 1 ||
        !Number.isSafeInteger(pageSize * pageNumber))
      throw new CLASSES.NodicsError("ERR_PROCESS_00006", "Process definition pagination is invalid");
    const data = await this.readSelection(this.definitionService(), this.serviceRequest(request, {
      query: request.query || {}, searchOptions: { ...options, pageSize, pageNumber },
    }));
    return { code: "SUC_PROCESS_00000", data };
  },

  /**
   * Loads a single definition by code.
   *
   * @param {Object} request Nodics request context.
   * @returns {Promise<Object>} Definition projection.
   */
  getDefinition: async function (request) {
    return {
      code: "SUC_PROCESS_00000",
      data: await this.requireDefinition(request, request.definitionCode),
    };
  },

  /**
   * Creates a draft process definition after backend graph validation.
   *
   * @param {Object} request Nodics request context.
   * @returns {Promise<Object>} Created definition.
   */
  createDefinition: async function (request) {
    let model = Object.assign({}, this.modelOf(request));
    this.assertCode(model.code);
    if (await this.findDefinition(request, model.code)) {
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00003",
        "Process definition already exists",
      );
    }
    model.active = model.active !== false;
    model.status = "DRAFT";
    model.currentVersion = 0;
    model.draftRevision = 1;
    model.validation =
      SERVICE.DefaultProcessGraphValidationService.assertValidGraph(
        model.graph,
      );
    this.assertResponse(
      await this.definitionService().save(
        this.serviceRequest(request, {
          model: model,
          options: { insertOnly: true },
        }),
      ),
      "SUC_SAVE_00000",
    );
    let saved = await this.readDefinition(request, model.code);
    if (
      saved.status !== "DRAFT" ||
      saved.currentVersion !== 0 ||
      saved.draftRevision !== 1 ||
      !isDeepStrictEqual(saved.graph, model.graph) ||
      !isDeepStrictEqual(saved.validation, model.validation)
    ) {
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00027",
        "Created process definition could not be verified",
      );
    }
    return { code: "SUC_PROCESS_00001", data: saved };
  },

  /**
   * Updates only a draft definition and revalidates the backend graph.
   *
   * @param {Object} request Nodics request context.
   * @returns {Promise<Object>} Updated definition summary.
   */
  updateDraft: async function (request) {
    let definition = await this.requireDefinition(
      request,
      request.definitionCode,
    );
    if (definition.status !== "DRAFT")
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00005",
        "Only draft process definitions can be updated",
      );
    let model = Object.assign({}, this.modelOf(request));
    delete model.code;
    delete model.status;
    delete model.currentVersion;
    model.draftRevision = Number(definition.draftRevision || 1) + 1;
    if (model.graph)
      model.validation =
        SERVICE.DefaultProcessGraphValidationService.assertValidGraph(
          model.graph,
        );
    this.assertOneWrite(
      await this.definitionService().update(
        this.serviceRequest(request, {
          query: {
            code: definition.code,
            status: "DRAFT",
            draftRevision: definition.draftRevision,
          },
          model: { $set: model },
        }),
      ),
    );
    let saved = await this.readDefinition(request, definition.code);
    if (
      saved.status !== "DRAFT" ||
      saved.draftRevision !== model.draftRevision ||
      Object.entries(model).some(
        ([key, value]) => !isDeepStrictEqual(saved[key], value),
      )
    ) {
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00027",
        "Updated process draft could not be verified",
      );
    }
    return {
      code: "SUC_PROCESS_00002",
      data: { code: definition.code, draftRevision: model.draftRevision },
    };
  },

  /**
   * Validates the current draft graph without publishing.
   *
   * @param {Object} request Nodics request context.
   * @returns {Promise<Object>} Validation result.
   */
  validateDraft: async function (request) {
    let definition = await this.requireDefinition(
      request,
      request.definitionCode,
    );
    let validation = SERVICE.DefaultProcessGraphValidationService.validateGraph(
      definition.graph,
    );
    this.assertOneWrite(
      await this.definitionService().update(
        this.serviceRequest(request, {
          query: {
            code: definition.code,
            status: definition.status,
            draftRevision: definition.draftRevision,
          },
          model: { $set: { validation: validation } },
        }),
      ),
    );
    let saved = await this.readDefinition(request, definition.code);
    if (!isDeepStrictEqual(saved.validation, validation)) {
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00027",
        "Process validation result could not be verified",
      );
    }
    if (!validation.valid) {
      throw SERVICE.DefaultProcessGraphValidationService.graphValidationError(validation);
    }
    return { code: "SUC_PROCESS_00003", data: validation };
  },

  /**
   * Publishes a valid draft as an immutable version.
   *
   * @param {Object} request Nodics request context.
   * @returns {Promise<Object>} Published version summary.
   */
  publishDraft: async function (request) {
    let definition = await this.requireDefinition(
      request,
      request.definitionCode,
    );
    if (definition.status !== "DRAFT")
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00005",
        "Only draft process definitions can be published",
      );
    let validation =
      SERVICE.DefaultProcessGraphValidationService.assertValidGraph(
        definition.graph,
      );
    let version = Number(definition.currentVersion || 0) + 1;
    let now = new Date();
    let versionModel = {
      code: definition.code + "_v" + version,
      active: true,
      name: definition.name,
      definitionCode: definition.code,
      version: version,
      status: "PUBLISHED",
      graph: definition.graph,
      designer: definition.designer,
      contributionOwner: definition.contributionOwner,
      contributionCode: definition.contributionCode,
      contributionVersion: definition.contributionVersion,
      contributionChecksum: definition.contributionChecksum,
      policy: definition.policy,
      checksum: this.checksum(
        Object.assign({}, definition, { currentVersion: version }),
      ),
      publishedBy: this.getActor(request),
      publishedAt: now,
    };
    this.assertResponse(
      await this.versionService().save(
        this.serviceRequest(request, {
          model: versionModel,
          options: { insertOnly: true },
        }),
      ),
      "SUC_SAVE_00000",
    );
    this.assertOneWrite(
      await this.definitionService().update(
        this.serviceRequest(request, {
          query: {
            code: definition.code,
            status: "DRAFT",
            currentVersion: definition.currentVersion,
            draftRevision: definition.draftRevision,
          },
          model: {
            $set: {
              status: "PUBLISHED",
              currentVersion: version,
              validation: validation,
              publishedAt: now,
            },
          },
        }),
      ),
    );
    let saved = await this.readDefinition(request, definition.code);
    if (
      saved.status !== "PUBLISHED" ||
      saved.currentVersion !== version ||
      !isDeepStrictEqual(saved.validation, validation)
    ) {
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00027",
        "Published process definition could not be verified",
      );
    }
    return {
      code: "SUC_PROCESS_00004",
      data: {
        code: definition.code,
        version: version,
        checksum: versionModel.checksum,
      },
    };
  },

  /**
   * Prepares the next editable draft from the latest immutable published version.
   *
   * @param {Object} request Nodics request context.
   * @returns {Promise<Object>} Prepared draft summary.
   */
  prepareNextDraft: async function (request) {
    let definition = await this.requireDefinition(
      request,
      request.definitionCode,
    );
    if (definition.status === "DRAFT") {
      if (Number(definition.currentVersion || 0) > 0) {
        return {
          code: "SUC_PROCESS_00006",
          data: {
            code: definition.code,
            draftRevision: definition.draftRevision,
            currentVersion: definition.currentVersion,
            status: "DRAFT",
          },
        };
      }
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00009",
        "Only published process definitions can prepare a next draft",
      );
    }
    if (definition.status !== "PUBLISHED")
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00009",
        "Only published process definitions can prepare a next draft",
      );
    let latestVersion = await this.requireLatestVersion(request, definition);
    let draftRevision = Number(definition.draftRevision || 1) + 1;
    let validation =
      SERVICE.DefaultProcessGraphValidationService.assertValidGraph(
        latestVersion.graph,
      );
    this.assertOneWrite(
      await this.definitionService().update(
        this.serviceRequest(request, {
          query: {
            code: definition.code,
            status: "PUBLISHED",
            currentVersion: definition.currentVersion,
            draftRevision: definition.draftRevision,
          },
          model: {
            $set: {
              active: true,
              status: "DRAFT",
              draftRevision: draftRevision,
              graph: latestVersion.graph,
              designer: latestVersion.designer,
              validation: validation,
              preparedFromVersion: latestVersion.version,
              preparedBy: this.getActor(request),
              preparedAt: new Date(),
            },
          },
        }),
      ),
    );
    let saved = await this.readDefinition(request, definition.code);
    if (
      saved.status !== "DRAFT" ||
      saved.draftRevision !== draftRevision ||
      saved.preparedFromVersion !== latestVersion.version ||
      !isDeepStrictEqual(saved.graph, latestVersion.graph)
    ) {
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00027",
        "Prepared process draft could not be verified",
      );
    }
    return {
      code: "SUC_PROCESS_00006",
      data: {
        code: definition.code,
        draftRevision: draftRevision,
        currentVersion: definition.currentVersion,
        preparedFromVersion: latestVersion.version,
        status: "DRAFT",
      },
    };
  },

  /**
   * Deletes a draft definition or archives a published definition without losing audit evidence.
   *
   * @param {Object} request Nodics request context.
   * @returns {Promise<Object>} Lifecycle result.
   */
  deleteOrArchive: async function (request) {
    let definition = await this.requireDefinition(
      request,
      request.definitionCode,
    );
    if (definition.status === "DRAFT") {
      if (Number(definition.currentVersion || 0) > 0) {
        let latestVersion = await this.requireLatestVersion(
          request,
          definition,
        );
        this.assertOneWrite(
          await this.definitionService().update(
            this.serviceRequest(request, {
              query: {
                code: definition.code,
                status: "DRAFT",
                currentVersion: definition.currentVersion,
                draftRevision: definition.draftRevision,
              },
              model: {
                $set: {
                  active: true,
                  status: "PUBLISHED",
                  graph: latestVersion.graph,
                  designer: latestVersion.designer,
                  validation:
                    SERVICE.DefaultProcessGraphValidationService.validateGraph(
                      latestVersion.graph,
                    ),
                  publishedAt: latestVersion.publishedAt,
                  draftDiscardedAt: new Date(),
                },
              },
            }),
          ),
        );
        let restored = await this.readDefinition(request, definition.code);
        if (
          restored.status !== "PUBLISHED" ||
          restored.currentVersion !== definition.currentVersion ||
          !isDeepStrictEqual(restored.graph, latestVersion.graph)
        ) {
          throw new CLASSES.NodicsError(
            "ERR_PROCESS_00027",
            "Discarded process draft could not be verified",
          );
        }
        return {
          code: "SUC_PROCESS_00005",
          data: {
            code: definition.code,
            status: "DRAFT_DISCARDED",
            currentVersion: definition.currentVersion,
          },
        };
      }
      this.assertOneWrite(
        await this.definitionService().remove(
          this.serviceRequest(request, {
            query: {
              code: definition.code,
              status: "DRAFT",
              currentVersion: 0,
              draftRevision: definition.draftRevision,
            },
          }),
        ),
        "SUC_DEL_00000",
      );
      return {
        code: "SUC_PROCESS_00005",
        data: { code: definition.code, status: "DELETED_DRAFT" },
      };
    }
    let archivedAt = new Date();
    this.assertOneWrite(
      await this.definitionService().update(
        this.serviceRequest(request, {
          query: {
            code: definition.code,
            status: definition.status,
            currentVersion: definition.currentVersion,
          },
          model: {
            $set: { status: "ARCHIVED", active: false, archivedAt: archivedAt },
          },
        }),
      ),
    );
    this.assertResponse(
      await this.versionService().update(
        this.serviceRequest(request, {
          query: { definitionCode: definition.code, status: "PUBLISHED" },
          model: { $set: { status: "ARCHIVED", active: false } },
          options: { recursive: true },
        }),
      ),
      "SUC_UPD_00000",
    );
    let saved = await this.readDefinition(request, definition.code);
    if (saved.status !== "ARCHIVED" || saved.active !== false) {
      throw new CLASSES.NodicsError(
        "ERR_PROCESS_00027",
        "Archived process definition could not be verified",
      );
    }
    return {
      code: "SUC_PROCESS_00005",
      data: { code: definition.code, status: "ARCHIVED" },
    };
  },

  /**
   * Lists immutable published versions for one definition.
   *
   * @param {Object} request Nodics request context.
   * @returns {Promise<Object>} Version list.
   */
  listVersions: async function (request) {
    this.assertCode(request.definitionCode);
    const data = await this.readSelection(this.versionService(), this.serviceRequest(request, {
      query: { definitionCode: request.definitionCode },
      searchOptions: { pageSize: 100, pageNumber: 1, sort: { version: -1 } },
    }));
    return { code: "SUC_PROCESS_00000", data };
  },
};
