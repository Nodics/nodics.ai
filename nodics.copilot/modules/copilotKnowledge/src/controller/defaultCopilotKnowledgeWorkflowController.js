/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";

/** @module copilotKnowledge/controller/DefaultCopilotKnowledgeWorkflowController
 * @description Receives private, service-authenticated Process action callbacks for Knowledge.
 * @layer controller @owner copilotKnowledge
 * @override A later active module can extend DefaultCopilotKnowledgeWorkflowController through the controller loader using the same artifact name.
 */
module.exports = {
  /** Preserves the original signed request and delegates its opaque Process handles to Knowledge. */
  refresh: function (request, callback) {
    const promise = Promise.resolve().then(async () => {
      SERVICE.DefaultLoggerService.assertSensitiveRequest(request);
      request.httpResponse?.setHeader?.("Cache-Control", "no-store");
      const data = await SERVICE.DefaultCopilotKnowledgeWorkflowService.refreshOwned(request);
      return { code: "SUC_SYS_00000", data };
    });
    return callback ? promise.then(value => callback(null, value), callback) : promise;
  },
};
