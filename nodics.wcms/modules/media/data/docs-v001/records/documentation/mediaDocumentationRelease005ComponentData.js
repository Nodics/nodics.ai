/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module media/data/docs-v001/records/documentation/mediaDocumentationRelease005ComponentData
 * @owner media
 * @layer data
 * @override Author changes in the owning content pack and validate its manifest before administrative adoption.
 *  @description Immutable documentation provenance correction 0.0.2; article bodies preserved, normal Staged review and Online publication required. */
module.exports = {
  "record0": {
    "code": "nodicsDocsComponentwcmsMediaManagement",
    "typeCode": "nodicsDocumentationArticleComponentType",
    "renderer": "documentation.component.article",
    "accessMode": "PUBLIC",
    "properties": {
      "code": "wcms.media-management",
      "title": "Media management",
      "route": "/docs/framework/wcms-media-management",
      "section": "media-management",
      "sectionTitle": "Media Management",
      "group": "media-management",
      "groupTitle": "Media Management",
      "parentId": "media-management",
      "hierarchyPath": [
        "Media Management",
        "Media management"
      ],
      "hierarchyDepth": 2,
      "documentType": "overview",
      "audience": [
        "business",
        "architect",
        "administrator",
        "developer",
        "operator",
        "qa",
        "ai-tool"
      ],
      "businessAudience": [
        "business user",
        "administrator",
        "implementation partner"
      ],
      "technicalAudience": [
        "architect",
        "developer",
        "operator",
        "qa engineer",
        "ai tool"
      ],
      "summary": "Governed upload, storage policy, media metadata, source contexts, and safe frontend boundaries.",
      "visibility": "public",
      "accessMode": "PUBLIC",
      "publiclyAvailable": true,
      "requiresAuthentication": false,
      "allowedRoles": [],
      "allowedGroups": [],
      "allowedPermissions": [],
      "lifecycleState": "STAGED",
      "version": "0.0.5",
      "maturityState": "operational",
      "implementationState": "current",
      "renderingComponent": "documentation.component.article",
      "relatedPages": [
        "wcms.overview",
        "commerce.base-foundations",
        "wcms.media-storage-delivery",
        "wcms.media-import-publication"
      ],
      "sourceEvidence": [
        "../../../nodics.docs/data/manifest.json",
        "../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
        "package.json",
        "src/schemas",
        "src/service"
      ],
      "visualRequirements": [
        "lifecycle-state-diagram",
        "table"
      ],
      "searchKeywords": [
        "media-management",
        "media-lifecycle-and-storage",
        "media-management"
      ],
      "topicKeywords": [
        "Media Management",
        "Media Lifecycle and Storage",
        "Media management"
      ],
      "headings": [
        {
          "text": "Media model",
          "anchor": "wcmsMediaManagement-1-media-model",
          "level": 2
        },
        {
          "text": "Business perspective",
          "anchor": "wcmsMediaManagement-2-business-perspective",
          "level": 2
        },
        {
          "text": "Developer perspective",
          "anchor": "wcmsMediaManagement-3-developer-perspective",
          "level": 2
        },
        {
          "text": "Continue with",
          "anchor": "wcmsMediaManagement-4-continue-with",
          "level": 2
        },
        {
          "text": "Operational evidence",
          "anchor": "wcmsMediaManagement-5-operational-evidence",
          "level": 2
        },
        {
          "text": "Reader and implementation contract",
          "anchor": "wcmsMediaManagement-6-reader-and-implementation-contract",
          "level": 2
        },
        {
          "text": "Common mistakes",
          "anchor": "wcmsMediaManagement-7-common-mistakes",
          "level": 2
        },
        {
          "text": "Verification",
          "anchor": "wcmsMediaManagement-8-verification",
          "level": 2
        }
      ],
      "blocks": [
        {
          "kind": "paragraph",
          "text": "Media Management explains how Nodics stores, relates, publishes, and delivers images and files used by Nexus, Agora, Axis, documentation, and other business experiences. This page is the overview. Detailed asset storage and publication journeys live in the sibling topics."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Media model",
          "anchor": "wcmsMediaManagement-1-media-model"
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart LR\n  Source[\"Module or Axis upload\"] --> Asset[\"Physical asset\"]\n  Source --> Media[\"Media record\"]\n  Media --> Usage[\"Page, article, product, or component\"]\n  Usage --> Publish[\"Staged to Online\"]\n  Publish --> Delivery[\"Frontend delivery\"]"
        },
        {
          "kind": "table",
          "headers": [
            "Area",
            "Rule"
          ],
          "rows": [
            [
              "Physical asset",
              "Must be present, copyable, and tied to the owning module or upload source."
            ],
            [
              "Media record",
              "Must describe business meaning, visibility, and usage context."
            ],
            [
              "Publication",
              "Must move media data and referenced assets together."
            ],
            [
              "Frontend",
              "Must render backend-published media or a deliberate fallback state."
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Business perspective",
          "anchor": "wcmsMediaManagement-2-business-perspective"
        },
        {
          "kind": "paragraph",
          "text": "For business users, media is part of the customer experience. A banner, blog image, product image, documentation screenshot, or news asset should not appear by accident or disappear after publishing. Axis should make the media status clear: uploaded, related to content, staged, approved, online, retired, or missing."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Developer perspective",
          "anchor": "wcmsMediaManagement-3-developer-perspective"
        },
        {
          "kind": "paragraph",
          "text": "Developers should not bury storefront images in frontend-only folders when the image is business content. Module-owned seed media belongs with module data and must be imported with the related content pack. Runtime uploads need media records, storage provider behavior, access rules, and delivery URLs that match the site and tenant."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Continue with",
          "anchor": "wcmsMediaManagement-4-continue-with"
        },
        {
          "kind": "unordered-list",
          "items": [
            "**Media Storage and Delivery** for provider selection, URL generation, access, and runtime delivery behavior.",
            "**Media Import and Publication** for seed assets, content packs, media object creation, publication, and fresh-schema verification.",
            "**WCMS Content Management** for pages, content areas, and components that use media."
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Operational evidence",
          "anchor": "wcmsMediaManagement-5-operational-evidence"
        },
        {
          "kind": "paragraph",
          "text": "The page should show how a user proves media is not only configured but actually usable. Evidence includes the source module or upload owner, the media code, the related content item, the active provider, the resolved delivery URL, and the browser result. For project customization, add the exact place where the customer changes the provider, asset source, access rule, or validation rule. That evidence matters because media problems usually appear as broken customer pages, not obvious backend errors."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Reader and implementation contract",
          "anchor": "wcmsMediaManagement-6-reader-and-implementation-contract"
        },
        {
          "kind": "paragraph",
          "text": "A beginner should understand that media is both a file and a governed record. A business user should know why an image is visible, unpublished, retired, or missing. A developer should know where the source asset lives, which media record represents it, which content item references it, and which provider delivers it. An operator should know how to inspect physical availability, Online state, access mode, and browser loading errors."
        },
        {
          "kind": "paragraph",
          "text": "Every media topic must include source ownership, storage provider, media record fields, usage relation, visibility, publication behavior, fallback state, and browser verification. If a customer can replace or upload the asset from Axis, the page must also explain permissions, validation, size constraints, and rollback."
        },
        {
          "kind": "paragraph",
          "text": "This extension guidance must stay linked to the owning project or capability page whenever a customer customizes the behavior."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Common mistakes",
          "anchor": "wcmsMediaManagement-7-common-mistakes"
        },
        {
          "kind": "unordered-list",
          "items": [
            "Importing content data without the referenced media records and files.",
            "Keeping business images hardcoded in Nexus or Agora source.",
            "Publishing a page without validating media delivery in the browser.",
            "Documenting a media use case without storage provider and access rules."
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Verification",
          "anchor": "wcmsMediaManagement-8-verification"
        },
        {
          "kind": "paragraph",
          "text": "Verify media by checking the physical asset, media record, usage relation, publication state, frontend URL, browser rendering, and missing-asset fallback. A beginner should understand why the image appears; a developer should know where it comes from; an operator should know how to diagnose it."
        },
        {
          "kind": "paragraph",
          "text": "Customer photo operations preserve the authenticated customer bearer header when resolving the canonical owner through Profile. Missing credentials or a tenant mismatch are rejected; request-body credentials are never trusted. Runtime service credentials must not substitute for the customer session in this lookup."
        },
        {
          "kind": "paragraph",
          "text": "Exact retained Media review evidence is read-only and separate from current working metadata or public delivery. Authorized human reviewers inspect captured file name, actual version, MIME and size through Media using the original publication, root and retained source identity. Existing publication-view and Media-read rights intersect under the original tenant and enterprise. An explicit bounded raster preview verifies retained bytes and SHA-256; denied, unsupported, oversized or corrupt content never falls back to current assets or public URLs. Metadata inspection does not read provider bytes or certify their availability. Old actor/source responses and temporary image URLs are retired. Working-asset and publication links require current catalogue admission and execute no command. Process retains its pinned review context, task decision checks and audit. Customize bounded EN/AR copy and narrower preview limits in Media, never browser storage rules, new grants, historical workflow context or direct database data."
        }
      ],
      "searchText": "Media Management explains how Nodics stores, relates, publishes, and delivers images and files used by Nexus, Agora, Axis, documentation, and other business experiences. This page is the overview. Detailed asset storage and publication journeys live in the sibling topics.\n\n## Media model\n\n```mermaid\nflowchart LR\n  Source[\"Module or Axis upload\"] --> Asset[\"Physical asset\"]\n  Source --> Media[\"Media record\"]\n  Media --> Usage[\"Page, article, product, or component\"]\n  Usage --> Publish[\"Staged to Online\"]\n  Publish --> Delivery[\"Frontend delivery\"]\n```\n\n| Area | Rule |\n| --- | --- |\n| Physical asset | Must be present, copyable, and tied to the owning module or upload source. |\n| Media record | Must describe business meaning, visibility, and usage context. |\n| Publication | Must move media data and referenced assets together. |\n| Frontend | Must render backend-published media or a deliberate fallback state. |\n\n## Business perspective\n\nFor business users, media is part of the customer experience. A banner, blog image, product image, documentation screenshot, or news asset should not appear by accident or disappear after publishing. Axis should make the media status clear: uploaded, related to content, staged, approved, online, retired, or missing.\n\n## Developer perspective\n\nDevelopers should not bury storefront images in frontend-only folders when the image is business content. Module-owned seed media belongs with module data and must be imported with the related content pack. Runtime uploads need media records, storage provider behavior, access rules, and delivery URLs that match the site and tenant.\n\n## Continue with\n\n- **Media Storage and Delivery** for provider selection, URL generation, access, and runtime delivery behavior.\n- **Media Import and Publication** for seed assets, content packs, media object creation, publication, and fresh-schema verification.\n- **WCMS Content Management** for pages, content areas, and components that use media.\n\n## Operational evidence\n\nThe page should show how a user proves media is not only configured but actually usable. Evidence includes the source module or upload owner, the media code, the related content item, the active provider, the resolved delivery URL, and the browser result. For project customization, add the exact place where the customer changes the provider, asset source, access rule, or validation rule. That evidence matters because media problems usually appear as broken customer pages, not obvious backend errors.\n\n## Reader and implementation contract\n\nA beginner should understand that media is both a file and a governed record. A business user should know why an image is visible, unpublished, retired, or missing. A developer should know where the source asset lives, which media record represents it, which content item references it, and which provider delivers it. An operator should know how to inspect physical availability, Online state, access mode, and browser loading errors.\n\nEvery media topic must include source ownership, storage provider, media record fields, usage relation, visibility, publication behavior, fallback state, and browser verification. If a customer can replace or upload the asset from Axis, the page must also explain permissions, validation, size constraints, and rollback.\n\nThis extension guidance must stay linked to the owning project or capability page whenever a customer customizes the behavior.\n\n## Common mistakes\n\n- Importing content data without the referenced media records and files.\n- Keeping business images hardcoded in Nexus or Agora source.\n- Publishing a page without validating media delivery in the browser.\n- Documenting a media use case without storage provider and access rules.\n\n## Verification\n\nVerify media by checking the physical asset, media record, usage relation, publication state, frontend URL, browser rendering, and missing-asset fallback. A beginner should understand why the image appears; a developer should know where it comes from; an operator should know how to diagnose it.\n\nCustomer photo operations preserve the authenticated customer bearer header when resolving the canonical owner through Profile. Missing credentials or a tenant mismatch are rejected; request-body credentials are never trusted. Runtime service credentials must not substitute for the customer session in this lookup.\n\nExact retained Media review evidence is read-only and separate from current working metadata or public delivery. Authorized human reviewers inspect captured file name, actual version, MIME and size through Media using the original publication, root and retained source identity. Existing publication-view and Media-read rights intersect under the original tenant and enterprise. An explicit bounded raster preview verifies retained bytes and SHA-256; denied, unsupported, oversized or corrupt content never falls back to current assets or public URLs. Metadata inspection does not read provider bytes or certify their availability. Old actor/source responses and temporary image URLs are retired. Working-asset and publication links require current catalogue admission and execute no command. Process retains its pinned review context, task decision checks and audit. Customize bounded EN/AR copy and narrower preview limits in Media, never browser storage rules, new grants, historical workflow context or direct database data.\n",
      "previous": {
        "title": "Search, Indexing, and Discovery",
        "route": "/docs/framework/discovery-search-indexing"
      },
      "next": {
        "title": "Media Storage and Delivery",
        "route": "/docs/framework/wcms-media-storage-delivery"
      },
      "source": {
        "repository": "nodics.ai",
        "functionalModule": "nodics.wcms",
        "technicalModule": "media",
        "owner": "media",
        "sourcePath": "data/docs-v001/records/documentation/mediaDocumentationRelease005ComponentData.js",
        "path": "data/docs-v001/records/documentation/mediaDocumentationRelease005ComponentData.js",
        "wordCount": 754,
        "checksum": "8728419320d4330e74adef678d8d0fc68ec4901cf80811170f40899936a5dafa"
      },
      "slug": "wcms-media-management",
      "locale": "en",
      "navigationGroup": "Media Lifecycle and Storage",
      "navigationGroupCode": "media-lifecycle-and-storage",
      "navigationGroupOrder": 10,
      "navigationOrder": 10,
      "references": [
        {
          "documentId": "wcms.overview",
          "owner": "wcms"
        },
        {
          "documentId": "commerce.base-foundations",
          "owner": "nodics.docs"
        },
        {
          "documentId": "wcms.media-storage-delivery",
          "owner": "media"
        },
        {
          "documentId": "wcms.media-import-publication",
          "owner": "media"
        }
      ]
    },
    "active": true
  },
  "record1": {
    "code": "nodicsDocsComponentwcmsMediaStorageDelivery",
    "typeCode": "nodicsDocumentationArticleComponentType",
    "renderer": "documentation.component.article",
    "accessMode": "PUBLIC",
    "properties": {
      "code": "wcms.media-storage-delivery",
      "title": "Media Storage and Delivery",
      "route": "/docs/framework/wcms-media-storage-delivery",
      "section": "media-management",
      "sectionTitle": "Media Management",
      "group": "media-management",
      "groupTitle": "Media Management",
      "parentId": "media-management",
      "hierarchyPath": [
        "Media Management",
        "Media Storage and Delivery"
      ],
      "hierarchyDepth": 2,
      "documentType": "overview",
      "audience": [
        "business",
        "architect",
        "administrator",
        "developer",
        "operator",
        "qa",
        "ai-tool"
      ],
      "businessAudience": [
        "business user",
        "administrator",
        "implementation partner"
      ],
      "technicalAudience": [
        "architect",
        "developer",
        "operator",
        "qa engineer",
        "ai tool"
      ],
      "summary": "Provider, access, URL, cache, and browser delivery model for media used by content and storefront experiences.",
      "visibility": "public",
      "accessMode": "PUBLIC",
      "publiclyAvailable": true,
      "requiresAuthentication": false,
      "allowedRoles": [],
      "allowedGroups": [],
      "allowedPermissions": [],
      "lifecycleState": "STAGED",
      "version": "0.0.5",
      "maturityState": "operational",
      "implementationState": "current",
      "renderingComponent": "documentation.component.article",
      "relatedPages": [
        "wcms.media-management"
      ],
      "sourceEvidence": [
        "../../../nodics.docs/data/manifest.json",
        "../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
        "package.json",
        "src/schemas",
        "src/service"
      ],
      "visualRequirements": [
        "diagram",
        "table"
      ],
      "searchKeywords": [
        "media-management",
        "media-lifecycle-and-storage",
        "media-management"
      ],
      "topicKeywords": [
        "Media Management",
        "Media Lifecycle and Storage",
        "Media management"
      ],
      "headings": [
        {
          "text": "Delivery flow",
          "anchor": "wcmsMediaStorageDelivery-1-delivery-flow",
          "level": 2
        },
        {
          "text": "Business perspective",
          "anchor": "wcmsMediaStorageDelivery-2-business-perspective",
          "level": 2
        },
        {
          "text": "Developer perspective",
          "anchor": "wcmsMediaStorageDelivery-3-developer-perspective",
          "level": 2
        },
        {
          "text": "Operator perspective",
          "anchor": "wcmsMediaStorageDelivery-4-operator-perspective",
          "level": 2
        },
        {
          "text": "Operational evidence",
          "anchor": "wcmsMediaStorageDelivery-5-operational-evidence",
          "level": 2
        },
        {
          "text": "Reader and implementation contract",
          "anchor": "wcmsMediaStorageDelivery-6-reader-and-implementation-contract",
          "level": 2
        },
        {
          "text": "Customization and extension guidance",
          "anchor": "wcmsMediaStorageDelivery-7-customization-and-extension-guidance",
          "level": 2
        },
        {
          "text": "Common mistakes",
          "anchor": "wcmsMediaStorageDelivery-8-common-mistakes",
          "level": 2
        },
        {
          "text": "Verification",
          "anchor": "wcmsMediaStorageDelivery-9-verification",
          "level": 2
        }
      ],
      "blocks": [
        {
          "kind": "paragraph",
          "text": "Media Storage and Delivery explains how Nodics serves images and files after they have been registered as media records. It focuses on provider behavior, access control, URL construction, cache behavior, and frontend delivery."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Delivery flow",
          "anchor": "wcmsMediaStorageDelivery-1-delivery-flow"
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart LR\n  Media[\"Media record\"] --> Provider[\"Storage provider\"]\n  Provider --> Url[\"Delivery URL\"]\n  Url --> Frontend[\"Nexus, Agora, Axis, or Docs\"]\n  Frontend --> Browser[\"Browser render\"]"
        },
        {
          "kind": "table",
          "headers": [
            "Concern",
            "Documentation requirement"
          ],
          "rows": [
            [
              "Provider",
              "Name local, cloud, or future provider behavior and configuration key."
            ],
            [
              "Path",
              "Explain generated path, module-owned seed path, or upload location."
            ],
            [
              "Access",
              "State whether the asset is public, authenticated, role-scoped, or internal."
            ],
            [
              "Cache",
              "Explain browser, CDN, or application cache invalidation if applicable."
            ],
            [
              "Failure",
              "Show missing, unpublished, forbidden, and retired media behavior."
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Business perspective",
          "anchor": "wcmsMediaStorageDelivery-2-business-perspective"
        },
        {
          "kind": "paragraph",
          "text": "Business users care that media appears in the right channel at the right time. A public Nexus hero image, an Agora product image, and an internal Axis document screenshot may have different visibility rules. Documentation must explain the business consequence of changing an image, retiring it, or moving it between public and authenticated delivery."
        },
        {
          "kind": "paragraph",
          "text": "The business problem this solves is broken trust: a published page with missing or inaccessible media looks unfinished even when the content records are valid."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Developer perspective",
          "anchor": "wcmsMediaStorageDelivery-3-developer-perspective"
        },
        {
          "kind": "paragraph",
          "text": "Developers should implement media delivery through a provider contract rather than hardcoded paths. A project can later move from local storage to a cloud provider or secured file gateway if the provider selection, configuration, and URL generation are documented. The media record should be the contract the frontend consumes, not the filesystem path."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Operator perspective",
          "anchor": "wcmsMediaStorageDelivery-4-operator-perspective"
        },
        {
          "kind": "paragraph",
          "text": "When an image is missing, check the provider, file, Media publication, referring page and delivery URL in that order. A local server keeps files under runtimeData/media by default. Within it, import holds managed sources and export holds generated downloads. Keep both separate from temporary import processing. A change of root does not move existing files."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Operational evidence",
          "anchor": "wcmsMediaStorageDelivery-5-operational-evidence"
        },
        {
          "kind": "paragraph",
          "text": "The documentation should provide enough evidence for a support user to separate provider failure from content failure. Include sample status values, expected HTTP behavior, access mode, and whether the URL is public or generated for an authenticated request. When a provider is replaced in a project layer, document the configuration change and the migration plan for already imported assets. This prevents a future team from changing storage successfully while still breaking every published page that expects older URLs."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Reader and implementation contract",
          "anchor": "wcmsMediaStorageDelivery-6-reader-and-implementation-contract"
        },
        {
          "kind": "paragraph",
          "text": "A beginner should understand that the delivery URL is not the source of truth; the media record and provider contract are. A business user should know whether an asset is safe for public display or limited to authenticated users. A developer should document provider selection, path generation, delivery route, cache policy, and how a different provider can be plugged in later. An operator should know which checks prove the asset is reachable and which failure means record, provider, access, or cache trouble."
        },
        {
          "kind": "paragraph",
          "text": "This page must be updated whenever a new provider, access mode, CDN strategy, signed URL rule, or cache invalidation pattern is introduced. The documentation should include diagrams and tables because media failures are easiest to solve when the user can see how record, storage, route, and browser are connected."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Customization and extension guidance",
          "anchor": "wcmsMediaStorageDelivery-7-customization-and-extension-guidance"
        },
        {
          "kind": "paragraph",
          "text": "When replacing a provider, document its access rules, delivery URLs, migration and rollback. Clients continue to use the backend delivery contract. Use media.storage.providers.local.basePath only when Media needs a different location. A relative path starts at the effective server storage root. An absolute path selects a dedicated location. Keep Staged and Online storage separate. The default local provider can still read a key from the same server’s previous temp/media directory. It refuses ambiguous copies and overwrites of previous keys. Custom locations are isolated. Reconcile retained images and exports before changing directories."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Common mistakes",
          "anchor": "wcmsMediaStorageDelivery-8-common-mistakes"
        },
        {
          "kind": "unordered-list",
          "items": [
            "Treating a static asset path as the media contract.",
            "Changing storage provider without documenting migration and rollback.",
            "Publishing public pages that reference authenticated-only media.",
            "Caching old media after a governed content update."
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Verification",
          "anchor": "wcmsMediaStorageDelivery-9-verification"
        },
        {
          "kind": "paragraph",
          "text": "Verify delivery by opening the rendered page, checking image load status, inspecting the media record, confirming access mode, and testing the configured provider. Include browser evidence for business acceptance and API/provider evidence for developer and operator acceptance."
        }
      ],
      "searchText": "Media Storage and Delivery explains how Nodics serves images and files after they have been registered as media records. It focuses on provider behavior, access control, URL construction, cache behavior, and frontend delivery.\n\n## Delivery flow\n\n```mermaid\nflowchart LR\n  Media[\"Media record\"] --> Provider[\"Storage provider\"]\n  Provider --> Url[\"Delivery URL\"]\n  Url --> Frontend[\"Nexus, Agora, Axis, or Docs\"]\n  Frontend --> Browser[\"Browser render\"]\n```\n\n| Concern | Documentation requirement |\n| --- | --- |\n| Provider | Name local, cloud, or future provider behavior and configuration key. |\n| Path | Explain generated path, module-owned seed path, or upload location. |\n| Access | State whether the asset is public, authenticated, role-scoped, or internal. |\n| Cache | Explain browser, CDN, or application cache invalidation if applicable. |\n| Failure | Show missing, unpublished, forbidden, and retired media behavior. |\n\n## Business perspective\n\nBusiness users care that media appears in the right channel at the right time. A public Nexus hero image, an Agora product image, and an internal Axis document screenshot may have different visibility rules. Documentation must explain the business consequence of changing an image, retiring it, or moving it between public and authenticated delivery.\n\nThe business problem this solves is broken trust: a published page with missing or inaccessible media looks unfinished even when the content records are valid.\n\n## Developer perspective\n\nDevelopers should implement media delivery through a provider contract rather than hardcoded paths. A project can later move from local storage to a cloud provider or secured file gateway if the provider selection, configuration, and URL generation are documented. The media record should be the contract the frontend consumes, not the filesystem path.\n\n## Operator perspective\n\nWhen an image is missing, check the provider, file, Media publication, referring page and delivery URL in that order. A local server keeps files under runtimeData/media by default. Within it, import holds managed sources and export holds generated downloads. Keep both separate from temporary import processing. A change of root does not move existing files.\n\n## Operational evidence\n\nThe documentation should provide enough evidence for a support user to separate provider failure from content failure. Include sample status values, expected HTTP behavior, access mode, and whether the URL is public or generated for an authenticated request. When a provider is replaced in a project layer, document the configuration change and the migration plan for already imported assets. This prevents a future team from changing storage successfully while still breaking every published page that expects older URLs.\n\n## Reader and implementation contract\n\nA beginner should understand that the delivery URL is not the source of truth; the media record and provider contract are. A business user should know whether an asset is safe for public display or limited to authenticated users. A developer should document provider selection, path generation, delivery route, cache policy, and how a different provider can be plugged in later. An operator should know which checks prove the asset is reachable and which failure means record, provider, access, or cache trouble.\n\nThis page must be updated whenever a new provider, access mode, CDN strategy, signed URL rule, or cache invalidation pattern is introduced. The documentation should include diagrams and tables because media failures are easiest to solve when the user can see how record, storage, route, and browser are connected.\n\n## Customization and extension guidance\n\nWhen replacing a provider, document its access rules, delivery URLs, migration and rollback. Clients continue to use the backend delivery contract. Use media.storage.providers.local.basePath only when Media needs a different location. A relative path starts at the effective server storage root. An absolute path selects a dedicated location. Keep Staged and Online storage separate. The default local provider can still read a key from the same server’s previous temp/media directory. It refuses ambiguous copies and overwrites of previous keys. Custom locations are isolated. Reconcile retained images and exports before changing directories.\n\n## Common mistakes\n\n- Treating a static asset path as the media contract.\n- Changing storage provider without documenting migration and rollback.\n- Publishing public pages that reference authenticated-only media.\n- Caching old media after a governed content update.\n\n## Verification\n\nVerify delivery by opening the rendered page, checking image load status, inspecting the media record, confirming access mode, and testing the configured provider. Include browser evidence for business acceptance and API/provider evidence for developer and operator acceptance.\n",
      "previous": {
        "title": "Media management",
        "route": "/docs/framework/wcms-media-management"
      },
      "next": {
        "title": "Media Import and Publication",
        "route": "/docs/framework/wcms-media-import-publication"
      },
      "source": {
        "repository": "nodics.ai",
        "functionalModule": "nodics.wcms",
        "technicalModule": "media",
        "owner": "media",
        "sourcePath": "data/docs-v001/records/documentation/mediaDocumentationRelease005ComponentData.js",
        "path": "data/docs-v001/records/documentation/mediaDocumentationRelease005ComponentData.js",
        "wordCount": 695,
        "checksum": "9132f52e9ee14ba8dabb17b7dc650c4d2c0be600ed90263f9967b4850ee418e9"
      },
      "slug": "wcms-media-storage-delivery",
      "locale": "en",
      "navigationGroup": "Media Lifecycle and Storage",
      "navigationGroupCode": "media-lifecycle-and-storage",
      "navigationGroupOrder": 10,
      "navigationOrder": 20,
      "references": [
        {
          "documentId": "wcms.media-management",
          "owner": "media"
        }
      ]
    },
    "active": true
  },
  "record2": {
    "code": "nodicsDocsComponentwcmsMediaImportPublication",
    "typeCode": "nodicsDocumentationArticleComponentType",
    "renderer": "documentation.component.article",
    "accessMode": "PUBLIC",
    "properties": {
      "code": "wcms.media-import-publication",
      "title": "Media Import and Publication",
      "route": "/docs/framework/wcms-media-import-publication",
      "section": "media-management",
      "sectionTitle": "Media Management",
      "group": "media-management",
      "groupTitle": "Media Management",
      "parentId": "media-management",
      "hierarchyPath": [
        "Media Management",
        "Media Import and Publication"
      ],
      "hierarchyDepth": 2,
      "documentType": "overview",
      "audience": [
        "business",
        "architect",
        "administrator",
        "developer",
        "operator",
        "qa",
        "ai-tool"
      ],
      "businessAudience": [
        "business user",
        "administrator",
        "implementation partner"
      ],
      "technicalAudience": [
        "architect",
        "developer",
        "operator",
        "qa engineer",
        "ai tool"
      ],
      "summary": "Complete content-pack preparation for media assets, media records, page references, and Online publication.",
      "visibility": "public",
      "accessMode": "PUBLIC",
      "publiclyAvailable": true,
      "requiresAuthentication": false,
      "allowedRoles": [],
      "allowedGroups": [],
      "allowedPermissions": [],
      "lifecycleState": "STAGED",
      "version": "0.0.5",
      "maturityState": "operational",
      "implementationState": "current",
      "renderingComponent": "documentation.component.article",
      "relatedPages": [
        "wcms.media-management"
      ],
      "sourceEvidence": [
        "../../../nodics.docs/data/manifest.json",
        "../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
        "package.json",
        "src/schemas",
        "src/service"
      ],
      "visualRequirements": [
        "diagram",
        "table"
      ],
      "searchKeywords": [
        "media-management",
        "media-lifecycle-and-storage",
        "media-management"
      ],
      "topicKeywords": [
        "Media Management",
        "Media Lifecycle and Storage",
        "Media management"
      ],
      "headings": [
        {
          "text": "Import flow",
          "anchor": "wcmsMediaImportPublication-1-import-flow",
          "level": 2
        },
        {
          "text": "Complete site preparation",
          "anchor": "wcmsMediaImportPublication-2-complete-site-preparation",
          "level": 2
        },
        {
          "text": "Business perspective",
          "anchor": "wcmsMediaImportPublication-3-business-perspective",
          "level": 2
        },
        {
          "text": "Developer perspective",
          "anchor": "wcmsMediaImportPublication-4-developer-perspective",
          "level": 2
        },
        {
          "text": "Operational evidence",
          "anchor": "wcmsMediaImportPublication-5-operational-evidence",
          "level": 2
        },
        {
          "text": "Reader and implementation contract",
          "anchor": "wcmsMediaImportPublication-6-reader-and-implementation-contract",
          "level": 2
        },
        {
          "text": "Customization and extension guidance",
          "anchor": "wcmsMediaImportPublication-7-customization-and-extension-guidance",
          "level": 2
        },
        {
          "text": "Common mistakes",
          "anchor": "wcmsMediaImportPublication-8-common-mistakes",
          "level": 2
        },
        {
          "text": "Verification",
          "anchor": "wcmsMediaImportPublication-9-verification",
          "level": 2
        }
      ],
      "blocks": [
        {
          "kind": "paragraph",
          "text": "Media Import and Publication explains how a content pack prepares a complete site experience, including media files, media records, page references, and Online delivery state. Importing Nexus or Agora data should prepare the whole site, not only text records."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Import flow",
          "anchor": "wcmsMediaImportPublication-1-import-flow"
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart TD\n  Pack[\"Content pack\"] --> Assets[\"Module-owned assets\"]\n  Pack --> Records[\"Media and content records\"]\n  Assets --> Staged[\"Staged import\"]\n  Records --> Staged\n  Staged --> Approval[\"Governed approval\"]\n  Approval --> Online[\"Online media and content\"]"
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Complete site preparation",
          "anchor": "wcmsMediaImportPublication-2-complete-site-preparation"
        },
        {
          "kind": "table",
          "headers": [
            "Asset type",
            "What must be imported"
          ],
          "rows": [
            [
              "Images",
              "Physical file, media record, alt text, usage relation, and visibility."
            ],
            [
              "Blogs and news",
              "Article records, media references, categories, dates, and publication state."
            ],
            [
              "Header and footer",
              "Navigation, branding, links, and any referenced logo media."
            ],
            [
              "Storefront content",
              "Pages, components, content areas, media, and route mapping."
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Business perspective",
          "anchor": "wcmsMediaImportPublication-3-business-perspective"
        },
        {
          "kind": "paragraph",
          "text": "When an administrator clicks initialize for Nexus or Agora, the expectation is that the business application becomes ready for review. The import should make visible what was created, what is missing, what is waiting for approval, and what will become public after publishing. A customer-friendly unpublished page is acceptable before Online approval; hardcoded demo content is not."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Developer perspective",
          "anchor": "wcmsMediaImportPublication-4-developer-perspective"
        },
        {
          "kind": "paragraph",
          "text": "Developers should keep seed media beside the module that owns the business content, normally under the module data or asset folder. The importer must copy assets, create media records, connect them to pages or business objects, and report failures with enough detail to retry safely. If a customer generates a new corporate site, the installer should copy or generate the right content pack and media assets instead of forcing changes into environment properties."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Operational evidence",
          "anchor": "wcmsMediaImportPublication-5-operational-evidence"
        },
        {
          "kind": "paragraph",
          "text": "A complete import should leave a trace that business and technical users can both inspect. The evidence should include package version, checksum, target site, target catalog, number of media records, number of physical files copied, missing asset list, publication task, approval decision, and browser route tested after Online activation. If any of those are missing, the import may look successful while the site still fails to render images, articles, or navigation assets for customers."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Reader and implementation contract",
          "anchor": "wcmsMediaImportPublication-6-reader-and-implementation-contract"
        },
        {
          "kind": "paragraph",
          "text": "A beginner should understand that content-pack import must prepare a complete experience, not only database rows. A business user should know what becomes ready after import and what still waits for approval. A developer should document the asset folder, manifest, media object, page reference, site, catalog, channel, and importer behavior. An operator should know how to retry import, inspect failures, and prove that Online pages can actually load their media."
        },
        {
          "kind": "paragraph",
          "text": "This topic must be kept in sync with Nexus, Agora, documentation, and future accelerator setup. Whenever a module adds blogs, news, banners, product images, logos, or documents, the import documentation must include physical assets, metadata records, relation creation, publication state, and browser evidence."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Customization and extension guidance",
          "anchor": "wcmsMediaImportPublication-7-customization-and-extension-guidance"
        },
        {
          "kind": "paragraph",
          "text": "A project can extend media import by adding new seed asset folders, validation rules, content-pack manifests, or post-import checks. Document the owner module, asset path, manifest fields, import command or Axis action, target site, target catalog, and publication dependency. This keeps Nexus, Agora, and future accelerators complete when a customer creates their own content package."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Common mistakes",
          "anchor": "wcmsMediaImportPublication-8-common-mistakes"
        },
        {
          "kind": "unordered-list",
          "items": [
            "Importing page records while leaving images outside the content pack.",
            "Using local environment config to describe customer-specific site media.",
            "Showing a storefront header, footer, blogs, or news from frontend defaults when no Online content exists.",
            "Marking import successful before media verification is complete."
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Verification",
          "anchor": "wcmsMediaImportPublication-9-verification"
        },
        {
          "kind": "paragraph",
          "text": "Verify import with a fresh schema. Initialize the content pack, inspect import history, confirm media records and physical files, publish Online, then open the Nexus or Agora page in the browser. A developer should also test missing asset handling and retry behavior."
        }
      ],
      "searchText": "Media Import and Publication explains how a content pack prepares a complete site experience, including media files, media records, page references, and Online delivery state. Importing Nexus or Agora data should prepare the whole site, not only text records.\n\n## Import flow\n\n```mermaid\nflowchart TD\n  Pack[\"Content pack\"] --> Assets[\"Module-owned assets\"]\n  Pack --> Records[\"Media and content records\"]\n  Assets --> Staged[\"Staged import\"]\n  Records --> Staged\n  Staged --> Approval[\"Governed approval\"]\n  Approval --> Online[\"Online media and content\"]\n```\n\n## Complete site preparation\n\n| Asset type | What must be imported |\n| --- | --- |\n| Images | Physical file, media record, alt text, usage relation, and visibility. |\n| Blogs and news | Article records, media references, categories, dates, and publication state. |\n| Header and footer | Navigation, branding, links, and any referenced logo media. |\n| Storefront content | Pages, components, content areas, media, and route mapping. |\n\n## Business perspective\n\nWhen an administrator clicks initialize for Nexus or Agora, the expectation is that the business application becomes ready for review. The import should make visible what was created, what is missing, what is waiting for approval, and what will become public after publishing. A customer-friendly unpublished page is acceptable before Online approval; hardcoded demo content is not.\n\n## Developer perspective\n\nDevelopers should keep seed media beside the module that owns the business content, normally under the module data or asset folder. The importer must copy assets, create media records, connect them to pages or business objects, and report failures with enough detail to retry safely. If a customer generates a new corporate site, the installer should copy or generate the right content pack and media assets instead of forcing changes into environment properties.\n\n## Operational evidence\n\nA complete import should leave a trace that business and technical users can both inspect. The evidence should include package version, checksum, target site, target catalog, number of media records, number of physical files copied, missing asset list, publication task, approval decision, and browser route tested after Online activation. If any of those are missing, the import may look successful while the site still fails to render images, articles, or navigation assets for customers.\n\n## Reader and implementation contract\n\nA beginner should understand that content-pack import must prepare a complete experience, not only database rows. A business user should know what becomes ready after import and what still waits for approval. A developer should document the asset folder, manifest, media object, page reference, site, catalog, channel, and importer behavior. An operator should know how to retry import, inspect failures, and prove that Online pages can actually load their media.\n\nThis topic must be kept in sync with Nexus, Agora, documentation, and future accelerator setup. Whenever a module adds blogs, news, banners, product images, logos, or documents, the import documentation must include physical assets, metadata records, relation creation, publication state, and browser evidence.\n\n## Customization and extension guidance\n\nA project can extend media import by adding new seed asset folders, validation rules, content-pack manifests, or post-import checks. Document the owner module, asset path, manifest fields, import command or Axis action, target site, target catalog, and publication dependency. This keeps Nexus, Agora, and future accelerators complete when a customer creates their own content package.\n\n## Common mistakes\n\n- Importing page records while leaving images outside the content pack.\n- Using local environment config to describe customer-specific site media.\n- Showing a storefront header, footer, blogs, or news from frontend defaults when no Online content exists.\n- Marking import successful before media verification is complete.\n\n## Verification\n\nVerify import with a fresh schema. Initialize the content pack, inspect import history, confirm media records and physical files, publish Online, then open the Nexus or Agora page in the browser. A developer should also test missing asset handling and retry behavior.\n",
      "previous": {
        "title": "Media Storage and Delivery",
        "route": "/docs/framework/wcms-media-storage-delivery"
      },
      "next": {
        "title": "Inventory and Stock Management",
        "route": "/docs/framework/inventory-stock-management"
      },
      "source": {
        "repository": "nodics.ai",
        "functionalModule": "nodics.wcms",
        "technicalModule": "media",
        "owner": "media",
        "sourcePath": "data/docs-v001/records/documentation/mediaDocumentationRelease005ComponentData.js",
        "path": "data/docs-v001/records/documentation/mediaDocumentationRelease005ComponentData.js",
        "wordCount": 603,
        "checksum": "596b0eb39cd96cbecf4dd57f6ab87e79b1ef4bed8367e0b408d94d8fbb459ac2"
      },
      "slug": "wcms-media-import-publication",
      "locale": "en",
      "navigationGroup": "Media Lifecycle and Storage",
      "navigationGroupCode": "media-lifecycle-and-storage",
      "navigationGroupOrder": 10,
      "navigationOrder": 30,
      "references": [
        {
          "documentId": "wcms.media-management",
          "owner": "media"
        }
      ]
    },
    "active": true
  },
  "record3": {
    "code": "nodicsDocsComponentwcmsMediaOperationsRunbook",
    "typeCode": "nodicsDocumentationArticleComponentType",
    "renderer": "documentation.component.article",
    "accessMode": "PUBLIC",
    "properties": {
      "code": "wcms.media-operations-runbook",
      "title": "Media Operations Runbook",
      "route": "/docs/framework/wcms-media-operations-runbook",
      "section": "media-management",
      "sectionTitle": "Media Management",
      "group": "media-management",
      "groupTitle": "Media Management",
      "parentId": "media-management",
      "hierarchyPath": [
        "Media Management",
        "Media Operations Runbook"
      ],
      "hierarchyDepth": 2,
      "documentType": "operations",
      "audience": [
        "business",
        "architect",
        "administrator",
        "developer",
        "operator",
        "qa",
        "ai-tool"
      ],
      "businessAudience": [
        "business user",
        "administrator",
        "implementation partner"
      ],
      "technicalAudience": [
        "architect",
        "developer",
        "operator",
        "qa engineer",
        "ai tool"
      ],
      "summary": "Operational contract for media import hydration, storage providers, publication transfer, DR replication, cleanup lifecycle, and browser delivery evidence.",
      "visibility": "public",
      "accessMode": "PUBLIC",
      "publiclyAvailable": true,
      "requiresAuthentication": false,
      "allowedRoles": [],
      "allowedGroups": [],
      "allowedPermissions": [],
      "lifecycleState": "STAGED",
      "version": "0.0.5",
      "maturityState": "operational",
      "implementationState": "current",
      "renderingComponent": "documentation.component.article",
      "relatedPages": [
        "wcms.media-management",
        "wcms.media-storage-delivery",
        "wcms.media-import-publication",
        "wcms.publishing-lifecycle"
      ],
      "sourceEvidence": [
        "../../../nodics.docs/data/manifest.json",
        "../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
        "src/service/storage/defaultMediaUploadService.js",
        "src/service/publication/defaultMediaPublicationTransferService.js",
        "src/service/storage/defaultMediaCleanupLifecycleService.js",
        "../../../nodics.foundation/modules/nData/nImport/import/src/service/media/defaultMediaReleaseAssetHydrationService.js",
        "test/mediaPublicationTransferContract.test.js",
        "package.json",
        "src/schemas",
        "src/service"
      ],
      "visualRequirements": [
        "diagram",
        "table",
        "troubleshooting-matrix"
      ],
      "searchKeywords": [
        "media",
        "storage-provider",
        "publication-transfer",
        "asset-hydration",
        "disaster-recovery"
      ],
      "topicKeywords": [
        "Media Management",
        "Media Lifecycle and Storage",
        "Media Operations Runbook"
      ],
      "headings": [
        {
          "text": "Business problem",
          "anchor": "wcmsMediaOperationsRunbook-1-business-problem",
          "level": 2
        },
        {
          "text": "Source map",
          "anchor": "wcmsMediaOperationsRunbook-2-source-map",
          "level": 2
        },
        {
          "text": "Import contract",
          "anchor": "wcmsMediaOperationsRunbook-3-import-contract",
          "level": 2
        },
        {
          "text": "Storage and provider model",
          "anchor": "wcmsMediaOperationsRunbook-4-storage-and-provider-model",
          "level": 2
        },
        {
          "text": "Publication and DR",
          "anchor": "wcmsMediaOperationsRunbook-5-publication-and-dr",
          "level": 2
        },
        {
          "text": "Operations",
          "anchor": "wcmsMediaOperationsRunbook-6-operations",
          "level": 2
        },
        {
          "text": "Customization and extension guidance",
          "anchor": "wcmsMediaOperationsRunbook-7-customization-and-extension-guidance",
          "level": 2
        },
        {
          "text": "Common mistakes",
          "anchor": "wcmsMediaOperationsRunbook-8-common-mistakes",
          "level": 2
        },
        {
          "text": "Verification",
          "anchor": "wcmsMediaOperationsRunbook-9-verification",
          "level": 2
        }
      ],
      "blocks": [
        {
          "kind": "paragraph",
          "text": "Media has a different lifecycle from normal records because a media object has both metadata and a physical artifact. The record can be declared in a module or project data folder, but the bytes must be copied to the correct storage location before the schema object becomes useful. For beginners, think of media as two linked things: a governed object in the database and a file in managed storage. Both must move from authoring assets to Staged and from Staged to Online before a production page or product can safely render it."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Business problem",
          "anchor": "wcmsMediaOperationsRunbook-1-business-problem"
        },
        {
          "kind": "paragraph",
          "text": "The business problem is trust in visual and downloadable content. A storefront banner, product image, corporate logo, or document link may look like simple presentation, but a broken file can stop a launch, confuse customers, or make an approved page look unfinished. The media runbook solves that problem by making every physical file traceable from data release to Staged storage, Online storage, delivery URL, and recovery evidence."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Source map",
          "anchor": "wcmsMediaOperationsRunbook-2-source-map"
        },
        {
          "kind": "table",
          "headers": [
            "Owner operation",
            "Exact framework source"
          ],
          "rows": [
            [
              "Upload, inspect and version guard",
              "`nodics.wcms/modules/media/src/service/storage/defaultMediaUploadService.js`: inspectUpload, upload."
            ],
            [
              "Provider implementations",
              "`nodics.wcms/modules/media/src/service/storage/provider/defaultLocalMediaStorageProviderService.js`, `defaultNasMediaStorageProviderService.js`, `defaultCloudMediaStorageProviderService.js` in that same directory."
            ],
            [
              "Cleanup and retained lifecycle",
              "`nodics.wcms/modules/media/src/service/storage/defaultMediaCleanupLifecycleService.js`, `defaultMediaLifecycleCoordinationService.js`."
            ],
            [
              "Publication and replication recovery",
              "`nodics.wcms/modules/media/src/service/publication/defaultMediaPublicationTransferService.js`: recordReplicationFailure, replicateAsset, reconcileReplication, retryPendingReplication."
            ],
            [
              "Delivery",
              "`nodics.wcms/modules/media/src/service/storage/defaultMediaDeliveryService.js`."
            ],
            [
              "Import hydration",
              "`nodics.wcms/modules/media/src/service/storage/defaultMediaImportSourceResolverService.js`."
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Import contract",
          "anchor": "wcmsMediaOperationsRunbook-3-import-contract"
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "sequenceDiagram\n  participant Data as Release data\n  participant Import as nImport\n  participant Resolver as Media source resolver\n  participant Storage as Media storage provider\n  participant Schema as Media schema\n\n  Data->>Import: Header and media record\n  Import->>Resolver: Resolve asset.sourceFile\n  Resolver->>Storage: Copy bytes to Staged storage\n  Storage-->>Import: Return storage key and relative path\n  Import->>Schema: Save media object with managed location"
        },
        {
          "kind": "paragraph",
          "text": "The data definition is declarative. It can declare `code`, `name`, `folderCode`, `formatCode`, `businessPurpose`, `ownerType`, `ownerReference`, and an `asset.sourceFile` that points inside the release-owned assets folder. It should not declare final storage keys, public URLs, provider-owned paths, or runtime-specific delivery links. Those fields belong to the importer and media runtime."
        },
        {
          "kind": "paragraph",
          "text": "For an interactive upload, the transport parses a single file before calling upload with trusted tenant/authData, mediaCode, folderCode and files:[{originalFileName,mimeType,sizeBytes,buffer}]. This is an internal service descriptor, not JSON containing a browser-selected filesystem path. The owner computes checksum and storage coordinates from the bytes; consumers retain the returned media identity, checksum and acknowledged version, not fullPath/storageKey as an authoring instruction."
        },
        {
          "kind": "code",
          "language": "js",
          "text": "// Trusted service-side example after transport file parsing, not a public JSON body.\nconst saved = await SERVICE.DefaultMediaUploadService.upload({\n  tenant: trustedTenant, authData: authorizedActor,\n  mediaCode: 'catalogBanner', folderCode: 'default',\n  files: [{ originalFileName: 'banner.png', mimeType: 'image/png',\n    sizeBytes: parsedBuffer.length, buffer: parsedBuffer }]\n});\n// Read saved.code, saved.checksum, saved.status and (in versioned mode) saved.versionId.\n// Re-upload the same identity only with the current inspected versionId."
        },
        {
          "kind": "paragraph",
          "text": "A first upload in versioned mode requires acknowledgement of the exact identity, storage key and versionId 0. Re-upload requires one current record and a matching integer versionId. Missing, ambiguous or stale metadata returns ERR_MED_00014. Use inspectUpload to compare the supplied checksum, size and MIME type with the current metadata and stored bytes. Inspect again after a version change or lost acknowledgement before retrying. Storage and metadata writes can succeed independently."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Storage and provider model",
          "anchor": "wcmsMediaOperationsRunbook-4-storage-and-provider-model"
        },
        {
          "kind": "table",
          "headers": [
            "Provider / operation",
            "Implemented boundary",
            "Operator qualification"
          ],
          "rows": [
            [
              "Local",
              "Filesystem-backed implementation under the configured owned root.",
              "Verify permissions, space, path containment, checksum and exact target bytes; local implementation is not production certification."
            ],
            [
              "NAS",
              "Delegates local filesystem operations; health labels SHARED_FILESYSTEM.",
              "Provision and qualify the shared mount yourself. This is not a native NAS protocol client or a proof of distributed locking/failover."
            ],
            [
              "Cloud",
              "Default adapter rejects operations with ERR_MED_00032 and reports NOT_CONFIGURED.",
              "A configured provider label does not install an implementation. Supply and qualify an owner adapter before claiming cloud storage support."
            ],
            [
              "Key strategy",
              "Owner builds managed deterministic coordinates.",
              "Never let data records or public clients dictate final physical paths."
            ],
            [
              "Cleanup",
              "Candidate/approval lifecycle with versioned physical-cleanup guard.",
              "Preview and metadata retirement are not proof that physical deletion is safe."
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "Configuration selects providers and roots, but business data should not change when a provider changes. This keeps customer projects portable across local, Staged, Online, and disaster recovery environments."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Publication and DR",
          "anchor": "wcmsMediaOperationsRunbook-5-publication-and-dr"
        },
        {
          "kind": "paragraph",
          "text": "Publication copies selected source bytes to the Online provider and records target placement; it is not a frontend URL rewrite. Verify source checksum, retained version, primary placement receipt and target bytes separately. PRIMARY_FIRST_WITH_DR_RECONCILIATION may retain primary success while recording DR failure. Strict replication / STRICT_PROD_WITH_DR throws on DR failure, but a prior successful primary copy is not automatically undone."
        },
        {
          "kind": "table",
          "headers": [
            "Replication evidence",
            "Meaning and recovery"
          ],
          "rows": [
            [
              "Queue identity",
              "Hash of media code, checksum, manifest identity (or correlation fallback), active location and replication location. Preserve that exact asset/publication identity."
            ],
            [
              "REPLICATION_RETRY_SCHEDULED",
              "Failure record carries retryCount and nextRetryAt (retryDelaySeconds, default 300). Queue persistence is optional: missing queue save service means no durable retry guarantee."
            ],
            [
              "REPLICATION_ESCALATED",
              "retryCount reaches maxRetryAttempts (default 10). Owner intervention must resolve credentials/provider/bytes; do not generate a new publication identity to hide exhaustion."
            ],
            [
              "REPLICATION_SYNCHRONIZED",
              "Successful copy and placement mark the matching queue identity synchronized; inspect receipt and checksum, not only the status label."
            ],
            [
              "retryPendingReplication",
              "Reads due REPLICATION_PENDING/REPLICATION_FAILED/REPLICATION_RETRY_SCHEDULED records, bounded default 100/max 500, increments attempts and retries the exact asset copy. Missing queue service returns ERR_MED_00024. Configure and qualify the scheduling owner; a queue row is not evidence a worker ran."
            ],
            [
              "reconcileReplication",
              "Checks asset bytes/checksum and DR placement, with disabled/retry/escalation outcomes. A missing provider produces ERR_MED_00021; strict policy may fail the publication."
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Operations",
          "anchor": "wcmsMediaOperationsRunbook-6-operations"
        },
        {
          "kind": "paragraph",
          "text": "Follow a failed publication from the Media code and checksum to its manifest, placement and replication queue. The queue preserves its identity, retry count and next retry time. Replication and cleanup failure fields carry a recognized status and a safe explanation. A failed placement write logs the placement identifier and failure code. Inspect storage coordinates through authorized placement records. Before retrying an oversized transfer, check the Media publication limits for the asset count, bytes per asset and total bytes. Each limit must be a positive integer. A missing or invalid limit stops the transfer."
        },
        {
          "kind": "paragraph",
          "text": "Preview checks expired or retired images and images whose retention period has elapsed. Scan saves an eligible candidate and its earliest removal time. The default wait is 30 days. A scan or cleanup batch defaults to 100 items and cannot exceed 500. Removing an image from a Staged page only removes that link. Check other references, Media sets, Online pages and rollback versions. Preserve the image when any required check is inconclusive. On the mark-passive operation Media checks the employee’s media.cleanup.manage permission, Enterprise, tenant and exact candidate again. Retirement stops normal delivery and preserves the record and physical file. A legacy flag on an image or folder has no say in that decision."
        },
        {
          "kind": "paragraph",
          "text": "Only an authorized internal service can run the separate retention job. Versioned or retained storage stays protected. On eligible storage, runRetentionCleanup skips candidates that are too early or lack required approval. Approval is required by default. Before removal Media checks the retired object, checksum, references, provider and storage key again. A shared file stays in place. CMS expiry can queue a review only. Follow CLEANUP_IN_PROGRESS through each provider receipt. Confirm CLEANED and DELETED only after all locations are accounted for. For CLEANUP_FAILED or a lost response, reconcile the original receipts before retrying. Never delete files by hand to clear an error."
        },
        {
          "kind": "paragraph",
          "text": "For delivery failure, start with the public-safe symptom, then inspect exact tenant/media identity, active metadata and access policy, retained version/checksum, source and target placement receipt, physical target read/checksum and delivery route result. READY/Online metadata with missing bytes is not healthy delivery. Do not expose fullPath, credentials or storage errors to public users, and do not repair by pointing Online at Staged bytes. Delivery policy may disable delivery (ERR_MED_00012); legacy metadata lookup must return exactly one allowed-status item. PUBLIC requires publicAccessEnabled; PRIVATE requires policy and an authenticated principal; SIGNED currently refuses delivery because signed-token validation is not configured. Retained Online mode delegates to the retained publication target and uses no-store. Qualify channel access/tenant isolation separately rather than infer it from a URL or provider health."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Customization and extension guidance",
          "anchor": "wcmsMediaOperationsRunbook-7-customization-and-extension-guidance"
        },
        {
          "kind": "paragraph",
          "text": "Developers can add media formats, folders, storage policies, key strategies, providers, reference lookups, or publication transfer adapters. Keep new business rules in the owning service or policy, not inside seed records. Add tests for upload, import hydration, provider summary, publication transfer, cleanup lifecycle, and delivery. Business users should interact with media through Axis workbenches, while data releases continue to support developer and AI-assisted baselines."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Common mistakes",
          "anchor": "wcmsMediaOperationsRunbook-8-common-mistakes"
        },
        {
          "kind": "unordered-list",
          "items": [
            "Creating a media record while forgetting the physical file.",
            "Putting generated URLs or absolute local paths in release data.",
            "Publishing a page without publishing its required media artifacts.",
            "Deleting unreferenced files without checking active Online pointers.",
            "Treating provider configuration as business data."
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Verification",
          "anchor": "wcmsMediaOperationsRunbook-9-verification"
        },
        {
          "kind": "paragraph",
          "text": "Use a fresh schema and a clean media storage root. Import a release with media assets, confirm the physical files are copied to Staged, verify media records contain managed paths, publish a page or product that references the media, confirm Online storage receives the file, and open the browser route. Run the media import source resolver, media release hydration, publication transfer, delivery, cleanup lifecycle, and route contract tests before production use."
        },
        {
          "kind": "paragraph",
          "text": "After Request Approval succeeds, retain its approval reference, request state, Media code and exact version, including version zero. Review this approval opens the returned Process instance when that destination is authorized. Background metadata refresh must keep the submitted command held. Use explicit Refresh inspection for another intent; inspection never submits, approves or activates publication. A different user or source must not retain the previous receipt."
        },
        {
          "kind": "paragraph",
          "text": "Media administration reads one available authoring source and keeps metadata, counts and operations bound to that source. Online is a delivery target. Saved folder records do not by themselves configure upload intake: inspect the effective source context and folder policy before changing limits. Missing, denied or conflicting policy evidence holds updates. Physical artifacts, placements, transfer manifests, publication receipts, replication queue and cleanup candidates are owner-generated operational evidence. Generic administration permits search and read, while Media provider, publication, replication and cleanup operations retain their secured service writes. Do not create or edit checksum, approval or audit evidence as ordinary business records. The folder and format policy actions use the tenant assigned to the authenticated request on the selected authoring receiver. A saved intake change takes effect there immediately. Inspect an inactive folder in the context summary and reactivate it there when authorized. Every folder inherits the default storage key strategy unless the deployment selects an explicit folder-specific strategy."
        }
      ],
      "searchText": "Media has a different lifecycle from normal records because a media object has both metadata and a physical artifact. The record can be declared in a module or project data folder, but the bytes must be copied to the correct storage location before the schema object becomes useful. For beginners, think of media as two linked things: a governed object in the database and a file in managed storage. Both must move from authoring assets to Staged and from Staged to Online before a production page or product can safely render it.\n\n## Business problem\n\nThe business problem is trust in visual and downloadable content. A storefront banner, product image, corporate logo, or document link may look like simple presentation, but a broken file can stop a launch, confuse customers, or make an approved page look unfinished. The media runbook solves that problem by making every physical file traceable from data release to Staged storage, Online storage, delivery URL, and recovery evidence.\n\n## Source map\n\n| Owner operation | Exact framework source |\n| --- | --- |\n| Upload, inspect and version guard | `nodics.wcms/modules/media/src/service/storage/defaultMediaUploadService.js`: inspectUpload, upload. |\n| Provider implementations | `nodics.wcms/modules/media/src/service/storage/provider/defaultLocalMediaStorageProviderService.js`, `defaultNasMediaStorageProviderService.js`, `defaultCloudMediaStorageProviderService.js` in that same directory. |\n| Cleanup and retained lifecycle | `nodics.wcms/modules/media/src/service/storage/defaultMediaCleanupLifecycleService.js`, `defaultMediaLifecycleCoordinationService.js`. |\n| Publication and replication recovery | `nodics.wcms/modules/media/src/service/publication/defaultMediaPublicationTransferService.js`: recordReplicationFailure, replicateAsset, reconcileReplication, retryPendingReplication. |\n| Delivery | `nodics.wcms/modules/media/src/service/storage/defaultMediaDeliveryService.js`. |\n| Import hydration | `nodics.wcms/modules/media/src/service/storage/defaultMediaImportSourceResolverService.js`. |\n\n## Import contract\n\n```mermaid\nsequenceDiagram\n  participant Data as Release data\n  participant Import as nImport\n  participant Resolver as Media source resolver\n  participant Storage as Media storage provider\n  participant Schema as Media schema\n\n  Data->>Import: Header and media record\n  Import->>Resolver: Resolve asset.sourceFile\n  Resolver->>Storage: Copy bytes to Staged storage\n  Storage-->>Import: Return storage key and relative path\n  Import->>Schema: Save media object with managed location\n```\n\nThe data definition is declarative. It can declare `code`, `name`, `folderCode`, `formatCode`, `businessPurpose`, `ownerType`, `ownerReference`, and an `asset.sourceFile` that points inside the release-owned assets folder. It should not declare final storage keys, public URLs, provider-owned paths, or runtime-specific delivery links. Those fields belong to the importer and media runtime.\n\nFor an interactive upload, the transport parses a single file before calling upload with trusted tenant/authData, mediaCode, folderCode and files:[{originalFileName,mimeType,sizeBytes,buffer}]. This is an internal service descriptor, not JSON containing a browser-selected filesystem path. The owner computes checksum and storage coordinates from the bytes; consumers retain the returned media identity, checksum and acknowledged version, not fullPath/storageKey as an authoring instruction.\n\n```js\n// Trusted service-side example after transport file parsing, not a public JSON body.\nconst saved = await SERVICE.DefaultMediaUploadService.upload({\n  tenant: trustedTenant, authData: authorizedActor,\n  mediaCode: 'catalogBanner', folderCode: 'default',\n  files: [{ originalFileName: 'banner.png', mimeType: 'image/png',\n    sizeBytes: parsedBuffer.length, buffer: parsedBuffer }]\n});\n// Read saved.code, saved.checksum, saved.status and (in versioned mode) saved.versionId.\n// Re-upload the same identity only with the current inspected versionId.\n```\n\nA first upload in versioned mode requires acknowledgement of the exact identity, storage key and versionId 0. Re-upload requires one current record and a matching integer versionId. Missing, ambiguous or stale metadata returns ERR_MED_00014. Use inspectUpload to compare the supplied checksum, size and MIME type with the current metadata and stored bytes. Inspect again after a version change or lost acknowledgement before retrying. Storage and metadata writes can succeed independently.\n\n## Storage and provider model\n\n| Provider / operation | Implemented boundary | Operator qualification |\n| --- | --- | --- |\n| Local | Filesystem-backed implementation under the configured owned root. | Verify permissions, space, path containment, checksum and exact target bytes; local implementation is not production certification. |\n| NAS | Delegates local filesystem operations; health labels SHARED_FILESYSTEM. | Provision and qualify the shared mount yourself. This is not a native NAS protocol client or a proof of distributed locking/failover. |\n| Cloud | Default adapter rejects operations with ERR_MED_00032 and reports NOT_CONFIGURED. | A configured provider label does not install an implementation. Supply and qualify an owner adapter before claiming cloud storage support. |\n| Key strategy | Owner builds managed deterministic coordinates. | Never let data records or public clients dictate final physical paths. |\n| Cleanup | Candidate/approval lifecycle with versioned physical-cleanup guard. | Preview and metadata retirement are not proof that physical deletion is safe. |\n\nConfiguration selects providers and roots, but business data should not change when a provider changes. This keeps customer projects portable across local, Staged, Online, and disaster recovery environments.\n\n## Publication and DR\n\nPublication copies selected source bytes to the Online provider and records target placement; it is not a frontend URL rewrite. Verify source checksum, retained version, primary placement receipt and target bytes separately. PRIMARY_FIRST_WITH_DR_RECONCILIATION may retain primary success while recording DR failure. Strict replication / STRICT_PROD_WITH_DR throws on DR failure, but a prior successful primary copy is not automatically undone.\n\n| Replication evidence | Meaning and recovery |\n| --- | --- |\n| Queue identity | Hash of media code, checksum, manifest identity (or correlation fallback), active location and replication location. Preserve that exact asset/publication identity. |\n| REPLICATION_RETRY_SCHEDULED | Failure record carries retryCount and nextRetryAt (retryDelaySeconds, default 300). Queue persistence is optional: missing queue save service means no durable retry guarantee. |\n| REPLICATION_ESCALATED | retryCount reaches maxRetryAttempts (default 10). Owner intervention must resolve credentials/provider/bytes; do not generate a new publication identity to hide exhaustion. |\n| REPLICATION_SYNCHRONIZED | Successful copy and placement mark the matching queue identity synchronized; inspect receipt and checksum, not only the status label. |\n| retryPendingReplication | Reads due REPLICATION_PENDING/REPLICATION_FAILED/REPLICATION_RETRY_SCHEDULED records, bounded default 100/max 500, increments attempts and retries the exact asset copy. Missing queue service returns ERR_MED_00024. Configure and qualify the scheduling owner; a queue row is not evidence a worker ran. |\n| reconcileReplication | Checks asset bytes/checksum and DR placement, with disabled/retry/escalation outcomes. A missing provider produces ERR_MED_00021; strict policy may fail the publication. |\n\n## Operations\n\nFollow a failed publication from the Media code and checksum to its manifest, placement and replication queue. The queue preserves its identity, retry count and next retry time. Replication and cleanup failure fields carry a recognized status and a safe explanation. A failed placement write logs the placement identifier and failure code. Inspect storage coordinates through authorized placement records. Before retrying an oversized transfer, check the Media publication limits for the asset count, bytes per asset and total bytes. Each limit must be a positive integer. A missing or invalid limit stops the transfer.\n\nPreview checks expired or retired images and images whose retention period has elapsed. Scan saves an eligible candidate and its earliest removal time. The default wait is 30 days. A scan or cleanup batch defaults to 100 items and cannot exceed 500. Removing an image from a Staged page only removes that link. Check other references, Media sets, Online pages and rollback versions. Preserve the image when any required check is inconclusive. On the mark-passive operation Media checks the employee’s media.cleanup.manage permission, Enterprise, tenant and exact candidate again. Retirement stops normal delivery and preserves the record and physical file. A legacy flag on an image or folder has no say in that decision.\n\nOnly an authorized internal service can run the separate retention job. Versioned or retained storage stays protected. On eligible storage, runRetentionCleanup skips candidates that are too early or lack required approval. Approval is required by default. Before removal Media checks the retired object, checksum, references, provider and storage key again. A shared file stays in place. CMS expiry can queue a review only. Follow CLEANUP_IN_PROGRESS through each provider receipt. Confirm CLEANED and DELETED only after all locations are accounted for. For CLEANUP_FAILED or a lost response, reconcile the original receipts before retrying. Never delete files by hand to clear an error.\n\nFor delivery failure, start with the public-safe symptom, then inspect exact tenant/media identity, active metadata and access policy, retained version/checksum, source and target placement receipt, physical target read/checksum and delivery route result. READY/Online metadata with missing bytes is not healthy delivery. Do not expose fullPath, credentials or storage errors to public users, and do not repair by pointing Online at Staged bytes. Delivery policy may disable delivery (ERR_MED_00012); legacy metadata lookup must return exactly one allowed-status item. PUBLIC requires publicAccessEnabled; PRIVATE requires policy and an authenticated principal; SIGNED currently refuses delivery because signed-token validation is not configured. Retained Online mode delegates to the retained publication target and uses no-store. Qualify channel access/tenant isolation separately rather than infer it from a URL or provider health.\n\n## Customization and extension guidance\n\nDevelopers can add media formats, folders, storage policies, key strategies, providers, reference lookups, or publication transfer adapters. Keep new business rules in the owning service or policy, not inside seed records. Add tests for upload, import hydration, provider summary, publication transfer, cleanup lifecycle, and delivery. Business users should interact with media through Axis workbenches, while data releases continue to support developer and AI-assisted baselines.\n\n## Common mistakes\n\n- Creating a media record while forgetting the physical file.\n- Putting generated URLs or absolute local paths in release data.\n- Publishing a page without publishing its required media artifacts.\n- Deleting unreferenced files without checking active Online pointers.\n- Treating provider configuration as business data.\n\n## Verification\n\nUse a fresh schema and a clean media storage root. Import a release with media assets, confirm the physical files are copied to Staged, verify media records contain managed paths, publish a page or product that references the media, confirm Online storage receives the file, and open the browser route. Run the media import source resolver, media release hydration, publication transfer, delivery, cleanup lifecycle, and route contract tests before production use.\n\nAfter Request Approval succeeds, retain its approval reference, request state, Media code and exact version, including version zero. Review this approval opens the returned Process instance when that destination is authorized. Background metadata refresh must keep the submitted command held. Use explicit Refresh inspection for another intent; inspection never submits, approves or activates publication. A different user or source must not retain the previous receipt.\n\nMedia administration reads one available authoring source and keeps metadata, counts and operations bound to that source. Online is a delivery target. Saved folder records do not by themselves configure upload intake: inspect the effective source context and folder policy before changing limits. Missing, denied or conflicting policy evidence holds updates. Physical artifacts, placements, transfer manifests, publication receipts, replication queue and cleanup candidates are owner-generated operational evidence. Generic administration permits search and read, while Media provider, publication, replication and cleanup operations retain their secured service writes. Do not create or edit checksum, approval or audit evidence as ordinary business records. The folder and format policy actions use the tenant assigned to the authenticated request on the selected authoring receiver. A saved intake change takes effect there immediately. Inspect an inactive folder in the context summary and reactivate it there when authorized. Every folder inherits the default storage key strategy unless the deployment selects an explicit folder-specific strategy.\n",
      "previous": {
        "title": "CMS Source Map and Authoring Contract",
        "route": "/docs/framework/wcms-cms-source-map-authoring-contract"
      },
      "next": {
        "title": "Import and Export Provider Guides",
        "route": "/docs/framework/data-import-export-provider-guides"
      },
      "source": {
        "repository": "nodics.ai",
        "functionalModule": "nodics.wcms",
        "technicalModule": "media",
        "owner": "media",
        "sourcePath": "data/docs-v001/records/documentation/mediaDocumentationRelease005ComponentData.js",
        "path": "data/docs-v001/records/documentation/mediaDocumentationRelease005ComponentData.js",
        "wordCount": 1770,
        "checksum": "03eb4bcdc0a4887984ced0033c6142282a19b2c8f8c7353647f33259a8f4f891"
      },
      "slug": "wcms-media-operations-runbook",
      "locale": "en",
      "navigationGroup": "Media Lifecycle and Storage",
      "navigationGroupCode": "media-lifecycle-and-storage",
      "navigationGroupOrder": 10,
      "navigationOrder": 40,
      "references": [
        {
          "documentId": "wcms.media-management",
          "owner": "media"
        },
        {
          "documentId": "wcms.media-storage-delivery",
          "owner": "media"
        },
        {
          "documentId": "wcms.media-import-publication",
          "owner": "media"
        },
        {
          "documentId": "wcms.publishing-lifecycle",
          "owner": "cms"
        }
      ]
    },
    "active": true
  }
};
