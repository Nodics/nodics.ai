/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module wasteCollection/config/properties @description Provides Waste Collection defaults. @layer config @owner wasteCollection @override Partner modules may tune collection policies. */
module.exports = {
    // Inert inventory; an allowed local server must explicitly select this capability.
    dataResetProvider: {
        "contributions": {
            "wasteCollection": {
                "serviceNames": {
                    "DefaultWasteCollectionAcceptanceRuleService": true,
                    "DefaultWasteCollectionPointService": true,
                    "DefaultWasteCollectionPointTypeService": true,
                    "DefaultWasteCollectionPresetService": true,
                    "DefaultWasteReceiptPolicyService": true
                }
            }
        }
    },
 schemaPolicies: { wasteCollection: { operational: { accessGroups: { adminGroup: 10, serviceAccountUserGroup: 10, employeeUserGroup: 10 } } } }, backofficeApplicationInitialization: {
  preparationReleases: {
    wasteCollection: {
      "wasteCollection:collection-capabilities": {
        "kind": "Waste collection capabilities",
        "required": true,
        "trigger": "USER",
        "dataType": "core"
      }
    },
  },
},
  data: {
    dataReleases: {
      contributionDefaults: {
        wasteCollection: {
          accessDefinitions: {
            "$config": "replace",
            "value": [
              "permissionCatalogue"
            ]
          },
        },
      },
    },
  },
};
