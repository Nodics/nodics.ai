/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module nodics.wcms/config/properties @description Defines WCMS delivery admission and content-pack composition. @layer config @owner nodics.wcms @override Later layers may override route admission, content-pack availability, source versions and publication profile bindings. */
module.exports = {
  apiExposure: {
    categories: {
      $config: "context",
      name: "publication",
      cases: {
        STAGED: {},
        ONLINE: {
          schemaApi: { enabled: false },
          schemaMaintenance: { enabled: false },
          dataImport: { enabled: false },
          mediaManagement: { enabled: false },
        },
        OPERATIONAL: {},
      },
    },
  },
  backofficeFunctionalModuleActivationData: {
    modules: {
      "nodics.wcms": {
        dataPackages: {
          $config: "keyed",
          key: "code",
          entries: [
            { code: "cms:accessGroups", required: true, trigger: "ACTIVATION", targetModule: "profile" },
            { code: "cms:enterpriseRoles", required: true, trigger: "ACTIVATION", targetModule: "profile" },
            { code: "cms:businessAccessRoles", required: true, trigger: "ACTIVATION", targetModule: "profile" },
          ],
        },
      },
    },
  },
  "data": {
    "contentPacks": {
      "enabled": true,
      "packs": {
        "customerProjectDocumentation": {
          "source": {
            "manifestSection": "documentation"
          },
          "presentation": {
            "title": "Customer project documentation",
            "unavailableMessage": "Customer project documentation has not been installed for this environment.",
            "disabledMessage": "Documentation imports are not enabled for this environment.",
            "importAction": "Import customer project documentation",
            "updateAction": "Update customer project documentation"
          }
        }
      }
    },
    "dataReleases": {
      "contributions": {
        "$config": "keyed",
        "key": "moduleName",
        "entries": [
          {
            "moduleName": "cms",
            "sections": {
              "$config": "replace",
              "value": {
                "$config": "ref",
                "module": "cms",
                "path": "data.dataReleases.contributionDefaults.cms.processDefinitions"
              }
            }
          },
          {
            "moduleName": "media",
            "sections": {
              "$config": "replace",
              "value": {
                "$config": "ref",
                "module": "media",
                "path": "data.dataReleases.contributionDefaults.media.processDefinitions"
              }
            }
          }
        ],
        "remove": []
      },
    }
  },
};
