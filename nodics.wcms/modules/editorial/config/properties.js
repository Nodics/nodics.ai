/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module editorial/config/properties
 * @description Defines Editorial authoring, delivery and publication defaults.
 * @layer config
 * @owner editorial
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} tooling Registers commands supplied by this module for the Nodics CLI.
 * @property {Object} dataResetProvider Lists editorial resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} schemaPolicies Supplies named editorial policy fragments that nDatabase merges before schema inheritance.
 * @property {Object} editorial Defines the review, publication, delivery and syndication of editorial content.
 * @property {Object} process Registers owner actions available to workflow definitions.
 * @property {Object} publish Registers editorial adapters and version readers with the publication service.
 * @property {Object} apiExposure Defines route categories for editorial. The router checks exposure separately from caller permissions.
 * @property {Object} backofficeFunctionalModuleActivationData Lists data prerequisites for activating a functional module through BackOffice.
 */
module.exports = {
  tooling: {
    commands: {
      "acceptance:editorial-live": {
        acceptanceContract: true,
        projectHome: true,
        handler: "@nTooling/node-script",
        script:
          "src/service/acceptance/defaultEditorialLiveJourneyAcceptanceService.mjs",
      },
    },
  },
  // Inert inventory; an allowed local server must explicitly select this capability.
  dataResetProvider: {
    contributions: {
      editorial: {
        serviceNames: {
          DefaultEditorialArticleLocalizationService: true,
          DefaultEditorialArticleService: true,
          DefaultEditorialArticleTaxonomyService: true,
          DefaultEditorialAuthorService: true,
          DefaultEditorialContentTypeService: true,
          DefaultEditorialCorrectionService: true,
          DefaultEditorialOnlineArticleService: true,
          DefaultEditorialPublicationReceiptService: true,
          DefaultEditorialSeriesService: true,
          DefaultEditorialTaxonomyTermService: true,
        },
      },
    },
  },

  schemaPolicies: {
    editorial: {
      tenantOwned: {
        accessGroups: {
          adminGroup: 10,
          serviceAccountUserGroup: 10,
          employeeUserGroup: 10,
        },
      },
      operational: {
        accessGroups: {
          adminGroup: 10,
          serviceAccountUserGroup: 10,
          employeeUserGroup: 10,
        },
      },
    },
  },
  editorial: {
    authoring: {
      featuredMedia: {
        presentation: require("../data/backoffice/editorialAuthoringPresentation.json").featuredMedia,
      },
      // Layer this purpose, never a customer folder/provider mapping, for an article image.
      mediaIntake: {
        contextCode: 'contentMedia',
        presentation: require("../data/backoffice/editorialAuthoringPresentation.json").mediaIntake,
      },
      maximumDraftBytes: 1048576,
      presentation: require("../data/backoffice/editorialAuthoringPresentation.json").draft,
    },
    workflow: {
      actionAuthority: {
        connectionName: null,
        publication: "OPERATIONAL",
        timeoutMs: 5000,
      },
      definitionCode: "editorialEmployeeApproval",
    },
    publication: {
      runtimeRole: { $config: "context", name: "publication" },
      targetTransportProvider: { $config: "context", name: "publication",
        cases: { STAGED: "DefaultEditorialPublicationModuleTransportService", ONLINE: null, OPERATIONAL: null } },
      maximumDependencies: 500,
      maximumProjections: 500,
      maximumProjectionBytes: 5242880,
      target: {
        moduleName: "editorial",
        publication: "ONLINE",
        connectionName: null,
      },
    },
    delivery: {
      defaultLimit: 20,
      maximumLimit: 100,
      supportedLocales: ["en", "ar"],
      supportedChannels: ["web"],
    },
    syndication: { maximumItems: 100 },

  },
  process: {
    actionAdapters: {
      definitions: {
        "editorial.applyDecision": {
          remote: {
            target: "editorial",
            targetAuthority: { publication: "STAGED" },
            apiName: "/workflow/actions/applyDecision",
            reviewedOwnerRecord: true,
            requiresCompletedTask: true,
          },
        },
        "editorial.publishApproved": {
          requiresScheduledTrigger: true,
          scheduledSubjectPermission: "editorial.publish.schedule",
          remote: {
            target: "editorial",
            targetAuthority: { publication: "STAGED" },
            apiName: "/workflow/actions/publishApproved",
          },
        },
      },
      allowedActions: [
        "nodics.process.noop",
        {
          moduleName: "editorial",
          operation: "applyDecision",
          service: "DefaultEditorialWorkflowAdapterService",
          method: "applyProcessDecision",
        },
        {
          moduleName: "editorial",
          operation: "publishApproved",
          service: "DefaultEditorialPublicationService",
          method: "applyProcessPublication",
        },
      ],
    },
  },
  publish: {
    providers: {
      domainAdapters: {
        editorial: "DefaultEditorialPublicationAdapterService",
      },
      versionProviders: {
        editorial: "DefaultEditorialPublicationVersionProviderService",
      },
    },
  },
  apiExposure: {
    categories: {
      editorialAuthoring: {
        enabled: true,
      },
      editorialPublic: {
        enabled: true,
      },
    },
  },
  backofficeFunctionalModuleActivationData: {
    "modules": {
      "nodics.wcms": {
        "dataPackages": {
          "$config": "keyed",
          "key": "code",
          "entries": [
            {
              "code": "editorial:employeeArticleReview",
              "targetModule": "workflow"
            },
            {
              "code": "editorial:editorialWorkflows",
              "targetModule": "workflow"
            }
          ]
        }
      }
    }
  },
};
