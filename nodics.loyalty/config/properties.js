/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module nodics.loyalty/config/properties @description Composes Loyalty baseline data-release contributions. @layer config @owner nodics.loyalty @override Later layers may select release placement for deployment-specific programmes.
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
            "moduleName": "loyaltyProgram",
            "sections": {
              "$config": "replace",
              "value": [
                "partnerEligibilityAdministrationPermission"
              ]
            }
          },
          {
            "moduleName": "loyaltyCore",
            "sections": {
              "$config": "replace",
              "value": [
                "sample-enterprises"
              ]
            }
          },
          {
            "moduleName": "loyaltyWallet",
            "sections": {
              "$config": "ref",
              "module": "loyaltyWallet",
              "path": "data.dataReleases.contributionDefaults.loyaltyWallet.accessDefinitions"
            }
          }
        ]
      },
    },
  },
};
