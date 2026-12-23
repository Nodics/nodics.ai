/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module wcmsExperience/config/properties
 * @description Configurable WCMS Experience defaults for resolver, projection, indexing, and delivery safety.
 * @layer config
 * @owner wcmsExperience
 * @override Project, environment, server, node, or tenant layers may tune limits and provider choices.
 * @property {Object} search Configures search participation for the wcmsExperience module.
 * @property {Object} wcmsExperience Controls authoring, preview, indexing and resolution of published experiences.
 * @property {Object} data Describes the release sections that other modules can select for wcmsExperience.
 */
module.exports = {
  // Search participation follows this capability, independently of runtime role labels.
  search: { wcmsExperience: { options: { enabled: true } } },
  wcmsExperience: {
    enabled: true,
    authoring: { maximumAbsolutePriority: 100000 },
    stagedPreview: {
      enabled: true,
      maximumPlacements: 100,
      maximumProjectionBytes: 262144,
      presentation: require("../src/service/localization/workflowMessages.json").privatePreviewPresentation,
    },
    resolver: {
      enabled: true,
      defaultLocale: "en-US",
      defaultChannel: "web",
      defaultDevice: "desktop",
      maxSlots: 20,
      maxComponents: 200,
      maxDepth: 10,
      fallbackTargetType: "DEFAULT",
      fallbackTargetCode: "*",
    },
    indexing: {
      mode: "OUTBOX_EVENTUAL",
      maximumPlacements: 200,
      maximumRoutes: 200,
      maximumProjectionBytes: 1048576,
      stagedAliasTemplate: "cms_experience_${site}_staged_current",
      onlineAliasTemplate: "cms_experience_${site}_online_current",
    },
    projection: {
      provider: "DISCOVERY",
      ownerType: "WCMS_EXPERIENCE",
      indexConfigurationCode: "cmsExperiencePlacement",
      indexName: "discoveryDocumentProjection",
      status: "CURRENT",
    },
    backoffice: {
      capabilityCode: "wcms-experience-studio",
      displayName: "Experience Studio",
      documentationRoute:
        "/docs/framework/wcms-experience-placement-delivery",
    },
  },
  data: {
    dataReleases: {
      contributionDefaults: {
        wcmsExperience: {
          accessDefinitions: {
            "$config": "replace",
            "value": [
              "permissionCatalogue",
              "authoringPermissions",
              "previewAccessGroups",
              "previewAccessRoles"
            ]
          },
        },
      },
    },
  },
};
