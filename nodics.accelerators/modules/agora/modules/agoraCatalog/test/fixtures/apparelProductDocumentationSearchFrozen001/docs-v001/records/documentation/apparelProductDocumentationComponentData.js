/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module agoraCatalog/test/fixtures/apparelProductDocumentationSearchFrozen001/docs-v001/records/documentation/apparelProductDocumentationComponentData
 * @description Retains article components, ordered content blocks and their source references for historical publication comparisons.
 * @owner agoraCatalog
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Canonical module-owned documentation CMS component records. */
module.exports = {
  "record0": {
    "code": "nodicsDocsComponentacceleratorsAgoraApparelProductDataAuthoring",
    "typeCode": "nodicsDocumentationArticleComponentType",
    "renderer": "documentation.component.article",
    "accessMode": "PUBLIC",
    "properties": {
      "code": "accelerators.agora-apparel-product-data-authoring",
      "title": "Agora Apparel Product Data Authoring",
      "route": "/docs/framework/accelerators-agora-apparel-product-data-authoring",
      "section": "accelerators-and-industry-solution-templates",
      "sectionTitle": "Accelerators and Industry Solution Templates",
      "group": "accelerators-and-industry-solution-templates",
      "groupTitle": "Accelerators and Industry Solution Templates",
      "parentId": "accelerators-and-industry-solution-templates",
      "hierarchyPath": [
        "Accelerators and Industry Solution Templates",
        "Agora Apparel Product Data Authoring"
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
        "commerce owner",
        "implementation partner"
      ],
      "technicalAudience": [
        "architect",
        "developer",
        "operator",
        "qa engineer",
        "ai tool"
      ],
      "summary": "Step-by-step source-backed guide for adding Agora Apparel product, price, inventory, content, media, and search data through project release folders.",
      "visibility": "public",
      "accessMode": "PUBLIC",
      "publiclyAvailable": true,
      "requiresAuthentication": false,
      "allowedRoles": [],
      "allowedGroups": [],
      "allowedPermissions": [],
      "lifecycleState": "ONLINE",
      "version": "0.16.7",
      "maturityState": "operational",
      "implementationState": "current",
      "renderingComponent": "documentation.component.article",
      "relatedPages": [
        "accelerators.agora-industry-templates",
        "data.import-export-migration",
        "catalog.product-discovery-management",
        "pricing.promotions-tax-management",
        "inventory.stock-management",
        "wcms.media-import-publication",
        "discovery.search-indexing",
        "promotion.campaigns-coupon-issuance",
        "cart.customer-intent-calculation",
        "digital.purchase-delivery-reveal"
      ],
      "sourceEvidence": [
        "../../../../../nodics.docs/data/manifest.json",
        "../../../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
        "../../../../../../nodics.kickoff/modules/agora.apparel/data/sample-v001/commerce/headers/agoraApparelCatalogHeader.js",
        "../../../../../../nodics.kickoff/modules/agora.apparel/data/sample-v001/content/headers/agoraApparelContentHeader.js",
        "../../../../../../nodics.kickoff/modules/agora.apparel/data/sample-v001/content/assets/agora-cms-media/assetManifest.js",
        "../../../../../nodics.commerce/modules/baseCommerce/modules/product/src/schemas/schemas.js",
        "../../../../../nodics.foundation/modules/nData/nImport/import/src/service/media/defaultMediaReleaseAssetHydrationService.js",
        "../../../../../nodics.wcms/modules/media/src/service/publication/defaultMediaPublicationTransferService.js",
        "package.json",
        "src/schemas",
        "src/service",
        "../../../../../nodics.commerce/modules/baseCommerce/modules/inventory/src/service/defaultInventoryOpeningReceiptService.js",
        "../../../../../nodics.commerce/modules/baseCommerce/modules/inventory/llm/contracts/opening-receipts.md"
      ],
      "visualRequirements": [
        "diagram",
        "configuration-table",
        "code-example",
        "troubleshooting-matrix",
        "table"
      ],
      "searchKeywords": [
        "agora-apparel",
        "product-data",
        "release-data",
        "media-assets",
        "commerce-staged",
        "product-import",
        "sample-v001",
        "opening-receipts",
        "immutable-intake",
        "operational-replay"
      ],
      "topicKeywords": [
        "Accelerators and Industry Solution Templates",
        "Agora Apparel",
        "Product Data Authoring",
        "Commerce Data",
        "Media Import",
        "opening-receipts",
        "immutable-intake",
        "operational-replay"
      ],
      "headings": [
        {
          "text": "Business result",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-1-business-result",
          "level": 2
        },
        {
          "text": "Beginner mental model",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-2-beginner-mental-model",
          "level": 2
        },
        {
          "text": "Source map",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-3-source-map",
          "level": 2
        },
        {
          "text": "Step-by-step authoring",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-4-step-by-step-authoring",
          "level": 2
        },
        {
          "text": "Header contract",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-5-header-contract",
          "level": 2
        },
        {
          "text": "Record contract",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-6-record-contract",
          "level": 2
        },
        {
          "text": "Product dependency map",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-7-product-dependency-map",
          "level": 2
        },
        {
          "text": "Media contract",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-8-media-contract",
          "level": 2
        },
        {
          "text": "Import execution flow",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-9-import-execution-flow",
          "level": 2
        },
        {
          "text": "Customization model",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-10-customization-model",
          "level": 2
        },
        {
          "text": "Configuration behavior",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-11-configuration-behavior",
          "level": 2
        },
        {
          "text": "Verification",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-12-verification",
          "level": 2
        },
        {
          "text": "Industry standards references",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-13-industry-standards-references",
          "level": 2
        },
        {
          "text": "Common mistakes",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-14-common-mistakes",
          "level": 2
        },
        {
          "text": "Completion checklist",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-15-completion-checklist",
          "level": 2
        },
        {
          "text": "Opening stock is an intake command, not a balance file",
          "anchor": "apparel-opening-receipt-authoring",
          "level": 2
        },
        {
          "text": "Customize and recover opening intake safely",
          "anchor": "apparel-opening-receipt-customization",
          "level": 2
        }
      ],
      "blocks": [
        {
          "kind": "paragraph",
          "text": "Agora Apparel product data authoring explains how a customer project creates commerce and content data from the project `data/` folder, how that data is imported into Nodics, and how the published storefront sees it. The same principles apply to Electronics, Telco, Nexus, and future customer projects; this page uses Apparel because it has concrete product, price, inventory, content, media, and search data in the current Kickoff project."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Business result",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-1-business-result"
        },
        {
          "kind": "paragraph",
          "text": "A merchandiser or implementation partner should be able to add a product, price it, make it available, attach storefront media, and publish it without turning Agora into the data authority. Agora presents the shopping journey. Commerce owns product, price, inventory, checkout, and order contracts. WCMS and Media own content and media lifecycle. Search owns discovery projections. Axis gives business users the governed setup and operation journey."
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart LR\n  Data[\"Project data folder\"] --> Import[\"nImport\"]\n  Import --> CommerceStaged[\"Commerce Staged records\"]\n  Import --> WcmsStaged[\"WCMS Staged content and media\"]\n  WcmsStaged --> Publish[\"nPublish approval\"]\n  CommerceStaged --> ProductPublish[\"Commerce publication\"]\n  Publish --> WcmsOnline[\"WCMS Online\"]\n  ProductPublish --> CommerceOnline[\"Commerce Online\"]\n  CommerceOnline --> Search[\"Search projection\"]\n  WcmsOnline --> Agora[\"Agora Apparel storefront\"]\n  Search --> Agora"
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Beginner mental model",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-2-beginner-mental-model"
        },
        {
          "kind": "paragraph",
          "text": "Beginners can think of a product as a small bundle, not a single database row. The product record gives the identity, localization gives customer-facing words, variants give sellable SKUs, price rows give commercial value, inventory gives availability, media gives images, and publication makes the approved version visible to customers. Business users see that bundle as a merchandising journey in Axis. Developers maintain the bundle through module release data or backend APIs. Operators prove that the imported and published bundle is safe for Online use."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Source map",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-3-source-map"
        },
        {
          "kind": "paragraph",
          "text": "The current Agora Apparel sample baseline is owned by the Kickoff customer project:"
        },
        {
          "kind": "table",
          "headers": [
            "Area",
            "Source location"
          ],
          "rows": [
            [
              "Commerce header",
              "`nodics.kickoff/modules/agora.apparel/data/sample-v001/commerce/headers/agoraApparelCatalogHeader.js`"
            ],
            [
              "Commerce records",
              "`nodics.kickoff/modules/agora.apparel/data/sample-v001/commerce/records/`"
            ],
            [
              "Search header and rules",
              "`nodics.kickoff/modules/agora.apparel/data/sample-v001/commerce/headers/commerceSearch/` and `records/commerceSearch/`"
            ],
            [
              "Content header",
              "`nodics.kickoff/modules/agora.apparel/data/sample-v001/content/headers/agoraApparelContentHeader.js`"
            ],
            [
              "Content records",
              "`nodics.kickoff/modules/agora.apparel/data/sample-v001/content/records/`"
            ],
            [
              "Physical media files",
              "`nodics.kickoff/modules/agora.apparel/data/sample-v001/content/assets/agora-cms-media/files/`"
            ],
            [
              "Media asset manifest",
              "`nodics.kickoff/modules/agora.apparel/data/sample-v001/content/assets/agora-cms-media/assetManifest.js`"
            ],
            [
              "Generated release manifest",
              "`nodics.kickoff/modules/agora.apparel/data/manifest.json`"
            ],
            [
              "Storefront app",
              "`nodics.exp/nodics.agora.apparel/`"
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "The framework owners behind these files are:"
        },
        {
          "kind": "table",
          "headers": [
            "Capability",
            "Owning module"
          ],
          "rows": [
            [
              "Product, category, variants, localization",
              "`nodics.commerce/modules/baseCommerce/modules/product`"
            ],
            [
              "Pricing",
              "`nodics.commerce/modules/baseCommerce/modules/pricing`"
            ],
            [
              "Inventory and warehouses",
              "`nodics.commerce/modules/baseCommerce/modules/inventory`"
            ],
            [
              "Commerce search rules",
              "`nodics.commerce/modules/baseCommerce/modules/commerceSearch/modules/commerceSearchCore`"
            ],
            [
              "CMS sites, pages, slots, components, routes",
              "`nodics.wcms/modules/cms`"
            ],
            [
              "Media objects and physical artifacts",
              "`nodics.wcms/modules/media`"
            ],
            [
              "Import execution",
              "`nodics.foundation/modules/nData/nImport/import`"
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Step-by-step authoring",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-4-step-by-step-authoring"
        },
        {
          "kind": "ordered-list",
          "items": [
            "Choose the data release. The authorized disposable Local v001 consolidation is a maintainer decision, not general permission to rewrite installed data. Preserve established receipts and use normal immutable forward releases outside that explicit workflow.",
            "Add the product base record in `commerce/records/agoraApparelProductData.js`.",
            "Add localized product text in `commerce/records/agoraApparelProductLocalizationData.js`.",
            "Add sellable variants in `commerce/records/agoraApparelProductVariantData.js`, then localized variant details in `commerce/records/agoraApparelProductVariantLocalizationData.js`.",
            "Add price rows in `commerce/records/agoraApparelPriceRowData.js`.",
            "Declare application-owned inventoryOpening.json in the explicit COMMERCE operational contribution; never import live inventoryBalance snapshots.",
            "Add product image files under `content/assets/agora-cms-media/files/`.",
            "Add media asset entries in `content/assets/agora-cms-media/assetManifest.js`.",
            "Add or update media references and CMS component media relations under `content/records/`.",
            "Run the manifest generator and validation commands before importing.",
            "Import the data into the correct Staged runtimes.",
            "Publish through the governed publication flow before validating Agora in a browser."
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Header contract",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-5-header-contract"
        },
        {
          "kind": "paragraph",
          "text": "The commerce header routes records to the owning module and schema. The top-level key is the target module. `schemaName` is the target schema inside that module. `dataFilePrefix` is the record file prefix. `query` is the idempotent lookup key."
        },
        {
          "kind": "code",
          "language": "js",
          "text": "const entry = (schemaName, dataFilePrefix) => ({\n  options: { enabled: true, schemaName, operation: 'saveAll', dataFilePrefix },\n  query: { code: '$code', tenant: '$tenant' }\n});\n\nmodule.exports = {\n  product: {\n    products: entry('product', 'agoraApparelProductData'),\n    localizations: entry('productLocalization', 'agoraApparelProductLocalizationData'),\n    variants: entry('productVariant', 'agoraApparelProductVariantData')\n  },\n  pricing: {\n    rows: entry('priceRow', 'agoraApparelPriceRowData')\n  }\n};"
        },
        {
          "kind": "paragraph",
          "text": "Do not duplicate module, schema, operation, or query in a `release.js` file. The release folder says which release is being imported; the header says where each data file goes."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Record contract",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-6-record-contract"
        },
        {
          "kind": "paragraph",
          "text": "Records are JavaScript object maps. New records should prefer meaningful keys so a customer project, developer, or AI tool can extend one record without depending on array order."
        },
        {
          "kind": "code",
          "language": "js",
          "text": "module.exports = {\n  agoraApparelLinenDress: {\n    code: 'agoraApparelLinenDress',\n    tenant: 'default',\n    name: 'Linen Wrap Dress',\n    status: 'ACTIVE',\n    catalogVersion: 'agoraApparelStaged',\n    revision: 1,\n    active: true\n  }\n};"
        },
        {
          "kind": "paragraph",
          "text": "Current baseline files may still contain `record0` and `record1` entries. Those are valid for import, but new data should use stable business keys. Do not put runtime logic, random values, filesystem reads, service calls, generated Online URLs, secrets, or environment-specific decisions inside record files."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Product dependency map",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-7-product-dependency-map"
        },
        {
          "kind": "paragraph",
          "text": "A storefront product is not one row. The minimum useful commerce bundle is:"
        },
        {
          "kind": "table",
          "headers": [
            "Data file",
            "Purpose",
            "Typical key"
          ],
          "rows": [
            [
              "`agoraApparelProductData.js`",
              "Product identity and lifecycle.",
              "`code`, `tenant`, `catalogVersion`, `status`, `revision`"
            ],
            [
              "`agoraApparelProductLocalizationData.js`",
              "Display name, description, slug, SEO, attributes, media text.",
              "`productCode`, `locale`"
            ],
            [
              "`agoraApparelProductVariantData.js`",
              "Sellable SKU or variant identity.",
              "`code`, `productCode`, `sku`, `attributes`, `status`"
            ],
            [
              "`agoraApparelProductVariantLocalizationData.js`",
              "Localized variant presentation.",
              "`variantCode`, `productCode`, `locale`"
            ],
            [
              "`agoraApparelPriceRowData.js`",
              "Price book amount and currency.",
              "`priceBookCode`, `productCode`, `unitAmount`, `currency`"
            ],
            [
              "`inventoryOpening.json`",
              "Immutable intake instructions; Inventory owns stock execution.",
              "`code`, `storeCode`, `locale`, `warehouseCode`, `productCode`, `variantCode`, `sku`, `quantity`, `referenceCode`"
            ],
            [
              "`agoraApparelCommerceSearchRuleData.js`",
              "Discovery ranking, pin, boost, or merchandising behavior.",
              "`storeCode`, `locale`, `scopeType`, `priority`"
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "If any required relation is missing, the backend should fail import, publication, search projection, or storefront readiness with a user-safe message. The UI should not hide missing product data by inventing defaults."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Media contract",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-8-media-contract"
        },
        {
          "kind": "paragraph",
          "text": "Media has one extra physical-file step. The data file defines the media object and the asset manifest points to the source file. During import, `nImport` resolves the relative file path, verifies checksums when supplied, asks `nMedia` to store the physical bytes in the Staged media location, removes the authoring-only asset marker, and only then persists the `media` schema record."
        },
        {
          "kind": "code",
          "language": "js",
          "text": "productAsset(\n  'agora-owned-product-linen-wrap-dress-primary',\n  'agora-owned-product-linen-wrap-dress-primary.jpg',\n  'Linen Wrap Dress primary image',\n  'agoraLinenWrapDress'\n)"
        },
        {
          "kind": "paragraph",
          "text": "The media data contract must remain declarative:"
        },
        {
          "kind": "table",
          "headers": [
            "Allowed in data",
            "Owned by importer or runtime"
          ],
          "rows": [
            [
              "`code`, `name`, `folderCode`, `formatCode`, `businessPurpose`, `ownerType`, `ownerReference`, `asset.sourceFile`",
              "`providerCode`, `storageKey`, `storedFileName`, `relativePath`, `fullPath`, `url`, `accessUrl`"
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "When media is published, `nPublish` and `nMedia` copy referenced Online-safe payloads from Staged to Online, create placement evidence, replicate to the DR location when configured, and update Online media coordinates. Online clients must never reuse Staged physical paths."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Import execution flow",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-9-import-execution-flow"
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "sequenceDiagram\n  participant Dev as Developer or AI tool\n  participant Data as Project data folder\n  participant Import as nImport\n  participant Media as nMedia\n  participant Model as Target schema service\n  participant Publish as nPublish\n  participant App as Agora Apparel\n\n  Dev->>Data: Create headers, records, assets\n  Data->>Import: Install selected release section\n  Import->>Import: Resolve manifest, headers, record files\n  Import->>Media: Store physical media when asset.sourceFile exists\n  Media-->>Import: Return provider-owned storage fields\n  Import->>Model: Save through schema service and policy\n  Model-->>Import: Return import evidence\n  Import->>Publish: Expose Staged publication candidates\n  Publish->>Model: Activate Online records after approval\n  App->>Model: Read Online-safe content and commerce APIs"
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Customization model",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-10-customization-model"
        },
        {
          "kind": "paragraph",
          "text": "Use the project layer first. A customer implementation may add data files, extend schemas, add validators, override services through later active modules, add search projection fields, or change renderer mapping. It should not fork standard Commerce, WCMS, or Media source for customer-only product data."
        },
        {
          "kind": "table",
          "headers": [
            "Need",
            "Safe customization"
          ],
          "rows": [
            [
              "Add a product field",
              "Extend the project schema and localization/search projection contracts, then update Axis renderer and tests."
            ],
            [
              "Add a price rule",
              "Extend Pricing policy or provider service; keep price rows as data and calculated decisions as service output."
            ],
            [
              "Change stock rules",
              "Extend Inventory-owned services; keep balances and warehouses owned by Inventory."
            ],
            [
              "Add product media",
              "Add physical assets, media asset entries, media records or references, and component/product relations."
            ],
            [
              "Change storefront display",
              "Update Agora renderer/client mapping after backend data and API contracts expose the field."
            ],
            [
              "Add business authoring",
              "Register BackOffice capability metadata and permission-backed operations; Axis renders them from backend metadata."
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Configuration behavior",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-11-configuration-behavior"
        },
        {
          "kind": "paragraph",
          "text": "Data files declare records; configuration declares runtime policy. Keep that line clear. Release folder names such as `sample-v001` decide the import release identity. Header files decide the target module, schema, operation, and lookup query. Generated `data/manifest.json` decides checksums, section lifecycle, destination role, environment scope, and publication policy. Backend module properties decide provider behavior such as media storage, search index, publication limits, tenant policy, and enabled capabilities."
        },
        {
          "kind": "table",
          "headers": [
            "Configuration area",
            "Where it belongs",
            "What it controls"
          ],
          "rows": [
            [
              "Release identity",
              "`data/sample-v001/`",
              "Which baseline is installed or upgraded."
            ],
            [
              "Import routing",
              "`headers/*.js`",
              "Target module, schema, operation, query, tenants, and data file prefix."
            ],
            [
              "Generated manifest",
              "`data/manifest.json`",
              "File checksums, release sections, lifecycle, destination role, and publication policy."
            ],
            [
              "Runtime policy",
              "Backend module or environment properties",
              "Storage provider, search index, publication limits, and server-specific behavior."
            ],
            [
              "Frontend display",
              "Agora app configuration or renderer mapping",
              "Presentation only after backend APIs expose safe data."
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "Changing configuration can affect import order, storage placement, publication, or storefront rendering. It should be tested with fresh-schema import and browser validation, not only by reading the file diff."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Verification",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-12-verification"
        },
        {
          "kind": "paragraph",
          "text": "Run focused checks before starting a fresh schema import:"
        },
        {
          "kind": "code",
          "language": "bash",
          "text": "npm --prefix nodics.kickoff run domains:manifests\nnpm --prefix nodics.kickoff run test:multi-domain\nnpm --prefix nodics.kickoff run test:agora-commerce\nnpm --prefix nodics.kickoff run acceptance:agora-commerce-data\nnpm --prefix nodics.kickoff run acceptance:agora-commerce-publication"
        },
        {
          "kind": "paragraph",
          "text": "After local servers are running and data is imported, prove the user journey:"
        },
        {
          "kind": "code",
          "language": "bash",
          "text": "npm --prefix nodics.kickoff run qualification:agora-commerce:live"
        },
        {
          "kind": "paragraph",
          "text": "Then open Axis to verify setup, import, publication, and error states, and open Agora Apparel to verify Online product listing, product detail, images, price, availability, cart, and checkout behavior."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Industry standards references",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-13-industry-standards-references"
        },
        {
          "kind": "paragraph",
          "text": "Nodics owns its own data contract, architecture, source code, and product direction. External references are included only to define the industry standards that enterprise commerce and CMS teams already expect: repeatable data loading, explicit field requirements, variant and price dependencies, image preparation, administration evidence, and reproducible content changes."
        },
        {
          "kind": "paragraph",
          "text": "These references are not Nodics design sources and should never be used to claim that Nodics duplicates another framework. Nodics authority remains the module header, record file, generated manifest, schema policy, import service, publication service, and acceptance evidence in the current repository."
        },
        {
          "kind": "unordered-list",
          "items": [
            "[SAP Commerce importing data](https://help.sap.com/docs/SAP_COMMERCE/d0224eca81e249cb821f2cdf45a82ace/c4f121fb358e46069fc01acf8c5c254b.html)",
            "[Shopify product CSV import/export](https://help.shopify.com/en/manual/products/import-export/using-csv)",
            "[Salesforce B2C Commerce import and export](https://help.salesforce.com/s/articleView?id=cc.b2c_import_and_export.htm&type=5)",
            "[Contentful import and export with CLI](https://www.contentful.com/developers/docs/tutorials/cli/import-and-export/)",
            "[Contentful migration scripts](https://www.contentful.com/developers/docs/tutorials/cli/scripting-migrations/)"
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Common mistakes",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-14-common-mistakes"
        },
        {
          "kind": "unordered-list",
          "items": [
            "Adding a product only in the frontend.",
            "Adding media file paths directly to product records instead of media records and media references.",
            "Publishing Online by direct database write instead of Staged-to-Online governance.",
            "Updating a production `v001` release after it has been accepted instead of creating `v002`.",
            "Using array-style JSON when the data needs project overlays or single-record extension.",
            "Letting sample data call services or compute runtime decisions."
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Completion checklist",
          "anchor": "acceleratorsAgoraApparelProductDataAuthoring-15-completion-checklist"
        },
        {
          "kind": "paragraph",
          "text": "A product data change is ready when the header points to the correct module and schema, records use stable identities, related records exist, physical assets exist and are declared, generated manifest checksums are current, import is idempotent, publication creates Online-safe records and media, search projection contains the product, Axis shows useful status, Agora renders the public journey, and tests record the proof."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Opening stock is an intake command, not a balance file",
          "anchor": "apparel-opening-receipt-authoring"
        },
        {
          "kind": "paragraph",
          "text": "An Apparel product pack describes what may be sold; an opening receipt records the first physical intake at an approved warehouse. Think of the catalog as the shop label and the receipt as the signed delivery note. Importing the label cannot fill a shelf. Business users first review the Product and warehouse policy, then an authorized Inventory operator installs the explicitly selected intake. The reusable Apparel module owns catalog guidance; the customer business pack owns its actual Store, SKU references and quantities. Inventory owns admission, stock persistence and replay. Documentation is selected separately and never causes intake."
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart TD\n  Catalog[\"Staged Product, Pricing and warehouse policy\"] --> Review[\"Normal owner approval\"]\n  Review --> Policy[\"Activated Store policy\"]\n  Pack[\"Explicit immutable business sample contribution\"] --> Reader[\"nImport verifies source identity and declared bytes\"]\n  Reader --> Intake[\"Inventory read-only preflight\"]\n  Policy --> Intake\n  Intake --> Tx[\"Authorized first-receipt transaction\"]\n  Tx --> Proof[\"Balance + RECEIPT movement + private original receipt\"]\n  Proof --> Replay[\"Same intent returns original evidence; no stock replenishment\"]"
        },
        {
          "kind": "table",
          "headers": [
            "Declaration",
            "Required meaning",
            "Never substitute"
          ],
          "rows": [
            [
              "DATA_RELEASE / sample / EXPLICIT",
              "The application deliberately selects its intake contribution.",
              "Implicit startup or documentation import."
            ],
            [
              "OPERATIONAL_VERSIONED / COMMERCE",
              "Inventory receives stock only at its Online operational owner.",
              "COMMERCE_STAGED balances or generic saveAll snapshots."
            ],
            [
              "INVENTORY_OPENING_RECEIPTS",
              "Existing nImport installer delegates execution to Inventory.",
              "A new importer or frontend stock writer."
            ],
            [
              "inventoryOpening.json",
              "contractVersion 1 plus bounded receipt instructions.",
              "Available/reserved counters, actor overrides or old movement rows."
            ]
          ]
        },
        {
          "kind": "code",
          "language": "json",
          "text": "{\n  \"contractVersion\": 1,\n  \"receipts\": [{\n    \"code\": \"openingExample\", \"storeCode\": \"reviewedStore\", \"locale\": \"en\",\n    \"warehouseCode\": \"reviewedWarehouse\", \"productCode\": \"reviewedProduct\",\n    \"variantCode\": \"reviewedVariant\", \"sku\": \"reviewedSku\",\n    \"quantity\": \"4\", \"referenceCode\": \"supplierIntakeExample\"\n  }]\n}"
        },
        {
          "kind": "paragraph",
          "text": "This is an illustrative instruction shape, not a production allocation or executed receipt. Each receipt has exactly the nine fields shown. Quantity is a positive whole-unit string bounded to nine digits. Receipt identities and warehouse/SKU pairs must be unique; the default maximum is 1000 instructions. Tenant, enterprise, signed actor, source version and checksum come from authenticated owner and release evidence, not the JSON. Product must resolve the declared variant to exactly the SKU through the activated Store projection; activated Inventory policy must contain the active receiving warehouse."
        },
        {
          "kind": "ordered-list",
          "items": [
            "Keep products, variants, localization and price rows in their supported publishable authoring lanes. Do not add a live inventoryBalance header or balance data file.",
            "Declare the application-owned operations contribution and inventoryOpening.json in its business manifest, preserving the reviewed source identity and file hashes.",
            "Complete CMS/Media and all configured Commerce publication prerequisites through ordinary review and independent approval. An import receipt alone grants no Online policy.",
            "Inspect read-only application status and Inventory preflight under the original human commerce.inventory.operate permission. Missing transaction support, generated services or installed unique identities are blockers.",
            "Use the existing explicit application initialization or nImport install action only after prerequisites qualify. Inspect original intake receipt, movement and balance identity; do not infer completion from an HTTP success envelope.",
            "Repeat the same exact contribution after consumption to verify original evidence without restoring live quantity. Changed intent needs owner reconciliation, not a fresh opening key."
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Customize and recover opening intake safely",
          "anchor": "apparel-opening-receipt-customization"
        },
        {
          "kind": "paragraph",
          "text": "A partner changes sample quantities or adds a genuinely new SKU only in its own business module and approved data baseline. For an illustrative new variant, add Product/localization/price evidence, obtain the selected owner publications, then declare one intake for its exact warehouse/SKU. Before installing into an established deployment, inspect retained release history and use the normal immutable-release policy. The authorized disposable Local v001 consolidation is an explicit maintainer workflow; it is not permission to rewrite installed receipts or a production frozen release. Later-layer limits may narrow admission, never replace Inventory authorization or persistence."
        },
        {
          "kind": "table",
          "headers": [
            "Outcome",
            "Success or rejection evidence",
            "Recovery"
          ],
          "rows": [
            [
              "First receipt",
              "Initial balance, append-only RECEIPT movement and private intake receipt commit together.",
              "Verify exact owner evidence before customer checkout."
            ],
            [
              "Replay after sale",
              "Original receipt and identity remain; live quantity/revision may have changed.",
              "Do not delete receipts or replenish consumed stock."
            ],
            [
              "Failure before commit",
              "No partial sellable balance from that receipt.",
              "Restore qualified persistence and retry the same intent."
            ],
            [
              "Lost acknowledgement",
              "Exact original receipt/movement and balance identity must be readable.",
              "Unproved outcomes remain blocked; do not add quantity again."
            ],
            [
              "Existing stock or changed intake",
              "ERR_INVENTORY_OPENING_CONFLICT; a new code does not authorize replacement.",
              "Use Inventory reconciliation or a legitimate subsequent owner operation."
            ],
            [
              "Missing policy or persistence",
              "ERR_INVENTORY_OPENING_POLICY or ERR_INVENTORY_OPENING_UNAVAILABLE.",
              "Qualify activated roots, generated owners, unique indexes and atomic topology."
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "One receipt is atomic, not the entire multi-item pack. Earlier verified receipts can remain when a later receipt fails; retain them and reconcile the same pinned contribution. A standalone MongoDB deployment does not prove multi-record transactions. Test rollback, concurrent same-intent admission, changed source, replay after consumption, foreign scope and unavailable providers. Browser sellability, physical shipping and real payment qualification remain separate gates. The detailed Inventory guide owns this reusable contract; Promotion, Cart and DigitalCore own campaign issuance, customer intent and purchased reveal."
        }
      ],
      "searchText": "Agora Apparel Product Data Authoring Step-by-step source-backed guide for adding Agora Apparel product, price, inventory, content, media, and search data through project release folders. # Agora Apparel Product Data Authoring\n\nAgora Apparel product data authoring explains how a customer project creates commerce and content data from the project `data/` folder, how that data is imported into Nodics, and how the published storefront sees it. The same principles apply to Electronics, Telco, Nexus, and future customer projects; this page uses Apparel because it has concrete product, price, inventory, content, media, and search data in the current Kickoff project.\n\n## Business result\n\nA merchandiser or implementation partner should be able to add a product, price it, make it available, attach storefront media, and publish it without turning Agora into the data authority. Agora presents the shopping journey. Commerce owns product, price, inventory, checkout, and order contracts. WCMS and Media own content and media lifecycle. Search owns discovery projections. Axis gives business users the governed setup and operation journey.\n\n```mermaid\nflowchart LR\n  Data[\"Project data folder\"] --> Import[\"nImport\"]\n  Import --> CommerceStaged[\"Commerce Staged records\"]\n  Import --> WcmsStaged[\"WCMS Staged content and media\"]\n  WcmsStaged --> Publish[\"nPublish approval\"]\n  CommerceStaged --> ProductPublish[\"Commerce publication\"]\n  Publish --> WcmsOnline[\"WCMS Online\"]\n  ProductPublish --> CommerceOnline[\"Commerce Online\"]\n  CommerceOnline --> Search[\"Search projection\"]\n  WcmsOnline --> Agora[\"Agora Apparel storefront\"]\n  Search --> Agora\n```\n\n## Beginner mental model\n\nBeginners can think of a product as a small bundle, not a single database row. The product record gives the identity, localization gives customer-facing words, variants give sellable SKUs, price rows give commercial value, inventory gives availability, media gives images, and publication makes the approved version visible to customers. Business users see that bundle as a merchandising journey in Axis. Developers maintain the bundle through module release data or backend APIs. Operators prove that the imported and published bundle is safe for Online use.\n\n## Source map\n\nThe current Agora Apparel sample baseline is owned by the Kickoff customer project:\n\n| Area | Source location |\n| --- | --- |\n| Commerce header | `nodics.kickoff/modules/agora.apparel/data/sample-v001/commerce/headers/agoraApparelCatalogHeader.js` |\n| Commerce records | `nodics.kickoff/modules/agora.apparel/data/sample-v001/commerce/records/` |\n| Search header and rules | `nodics.kickoff/modules/agora.apparel/data/sample-v001/commerce/headers/commerceSearch/` and `records/commerceSearch/` |\n| Content header | `nodics.kickoff/modules/agora.apparel/data/sample-v001/content/headers/agoraApparelContentHeader.js` |\n| Content records | `nodics.kickoff/modules/agora.apparel/data/sample-v001/content/records/` |\n| Physical media files | `nodics.kickoff/modules/agora.apparel/data/sample-v001/content/assets/agora-cms-media/files/` |\n| Media asset manifest | `nodics.kickoff/modules/agora.apparel/data/sample-v001/content/assets/agora-cms-media/assetManifest.js` |\n| Generated release manifest | `nodics.kickoff/modules/agora.apparel/data/manifest.json` |\n| Storefront app | `nodics.exp/nodics.agora.apparel/` |\n\nThe framework owners behind these files are:\n\n| Capability | Owning module |\n| --- | --- |\n| Product, category, variants, localization | `nodics.commerce/modules/baseCommerce/modules/product` |\n| Pricing | `nodics.commerce/modules/baseCommerce/modules/pricing` |\n| Inventory and warehouses | `nodics.commerce/modules/baseCommerce/modules/inventory` |\n| Commerce search rules | `nodics.commerce/modules/baseCommerce/modules/commerceSearch/modules/commerceSearchCore` |\n| CMS sites, pages, slots, components, routes | `nodics.wcms/modules/cms` |\n| Media objects and physical artifacts | `nodics.wcms/modules/media` |\n| Import execution | `nodics.foundation/modules/nData/nImport/import` |\n\n## Step-by-step authoring\n\n1. Choose the data release. The authorized disposable Local v001 consolidation is a maintainer decision, not general permission to rewrite installed data. Preserve established receipts and use normal immutable forward releases outside that explicit workflow.\n2. Add the product base record in `commerce/records/agoraApparelProductData.js`.\n3. Add localized product text in `commerce/records/agoraApparelProductLocalizationData.js`.\n4. Add sellable variants in `commerce/records/agoraApparelProductVariantData.js`, then localized variant details in `commerce/records/agoraApparelProductVariantLocalizationData.js`.\n5. Add price rows in `commerce/records/agoraApparelPriceRowData.js`.\n6. Declare application-owned inventoryOpening.json in the explicit COMMERCE operational contribution; never import live inventoryBalance snapshots.\n7. Add product image files under `content/assets/agora-cms-media/files/`.\n8. Add media asset entries in `content/assets/agora-cms-media/assetManifest.js`.\n9. Add or update media references and CMS component media relations under `content/records/`.\n10. Run the manifest generator and validation commands before importing.\n11. Import the data into the correct Staged runtimes.\n12. Publish through the governed publication flow before validating Agora in a browser.\n\n## Header contract\n\nThe commerce header routes records to the owning module and schema. The top-level key is the target module. `schemaName` is the target schema inside that module. `dataFilePrefix` is the record file prefix. `query` is the idempotent lookup key.\n\n```js\nconst entry = (schemaName, dataFilePrefix) => ({\n  options: { enabled: true, schemaName, operation: 'saveAll', dataFilePrefix },\n  query: { code: '$code', tenant: '$tenant' }\n});\n\nmodule.exports = {\n  product: {\n    products: entry('product', 'agoraApparelProductData'),\n    localizations: entry('productLocalization', 'agoraApparelProductLocalizationData'),\n    variants: entry('productVariant', 'agoraApparelProductVariantData')\n  },\n  pricing: {\n    rows: entry('priceRow', 'agoraApparelPriceRowData')\n  }\n};\n```\n\nDo not duplicate module, schema, operation, or query in a `release.js` file. The release folder says which release is being imported; the header says where each data file goes.\n\n## Record contract\n\nRecords are JavaScript object maps. New records should prefer meaningful keys so a customer project, developer, or AI tool can extend one record without depending on array order.\n\n```js\nmodule.exports = {\n  agoraApparelLinenDress: {\n    code: 'agoraApparelLinenDress',\n    tenant: 'default',\n    name: 'Linen Wrap Dress',\n    status: 'ACTIVE',\n    catalogVersion: 'agoraApparelStaged',\n    revision: 1,\n    active: true\n  }\n};\n```\n\nCurrent baseline files may still contain `record0` and `record1` entries. Those are valid for import, but new data should use stable business keys. Do not put runtime logic, random values, filesystem reads, service calls, generated Online URLs, secrets, or environment-specific decisions inside record files.\n\n## Product dependency map\n\nA storefront product is not one row. The minimum useful commerce bundle is:\n\n| Data file | Purpose | Typical key |\n| --- | --- | --- |\n| `agoraApparelProductData.js` | Product identity and lifecycle. | `code`, `tenant`, `catalogVersion`, `status`, `revision` |\n| `agoraApparelProductLocalizationData.js` | Display name, description, slug, SEO, attributes, media text. | `productCode`, `locale` |\n| `agoraApparelProductVariantData.js` | Sellable SKU or variant identity. | `code`, `productCode`, `sku`, `attributes`, `status` |\n| `agoraApparelProductVariantLocalizationData.js` | Localized variant presentation. | `variantCode`, `productCode`, `locale` |\n| `agoraApparelPriceRowData.js` | Price book amount and currency. | `priceBookCode`, `productCode`, `unitAmount`, `currency` |\n| `inventoryOpening.json` | Immutable intake instructions; Inventory owns stock execution. | `code`, `storeCode`, `locale`, `warehouseCode`, `productCode`, `variantCode`, `sku`, `quantity`, `referenceCode` |\n| `agoraApparelCommerceSearchRuleData.js` | Discovery ranking, pin, boost, or merchandising behavior. | `storeCode`, `locale`, `scopeType`, `priority` |\n\nIf any required relation is missing, the backend should fail import, publication, search projection, or storefront readiness with a user-safe message. The UI should not hide missing product data by inventing defaults.\n\n## Media contract\n\nMedia has one extra physical-file step. The data file defines the media object and the asset manifest points to the source file. During import, `nImport` resolves the relative file path, verifies checksums when supplied, asks `nMedia` to store the physical bytes in the Staged media location, removes the authoring-only asset marker, and only then persists the `media` schema record.\n\n```js\nproductAsset(\n  'agora-owned-product-linen-wrap-dress-primary',\n  'agora-owned-product-linen-wrap-dress-primary.jpg',\n  'Linen Wrap Dress primary image',\n  'agoraLinenWrapDress'\n)\n```\n\nThe media data contract must remain declarative:\n\n| Allowed in data | Owned by importer or runtime |\n| --- | --- |\n| `code`, `name`, `folderCode`, `formatCode`, `businessPurpose`, `ownerType`, `ownerReference`, `asset.sourceFile` | `providerCode`, `storageKey`, `storedFileName`, `relativePath`, `fullPath`, `url`, `accessUrl` |\n\nWhen media is published, `nPublish` and `nMedia` copy referenced Online-safe payloads from Staged to Online, create placement evidence, replicate to the DR location when configured, and update Online media coordinates. Online clients must never reuse Staged physical paths.\n\n## Import execution flow\n\n```mermaid\nsequenceDiagram\n  participant Dev as Developer or AI tool\n  participant Data as Project data folder\n  participant Import as nImport\n  participant Media as nMedia\n  participant Model as Target schema service\n  participant Publish as nPublish\n  participant App as Agora Apparel\n\n  Dev->>Data: Create headers, records, assets\n  Data->>Import: Install selected release section\n  Import->>Import: Resolve manifest, headers, record files\n  Import->>Media: Store physical media when asset.sourceFile exists\n  Media-->>Import: Return provider-owned storage fields\n  Import->>Model: Save through schema service and policy\n  Model-->>Import: Return import evidence\n  Import->>Publish: Expose Staged publication candidates\n  Publish->>Model: Activate Online records after approval\n  App->>Model: Read Online-safe content and commerce APIs\n```\n\n## Customization model\n\nUse the project layer first. A customer implementation may add data files, extend schemas, add validators, override services through later active modules, add search projection fields, or change renderer mapping. It should not fork standard Commerce, WCMS, or Media source for customer-only product data.\n\n| Need | Safe customization |\n| --- | --- |\n| Add a product field | Extend the project schema and localization/search projection contracts, then update Axis renderer and tests. |\n| Add a price rule | Extend Pricing policy or provider service; keep price rows as data and calculated decisions as service output. |\n| Change stock rules | Extend Inventory-owned services; keep balances and warehouses owned by Inventory. |\n| Add product media | Add physical assets, media asset entries, media records or references, and component/product relations. |\n| Change storefront display | Update Agora renderer/client mapping after backend data and API contracts expose the field. |\n| Add business authoring | Register BackOffice capability metadata and permission-backed operations; Axis renders them from backend metadata. |\n\n## Configuration behavior\n\nData files declare records; configuration declares runtime policy. Keep that line clear. Release folder names such as `sample-v001` decide the import release identity. Header files decide the target module, schema, operation, and lookup query. Generated `data/manifest.json` decides checksums, section lifecycle, destination role, environment scope, and publication policy. Backend module properties decide provider behavior such as media storage, search index, publication limits, tenant policy, and enabled capabilities.\n\n| Configuration area | Where it belongs | What it controls |\n| --- | --- | --- |\n| Release identity | `data/sample-v001/` | Which baseline is installed or upgraded. |\n| Import routing | `headers/*.js` | Target module, schema, operation, query, tenants, and data file prefix. |\n| Generated manifest | `data/manifest.json` | File checksums, release sections, lifecycle, destination role, and publication policy. |\n| Runtime policy | Backend module or environment properties | Storage provider, search index, publication limits, and server-specific behavior. |\n| Frontend display | Agora app configuration or renderer mapping | Presentation only after backend APIs expose safe data. |\n\nChanging configuration can affect import order, storage placement, publication, or storefront rendering. It should be tested with fresh-schema import and browser validation, not only by reading the file diff.\n\n## Verification\n\nRun focused checks before starting a fresh schema import:\n\n```bash\nnpm --prefix nodics.kickoff run domains:manifests\nnpm --prefix nodics.kickoff run test:multi-domain\nnpm --prefix nodics.kickoff run test:agora-commerce\nnpm --prefix nodics.kickoff run acceptance:agora-commerce-data\nnpm --prefix nodics.kickoff run acceptance:agora-commerce-publication\n```\n\nAfter local servers are running and data is imported, prove the user journey:\n\n```bash\nnpm --prefix nodics.kickoff run qualification:agora-commerce:live\n```\n\nThen open Axis to verify setup, import, publication, and error states, and open Agora Apparel to verify Online product listing, product detail, images, price, availability, cart, and checkout behavior.\n\n## Industry standards references\n\nNodics owns its own data contract, architecture, source code, and product direction. External references are included only to define the industry standards that enterprise commerce and CMS teams already expect: repeatable data loading, explicit field requirements, variant and price dependencies, image preparation, administration evidence, and reproducible content changes.\n\nThese references are not Nodics design sources and should never be used to claim that Nodics duplicates another framework. Nodics authority remains the module header, record file, generated manifest, schema policy, import service, publication service, and acceptance evidence in the current repository.\n\n- [SAP Commerce importing data](https://help.sap.com/docs/SAP_COMMERCE/d0224eca81e249cb821f2cdf45a82ace/c4f121fb358e46069fc01acf8c5c254b.html)\n- [Shopify product CSV import/export](https://help.shopify.com/en/manual/products/import-export/using-csv)\n- [Salesforce B2C Commerce import and export](https://help.salesforce.com/s/articleView?id=cc.b2c_import_and_export.htm&type=5)\n- [Contentful import and export with CLI](https://www.contentful.com/developers/docs/tutorials/cli/import-and-export/)\n- [Contentful migration scripts](https://www.contentful.com/developers/docs/tutorials/cli/scripting-migrations/)\n\n## Common mistakes\n\n- Adding a product only in the frontend.\n- Adding media file paths directly to product records instead of media records and media references.\n- Publishing Online by direct database write instead of Staged-to-Online governance.\n- Updating a production `v001` release after it has been accepted instead of creating `v002`.\n- Using array-style JSON when the data needs project overlays or single-record extension.\n- Letting sample data call services or compute runtime decisions.\n\n## Completion checklist\n\nA product data change is ready when the header points to the correct module and schema, records use stable identities, related records exist, physical assets exist and are declared, generated manifest checksums are current, import is idempotent, publication creates Online-safe records and media, search projection contains the product, Axis shows useful status, Agora renders the public journey, and tests record the proof.\n\n## Opening stock is an intake command, not a balance file\n\nAn Apparel product pack describes what may be sold; an opening receipt records the first physical intake at an approved warehouse. Think of the catalog as the shop label and the receipt as the signed delivery note. Importing the label cannot fill a shelf. Business users first review the Product and warehouse policy, then an authorized Inventory operator installs the explicitly selected intake. The reusable Apparel module owns catalog guidance; the customer business pack owns its actual Store, SKU references and quantities. Inventory owns admission, stock persistence and replay. Documentation is selected separately and never causes intake.\n\n```mermaid\nflowchart TD\n  Catalog[\"Staged Product, Pricing and warehouse policy\"] --> Review[\"Normal owner approval\"]\n  Review --> Policy[\"Activated Store policy\"]\n  Pack[\"Explicit immutable business sample contribution\"] --> Reader[\"nImport verifies source identity and declared bytes\"]\n  Reader --> Intake[\"Inventory read-only preflight\"]\n  Policy --> Intake\n  Intake --> Tx[\"Authorized first-receipt transaction\"]\n  Tx --> Proof[\"Balance + RECEIPT movement + private original receipt\"]\n  Proof --> Replay[\"Same intent returns original evidence; no stock replenishment\"]\n```\n\n| Declaration | Required meaning | Never substitute |\n| --- | --- | --- |\n| DATA_RELEASE / sample / EXPLICIT | The application deliberately selects its intake contribution. | Implicit startup or documentation import. |\n| OPERATIONAL_VERSIONED / COMMERCE | Inventory receives stock only at its Online operational owner. | COMMERCE_STAGED balances or generic saveAll snapshots. |\n| INVENTORY_OPENING_RECEIPTS | Existing nImport installer delegates execution to Inventory. | A new importer or frontend stock writer. |\n| inventoryOpening.json | contractVersion 1 plus bounded receipt instructions. | Available/reserved counters, actor overrides or old movement rows. |\n\n```json\n{\n  \"contractVersion\": 1,\n  \"receipts\": [{\n    \"code\": \"openingExample\", \"storeCode\": \"reviewedStore\", \"locale\": \"en\",\n    \"warehouseCode\": \"reviewedWarehouse\", \"productCode\": \"reviewedProduct\",\n    \"variantCode\": \"reviewedVariant\", \"sku\": \"reviewedSku\",\n    \"quantity\": \"4\", \"referenceCode\": \"supplierIntakeExample\"\n  }]\n}\n```\n\nThis is an illustrative instruction shape, not a production allocation or executed receipt. Each receipt has exactly the nine fields shown. Quantity is a positive whole-unit string bounded to nine digits. Receipt identities and warehouse/SKU pairs must be unique; the default maximum is 1000 instructions. Tenant, enterprise, signed actor, source version and checksum come from authenticated owner and release evidence, not the JSON. Product must resolve the declared variant to exactly the SKU through the activated Store projection; activated Inventory policy must contain the active receiving warehouse.\n\n1. Keep products, variants, localization and price rows in their supported publishable authoring lanes. Do not add a live inventoryBalance header or balance data file.\n2. Declare the application-owned operations contribution and inventoryOpening.json in its business manifest, preserving the reviewed source identity and file hashes.\n3. Complete CMS/Media and all configured Commerce publication prerequisites through ordinary review and independent approval. An import receipt alone grants no Online policy.\n4. Inspect read-only application status and Inventory preflight under the original human commerce.inventory.operate permission. Missing transaction support, generated services or installed unique identities are blockers.\n5. Use the existing explicit application initialization or nImport install action only after prerequisites qualify. Inspect original intake receipt, movement and balance identity; do not infer completion from an HTTP success envelope.\n6. Repeat the same exact contribution after consumption to verify original evidence without restoring live quantity. Changed intent needs owner reconciliation, not a fresh opening key.\n\n## Customize and recover opening intake safely\n\nA partner changes sample quantities or adds a genuinely new SKU only in its own business module and approved data baseline. For an illustrative new variant, add Product/localization/price evidence, obtain the selected owner publications, then declare one intake for its exact warehouse/SKU. Before installing into an established deployment, inspect retained release history and use the normal immutable-release policy. The authorized disposable Local v001 consolidation is an explicit maintainer workflow; it is not permission to rewrite installed receipts or a production frozen release. Later-layer limits may narrow admission, never replace Inventory authorization or persistence.\n\n| Outcome | Success or rejection evidence | Recovery |\n| --- | --- | --- |\n| First receipt | Initial balance, append-only RECEIPT movement and private intake receipt commit together. | Verify exact owner evidence before customer checkout. |\n| Replay after sale | Original receipt and identity remain; live quantity/revision may have changed. | Do not delete receipts or replenish consumed stock. |\n| Failure before commit | No partial sellable balance from that receipt. | Restore qualified persistence and retry the same intent. |\n| Lost acknowledgement | Exact original receipt/movement and balance identity must be readable. | Unproved outcomes remain blocked; do not add quantity again. |\n| Existing stock or changed intake | ERR_INVENTORY_OPENING_CONFLICT; a new code does not authorize replacement. | Use Inventory reconciliation or a legitimate subsequent owner operation. |\n| Missing policy or persistence | ERR_INVENTORY_OPENING_POLICY or ERR_INVENTORY_OPENING_UNAVAILABLE. | Qualify activated roots, generated owners, unique indexes and atomic topology. |\n\nOne receipt is atomic, not the entire multi-item pack. Earlier verified receipts can remain when a later receipt fails; retain them and reconcile the same pinned contribution. A standalone MongoDB deployment does not prove multi-record transactions. Test rollback, concurrent same-intent admission, changed source, replay after consumption, foreign scope and unavailable providers. Browser sellability, physical shipping and real payment qualification remain separate gates. The detailed Inventory guide owns this reusable contract; Promotion, Cart and DigitalCore own campaign issuance, customer intent and purchased reveal.\n",
      "previous": {
        "title": "Accelerators and Industry Solution Templates",
        "route": "/docs/framework/accelerators-agora-industry-templates"
      },
      "next": {
        "title": "Local quick start with Kickoff and Axis",
        "route": "/docs/framework/framework-local-quick-start"
      },
      "source": {
        "repository": "nodics.ai",
        "functionalModule": "nodics.accelerators",
        "technicalModule": "apparelProduct",
        "owner": "apparelProduct",
        "sourcePath": "data/docs-v001/records/documentation/apparelProductDocumentationComponentData.js",
        "path": "data/docs-v001/records/documentation/apparelProductDocumentationComponentData.js",
        "wordCount": 2700,
        "checksum": "59860cbb0260d50691beb82acc66086366d3dfb3594f953ded075afc999a0279"
      },
      "slug": "accelerators-agora-apparel-product-data-authoring",
      "locale": "en",
      "navigationGroup": "Agora Accelerator Family",
      "navigationGroupCode": "agora-accelerator-family",
      "navigationGroupOrder": 10,
      "navigationOrder": 20,
      "references": [
        {
          "documentId": "accelerators.agora-industry-templates",
          "owner": "nodics.docs"
        },
        {
          "documentId": "data.import-export-migration",
          "owner": "import"
        },
        {
          "documentId": "catalog.product-discovery-management",
          "owner": "product"
        },
        {
          "documentId": "pricing.promotions-tax-management",
          "owner": "pricing"
        },
        {
          "documentId": "inventory.stock-management",
          "owner": "inventory",
          "anchor": "inventory-opening-stock-packs"
        },
        {
          "documentId": "wcms.media-import-publication",
          "owner": "media"
        },
        {
          "documentId": "discovery.search-indexing",
          "owner": "discoveryRuntime"
        },
        {
          "documentId": "promotion.campaigns-coupon-issuance",
          "owner": "promotion"
        },
        {
          "documentId": "cart.customer-intent-calculation",
          "owner": "cart"
        },
        {
          "documentId": "digital.purchase-delivery-reveal",
          "owner": "digitalCore"
        }
      ]
    },
    "active": true
  }
};
