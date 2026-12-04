/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module locationMap/data/documentation/locationMapDocumentationRelease003ComponentData
 * @description Defines locationMap documentation component for this CMS release.
 * @layer data
 * @owner locationMap
 * @override Author a reviewed successor through the locationMap documentation pack.
 */
module.exports = {
  "nodicsDocsComponentlocationSharedMapConfiguration": {
    "code": "nodicsDocsComponentlocationSharedMapConfiguration",
    "typeCode": "nodicsDocumentationArticleComponentType",
    "renderer": "documentation.component.article",
    "accessMode": "PUBLIC",
    "properties": {
      "code": "location.shared-map-configuration",
      "title": "Shared Map Configuration and Delivery",
      "route": "/docs/framework/location-shared-map-configuration",
      "section": "framework-architecture-and-design",
      "sectionTitle": "Framework Architecture and Design",
      "group": "framework-architecture-and-design",
      "groupTitle": "Framework Architecture and Design",
      "parentId": "framework-architecture-and-design",
      "hierarchyPath": [
        "Framework Architecture and Design",
        "Shared Map Configuration and Delivery"
      ],
      "hierarchyDepth": 2,
      "documentType": "how-to",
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
        "implementation partner",
        "locationMap capability owner"
      ],
      "technicalAudience": [
        "architect",
        "developer",
        "operator",
        "qa engineer",
        "ai tool"
      ],
      "summary": "Shared Map Configuration and Delivery: source-backed behavior, ownership, extension, failure handling and acceptance boundaries.",
      "visibility": "public",
      "accessMode": "PUBLIC",
      "publiclyAvailable": true,
      "requiresAuthentication": false,
      "allowedRoles": [],
      "allowedGroups": [],
      "allowedPermissions": [],
      "lifecycleState": "STAGED",
      "version": "0.0.3",
      "maturityState": "partial",
      "implementationState": "source-verified",
      "renderingComponent": "documentation.component.article",
      "relatedPages": [
        "location.marker-projection-boundary",
        "location.search-projection-boundary",
        "accelerators.circa-deployment-verification"
      ],
      "sourceEvidence": [
        "src/service/defaultLocationMapConfigurationOperationService.js",
        "src/service/defaultLocationMapCoordinateAdapterService.js",
        "src/service/defaultLocationMapPresentationService.js",
        "test/locationMapSharedConfigurationContract.test.js",
        "test/locationMapProviderConfigurationContract.test.js",
        "src/router/routers.js",
        "src/controller/defaultLocationMapController.js",
        "config/properties.js",
        "src/schemas/schemas.js",
        "llm/contracts/shared-map-configuration.md"
      ],
      "visualRequirements": [
        "diagram",
        "table"
      ],
      "searchKeywords": [
        "locationMap",
        "source-backed",
        "ownership",
        "operations"
      ],
      "topicKeywords": [
        "Shared Map Configuration and Delivery",
        "Framework Architecture and Design"
      ],
      "headings": [
        {
          "text": "Shared Map Configuration and Delivery",
          "anchor": "location-shared-map-configuration",
          "level": 1
        },
        {
          "text": "Shared authority and reader model",
          "anchor": "locationSharedMapConfiguration-1-shared-authority-and-reader-model",
          "level": 2
        },
        {
          "text": "Providers coordinates and safe presentation",
          "anchor": "locationSharedMapConfiguration-2-providers-coordinates-and-safe-presentation",
          "level": 2
        },
        {
          "text": "Delivery and user interaction",
          "anchor": "locationSharedMapConfiguration-3-delivery-and-user-interaction",
          "level": 2
        },
        {
          "text": "Verification and operational recovery",
          "anchor": "locationSharedMapConfiguration-4-verification-and-operational-recovery",
          "level": 2
        },
        {
          "text": "Customize and extend safely",
          "anchor": "location-shared-map-configuration-customize-and-extend-safely",
          "level": 2
        },
        {
          "text": "Documentation selection assets and acceptance",
          "anchor": "locationSharedMapConfiguration-5-documentation-selection-assets-and-acceptance",
          "level": 2
        },
        {
          "text": "Common mistakes",
          "anchor": "location-shared-map-configuration-common-mistakes",
          "level": 2
        }
      ],
      "blocks": [
        {
          "kind": "heading",
          "level": 1,
          "text": "Shared Map Configuration and Delivery",
          "anchor": "location-shared-map-configuration"
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Shared authority and reader model",
          "anchor": "locationSharedMapConfiguration-1-shared-authority-and-reader-model"
        },
        {
          "kind": "paragraph",
          "text": "Beginner reading path: start with the business purpose, use the diagram to follow the owning boundaries, then compare the contract table with the worked example. Developers should inspect the listed source before extending behavior. An operator should use the verification section to distinguish a source check from an installed operation. The guide labels schema-only behavior explicitly; a record definition is not a completed business workflow."
        },
        {
          "kind": "paragraph",
          "text": "locationMap owns the reusable effective map configuration consumed by Axis and customer applications. A usageCode selects presentation context, not a place or access grant. A project read selects the SHARED row. An application read overlays only its APP-scoped row. Duplicate current rows in one scope fail. FALLBACK rows provide alternatives rather than primary settings."
        },
        {
          "kind": "paragraph",
          "text": "Operators can manage one map selection across accelerators. GET /location/maps/configurations and GET /location/maps/configurations/effective require system.schema.view. PUT /location/maps/configurations requires system.schema.manage. Read the editable row and return its expectedRevision with the complete selection. Location checks the submitted revision when present and uses the stored revision when updating. Database assigns revision 1 on the first save. If another operator creates the row first, reload before editing. Location requires a complete read in the original tenant, a confirmed creation or one matched update, and an uncached read of the submitted fields at the acknowledged revision. An unchanged update can retain its revision. A missing or superseding row requires inspection before retry. Access to private Location and business records stays with their owners."
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart LR\n  Editor[Authorized Axis editor] --> Operation[Location configuration operation]\n  Operation --> Repository[Generated repository and revision]\n  Repository --> Effective[Effective usage and surface configuration]\n  Effective --> Axis[Axis map]\n  Effective --> Public[Allowlisted public projection]\n  Visibility[Independent location visibility] --> Axis\n  Visibility --> Public"
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Providers coordinates and safe presentation",
          "anchor": "locationSharedMapConfiguration-2-providers-coordinates-and-safe-presentation"
        },
        {
          "kind": "paragraph",
          "text": "A Mapbox client token must start with pk.; sk. tokens are rejected. ACTIVE Mapbox setup without a token is rejected on save, while incomplete setup may be stored and returns configured=false. publicProjection calculates fallbackAllowed from the primary record's status, setupStatus, frontendSafe flag and fallbackPolicy. INACTIVE, INVALID or ARCHIVED primary setup disables fallback permission. This is not full validation of every alternative: fallbackSelection prefers a matching provider row with ACTIVE setup, can synthesize the built-in OSM descriptor. Consumers must honor configured and fallbackAllowed rather than treating the presence of fallbackRenderer as permission to use it. Public token shape does not prove provider-side restrictions, account readiness or network availability."
        },
        {
          "kind": "paragraph",
          "text": "Business records retain named latitude and longitude. The Location adapter converts {latitude:25.2048,longitude:55.2708} to [55.2708,25.2048] only at the provider boundary. It checks numeric bounds but cannot detect a swapped pair that remains in range. Presentation accepts one to twelve unique lowercase category identifiers, labels of one to eighty characters, six-digit hex colors and at most twenty matching terms of up to sixty characters each. Labels are text; the validator does not sanitize arbitrary markup for a renderer. defaultCategoryCode must identify a configured category. Consumers match nondefault categories in order and use that default otherwise; no executable filters belong in this metadata."
        },
        {
          "kind": "table",
          "headers": [
            "Control",
            "Contract",
            "Failure interpretation"
          ],
          "rows": [
            [
              "Primary configuration",
              "One non-archived SHARED row per usage",
              "Duplicate current rows in one scope fail"
            ],
            [
              "Public usage",
              "Explicit publicUsageCodes and publicSurfaceCodes allowlists",
              "No implicit exposure of every usage"
            ],
            [
              "Mapbox token",
              "Public pk token only",
              "Secret token must not reach client"
            ],
            [
              "Category list",
              "Maximum twelve unique categories",
              "Reject unsupported presentation"
            ],
            [
              "Coordinate order",
              "Named values then provider adapter",
              "Do not persist unlabeled arrays"
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Delivery and user interaction",
          "anchor": "locationSharedMapConfiguration-3-delivery-and-user-interaction"
        },
        {
          "kind": "paragraph",
          "text": "Authenticated consumers read GET /location/maps/configurations/effective?usageCode=COLLECTION_CENTRE_MAP. Anonymous consumers read GET /location/maps/configurations/public?usageCode=COLLECTION_CENTRE_MAP only when the requested usage and surface are allowlisted. Router keys are shown; the installed nRouter base/module prefix must be resolved from deployment. Both paths need trusted runtime tenant context. The browser projection includes contractVersion 1, code, revision, refreshIntervalMs, renderDescriptor, defaultCenter, zoom, enabledControls, presentation and interaction. It intentionally includes the frontend-safe public token and omits private metadata/token references. Refresh defaults to 15000 ms and is clamped to 5000-60000 ms. An empty repository resolves the tokenless OSM HOT framework selection. A usage-specific project override or saved shared selection applies before the application override and its saved selection. Axis requests AXIS and Circa requests CIRCA."
        },
        {
          "kind": "paragraph",
          "text": "Wheel behavior supports MODIFIER, FREE and DISABLED. MODIFIER uses Cmd on macOS and Ctrl or Cmd elsewhere, including the first wheel event and its cooldown behavior. This avoids a map trapping page scrolling while preserving intentional zoom. A partner should qualify desktop and mobile interaction with the actual renderer, not infer UX quality from a returned configuration object. Provider attribution, rendering errors and keyboard accessibility also need consumer acceptance. The configuration service does not prove that tiles loaded or that markers are visible."
        },
        {
          "kind": "paragraph",
          "text": "For a collection-site map, read the existing editable configuration, retain its code and revision, change the intended fields and save the complete editable payload with expectedRevision. model() requires provider and configuration codes and supplies defaults for omitted viewport, controls and status values, so PUT is not a generic partial-patch contract. Resolve the effective configuration through the application's read route. Supply markers only from a separately qualified authorized location source: locationProjection has no completed projector or public marker delivery orchestration today. Test permitted primary-provider fallback and independently qualify alternatives. A route or distance display never proves collection arrival."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Verification and operational recovery",
          "anchor": "locationSharedMapConfiguration-4-verification-and-operational-recovery"
        },
        {
          "kind": "paragraph",
          "text": "Run the coordinate-adapter, provider-configuration and shared-configuration tests for route permissions, coordinate order, tenant and application selection, private usage denial, public tokens and presentation. The managed-save case exercises the original Location controller and facade with the Database concurrency owner and an isolated repository. It checks a competing first save, partial or foreign reads, rejected writes, unchanged updates and a conflicting readback. Installed permissions, storage behavior, provider fallback and browser wheel behavior require their own checks. A public denial with ERR_LOCATION_MAP_PUBLIC_USAGE_DENIED requires a review of the operator allowlist. After a revision conflict or uncertain outcome, reload the existing code and revision before retrying. Investigate provider and rendering errors through the effective configuration and the consuming application."
        },
        {
          "kind": "heading",
          "text": "Customize and extend safely",
          "anchor": "location-shared-map-configuration-customize-and-extend-safely",
          "level": 2
        },
        {
          "kind": "paragraph",
          "text": "Prerequisite: an authorized operator has read the current shared row through GET /location/maps/configurations. In Axis Map Configuration, preserve the full row, change repair to label Device repair and color #8033aa, then save with its current expectedRevision. Consumers inheriting that scope should receive the changed category on refresh. Reject a duplicate category, color such as red, missing default category, out-of-range wheel step or stale supplied revision. To recover, reload and reapply the intended change; to undo, restore the prior label/color against the latest revision. Verify another consumer and restore the original values after acceptance."
        },
        {
          "kind": "paragraph",
          "text": "For a deployment-wide refresh difference, a later-loaded project module can contribute the following complete properties export at modules/customerLocationExtensions/config/properties.js. This changes the default refresh interval when the effective service reads it; it does not create another primary row or change public visibility. Stored presentation overrides remain authoritative for their row. Use the existing shared record for live label/color edits. If overriding validators under src/service/defaultLocationMapPresentationService.js, preserve all category and interaction bounds and test the effective layered implementation."
        },
        {
          "kind": "code",
          "language": "javascript",
          "text": "module.exports = {\n    locationMapConfiguration: { refreshIntervalMs: 30000 }\n};"
        },
        {
          "kind": "paragraph",
          "text": "Keep the public-usage allowlist explicit and map renderers local and allowlisted. Run the shared-configuration and provider/coordinate contracts for the intended difference, then qualify refresh, first wheel/modifier events, mobile framing, supported descriptors and attribution in each real consumer. Reverting project source does not undo a stored configuration save; restore that record separately through the secured owner."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Documentation selection assets and acceptance",
          "anchor": "locationSharedMapConfiguration-5-documentation-selection-assets-and-acceptance"
        },
        {
          "kind": "paragraph",
          "text": "Partner extension guidance: select this capability through the existing module graph and use later project configuration or a loader-visible service extension for an intentional difference. Preserve its canonical identity, independent authorization, bounded inputs and original evidence. Add a focused regression for the changed policy and run the inherited owner tests. Do not fork the framework guide into another module merely to customize branding; reference it from a project guide that explains only the real difference."
        },
        {
          "kind": "paragraph",
          "text": "This guide is canonical CMS data owned by locationMap. Its optional CONTENT_PACK lives in data/docs-v001, separate from business DATA_RELEASE sections. A partner importing business records does not need to install this guide. Axis exposes the documentation profile independently and imports its declared CMS closure plus shared scaffold into WCMS Staged. The functional group provides navigation context without owning a duplicate article body. Follow owner-qualified related references for shared behavior; a reference must not silently install another capability pack or create a second implementation."
        },
        {
          "kind": "paragraph",
          "text": "Images belong to the same documentation release as their owning Media records and declared asset files. Preserve stable Media codes, release-relative asset paths and checksums. Shared images may stay with the explicitly included documentation foundation; capability-specific images stay with that capability. Diagrams and tables are canonical content blocks, not separate Markdown authoring copies. A new screenshot must be privacy-safe, accessible and traceable to the depicted version. An image is explanatory evidence only, not proof that a runtime operation succeeded."
        },
        {
          "kind": "paragraph",
          "text": "Canonical authoring begins in DRAFT with an inactive route. After an authorized source editorial review, the owning Component, Node, PageMetadata, SearchMetadata and PublicationState records may move to STAGED and the owning route may be active for subsequent normal publication. STAGED is not approved or published; an active authoring route is only a publication candidate. The release owner must complete release-integrity preparation and validation, governed import, staged inspection and normal owner approvals before publication. Source review does not validate existing checksums, create approval receipts or prove Online delivery or browser acceptance."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Common mistakes",
          "anchor": "location-shared-map-configuration-common-mistakes"
        },
        {
          "kind": "paragraph",
          "text": "Do not confuse a helper result with a completed authorized business operation. Do not bypass the owning persistence, publication or recovery contract to clear a dashboard. Do not copy shared behavior into an accelerator or put capability data into a composition-only group. Do not treat fixture output, missing measurement or a passing source test as live qualification. Preserve original evidence and report uncertain outcomes without an automatic replay."
        }
      ],
      "searchText": "Shared Map Configuration and Delivery Shared Map Configuration and Delivery: source-backed behavior, ownership, extension, failure handling and acceptance boundaries. # Shared Map Configuration and Delivery\n\n## Shared authority and reader model\n\nBeginner reading path: start with the business purpose, use the diagram to follow the owning boundaries, then compare the contract table with the worked example. Developers should inspect the listed source before extending behavior. An operator should use the verification section to distinguish a source check from an installed operation. The guide labels schema-only behavior explicitly; a record definition is not a completed business workflow.\n\nlocationMap owns the reusable effective map configuration consumed by Axis and customer applications. A usageCode selects presentation context, not a place or access grant. A project read selects the SHARED row. An application read overlays only its APP-scoped row. Duplicate current rows in one scope fail. FALLBACK rows provide alternatives rather than primary settings.\n\nOperators can manage one map selection across accelerators. GET /location/maps/configurations and GET /location/maps/configurations/effective require system.schema.view. PUT /location/maps/configurations requires system.schema.manage. Read the editable row and return its expectedRevision with the complete selection. Location checks the submitted revision when present and uses the stored revision when updating. Database assigns revision 1 on the first save. If another operator creates the row first, reload before editing. Location requires a complete read in the original tenant, a confirmed creation or one matched update, and an uncached read of the submitted fields at the acknowledged revision. An unchanged update can retain its revision. A missing or superseding row requires inspection before retry. Access to private Location and business records stays with their owners.\n\n```mermaid\nflowchart LR\n  Editor[Authorized Axis editor] --> Operation[Location configuration operation]\n  Operation --> Repository[Generated repository and revision]\n  Repository --> Effective[Effective usage and surface configuration]\n  Effective --> Axis[Axis map]\n  Effective --> Public[Allowlisted public projection]\n  Visibility[Independent location visibility] --> Axis\n  Visibility --> Public\n```\n\n## Providers coordinates and safe presentation\n\nA Mapbox client token must start with pk.; sk. tokens are rejected. ACTIVE Mapbox setup without a token is rejected on save, while incomplete setup may be stored and returns configured=false. publicProjection calculates fallbackAllowed from the primary record's status, setupStatus, frontendSafe flag and fallbackPolicy. INACTIVE, INVALID or ARCHIVED primary setup disables fallback permission. This is not full validation of every alternative: fallbackSelection prefers a matching provider row with ACTIVE setup, can synthesize the built-in OSM descriptor. Consumers must honor configured and fallbackAllowed rather than treating the presence of fallbackRenderer as permission to use it. Public token shape does not prove provider-side restrictions, account readiness or network availability.\n\nBusiness records retain named latitude and longitude. The Location adapter converts {latitude:25.2048,longitude:55.2708} to [55.2708,25.2048] only at the provider boundary. It checks numeric bounds but cannot detect a swapped pair that remains in range. Presentation accepts one to twelve unique lowercase category identifiers, labels of one to eighty characters, six-digit hex colors and at most twenty matching terms of up to sixty characters each. Labels are text; the validator does not sanitize arbitrary markup for a renderer. defaultCategoryCode must identify a configured category. Consumers match nondefault categories in order and use that default otherwise; no executable filters belong in this metadata.\n\n| Control | Contract | Failure interpretation |\n| --- | --- | --- |\n| Primary configuration | One non-archived SHARED row per usage | Duplicate current rows in one scope fail |\n| Public usage | Explicit publicUsageCodes and publicSurfaceCodes allowlists | No implicit exposure of every usage |\n| Mapbox token | Public pk token only | Secret token must not reach client |\n| Category list | Maximum twelve unique categories | Reject unsupported presentation |\n| Coordinate order | Named values then provider adapter | Do not persist unlabeled arrays |\n\n## Delivery and user interaction\n\nAuthenticated consumers read GET /location/maps/configurations/effective?usageCode=COLLECTION_CENTRE_MAP. Anonymous consumers read GET /location/maps/configurations/public?usageCode=COLLECTION_CENTRE_MAP only when the requested usage and surface are allowlisted. Router keys are shown; the installed nRouter base/module prefix must be resolved from deployment. Both paths need trusted runtime tenant context. The browser projection includes contractVersion 1, code, revision, refreshIntervalMs, renderDescriptor, defaultCenter, zoom, enabledControls, presentation and interaction. It intentionally includes the frontend-safe public token and omits private metadata/token references. Refresh defaults to 15000 ms and is clamped to 5000-60000 ms. An empty repository resolves the tokenless OSM HOT framework selection. A usage-specific project override or saved shared selection applies before the application override and its saved selection. Axis requests AXIS and Circa requests CIRCA.\n\nWheel behavior supports MODIFIER, FREE and DISABLED. MODIFIER uses Cmd on macOS and Ctrl or Cmd elsewhere, including the first wheel event and its cooldown behavior. This avoids a map trapping page scrolling while preserving intentional zoom. A partner should qualify desktop and mobile interaction with the actual renderer, not infer UX quality from a returned configuration object. Provider attribution, rendering errors and keyboard accessibility also need consumer acceptance. The configuration service does not prove that tiles loaded or that markers are visible.\n\nFor a collection-site map, read the existing editable configuration, retain its code and revision, change the intended fields and save the complete editable payload with expectedRevision. model() requires provider and configuration codes and supplies defaults for omitted viewport, controls and status values, so PUT is not a generic partial-patch contract. Resolve the effective configuration through the application's read route. Supply markers only from a separately qualified authorized location source: locationProjection has no completed projector or public marker delivery orchestration today. Test permitted primary-provider fallback and independently qualify alternatives. A route or distance display never proves collection arrival.\n\n## Verification and operational recovery\n\nRun the coordinate-adapter, provider-configuration and shared-configuration tests for route permissions, coordinate order, tenant and application selection, private usage denial, public tokens and presentation. The managed-save case exercises the original Location controller and facade with the Database concurrency owner and an isolated repository. It checks a competing first save, partial or foreign reads, rejected writes, unchanged updates and a conflicting readback. Installed permissions, storage behavior, provider fallback and browser wheel behavior require their own checks. A public denial with ERR_LOCATION_MAP_PUBLIC_USAGE_DENIED requires a review of the operator allowlist. After a revision conflict or uncertain outcome, reload the existing code and revision before retrying. Investigate provider and rendering errors through the effective configuration and the consuming application.\n\n## Customize and extend safely\n\nPrerequisite: an authorized operator has read the current shared row through GET /location/maps/configurations. In Axis Map Configuration, preserve the full row, change repair to label Device repair and color #8033aa, then save with its current expectedRevision. Consumers inheriting that scope should receive the changed category on refresh. Reject a duplicate category, color such as red, missing default category, out-of-range wheel step or stale supplied revision. To recover, reload and reapply the intended change; to undo, restore the prior label/color against the latest revision. Verify another consumer and restore the original values after acceptance.\n\nFor a deployment-wide refresh difference, a later-loaded project module can contribute the following complete properties export at modules/customerLocationExtensions/config/properties.js. This changes the default refresh interval when the effective service reads it; it does not create another primary row or change public visibility. Stored presentation overrides remain authoritative for their row. Use the existing shared record for live label/color edits. If overriding validators under src/service/defaultLocationMapPresentationService.js, preserve all category and interaction bounds and test the effective layered implementation.\n\n```javascript\nmodule.exports = {\n    locationMapConfiguration: { refreshIntervalMs: 30000 }\n};\n```\n\nKeep the public-usage allowlist explicit and map renderers local and allowlisted. Run the shared-configuration and provider/coordinate contracts for the intended difference, then qualify refresh, first wheel/modifier events, mobile framing, supported descriptors and attribution in each real consumer. Reverting project source does not undo a stored configuration save; restore that record separately through the secured owner.\n\n## Documentation selection assets and acceptance\n\nPartner extension guidance: select this capability through the existing module graph and use later project configuration or a loader-visible service extension for an intentional difference. Preserve its canonical identity, independent authorization, bounded inputs and original evidence. Add a focused regression for the changed policy and run the inherited owner tests. Do not fork the framework guide into another module merely to customize branding; reference it from a project guide that explains only the real difference.\n\nThis guide is canonical CMS data owned by locationMap. Its optional CONTENT_PACK lives in data/docs-v001, separate from business DATA_RELEASE sections. A partner importing business records does not need to install this guide. Axis exposes the documentation profile independently and imports its declared CMS closure plus shared scaffold into WCMS Staged. The functional group provides navigation context without owning a duplicate article body. Follow owner-qualified related references for shared behavior; a reference must not silently install another capability pack or create a second implementation.\n\nImages belong to the same documentation release as their owning Media records and declared asset files. Preserve stable Media codes, release-relative asset paths and checksums. Shared images may stay with the explicitly included documentation foundation; capability-specific images stay with that capability. Diagrams and tables are canonical content blocks, not separate Markdown authoring copies. A new screenshot must be privacy-safe, accessible and traceable to the depicted version. An image is explanatory evidence only, not proof that a runtime operation succeeded.\n\nCanonical authoring begins in DRAFT with an inactive route. After an authorized source editorial review, the owning Component, Node, PageMetadata, SearchMetadata and PublicationState records may move to STAGED and the owning route may be active for subsequent normal publication. STAGED is not approved or published; an active authoring route is only a publication candidate. The release owner must complete release-integrity preparation and validation, governed import, staged inspection and normal owner approvals before publication. Source review does not validate existing checksums, create approval receipts or prove Online delivery or browser acceptance.\n\n## Common mistakes\n\nDo not confuse a helper result with a completed authorized business operation. Do not bypass the owning persistence, publication or recovery contract to clear a dashboard. Do not copy shared behavior into an accelerator or put capability data into a composition-only group. Do not treat fixture output, missing measurement or a passing source test as live qualification. Preserve original evidence and report uncertain outcomes without an automatic replay.\n",
      "source": {
        "repository": "nodics.ai",
        "owner": "locationMap",
        "functionalModule": "nodics.location",
        "technicalModule": "locationMap",
        "path": "data/docs-v001/records/documentation/locationMapDocumentationRelease003ComponentData.js",
        "sourcePath": "data/docs-v001/records/documentation/locationMapDocumentationRelease003ComponentData.js",
        "checksum": "146c7582e067b43b4eaf4fad26a933eacc2a2cce95b41fb562a62a99b8a76d01",
        "wordCount": 1654
      },
      "slug": "location-shared-map-configuration",
      "locale": "en",
      "navigationGroup": "Shared Map",
      "navigationGroupCode": "locationMap",
      "navigationGroupOrder": 70,
      "navigationOrder": 2009,
      "references": [
        {
          "documentId": "location.marker-projection-boundary",
          "owner": "locationProjection"
        },
        {
          "documentId": "location.search-projection-boundary",
          "owner": "locationSearch"
        },
        {
          "documentId": "accelerators.circa-deployment-verification",
          "owner": "eWaste"
        }
      ],
      "sourceCoverage": [
        {
          "modulePath": ".",
          "implementationState": "IMPLEMENTED",
          "anchors": [
            "locationSharedMapConfiguration-1-shared-authority-and-reader-model",
            "locationSharedMapConfiguration-2-providers-coordinates-and-safe-presentation",
            "locationSharedMapConfiguration-3-delivery-and-user-interaction",
            "locationSharedMapConfiguration-4-verification-and-operational-recovery",
            "location-shared-map-configuration-customize-and-extend-safely",
            "locationSharedMapConfiguration-5-documentation-selection-assets-and-acceptance"
          ],
          "evidence": [
            "src/service/defaultLocationMapConfigurationOperationService.js",
            "src/service/defaultLocationMapCoordinateAdapterService.js",
            "src/service/defaultLocationMapPresentationService.js",
            "test/locationMapSharedConfigurationContract.test.js",
            "test/locationMapProviderConfigurationContract.test.js",
            "src/router/routers.js",
            "src/controller/defaultLocationMapController.js",
            "config/properties.js",
            "src/schemas/schemas.js",
            "llm/contracts/shared-map-configuration.md"
          ]
        }
      ]
    },
    "active": true
  }
};
