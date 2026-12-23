/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module axis/config/properties @description Defines Axis product initialization, CMS baseline publication and BackOffice application setup defaults. @layer config @owner axis @override Later layers may override target runtimes, publication source versions and customer documentation profile bindings.
 * @property {Object} httpHardening Supplies the Axis browser origin for receivers admitting the BackOffice application.
 * @property {Object} tooling Defines the checks used to verify this module during acceptance.
 * @property {Object} axis Specifies the initialization inputs for the Axis application.
 * @property {Object} cms Configures site design, content delivery and publication for registered CMS applications.
 * @property {Object} backofficeApplicationInitialization Contributes preparation steps and selections for guided application setup.
 * @property {Object} data Registers Axis release contributions and documentation content packs for import.
 * @property {Object} backofficeRegistry Supplies the public bootstrap information required before employee sign-in.
 */

module.exports = {
  "httpHardening": {
    "cors": {
      "originEndpointDefaults": {
        "axis": { "port": 3100, "useLaunchTls": true }
      }
    }
  },
  "tooling": {
    "acceptance": {
      "applicationBootstrap": {
        "documentationPacks": {
          "axisDocumentation": {
            "profileCode": "axisdocs",
            "site": "axisDocumentationSite",
            "path": "/docs/nodics-axis"
          }
        }
      }
    }
  },
  "axis": {
    "initialization": {
      "baselineCode": "axis",
      "target": {
        "moduleName": "cms",
        "targetAuthority": { "publication": "STAGED" },
        "timeoutMs": 120000,
        "maxAttempts": 1
      }
    }
  },
  "cms": {
    "publication": {
      "baselines": {
        "axis": {
          "releaseCode": "axis:axisBaseline",
          "releaseVersion": require("../data/manifest.json").sections.axisBaseline.version,
          "rootType": "site",
          "rootCode": "axisCmsSite",
          "employeeCompositionPaths": ["/dashboard", "/lock-screen", "/schema-workbench"],
          "sourceVersion": "0"
        },
        axisdocs: {
          contentPackCode: "axisDocumentation",
          releaseVersion: require("../data/manifest.json").sections.documentation.version,
          rootCode: require("../data/manifest.json").sections.documentation.sites[0],
        },
      }
    }
  },
  "backofficeApplicationInitialization": {
    "profiles": {
      "frameworkdocs": {
        "type": "DOCUMENTATION_BUNDLE",
        "owner": "nodics.docs",
        "applicationCode": "axis",
        "siteCode": "nodicsDocumentationSite",
        "presentation": {
          "title": "Framework Documentation",
          "order": 300,
          "summary": "Framework documentation content pack and Online delivery profile.",
        },
        "enabled": null
      },
      "axisdocs": {
        "type": "DOCUMENTATION_BUNDLE",
        "owner": "axis",
        "applicationCode": "axis",
        "siteCode": "axisDocumentationSite",
        "presentation": {
          "title": "Nodics Axis Documentation",
          "order": 400,
          "summary": "Axis product documentation content pack and Online delivery profile.",
        },
        "enabled": null
      }
    }
  },
  "data": {
    "dataReleases": {
      "contributions": {
        "$config": "keyed",
        "key": "moduleName",
        "entries": [
          {
            "moduleName": "axis",
            "sections": {
              "$config": "replace",
              "value": [
                "axisBaseline"
              ]
            }
          }
        ]
      }
    },
    contentPacks: {
      packs: {
        axisDocumentation: {
          "manifestPack": "nodics.platform.axis",
          "source": {
            "type": "LOCAL_SIBLING",
            "repositoryName": "nodics.platform",
            "manifestPath": "modules/axis/data/manifest.json",
            "manifestSection": "documentation"
          },
          "presentation": {
            "title": "Nodics Axis documentation",
            "unavailableMessage": "Nodics Axis documentation has not been installed for this environment.",
            "disabledMessage": "Documentation imports are not enabled for this environment.",
            "importAction": "Import Nodics Axis documentation",
            "updateAction": "Update Nodics Axis documentation"
          }
        },
      },
    },
  },
  backofficeRegistry: {
    publicBootstrap: {
      uiComposition: {
              site: "axisCmsSite",
              catalog: "axisContentCatalog",
              defaultPublicPage: "/login",
              defaultAuthenticatedPage: "/dashboard",
              locale: "en",
              supportedLocales: ["en", "ar"],
              fallbackLocales: ["en"],
              channel: "web",
              fallbackMode: "STATIC_RECOVERY_SHELL",
            },
    },
  },
};
