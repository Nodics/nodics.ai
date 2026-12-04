/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module import/test/fixtures/incrementalAcceptance/sample-v906/headers/incrementalAcceptance1Header
 * @description Second successor header for isolated conflict recovery acceptance. Test-owned only; grants no runtime or business authority.
 * @layer test
 * @owner import
 * @override Change this test fixture through a versioned successor while retaining the original receipt inputs.
 */
module.exports = {
  "import": {
    "incrementalAcceptance1": {
      "options": {
        "enabled": true,
        "schemaName": "importDefinition",
        "operation": "update",
        "tenants": [
          "default"
        ],
        "dataFilePrefix": "incrementalAcceptance1Data",
        "userGroups": [
          "adminGroup"
        ]
      },
      "query": {
        "code": "$code",
        "enabled": false,
        "description": {
          "$in": [
            "Governed acceptance predecessor",
            "Governed acceptance successor"
          ]
        }
      }
    }
  }
};
