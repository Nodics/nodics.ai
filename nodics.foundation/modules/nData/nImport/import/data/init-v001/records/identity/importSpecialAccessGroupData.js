/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module import/data/init-v001/records/identity/importSpecialAccessGroupData
 * @description Defines advanced owner responsibilities; Profile retains authority and existing records on replay.
 * @owner import
 * @layer data
 * @override A separately reviewed owner release can supply replacement records for this selection and its original destination.
 */
module.exports = {
  "record0": {
    "code": "importSampleOperatorUserGroup",
    "name": "Sample Import Operator",
    "active": true,
    "parentGroups": [
      "employeeUserGroup"
    ],
    "permissions": [
      "import.sample.run",
      "import.release.view",
      "import.release.validate"
    ]
  }
};
