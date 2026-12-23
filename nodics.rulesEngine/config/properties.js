/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module nodics.rulesEngine/config/properties @description Composes process-owned policy approval data-release contributions. @layer config @owner nodics.rulesEngine @override Later layers explicitly select source sections; destination owners retain admission.
 * @property {Object} data Contributes release selections consumed by nImport during initialization.
 */
module.exports = {
  data: {
    dataReleases: {
      "contributions": {
        "$config": "keyed",
        "key": "moduleName",
        "entries": [
          {
            "moduleName": "rulesApi",
            "sections": {
              "$config": "replace",
              "value": [
                "rulesPolicyApproval"
              ]
            }
          }
        ]
      },
    },
  },
};
