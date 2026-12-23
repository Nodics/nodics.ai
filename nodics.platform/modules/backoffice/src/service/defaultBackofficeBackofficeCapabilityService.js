/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/service/DefaultBackofficeBackofficeCapabilityService
 * @description Publishes the concrete backoffice-owned BackOffice capability projection.
 * @layer service
 * @owner backoffice
 * @override A later active module can extend DefaultBackofficeBackofficeCapabilityService through the service loader using the same artifact name.
 */
const capability = {
    "enabled": true,
    "capabilityId": "backoffice-registry",
    "displayName": "BackOffice Registry",
    "category": "platform",
    "icon": "registry",
    "contractVersion": 0,
    "minimumClientContractVersion": 0,
    "roles": [
        "CONTROL_PLANE_PROVIDER"
    ],
    "discovery": {
        "openApiPath": "/nodics/system/v0/contract/openapi/internal",
        "contractVersion": 0
    },
    "requiredPermissions": [
        "backoffice.bootstrap.view"
    ],
    "documentation": [
        {
            "id": "framework",
            "guide": "framework",
            "label": "Framework",
            "type": "CMS",
            "route": "/docs/framework",
            "order": 100,
            "connectionModule": "cms",
            "site": "nodicsDocumentationSite",
            "catalog": "documentationContentCatalog",
            "defaultPage": "/docs/framework",
            "packCode": "nodicsDocumentation",
            "initializationProfile": "frameworkdocs",
            "dashboard": {
                "kind": "Framework guide",
                "icon": "content",
                "summary": "Foundational Nodics architecture, module layering, configuration-first extension, lifecycle, and customization guidance.",
                "audiences": [
                    "architect",
                    "developer",
                    "operator",
                    "ai-tool"
                ],
                "coverage": {
                    "score": 92,
                    "status": "STRONG",
                    "signals": [
                        "Architecture model",
                        "Module lifecycle",
                        "Customization guidance",
                        "Docs module ownership",
                        "AI-tool standards"
                    ],
                    "gaps": [
                        "More domain module recipes",
                        "More customer-extension examples"
                    ]
                }
            }
        },
        {
            "id": "swaggers",
            "guide": "framework",
            "label": "Swaggers",
            "type": "OPENAPI",
            "route": "/docs/swaggers",
            "order": 200,
            "connectionModule": "system",
            "openApiPath": "/nodics/system/v0/contract/openapi",
            "swaggerPath": "/nodics/system/v0/contract/swagger",
            "dashboard": {
                "kind": "API contracts",
                "icon": "reference",
                "summary": "Generated OpenAPI and Swagger contracts for authorized backend modules and runtime APIs.",
                "audiences": [
                    "developer",
                    "operator",
                    "integration"
                ],
                "coverage": {
                    "score": 100,
                    "status": "REFERENCE",
                    "signals": [
                        "Generated from backend contracts",
                        "Module API discovery",
                        "Swagger UI access"
                    ],
                    "gaps": [
                        "Narrative examples belong in framework capability docs"
                    ]
                }
            }
        }
    ],
    "navigation": [
        {
            "id": "setup-accelerators",
            "requiredPermissions": ["backoffice.application.initialization.view"],
            "label": "Setup & Accelerators",
            "route": "/setup-accelerators",
            "icon": "settings",
            "order": 40,
            "group": {
                "id": "publishing",
                "label": "Publishing",
                "order": 1700
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "ACTIVE",
            "help": {
                "summary": "Initialize governed documentation and project accelerators before publishing them Online.",
                "documentationRoute": "/docs/framework/framework-fresh-schema-setup-journey"
            }
        },
        {
            "id": "my-work",
            "parentId": "workflow-management",
            "parentModuleName": "workflow",
            "label": "My Tasks & Approvals",
            "route": "/workspace/my-work",
            "icon": "workflow",
            "order": 100,
            "group": {
                "id": "workspace",
                "label": "Workspace",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "DISABLED"
        },
        {
            "id": "assigned-to-me",
            "parentId": "my-work",
            "label": "Assigned to Me",
            "route": "/workspace/my-work/assigned",
            "icon": "workflow",
            "order": 110,
            "group": {
                "id": "workspace",
                "label": "Workspace",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "DISABLED"
        },
        {
            "id": "approvals",
            "parentId": "my-work",
            "label": "Approvals",
            "route": "/workspace/my-work/approvals",
            "icon": "workflow",
            "order": 120,
            "group": {
                "id": "workspace",
                "label": "Workspace",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "DISABLED"
        },
        {
            "id": "returned-work",
            "parentId": "my-work",
            "label": "Returned Work",
            "route": "/workspace/my-work/returned",
            "icon": "workflow",
            "order": 130,
            "group": {
                "id": "workspace",
                "label": "Workspace",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "DISABLED"
        },
        {
            "id": "started-workflows",
            "parentId": "my-work",
            "label": "Workflows I Started",
            "route": "/workspace/my-work/started",
            "icon": "workflow",
            "order": 140,
            "group": {
                "id": "workspace",
                "label": "Workspace",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "DISABLED"
        },
        {
            "id": "completed-work",
            "parentId": "my-work",
            "label": "Completed Work",
            "route": "/workspace/my-work/completed",
            "icon": "workflow",
            "order": 150,
            "group": {
                "id": "workspace",
                "label": "Workspace",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "DISABLED"
        },
        {
            "id": "documentation",
            "label": "Nodics Documentation",
            "route": "/docs",
            "icon": "content",
            "order": 100,
            "group": {
                "id": "documentation",
                "label": "Documentation",
                "order": 1600
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "HIDDEN"
        },
        {
            "id": "documentation-dashboard",
            "label": "Dashboard",
            "route": "/docs",
            "icon": "content",
            "order": 105,
            "group": {
                "id": "documentation",
                "label": "Documentation",
                "order": 1600
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "ACTIVE"
        },
        {
            "id": "documentation-management",
            "label": "Documentation Designer",
            "route": "/docs/designer",
            "icon": "cms",
            "order": 107,
            "group": {
                "id": "documentation",
                "label": "Documentation",
                "order": 1600
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "requiredPermissions": [
                "documentation.draft.create",
                "documentation.navigation.update",
                "documentation.dashboard.update",
                "documentation.accessPolicy.update",
                "documentation.submitReview"
            ],
            "featureState": "ACTIVE",
            "help": {
                "summary": "Manage documentation hierarchy, dashboard pages, visual contracts, access metadata, and review submission through governed CMS content.",
                "documentationRoute": "/docs/framework/docs-documentation-publishing-runbook",
                "documentationFragment": "docsDocumentationPublishingRunbook-3-authoring-steps"
            }
        },
        {
            "id": "documentation-navigation",
            "parentId": "documentation-management",
            "label": "Navigation Builder",
            "route": "/docs/designer/navigation",
            "icon": "list-tree",
            "order": 108,
            "group": {
                "id": "documentation",
                "label": "Documentation",
                "order": 1600
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "workbenchTarget": {
                "moduleName": "cms",
                "schemaName": "cmsDocumentationNode"
            },
            "requiredPermissions": [
                "documentation.navigation.update"
            ],
            "featureState": "ACTIVE",
            "help": {
                "summary": "Create, rename, reorder, and relate section, group, subgroup, and topic nodes without hardcoding Axis navigation.",
                "documentationRoute": "/docs/framework/docs-documentation-publishing-runbook",
                "documentationFragment": "docsDocumentationPublishingRunbook-3-authoring-steps"
            }
        },
        {
            "id": "documentation-pages",
            "parentId": "documentation-management",
            "label": "Pages and Topic Content",
            "route": "/docs/designer/pages",
            "icon": "content",
            "order": 109,
            "group": {
                "id": "documentation",
                "label": "Documentation",
                "order": 1600
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "workbenchTarget": {
                "moduleName": "cms",
                "schemaName": "cmsDocumentationPage"
            },
            "requiredPermissions": [
                "documentation.draft.update"
            ],
            "featureState": "ACTIVE",
            "help": {
                "summary": "Author detailed topic pages with business summary, technical summary, visual requirements, source evidence, and rendered CMS page links.",
                "documentationRoute": "/docs/framework/docs-documentation-publishing-runbook",
                "documentationFragment": "docsDocumentationPublishingRunbook-3-authoring-steps"
            }
        },
        {
            "id": "documentation-access-policies",
            "parentId": "documentation-management",
            "label": "Audience and Access Policies",
            "route": "/docs/designer/access-policies",
            "icon": "security",
            "order": 110,
            "group": {
                "id": "documentation",
                "label": "Documentation",
                "order": 1600
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "workbenchTarget": {
                "moduleName": "cms",
                "schemaName": "cmsDocumentationAccessPolicy"
            },
            "requiredPermissions": [
                "documentation.accessPolicy.update"
            ],
            "featureState": "ACTIVE",
            "help": {
                "summary": "Decide which documentation is public in Nexus, authenticated in Axis, or limited by role, group, or permission.",
                "documentationRoute": "/docs/framework/docs-documentation-publishing-runbook",
                "documentationFragment": "docsDocumentationPublishingRunbook-3-authoring-steps"
            }
        },
        {
            "id": "documentation-publication-queue",
            "parentId": "documentation-management",
            "label": "Review and Publication Queue",
            "route": "/docs/designer/publication",
            "icon": "workflow",
            "order": 111,
            "group": {
                "id": "documentation",
                "label": "Documentation",
                "order": 1600
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "workbenchTarget": {
                "moduleName": "cms",
                "schemaName": "cmsDocumentationPublicationState"
            },
            "requiredPermissions": [
                "documentation.review",
                "documentation.approve",
                "documentation.publish"
            ],
            "featureState": "ACTIVE",
            "help": {
                "summary": "Review staged documentation changes, approval evidence, publish readiness, checksums, and admin override audit records.",
                "documentationRoute": "/docs/framework/docs-documentation-publishing-runbook",
                "documentationFragment": "docsDocumentationPublishingRunbook-5-review-and-online-activation"
            }
        },
        {
            "id": "documentation-search-preview",
            "parentId": "documentation-management",
            "label": "Search Metadata Preview",
            "route": "/docs/designer/search",
            "icon": "search",
            "order": 112,
            "group": {
                "id": "documentation",
                "label": "Documentation",
                "order": 1600
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "workbenchTarget": {
                "moduleName": "cms",
                "schemaName": "cmsDocumentationSearchMetadata"
            },
            "requiredPermissions": [
                "documentation.search.preview"
            ],
            "featureState": "ACTIVE",
            "help": {
                "summary": "Inspect current keyword metadata and external-search facets without making an index the content authority.",
                "documentationRoute": "/docs/framework/docs-documentation-publishing-runbook",
                "documentationFragment": "docsDocumentationPublishingRunbook-3-authoring-steps"
            }
        },
        {
            "id": "documentation-governance-readiness",
            "parentId": "documentation-management",
            "label": "Governance and Readiness",
            "route": "/docs/designer/governance",
            "icon": "validation",
            "order": 113,
            "group": {
                "id": "documentation",
                "label": "Documentation",
                "order": 1600
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "workbenchTarget": {
                "moduleName": "cms",
                "schemaName": "cmsDocumentationPublicationState",
                "governanceService": "DefaultCmsDocumentationGovernanceService",
                "authoringModelRoute": "/documentation/governance/model",
                "validationRoute": "/documentation/governance/validate",
                "renderProjectionRoute": "/documentation/governance/render-projection",
                "searchRoute": "/documentation/governance/search",
                "publicationHandoffRoute": "/documentation/governance/publication-handoff",
                "migrationPlanRoute": "/documentation/governance/migration-plan"
            },
            "requiredPermissions": [
                "documentation.submitReview"
            ],
            "featureState": "ACTIVE",
            "help": {
                "summary": "Check hierarchy, visual requirements, audience access, search metadata, source evidence, and nPublish handoff readiness before submitting documentation.",
                "documentationRoute": "/docs/framework/docs-documentation-publishing-runbook",
                "documentationFragment": "docsDocumentationPublishingRunbook-3-authoring-steps"
            }
        },
        {
            "id": "documentation-source-evidence",
            "parentId": "documentation-management",
            "label": "Source Evidence Review",
            "route": "/docs/designer/source-evidence",
            "icon": "validation",
            "order": 114,
            "group": {
                "id": "documentation",
                "label": "Documentation",
                "order": 1600
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "workbenchTarget": {
                "moduleName": "cms",
                "schemaName": "cmsDocumentationPage"
            },
            "requiredPermissions": [
                "documentation.sourceEvidence.review"
            ],
            "featureState": "ACTIVE",
            "help": {
                "summary": "Validate source ownership, checksums, visual evidence, diagrams, and implementation references before publication.",
                "documentationRoute": "/docs/framework/docs-documentation-publishing-runbook",
                "documentationFragment": "docsDocumentationPublishingRunbook-3-authoring-steps"
            }
        },
        {
            "id": "runtime-operations",
            "label": "Runtime Operations",
            "route": "/system-integrations#runtime-operations",
            "icon": "operations",
            "order": 91,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "DISABLED"
        },
        {
            "id": "modules-capabilities",
            "label": "Modules and Capabilities",
            "route": "/registry",
            "icon": "registry",
            "order": 100,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant"
            ],
            "featureState": "ACTIVE",
            "requiredPermissions": [
                "backoffice.registry.view"
            ]
        },
        {
            "id": "configuration-environments",
            "label": "Configuration and Environments",
            "route": "/administration/configuration",
            "icon": "settings",
            "order": 115,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant"
            ],
            "featureState": "DISABLED"
        },
        {
            "id": "integrations-connections",
            "label": "Integrations and Connections",
            "route": "/operations/integrations",
            "icon": "module",
            "order": 125,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant"
            ],
            "featureState": "DISABLED"
        },
        {
            "id": "apis-webhooks-events",
            "label": "APIs, Webhooks, and Events",
            "route": "/operations/events",
            "icon": "module",
            "order": 135,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant"
            ],
            "featureState": "DISABLED"
        },
        {
            "id": "data-exchange",
            "label": "Data Exchange",
            "route": "/operations/imports-exports",
            "icon": "import",
            "order": 145,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "ACTIVE",
            "requiredPermissions": [
                "import.release.view"
            ]
        },
        {
            "id": "schema-data-administration",
            "label": "Schema & Data Administration",
            "route": "/schema-workbench",
            "icon": "schema",
            "order": 155,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "ACTIVE",
            "requiredPermissions": [
                "system.schema.view"
            ]
        },
        {
            "id": "operational-monitoring-recovery",
            "label": "Operational Monitoring and Recovery",
            "route": "/operations/operational-failures",
            "icon": "health",
            "order": 165,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant"
            ],
            "featureState": "DISABLED"
        },
        {
            "id": "platform-policies-reference",
            "label": "Platform Policies and Reference Settings",
            "route": "/administration/policies-reference",
            "icon": "settings",
            "order": 175,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant"
            ],
            "featureState": "DISABLED"
        },
        {
            "id": "schema-workbench",
            "parentId": "schema-data-administration",
            "label": "Schema Workbench",
            "route": "/schema-workbench",
            "icon": "schema",
            "order": 170,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "help": {
                "summary": "Discover authorized backend schemas, query records, and use allowed operations without making Axis a schema or API authority.",
                "documentationRoute": "/docs/framework/schema-data-modeling-management",
                "documentationFragment": "schemaDataModelingManagement-1-shared-schema-metadata-for-every-api-consumer"
            },
            "featureState": "ACTIVE",
            "requiredPermissions": [
                "system.schema.view"
            ]
        },
        {
            "id": "system-integrations",
            "label": "System Workspace",
            "route": "/system-integrations",
            "icon": "operations",
            "order": 90,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "help": {
                "summary": "Review overall runtime status, modules requiring attention, failed integration/data-exchange operations, warnings, and authorized operational quick links.",
                "documentationRoute": "/docs/framework/platform-module-registry-journey",
                "documentationFragment": "platformModuleRegistryJourney-6-read-the-registry-without-confusing-its-states"
            },
            "featureState": "ACTIVE",
            "requiredPermissions": [
                "backoffice.registry.view"
            ]
        },
        {
            "id": "navigation-composition",
            "parentId": "modules-capabilities",
            "label": "Navigation Composition",
            "route": "/administration/navigation-composition",
            "icon": "route",
            "order": 105,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations",
                "administrator"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "help": {
                "summary": "Inspect the effective Axis navigation composition resolved from BackOffice module defaults and governed override readiness.",
                "documentationRoute": "/docs/framework/axis-business-customization",
                "documentationFragment": "axisBusinessCustomization-5-operations-and-governance"
            },
            "featureState": "PREVIEW",
            "requiredPermissions": [
                "backoffice.bootstrap.view"
            ]
        },
        {
            "id": "registry",
            "parentId": "modules-capabilities",
            "label": "Module Registry",
            "route": "/registry",
            "icon": "registry",
            "order": 100,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant"
            ],
            "help": {
                "summary": "Review registered BackOffice capabilities and module catalogue data contributed by owning modules.",
                "documentationRoute": "/docs/framework/platform-module-registry-journey",
                "documentationFragment": "platformModuleRegistryJourney-7-axis-administrator-walkthrough"
            },
            "featureState": "ACTIVE",
            "requiredPermissions": [
                "backoffice.registry.view"
            ]
        },
        {
            "id": "overall-runtime-status",
            "parentId": "system-integrations",
            "label": "Overall Runtime Status",
            "route": "/system-integrations",
            "icon": "operations",
            "order": 901,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "ACTIVE",
            "requiredPermissions": [
                "backoffice.registry.view"
            ]
        },
        {
            "id": "dashboard",
            "parentId": "system-integrations",
            "label": "Dashboard",
            "route": "/dashboard",
            "icon": "dashboard",
            "order": 900,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "help": {
                "summary": "Review functional readiness, guided setup, release-data progress, publishing attention, and next recommended Axis actions.",
                "documentationRoute": "/docs/nodics-axis",
                "documentationFragment": "overview-2-choose-an-application-from-the-dashboard"
            },
            "featureState": "ACTIVE",
            "requiredPermissions": [
                "axis.dashboard.view"
            ]
        },
        {
            "id": "modules-requiring-attention",
            "parentId": "system-integrations",
            "label": "Nodes and Modules Requiring Attention",
            "route": "/system-integrations#attention",
            "icon": "health",
            "order": 902,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "DISABLED"
        },
        {
            "id": "failed-integration-data-exchange",
            "parentId": "system-integrations",
            "label": "Failed Integration and Data-exchange Operations",
            "route": "/system-integrations#failed-operations",
            "icon": "validation",
            "order": 903,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "DISABLED"
        },
        {
            "id": "security-configuration-warnings",
            "parentId": "system-integrations",
            "label": "Security and Configuration Warnings",
            "route": "/system-integrations#warnings",
            "icon": "security",
            "order": 904,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "DISABLED"
        },
        {
            "id": "authorized-operational-quick-links",
            "parentId": "system-integrations",
            "label": "Authorized Operational Quick Links",
            "route": "/system-integrations#quick-links",
            "icon": "link",
            "order": 905,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "DISABLED"
        },
        {
            "id": "module-health",
            "parentId": "modules-capabilities",
            "label": "Module Health",
            "route": "/operations/module-health",
            "icon": "health",
            "order": 110,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant"
            ],
            "help": {
                "summary": "Inspect module registrations, availability, readiness, and refresh behavior from the BackOffice registry without replacing module-owned health authority.",
                "documentationRoute": "/docs/framework/platform-module-registry-journey",
                "documentationFragment": "platformModuleRegistryJourney-6-read-the-registry-without-confusing-its-states"
            },
            "featureState": "ACTIVE",
            "requiredPermissions": [
                "backoffice.registry.admin.view"
            ]
        },
        {
            "id": "imports-exports",
            "parentId": "data-exchange",
            "label": "Import & Export Workspace",
            "route": "/operations/imports-exports",
            "icon": "import",
            "order": 120,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "help": {
                "summary": "Review governed import and export flows, source files, run history, validation, and outbound data contracts owned by nImport and nExport.",
                "documentationRoute": "/docs/framework/data-import-export-migration",
                "documentationFragment": "dataImportExportMigration-7-two-data-creation-lanes"
            },
            "featureState": "ACTIVE",
            "requiredPermissions": [
                "import.release.view"
            ]
        },
        {
            "id": "integrations",
            "parentId": "integrations-connections",
            "label": "Integration Workspace",
            "route": "/operations/integrations",
            "icon": "module",
            "order": 130,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant"
            ],
            "featureState": "DISABLED"
        },
        {
            "id": "events",
            "parentId": "apis-webhooks-events",
            "label": "Events",
            "route": "/operations/events",
            "icon": "module",
            "order": 140,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant"
            ],
            "featureState": "DISABLED"
        },
        {
            "id": "audit-trail",
            "parentId": "operational-monitoring-recovery",
            "label": "Operational Audit",
            "route": "/operations/audit-trail",
            "icon": "module",
            "order": 150,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant"
            ],
            "featureState": "DISABLED"
        },
        {
            "id": "operational-failures",
            "parentId": "operational-monitoring-recovery",
            "label": "Operational Failures",
            "route": "/operations/operational-failures",
            "icon": "module",
            "order": 160,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant"
            ],
            "featureState": "DISABLED"
        },
        {
            "id": "axis-configuration",
            "parentId": "configuration-environments",
            "label": "Axis Configuration",
            "route": "/administration/axis-configuration",
            "icon": "settings",
            "order": 180,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant"
            ],
            "featureState": "DISABLED"
        },
        {
            "id": "module-configuration",
            "parentId": "configuration-environments",
            "label": "Module Configuration",
            "route": "/administration/module-configuration",
            "icon": "settings",
            "order": 190,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant"
            ],
            "featureState": "DISABLED"
        },
        {
            "id": "localization",
            "parentId": "platform-policies-reference",
            "label": "Localization",
            "route": "/administration/localization",
            "icon": "settings",
            "order": 200,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant"
            ],
            "featureState": "DISABLED"
        },
        {
            "id": "units",
            "parentId": "platform-policies-reference",
            "label": "Units",
            "route": "/administration/units",
            "icon": "settings",
            "order": 210,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant"
            ],
            "featureState": "DISABLED"
        },
        {
            "id": "security-policies",
            "parentId": "platform-policies-reference",
            "label": "Security Policies",
            "route": "/administration/security-policies",
            "icon": "settings",
            "order": 220,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant"
            ],
            "featureState": "DISABLED"
        },
        {
            "id": "themes-branding",
            "parentId": "cms-themes-branding",
            "parentModuleName": "cms",
            "label": "Themes and Branding",
            "route": "/administration/themes-branding",
            "icon": "settings",
            "order": 230,
            "group": {
                "id": "content",
                "label": "Content and Experience",
                "order": 200
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant"
            ],
            "featureState": "DISABLED"
        },
        {
            "id": "system-information",
            "parentId": "runtime-operations",
            "label": "System Information",
            "route": "/administration/system-information",
            "icon": "settings",
            "order": 240,
            "group": {
                "id": "system-integrations",
                "label": "System & Integrations",
                "order": 100
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant"
            ],
            "featureState": "DISABLED"
        }
    ]
};

