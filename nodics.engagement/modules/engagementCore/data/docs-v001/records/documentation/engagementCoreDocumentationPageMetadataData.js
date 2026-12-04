/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module engagementCore/data/docs-v001/records/documentation/engagementCoreDocumentationPageMetadataData
 * @owner engagementCore
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Module-owned documentation page metadata. */
module.exports = {
  "record0": {
    "code": "nodicsDocsMetadataengagementUnifiedOperations",
    "product": "nodicsDocumentationProduct",
    "documentId": "engagement.unified-operations",
    "title": "Unified engagement operations",
    "summary": "Beginner-to-operator journey for unified queues, dashboards, batch previews, repair evidence, bounded exports, authority boundaries, and recovery.",
    "businessSummary": "Unified engagement operations explains the business purpose, supported decisions, operational impact, and controls for the Unified Engagement Operations journey.",
    "technicalSummary": "Unified engagement operations has canonical documentation records in engagementCore at data/docs-v001/records/documentation/engagementCoreDocumentationComponentData.js, with functional visibility under nodics.engagement. Referenced capability modules retain their own implementation and validation authority.",
    "ownerFunctionalModule": "nodics.engagement",
    "technicalModule": "engagementCore",
    "targetPage": "nodicsDocsPageengagementUnifiedOperations",
    "targetRoute": "nodicsDocsRouteengagementUnifiedOperations",
    "articleComponent": "nodicsDocsComponentengagementUnifiedOperations",
    "template": "nodicsDocumentationArticleTemplate",
    "searchMetadata": "nodicsDocsSearchpagenodicsdocsmetadataengagementunifiedoperations",
    "headings": [
      {
        "text": "Who uses it and why",
        "anchor": "engagementUnifiedOperations-1-who-uses-it-and-why",
        "level": 2
      },
      {
        "text": "End-to-end journey",
        "anchor": "engagementUnifiedOperations-2-end-to-end-journey",
        "level": 2
      },
      {
        "text": "Axis operator journey",
        "anchor": "engagementUnifiedOperations-3-axis-operator-journey",
        "level": 2
      },
      {
        "text": "Batch actions",
        "anchor": "engagementUnifiedOperations-4-batch-actions",
        "level": 2
      },
      {
        "text": "Export journey",
        "anchor": "engagementUnifiedOperations-5-export-journey",
        "level": 2
      },
      {
        "text": "Repair and reconciliation",
        "anchor": "engagementUnifiedOperations-6-repair-and-reconciliation",
        "level": 2
      },
      {
        "text": "Security and ownership boundaries",
        "anchor": "engagementUnifiedOperations-7-security-and-ownership-boundaries",
        "level": 2
      },
      {
        "text": "Configure and extend safely",
        "anchor": "engagementUnifiedOperations-8-configure-and-extend-safely",
        "level": 2
      },
      {
        "text": "Operations and recovery",
        "anchor": "engagementUnifiedOperations-9-operations-and-recovery",
        "level": 2
      },
      {
        "text": "Common mistakes",
        "anchor": "engagementUnifiedOperations-10-common-mistakes",
        "level": 2
      },
      {
        "text": "Verification",
        "anchor": "engagementUnifiedOperations-11-verification",
        "level": 2
      },
      {
        "text": "Contact, testimonial, and analytics coverage",
        "anchor": "engagementUnifiedOperations-12-contact-testimonial-and-analytics-coverage",
        "level": 2
      }
    ],
    "diagrams": [
      {
        "language": "mermaid"
      },
      {
        "language": "mermaid"
      }
    ],
    "visualAssets": [
      {
        "kind": "table",
        "title": "Reader, Primary outcome"
      },
      {
        "kind": "table",
        "title": "Failure, Safe response"
      },
      {
        "kind": "table",
        "title": "Capability, Records, Business outcome"
      }
    ],
    "visualRequirements": [
      "diagram",
      "troubleshooting-matrix"
    ],
    "relatedPages": [
      "engagement.customer-reviews",
      "engagement.customer-feedback"
    ],
    "sourceRepository": "nodics.ai",
    "sourcePath": "data/docs-v001/records/documentation/engagementCoreDocumentationComponentData.js",
    "sourceChecksum": "7d9fdcff79b3fd37fd39b3a4213dd448e60a526e6f57ccf4e5f34962bd4a57ac",
    "sourceWordCount": 1506,
    "audience": [
      "business",
      "architect",
      "administrator",
      "developer",
      "operator",
      "qa",
      "ai-tool"
    ],
    "managedInAxis": true,
    "axisAuthoringPermissions": [
      "documentation.draft.update"
    ],
    "workflowRequired": true,
    "workflowTriggers": [
      "CONTENT_CHANGE",
      "ACCESS_POLICY_CHANGE",
      "SOURCE_EVIDENCE_CHANGE"
    ],
    "accessPolicy": "nodicsDocsAccessPublic",
    "accessMode": "PUBLIC",
    "lifecycleState": "ONLINE",
    "maturityState": "IMPLEMENTED",
    "active": true,
    "wordCount": 1506,
    "sourceEvidence": [
      "../../../nodics.docs/data/manifest.json",
      "../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
      "package.json",
      "src/schemas",
      "src/service"
    ]
  },
  "record1": {
    "code": "nodicsDocsMetadataengagementGovernedAutomation",
    "product": "nodicsDocumentationProduct",
    "documentId": "engagement.governed-automation",
    "title": "Governed automation and AI",
    "summary": "Beginner-to-operator journey for optional AI proposals, deterministic fallback, evidence, evaluation, human review, overrides, monitoring, and safe extension.",
    "businessSummary": "Governed automation and AI explains the business purpose, supported decisions, operational impact, and controls for the Governed Automation and AI journey.",
    "technicalSummary": "Governed automation and AI has canonical documentation records in engagementCore at data/docs-v001/records/documentation/engagementCoreDocumentationComponentData.js, with functional visibility under nodics.engagement. Referenced capability modules retain their own implementation and validation authority.",
    "ownerFunctionalModule": "nodics.engagement",
    "technicalModule": "engagementCore",
    "targetPage": "nodicsDocsPageengagementGovernedAutomation",
    "targetRoute": "nodicsDocsRouteengagementGovernedAutomation",
    "articleComponent": "nodicsDocsComponentengagementGovernedAutomation",
    "template": "nodicsDocumentationArticleTemplate",
    "searchMetadata": "nodicsDocsSearchpagenodicsdocsmetadataengagementgovernedautomation",
    "headings": [
      {
        "text": "Supported capabilities",
        "anchor": "engagementGovernedAutomation-1-supported-capabilities",
        "level": 2
      },
      {
        "text": "Decision journey",
        "anchor": "engagementGovernedAutomation-2-decision-journey",
        "level": 2
      },
      {
        "text": "Axis business-user journey",
        "anchor": "engagementGovernedAutomation-3-axis-business-user-journey",
        "level": 2
      },
      {
        "text": "Evidence and evaluation",
        "anchor": "engagementGovernedAutomation-4-evidence-and-evaluation",
        "level": 2
      },
      {
        "text": "Failure and fallback",
        "anchor": "engagementGovernedAutomation-5-failure-and-fallback",
        "level": 2
      },
      {
        "text": "Security and privacy",
        "anchor": "engagementGovernedAutomation-6-security-and-privacy",
        "level": 2
      },
      {
        "text": "Configure and extend safely",
        "anchor": "engagementGovernedAutomation-7-configure-and-extend-safely",
        "level": 2
      },
      {
        "text": "Monitoring and rollback",
        "anchor": "engagementGovernedAutomation-8-monitoring-and-rollback",
        "level": 2
      },
      {
        "text": "Common mistakes",
        "anchor": "engagementGovernedAutomation-9-common-mistakes",
        "level": 2
      },
      {
        "text": "Verification",
        "anchor": "engagementGovernedAutomation-10-verification",
        "level": 2
      },
      {
        "text": "Customization and extension",
        "anchor": "engagementGovernedAutomation-11-customization-and-extension",
        "level": 2
      }
    ],
    "diagrams": [
      {
        "language": "mermaid"
      }
    ],
    "visualAssets": [
      {
        "kind": "table",
        "title": "Capability, Typical assistance, Required control"
      }
    ],
    "visualRequirements": [
      "diagram",
      "troubleshooting-matrix"
    ],
    "relatedPages": [
      "engagement.customer-feedback",
      "engagement.enterprise-operations"
    ],
    "sourceRepository": "nodics.ai",
    "sourcePath": "data/docs-v001/records/documentation/engagementCoreDocumentationComponentData.js",
    "sourceChecksum": "a068bd025c066fda9419f51d09a0f04585522d287c0a5cddc524609190b45987",
    "sourceWordCount": 1140,
    "audience": [
      "business",
      "architect",
      "administrator",
      "developer",
      "operator",
      "qa",
      "ai-tool"
    ],
    "managedInAxis": true,
    "axisAuthoringPermissions": [
      "documentation.draft.update"
    ],
    "workflowRequired": true,
    "workflowTriggers": [
      "CONTENT_CHANGE",
      "ACCESS_POLICY_CHANGE",
      "SOURCE_EVIDENCE_CHANGE"
    ],
    "accessPolicy": "nodicsDocsAccessPublic",
    "accessMode": "PUBLIC",
    "lifecycleState": "ONLINE",
    "maturityState": "IMPLEMENTED",
    "active": true,
    "wordCount": 1140,
    "sourceEvidence": [
      "../../../nodics.docs/data/manifest.json",
      "../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
      "package.json",
      "src/schemas",
      "src/service"
    ]
  },
  "record2": {
    "code": "nodicsDocsMetadataengagementEnterpriseOperations",
    "product": "nodicsDocumentationProduct",
    "documentId": "engagement.enterprise-operations",
    "title": "Enterprise scale, resilience, and ecosystem operations",
    "summary": "Beginner-to-operator journey for capacity, regional residency, provider delivery, backpressure, recovery, compatibility, accessibility, security, and release acceptance.",
    "businessSummary": "Enterprise scale, resilience, and ecosystem operations explains the business purpose, supported decisions, operational impact, and controls for the Enterprise Engagement Operations journey.",
    "technicalSummary": "Enterprise scale, resilience, and ecosystem operations has canonical documentation records in engagementCore at data/docs-v001/records/documentation/engagementCoreDocumentationComponentData.js, with functional visibility under nodics.engagement. Referenced capability modules retain their own implementation and validation authority.",
    "ownerFunctionalModule": "nodics.engagement",
    "technicalModule": "engagementCore",
    "targetPage": "nodicsDocsPageengagementEnterpriseOperations",
    "targetRoute": "nodicsDocsRouteengagementEnterpriseOperations",
    "articleComponent": "nodicsDocsComponentengagementEnterpriseOperations",
    "template": "nodicsDocumentationArticleTemplate",
    "searchMetadata": "nodicsDocsSearchpagenodicsdocsmetadataengagemententerpriseoperations",
    "headings": [
      {
        "text": "Production journey",
        "anchor": "engagementEnterpriseOperations-1-production-journey",
        "level": 2
      },
      {
        "text": "Capacity and pagination",
        "anchor": "engagementEnterpriseOperations-2-capacity-and-pagination",
        "level": 2
      },
      {
        "text": "Regional residency and recovery",
        "anchor": "engagementEnterpriseOperations-3-regional-residency-and-recovery",
        "level": 2
      },
      {
        "text": "Provider and webhook delivery",
        "anchor": "engagementEnterpriseOperations-4-provider-and-webhook-delivery",
        "level": 2
      },
      {
        "text": "Axis operator journey",
        "anchor": "engagementEnterpriseOperations-5-axis-operator-journey",
        "level": 2
      },
      {
        "text": "Compatibility and deprecation",
        "anchor": "engagementEnterpriseOperations-6-compatibility-and-deprecation",
        "level": 2
      },
      {
        "text": "Privacy, security, and accessibility",
        "anchor": "engagementEnterpriseOperations-7-privacy-security-and-accessibility",
        "level": 2
      },
      {
        "text": "Developer and DevOps release journey",
        "anchor": "engagementEnterpriseOperations-8-developer-and-devops-release-journey",
        "level": 2
      },
      {
        "text": "Monitoring and runbooks",
        "anchor": "engagementEnterpriseOperations-9-monitoring-and-runbooks",
        "level": 2
      },
      {
        "text": "Common mistakes",
        "anchor": "engagementEnterpriseOperations-10-common-mistakes",
        "level": 2
      },
      {
        "text": "Verification",
        "anchor": "engagementEnterpriseOperations-11-verification",
        "level": 2
      },
      {
        "text": "Customization and extension",
        "anchor": "engagementEnterpriseOperations-12-customization-and-extension",
        "level": 2
      }
    ],
    "diagrams": [
      {
        "language": "mermaid"
      }
    ],
    "visualAssets": [],
    "visualRequirements": [
      "diagram"
    ],
    "relatedPages": [
      "engagement.unified-operations",
      "framework.devops-runtime"
    ],
    "sourceRepository": "nodics.ai",
    "sourcePath": "data/docs-v001/records/documentation/engagementCoreDocumentationComponentData.js",
    "sourceChecksum": "f3283959daf75e8e964cedc81f27976e0874e9f80936c7346d1b896dbdb90cfb",
    "sourceWordCount": 1268,
    "audience": [
      "business",
      "architect",
      "administrator",
      "developer",
      "operator",
      "qa",
      "ai-tool"
    ],
    "managedInAxis": true,
    "axisAuthoringPermissions": [
      "documentation.draft.update"
    ],
    "workflowRequired": true,
    "workflowTriggers": [
      "CONTENT_CHANGE",
      "ACCESS_POLICY_CHANGE",
      "SOURCE_EVIDENCE_CHANGE"
    ],
    "accessPolicy": "nodicsDocsAccessPublic",
    "accessMode": "PUBLIC",
    "lifecycleState": "ONLINE",
    "maturityState": "IMPLEMENTED",
    "active": true,
    "wordCount": 1268,
    "sourceEvidence": [
      "../../../nodics.docs/data/manifest.json",
      "../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
      "package.json",
      "src/schemas",
      "src/service"
    ]
  }
};
