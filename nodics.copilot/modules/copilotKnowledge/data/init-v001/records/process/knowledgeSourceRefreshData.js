/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";

/** @module copilotKnowledge/data/knowledgeSourceRefreshData
 * @description Explicitly selectable definition for a single recorded Knowledge-owned source refresh.
 * @layer data @owner copilotKnowledge
 * @override Preserve immutable definition identity, bounded input and single-attempt execution.
 */
module.exports = {
  definitions: [{
    code: "knowledgeSourceRefresh",
    name: "Knowledge source refresh",
    description: "Refresh one approved Knowledge source and record the original outcome.",
    category: "knowledge",
    ownerModule: "copilotKnowledge",
    policy: { contextAllowlist: ["sourceCode", "expectedPolicyDigest"] },
    graph: {
      nodes: [
        { code: "start", type: "START", name: "Start" },
        {
          code: "refresh", type: "ACTION", name: "Refresh knowledge",
          action: { moduleName: "copilotKnowledge", operation: "refreshKnowledge" },
          retry: { maximumAttempts: 1, delayMs: 0 },
        },
        { code: "end", type: "END", name: "End" },
      ],
      transitions: [
        { code: "start_refresh", source: "start", target: "refresh" },
        { code: "refresh_end", source: "refresh", target: "end" },
      ],
    },
  }],
};
