/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nodics.docs/test/fixtures/releaseZeroLibraryReview/payload/nodics.docs/data/docs-v001/headers/007_nodicsDocumentationRelease007ContentPackHeader
 * @owner nodics.docs
 * @layer test
 * @override Use a successor fixture to review a new release. Preserve the original member for checksum replay.
 *  @description Imports module-owned documentation Media followed by CMS records. */
module.exports = {
  "media": {
    "nodicsDocumentationMediaData": {
      "options": {
        "enabled": true,
        "schemaName": "media",
        "operation": "saveAll",
        "dataFilePrefix": "nodicsDocumentationMediaData"
      },
      "query": {
        "code": "$code"
      }
    }
  },
  "cms": {
    "nodicsDocumentationRelease004NodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "nodicsDocumentationRelease004NodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nodicsDocumentationRelease007PageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "nodicsDocumentationRelease007PageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nodicsDocumentationRelease007PublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "nodicsDocumentationRelease007PublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nodicsDocumentationRelease007SearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "nodicsDocumentationRelease007SearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nodicsDocumentationRelease007ComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "nodicsDocumentationRelease007ComponentData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nodicsDocumentationPageData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPage",
        "operation": "saveAll",
        "dataFilePrefix": "nodicsDocumentationPageData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nodicsDocumentationRouteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageRoute",
        "operation": "saveAll",
        "dataFilePrefix": "nodicsDocumentationRouteData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nodicsDocumentationSiteData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsSite",
        "operation": "saveAll",
        "dataFilePrefix": "nodicsDocumentationSiteData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nodicsDocumentationProductData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationProduct",
        "operation": "saveAll",
        "dataFilePrefix": "nodicsDocumentationProductData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nodicsDocumentationAccessPolicyData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationAccessPolicy",
        "operation": "saveAll",
        "dataFilePrefix": "nodicsDocumentationAccessPolicyData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nodicsDocumentationNavigationData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNavigation",
        "operation": "saveAll",
        "dataFilePrefix": "nodicsDocumentationNavigationData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nodicsDocumentationRelease004DashboardData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationDashboard",
        "operation": "saveAll",
        "dataFilePrefix": "nodicsDocumentationRelease004DashboardData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nodicsDocumentationLegacyNavigationCleanupData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "remove",
        "dataFilePrefix": "nodicsDocumentationLegacyNavigationCleanupData"
      },
      "query": {
        "product": "nodicsDocumentationProduct",
        "navigation": "nodicsDocumentationNavigation",
        "nodeLevel": {
          "$in": [
            "GROUP",
            "SUBGROUP",
            "TOPIC"
          ]
        }
      }
    },
    "nodicsDocumentationTypeCodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsTypeCode",
        "operation": "saveAll",
        "dataFilePrefix": "nodicsDocumentationTypeCodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nodicsDocumentationRendererData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsTypeCode2Renderer",
        "operation": "saveAll",
        "dataFilePrefix": "nodicsDocumentationRendererData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nodicsDocumentationSlotData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsSlotDefinition",
        "operation": "saveAll",
        "dataFilePrefix": "nodicsDocumentationSlotData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nodicsDocumentationTemplateBootstrapData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageTemplate",
        "operation": "saveAll",
        "dataFilePrefix": "nodicsDocumentationTemplateBootstrapData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nodicsDocumentationTemplateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsPageTemplate",
        "operation": "saveAll",
        "dataFilePrefix": "nodicsDocumentationTemplateData"
      },
      "query": {
        "code": "$code"
      }
    }
  }
};
