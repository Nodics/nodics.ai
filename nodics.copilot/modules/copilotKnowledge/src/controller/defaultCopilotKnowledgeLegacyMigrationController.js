/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";

/** @module copilotKnowledge/controller/DefaultCopilotKnowledgeLegacyMigrationController
 * @description Exposes the reviewed legacy source adoption on its owning runtime.
 * @layer controller @owner copilotKnowledge
 * @override A later active module can extend DefaultCopilotKnowledgeLegacyMigrationController through the controller loader using the same artifact name.
 */
module.exports = {
  /** Reviews the current legacy source snapshot for the signed employee tenant. */
  review: function (request, callback) {
    return this.migration(request, false, callback);
  },

  /** Adopts the exact source snapshot confirmed by the signed employee. */
  adopt: function (request, callback) {
    return this.migration(request, true, callback);
  },

  /** Admits the exact private request before delegating to the durable Knowledge owner. */
  migration: function (request, apply, callback) {
    const promise = Promise.resolve().then(async () => {
      const logger = SERVICE.DefaultLoggerService;
      logger.assertSensitiveRequest(request);
      request.httpResponse?.setHeader?.("Cache-Control", "no-store");
      const auth = request.authData;
      if (auth?.tokenType !== "access" || auth.principalType !== "human" ||
          auth.isSystem === true || auth.runtimeScope ||
          !auth.loginId || !auth.tenant || auth.tenant !== request.tenant ||
          !SERVICE.DefaultModuleService.isLocalModuleActive("copilotKnowledge"))
        throw new CLASSES.NodicsError("ERR_CPK_00002");
      if (SERVICE.DefaultRuntimePropertyPersistenceService?.policy()?.enabled !== true)
        throw new CLASSES.NodicsError("ERR_CPK_00026");
      const body = request.body;
      if (apply && (body?.confirmed !== true || typeof body.digest !== "string" ||
          !/^[a-f0-9]{64}$/.test(body.digest) ||
          Object.keys(body).some(key => key !== "confirmed" && key !== "digest")))
        throw new CLASSES.NodicsError("ERR_CPK_00028");
      const securityContext = SERVICE.DefaultCopilotOrchestrationService.securityContext(
        request, CONFIG.get("copilot", request.tenant) || {},
      );
      securityContext.permissions = SERVICE.DefaultSecuredRequestPipelineService.getGrantedPermissions(request);
      const input = {
        tenant: request.tenant,
        authData: auth,
        body: apply ? { confirmed: true, digest: body.digest } : {},
        securityContext,
      };
      logger.inheritRequestPrivacy(input, request);
      const data = await SERVICE.DefaultCopilotKnowledgeDefinitionService.migration(input, apply);
      return { code: "SUC_SYS_00000", data };
    });
    return callback ? promise.then(value => callback(null, value), callback) : promise;
  },
};
