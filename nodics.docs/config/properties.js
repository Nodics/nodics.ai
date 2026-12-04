/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nodics.docs/config/properties
 * @description Defines documentation-content package metadata without enabling runtime APIs or server behavior.
 * @layer config
 * @owner nodics.docs
 * @override Projects may contribute their own documentation packs through project-owned modules or repositories.
 */
const frameworkDocumentation = require("../data/manifest.json").sections.documentation;

const frameworkManifestSource = {
  type: "LOCAL_SIBLING",
  repositoryName: "nodics.ai",
};
const frameworkDocumentationSource = {
  ...frameworkManifestSource,
  manifestPath: "nodics.docs/data/manifest.json",
  manifestSection: "documentation",
  manifestPack: "nodics.docs",
};
const frameworkDocumentationApplication = {
  applicationCode: "axis",
  siteCode: frameworkDocumentation.sites[0],
};
const frameworkPublicationRoot = {
  rootType: "site",
  rootCode: frameworkDocumentationApplication.siteCode,
  sourceVersion: "0",
};

module.exports = {
  "tooling": {
    "acceptance": {
      "applicationBootstrap": {
        "documentationPacks": {
          "nodicsDocumentation": {
            "profileCode": "frameworkdocs",
            "site": frameworkDocumentationApplication.siteCode,
            "path": "/docs/framework"
          }
        }
      }
    }
  },
  "data": {
    "contentPacks": {
      "packs": {
        "apparelProductDocumentation": {
          "manifestPack": "apparelProduct",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "Agora catalog documentation"
          }
        },
        "domainCommerceCoreDocumentation": {
          "manifestPack": "domainCommerceCore",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "domainCommerceCore Documentation"
          }
        },
        "nexus_webDocumentation": {
          "manifestPack": "nexus.web",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "nexus.web Documentation"
          }
        },
        "eWasteDocumentation": {
          "manifestPack": "eWaste",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "eWaste Documentation"
          }
        },
        "commerceSearchCoreDocumentation": {
          "manifestPack": "commerceSearchCore",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "commerceSearchCore Documentation"
          }
        },
        "promotionDocumentation": {
          "manifestPack": "promotion",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": { "title": "Promotion Documentation" }
        },
        "cartDocumentation": {
          "manifestPack": "cart",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": { "title": "Cart Documentation" }
        },
        "digitalCoreDocumentation": {
          "manifestPack": "digitalCore",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": { "title": "Digital Commerce Documentation" }
        },
        "inventoryDocumentation": {
          "manifestPack": "inventory",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "inventory Documentation"
          }
        },
        "pricingDocumentation": {
          "manifestPack": "pricing",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "pricing Documentation"
          }
        },
        "productDocumentation": {
          "manifestPack": "product",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "product Documentation"
          }
        },
        "shoppingListDocumentation": {
          "manifestPack": "shoppingList",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "shoppingList Documentation"
          }
        },
        "checkoutCoreDocumentation": {
          "manifestPack": "checkoutCore",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "checkoutCore Documentation"
          }
        },
        "orderDocumentation": {
          "manifestPack": "order",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "order Documentation"
          }
        },
        "fulfillmentCoreDocumentation": {
          "manifestPack": "fulfillmentCore",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "fulfillmentCore Documentation"
          }
        },
        "paymentCoreDocumentation": {
          "manifestPack": "paymentCore",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "paymentCore Documentation"
          }
        },
        "commsCoreDocumentation": {
          "manifestPack": "commsCore",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "commsCore Documentation"
          }
        },
        "copilotCapabilityDocumentation": {
          "manifestPack": "copilotCapability",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "copilotCapability Documentation"
          }
        },
        "copilotConversationDocumentation": {
          "manifestPack": "copilotConversation",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "copilotConversation Documentation"
          }
        },
        "copilotKnowledgeDocumentation": {
          "manifestPack": "copilotKnowledge",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "copilotKnowledge Documentation"
          }
        },
        "copilotWorkbenchDocumentation": {
          "manifestPack": "copilotWorkbench",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "copilotWorkbench Documentation"
          }
        },
        "discoveryRuntimeDocumentation": {
          "manifestPack": "discoveryRuntime",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "discoveryRuntime Documentation"
          }
        },
        "contactSubmissionDocumentation": {
          "manifestPack": "contactSubmission",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "contactSubmission Documentation"
          }
        },
        "customerFeedbackDocumentation": {
          "manifestPack": "customerFeedback",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "customerFeedback Documentation"
          }
        },
        "customerReviewDocumentation": {
          "manifestPack": "customerReview",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "customerReview Documentation"
          }
        },
        "engagementCoreDocumentation": {
          "manifestPack": "engagementCore",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "engagementCore Documentation"
          }
        },
        "cacheDocumentation": {
          "manifestPack": "cache",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "cache Documentation"
          }
        },
        "nCommonDocumentation": {
          "manifestPack": "nCommon",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "nCommon Documentation"
          }
        },
        "configDocumentation": {
          "manifestPack": "config",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "config Documentation"
          }
        },
        "importDocumentation": {
          "manifestPack": "import",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "import Documentation"
          }
        },
        "databaseDocumentation": {
          "manifestPack": "database",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "database Documentation"
          }
        },
        "emsClientDocumentation": {
          "manifestPack": "emsClient",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "emsClient Documentation"
          }
        },
        "nmsDocumentation": {
          "manifestPack": "nms",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "nms Documentation"
          }
        },
        "otpDocumentation": {
          "manifestPack": "otp",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "otp Documentation"
          }
        },
        "pipelineDocumentation": {
          "manifestPack": "pipeline",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "pipeline Documentation"
          }
        },
        "routerDocumentation": {
          "manifestPack": "router",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "router Documentation"
          }
        },
        "nServiceDocumentation": {
          "manifestPack": "nService",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "nService Documentation"
          }
        },
        "nToolingDocumentation": {
          "manifestPack": "nTooling",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "nTooling Documentation"
          }
        },
        "bpmDocumentation": {
          "manifestPack": "bpm",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "bpm Documentation"
          }
        },
        "localizationCoreDocumentation": {
          "manifestPack": "localizationCore",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "localizationCore Documentation"
          }
        },
        "loyaltyWalletDocumentation": {
          "manifestPack": "loyaltyWallet",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "loyaltyWallet Documentation"
          }
        },
        "backofficeDocumentation": {
          "manifestPack": "backoffice",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "backoffice Documentation"
          }
        },
        "installerDocumentation": {
          "manifestPack": "installer",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "installer Documentation"
          }
        },
        "profileDocumentation": {
          "manifestPack": "profile",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "profile Documentation"
          }
        },
        "cronjobDocumentation": {
          "manifestPack": "cronjob",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "cronjob Documentation"
          }
        },
        "workflowDocumentation": {
          "manifestPack": "workflow",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "workflow Documentation"
          }
        },
        "wasteImpactDocumentation": {
          "manifestPack": "wasteImpact",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "wasteImpact Documentation"
          }
        },
        "cmsDocumentation": {
          "manifestPack": "cms",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "cms Documentation"
          }
        },
        "mediaDocumentation": {
          "manifestPack": "media",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "media Documentation"
          }
        },
        "wcmsDocumentation": {
          "manifestPack": "wcms",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "wcms Documentation"
          }
        },
        "copilotProviderDocumentation": {
          "manifestPack": "copilotProvider",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "copilotProvider Documentation"
          }
        },
        "copilotEvaluationDocumentation": {
          "manifestPack": "copilotEvaluation",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "copilotEvaluation Documentation"
          }
        },
        "rulesEvaluationDocumentation": {
          "manifestPack": "rulesEvaluation",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "rulesEvaluation Documentation"
          }
        },
        "wasteMaterialDocumentation": {
          "manifestPack": "wasteMaterial",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "wasteMaterial Documentation"
          }
        },
        "locationApprovalDocumentation": {
          "manifestPack": "locationApproval",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "locationApproval Documentation"
          }
        },
        "locationDraftDocumentation": {
          "manifestPack": "locationDraft",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "locationDraft Documentation"
          }
        },
        "locationProjectionDocumentation": {
          "manifestPack": "locationProjection",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "locationProjection Documentation"
          }
        },
        "locationSearchDocumentation": {
          "manifestPack": "locationSearch",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "locationSearch Documentation"
          }
        },
        "locationTypeDocumentation": {
          "manifestPack": "locationType",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "locationType Documentation"
          }
        },
        "locationMapDocumentation": {
          "manifestPack": "locationMap",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "locationMap Documentation"
          }
        },
        "wcmsExperienceDocumentation": {
          "manifestPack": "wcmsExperience",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "wcmsExperience Documentation"
          }
        },
        "redisCacheDocumentation": {
          "manifestPack": "redisCache",
          sourceFromManifest: frameworkDocumentationSource,
          "presentation": {
            "title": "redisCache Documentation"
          }
        },
        "nodicsDocumentationFoundation": {
          "manifestPack": "nodics.docs",
          "source": {
            ...frameworkManifestSource,
            "manifestPath": "nodics.docs/data/manifest.json",
            "manifestSection": "foundation"
          },
          "presentation": {
            "title": "nodics.docs Documentation"
          }
        },
        "circaDocumentation": {
          "manifestPack": "eWaste",
          "source": {
            ...frameworkManifestSource,
            "manifestPath": "nodics.accelerators/modules/waste/modules/eWaste/data/manifest.json",
            "manifestSection": "referenceDocumentation"
          },
          "presentation": {
            "title": "eWaste Documentation"
          }
        },
        nodicsDocumentation: {
          "manifestPack": "nodics.docs",
          "source": {
            "type": "LOCAL_SIBLING",
            "repositoryName": "nodics.docs",
            "manifestSection": "documentation",
            "manifestPath": "data/manifest.json"
          },
          "presentation": {
            "title": "Nodics documentation",
            "unavailableMessage": "Documentation has not been installed for this environment.",
            "disabledMessage": "Documentation imports are not enabled for this environment.",
            "importAction": "Import documentation",
            "updateAction": "Update documentation"
          }
        },
      }
    }
  },
  "backofficeApplicationInitialization": {
    "profiles": {
      "docs-apparelproduct": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/accelerators-agora-apparel-product-data-authoring"
        },
        "enabled": true,
        "owner": "agoraCatalog",
        ...frameworkDocumentationApplication,
        "contentPackCode": "apparelProductDocumentation",
        "presentation": {
          "title": "Agora catalog documentation",
          "order": 310,
          "summary": "Optional Agora catalog articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-domaincommercecore": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/accelerators-domain-commerce-source-map"
        },
        "enabled": true,
        "owner": "domainCommerceCore",
        ...frameworkDocumentationApplication,
        "contentPackCode": "domainCommerceCoreDocumentation",
        "presentation": {
          "title": "domainCommerceCore Documentation",
          "order": 311,
          "summary": "Optional domainCommerceCore articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-nexus-web": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/applications-nexus-data-content-guide"
        },
        "enabled": true,
        "owner": "nexus.web",
        ...frameworkDocumentationApplication,
        "contentPackCode": "nexus_webDocumentation",
        "presentation": {
          "title": "nexus.web Documentation",
          "order": 313,
          "summary": "Optional nexus.web articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-ewaste": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/accelerators/circa"
        },
        "enabled": true,
        "owner": "eWaste",
        ...frameworkDocumentationApplication,
        "contentPackCode": "eWasteDocumentation",
        "presentation": {
          "title": "eWaste Documentation",
          "order": 315,
          "summary": "Optional eWaste articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-commercesearchcore": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/commerce-search-guide"
        },
        "enabled": true,
        "owner": "commerceSearchCore",
        ...frameworkDocumentationApplication,
        "contentPackCode": "commerceSearchCoreDocumentation",
        "presentation": {
          "title": "commerceSearchCore Documentation",
          "order": 316,
          "summary": "Optional commerceSearchCore articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-promotion": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/promotion-campaigns-coupon-issuance"
        },
        "enabled": true,
        "owner": "promotion",
        ...frameworkDocumentationApplication,
        "contentPackCode": "promotionDocumentation",
        "presentation": {
          "title": "Promotion Documentation",
          "order": 370,
          "summary": "Optional Promotion campaign and secure coupon issuance guidance with the shared documentation foundation.",
        }
      },
      "docs-cart": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/cart-customer-intent-calculation"
        },
        "enabled": true,
        "owner": "cart",
        ...frameworkDocumentationApplication,
        "contentPackCode": "cartDocumentation",
        "presentation": {
          "title": "Cart Documentation",
          "order": 371,
          "summary": "Optional Cart intent, availability, calculation and recovery guidance with the shared documentation foundation.",
        }
      },
      "docs-digitalcore": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/digital-purchase-delivery-reveal"
        },
        "enabled": true,
        "owner": "digitalCore",
        ...frameworkDocumentationApplication,
        "contentPackCode": "digitalCoreDocumentation",
        "presentation": {
          "title": "Digital Commerce Documentation",
          "order": 372,
          "summary": "Optional digital purchase, delivery and private reveal guidance with the shared documentation foundation.",
        }
      },
      "docs-inventory": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/inventory-stock-management"
        },
        "enabled": true,
        "owner": "inventory",
        ...frameworkDocumentationApplication,
        "contentPackCode": "inventoryDocumentation",
        "presentation": {
          "title": "inventory Documentation",
          "order": 317,
          "summary": "Optional inventory articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-pricing": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/pricing-promotions-tax-management"
        },
        "enabled": true,
        "owner": "pricing",
        ...frameworkDocumentationApplication,
        "contentPackCode": "pricingDocumentation",
        "presentation": {
          "title": "pricing Documentation",
          "order": 318,
          "summary": "Optional pricing articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-product": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/catalog-product-discovery-management"
        },
        "enabled": true,
        "owner": "product",
        ...frameworkDocumentationApplication,
        "contentPackCode": "productDocumentation",
        "presentation": {
          "title": "product Documentation",
          "order": 319,
          "summary": "Optional product articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-shoppinglist": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/commerce-shopping-list-commerce-boundary"
        },
        "enabled": true,
        "owner": "shoppingList",
        ...frameworkDocumentationApplication,
        "contentPackCode": "shoppingListDocumentation",
        "presentation": {
          "title": "shoppingList Documentation",
          "order": 320,
          "summary": "Optional shoppingList articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-checkoutcore": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/commerce-cart-order",
          "articleRoutes": [
            "/docs/framework/commerce-enterprise-operations"
          ]
        },
        "enabled": true,
        "owner": "checkoutCore",
        ...frameworkDocumentationApplication,
        "contentPackCode": "checkoutCoreDocumentation",
        "presentation": {
          "title": "checkoutCore Documentation",
          "order": 321,
          "summary": "Optional checkoutCore articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-order": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/order-management-lifecycle",
          "articleRoutes": [
            "/docs/framework/commerce-returns-refunds"
          ]
        },
        "enabled": true,
        "owner": "order",
        ...frameworkDocumentationApplication,
        "contentPackCode": "orderDocumentation",
        "presentation": {
          "title": "order Documentation",
          "order": 322,
          "summary": "Optional order articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-fulfillmentcore": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/fulfillment-shipping-management",
          "articleRoutes": [
            "/docs/framework/commerce-fulfillment-core-source-map"
          ]
        },
        "enabled": true,
        "owner": "fulfillmentCore",
        ...frameworkDocumentationApplication,
        "contentPackCode": "fulfillmentCoreDocumentation",
        "presentation": {
          "title": "fulfillmentCore Documentation",
          "order": 323,
          "summary": "Optional fulfillmentCore articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-paymentcore": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/commerce-payment-fulfillment",
          "articleRoutes": [
            "/docs/framework/commerce-payment-provider-boundaries"
          ]
        },
        "enabled": true,
        "owner": "paymentCore",
        ...frameworkDocumentationApplication,
        "contentPackCode": "paymentCoreDocumentation",
        "presentation": {
          "title": "paymentCore Documentation",
          "order": 324,
          "summary": "Optional paymentCore articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-commscore": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/communication-provider-runbooks",
          "articleRoutes": [
            "/docs/framework/communication-overview",
            "/docs/framework/communication-email-sms-templates",
            "/docs/framework/communication-durable-outcomes"
          ]
        },
        "enabled": true,
        "owner": "commsCore",
        ...frameworkDocumentationApplication,
        "contentPackCode": "commsCoreDocumentation",
        "presentation": {
          "title": "commsCore Documentation",
          "order": 325,
          "summary": "Optional commsCore articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-copilotcapability": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/copilot/import-inspection",
          "articleRoutes": [
            "/docs/framework/copilot/process-inspection",
            "/docs/framework/copilot/rules-inspection"
          ]
        },
        "enabled": true,
        "owner": "copilotCapability",
        ...frameworkDocumentationApplication,
        "contentPackCode": "copilotCapabilityDocumentation",
        "presentation": {
          "title": "copilotCapability Documentation",
          "order": 326,
          "summary": "Optional copilotCapability articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-copilotconversation": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/copilot/retention-lifecycle"
        },
        "enabled": true,
        "owner": "copilotConversation",
        ...frameworkDocumentationApplication,
        "contentPackCode": "copilotConversationDocumentation",
        "presentation": {
          "title": "copilotConversation Documentation",
          "order": 327,
          "summary": "Optional copilotConversation articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-copilotknowledge": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/copilot/collection-inspection",
          "articleRoutes": [
            "/docs/framework/copilot/recorded-manual-refresh",
            "/docs/framework/copilot/knowledge-generation-recovery"
          ]
        },
        "enabled": true,
        "owner": "copilotKnowledge",
        ...frameworkDocumentationApplication,
        "contentPackCode": "copilotKnowledgeDocumentation",
        "presentation": {
          "title": "copilotKnowledge Documentation",
          "order": 328,
          "summary": "Optional copilotKnowledge articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-copilotworkbench": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/copilot/order-notification-operations",
          "articleRoutes": [
            "/docs/framework/copilot/governed-schema-actions",
            "/docs/framework/copilot/process-lifecycle-actions",
            "/docs/framework/copilot/process-trigger-actions",
            "/docs/framework/copilot/process-task-actions",
            "/docs/framework/copilot/secure-coupon-fulfillment",
            "/docs/framework/copilot/standalone-business-actions",
            "/docs/framework/copilot/original-business-results"
          ]
        },
        "enabled": true,
        "owner": "copilotWorkbench",
        ...frameworkDocumentationApplication,
        "contentPackCode": "copilotWorkbenchDocumentation",
        "presentation": {
          "title": "copilotWorkbench Documentation",
          "order": 329,
          "summary": "Optional copilotWorkbench articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-discoveryruntime": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/discovery-search-indexing"
        },
        "enabled": true,
        "owner": "discoveryRuntime",
        ...frameworkDocumentationApplication,
        "contentPackCode": "discoveryRuntimeDocumentation",
        "presentation": {
          "title": "discoveryRuntime Documentation",
          "order": 330,
          "summary": "Optional discoveryRuntime articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-contactsubmission": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/engagement-contact-submission-operations"
        },
        "enabled": true,
        "owner": "contactSubmission",
        ...frameworkDocumentationApplication,
        "contentPackCode": "contactSubmissionDocumentation",
        "presentation": {
          "title": "contactSubmission Documentation",
          "order": 331,
          "summary": "Optional contactSubmission articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-customerfeedback": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/engagement-customer-feedback"
        },
        "enabled": true,
        "owner": "customerFeedback",
        ...frameworkDocumentationApplication,
        "contentPackCode": "customerFeedbackDocumentation",
        "presentation": {
          "title": "customerFeedback Documentation",
          "order": 332,
          "summary": "Optional customerFeedback articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-customerreview": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/engagement-customer-reviews",
          "articleRoutes": [
            "/docs/framework/engagement-review-moderation-governance",
            "/docs/framework/engagement-review-aggregation-recovery"
          ]
        },
        "enabled": true,
        "owner": "customerReview",
        ...frameworkDocumentationApplication,
        "contentPackCode": "customerReviewDocumentation",
        "presentation": {
          "title": "customerReview Documentation",
          "order": 333,
          "summary": "Optional customerReview articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-engagementcore": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/engagement-unified-operations",
          "articleRoutes": [
            "/docs/framework/engagement-governed-automation",
            "/docs/framework/engagement-enterprise-operations"
          ]
        },
        "enabled": true,
        "owner": "engagementCore",
        ...frameworkDocumentationApplication,
        "contentPackCode": "engagementCoreDocumentation",
        "presentation": {
          "title": "engagementCore Documentation",
          "order": 334,
          "summary": "Optional engagementCore articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-cache": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/cache-runtime-state-management",
          "articleRoutes": [
            "/docs/framework/foundation-cache-provider-runbooks"
          ]
        },
        "enabled": true,
        "owner": "cache",
        ...frameworkDocumentationApplication,
        "contentPackCode": "cacheDocumentation",
        "presentation": {
          "title": "cache Documentation",
          "order": 335,
          "summary": "Optional cache articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-ncommon": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/foundation-error-handling-status-codes"
        },
        "enabled": true,
        "owner": "nCommon",
        ...frameworkDocumentationApplication,
        "contentPackCode": "nCommonDocumentation",
        "presentation": {
          "title": "nCommon Documentation",
          "order": 336,
          "summary": "Optional nCommon articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-config": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/framework-runtime-server-composition",
          "articleRoutes": [
            "/docs/framework/framework-module-loading-service-precedence",
            "/docs/framework/configuration-runtime-behavior-management",
            "/docs/framework/configuration-framework-startup-lifecycle",
            "/docs/framework/runtime-governed-change"
          ]
        },
        "enabled": true,
        "owner": "config",
        ...frameworkDocumentationApplication,
        "contentPackCode": "configDocumentation",
        "presentation": {
          "title": "config Documentation",
          "order": 337,
          "summary": "Optional config articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-import": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/data-import-export-migration",
          "articleRoutes": [
            "/docs/framework/data-import-export-provider-guides"
          ]
        },
        "enabled": true,
        "owner": "import",
        ...frameworkDocumentationApplication,
        "contentPackCode": "importDocumentation",
        "presentation": {
          "title": "import Documentation",
          "order": 338,
          "summary": "Optional import articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-database": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/schema-data-modeling-management",
          "articleRoutes": [
            "/docs/framework/persistence-provider-data-access-layer",
            "/docs/framework/foundation-database-provider-boundaries"
          ]
        },
        "enabled": true,
        "owner": "database",
        ...frameworkDocumentationApplication,
        "contentPackCode": "databaseDocumentation",
        "presentation": {
          "title": "database Documentation",
          "order": 339,
          "summary": "Optional database articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-emsclient": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/events-messaging-cluster-coordination",
          "articleRoutes": [
            "/docs/framework/foundation-ems-runtime-client-runbook"
          ]
        },
        "enabled": true,
        "owner": "emsClient",
        ...frameworkDocumentationApplication,
        "contentPackCode": "emsClientDocumentation",
        "presentation": {
          "title": "emsClient Documentation",
          "order": 340,
          "summary": "Optional emsClient articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-nms": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/foundation-nms-runtime-monitoring"
        },
        "enabled": true,
        "owner": "nms",
        ...frameworkDocumentationApplication,
        "contentPackCode": "nmsDocumentation",
        "presentation": {
          "title": "nms Documentation",
          "order": 341,
          "summary": "Optional nms articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-otp": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/security-otp-security-flow"
        },
        "enabled": true,
        "owner": "otp",
        ...frameworkDocumentationApplication,
        "contentPackCode": "otpDocumentation",
        "presentation": {
          "title": "otp Documentation",
          "order": 342,
          "summary": "Optional otp articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-pipeline": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/pipeline-business-logic-orchestration"
        },
        "enabled": true,
        "owner": "pipeline",
        ...frameworkDocumentationApplication,
        "contentPackCode": "pipelineDocumentation",
        "presentation": {
          "title": "pipeline Documentation",
          "order": 343,
          "summary": "Optional pipeline articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-router": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/routing-api-governance",
          "articleRoutes": [
            "/docs/framework/routing-api-request-lifecycle"
          ]
        },
        "enabled": true,
        "owner": "router",
        ...frameworkDocumentationApplication,
        "contentPackCode": "routerDocumentation",
        "presentation": {
          "title": "router Documentation",
          "order": 344,
          "summary": "Optional router articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-nservice": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/foundation-service-runtime-overrides",
          "articleRoutes": [
            "/docs/framework/foundation-module-to-module-communication"
          ]
        },
        "enabled": true,
        "owner": "nService",
        ...frameworkDocumentationApplication,
        "contentPackCode": "nServiceDocumentation",
        "presentation": {
          "title": "nService Documentation",
          "order": 345,
          "summary": "Optional nService articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-ntooling": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/framework-local-quick-start",
          "articleRoutes": [
            "/docs/framework/framework-fresh-schema-setup-journey",
            "/docs/framework/framework-local-runtime-troubleshooting",
            "/docs/framework/framework-devops-runtime",
            "/docs/framework/framework-runtime-release-rollback",
            "/docs/framework/framework-local-browser-acceptance-journey",
            "/docs/framework/framework-local-verification-checklist",
            "/docs/framework/framework-release-upgrade-compatibility",
            "/docs/framework/tooling-ai-developer-enablement",
            "/docs/framework/foundation-tooling-runtime-contracts"
          ]
        },
        "enabled": true,
        "owner": "nTooling",
        ...frameworkDocumentationApplication,
        "contentPackCode": "nToolingDocumentation",
        "presentation": {
          "title": "nTooling Documentation",
          "order": 346,
          "summary": "Optional nTooling articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-bpm": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/process-workflow-bpm-source-map"
        },
        "enabled": true,
        "owner": "bpm",
        ...frameworkDocumentationApplication,
        "contentPackCode": "bpmDocumentation",
        "presentation": {
          "title": "bpm Documentation",
          "order": 347,
          "summary": "Optional bpm articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-localizationcore": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/localization-internationalization",
          "articleRoutes": [
            "/docs/framework/localization-runtime-authoring"
          ]
        },
        "enabled": true,
        "owner": "localizationCore",
        ...frameworkDocumentationApplication,
        "contentPackCode": "localizationCoreDocumentation",
        "presentation": {
          "title": "localizationCore Documentation",
          "order": 348,
          "summary": "Optional localizationCore articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-loyaltywallet": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/loyalty-wallets-rewards-ledger"
        },
        "enabled": true,
        "owner": "loyaltyWallet",
        ...frameworkDocumentationApplication,
        "contentPackCode": "loyaltyWalletDocumentation",
        "presentation": {
          "title": "loyaltyWallet Documentation",
          "order": 349,
          "summary": "Optional loyaltyWallet articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-backoffice": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/platform-module-registry",
          "articleRoutes": [
            "/docs/framework/axis-business-customization",
            "/docs/framework/applications-axis-setup-error-contracts",
            "/docs/framework/platform-module-registry-journey"
          ]
        },
        "enabled": true,
        "owner": "backoffice",
        ...frameworkDocumentationApplication,
        "contentPackCode": "backofficeDocumentation",
        "presentation": {
          "title": "backoffice Documentation",
          "order": 350,
          "summary": "Optional backoffice articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-installer": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/installer-installed-runtime-application-builder",
          "articleRoutes": [
            "/docs/framework/builder-workspace-generation"
          ]
        },
        "enabled": true,
        "owner": "installer",
        ...frameworkDocumentationApplication,
        "contentPackCode": "installerDocumentation",
        "presentation": {
          "title": "installer Documentation",
          "order": 351,
          "summary": "Optional installer articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-profile": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/platform-overview",
          "articleRoutes": [
            "/docs/framework/security-identity-access-governance",
            "/docs/framework/profile-notification-recipients"
          ]
        },
        "enabled": true,
        "owner": "profile",
        ...frameworkDocumentationApplication,
        "contentPackCode": "profileDocumentation",
        "presentation": {
          "title": "profile Documentation",
          "order": 352,
          "summary": "Optional profile articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-cronjob": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/cron/inactive-schedule-drafts",
          "articleRoutes": [
            "/docs/framework/cron-operations",
            "/docs/framework/cron-node-responsibility-tee",
            "/docs/framework/cron-project-customization",
            "/docs/framework/process-cronjob-data-authoring"
          ]
        },
        "enabled": true,
        "owner": "cronjob",
        ...frameworkDocumentationApplication,
        "contentPackCode": "cronjobDocumentation",
        "presentation": {
          "title": "cronjob Documentation",
          "order": 353,
          "summary": "Optional cronjob articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-workflow": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/process"
        },
        "enabled": true,
        "owner": "workflow",
        ...frameworkDocumentationApplication,
        "contentPackCode": "workflowDocumentation",
        "presentation": {
          "title": "workflow Documentation",
          "order": 354,
          "summary": "Optional workflow articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-wasteimpact": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/waste-impact-providers"
        },
        "enabled": true,
        "owner": "wasteImpact",
        ...frameworkDocumentationApplication,
        "contentPackCode": "wasteImpactDocumentation",
        "presentation": {
          "title": "wasteImpact Documentation",
          "order": 355,
          "summary": "Optional wasteImpact articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-cms": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/wcms-publishing-lifecycle",
          "articleRoutes": [
            "/docs/framework/wcms-cms-source-map-authoring-contract"
          ]
        },
        "enabled": true,
        "owner": "cms",
        ...frameworkDocumentationApplication,
        "contentPackCode": "cmsDocumentation",
        "presentation": {
          "title": "cms Documentation",
          "order": 356,
          "summary": "Optional cms articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-media": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/wcms-media-management",
          "articleRoutes": [
            "/docs/framework/wcms-media-storage-delivery",
            "/docs/framework/wcms-media-import-publication",
            "/docs/framework/wcms-media-operations-runbook"
          ]
        },
        "enabled": true,
        "owner": "media",
        ...frameworkDocumentationApplication,
        "contentPackCode": "mediaDocumentation",
        "presentation": {
          "title": "media Documentation",
          "order": 357,
          "summary": "Optional media articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-wcms": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/wcms-overview",
          "articleRoutes": [
            "/docs/framework/wcms-content-catalog-model",
            "/docs/framework/wcms-page-designer-components",
            "/docs/framework/wcms-site-publication-visibility"
          ]
        },
        "enabled": true,
        "owner": "wcms",
        ...frameworkDocumentationApplication,
        "contentPackCode": "wcmsDocumentation",
        "presentation": {
          "title": "wcms Documentation",
          "order": 358,
          "summary": "Optional wcms articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-copilotprovider": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/copilot-provider-usage-budgets"
        },
        "enabled": true,
        "owner": "copilotProvider",
        ...frameworkDocumentationApplication,
        "contentPackCode": "copilotProviderDocumentation",
        "presentation": {
          "title": "copilotProvider Documentation",
          "order": 359,
          "summary": "Optional copilotProvider articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-copilotevaluation": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/copilot-evaluation-release-gates"
        },
        "enabled": true,
        "owner": "copilotEvaluation",
        ...frameworkDocumentationApplication,
        "contentPackCode": "copilotEvaluationDocumentation",
        "presentation": {
          "title": "copilotEvaluation Documentation",
          "order": 360,
          "summary": "Optional copilotEvaluation articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-rulesevaluation": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/rules-deterministic-evaluation"
        },
        "enabled": true,
        "owner": "rulesEvaluation",
        ...frameworkDocumentationApplication,
        "contentPackCode": "rulesEvaluationDocumentation",
        "presentation": {
          "title": "rulesEvaluation Documentation",
          "order": 361,
          "summary": "Optional rulesEvaluation articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-wastematerial": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/waste-material-taxonomy-evidence"
        },
        "enabled": true,
        "owner": "wasteMaterial",
        ...frameworkDocumentationApplication,
        "contentPackCode": "wasteMaterialDocumentation",
        "presentation": {
          "title": "wasteMaterial Documentation",
          "order": 362,
          "summary": "Optional wasteMaterial articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-locationapproval": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/location-approval-schema-boundary"
        },
        "enabled": true,
        "owner": "locationApproval",
        ...frameworkDocumentationApplication,
        "contentPackCode": "locationApprovalDocumentation",
        "presentation": {
          "title": "locationApproval Documentation",
          "order": 363,
          "summary": "Optional locationApproval articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-locationdraft": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/location-draft-schema-boundary"
        },
        "enabled": true,
        "owner": "locationDraft",
        ...frameworkDocumentationApplication,
        "contentPackCode": "locationDraftDocumentation",
        "presentation": {
          "title": "locationDraft Documentation",
          "order": 364,
          "summary": "Optional locationDraft articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-locationprojection": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/location-marker-projection-boundary"
        },
        "enabled": true,
        "owner": "locationProjection",
        ...frameworkDocumentationApplication,
        "contentPackCode": "locationProjectionDocumentation",
        "presentation": {
          "title": "locationProjection Documentation",
          "order": 365,
          "summary": "Optional locationProjection articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-locationsearch": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/location-search-projection-boundary"
        },
        "enabled": true,
        "owner": "locationSearch",
        ...frameworkDocumentationApplication,
        "contentPackCode": "locationSearchDocumentation",
        "presentation": {
          "title": "locationSearch Documentation",
          "order": 366,
          "summary": "Optional locationSearch articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-locationtype": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/location-taxonomy-schema-boundary"
        },
        "enabled": true,
        "owner": "locationType",
        ...frameworkDocumentationApplication,
        "contentPackCode": "locationTypeDocumentation",
        "presentation": {
          "title": "locationType Documentation",
          "order": 367,
          "summary": "Optional locationType articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-locationmap": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/location-shared-map-configuration"
        },
        "enabled": true,
        "owner": "locationMap",
        ...frameworkDocumentationApplication,
        "contentPackCode": "locationMapDocumentation",
        "presentation": {
          "title": "locationMap Documentation",
          "order": 368,
          "summary": "Optional locationMap articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-wcmsexperience": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/wcms-experience-placement-delivery"
        },
        "enabled": true,
        "owner": "wcmsExperience",
        ...frameworkDocumentationApplication,
        "contentPackCode": "wcmsExperienceDocumentation",
        "presentation": {
          "title": "wcmsExperience Documentation",
          "order": 369,
          "summary": "Optional wcmsExperience articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-rediscache": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/foundation-redis-provider-operations"
        },
        "enabled": true,
        "owner": "redisCache",
        ...frameworkDocumentationApplication,
        "contentPackCode": "redisCacheDocumentation",
        "presentation": {
          "title": "redisCache Documentation",
          "order": 370,
          "summary": "Optional redisCache articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "docs-foundation": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/framework/foundation-overview",
          "articleRoutes": [
            "/docs/framework/accelerators-agora-industry-templates",
            "/docs/framework/commerce-base-foundations",
            "/docs/framework/commerce-data-authoring-fulfillment",
            "/docs/framework/framework-why-nodics-exists",
            "/docs/framework/framework-how-nodics-works",
            "/docs/framework/framework-adoption-and-first-journey",
            "/docs/framework/docs-documentation-roadmap",
            "/docs/framework/docs-documentation-principles",
            "/docs/framework/docs-reader-journey-and-coverage",
            "/docs/framework/docs-documentation-publishing-model",
            "/docs/framework/applications-suite",
            "/docs/framework/solutions-task-execution-engine",
            "/docs/framework/solutions-data-engineering-analytics-platform",
            "/docs/framework/framework-capability-documentation-maturity-pattern",
            "/docs/framework/docs-overview",
            "/docs/framework/docs-documentation-publishing-runbook",
            "/docs/framework/reference-internal-source-boundary-register",
            "/docs/framework/reference-source-map-glossary",
            "/docs/framework/reference-source-backed-documentation-coverage-audit",
            "/docs/framework/reference-documentation-gap-backlog",
            "/docs/framework/framework-modular-architecture",
            "/docs/framework/framework-architecture-decision-guide",
            "/docs/framework/commerce-overview",
            "/docs/framework/framework-customization-guide",
            "/docs/framework/framework-backend-extension-patterns",
            "/docs/framework/framework-axis-content-customization"
          ]
        },
        "enabled": true,
        "owner": "nodics.docs",
        ...frameworkDocumentationApplication,
        "contentPackCode": "nodicsDocumentationFoundation",
        "presentation": {
          "title": "nodics.docs Documentation",
          "order": 371,
          "summary": "Optional nodics.docs articles with the shared documentation foundation. Publication uses the shared framework documentation site.",
        }
      },
      "circadocs": {
        "type": "DOCUMENTATION_BUNDLE",
        "reader": {
          "route": "/docs/circa-ewaste"
        },
        "enabled": true,
        "owner": "eWaste",
        "applicationCode": "axis",
        "siteCode": "circaDocumentationSite",
        "contentPackCode": "circaDocumentation",
        "presentation": {
          "title": "Circa Accelerator Guides",
          "order": 372,
          "summary": "Optional canonical eWaste accelerator reference guides on their own documentation Site; shared capabilities are referenced, not imported.",
        }
      }
    }
  },
  "cms": {
    "publication": {
      "baselines": {
        "docs-apparelproduct": {
          "contentPackCode": "apparelProductDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-domaincommercecore": {
          "contentPackCode": "domainCommerceCoreDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-nexus-web": {
          "contentPackCode": "nexus_webDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-ewaste": {
          "contentPackCode": "eWasteDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-commercesearchcore": {
          "contentPackCode": "commerceSearchCoreDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-promotion": {
          "contentPackCode": "promotionDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-cart": {
          "contentPackCode": "cartDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-digitalcore": {
          "contentPackCode": "digitalCoreDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-inventory": {
          "contentPackCode": "inventoryDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-pricing": {
          "contentPackCode": "pricingDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-product": {
          "contentPackCode": "productDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-shoppinglist": {
          "contentPackCode": "shoppingListDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-checkoutcore": {
          "contentPackCode": "checkoutCoreDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-order": {
          "contentPackCode": "orderDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-fulfillmentcore": {
          "contentPackCode": "fulfillmentCoreDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-paymentcore": {
          "contentPackCode": "paymentCoreDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-commscore": {
          "contentPackCode": "commsCoreDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-copilotcapability": {
          "contentPackCode": "copilotCapabilityDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-copilotconversation": {
          "contentPackCode": "copilotConversationDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-copilotknowledge": {
          "contentPackCode": "copilotKnowledgeDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-copilotworkbench": {
          "contentPackCode": "copilotWorkbenchDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-discoveryruntime": {
          "contentPackCode": "discoveryRuntimeDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-contactsubmission": {
          "contentPackCode": "contactSubmissionDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-customerfeedback": {
          "contentPackCode": "customerFeedbackDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-customerreview": {
          "contentPackCode": "customerReviewDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-engagementcore": {
          "contentPackCode": "engagementCoreDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-cache": {
          "contentPackCode": "cacheDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-ncommon": {
          "contentPackCode": "nCommonDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-config": {
          "contentPackCode": "configDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-import": {
          "contentPackCode": "importDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-database": {
          "contentPackCode": "databaseDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-emsclient": {
          "contentPackCode": "emsClientDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-nms": {
          "contentPackCode": "nmsDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-otp": {
          "contentPackCode": "otpDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-pipeline": {
          "contentPackCode": "pipelineDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-router": {
          "contentPackCode": "routerDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-nservice": {
          "contentPackCode": "nServiceDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-ntooling": {
          "contentPackCode": "nToolingDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-bpm": {
          "contentPackCode": "bpmDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-localizationcore": {
          "contentPackCode": "localizationCoreDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-loyaltywallet": {
          "contentPackCode": "loyaltyWalletDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-backoffice": {
          "contentPackCode": "backofficeDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-installer": {
          "contentPackCode": "installerDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-profile": {
          "contentPackCode": "profileDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-cronjob": {
          "contentPackCode": "cronjobDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-workflow": {
          "contentPackCode": "workflowDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-wasteimpact": {
          "contentPackCode": "wasteImpactDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-cms": {
          "contentPackCode": "cmsDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-media": {
          "contentPackCode": "mediaDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-wcms": {
          "contentPackCode": "wcmsDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-copilotprovider": {
          "contentPackCode": "copilotProviderDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-copilotevaluation": {
          "contentPackCode": "copilotEvaluationDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-rulesevaluation": {
          "contentPackCode": "rulesEvaluationDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-wastematerial": {
          "contentPackCode": "wasteMaterialDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-locationapproval": {
          "contentPackCode": "locationApprovalDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-locationdraft": {
          "contentPackCode": "locationDraftDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-locationprojection": {
          "contentPackCode": "locationProjectionDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-locationsearch": {
          "contentPackCode": "locationSearchDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-locationtype": {
          "contentPackCode": "locationTypeDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-locationmap": {
          "contentPackCode": "locationMapDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-wcmsexperience": {
          "contentPackCode": "wcmsExperienceDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-rediscache": {
          "contentPackCode": "redisCacheDocumentation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "docs-foundation": {
          "contentPackCode": "nodicsDocumentationFoundation",
          "releaseVersion": "0.0.0",
          ...frameworkPublicationRoot
        },
        "circadocs": {
          "contentPackCode": "circaDocumentation",
          "releaseVersion": "0.0.0",
          "rootType": "site",
          "rootCode": "circaDocumentationSite",
          "sourceVersion": "0"
        },
        frameworkdocs: {
          contentPackCode: "nodicsDocumentation",
          releaseVersion: frameworkDocumentation.version,
          ...frameworkPublicationRoot,
        },
      }
    }
  }
};
