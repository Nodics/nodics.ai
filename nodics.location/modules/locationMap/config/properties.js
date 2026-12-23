/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module locationMap/config/properties
 * @description Defines generated configurable defaults for locationMap.
 * @layer config
 * @owner locationMap
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} dataResetProvider Lists locationMap resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} data Registers locationMap installation handlers and selectable release sections.
 * @property {Object} locationMapConfiguration Resolves map providers and public map settings from application and project selections.
 * @property {Object} schemaPolicies Supplies named locationMap policy fragments that nDatabase merges before schema inheritance.
 * @property {Object} apiExposure Defines route categories for locationMap. The router checks exposure separately from caller permissions.
 * @property {Object} backofficeApplicationInitialization Identifies locationMap releases used by guided preparation before application activation.
 */
module.exports = {
  // Inert inventory; an allowed local server must explicitly select this capability.
  dataResetProvider: {
    contributions: {
      locationMap: {
        serviceNames: {
          DefaultLocationMapControlPresetService: true,
          DefaultLocationMapLayerService: true,
          DefaultLocationMapProviderConfigurationService: true,
          DefaultLocationMapProviderService: true,
          DefaultLocationMapStylePresetService: true,
          DefaultLocationMapUsageService: true,
        },
      },
    },
  },

  data: {
    dataReleases: {
      // Profile discovers vocabulary from deployed Map peers.
      contributionDefaults: {
        locationMap: {
          accessDefinitions: { $config: "replace", value: ["permissionCatalogue"] },
        },
      },
      installers: { LOCATION_MAP_USAGE_TENANT_PIN: "DefaultLocationMapUsageTenantPinService" },
    },
  },

  locationMapConfiguration: {
    defaultSelection: {
      providerCode: "OSM",
      fallbackPolicy: "NONE",
      defaultCenterLatitude: 0,
      defaultCenterLongitude: 0,
      defaultZoom: 2,
      minimumZoom: 0,
      maximumZoom: 18,
      enabledControls: [...require("../data/core-v001/records/location/locationMapControlPresetData").record0.enabledControls],
    },
    providerDefaults: {
      OSM: {
        stylePresetCode: require("../data/core-v001/records/location/locationMapStylePresetData").record1.code,
        styleUrl: require("../data/core-v001/records/location/locationMapStylePresetData").record1.styleUrl,
      },
      MAPBOX: {
        stylePresetCode: require("../data/core-v001/records/location/locationMapStylePresetData").record0.code,
        styleUrl: require("../data/core-v001/records/location/locationMapStylePresetData").record0.styleUrl,
      },
    },
    projectOverrides: {},
    applicationOverrides: {},
    publicSurfaceCodes: null,
    refreshIntervalMs: 15000,
    providerAttributions: {
      MAPBOX: "© Mapbox · © OpenStreetMap contributors",
      OSM: "© OpenStreetMap contributors · Tiles: OpenStreetMap France",
    },
    publicUsageCodes: ["COLLECTION_CENTRE_MAP"],
    presentation: {
      defaultCategoryCode: "recycling",
      categories: [
        {
          code: "repair",
          label: "Repair",
          color: "#4CAF50",
          matchTerms: ["repair"],
        },
        {
          code: "trade-in",
          label: "Trade-in",
          color: "#2196F3",
          matchTerms: ["trade"],
        },
        {
          code: "recycling",
          label: "Recycling",
          color: "#ee9a08",
          matchTerms: ["recycling", "collection"],
        },
      ],
    },
    interaction: {
      wheelZoomMode: "MODIFIER",
      wheelStep: 1,
      wheelCooldownMs: 180,
      zoomAnimationSeconds: 0.42,
    },
  },
  schemaPolicies: {
    locationMap: {
      operational: {
        accessGroups: {
          adminGroup: 10,
          serviceAccountUserGroup: 10,
          employeeUserGroup: 10,
        },
      },
    },
  },
  apiExposure: {
    categories: {
      locationPublic: {
        enabled: true,
      },
    },
  },
  backofficeApplicationInitialization: {
    preparationReleases: {
      locationMap: {
        "locationMap:core-map-reference": {
          "kind": "Map styles and layers",
          "required": true,
          "trigger": "USER"
        }
      },
    },
  },
};
