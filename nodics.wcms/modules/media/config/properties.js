/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.wcms/media/config/properties
 * @description Defines provider-neutral media lifecycle configuration.
 * @layer config
 * @owner media
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} schemaPolicies Supplies named media policy fragments that nDatabase merges before schema inheritance.
 * @property {Object} publish Supplies publication workflow, delivery and reconciliation settings to the publication service.
 * @property {Object} process Registers owner actions available to workflow definitions.
 * @property {Object} tooling Registers commands supplied by this module for the Nodics CLI.
 * @property {Object} dataResetProvider Lists media resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} bodyParserHandler Registers parsers that convert supported request bodies into route input.
 * @property {Object} responseHandler Registers response writers for the content types served by this module.
 * @property {Object} media Defines storage, format, folder and upload restrictions for Media operations.
 * @property {Object} apiExposure Defines route categories for media. The router checks exposure separately from caller permissions.
 * @property {Object} backofficeApplicationInitialization Identifies media releases used by guided preparation before application activation.
 * @property {Object} data Registers media installation handlers and selectable release sections.
 */
module.exports = {
  schemaPolicies: {
    media: {
      publicationVersioned: { $config: "context", name: "publication", cases: {
        STAGED: {
          isVersionedEnabled: true,
          versionedReadMode: "CURRENT",
          backoffice: { operations: ["search", "read", "create", "update"] },
        },
        ONLINE: { isVersionedEnabled: false },
        OPERATIONAL: { isVersionedEnabled: false },
      } },
    },

  },
  publish: {
    providers: {
      domainAdapters: { media: { $config: "context", name: "publication", cases: {
        STAGED: "DefaultMediaPublicationVersionProviderService", ONLINE: null, OPERATIONAL: null,
      } } },
      versionProviders: { media: { $config: "context", name: "publication", cases: {
        STAGED: "DefaultMediaPublicationVersionProviderService", ONLINE: null, OPERATIONAL: null,
      } } },
      workflowProviders: { media: { $config: "context", name: "publication", cases: {
        STAGED: "DefaultPublicationApprovalWorkflowService", ONLINE: null, OPERATIONAL: null,
      } } },
    },
    approvalWorkflow: {
      domains: {
        media: {
          definitionCode: "mediaPublicationApproval",
          requesterBinding: "NATIVE_ACTOR",
          reviewNodeCode: "mediaReview",
          reviewPermission: "publish.lifecycle.approve",
        },
      },
    },

  },
  process: {
    actionAdapters: {
      definitions: {
        "media.applyPublicationDecision": {
          remote: {
            target: "media",
            targetAuthority: { publication: "STAGED" },
            apiName: "/workflow/actions/applyPublicationDecision",
            requiresCompletedTask: true,
          },
        },
      },
    },
  },
  tooling: {
    commands: {
      "acceptance:media-seed": {
        acceptanceContract: true,
        projectHome: true,
        handler: "@nTooling/node-script",
        script: "src/service/acceptance/defaultMediaSeedAcceptanceService.mjs",
      },
    },
  },
  // Inert inventory; an allowed local server must explicitly select this capability.
  dataResetProvider: {
    contributions: {
      media: {
        serviceNames: {
          DefaultMediaFolderService: true,
          DefaultMediaFormatService: true,
          DefaultMediaReferenceService: true,
          DefaultMediaService: true,
          DefaultMediaSetEntryService: true,
          DefaultMediaSetService: true,
        },
      },
    },
  },

  bodyParserHandler: {
    mediaMultipartUploadBodyParserHandler:
      "DefaultMediaMultipartUploadBodyParserHandlerService",
    mediaPublicationBodyParserHandler:
      "DefaultMediaPublicationBodyParserHandlerService",
  },
  responseHandler: {
    mediaContentResponseHandler: "DefaultMediaContentResponseHandlerService",
  },
  media: {
    library: {
      workspace: {}, publicationWorkspace: {},
      review: {
        maximumPreviewBytes: 5242880,
        previewMimeTypes: ['image/png', 'image/jpeg', 'image/webp', 'image/gif'],
      },
    },
    publication: {
      // Staged and Online require retained versions. Transport, rights and storage still qualify separately.
      versionProviderEnabled: null,
      runtimeRole: { $config: "context", name: "publication" },
      targetTransportProvider: { $config: "context", name: "publication",
        cases: { STAGED: "DefaultMediaPublicationModuleTransportService", ONLINE: null, OPERATIONAL: null } },
      target: {
        publication: "ONLINE",
        connectionName: null,
        connectionType: "abstract",
        timeoutMs: 30000,
        maxAttempts: 1,
      },
      source: {
        publication: "STAGED",
        connectionName: null,
        connectionType: "abstract",
        timeoutMs: 30000,
        maxAttempts: 1,
      },
      transactionModuleName: "media",
      maximumAssets: 100,
      maximumAssetBytes: 52428800,
      maximumTotalBytes: 104857600,
      maximumPublicationRequestBytes: "64mb",
      retentionDays: 7,
      garbageCollectionBatchSize: 100,
      topology: {
        policy: "PRIMARY_ONLY",
        activeLocationRole: "ACTIVE_PROD_MEDIA_LOCATION",
        replicationLocationRole: "REPLICATION_PROD_MEDIA_LOCATION",
        activeProviderCode: "",
        replicationProviderCode: "",
        replicationEnabled: false,
        strictReplication: false,
        retryDelaySeconds: 300,
        maxRetryAttempts: 10,
      },
    },
    storage: {
      defaultProvider: "local",
      defaultKeyStrategy: "tenantEnterpriseSchemaDateMedia",
      keyStrategyServices: {
        tenantEnterpriseSchemaDateMedia:
          "DefaultTenantEnterpriseSchemaDateMediaKeyStrategyService",
      },
      exposeAbsolutePath: false,
      providers: {
        local: {
          enabled: true,
          service: "DefaultLocalMediaStorageProviderService",
          basePath: "media",
          baseUrl: "/nodics/media/v0/content",
        },
        nas: {
          enabled: false,
          service: "DefaultNasMediaStorageProviderService",
          basePath: "/mnt/nodics-media",
          baseUrl: "https://media.example.com",
        },
        s3: {
          enabled: false,
          service: "DefaultS3MediaStorageProviderService",
          bucket: "",
          region: "",
          baseUrl: "",
        },
        azureBlob: {
          enabled: false,
          service: "DefaultAzureBlobMediaStorageProviderService",
          container: "",
          baseUrl: "",
        },
        gcpStorage: {
          enabled: false,
          service: "DefaultGcpMediaStorageProviderService",
          bucket: "",
          baseUrl: "",
        },
      },
    },
    customerUploads: {
      enabled: null,
      folderCode: "customerPhotos",
      maximumBytes: 5242880,
      permission: "media.customer.upload",
    },
    evidenceRead: {
      maximumBytes: 5242880,
      publicPreviewMimeTypes: [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/svg+xml",
      ],
    },
    upload: {
      maximumFileSizeBytes: 52428800,
      maximumFiles: 1,
      maximumFields: 50,
      maximumFieldSizeBytes: 1048576,
      checksumAlgorithm: "sha256",
      defaultAllowedExtensions: [
        "csv",
        "gif",
        "jpeg",
        "jpg",
        "json",
        "pdf",
        "png",
        "svg",
        "webp",
        "xls",
        "xlsx",
      ],
      defaultAllowedMimeTypes: [
        "application/json",
        "application/pdf",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "image/gif",
        "image/jpeg",
        "image/png",
        "image/svg+xml",
        "image/webp",
        "text/csv",
      ],
    },
    folders: {
      customerPhotos: {
        storagePrefix: "media/customer-photos",
        access: "PRIVATE",
        allowedExtensions: ["jpg", "jpeg", "png", "webp"],
        allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
        maximumFileSizeBytes: 5242880,
        retentionDays: 0,
      },
      default: {
        storagePrefix: "media/utility",
        access: "PRIVATE",
        allowedExtensions: [],
        allowedMimeTypes: [],
        maximumFileSizeBytes: 0,
        retentionDays: 0,
      },
      importSources: {
        storagePrefix: "import",
        access: "PRIVATE",
        allowedExtensions: ["csv", "json", "xls", "xlsx"],
        allowedMimeTypes: [
          "application/json",
          "application/vnd.ms-excel",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "text/csv",
        ],
        maximumFileSizeBytes: 52428800,
        retentionDays: 30,
      },
      exportFiles: {
        storagePrefix: "export",
        access: "PRIVATE",
        allowedExtensions: ["csv", "json", "pdf", "xls", "xlsx", "zip"],
        allowedMimeTypes: [
          "application/json",
          "application/pdf",
          "application/vnd.ms-excel",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "application/zip",
          "text/csv",
        ],
        maximumFileSizeBytes: 52428800,
        retentionDays: 30,
      },
      cmsAssets: {
        storagePrefix: "media/content",
        access: "PUBLIC",
        allowedExtensions: ["gif", "jpeg", "jpg", "pdf", "png", "svg", "webp"],
        allowedMimeTypes: [
          "application/pdf",
          "image/gif",
          "image/jpeg",
          "image/png",
          "image/svg+xml",
          "image/webp",
        ],
        maximumFileSizeBytes: 52428800,
        retentionDays: 0,
      },
      productAssets: {
        storagePrefix: "media/product",
        access: "PUBLIC",
        allowedExtensions: ["gif", "jpeg", "jpg", "pdf", "png", "webp"],
        allowedMimeTypes: [
          "application/pdf",
          "image/gif",
          "image/jpeg",
          "image/png",
          "image/webp",
        ],
        maximumFileSizeBytes: 52428800,
        retentionDays: 0,
      },
    },
    contexts: {
      dataImports: {
        sourceType: "Data imports",
        aliases: ["dataImport", "dataImports", "importSources"],
        label: "Data imports",
        description:
          "Governed files uploaded for validation and processing by nImport.",
        folderCodes: ["importSources"],
        defaultFolderCode: "importSources",
        allowedFormatCodes: ["importFile"],
        defaultFormatCode: "importFile",
        defaultModuleName: "import",
        defaultSchemaName: "mediaImport",
        targetRequired: true,
        manualUploadEnabled: true,
        storageRouteTemplate:
          "import/{tenant}/{enterprise}/{schema}/{yyyy}/{mm}/{mediaCode}.{extension}",
      },
      dataExports: {
        sourceType: "Data exports",
        aliases: ["dataExport", "dataExports", "exportFiles", "exportResults"],
        label: "Data exports",
        description:
          "Governed files generated by nExport workflows and exposed through media delivery.",
        folderCodes: ["exportFiles"],
        defaultFolderCode: "exportFiles",
        allowedFormatCodes: ["exportFile"],
        defaultFormatCode: "exportFile",
        targetRequired: true,
        manualUploadEnabled: false,
        storageRouteTemplate:
          "export/{tenant}/{enterprise}/{schema}/{yyyy}/{mm}/{mediaCode}.{extension}",
      },
      productMedia: {
        sourceType: "Product media",
        aliases: ["productMedia", "productAssets"],
        label: "Product media",
        description:
          "Reusable product assets such as catalog images, manuals, galleries, and product documents.",
        folderCodes: ["productAssets"],
        defaultFolderCode: "productAssets",
        allowedFormatCodes: [
          "original",
          "thumbnail",
          "small",
          "medium",
          "large",
          "zoom",
        ],
        defaultFormatCode: "original",
        defaultModuleName: "product",
        defaultSchemaName: "product",
        targetRequired: false,
        manualUploadEnabled: true,
        storageRouteTemplate:
          "media/product/{tenant}/{enterprise}/{schema}/{yyyy}/{mm}/{mediaCode}.{extension}",
      },
      contentMedia: {
        sourceType: "Content media",
        aliases: ["contentMedia", "cmsAssets", "contentAssets"],
        label: "Content media",
        description:
          "Reusable CMS and storefront content assets such as banners, icons, page imagery, and documents.",
        folderCodes: ["cmsAssets"],
        defaultFolderCode: "cmsAssets",
        allowedFormatCodes: ["original", "thumbnail", "desktop", "mobile"],
        defaultFormatCode: "original",
        defaultModuleName: "cms",
        defaultSchemaName: "cmsComponent",
        targetRequired: false,
        manualUploadEnabled: true,
        storageRouteTemplate:
          "media/content/{tenant}/{enterprise}/{schema}/{yyyy}/{mm}/{mediaCode}.{extension}",
      },
      utilityMedia: {
        sourceType: "Utility media",
        aliases: ["utilityMedia", "utilityFiles", "default"],
        label: "Utility media",
        description:
          "General governed files that are not owned by product, content, import, or export flows.",
        folderCodes: ["default"],
        defaultFolderCode: "default",
        allowedFormatCodes: ["original"],
        defaultFormatCode: "original",
        targetRequired: false,
        manualUploadEnabled: true,
        storageRouteTemplate:
          "media/utility/{tenant}/{enterprise}/{schema}/{yyyy}/{mm}/{mediaCode}.{extension}",
      },
    },
    formats: {
      original: {
        name: "Original",
        description: "Original uploaded media",
        formatFamily: "ORIGINAL",
      },
      thumbnail: {
        width: 256,
        height: 256,
        name: "Thumbnail",
        description: "Small preview media",
        formatFamily: "PREVIEW",
      },
      small: {
        name: "Small",
        description: "Small responsive media variant",
        formatFamily: "RESPONSIVE",
      },
      medium: {
        name: "Medium",
        description: "Medium responsive media variant",
        formatFamily: "RESPONSIVE",
      },
      large: {
        name: "Large",
        description: "Large responsive media variant",
        formatFamily: "RESPONSIVE",
      },
      zoom: {
        name: "Zoom",
        description: "High-detail zoom media variant",
        formatFamily: "PREVIEW",
      },
      desktop: {
        name: "Desktop",
        description: "Desktop presentation media",
        formatFamily: "RESPONSIVE",
      },
      mobile: {
        name: "Mobile",
        description: "Mobile presentation media",
        formatFamily: "RESPONSIVE",
      },
      importFile: {
        name: "Import file",
        description: "File staged for governed data import",
        formatFamily: "IMPORT",
      },
      exportFile: {
        name: "Export file",
        description: "File generated by governed data export",
        formatFamily: "EXPORT",
      },
    },
    referenceLookup: {
      maximumResults: 2,
      activeMediaStatuses: ["READY", "CONSUMED"],
      activeMediaSetStatuses: ["ACTIVE"],
    },
    cleanup: {
      scanBatchSize: 100,
      passiveRetentionDays: 30,
      cleanupApprovalRequired: true,
      removableStatuses: ["RETIRED", "EXPIRED"],
    },
    importSource: {
      allowedFolders: ["importSources"],
      allowedFormats: ["importFile"],
      validationOnlyFolders: ["exportFiles"],
      validationOnlyFormats: ["exportFile"],
      allowedStatuses: ["READY", "CONSUMED"],
      maximumResults: 2,
    },
    delivery: {
      enabled: true,
      allowedStatuses: ["READY", "CONSUMED"],
      publicAccessEnabled: true,
      signedAccessEnabled: false,
      privateAccessEnabled: true,
      maximumResults: 2,
      cacheControl: "public, max-age=3600",
      contentDisposition: "inline",
    },

  },
  apiExposure: {
    categories: {
      mediaDelivery: {
        enabled: true,
      },
      mediaManagement: {
        enabled: true,
      },
    },
  },
  backofficeApplicationInitialization: {
    preparationReleases: {
      media: {
        "media:mediaPublicationWorkflow": {
          "kind": "Media publication approval workflow",
          "required": true,
          "trigger": "USER"
        }
      },
    },
  },
  data: {
    dataReleases: {
      installers: { MEDIA_PUBLIC_IMAGE_SET: 'DefaultMediaSetSampleContributionService' },
    },
  },
};
