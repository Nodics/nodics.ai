/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/config/properties
 * @description Reserved CMS property contribution for module-level content configuration defaults.
 * @layer config
 * @owner cms
 * @override Project modules may provide later property contributions for CMS rendering, data, and integration settings.
 * @property {Object} process Registers owner actions available to workflow definitions.
 * @property {Object} tooling Registers module commands and checks available to the tooling runner.
 * @property {Object} dataResetProvider Lists cms resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} bodyParserHandler Registers parsers that convert supported request bodies into route input.
 * @property {Object} cms Configures site design, content delivery and publication for registered CMS applications.
 * @property {Object} publish Registers cms adapters and version readers with the publication service.
 * @property {Object} apiExposure Defines route categories for cms. The router checks exposure separately from caller permissions.
 * @property {Object} backofficeApplicationInitialization Identifies cms releases used by guided preparation before application activation.
 * @property {Object} data Lists CMS access definitions for eligible Profile receivers.
 */
module.exports = {
  process: {
    actionAdapters: {
      definitions: {
        "cms.applyPublicationDecision": {
          moduleName: "cms",
          operation: "applyPublicationDecision",
          service: "DefaultProcessPublicationDecisionCallbackService",
          method: "applyPublicationDecision",
          requiresCompletedTask: true,
          callbackTarget: { targetAuthority: { publication: "STAGED" }, timeoutMs: 10000, maxAttempts: 2 },
        },
      },
    },
  },
  tooling: {
    commands: {
      "acceptance:guided-initialization": {
        projectHome: true,
        description:
          "Verify governed initialization, idempotency, normal Process approval and Online delivery.",
        acceptanceContract: true,
        handler: "@nTooling/node-script",
        script:
          "src/service/acceptance/defaultGuidedInitializationAcceptanceService.mjs",
      },
    },
    acceptance: {
      guidedInitialization: {
        runtime: {
          role: "WCMS_STAGED",
        },
        profileTemplate: "wcmsFoundation",
        requestTimeoutMs: 30000,
        initializationTimeoutMs: 360000,
      },
    },
  },
  // Inert inventory; an allowed local server must explicitly select this capability.
  dataResetProvider: {
    contributions: {
      cms: {
        serviceNames: {
          DefaultCmsComponentDetailService: true,
          DefaultCmsComponentLocalizationService: true,
          DefaultCmsComponentMediaService: true,
          DefaultCmsComponentService: true,
          DefaultCmsComponentTypeGroupService: true,
          DefaultCmsDocumentationAccessPolicyService: true,
          DefaultCmsDocumentationDashboardService: true,
          DefaultCmsDocumentationNavigationService: true,
          DefaultCmsDocumentationNodeService: true,
          DefaultCmsDocumentationPageService: true,
          DefaultCmsDocumentationProductService: true,
          DefaultCmsDocumentationPublicationStateService: true,
          DefaultCmsDocumentationSearchMetadataService: true,
          DefaultCmsMigrationAuditService: true,
          DefaultCmsNavigationNodeService: true,
          DefaultCmsOnlinePublicationPointerService: true,
          DefaultCmsPageRouteService: true,
          DefaultCmsPageService: true,
          DefaultCmsPageTemplateService: true,
          DefaultCmsPublicationDeploymentReceiptService: true,
          DefaultCmsPublicationEventOutboxService: true,
          DefaultCmsPublicationManifestService: true,
          DefaultCmsRestrictionService: true,
          DefaultCmsRestrictionTypeService: true,
          DefaultCmsSiteService: true,
          DefaultCmsSlotDefinitionService: true,
          DefaultCmsTypeCode2RendererService: true,
          DefaultCmsTypeCodeService: true,
        },
      },
    },
  },

  bodyParserHandler: {
    cmsPublicationBodyParserHandler:
      "DefaultCmsPublicationBodyParserHandlerService",
  },
  cms: {
    designerAuthoring: {
      maximumCompositionDepth: 6,
      maximumCompositionComponents: 100,
      nestedSlot: "default",
      requireNavigationForPublish: false,
      draftDefaults: {},
      componentKinds: [],
      presentation: require("../data/backoffice/designerAuthoringPresentation.json"),
    },
    delivery: {
      maximumKnowledgePageBytes: 1048576,
      defaultLocale: "default",
      defaultChannel: "web",
      maxDepth: 12,
      maxComponents: 500,
      mediaDeliveryBaseUrl: "/nodics/media/v0/content",
      cacheResourceNames: ["resolvePublicPage", "resolveAuthenticatedPage"],
      authenticatedPermission: "cms.delivery.authenticated.read",
    },
    localization: {
      supportedLocales: ["en", "ar"],
      defaultLocale: "en",
      fallbackLocales: ["en"],
      legacyRouteLocale: "default",
      allowLegacySharedProperties: true,
      maximumLocalizedProperties: 100,
    },
    storefrontContext: {
      headerName: "x-nodics-storefront-context",
      bindingHeaderName: "x-nodics-storefront-binding",
      moduleName: "storefront",
      apiVersion: "v0",
      apiName: "/context/introspect",
      preferLocal: true,
      requestTimeoutMs: 1000,
      maximumAttempts: 1,
      maximumResponseBytes: 32768,
    },
    renderer: {
      keyPattern: "^[a-z][A-Za-z0-9]*(\\.[A-Za-z][A-Za-z0-9-]*)+$",
      prohibitedSchemes: ["http:", "https:", "javascript:", "data:", "file:"],
    },
    navigation: { maxParentDepth: 50 },
    mediaReference: {
      moduleName: "media",
      apiVersion: "v0",
      apiName: "/references/media/validate",
      requestTimeoutMs: 2000,
      maximumAttempts: 2,
      maximumReferencesPerComponent: 200,
      roles: [
        "primary",
        "background",
        "thumbnail",
        "icon",
        "gallery",
        "document",
        "video",
        "mobile",
        "desktop",
      ],
      localePattern: "^[A-Za-z]{2,3}(?:[-_][A-Za-z0-9]{2,8})*$",
    },
    migration: {
      version: 1,
      rendererMappings: require("../data/migration/legacyRendererMappings.json"),
      routeMappings: [],
      identifierMappings: [],
    },
    publication: {
      enabled: null,
      maximumDeploymentRequestBytes: "64mb",
      runtimeRole: { $config: "context", name: "publication" },
      maxDependencies: 500,
      maxBundleDependencies: 10000,
      maxDepth: 12,
      maxBundleRoutes: 200,
      siteBundleChunkThresholdBytes: 50331648,
      manifestService: "DefaultCmsPublicationManifestOrchestrationService",
      targetTransportProvider: { $config: "context", name: "publication",
        cases: { STAGED: "DefaultCmsPublicationModuleTransportService", ONLINE: null, OPERATIONAL: null } },
      transactionModuleName: "cms",
      outbox: {
        batchSize: 100,
        maximumAttempts: 10,
        leaseMs: 30000,
        startupReconciliation: true,
      },
      mediaReplicationRetry: { maximumQueueRecords: 25 },
      mediaGarbageCollection: {
        maximumPointers: 1000,
        maximumProtectedManifests: 1000,
      },
      baselines: {},
      workflow: {
        target: {
          moduleName: "workflow",
          publication: "OPERATIONAL",
          connectionName: null,
          timeoutMs: 10000,
          maxAttempts: 2,
        },
      },
      target: {
        moduleName: "cms",
        publication: "ONLINE",
        connectionName: null,
        timeoutMs: 30000,
        maxAttempts: 3,
        maxManifestBytes: 67108864,
        supportedContractVersions: [0, 1, 2, 3],
      },
      rootTypes: {
        pageRoute: {
          service: "DefaultCmsPageRouteService",
        },
        site: {
          service: "DefaultCmsSiteService",
        },
      },
    },

  },
  publish: {
    providers: {
      domainAdapters: { cms: "DefaultCmsPublicationAdapterService" },
      versionProviders: { cms: "DefaultCmsPublicationVersionProviderService" },
      workflowProviders: {
        cms: "DefaultCmsPublicationWorkflowService",
      },
    },
  },
  apiExposure: {
    categories: {
      cmsAuthoring: { enabled: true },
      cmsDelivery: { enabled: true },
    },
  },
  backofficeApplicationInitialization: {
    preparationReleases: {
      cms: {
        "cms:accessGroups": {
          "kind": "Content management access definitions",
          "required": true,
          "trigger": "USER"
        },
        "cms:enterpriseRoles": {
          "kind": "Content management access definitions",
          "required": true,
          "trigger": "USER"
        },
        "cms:businessAccessRoles": {
          "kind": "Content management access definitions",
          "required": true,
          "trigger": "USER"
        }
      },
    },
  },
  data: {
    dataReleases: {
      contributionDefaults: {
        cms: {
          accessDefinitions: {
            "$config": "replace",
            "value": [
              "permissionCatalogue",
              "accessGroups",
              "enterpriseRoles",
              "businessAccessRoles",
              "businessAccessGroups",
              "publicationReviewPermissions",
              "publicationReviewGroups",
              "publicationReviewRoles"
            ]
          },
        },
      },
    },
  },
};
