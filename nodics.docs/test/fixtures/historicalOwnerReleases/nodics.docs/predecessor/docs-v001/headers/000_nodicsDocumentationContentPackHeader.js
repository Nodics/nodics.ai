/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nodics.docs/test/fixtures/historicalOwnerReleases/nodics.docs/predecessor/docs-v001/headers/000_nodicsDocumentationContentPackHeader
 * @layer test
 * @owner nodics.docs
 * @override Add new reviewed data in a successor fixture and retain this historical source for exact replay.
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
    "nodicsDocumentationNodeData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationNode",
        "operation": "saveAll",
        "dataFilePrefix": "nodicsDocumentationNodeData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nodicsDocumentationPageMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPage",
        "operation": "saveAll",
        "dataFilePrefix": "nodicsDocumentationPageMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nodicsDocumentationPublicationStateData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationPublicationState",
        "operation": "saveAll",
        "dataFilePrefix": "nodicsDocumentationPublicationStateData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nodicsDocumentationSearchMetadataData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationSearchMetadata",
        "operation": "saveAll",
        "dataFilePrefix": "nodicsDocumentationSearchMetadataData"
      },
      "query": {
        "code": "$code"
      }
    },
    "nodicsDocumentationComponentData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsComponent",
        "operation": "saveAll",
        "dataFilePrefix": "nodicsDocumentationComponentData"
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
    "nodicsDocumentationDashboardData": {
      "options": {
        "enabled": true,
        "schemaName": "cmsDocumentationDashboard",
        "operation": "saveAll",
        "dataFilePrefix": "nodicsDocumentationDashboardData"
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
