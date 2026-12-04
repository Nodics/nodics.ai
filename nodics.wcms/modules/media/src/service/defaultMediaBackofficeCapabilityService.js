/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module media/service/DefaultMediaBackofficeCapabilityService
 * @description Publishes the concrete media-owned BackOffice capability projection.
 * @layer service
 * @owner media
 * @override A later active module can extend DefaultMediaBackofficeCapabilityService through the service loader using the same artifact name.
 */
const mergeWith = require('lodash/mergeWith');
const libraryDefaults = require('../../data/backoffice/mediaLibraryWorkspaceData');
const capability = {
    "enabled": true,
    "capabilityId": "media-management",
    "displayName": "Media Management",
    "category": "platform",
    "icon": "media",
    "contractVersion": 0,
    "minimumClientContractVersion": 0,
    "roles": [
        "FUNCTIONAL_CAPABILITY_PROVIDER"
    ],
    "discovery": {
        "openApiPath": "/nodics/system/v0/contract/openapi/internal",
        "contractVersion": 0
    },
    "requiredPermissions": [
        "media.content.read"
    ],
    "navigation": [
        {
            "id": "media-management",
            "label": "Media Workspace",
            "route": "/media",
            "icon": "media",
            "order": 300,
            "group": {
                "id": "media-management",
                "label": "Media Management",
                "order": 300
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
                "summary": "Review governed media overview, upload entry points, recent uploads, attention states, provider health, usage alerts, and lifecycle signals.",
                "documentationRoute": "/docs/framework/wcms-media-management",
                "documentationFragment": "wcmsMediaManagement-2-business-perspective"
            },
            "featureState": "ACTIVE",
            "requiredPermissions": [
                "media.storage.policy.view"
            ]
        },
        {
            "id": "media-library",
            "label": "Media Library",
            "route": "/media/library",
            "icon": "media",
            "order": 310,
            "group": {
                "id": "media-management",
                "label": "Media Management",
                "order": 300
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
                "summary": "Search, filter, upload, preview, inspect, download, retire, restore, and classify governed media assets.",
                "documentationRoute": "/docs/framework/wcms-media-operations-runbook",
                "documentationFragment": "wcmsMediaOperationsRunbook-5-publication-and-dr"
            },
            "featureState": "PREVIEW",
            "requiredPermissions": [
                "media.storage.policy.view"
            ]
        },
        {
            "id": "media-overview",
            "parentId": "media-management",
            "label": "Media Overview",
            "route": "/media#overview",
            "icon": "dashboard",
            "order": 261,
            "group": {
                "id": "media-management",
                "label": "Media Management",
                "order": 300
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "DISABLED",
            "requiredPermissions": [
                "media.storage.policy.view"
            ]
        },
        {
            "id": "upload-media",
            "parentId": "media-management",
            "label": "Upload Media",
            "route": "/media#upload",
            "icon": "upload",
            "order": 262,
            "group": {
                "id": "media-management",
                "label": "Media Management",
                "order": 300
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "DISABLED",
            "requiredPermissions": [
                "media.storage.policy.view"
            ]
        },
        {
            "id": "recently-uploaded-media",
            "parentId": "media-management",
            "label": "Recently Uploaded",
            "route": "/media#recently-uploaded",
            "icon": "history",
            "order": 263,
            "group": {
                "id": "media-management",
                "label": "Media Management",
                "order": 300
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "DISABLED",
            "requiredPermissions": [
                "media.storage.policy.view"
            ]
        },
        {
            "id": "media-needing-attention",
            "parentId": "media-management",
            "label": "Media Needing Attention",
            "route": "/media#attention",
            "icon": "validation",
            "order": 264,
            "group": {
                "id": "media-management",
                "label": "Media Management",
                "order": 300
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "DISABLED",
            "requiredPermissions": [
                "media.storage.policy.view"
            ]
        },
        {
            "id": "inactive-retired-media",
            "parentId": "media-management",
            "label": "Inactive or Retired Media",
            "route": "/media#inactive-retired",
            "icon": "archive",
            "order": 265,
            "group": {
                "id": "media-management",
                "label": "Media Management",
                "order": 300
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "DISABLED",
            "requiredPermissions": [
                "media.storage.policy.view"
            ]
        },
        {
            "id": "media-provider-health",
            "parentId": "media-management",
            "label": "Storage and Provider Health",
            "route": "/media#provider-health",
            "icon": "health",
            "order": 266,
            "group": {
                "id": "media-management",
                "label": "Media Management",
                "order": 300
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "DISABLED",
            "requiredPermissions": [
                "media.storage.policy.view"
            ]
        },
        {
            "id": "media-lifecycle-alerts",
            "parentId": "media-management",
            "label": "Usage and Lifecycle Alerts",
            "route": "/media#lifecycle-alerts",
            "icon": "validation",
            "order": 267,
            "group": {
                "id": "media-management",
                "label": "Media Management",
                "order": 300
            },
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "DISABLED",
            "requiredPermissions": [
                "media.storage.policy.view"
            ]
        },
        {
            "id": "media",
            "parentId": "media-library",
            "label": "All Media",
            "route": "/media/items",
            "icon": "media",
            "order": 261,
            "group": {
                "id": "media-management",
                "label": "Media Management",
                "order": 300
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
                "summary": "Upload, preview, search, select, and inspect media records while media owns storage, metadata, and delivery policy.",
                "documentationRoute": "/docs/framework/wcms-media-operations-runbook",
                "documentationFragment": "wcmsMediaOperationsRunbook-5-publication-and-dr"
            },
            "featureState": "PREVIEW",
            "requiredPermissions": [
                "media.storage.policy.view"
            ],
            "workbenchTarget": { "moduleName": "media", "schemaName": "media" }
        },
        {
            "id": "media-folders",
            "label": "Folders and Intake Policies",
            "route": "/media/folders",
            "icon": "folder",
            "order": 320,
            "group": {
                "id": "media-management",
                "label": "Media Management",
                "order": 300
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
                "summary": "Review and manage purpose-based media folder policy, upload constraints, storage routing, and lifecycle boundaries.",
                "documentationRoute": "/docs/framework/wcms-media-operations-runbook",
                "documentationFragment": "wcmsMediaOperationsRunbook-4-storage-and-provider-model"
            },
            "featureState": "PREVIEW",
            "requiredPermissions": [
                "media.storage.policy.view"
            ],
            "workbenchTarget": { "moduleName": "media", "schemaName": "mediaFolder" }
        },
        {
            "id": "media-sets",
            "label": "Media Sets and Galleries",
            "route": "/media/sets",
            "icon": "gallery",
            "order": 340,
            "group": {
                "id": "media-management",
                "label": "Media Management",
                "order": 300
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
                "summary": "Manage ordered media sets such as galleries while callers reference media-set identity instead of duplicating file metadata.",
                "documentationRoute": "/docs/framework/wcms-media-management",
                "documentationFragment": "wcmsMediaManagement-2-business-perspective"
            },
            "featureState": "PREVIEW",
            "requiredPermissions": [
                "media.storage.policy.view"
            ]
        },
        {
            "id": "media-formats",
            "label": "Formats and Variants",
            "route": "/media/formats",
            "icon": "format",
            "order": 330,
            "group": {
                "id": "media-management",
                "label": "Media Management",
                "order": 300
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
                "summary": "Manage allowed media formats, MIME policy, extensions, and conversion or delivery expectations through media configuration.",
                "documentationRoute": "/docs/framework/wcms-media-management",
                "documentationFragment": "wcmsMediaManagement-2-business-perspective"
            },
            "featureState": "PREVIEW",
            "requiredPermissions": [
                "media.storage.policy.view"
            ],
            "workbenchTarget": { "moduleName": "media", "schemaName": "mediaFormat" }
        },
        {
            "id": "media-usage",
            "label": "Usage and References",
            "route": "/media/usage",
            "icon": "reference",
            "order": 350,
            "group": {
                "id": "media-management",
                "label": "Media Management",
                "order": 300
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
                "summary": "Inspect which business records reference media items or media sets without transferring ownership away from the caller module.",
                "documentationRoute": "/docs/framework/wcms-media-management",
                "documentationFragment": "wcmsMediaManagement-2-business-perspective"
            },
            "featureState": "PREVIEW",
            "requiredPermissions": [
                "media.storage.policy.view"
            ]
        },
        {
            "id": "media-placements",
            "label": "Media Placements",
            "route": "/media/placements",
            "icon": "server",
            "order": 355,
            "group": {
                "id": "media-management",
                "label": "Media Management",
                "order": 300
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
                "summary": "Inspect physical placement evidence for logical media across active production and replication locations without exposing raw storage keys.",
                "documentationRoute": "/docs/framework/wcms-media-operations-runbook",
                "documentationFragment": "wcmsMediaOperationsRunbook-4-storage-and-provider-model"
            },
            "featureState": "PREVIEW",
            "requiredPermissions": [
                "media.storage.policy.view"
            ],
            "workbenchTarget": { "moduleName": "media", "schemaName": "mediaPlacement" }
        },
        {
            "id": "media-replication",
            "label": "Replication Queue",
            "route": "/media/replication",
            "icon": "sync",
            "order": 356,
            "group": {
                "id": "media-management",
                "label": "Media Management",
                "order": 300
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
                "summary": "Track failed, scheduled, escalated, and synchronized media replication obligations for production and DR targets.",
                "documentationRoute": "/docs/framework/wcms-media-operations-runbook",
                "documentationFragment": "wcmsMediaOperationsRunbook-5-publication-and-dr"
            },
            "featureState": "PREVIEW",
            "requiredPermissions": [
                "media.storage.policy.view"
            ],
            "workbenchTarget": { "moduleName": "media", "schemaName": "mediaReplicationQueue" }
        },
        {
            "id": "media-artifacts",
            "label": "Physical Artifacts",
            "route": "/media/artifacts",
            "icon": "file",
            "order": 352,
            "group": { "id": "media-management", "label": "Media Management", "order": 300 },
            "perspectives": ["operations"],
            "contexts": ["environment", "tenant", "enterprise"],
            "help": { "summary": "Review generic physical artifact identity, lifecycle, publishability, owner evidence, and provider placement without exposing raw storage keys.", "documentationRoute": "/docs/framework/wcms-media-operations-runbook", "documentationFragment": "wcmsMediaOperationsRunbook-4-storage-and-provider-model" },
            "featureState": "PREVIEW",
            "requiredPermissions": ["media.storage.policy.view"],
            "workbenchTarget": { "moduleName": "media", "schemaName": "mediaPhysicalArtifact" }
        },
        {
            "id": "media-transfer-manifests",
            "label": "Transfer Manifests",
            "route": "/media/transfer-manifests",
            "icon": "sync",
            "order": 353,
            "group": { "id": "media-management", "label": "Media Management", "order": 300 },
            "perspectives": ["operations"],
            "contexts": ["environment", "tenant", "enterprise"],
            "help": { "summary": "Review physical transfer manifests that bind publishable business data to required media artifacts for Staged, Online, and DR movement.", "documentationRoute": "/docs/framework/wcms-media-operations-runbook", "documentationFragment": "wcmsMediaOperationsRunbook-5-publication-and-dr" },
            "featureState": "PREVIEW",
            "requiredPermissions": ["media.storage.policy.view"],
            "workbenchTarget": { "moduleName": "media", "schemaName": "mediaTransferManifest" }
        },
        {
            "id": "media-publication-receipts",
            "label": "Publication Receipts",
            "route": "/media/publication-receipts",
            "icon": "receipt",
            "order": 354,
            "group": { "id": "media-management", "label": "Media Management", "order": 300 },
            "perspectives": ["operations"],
            "contexts": ["environment", "tenant", "enterprise"],
            "help": { "summary": "Review target import, audit, replication, cleanup, and rollback receipts for physical media artifacts.", "documentationRoute": "/docs/framework/wcms-media-operations-runbook", "documentationFragment": "wcmsMediaOperationsRunbook-5-publication-and-dr" },
            "featureState": "PREVIEW",
            "requiredPermissions": ["media.storage.policy.view"],
            "workbenchTarget": { "moduleName": "media", "schemaName": "mediaPublicationReceipt" }
        },
        {
            "id": "media-cleanup-candidates",
            "label": "Cleanup Candidates",
            "route": "/media/cleanup-candidates",
            "icon": "cleanup",
            "order": 357,
            "group": { "id": "media-management", "label": "Media Management", "order": 300 },
            "perspectives": ["operations"],
            "contexts": ["environment", "tenant", "enterprise"],
            "help": {
                "summary": "Review media cleanup candidates before passive marking or approved physical deletion across Staged, Online, and DR locations.",
                "documentationRoute": "/docs/framework/wcms-media-operations-runbook",
                "documentationFragment": "wcmsMediaOperationsRunbook-6-operations"
            },
            "featureState": "PREVIEW",
            "requiredPermissions": ["media.cleanup.view"],
            "workbenchTarget": { "moduleName": "media", "schemaName": "mediaCleanupCandidate" }
        },
        {
            "id": "media-cleanup-jobs",
            "label": "Cleanup Jobs and Audit",
            "route": "/media/cleanup-jobs",
            "icon": "job",
            "order": 358,
            "group": { "id": "media-management", "label": "Media Management", "order": 300 },
            "perspectives": ["operations"],
            "contexts": ["environment", "tenant", "enterprise"],
            "help": {
                "summary": "Operate cleanup scans, passive retention jobs, approval evidence, and cleanup audit outcomes through governed Media APIs.",
                "documentationRoute": "/docs/framework/wcms-media-operations-runbook",
                "documentationFragment": "wcmsMediaOperationsRunbook-6-operations"
            },
            "featureState": "PREVIEW",
            "requiredPermissions": ["media.cleanup.view"],
            "workbenchTarget": { "moduleName": "media", "schemaName": "mediaCleanupCandidate" }
        },
        {
            "id": "storage-delivery",
            "label": "Storage and Delivery",
            "route": "/media/storage-delivery",
            "icon": "storage",
            "order": 360,
            "group": {
                "id": "media-management",
                "label": "Media Management",
                "order": 300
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
                "summary": "Review storage providers, access URLs, delivery, downloads, and private/public media behavior without exposing provider secrets or raw paths.",
                "documentationRoute": "/docs/framework/wcms-media-storage-delivery",
                "documentationFragment": "wcmsMediaStorageDelivery-1-delivery-flow"
            },
            "featureState": "PREVIEW",
            "requiredPermissions": [
                "media.storage.policy.view"
            ]
        }
    ]
};

const defaultMediaHelp = {
    summary: "Review governed media lifecycle operations through the nMedia-owned storage, policy, reference, publication, and delivery contracts.",
    documentationRoute: "/docs/framework/wcms-media-operations-runbook",
    documentationFragment: "wcmsMediaOperationsRunbook-5-publication-and-dr"
};

module.exports = {
    /** Registers this module BackOffice capability provider. */
    init: function () {
        SERVICE.DefaultModuleRegistrationAgentService.registerBackofficeCapabilityProvider('media', this);
        return Promise.resolve(true);
    },
    /** Completes provider lifecycle initialization. */
    postInit: function () { return Promise.resolve(true); },
    /** Returns this module owned BackOffice capability contract. */
    getCapability: function () {
        let result = JSON.parse(JSON.stringify(capability));
        result.navigation = (result.navigation || []).map(entry => Object.assign({ help: defaultMediaHelp }, entry));
        const media = CONFIG.get('media') || {};
        const library = mergeWith({}, libraryDefaults, media.library || {},
            (current, override) => Array.isArray(override) ? override : undefined);
        for (const entry of result.navigation) {
            if (['media-library', 'media'].includes(entry.id)) {
                entry.featureState = 'ACTIVE';
                delete entry.workbenchTarget;
                entry.backendWorkspace = JSON.parse(JSON.stringify(library.workspace));
                entry.help = { ...defaultMediaHelp, summary: 'Inspect scoped current Media metadata and exact versions through the governed library API.' };
            }
        }
        result.navigation.push({
            id: 'media-publication-requests', parentId: 'media-library', label: 'Request Media Publication',
            route: '/media/publication', icon: 'media', order: 312,
            group: { id: 'media-management', label: 'Media Management', order: 300 },
            perspectives: ['operations'], contexts: ['environment', 'tenant', 'enterprise'],
            featureState: 'ACTIVE',
            requiredPermissions: ['media.storage.policy.view', 'publish.lifecycle.create',
                'publish.lifecycle.validate', 'publish.lifecycle.requestApproval', 'process.instance.start', 'process.definition.read'],
            help: { ...defaultMediaHelp, summary: 'Request approval for an explicit Media source version; this does not approve or activate it.' },
            backendWorkspace: JSON.parse(JSON.stringify(library.publicationWorkspace))
        });
        return result;
    }
};
