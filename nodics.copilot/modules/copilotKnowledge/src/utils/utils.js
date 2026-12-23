/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module copilotKnowledge/src/utils/utils
 * @description Constrain Workflow refresh to active Knowledge ingestion paths.
 * @layer module
 * @owner copilotKnowledge
 * @override Later active modules may extend or replace this registry through Nodics layering.
 */
const { serviceClient } = require("../../../../../nodics.foundation/modules/nService/src/utils/utils");

module.exports = {
  /** Only selected manual or event refresh can start Knowledge ingestion through Workflow. */
  startKnowledgeRefresh: serviceClient(() => require("../../../../../nodics.process/modules/workflow/src/utils/utils").workflowInstanceStart(), {
    when: d => {
      if (!d.local('copilotApi') || d.setting('copilotApi', 'copilot', 'api.enabled') !== true) return false;
      const setting = path => d.setting('copilotKnowledge', 'copilot', 'knowledge.' + path);
      const { hasRefreshEntries } = module.exports;
      return setting('workflowRefresh.enabled') === true && hasRefreshEntries(setting('workflowRefresh.assignments')) &&
        (setting('workflowRefresh.manualEnabled') === true ||
          (setting('eventRefresh.enabled') === true && hasRefreshEntries(setting('eventRefresh.publishers'))));
    },
  }),
  /** An empty or oversized list cannot admit a refresh. Each request still verifies its own exact match. */
  hasRefreshEntries: function (entries) {
    return Array.isArray(entries) && entries.length > 0 && entries.length <= 100;
  },
};
