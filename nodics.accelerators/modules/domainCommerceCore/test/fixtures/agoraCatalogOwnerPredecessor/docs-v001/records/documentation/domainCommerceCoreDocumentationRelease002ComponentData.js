/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module domainCommerceCore/test/fixtures/agoraCatalogOwnerPredecessor/docs-v001/records/documentation/domainCommerceCoreDocumentationRelease002ComponentData
 * @description Retains article components, ordered content blocks and their source references for historical publication comparisons.
 * @owner domainCommerceCore
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Canonical module-owned documentation CMS component records. */
module.exports = {
  "record0": {
    "code": "nodicsDocsComponentacceleratorsDomainCommerceSourceMap",
    "typeCode": "nodicsDocumentationArticleComponentType",
    "renderer": "documentation.component.article",
    "accessMode": "PUBLIC",
    "properties": {
      "code": "accelerators.domain-commerce-source-map",
      "title": "Domain Commerce Accelerator Source Map",
      "route": "/docs/framework/accelerators-domain-commerce-source-map",
      "section": "accelerators-and-industry-solution-templates",
      "sectionTitle": "Accelerators and Industry Solution Templates",
      "group": "accelerators-and-industry-solution-templates",
      "groupTitle": "Accelerators and Industry Solution Templates",
      "parentId": "accelerators-and-industry-solution-templates",
      "hierarchyPath": [
        "Accelerators and Industry Solution Templates",
        "Domain Commerce Accelerator Source Map"
      ],
      "hierarchyDepth": 2,
      "documentType": "reference",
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
      "summary": "How Apparel enriches canonical Commerce products and how the domain composition policy groups physical order entries.",
      "visibility": "public",
      "accessMode": "PUBLIC",
      "publiclyAvailable": true,
      "requiresAuthentication": false,
      "allowedRoles": [],
      "allowedGroups": [],
      "allowedPermissions": [],
      "lifecycleState": "STAGED",
      "version": "0.0.2",
      "maturityState": "operational",
      "implementationState": "current",
      "renderingComponent": "documentation.component.article",
      "relatedPages": [
        "accelerators.agora-industry-templates",
        "accelerators.agora-apparel-product-data-authoring",
        "commerce.search-guide"
      ],
      "sourceEvidence": [
        "../../../nodics.docs/data/manifest.json",
        "../../package.json",
        ".",
        "package.json",
        "src/schemas",
        "src/service",
        "src/service/defaultDomainCommerceCorePolicyService.js",
        "test/domainCommerceCoreContract.test.js",
        "test/domainSearchEnrichmentContract.test.js",
        "../apparel/modules/apparelProduct"
      ],
      "visualRequirements": [
        "diagram",
        "table",
        "code-example",
        "troubleshooting-matrix"
      ],
      "searchKeywords": [
        "accelerator",
        "domain-commerce",
        "apparel",
        "physical-order"
      ],
      "topicKeywords": [
        "Accelerators and Industry Solution Templates",
        "Agora Accelerator Family",
        "Domain Commerce Accelerator Source Map"
      ],
      "headings": [
        {
          "text": "Business problem",
          "anchor": "acceleratorsDomainCommerceSourceMap-1-business-problem",
          "level": 2
        },
        {
          "text": "Source map",
          "anchor": "acceleratorsDomainCommerceSourceMap-2-source-map",
          "level": 2
        },
        {
          "text": "Layering model",
          "anchor": "acceleratorsDomainCommerceSourceMap-3-layering-model",
          "level": 2
        },
        {
          "text": "Contract",
          "anchor": "acceleratorsDomainCommerceSourceMap-4-contract",
          "level": 2
        },
        {
          "text": "Customization and extension guidance",
          "anchor": "acceleratorsDomainCommerceSourceMap-5-customization-and-extension-guidance",
          "level": 2
        },
        {
          "text": "Operating rules",
          "anchor": "acceleratorsDomainCommerceSourceMap-6-operating-rules",
          "level": 2
        },
        {
          "text": "Common mistakes",
          "anchor": "acceleratorsDomainCommerceSourceMap-7-common-mistakes",
          "level": 2
        },
        {
          "text": "Verification",
          "anchor": "acceleratorsDomainCommerceSourceMap-8-verification",
          "level": 2
        },
        {
          "text": "Reusable domain composition and actual scope",
          "anchor": "accelerators-domain-commerce-source-map-source-depth-1",
          "level": 2
        },
        {
          "text": "Recurring charges compatibility and partitioning",
          "anchor": "accelerators-domain-commerce-source-map-source-depth-2",
          "level": 2
        },
        {
          "text": "Worked accelerator journey and extension",
          "anchor": "accelerators-domain-commerce-source-map-source-depth-3",
          "level": 2
        },
        {
          "text": "Verification and acceptance boundary",
          "anchor": "accelerators-domain-commerce-source-map-source-depth-4",
          "level": 2
        }
      ],
      "blocks": [
        {
          "kind": "paragraph",
          "text": "Domain accelerators extend the shared Commerce foundation with industry-specific product rules and projections. Agora Apparel adds size systems, colour options and style records to the published Product. Commerce continues to own the catalogue identity, prices, stock, orders and fulfillment. For a beginner, the simplest way to follow the separation is to trace a dress from its product code to its selectable sizes and then inspect that same product code on the resulting order."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Business problem",
          "anchor": "acceleratorsDomainCommerceSourceMap-1-business-problem"
        },
        {
          "kind": "paragraph",
          "text": "A buyer selecting a dress needs to know which sizes and colours belong to that style. The catalogue team needs a single place to maintain that information, and the fulfillment team needs the original Commerce product and variant identifiers. Apparel supplies the product details. Commerce owns the purchase and stock records. A partner can therefore change the way sizes are presented without rebuilding checkout or introducing a second inventory record."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Source map",
          "anchor": "acceleratorsDomainCommerceSourceMap-2-source-map"
        },
        {
          "kind": "table",
          "headers": [
            "Area",
            "Source location"
          ],
          "rows": [
            [
              "Accelerator group",
              "`../../package.json`"
            ],
            [
              "Domain commerce core",
              "`.`"
            ],
            [
              "Apparel product",
              "`../apparel/modules/apparelProduct`"
            ],
            [
              "Agora Apparel authoring",
              "Canonical guide `accelerators.agora-apparel-product-data-authoring`"
            ],
            [
              "Commerce data authoring",
              "Canonical guide `commerce.data-authoring-fulfillment`"
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Layering model",
          "anchor": "acceleratorsDomainCommerceSourceMap-3-layering-model"
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart TD\n  Commerce[\"Commerce\"] --> Apparel[\"Apparel Product\"]\n  Apparel --> Projection[\"Published product options\"]\n  Commerce --> Order[\"Order and fulfillment\"]\n  Entries[\"Selected product codes\"] --> DomainCore[\"Domain composition policy\"]\n  DomainCore --> Physical[\"Physical order partition\"]"
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Contract",
          "anchor": "acceleratorsDomainCommerceSourceMap-4-contract"
        },
        {
          "kind": "paragraph",
          "text": "Domain modules can add schemas, validation services, search enrichment, indexes, and industry policies. They should reference shared Commerce objects using stable codes and documented relation fields. They should not copy shared Commerce services or redefine generic product lifecycle rules unless they declare a versioned extension contract."
        },
        {
          "kind": "code",
          "language": "js",
          "text": "const request = {\n  tenant: 'shop', correlationId: 'cart-review-1', idempotencyKey: 'checkout-1',\n  entries: [{ domain: 'apparel', productCode: 'dress' }]\n};"
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Customization and extension guidance",
          "anchor": "acceleratorsDomainCommerceSourceMap-5-customization-and-extension-guidance"
        },
        {
          "kind": "paragraph",
          "text": "Developers can add an industry module by starting with domain policy, specialized schemas, import records, search enrichment, validation tests, and browser evidence. Business users should see industry-specific workbenches in Axis only after the backend module exposes capability metadata. Operators should see whether a domain accelerator is installed, active, indexed, and compatible with the selected Commerce release."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Operating rules",
          "anchor": "acceleratorsDomainCommerceSourceMap-6-operating-rules"
        },
        {
          "kind": "paragraph",
          "text": "Each accelerator release identifies its shared Commerce dependencies, sample-data owner and supported projections. For Apparel, review the selected customer pack and its product and variant codes. After import, read the published product through the customer channel and compare the available sizes and colours with the active Apparel records. The operator needs separate evidence for module activation, successful data import and the current projection."
        },
        {
          "kind": "paragraph",
          "text": "Decision makers should treat accelerators as governed shortcuts, not forks of the platform. The value is reduced project setup time with retained upgrade discipline, source traceability, and consistent production operations."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Common mistakes",
          "anchor": "acceleratorsDomainCommerceSourceMap-7-common-mistakes"
        },
        {
          "kind": "unordered-list",
          "items": [
            "Copying Commerce product or checkout logic into an accelerator.",
            "Treating a search enrichment module as catalogue authority.",
            "Adding industry data without import and projection tests.",
            "Hiding accelerator readiness behind generic setup messages.",
            "Forgetting browser proof for Agora or the relevant storefront."
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Verification",
          "anchor": "acceleratorsDomainCommerceSourceMap-8-verification"
        },
        {
          "kind": "paragraph",
          "text": "Run the composition and Apparel projection contracts, then exercise product publication and checkout in the selected environment. Confirm that the published variant code can be selected, that the product price and inventory come from the appropriate owners, and that checkout carries the same product identifiers into fulfillment. Record which steps were checked locally and which reached the deployed services."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Reusable domain composition and actual scope",
          "anchor": "accelerators-domain-commerce-source-map-source-depth-1"
        },
        {
          "kind": "paragraph",
          "text": "Domain Commerce Core owns a pure policy for grouping physical product entries. It returns the product codes in the order submitted and carries the caller’s correlation and idempotency values. An accepted grouping is the input to subsequent Commerce operations. Checkout still validates the customer and prices, Inventory handles stock, and the order owner persists the transaction."
        },
        {
          "kind": "paragraph",
          "text": "validateMoney requires a three-uppercase-letter currency and a safe nonnegative integer minorUnits. This is an exact-value shape check rather than currency conversion, price calculation, tax determination or proof that the value matches an approved offer. Consumers retain their canonical pricing authority and currency-scale policy. A zero amount is structurally permitted by this helper, so an application that requires a positive purchase amount must use its owning commercial validation rather than claiming the generic helper rejects zero."
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart LR\n  Entries[Selected product entries] --> Context[Tenant and request context]\n  Context --> Policy[Domain composition policy]\n  Policy --> Physical[Physical order partition]\n  Physical --> Commerce[Order and fulfillment operations]"
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Recurring charges compatibility and partitioning",
          "anchor": "accelerators-domain-commerce-source-map-source-depth-2"
        },
        {
          "kind": "paragraph",
          "text": "validateRecurringCharge applies the money shape and requires a positive safe-integer intervalCount with cycle DAY, WEEK, MONTH or YEAR. It does not compute bill dates, prorate periods, schedule collection or establish a subscription billing ledger. Business users should approve those policies through the owning subscription and billing behavior. A one-month charge object is not proof that a provider will collect it monthly or that the customer consented to recurring payments."
        },
        {
          "kind": "paragraph",
          "text": "The compose operation requires tenant, correlationId and idempotencyKey. Missing context raises DOMAIN_COMMERCE_CONTEXT_REQUIRED. The caller supplies product entries in the desired order. The policy reads their productCode fields and preserves that order in one PHYSICAL_ORDER partition. A caller must perform its own authenticated Product lookup and use the returned publication, price and stock evidence before accepting a purchase."
        },
        {
          "kind": "paragraph",
          "text": "The result uses the SINGLE_DOMAIN policy. An empty entry list yields an empty partitions array. A nonempty list yields one partition. A caller that accepts checkout only for nonempty carts can reject the empty result at its own validation boundary. Operators investigating a missing order can use the correlation identifier to connect the composition step with the downstream Commerce command and its outcome."
        },
        {
          "kind": "paragraph",
          "text": "Consider a cart with dress and shirt entries in that order. A successful call returns one PHYSICAL_ORDER containing dress followed by shirt, along with the caller’s correlation identifier and idempotency key. No quantity, price, stock reservation or payment reference appears in that partition. Two entries with the same product code also yield two entries in the result because compose maps every input entry in sequence. The cart owner decides how to represent multiple quantities. The order owner handles retries and records the transaction. An integration test can check both boundaries by inspecting the grouping first and the persisted order separately."
        },
        {
          "kind": "table",
          "headers": [
            "Input or result",
            "Policy meaning",
            "Not established"
          ],
          "rows": [
            [
              "Safe integer minorUnits",
              "Exact money shape accepted",
              "Approved price or currency conversion"
            ],
            [
              "Valid recurring interval",
              "Supported schedule vocabulary",
              "Billing execution or customer consent"
            ],
            [
              "Nonempty entries",
              "One physical group in submitted order",
              "Order persistence or stock reservation"
            ],
            [
              "Empty entries accepted",
              "No partitions produced",
              "Valid customer checkout"
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Worked accelerator journey and extension",
          "anchor": "accelerators-domain-commerce-source-map-source-depth-3"
        },
        {
          "kind": "paragraph",
          "text": "For an Apparel order, begin with a published dress and its selected variant. The customer sees a size and colour supplied by Apparel. The checkout caller resolves its trusted tenant and obtains current commercial terms, adds the original product code to the entries, then passes the proposed physical group to the existing Commerce order path. Check the owner’s order receipt and fulfillment state before confirming the order to the buyer."
        },
        {
          "kind": "paragraph",
          "text": "The required idempotency key is context validation here. The pure policy does not persist the key, enforce uniqueness, compare retry payloads or lock concurrent requests. Actual replay safety belongs to the command and persistence owners. Likewise, a correlation identifier links diagnostic evidence but grants no authorization. Partners should extend their project module for local bundle choices and provider integrations, while reusable semantics remain in the implementing framework capability. Do not put offer data in the functional accelerator group or copy shared pricing and stock rules into domain policy."
        },
        {
          "kind": "paragraph",
          "text": "Search enrichment uses the existing Product publication seam. The Apparel contribution reads active style and variant rows in the requesting tenant and returns customer-visible options. The focused enrichment contract supplies a dress with a small red variant and checks the projected size. A customer frontend reads the published options; an administrator investigating missing sizes can compare the active source rows with the published projection."
        },
        {
          "kind": "paragraph",
          "text": "For a missing size on a published dress, compare the product code and tenant on the active style and variant records. The Apparel enrichment service first looks for a single active style for that product. A missing style produces an empty contribution. With a style present, the service reads the active variant profiles and projects their options. The retained contract supplies the same tenant and actor to both readers and checks size S on the result. An operator can therefore distinguish an absent style from a missing variant before deciding which record to correct and republish."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Verification and acceptance boundary",
          "anchor": "accelerators-domain-commerce-source-map-source-depth-4"
        },
        {
          "kind": "paragraph",
          "text": "Run domainCommerceCoreContract and domainSearchEnrichmentContract. Verify the grouping of two physical product codes and the rejection of missing tenant or request context. Check the resulting Apparel options with tenant-scoped source records. Then exercise authentication, current price and inventory validation, durable order creation and fulfillment through their own entry points. The pure composition result is useful evidence of grouping, while a completed sale requires the order receipt."
        },
        {
          "kind": "paragraph",
          "text": "For acceptance, record the selected modules and configuration, input product and variant codes, caller scope, correlation identifier and resulting order receipt. If the order operation times out, inspect the existing transaction by its idempotency key before retrying. The order and payment owners provide their own reconciliation controls. A storefront screenshot can document what the buyer saw, while the operator uses backend receipts to determine the outcome."
        }
      ],
      "searchText": "Domain Commerce Accelerator Source Map How Apparel enriches canonical Commerce products and how the domain composition policy groups physical order entries. # Domain Commerce Accelerator Source Map\n\nDomain accelerators extend the shared Commerce foundation with industry-specific product rules and projections. Agora Apparel adds size systems, colour options and style records to the published Product. Commerce continues to own the catalogue identity, prices, stock, orders and fulfillment. For a beginner, the simplest way to follow the separation is to trace a dress from its product code to its selectable sizes and then inspect that same product code on the resulting order.\n\n## Business problem\n\nA buyer selecting a dress needs to know which sizes and colours belong to that style. The catalogue team needs a single place to maintain that information, and the fulfillment team needs the original Commerce product and variant identifiers. Apparel supplies the product details. Commerce owns the purchase and stock records. A partner can therefore change the way sizes are presented without rebuilding checkout or introducing a second inventory record.\n\n## Source map\n\n| Area | Source location |\n| --- | --- |\n| Accelerator group | `../../package.json` |\n| Domain commerce core | `.` |\n| Apparel product | `../apparel/modules/apparelProduct` |\n| Agora Apparel authoring | Canonical guide `accelerators.agora-apparel-product-data-authoring` |\n| Commerce data authoring | Canonical guide `commerce.data-authoring-fulfillment` |\n\n## Layering model\n\n```mermaid\nflowchart TD\n  Commerce[\"Commerce\"] --> Apparel[\"Apparel Product\"]\n  Apparel --> Projection[\"Published product options\"]\n  Commerce --> Order[\"Order and fulfillment\"]\n  Entries[\"Selected product codes\"] --> DomainCore[\"Domain composition policy\"]\n  DomainCore --> Physical[\"Physical order partition\"]\n```\n\n## Contract\n\nDomain modules can add schemas, validation services, search enrichment, indexes, and industry policies. They should reference shared Commerce objects using stable codes and documented relation fields. They should not copy shared Commerce services or redefine generic product lifecycle rules unless they declare a versioned extension contract.\n\n```js\nconst request = {\n  tenant: 'shop', correlationId: 'cart-review-1', idempotencyKey: 'checkout-1',\n  entries: [{ domain: 'apparel', productCode: 'dress' }]\n};\n```\n\n## Customization and extension guidance\n\nDevelopers can add an industry module by starting with domain policy, specialized schemas, import records, search enrichment, validation tests, and browser evidence. Business users should see industry-specific workbenches in Axis only after the backend module exposes capability metadata. Operators should see whether a domain accelerator is installed, active, indexed, and compatible with the selected Commerce release.\n\n## Operating rules\n\nEach accelerator release identifies its shared Commerce dependencies, sample-data owner and supported projections. For Apparel, review the selected customer pack and its product and variant codes. After import, read the published product through the customer channel and compare the available sizes and colours with the active Apparel records. The operator needs separate evidence for module activation, successful data import and the current projection.\n\nDecision makers should treat accelerators as governed shortcuts, not forks of the platform. The value is reduced project setup time with retained upgrade discipline, source traceability, and consistent production operations.\n\n## Common mistakes\n\n- Copying Commerce product or checkout logic into an accelerator.\n- Treating a search enrichment module as catalogue authority.\n- Adding industry data without import and projection tests.\n- Hiding accelerator readiness behind generic setup messages.\n- Forgetting browser proof for Agora or the relevant storefront.\n\n## Verification\n\nRun the composition and Apparel projection contracts, then exercise product publication and checkout in the selected environment. Confirm that the published variant code can be selected, that the product price and inventory come from the appropriate owners, and that checkout carries the same product identifiers into fulfillment. Record which steps were checked locally and which reached the deployed services.\n\n## Reusable domain composition and actual scope\n\nDomain Commerce Core owns a pure policy for grouping physical product entries. It returns the product codes in the order submitted and carries the caller’s correlation and idempotency values. An accepted grouping is the input to subsequent Commerce operations. Checkout still validates the customer and prices, Inventory handles stock, and the order owner persists the transaction.\n\nvalidateMoney requires a three-uppercase-letter currency and a safe nonnegative integer minorUnits. This is an exact-value shape check rather than currency conversion, price calculation, tax determination or proof that the value matches an approved offer. Consumers retain their canonical pricing authority and currency-scale policy. A zero amount is structurally permitted by this helper, so an application that requires a positive purchase amount must use its owning commercial validation rather than claiming the generic helper rejects zero.\n\n```mermaid\nflowchart LR\n  Entries[Selected product entries] --> Context[Tenant and request context]\n  Context --> Policy[Domain composition policy]\n  Policy --> Physical[Physical order partition]\n  Physical --> Commerce[Order and fulfillment operations]\n```\n\n## Recurring charges compatibility and partitioning\n\nvalidateRecurringCharge applies the money shape and requires a positive safe-integer intervalCount with cycle DAY, WEEK, MONTH or YEAR. It does not compute bill dates, prorate periods, schedule collection or establish a subscription billing ledger. Business users should approve those policies through the owning subscription and billing behavior. A one-month charge object is not proof that a provider will collect it monthly or that the customer consented to recurring payments.\n\nThe compose operation requires tenant, correlationId and idempotencyKey. Missing context raises DOMAIN_COMMERCE_CONTEXT_REQUIRED. The caller supplies product entries in the desired order. The policy reads their productCode fields and preserves that order in one PHYSICAL_ORDER partition. A caller must perform its own authenticated Product lookup and use the returned publication, price and stock evidence before accepting a purchase.\n\nThe result uses the SINGLE_DOMAIN policy. An empty entry list yields an empty partitions array. A nonempty list yields one partition. A caller that accepts checkout only for nonempty carts can reject the empty result at its own validation boundary. Operators investigating a missing order can use the correlation identifier to connect the composition step with the downstream Commerce command and its outcome.\n\nConsider a cart with dress and shirt entries in that order. A successful call returns one PHYSICAL_ORDER containing dress followed by shirt, along with the caller’s correlation identifier and idempotency key. No quantity, price, stock reservation or payment reference appears in that partition. Two entries with the same product code also yield two entries in the result because compose maps every input entry in sequence. The cart owner decides how to represent multiple quantities. The order owner handles retries and records the transaction. An integration test can check both boundaries by inspecting the grouping first and the persisted order separately.\n\n| Input or result | Policy meaning | Not established |\n| --- | --- | --- |\n| Safe integer minorUnits | Exact money shape accepted | Approved price or currency conversion |\n| Valid recurring interval | Supported schedule vocabulary | Billing execution or customer consent |\n| Nonempty entries | One physical group in submitted order | Order persistence or stock reservation |\n| Empty entries accepted | No partitions produced | Valid customer checkout |\n\n## Worked accelerator journey and extension\n\nFor an Apparel order, begin with a published dress and its selected variant. The customer sees a size and colour supplied by Apparel. The checkout caller resolves its trusted tenant and obtains current commercial terms, adds the original product code to the entries, then passes the proposed physical group to the existing Commerce order path. Check the owner’s order receipt and fulfillment state before confirming the order to the buyer.\n\nThe required idempotency key is context validation here. The pure policy does not persist the key, enforce uniqueness, compare retry payloads or lock concurrent requests. Actual replay safety belongs to the command and persistence owners. Likewise, a correlation identifier links diagnostic evidence but grants no authorization. Partners should extend their project module for local bundle choices and provider integrations, while reusable semantics remain in the implementing framework capability. Do not put offer data in the functional accelerator group or copy shared pricing and stock rules into domain policy.\n\nSearch enrichment uses the existing Product publication seam. The Apparel contribution reads active style and variant rows in the requesting tenant and returns customer-visible options. The focused enrichment contract supplies a dress with a small red variant and checks the projected size. A customer frontend reads the published options; an administrator investigating missing sizes can compare the active source rows with the published projection.\n\nFor a missing size on a published dress, compare the product code and tenant on the active style and variant records. The Apparel enrichment service first looks for a single active style for that product. A missing style produces an empty contribution. With a style present, the service reads the active variant profiles and projects their options. The retained contract supplies the same tenant and actor to both readers and checks size S on the result. An operator can therefore distinguish an absent style from a missing variant before deciding which record to correct and republish.\n\n## Verification and acceptance boundary\n\nRun domainCommerceCoreContract and domainSearchEnrichmentContract. Verify the grouping of two physical product codes and the rejection of missing tenant or request context. Check the resulting Apparel options with tenant-scoped source records. Then exercise authentication, current price and inventory validation, durable order creation and fulfillment through their own entry points. The pure composition result is useful evidence of grouping, while a completed sale requires the order receipt.\n\nFor acceptance, record the selected modules and configuration, input product and variant codes, caller scope, correlation identifier and resulting order receipt. If the order operation times out, inspect the existing transaction by its idempotency key before retrying. The order and payment owners provide their own reconciliation controls. A storefront screenshot can document what the buyer saw, while the operator uses backend receipts to determine the outcome.\n",
      "previous": {
        "title": "Fulfillment Core Source Map",
        "route": "/docs/framework/commerce-fulfillment-core-source-map"
      },
      "next": {
        "title": "Tooling Runtime Contracts",
        "route": "/docs/framework/foundation-tooling-runtime-contracts"
      },
      "source": {
        "repository": "nodics.ai",
        "functionalModule": "nodics.accelerators",
        "technicalModule": "domainCommerceCore",
        "owner": "domainCommerceCore",
        "sourcePath": "data/docs-v001/records/documentation/domainCommerceCoreDocumentationRelease002ComponentData.js",
        "path": "data/docs-v001/records/documentation/domainCommerceCoreDocumentationRelease002ComponentData.js",
        "wordCount": 1502,
        "checksum": "88ae51d78afecfadbd8431bac00c66231554b547eacfdbd86824f25695004952"
      },
      "slug": "accelerators-domain-commerce-source-map",
      "locale": "en",
      "navigationGroup": "Agora Accelerator Family",
      "navigationGroupCode": "agora-accelerator-family",
      "navigationGroupOrder": 10,
      "navigationOrder": 30,
      "references": [
        {
          "documentId": "accelerators.agora-industry-templates",
          "owner": "nodics.docs"
        },
        {
          "documentId": "accelerators.agora-apparel-product-data-authoring",
          "owner": "apparelProduct"
        },
        {
          "documentId": "commerce.search-guide",
          "owner": "commerceSearchCore"
        },
        {
          "documentId": "commerce.data-authoring-fulfillment",
          "owner": "nodics.docs"
        }
      ],
      "sourceCoverage": [
        {
          "modulePath": ".",
          "implementationState": "IMPLEMENTED",
          "anchors": [
            "accelerators-domain-commerce-source-map-source-depth-1",
            "accelerators-domain-commerce-source-map-source-depth-2",
            "accelerators-domain-commerce-source-map-source-depth-3",
            "accelerators-domain-commerce-source-map-source-depth-4"
          ],
          "evidence": [
            "src/service/defaultDomainCommerceCorePolicyService.js",
            "test/domainCommerceCoreContract.test.js",
            "test/domainSearchEnrichmentContract.test.js"
          ]
        }
      ]
    },
    "active": true
  }
};