module.exports = {
    /** Registers this module BackOffice capability provider. */
    init: function () {
        SERVICE.DefaultModuleRegistrationAgentService.registerBackofficeCapabilityProvider('backoffice', this);
        return Promise.resolve(true);
    },
    /** Completes provider lifecycle initialization. */
    postInit: function () { return Promise.resolve(true); },
    /** Normalizes BackOffice navigation groups into the governed Axis hierarchy. */
    normalizeNavigationHierarchy: function (contract) {
        const registry = 'backoffice.registry.view';
        const requireRegistry = item => {
            item.requiredPermissions = [...new Set([registry, ...(item.requiredPermissions || [])])];
        };
        contract.navigation.forEach(item => {
            // Only the independent owner workflows can run without registry inspection.
            if (item.group?.id !== 'documentation' &&
                !['setup-accelerators', 'data-exchange', 'imports-exports'].includes(item.id)) requireRegistry(item);
            if (!item.group) return;
            if (item.group.id === 'workspace') {
                item.group = {
                    id: 'process-and-automations',
                    label: 'Process & Automations',
                    order: 1500
                };
            } else if (item.group.id === 'system-integrations') {
                item.group.label = 'System & Integrations';
                item.group.order = 100;
            } else if (item.group.id === 'documentation') {
                item.group.label = 'Documentation';
                item.group.order = 1600;
            }
        });
        return contract;
    },
    /** Returns this module owned BackOffice capability contract. */
    getCapability: function () { return this.normalizeNavigationHierarchy(JSON.parse(JSON.stringify(capability))); }
};
