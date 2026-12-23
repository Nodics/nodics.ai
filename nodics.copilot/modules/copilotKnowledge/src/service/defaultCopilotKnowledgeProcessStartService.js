/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics - Copyright (c) 2026. Governed by the root LICENSE. */
"use strict";
/** Fixed request identifiers shared by dispatch and service discovery. */
const { startKnowledgeRefresh } = require("../utils/utils");

/** @module copilotKnowledge/service/DefaultCopilotKnowledgeProcessStartService
 * @description Shared single-dispatch Process start transport for already-authorized source events and employee refresh commands.
 * @layer service @owner copilotKnowledge
 * @override Callers must select and recheck current authority; preserve strict acknowledgements, exact identity and no transport retry.
 */
module.exports = {
  /** Starts an owner-authorized stable identity through nService, accepting only exact Process evidence. @param {Object} request Verified caller request. @param {Object} selected Knowledge-owned assignment and target. @returns {Promise<Object>} Minimized Process receipt. */
  start: async function (request, selected) {
    if (selected?.target?.publication !== "OPERATIONAL")
      throw new CLASSES.NodicsError("ERR_CPK_00024");
    const response = await SERVICE.DefaultModuleService.invokeModule({
      requireInternalAuth: true,
      ...startKnowledgeRefresh(),
      local: false,
      connectionName: selected.target.connectionName,
      targetAuthority: selected.target.authority || { publication: selected.target.publication },
      secureTransport: { required: true }, followRedirects: false,
      tenant: request.tenant,
      header: { tenant: request.tenant },
      timeoutMs: selected.target.timeoutMs,
      maxAttempts: 1,
      requestBody: {
        sourceModule: selected.target.sourceModule || "copilotApi",
        definitionCode: selected.definitionCode,
        version: selected.version,
        instanceCode: selected.instanceCode,
        context: {
          sourceCode: selected.sourceCode,
          expectedPolicyDigest: selected.sourcePolicyDigest,
        },
      },
    });
    const instance = response?.data?.instance;
    if (
      !["SUC_PROCESS_00007", "SUC_PROCESS_00000"].includes(response?.code) ||
      [response, response?.data, instance].some(
        (value) =>
          !value ||
          value.error ||
          value.success === false ||
          value.acknowledged === false ||
          (value.errors !== undefined &&
            (!Array.isArray(value.errors) || value.errors.length)),
      ) ||
      !instance ||
      instance.code !== selected.instanceCode ||
      instance.definitionCode !== selected.definitionCode ||
      instance.version !== selected.version ||
      instance.startCompleted !== true ||
      instance.context?.sourceCode !== selected.sourceCode ||
      instance.context?.expectedPolicyDigest !== selected.sourcePolicyDigest
    )
      throw new CLASSES.NodicsError("ERR_CPK_00024");
    return {
      contractVersion: 1,
      state: "START_ACKNOWLEDGED",
      instanceCode: selected.instanceCode,
      definitionCode: selected.definitionCode,
      version: selected.version,
      sourceCode: selected.sourceCode,
      sourcePolicyDigest: selected.sourcePolicyDigest,
      evidence: "PROCESS_INSTANCE",
    };
  },
};
