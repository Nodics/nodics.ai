/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module domainCommerceCore/test/fixtures/agoraCatalogOwnerPredecessor/docs-v001/records/documentation/domainCommerceCoreDocumentationRelease002SearchMetadataData
 * @description Preserves historical documentation search entries and their reader-visible content and lifecycle metadata.
 * @owner domainCommerceCore
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Generated Nodics framework documentation search metadata. */
module.exports = {
  "record0": {
    "code": "nodicsDocsSearchnodenodicsdocsnodepageacceleratorsdomaincommercesourcemap",
    "product": "nodicsDocumentationProduct",
    "targetType": "NODE",
    "targetCode": "nodicsDocsNodePageacceleratorsDomainCommerceSourceMap",
    "title": "Domain Commerce Accelerator Source Map",
    "summary": "How Apparel enriches canonical Commerce products and how the domain composition policy groups physical order entries.",
    "searchText": "Domain Commerce Accelerator Source Map How Apparel enriches canonical Commerce products and how the domain composition policy groups physical order entries. accelerator domain-commerce apparel physical-order",
    "keywords": [
      "accelerator",
      "domain-commerce",
      "apparel",
      "physical-order"
    ],
    "facets": {
      "nodeLevel": "PAGE_LINK",
      "nodeType": "PAGE",
      "audience": [
        "business",
        "architect",
        "administrator",
        "developer",
        "operator",
        "qa",
        "ai-tool"
      ]
    },
    "managedInAxis": true,
    "axisAuthoringPermissions": [
      "documentation.search.preview"
    ],
    "workflowRequired": true,
    "workflowTriggers": [
      "SEARCH_METADATA_CHANGE"
    ],
    "locale": "en",
    "channel": "web",
    "accessPolicy": "nodicsDocsAccessPublic",
    "accessMode": "PUBLIC",
    "lifecycleState": "STAGED",
    "indexState": "INDEX_READY",
    "active": true
  },
  "record1": {
    "code": "nodicsDocsSearchpagenodicsdocsmetadataacceleratorsdomaincommercesourcemap",
    "product": "nodicsDocumentationProduct",
    "targetType": "PAGE",
    "targetCode": "nodicsDocsMetadataacceleratorsDomainCommerceSourceMap",
    "title": "Domain Commerce Accelerator Source Map",
    "summary": "How Apparel enriches canonical Commerce products and how the domain composition policy groups physical order entries.",
    "searchText": "Domain Commerce Accelerator Source Map How Apparel enriches canonical Commerce products and how the domain composition policy groups physical order entries. # Domain Commerce Accelerator Source Map\n\nDomain accelerators extend the shared Commerce foundation with industry-specific product rules and projections. Agora Apparel adds size systems, colour options and style records to the published Product. Commerce continues to own the catalogue identity, prices, stock, orders and fulfillment. For a beginner, the simplest way to follow the separation is to trace a dress from its product code to its selectable sizes and then inspect that same product code on the resulting order.\n\n## Business problem\n\nA buyer selecting a dress needs to know which sizes and colours belong to that style. The catalogue team needs a single place to maintain that information, and the fulfillment team needs the original Commerce product and variant identifiers. Apparel supplies the product details. Commerce owns the purchase and stock records. A partner can therefore change the way sizes are presented without rebuilding checkout or introducing a second inventory record.\n\n## Source map\n\n| Area | Source location |\n| --- | --- |\n| Accelerator group | `../../package.json` |\n| Domain commerce core | `.` |\n| Apparel product | `../apparel/modules/apparelProduct` |\n| Agora Apparel authoring | Canonical guide `accelerators.agora-apparel-product-data-authoring` |\n| Commerce data authoring | Canonical guide `commerce.data-authoring-fulfillment` |\n\n## Layering model\n\n```mermaid\nflowchart TD\n  Commerce[\"Commerce\"] --> Apparel[\"Apparel Product\"]\n  Apparel --> Projection[\"Published product options\"]\n  Commerce --> Order[\"Order and fulfillment\"]\n  Entries[\"Selected product codes\"] --> DomainCore[\"Domain composition policy\"]\n  DomainCore --> Physical[\"Physical order partition\"]\n```\n\n## Contract\n\nDomain modules can add schemas, validation services, search enrichment, indexes, and industry policies. They should reference shared Commerce objects using stable codes and documented relation fields. They should not copy shared Commerce services or redefine generic product lifecycle rules unless they declare a versioned extension contract.\n\n```js\nconst request = {\n  tenant: 'shop', correlationId: 'cart-review-1', idempotencyKey: 'checkout-1',\n  entries: [{ domain: 'apparel', productCode: 'dress' }]\n};\n```\n\n## Customization and extension guidance\n\nDevelopers can add an industry module by starting with domain policy, specialized schemas, import records, search enrichment, validation tests, and browser evidence. Business users should see industry-specific workbenches in Axis only after the backend module exposes capability metadata. Operators should see whether a domain accelerator is installed, active, indexed, and compatible with the selected Commerce release.\n\n## Operating rules\n\nEach accelerator release identifies its shared Commerce dependencies, sample-data owner and supported projections. For Apparel, review the selected customer pack and its product and variant codes. After import, read the published product through the customer channel and compare the available sizes and colours with the active Apparel records. The operator needs separate evidence for module activation, successful data import and the current projection.\n\nDecision makers should treat accelerators as governed shortcuts, not forks of the platform. The value is reduced project setup time with retained upgrade discipline, source traceability, and consistent production operations.\n\n## Common mistakes\n\n- Copying Commerce product or checkout logic into an accelerator.\n- Treating a search enrichment module as catalogue authority.\n- Adding industry data without import and projection tests.\n- Hiding accelerator readiness behind generic setup messages.\n- Forgetting browser proof for Agora or the relevant storefront.\n\n## Verification\n\nRun the composition and Apparel projection contracts, then exercise product publication and checkout in the selected environment. Confirm that the published variant code can be selected, that the product price and inventory come from the appropriate owners, and that checkout carries the same product identifiers into fulfillment. Record which steps were checked locally and which reached the deployed services.\n\n## Reusable domain composition and actual scope\n\nDomain Commerce Core owns a pure policy for grouping physical product entries. It returns the product codes in the order submitted and carries the caller’s correlation and idempotency values. An accepted grouping is the input to subsequent Commerce operations. Checkout still validates the customer and prices, Inventory handles stock, and the order owner persists the transaction.\n\nvalidateMoney requires a three-uppercase-letter currency and a safe nonnegative integer minorUnits. This is an exact-value shape check rather than currency conversion, price calculation, tax determination or proof that the value matches an approved offer. Consumers retain their canonical pricing authority and currency-scale policy. A zero amount is structurally permitted by this helper, so an application that requires a positive purchase amount must use its owning commercial validation rather than claiming the generic helper rejects zero.\n\n```mermaid\nflowchart LR\n  Entries[Selected product entries] --> Context[Tenant and request context]\n  Context --> Policy[Domain composition policy]\n  Policy --> Physical[Physical order partition]\n  Physical --> Commerce[Order and fulfillment operations]\n```\n\n## Recurring charges compatibility and partitioning\n\nvalidateRecurringCharge applies the money shape and requires a positive safe-integer intervalCount with cycle DAY, WEEK, MONTH or YEAR. It does not compute bill dates, prorate periods, schedule collection or establish a subscription billing ledger. Business users should approve those policies through the owning subscription and billing behavior. A one-month charge object is not proof that a provider will collect it monthly or that the customer consented to recurring payments.\n\nThe compose operation requires tenant, correlationId and idempotencyKey. Missing context raises DOMAIN_COMMERCE_CONTEXT_REQUIRED. The caller supplies product entries in the desired order. The policy reads their productCode fields and preserves that order in one PHYSICAL_ORDER partition. A caller must perform its own authenticated Product lookup and use the returned publication, price and stock evidence before accepting a purchase.\n\nThe result uses the SINGLE_DOMAIN policy. An empty entry list yields an empty partitions array. A nonempty list yields one partition. A caller that accepts checkout only for nonempty carts can reject the empty result at its own validation boundary. Operators investigating a missing order can use the correlation identifier to connect the composition step with the downstream Commerce command and its outcome.\n\nConsider a cart with dress and shirt entries in that order. A successful call returns one PHYSICAL_ORDER containing dress followed by shirt, along with the caller’s correlation identifier and idempotency key. No quantity, price, stock reservation or payment reference appears in that partition. Two entries with the same product code also yield two entries in the result because compose maps every input entry in sequence. The cart owner decides how to represent multiple quantities. The order owner handles retries and records the transaction. An integration test can check both boundaries by inspecting the grouping first and the persisted order separately.\n\n| Input or result | Policy meaning | Not established |\n| --- | --- | --- |\n| Safe integer minorUnits | Exact money shape accepted | Approved price or currency conversion |\n| Valid recurring interval | Supported schedule vocabulary | Billing execution or customer consent |\n| Nonempty entries | One physical group in submitted order | Order persistence or stock reservation |\n| Empty entries accepted | No partitions produced | Valid customer checkout |\n\n## Worked accelerator journey and extension\n\nFor an Apparel order, begin with a published dress and its selected variant. The customer sees a size and colour supplied by Apparel. The checkout caller resolves its trusted tenant and obtains current commercial terms, adds the original product code to the entries, then passes the proposed physical group to the existing Commerce order path. Check the owner’s order receipt and fulfillment state before confirming the order to the buyer.\n\nThe required idempotency key is context validation here. The pure policy does not persist the key, enforce uniqueness, compare retry payloads or lock concurrent requests. Actual replay safety belongs to the command and persistence owners. Likewise, a correlation identifier links diagnostic evidence but grants no authorization. Partners should extend their project module for local bundle choices and provider integrations, while reusable semantics remain in the implementing framework capability. Do not put offer data in the functional accelerator group or copy shared pricing and stock rules into domain policy.\n\nSearch enrichment uses the existing Product publication seam. The Apparel contribution reads active style and variant rows in the requesting tenant and returns customer-visible options. The focused enrichment contract supplies a dress with a small red variant and checks the projected size. A customer frontend reads the published options; an administrator investigating missing sizes can compare the active source rows with the published projection.\n\nFor a missing size on a published dress, compare the product code and tenant on the active style and variant records. The Apparel enrichment service first looks for a single active style for that product. A missing style produces an empty contribution. With a style present, the service reads the active variant profiles and projects their options. The retained contract supplies the same tenant and actor to both readers and checks size S on the result. An operator can therefore distinguish an absent style from a missing variant before deciding which record to correct and republish.\n\n## Verification and acceptance boundary\n\nRun domainCommerceCoreContract and domainSearchEnrichmentContract. Verify the grouping of two physical product codes and the rejection of missing tenant or request context. Check the resulting Apparel options with tenant-scoped source records. Then exercise authentication, current price and inventory validation, durable order creation and fulfillment through their own entry points. The pure composition result is useful evidence of grouping, while a completed sale requires the order receipt.\n\nFor acceptance, record the selected modules and configuration, input product and variant codes, caller scope, correlation identifier and resulting order receipt. If the order operation times out, inspect the existing transaction by its idempotency key before retrying. The order and payment owners provide their own reconciliation controls. A storefront screenshot can document what the buyer saw, while the operator uses backend receipts to determine the outcome.\n",
    "keywords": [
      "accelerator",
      "domain-commerce",
      "apparel",
      "physical-order"
    ],
    "facets": {
      "section": "accelerators-and-industry-solution-templates",
      "group": "accelerators-and-industry-solution-templates",
      "navigationDepth": 2,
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
      "maturityState": "operational"
    },
    "managedInAxis": true,
    "axisAuthoringPermissions": [
      "documentation.search.preview"
    ],
    "workflowRequired": true,
    "workflowTriggers": [
      "SEARCH_METADATA_CHANGE"
    ],
    "locale": "en",
    "channel": "web",
    "accessPolicy": "nodicsDocsAccessPublic",
    "accessMode": "PUBLIC",
    "lifecycleState": "STAGED",
    "indexState": "INDEX_READY",
    "active": true
  }
};
