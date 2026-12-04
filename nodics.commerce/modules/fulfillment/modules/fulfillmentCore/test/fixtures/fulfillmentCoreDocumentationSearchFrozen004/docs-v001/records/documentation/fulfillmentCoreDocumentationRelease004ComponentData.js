/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module fulfillmentCore/test/fixtures/fulfillmentCoreDocumentationSearchFrozen004/docs-v001/records/documentation/fulfillmentCoreDocumentationRelease004ComponentData
 * @description Retains article components, ordered content blocks and their source references for historical publication comparisons.
 * @owner fulfillmentCore
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Canonical module-owned documentation CMS component records. */
module.exports = {
  "record0": {
    "code": "nodicsDocsComponentfulfillmentShippingManagement",
    "typeCode": "nodicsDocumentationArticleComponentType",
    "renderer": "documentation.component.article",
    "accessMode": "PUBLIC",
    "properties": {
      "code": "fulfillment.shipping-management",
      "title": "Shipping and Fulfillment Management",
      "route": "/docs/framework/fulfillment-shipping-management",
      "section": "shipping-and-fulfillment",
      "sectionTitle": "Shipping and Fulfillment",
      "group": "shipping-and-fulfillment",
      "groupTitle": "Shipping and Fulfillment",
      "parentId": "shipping-and-fulfillment",
      "hierarchyPath": [
        "Shipping and Fulfillment",
        "Shipping and Fulfillment Management"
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
      "summary": "Shipping methods, fulfillment policy, consignments, warehouse handoff, shipment tracking, and provider integration boundaries.",
      "visibility": "public",
      "accessMode": "PUBLIC",
      "publiclyAvailable": true,
      "requiresAuthentication": false,
      "allowedRoles": [],
      "allowedGroups": [],
      "allowedPermissions": [],
      "lifecycleState": "STAGED",
      "version": "0.0.4",
      "maturityState": "operational",
      "implementationState": "current",
      "renderingComponent": "documentation.component.article",
      "relatedPages": [
        "commerce.payment-fulfillment",
        "inventory.stock-management",
        "order.management-lifecycle",
        "commerce.cart-order",
        "security.identity-access-governance",
        "promotion.campaigns-coupon-issuance",
        "digital.purchase-delivery-reveal"
      ],
      "sourceEvidence": [
        "../../../../../nodics.docs/data/manifest.json",
        "../../../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
        ".",
        "package.json",
        "src/schemas",
        "src/service",
        "llm/contracts/physical-order-reversal.md",
        "test/physicalOrderReversalContract.test.js",
        "src/service/defaultFulfillmentItemDeliveryEvidenceService.js",
        "llm/contracts/verified-item-delivery.md",
        "test/fulfillmentItemDeliveryEvidenceContract.test.js",
        "src/service/defaultFulfillmentItemSimulationService.js",
        "config/properties.js",
        "test/fulfillmentItemSimulationContract.test.js"
      ],
      "visualRequirements": [
        "diagram",
        "configuration-table",
        "code-example",
        "troubleshooting-matrix"
      ],
      "searchKeywords": [
        "shipping-and-fulfillment",
        "shipping-and-fulfillment-flow",
        "shipping-and-fulfillment-management"
      ],
      "topicKeywords": [
        "Shipping and Fulfillment",
        "Shipping and Fulfillment Flow",
        "Shipping and Fulfillment Management"
      ],
      "headings": [
        {
          "text": "Business context",
          "anchor": "fulfillmentShippingManagement-1-business-context",
          "level": 2
        },
        {
          "text": "Journey and ownership",
          "anchor": "fulfillmentShippingManagement-2-journey-and-ownership",
          "level": 2
        },
        {
          "text": "Data and configuration detail",
          "anchor": "fulfillmentShippingManagement-3-data-and-configuration-detail",
          "level": 2
        },
        {
          "text": "Customization and extension",
          "anchor": "fulfillmentShippingManagement-4-customization-and-extension",
          "level": 2
        },
        {
          "text": "Operations and governance",
          "anchor": "fulfillmentShippingManagement-5-operations-and-governance",
          "level": 2
        },
        {
          "text": "Common mistakes",
          "anchor": "fulfillmentShippingManagement-6-common-mistakes",
          "level": 2
        },
        {
          "text": "Verification",
          "anchor": "fulfillmentShippingManagement-7-verification",
          "level": 2
        },
        {
          "text": "Current implementation coverage",
          "anchor": "fulfillmentShippingManagement-8-current-implementation-coverage",
          "level": 2
        },
        {
          "text": "Physical cancellation and return owner bridge",
          "anchor": "physical-cancellation-return-owner-bridge",
          "level": 2
        },
        {
          "text": "Package receipts, inspections and stock disposition",
          "anchor": "physical-return-receipt-inspection",
          "level": 2
        },
        {
          "text": "Physical recovery and qualification",
          "anchor": "physical-recovery-qualification",
          "level": 2
        },
        {
          "text": "ITEM benefit delivery is not a shipment status",
          "anchor": "fulfillment-item-delivery-boundary",
          "level": 2
        },
        {
          "text": "Explicit deployment-selected ITEM simulation, not delivery",
          "anchor": "fulfillment-local-item-simulation",
          "level": 2
        },
        {
          "text": "SIM: handle and nonimmutable evidence contract",
          "anchor": "fulfillment-sim-receipt-boundary",
          "level": 2
        },
        {
          "text": "Simulation rejection, recovery and safe extension",
          "anchor": "fulfillment-simulation-recovery",
          "level": 2
        }
      ],
      "blocks": [
        {
          "kind": "paragraph",
          "text": "Shipping methods, fulfillment policy, consignments, warehouse handoff, shipment tracking, and provider integration boundaries. This page is intentionally written for beginners, business users, developers, operators, architects, QA owners, and AI tools. It explains the business problem first, then the technical ownership model, then the exact customization and verification responsibilities so nobody has to guess where a change belongs."
        },
        {
          "kind": "paragraph",
          "text": "Customers judge commerce by delivery reliability. Operators need fulfillment state that is separate from order placement but linked to payment, inventory, and customer service evidence. Fulfillment owns shipment flow, consignments, exceptions, return receipts, and provider handoff. Orders remain the commercial record while Fulfillment handles physical movement."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Business context",
          "anchor": "fulfillmentShippingManagement-1-business-context"
        },
        {
          "kind": "paragraph",
          "text": "For a business user, this topic answers what decision can be made, which operational journey is supported, and what risk is reduced. The practical value is faster delivery without losing governance: teams can understand the current capability, decide whether it applies to their project, and know when Axis, Nexus, content catalog, workflow, or runtime services are involved."
        },
        {
          "kind": "paragraph",
          "text": "For beginners, the mental model is simple: the page title is the business capability, the table identifies who owns each part, and the diagram shows how a request or change flows. A reader should not need source-code knowledge to understand the journey, but the developer path is still available when customization is needed."
        },
        {
          "kind": "table",
          "headers": [
            "Business question",
            "Answer for this topic"
          ],
          "rows": [
            [
              "What problem does it solve?",
              "Customers judge commerce by delivery reliability. Operators need fulfillment state that is separate from order placement but linked to payment, inventory, and customer service evidence."
            ],
            [
              "Who uses it?",
              "Business users, administrators, developers, operators, QA owners, implementation partners, and AI-assisted delivery tools."
            ],
            [
              "What changes can it support?",
              "Fulfillment owns shipment flow, consignments, exceptions, return receipts, and provider handoff. Orders remain the commercial record while Fulfillment handles physical movement."
            ],
            [
              "What must be governed?",
              "Permissions, validation, source ownership, publication state, runtime impact, audit evidence, and rollback boundaries."
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Journey and ownership",
          "anchor": "fulfillmentShippingManagement-2-journey-and-ownership"
        },
        {
          "kind": "paragraph",
          "text": "Fulfillment owns shipping execution and logistics evidence. Inventory owns stock, Order owns commercial lifecycle, and Payment owns financial capture or refund state. This keeps the reader-facing name friendly while preserving exact source ownership for developers and AI tools. Axis may render management screens or authenticated documentation, Nexus may render public Online content, and the backend content catalog remains authoritative for navigation, pages, access policies, and publication state."
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart LR\n  Reader[\"Business or developer request\"] --> Axis[\"Axis or Nexus view\"]\n  Axis --> Backend[\"Owning backend capability\"]\n  Backend --> Catalog[\"Content/catalog/schema/config records\"]\n  Catalog --> Runtime[\"Runtime behavior or published page\"]\n  Runtime --> Evidence[\"Audit, validation, and support evidence\"]"
        },
        {
          "kind": "table",
          "headers": [
            "Responsibility",
            "Owner",
            "Notes"
          ],
          "rows": [
            [
              "Business capability name",
              "Shipping and Fulfillment",
              "Used in navigation and dashboards so readers are not exposed to raw module names first."
            ],
            [
              "Source owner",
              "nodics.commerce",
              "Carries exact implementation, documentation, and validation evidence."
            ],
            [
              "Technical module",
              "fulfillment",
              "Holds the relevant schema, service, router, data, or contract detail where applicable."
            ],
            [
              "Axis experience",
              "Backend-declared workspace",
              "Axis renders metadata and actions but does not become the authority."
            ],
            [
              "Public experience",
              "Online content delivery",
              "Nexus renders only records approved for public access."
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Data and configuration detail",
          "anchor": "fulfillmentShippingManagement-3-data-and-configuration-detail"
        },
        {
          "kind": "paragraph",
          "text": "Every topic must explain the data that changes behavior. Some topics are schema-driven, some are configuration-driven, some are publishable content, and some are operational records. The documentation must say which category applies before showing code. That keeps production operators and developers aligned on whether a change needs publication, restart, event propagation, approval, or only a project-layer override."
        },
        {
          "kind": "table",
          "headers": [
            "Detail area",
            "What to document",
            "Verification signal"
          ],
          "rows": [
            [
              "Model or record",
              "Type code, catalog, tenant, enterprise, state, owner, and lifecycle.",
              "Schema contract or generated model test."
            ],
            [
              "Configuration key",
              "Default value, override location, environment scope, and runtime impact.",
              "Config validation and runtime refresh evidence."
            ],
            [
              "API or event",
              "Route/event name, payload boundary, permission, idempotency, and failure mode.",
              "Route, service, event, and authorization tests."
            ],
            [
              "Publication and access",
              "Staged/Online state, access mode, roles, groups, and permissions.",
              "Content-pack validation and access-policy test."
            ]
          ]
        },
        {
          "kind": "code",
          "language": "js",
          "text": "shipment: { order: \"order-100\", warehouse: \"main\", carrier: \"provider\", trackingPolicy: \"customerVisible\" }"
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Customization and extension",
          "anchor": "fulfillmentShippingManagement-4-customization-and-extension"
        },
        {
          "kind": "paragraph",
          "text": "Developers should customize from the project layer first. A customer project may add properties, services, validators, pipelines, renderers, data packs, or provider configuration when the extension respects the owning capability. Business users may update governed records in Axis when the record is designed for administration. Framework source changes are reserved for improving the reusable product capability itself."
        },
        {
          "kind": "table",
          "headers": [
            "Customization type",
            "Recommended path",
            "Avoid"
          ],
          "rows": [
            [
              "Business label, navigation, or content area",
              "Axis-managed content catalog item with publication workflow.",
              "Hardcoding labels or page trees in the frontend."
            ],
            [
              "Runtime setting",
              "Module configuration with validation and governed runtime propagation.",
              "Editing node-local files on each server by hand."
            ],
            [
              "Domain behavior",
              "Extension service, validator, pipeline step, or provider adapter.",
              "Forking the standard module for customer-only logic."
            ],
            [
              "Public visibility",
              "Access policy with public/authenticated/role-based state.",
              "Exposing internal or draft pages through Nexus."
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Operations and governance",
          "anchor": "fulfillmentShippingManagement-5-operations-and-governance"
        },
        {
          "kind": "paragraph",
          "text": "Operators need production-safe evidence, not only implementation notes. Each page must call out logging, tracing, permission checks, event propagation, data import/export, publication status, rollback behavior, and troubleshooting. If a capability affects multiple nodes, the documentation must explain how changes reach every node and how a partial failure is detected."
        },
        {
          "kind": "table",
          "headers": [
            "Operational concern",
            "Required documentation detail"
          ],
          "rows": [
            [
              "Security",
              "Authentication mode, permission code, role/group, tenant and enterprise isolation."
            ],
            [
              "Audit",
              "Actor, timestamp, source record, checksum, approval, route/event, and result."
            ],
            [
              "Resilience",
              "Retry, idempotency, compensation, fallback, cache invalidation, and rollback."
            ],
            [
              "Observability",
              "Logs, metrics, dashboard cards, health checks, and support evidence."
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Common mistakes",
          "anchor": "fulfillmentShippingManagement-6-common-mistakes"
        },
        {
          "kind": "unordered-list",
          "items": [
            "Treating a friendly navigation label as the technical source owner.",
            "Writing only developer details and skipping the business decision that the page supports.",
            "Updating Axis or Nexus code when the content catalog, schema, or backend capability should own the change.",
            "Forgetting access rules for public, authenticated, role-based, group-based, or permission-based pages.",
            "Skipping diagrams, comparison tables, source maps, or troubleshooting matrices because the topic feels obvious.",
            "Changing runtime behavior without explaining production impact, cluster propagation, and rollback.",
            "Leaving CMS documentation without source evidence, validation commands, and maturity state."
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Verification",
          "anchor": "fulfillmentShippingManagement-7-verification"
        },
        {
          "kind": "paragraph",
          "text": "Verification starts with the document itself: it must include business context, technical ownership, a visual flow, data or configuration tables, customization guidance, common mistakes, and validation evidence. Developers and AI tools maintain the page directly as backend-owned CMS data and validate its declared checksums, lifecycle, navigation, access policy, publication state, and search metadata. No separate Markdown authoring source or prose generator is required."
        },
        {
          "kind": "paragraph",
          "text": "For implementation verification, run the owning module tests and any Axis or Nexus renderer tests that consume the page. Operators should confirm that production-like runtime behavior matches the documentation: permissions reject unauthorized access, Online pages do not expose Staged data, runtime changes propagate through governed events, and troubleshooting evidence is available without exposing secrets."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Current implementation coverage",
          "anchor": "fulfillmentShippingManagement-8-current-implementation-coverage"
        },
        {
          "kind": "paragraph",
          "text": "Shipping and fulfillment cover the operational path after an order can be fulfilled: consignments, shipments, carrier execution, warehouse tasks, tracking events, fulfillment exceptions, returns, return receipts, and return inspections. Payment and checkout do not own this operational state. They provide input evidence; fulfillment owns shipping progress, carrier interaction, operational exceptions, and return execution."
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart LR\n  Order[\"Order ready for fulfillment\"] --> Consignment[\"Consignment\"]\n  Consignment --> Shipment[\"Shipment\"]\n  Shipment --> Carrier[\"Carrier adapter\"]\n  Shipment --> Tracking[\"Tracking event\"]\n  Shipment --> Exception[\"Fulfillment exception\"]\n  Shipment --> Return[\"Fulfillment return\"]\n  Return --> Receipt[\"Return receipt\"]\n  Receipt --> Inspection[\"Return inspection\"]"
        },
        {
          "kind": "table",
          "headers": [
            "Capability",
            "Source records",
            "What Axis should expose"
          ],
          "rows": [
            [
              "Consignment",
              "Consignment and shipment assignment.",
              "Which order entries are grouped for shipping."
            ],
            [
              "Shipment",
              "Shipment state, carrier, tracking, and handoff.",
              "Current status, provider reference, and delay/exception evidence."
            ],
            [
              "Warehouse task",
              "Operational pick, pack, or transfer work.",
              "Work queue, owner, state, and blocked reason."
            ],
            [
              "Fulfillment exception",
              "Business-operational failure record.",
              "Cause, next action, retry/repair owner, and customer impact."
            ],
            [
              "Return execution",
              "FulfillmentReturn, ReturnReceipt, ReturnInspection.",
              "Receipt, inspection outcome, restock decision, and refund dependency."
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "Developers customize fulfillment through lifecycle services, carrier adapters, operation services, schemas, and backoffice capability metadata. A carrier integration must document request/response shape, idempotency, timeout, retry, callback validation, redaction, and sandbox/live evidence. A warehouse customization must document ownership, tenant, location, stock impact, and recovery behavior."
        },
        {
          "kind": "paragraph",
          "text": "Implementation evidence comes from fulfillment customer policy tests, integration readiness tests, return execution tests, generated schemas for Consignment, Shipment, FulfillmentException, TrackingEvent, WarehouseTask, FulfillmentReturn, ReturnReceipt, and ReturnInspection, plus payment refund execution tests where money movement depends on return evidence. The owner-linked physical bridge below is validated through connected source tests; native database, actual warehouse, external carrier and external financial-provider evidence remain separate qualifications."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Physical cancellation and return owner bridge",
          "anchor": "physical-cancellation-return-owner-bridge"
        },
        {
          "kind": "paragraph",
          "text": "A cancellation prevents an already purchased physical order from leaving the warehouse. A return handles goods that really left it. Neither means editing an order status or increasing a stock balance manually. DefaultPhysicalOrderReversalService connects the existing reviewed Order refund path to the original Fulfillment and Inventory evidence. Order retains the customer case, full-refund approval and recovery checkpoints; Fulfillment retains physical events; Inventory commits stock; Payment alone refunds the original capture. Profile remains the authority for current employee scope. Axis and other clients submit reviewed commands, not replacement authority."
        },
        {
          "kind": "table",
          "headers": [
            "Business Case",
            "Required Original Evidence",
            "Supported Outcome",
            "Refusal Boundary"
          ],
          "rows": [
            [
              "Pre-dispatch CANCELLATION",
              "Captured original Order, its READY consignment, every exact ACTIVE Inventory hold and reserve movement",
              "Lock consignment, release original holds once, refund original capture, finalize CANCELLED",
              "A dispatch-owned or shipped consignment cannot use cancellation release"
            ],
            [
              "Post-dispatch RETURN",
              "Owner-issued SHIPPED record, consumed original holds, full package receipts and every accepted inspection",
              "Lock original return, settle inspected stock once, refund original capture, finalize RETURNED",
              "Missing quantities, uninspected packages or rejected inspection block stock settlement and Payment"
            ],
            [
              "Mixed or partial Order",
              "Digital and physical entries, partial commercial refund or split consignments",
              "Requires an independently qualified extension",
              "The full-physical-order bridge does not infer partial financial or mixed-owner authority"
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "Checkout already persists a READY Consignment after capture. The bridge loads that actual retained record and matches every original Order entry to the exact reservation codes in Order evidence, including SKU, warehouse, balance and quantity. A missing shipment does not prove that cancellation is safe; the consignment must be READY and unowned by dispatch. Legacy reservation-only rows without acquisition balance and movement proof are not stock authority. Changing a request body to contain an owner, warehouse, amount or approved flag does not repair missing evidence."
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart TD\n  Purchase[Captured physical Order and original READY Consignment] --> Review[Customer CANCELLATION or RETURN review]\n  Review --> Scope[Current Profile employee review and physical scope]\n  Scope --> Plan[Fresh original capture and exact owner preview]\n  Plan --> Approval[Persist reviewed approval and Order refund lock]\n  Approval --> Kind{Original physical event}\n  Kind -->|Before dispatch| CancelLock[CAS CANCELLATION_PENDING]\n  CancelLock --> Release[Inventory atomic original hold RELEASE]\n  Kind -->|Actually shipped| ReturnLock[CAS RETURN_PENDING and return intent]\n  ReturnLock --> Receipts[Receive full shipped quantity and inspect every package]\n  Receipts --> ReturnStock[Inventory atomic original receipt dispositions]\n  Release --> Payment[Payment original-capture refund]\n  ReturnStock --> Payment\n  Payment --> Confirm{Confirmed original refund}\n  Confirm -->|Yes| Complete[Physical CANCELLED or RETURNED and Order REFUNDED]\n  Confirm -->|No or unknown| Recovery[Retain original checkpoints for reconciliation]"
        },
        {
          "kind": "paragraph",
          "text": "Checkout saves the original owner-bound Cart Store in order.evidence.storeCode. For first use, Order checks its adopted dispute or refund policy for the authenticated tenant, Enterprise, operation and that exact Store. Fulfillment verifies the retained Order record and its physical-operation admission. A caller-supplied Store or order-code prefix cannot establish a different origin. The signed employee still needs the relevant permission and current Profile scope. A missing approval holds a first use. Revocation blocks new operations, while an already recorded dispatch or reviewed reversal continues only where the owner can reproduce the original evidence. Deployments with an explicit older selection can still use its supported admission path; a new partner can adopt the exact Store policy through the owner. The Store supplies commercial shipping and return methods separately."
        },
        {
          "kind": "table",
          "headers": [
            "API Within Owning Module Prefix",
            "Actor And Key",
            "Reviewed Body",
            "Meaning"
          ],
          "rows": [
            [
              "Order POST /orders/:code/disputes",
              "Original customer; stable customer request key",
              "confirmed:true, requestedResolution:CANCELLATION or RETURN, comment of 10-2000 characters",
              "Submit one manual review case, not a physical or financial effect"
            ],
            [
              "Order POST /disputes/:code/refund-preview",
              "Currently scoped employee",
              "No caller amount, capture or provider authority",
              "Obtain a fresh original-owner preview token"
            ],
            [
              "Order POST /disputes/:code/refund",
              "Scoped reviewer with commerce.refund.execute; stable original refund command key",
              "confirmed:true, expectedRevision, reason, previewToken",
              "Persist full approval and execute/resume owners in order"
            ],
            [
              "Fulfillment POST /physical/orders/:code/dispatch",
              "Scoped employee with commerce.fulfillment.return; stable dispatch command key",
              "confirmed:true, reason, handoverReference",
              "Attest an actual warehouse handover and issue shipment only after original Inventory SHIP proof"
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "Dispatch is deliberately a manual operational path. The operator must actually hand over the goods and retain the real handover reference. The service stores MANUAL_ATTESTATION, signed reviewer, reason, exact original lines and command in a DISPATCH_PENDING consignment lock. Inventory then atomically consumes the original holds, lowering reserved and onHand without lowering available twice. Only confirmed stock proof permits the final owner-issued SHIPPED record. Dispatch and cancellation use the same consignment revision: a dispatch lock excludes cancellation, and a reversal lock excludes dispatch. This does not call or qualify a live carrier, verify a tracking callback, or turn the existing offline carrier simulator into a real shipment integration."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Package receipts, inspections and stock disposition",
          "anchor": "physical-return-receipt-inspection"
        },
        {
          "kind": "paragraph",
          "text": "A RETURN may be reviewed before the goods arrive. The first approved refund attempt creates the return intent and locks the consignment, then remains RECONCILIATION_REQUIRED until all actual packages are received and inspected. No stock settlement or Payment is allowed during this wait. Each package command uses its own stable key while retaining the original review case. After logistics completes, retry the original refund case with its original approval command and reason. A new customer case or financial key is not a recovery mechanism."
        },
        {
          "kind": "table",
          "headers": [
            "Fulfillment POST Path",
            "Required Additional Fields",
            "Retained Authority",
            "Not Allowed"
          ],
          "rows": [
            [
              "/physical/reviews/:code/receipt",
              "confirmed:true, reason, receiptReference, lines:[{reservationCode,quantity}]",
              "Original reviewed RETURN, its owner-issued shipment, signed employee and exact remaining shipped quantity",
              "Foreign holds, duplicate package references, zero/negative/noncanonical quantities or cumulative over-receipt"
            ],
            [
              "/physical/reviews/:code/inspection",
              "confirmed:true, reason, receiptCode returned by the owner, disposition",
              "One exact retained package and one immutable employee-reviewed inspection",
              "Invented receipt codes, changed disposition replay, caller refundEligible or direct balance changes"
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "Several packages can cover one shipped line, and one package can contain several original lines. Cumulative received quantity must never exceed the original shipment and must equal it before this full-order refund settles. Receipts serialize on the consignment CAS revision, including concurrently received packages. The same physical package reference cannot be received twice under different keys. Every package needs its own accepted inspection; a complete receipt total without inspection is still pending. Quantities are exact decimal strings, normalized and checked by the Inventory owner, not rounded browser totals."
        },
        {
          "kind": "table",
          "headers": [
            "Owner Event",
            "reserved",
            "available",
            "onHand",
            "Movement And Eligibility"
          ],
          "rows": [
            [
              "Pre-dispatch cancellation of quantity q",
              "Subtract q",
              "Add q",
              "Unchanged",
              "Original ACTIVE hold becomes RELEASED; one reviewed RELEASE movement"
            ],
            [
              "Actual manual dispatch of quantity q",
              "Subtract q",
              "Unchanged",
              "Subtract q",
              "Original hold becomes CONSUMED; one owner-bound SHIP movement"
            ],
            [
              "Accepted RESTOCK of quantity q",
              "Unchanged",
              "Add q",
              "Add q",
              "Genuine RETURN movement bound to receipt/inspection; original returnedQuantity advances"
            ],
            [
              "Accepted SCRAP of quantity q",
              "Unchanged",
              "Unchanged",
              "Unchanged",
              "Genuine RETURN disposal evidence; returned goods are not made saleable"
            ],
            [
              "REJECT_RETURN",
              "Unchanged",
              "Unchanged",
              "Unchanged",
              "Inspection remains rejected; stock settlement and Payment are blocked"
            ],
            [
              "REFURBISH or other disposition",
              "No inferred change",
              "No inferred change",
              "No inferred change",
              "Requires a qualified quarantine/disposition extension; never relabel as ADJUST or RECEIVE"
            ]
          ]
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart LR\n  Shipment[Original owner-issued shipment quantity] --> A[Actual package receipt A]\n  Shipment --> B[Actual package receipt B]\n  A --> IA[Immutable inspection A]\n  B --> IB[Immutable inspection B]\n  IA --> Gate{Full original quantity and all inspections accepted}\n  IB --> Gate\n  Gate -->|Missing or rejected| Wait[No stock settlement and no Payment]\n  Gate -->|Confirmed| Tx[Inventory transaction: exact balance delta, returnedQuantity and RETURN movements]\n  Tx --> Refund[Original Payment refund and final physical projection]"
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Physical recovery and qualification",
          "anchor": "physical-recovery-qualification"
        },
        {
          "kind": "paragraph",
          "text": "The five physical authority models must be installed nonversioned with unconditional unique code indexes, compare-and-set support, explicit side-effect-free transaction eligibility and disabled cache/event side effects. Generic CRUD writes are disabled; reviewing a schema does not authorize writing a shipment or inspection record. Existing installations need an owner migration or explicitly approved disposable reset. Inventory separately checks its installed balance, reservation and movement models plus exact stock-scope uniqueness. A configured flag or an in-memory test does not prove these installed contracts."
        },
        {
          "kind": "table",
          "headers": [
            "Failure Or Question",
            "Required Response",
            "Forbidden Shortcut"
          ],
          "rows": [
            [
              "Lost dispatch, receipt or stock acknowledgement",
              "Read the original command, owner status and exact movement proof; replay only that identity",
              "Create another shipment, receive again or replenish a balance to look correct"
            ],
            [
              "Payment uncertain after successful stock reversal",
              "Keep original physical/Order locks and reconciliation checkpoints; resume original Payment authority",
              "Pretend financial success or undo physical proof from a browser action"
            ],
            [
              "Employee scope revoked during recovery",
              "Refuse further effects until a currently scoped employee resumes the original reviewed case",
              "Reuse a cached employee grant or impersonate the original customer"
            ],
            [
              "One receipt rejected or one unit missing",
              "Keep the full-order refund pending for explicit operational resolution",
              "Refund a full capture from partial receipt or substitute a caller-supplied inspection"
            ],
            [
              "Partner needs split or refurbished returns",
              "Extend the owning services and qualify new quantity, quarantine, approval and recovery contracts",
              "Copy the bridge into an accelerator or invent a second stock ledger"
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "Fulfillment and Inventory use separate transactions. Their opaque database tokens never cross owner databases; the durable monotonic consignment lock coordinates the sequence instead of claiming distributed atomicity. Stock balance, original hold state and unique movements commit together inside Inventory. Shipment or final physical projection follows stock proof; Payment follows confirmed settlement; completion follows confirmed Payment. Lost acknowledgements recover from retained proof only. Unmatched revisions, foreign records and inconsistent remaining quantities stay reconciliation work. Replaying after other orders consume available stock never restores the old opening or cancellation balance."
        },
        {
          "kind": "paragraph",
          "text": "The focused physicalOrderReversalContract.test.js connects the real Order, Fulfillment and Inventory services with rollback-capable isolated generated stores. It covers full cancellation/replay, shipment-linked multi-package returns, RESTOCK/SCRAP/rejection, foreign or missing authority, installed model/index refusals, concurrent receipts and stock settlement, lost acknowledgement recovery, multi-entry rollback and later-layer customization. Operators separately qualify normal APIs and readback in the selected native deployment. Business acceptance must include actual warehouse attestations; production carrier and financial providers need their own evidence. These layers of proof are deliberately not interchangeable."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "ITEM benefit delivery is not a shipment status",
          "anchor": "fulfillment-item-delivery-boundary"
        },
        {
          "kind": "paragraph",
          "text": "A purchased ITEM coupon promises an exact bundle of goods, not a discount inferred from its title and not proof of handover. Promotion owns the retained promise and resolves the selected Fulfillment evidence owner. DefaultFulfillmentItemDeliveryEvidenceService exports only a non-mutating admission boundary: contract() reports available: false with AUTHENTICATED_ALLOCATION_RECEIPT_NOT_IMPLEMENTED, and evaluate(input) always throws ERR_FULFILLMENT_ITEM_DELIVERY_UNCONFIRMED. Authenticated Shipment allocation receipt issuance is absent. Human approval of a demo bundle or staff confirmation cannot fill this source gap."
        },
        {
          "kind": "table",
          "headers": [
            "Input or observed record",
            "What current source establishes",
            "What it cannot establish"
          ],
          "rows": [
            [
              "Exact context",
              "Own plain data fields for tenant, vendor enterprise, issuer, buyer, coupon, Product, campaign/revision, outlet, target, original merchant receipt handle and items are validated and detached",
              "Not authenticated shipment or delivered-allocation proof"
            ],
            [
              "Bounded bundle",
              "One to twenty unique sorted SKU lines, integer quantity one to one hundred each, unit EACH",
              "No partial, substituted, duplicate or missing bundle delivery is accepted"
            ],
            [
              "Manual dispatch or handover",
              "Reviewed physical dispatch and original Inventory SHIP proof",
              "Not authenticated customer ITEM bundle delivery"
            ],
            [
              "DELIVERED tracking or lifecycle field",
              "Generic tracking/status data",
              "Not immutable provider admission, contents or receipt ownership"
            ],
            [
              "ReturnReceipt and ReturnInspection",
              "Actual returned-package attestations for the reviewed physical return bridge",
              "Not original ITEM delivery proof"
            ],
            [
              "Offline sandbox, receipt-shaped JSON or readiness flag",
              "No delivery authority",
              "Cannot override available:false or qualify real ITEM redemption"
            ]
          ]
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart TD\n  Promise[Promotion retained exact ITEM promise] --> Context[Detached bounded allocation context]\n  Context --> Owner[Real delivery evaluate]\n  Owner --> Refusal[ERR_FULFILLMENT_ITEM_DELIVERY_UNCONFIRMED]\n  Refusal --> Stop[VERIFIED path refuses delivery and redemption]\n  Tracking[Generic DELIVERED tracking] -.-> Refusal\n  Manual[Staff handover or caller receipt] -.-> Refusal"
        },
        {
          "kind": "paragraph",
          "text": "For the VERIFIED path, operators retain the typed refusal and report the missing canonical delivery source. Do not retry with new receipt handles, switch the promise to a monetary benefit, manually mark stock delivered or bypass qualification. The existing physical cancellation/return bridge remains independently supported by original Shipment, receipt/inspection, Inventory, Order and Payment evidence; its success does not qualify ITEM delivery. Coupon-bound budget COMMIT is not a delivery receipt either. Read promotion.campaigns-coupon-issuance#promotion-coupon-bound-benefit-accounting and digital.purchase-delivery-reveal#digital-issuer-merchant-confirmation for those separate owners."
        },
        {
          "kind": "paragraph",
          "text": "A later-loaded implementation needs reviewed Shipment-owner authenticated provider admission and protected original allocation receipt reads before this capability can establish delivery. Framework maintainers own shared persistence/private-write changes; partners cannot manufacture an evidence object or override a proof flag. Original allocation binding, exact contents, replay across coupon/target/receipt, current revocation and return guards require owner acceptance. The canonical llm/contracts/verified-item-delivery.md defines that boundary, not an implemented provider. test/fulfillmentItemDeliveryEvidenceContract.test.js proves refusal, bounds and non-mutation only; it is not successful native delivery, installed schema or provider qualification."
        },
        {
          "kind": "heading",
          "level": 2,
          "anchor": "fulfillment-local-item-simulation",
          "text": "Explicit deployment-selected ITEM simulation, not delivery"
        },
        {
          "kind": "paragraph",
          "text": "An explicitly selected deployment simulation may deliberately select DefaultFulfillmentItemSimulationService to exercise the existing merchant journey. This is a separate evaluator, not a replacement real-delivery provider: the real evidence owner still always refuses. Simulation can complete a coupon workflow against approved disposable records, but no goods are delivered, allocated or returned and no Inventory, carrier, transport, database or physical-receipt operation occurs in the simulator. An ITEM issuance cap is not a monetary budget. Simulation does not change approved SKU quantities, create menu Products, publish campaigns or replenish coupon stock."
        },
        {
          "kind": "table",
          "headers": [
            "Selection gate",
            "Exact source requirement",
            "Meaning and refusal"
          ],
          "rows": [
            [
              "Deployment classification",
              "LOCAL, QA, STAGING and PRODUCTION classification neither admits nor denies simulation",
              "Only the canonical selected environment and explicit owner allowlist/selection govern admission; request fields and name heuristics grant nothing"
            ],
            [
              "Selected environment",
              "NODICS.getSelectedEnvironmentName(), with legacy getEnvironmentName fallback only if the selected getter is absent",
              "A present selected getter cannot be overridden by a legacy name"
            ],
            [
              "Explicit allowlist",
              "fulfillmentCore.itemSimulation.environmentAllowlist: one to twenty unique names, each 1-128 permitted characters",
              "The actual selected environment must appear; an empty, duplicate or malformed list refuses"
            ],
            [
              "Simulator selection",
              "fulfillmentCore.itemSimulation.enabled and promotion.merchantBenefits.enabled are exactly true",
              "Framework defaults remain disabled; source flags do not qualify installed persistence or delivery"
            ],
            [
              "Matching owner",
              "itemEvidenceMode is SIMULATION and itemEvidenceService is exactly DefaultFulfillmentItemSimulationService",
              "Wrong or retired mode/service and revoked selection refuse; no automatic fallback to real or monetary evidence"
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "These are reusable admission rules, not a customer enablement runbook. Intentional approved environment selections belong to the owning application/deployment later layer; never hardcode a reference project or its environment into Framework defaults. The simulator checks selection before and after context canonicalization. Promotion independently invokes that admission and rechecks mode after awaiting evaluation. Ordinary signed staff, current Profile/Store scopes, original consent, secure purchase, private persistence and publication gates remain with their existing owners. Retired LOCAL_SIMULATION configuration is rejected, not silently mapped to SIMULATION. Existing ITEM_SIMULATION/SIMULATED_ITEMS hashes and immutable receipt contents remain historical evidence; readability never authorizes execution under a retired, disabled or unselected policy."
        },
        {
          "kind": "heading",
          "level": 2,
          "anchor": "fulfillment-sim-receipt-boundary",
          "text": "SIM: handle and nonimmutable evidence contract"
        },
        {
          "kind": "table",
          "headers": [
            "Coordinate or result",
            "Exact boundary",
            "What it does not prove"
          ],
          "rows": [
            [
              "Input selectors",
              "Own plain data fields only: tenant, enterpriseCode, issuerEnterpriseCode, ownerId, couponCode, productCode, promotionCode, promotionRevision, storeCode, targetCode, merchantReceiptReference, items, storeRevision",
              "No buyer/tenant aliases, inherited/accessor fields, caller proof JSON or injected evidence callback"
            ],
            [
              "Bundle and outlet",
              "One to twenty unique SKU lines, quantity integer 1-100, unit EACH; sorted and detached; storeRevision positive safe integer from the merchant owner",
              "No substitution, partial bundle, display-text inference or default outlet revision"
            ],
            [
              "Simulation handle",
              "Fulfillment grammar ^SIM:[A-Za-z0-9_.:@-]{1,115}$; exact original reference retained",
              "The prefix declares simulation, not a physical receipt or secret token"
            ],
            [
              "Evaluator flags",
              "eligible:true, simulated:true, verified:false, immutable:false, status:SIMULATED",
              "Never verified or immutable delivery"
            ],
            [
              "Kind and integrity",
              "sourceType:ITEM_SIMULATION, sourceStage:SIMULATED_ITEMS, sourceRevision:0; sourceReference is original SIM: handle",
              "Not ITEM_DELIVERY or FULFILLED_ITEMS; no deliveredAt, shipmentCode or physical receiptCode"
            ],
            [
              "Deterministic hash",
              "SHA-256 of JSON containing protocol ITEM_SIMULATION_V1 and canonical context including original identities, sorted items and observed outlet revision",
              "Correlation only: not authentication, immutable storage, unique receipt issuance or durable physical replay protection"
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "For example, SIM:reviewed-order-1 with the exact purchased bundle and observed outlet revision produces the same hash on identical evaluations. Changing the coupon, buyer, outlet/revision, target, reference or quantity changes the canonical hash; it does not authorize the changed operation. Digital binds that projection into its existing protected merchant instruction and coordination receipt. A nonimmutable simulator result and a protected workflow receipt have different meanings: saving the latter cannot authenticate physical delivery or promote the former."
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart TD\n  Request[Signed staff and exact purchased ITEM rights] --> Gate{Explicit deployment selection admitted?}\n  Gate -->|No| Refuse[Typed refusal - no fallback]\n  Gate -->|Yes| Context[Exact SIM handle, bundle and owner Store revision]\n  Context --> Sim[Deterministic in-memory projection]\n  Sim --> Tags[SIMULATED_ITEMS - verified false - immutable false]\n  Tags --> Promotion[Promotion validates exact original binding]\n  Promotion --> Digital[Existing protected merchant claim and receipt flow]\n  Digital --> Outcome[Simulated workflow outcome - no goods delivery]\n  Real[Real evidence evaluate] --> Missing[Authenticated allocation receipt still absent]"
        },
        {
          "kind": "heading",
          "level": 2,
          "anchor": "fulfillment-simulation-recovery",
          "text": "Simulation rejection, recovery and safe extension"
        },
        {
          "kind": "table",
          "headers": [
            "Case",
            "Required response",
            "Forbidden shortcut"
          ],
          "rows": [
            [
              "Missing/malformed selected environment, absent allowlist entry, retired/unknown mode or mismatched owner",
              "Typed ERR_FULFILLMENT_ITEM_DELIVERY_UNCONFIRMED / ITEM_SIMULATION_NOT_ADMITTED",
              "No VERIFIED, monetary, staff-attestation or environment-name fallback"
            ],
            [
              "Missing/extra selectors, invalid revision, duplicate SKU or non-SIM handle",
              "Refuse malformed context before simulated acknowledgement",
              "Do not invent identities, a delivery timestamp or a replacement promise"
            ],
            [
              "Selection revoked or evidence promoted to verified/immutable/DELIVERED",
              "Promotion refuses the changed mode or proof",
              "No flag can qualify the simulator as real delivery"
            ],
            [
              "Interrupted merchant confirmation",
              "Inspect/replay the existing original command and protected receipt through Digital",
              "A deterministic hash alone does not prove a persisted commit; never change keys to hide uncertainty"
            ],
            [
              "Already REDEEMED benefit",
              "Keep inverse/replenishment disabled under the supported local-demo scope",
              "Simulation approval does not admit RELEASE or a used-coupon refund"
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "Business evaluators can assess the simulated journey, not delivery readiness; business users must see explicitly simulated/unverified goods. Operators use approved disposable simulation data and retain uncertainty rather than fabricating success. Partner developers and AI tools may narrow exported admission through existing later-layer overrides and this calls, but must preserve tags, exact selectors and the independent real-delivery gate. Framework maintainers must still implement and qualify authenticated original allocation admission, revocation/return/replay checks and installed protection before any real success claim."
        },
        {
          "kind": "paragraph",
          "text": "Source tests fulfillmentItemSimulationContract.test.js check bounds, deterministic concurrent projections, detachment, selection revocation, narrowing overrides and zero simulator persistence/transport. The Promotion consumer and Digital merchant tests exercise owner orchestration with isolated ports; they are not native/browser acceptance, installed cross-worker qualification or goods delivery. Continue with promotion.campaigns-coupon-issuance#promotion-local-item-simulation and digital.purchase-delivery-reveal#digital-local-item-simulation for their distinct responsibilities. Unused purchase refunds and original-sale DIGITAL_OWNERSHIP refunds retain separate approvals and policies."
        }
      ],
      "searchText": "# Shipping and Fulfillment Management\n\nShipping methods, fulfillment policy, consignments, warehouse handoff, shipment tracking, and provider integration boundaries. This page is intentionally written for beginners, business users, developers, operators, architects, QA owners, and AI tools. It explains the business problem first, then the technical ownership model, then the exact customization and verification responsibilities so nobody has to guess where a change belongs.\n\nCustomers judge commerce by delivery reliability. Operators need fulfillment state that is separate from order placement but linked to payment, inventory, and customer service evidence. Fulfillment owns shipment flow, consignments, exceptions, return receipts, and provider handoff. Orders remain the commercial record while Fulfillment handles physical movement.\n\n## Business context\n\nFor a business user, this topic answers what decision can be made, which operational journey is supported, and what risk is reduced. The practical value is faster delivery without losing governance: teams can understand the current capability, decide whether it applies to their project, and know when Axis, Nexus, content catalog, workflow, or runtime services are involved.\n\nFor beginners, the mental model is simple: the page title is the business capability, the table identifies who owns each part, and the diagram shows how a request or change flows. A reader should not need source-code knowledge to understand the journey, but the developer path is still available when customization is needed.\n\n| Business question | Answer for this topic |\n| --- | --- |\n| What problem does it solve? | Customers judge commerce by delivery reliability. Operators need fulfillment state that is separate from order placement but linked to payment, inventory, and customer service evidence. |\n| Who uses it? | Business users, administrators, developers, operators, QA owners, implementation partners, and AI-assisted delivery tools. |\n| What changes can it support? | Fulfillment owns shipment flow, consignments, exceptions, return receipts, and provider handoff. Orders remain the commercial record while Fulfillment handles physical movement. |\n| What must be governed? | Permissions, validation, source ownership, publication state, runtime impact, audit evidence, and rollback boundaries. |\n\n## Journey and ownership\n\nFulfillment owns shipping execution and logistics evidence. Inventory owns stock, Order owns commercial lifecycle, and Payment owns financial capture or refund state. This keeps the reader-facing name friendly while preserving exact source ownership for developers and AI tools. Axis may render management screens or authenticated documentation, Nexus may render public Online content, and the backend content catalog remains authoritative for navigation, pages, access policies, and publication state.\n\n```mermaid\nflowchart LR\n  Reader[\"Business or developer request\"] --> Axis[\"Axis or Nexus view\"]\n  Axis --> Backend[\"Owning backend capability\"]\n  Backend --> Catalog[\"Content/catalog/schema/config records\"]\n  Catalog --> Runtime[\"Runtime behavior or published page\"]\n  Runtime --> Evidence[\"Audit, validation, and support evidence\"]\n```\n\n| Responsibility | Owner | Notes |\n| --- | --- | --- |\n| Business capability name | Shipping and Fulfillment | Used in navigation and dashboards so readers are not exposed to raw module names first. |\n| Source owner | nodics.commerce | Carries exact implementation, documentation, and validation evidence. |\n| Technical module | fulfillment | Holds the relevant schema, service, router, data, or contract detail where applicable. |\n| Axis experience | Backend-declared workspace | Axis renders metadata and actions but does not become the authority. |\n| Public experience | Online content delivery | Nexus renders only records approved for public access. |\n\n## Data and configuration detail\n\nEvery topic must explain the data that changes behavior. Some topics are schema-driven, some are configuration-driven, some are publishable content, and some are operational records. The documentation must say which category applies before showing code. That keeps production operators and developers aligned on whether a change needs publication, restart, event propagation, approval, or only a project-layer override.\n\n| Detail area | What to document | Verification signal |\n| --- | --- | --- |\n| Model or record | Type code, catalog, tenant, enterprise, state, owner, and lifecycle. | Schema contract or generated model test. |\n| Configuration key | Default value, override location, environment scope, and runtime impact. | Config validation and runtime refresh evidence. |\n| API or event | Route/event name, payload boundary, permission, idempotency, and failure mode. | Route, service, event, and authorization tests. |\n| Publication and access | Staged/Online state, access mode, roles, groups, and permissions. | Content-pack validation and access-policy test. |\n\n```js\nshipment: { order: \"order-100\", warehouse: \"main\", carrier: \"provider\", trackingPolicy: \"customerVisible\" }\n```\n\n## Customization and extension\n\nDevelopers should customize from the project layer first. A customer project may add properties, services, validators, pipelines, renderers, data packs, or provider configuration when the extension respects the owning capability. Business users may update governed records in Axis when the record is designed for administration. Framework source changes are reserved for improving the reusable product capability itself.\n\n| Customization type | Recommended path | Avoid |\n| --- | --- | --- |\n| Business label, navigation, or content area | Axis-managed content catalog item with publication workflow. | Hardcoding labels or page trees in the frontend. |\n| Runtime setting | Module configuration with validation and governed runtime propagation. | Editing node-local files on each server by hand. |\n| Domain behavior | Extension service, validator, pipeline step, or provider adapter. | Forking the standard module for customer-only logic. |\n| Public visibility | Access policy with public/authenticated/role-based state. | Exposing internal or draft pages through Nexus. |\n\n## Operations and governance\n\nOperators need production-safe evidence, not only implementation notes. Each page must call out logging, tracing, permission checks, event propagation, data import/export, publication status, rollback behavior, and troubleshooting. If a capability affects multiple nodes, the documentation must explain how changes reach every node and how a partial failure is detected.\n\n| Operational concern | Required documentation detail |\n| --- | --- |\n| Security | Authentication mode, permission code, role/group, tenant and enterprise isolation. |\n| Audit | Actor, timestamp, source record, checksum, approval, route/event, and result. |\n| Resilience | Retry, idempotency, compensation, fallback, cache invalidation, and rollback. |\n| Observability | Logs, metrics, dashboard cards, health checks, and support evidence. |\n\n## Common mistakes\n\n- Treating a friendly navigation label as the technical source owner.\n- Writing only developer details and skipping the business decision that the page supports.\n- Updating Axis or Nexus code when the content catalog, schema, or backend capability should own the change.\n- Forgetting access rules for public, authenticated, role-based, group-based, or permission-based pages.\n- Skipping diagrams, comparison tables, source maps, or troubleshooting matrices because the topic feels obvious.\n- Changing runtime behavior without explaining production impact, cluster propagation, and rollback.\n- Leaving CMS documentation without source evidence, validation commands, and maturity state.\n\n## Verification\n\nVerification starts with the document itself: it must include business context, technical ownership, a visual flow, data or configuration tables, customization guidance, common mistakes, and validation evidence. Developers and AI tools maintain the page directly as backend-owned CMS data and validate its declared checksums, lifecycle, navigation, access policy, publication state, and search metadata. No separate Markdown authoring source or prose generator is required.\n\nFor implementation verification, run the owning module tests and any Axis or Nexus renderer tests that consume the page. Operators should confirm that production-like runtime behavior matches the documentation: permissions reject unauthorized access, Online pages do not expose Staged data, runtime changes propagate through governed events, and troubleshooting evidence is available without exposing secrets.\n\n## Current implementation coverage\n\nShipping and fulfillment cover the operational path after an order can be fulfilled: consignments, shipments, carrier execution, warehouse tasks, tracking events, fulfillment exceptions, returns, return receipts, and return inspections. Payment and checkout do not own this operational state. They provide input evidence; fulfillment owns shipping progress, carrier interaction, operational exceptions, and return execution.\n\n```mermaid\nflowchart LR\n  Order[\"Order ready for fulfillment\"] --> Consignment[\"Consignment\"]\n  Consignment --> Shipment[\"Shipment\"]\n  Shipment --> Carrier[\"Carrier adapter\"]\n  Shipment --> Tracking[\"Tracking event\"]\n  Shipment --> Exception[\"Fulfillment exception\"]\n  Shipment --> Return[\"Fulfillment return\"]\n  Return --> Receipt[\"Return receipt\"]\n  Receipt --> Inspection[\"Return inspection\"]\n```\n\n| Capability | Source records | What Axis should expose |\n| --- | --- | --- |\n| Consignment | Consignment and shipment assignment. | Which order entries are grouped for shipping. |\n| Shipment | Shipment state, carrier, tracking, and handoff. | Current status, provider reference, and delay/exception evidence. |\n| Warehouse task | Operational pick, pack, or transfer work. | Work queue, owner, state, and blocked reason. |\n| Fulfillment exception | Business-operational failure record. | Cause, next action, retry/repair owner, and customer impact. |\n| Return execution | FulfillmentReturn, ReturnReceipt, ReturnInspection. | Receipt, inspection outcome, restock decision, and refund dependency. |\n\nDevelopers customize fulfillment through lifecycle services, carrier adapters, operation services, schemas, and backoffice capability metadata. A carrier integration must document request/response shape, idempotency, timeout, retry, callback validation, redaction, and sandbox/live evidence. A warehouse customization must document ownership, tenant, location, stock impact, and recovery behavior.\n\nImplementation evidence comes from fulfillment customer policy tests, integration readiness tests, return execution tests, generated schemas for Consignment, Shipment, FulfillmentException, TrackingEvent, WarehouseTask, FulfillmentReturn, ReturnReceipt, and ReturnInspection, plus payment refund execution tests where money movement depends on return evidence. The owner-linked physical bridge below is validated through connected source tests; native database, actual warehouse, external carrier and external financial-provider evidence remain separate qualifications.\n\n## Physical cancellation and return owner bridge\n\nA cancellation prevents an already purchased physical order from leaving the warehouse. A return handles goods that really left it. Neither means editing an order status or increasing a stock balance manually. DefaultPhysicalOrderReversalService connects the existing reviewed Order refund path to the original Fulfillment and Inventory evidence. Order retains the customer case, full-refund approval and recovery checkpoints; Fulfillment retains physical events; Inventory commits stock; Payment alone refunds the original capture. Profile remains the authority for current employee scope. Axis and other clients submit reviewed commands, not replacement authority.\n\n| Business Case | Required Original Evidence | Supported Outcome | Refusal Boundary |\n| --- | --- | --- | --- |\n| Pre-dispatch CANCELLATION | Captured original Order, its READY consignment, every exact ACTIVE Inventory hold and reserve movement | Lock consignment, release original holds once, refund original capture, finalize CANCELLED | A dispatch-owned or shipped consignment cannot use cancellation release |\n| Post-dispatch RETURN | Owner-issued SHIPPED record, consumed original holds, full package receipts and every accepted inspection | Lock original return, settle inspected stock once, refund original capture, finalize RETURNED | Missing quantities, uninspected packages or rejected inspection block stock settlement and Payment |\n| Mixed or partial Order | Digital and physical entries, partial commercial refund or split consignments | Requires an independently qualified extension | The full-physical-order bridge does not infer partial financial or mixed-owner authority |\n\nCheckout already persists a READY Consignment after capture. The bridge loads that actual retained record and matches every original Order entry to the exact reservation codes in Order evidence, including SKU, warehouse, balance and quantity. A missing shipment does not prove that cancellation is safe; the consignment must be READY and unowned by dispatch. Legacy reservation-only rows without acquisition balance and movement proof are not stock authority. Changing a request body to contain an owner, warehouse, amount or approved flag does not repair missing evidence.\n\n```mermaid\nflowchart TD\n  Purchase[Captured physical Order and original READY Consignment] --> Review[Customer CANCELLATION or RETURN review]\n  Review --> Scope[Current Profile employee review and physical scope]\n  Scope --> Plan[Fresh original capture and exact owner preview]\n  Plan --> Approval[Persist reviewed approval and Order refund lock]\n  Approval --> Kind{Original physical event}\n  Kind -->|Before dispatch| CancelLock[CAS CANCELLATION_PENDING]\n  CancelLock --> Release[Inventory atomic original hold RELEASE]\n  Kind -->|Actually shipped| ReturnLock[CAS RETURN_PENDING and return intent]\n  ReturnLock --> Receipts[Receive full shipped quantity and inspect every package]\n  Receipts --> ReturnStock[Inventory atomic original receipt dispositions]\n  Release --> Payment[Payment original-capture refund]\n  ReturnStock --> Payment\n  Payment --> Confirm{Confirmed original refund}\n  Confirm -->|Yes| Complete[Physical CANCELLED or RETURNED and Order REFUNDED]\n  Confirm -->|No or unknown| Recovery[Retain original checkpoints for reconciliation]\n```\n\nCheckout saves the original owner-bound Cart Store in order.evidence.storeCode. For first use, Order checks its adopted dispute or refund policy for the authenticated tenant, Enterprise, operation and that exact Store. Fulfillment verifies the retained Order record and its physical-operation admission. A caller-supplied Store or order-code prefix cannot establish a different origin. The signed employee still needs the relevant permission and current Profile scope. A missing approval holds a first use. Revocation blocks new operations, while an already recorded dispatch or reviewed reversal continues only where the owner can reproduce the original evidence. Deployments with an explicit older selection can still use its supported admission path; a new partner can adopt the exact Store policy through the owner. The Store supplies commercial shipping and return methods separately.\n\n| API Within Owning Module Prefix | Actor And Key | Reviewed Body | Meaning |\n| --- | --- | --- | --- |\n| Order POST /orders/:code/disputes | Original customer; stable customer request key | confirmed:true, requestedResolution:CANCELLATION or RETURN, comment of 10-2000 characters | Submit one manual review case, not a physical or financial effect |\n| Order POST /disputes/:code/refund-preview | Currently scoped employee | No caller amount, capture or provider authority | Obtain a fresh original-owner preview token |\n| Order POST /disputes/:code/refund | Scoped reviewer with commerce.refund.execute; stable original refund command key | confirmed:true, expectedRevision, reason, previewToken | Persist full approval and execute/resume owners in order |\n| Fulfillment POST /physical/orders/:code/dispatch | Scoped employee with commerce.fulfillment.return; stable dispatch command key | confirmed:true, reason, handoverReference | Attest an actual warehouse handover and issue shipment only after original Inventory SHIP proof |\n\nDispatch is deliberately a manual operational path. The operator must actually hand over the goods and retain the real handover reference. The service stores MANUAL_ATTESTATION, signed reviewer, reason, exact original lines and command in a DISPATCH_PENDING consignment lock. Inventory then atomically consumes the original holds, lowering reserved and onHand without lowering available twice. Only confirmed stock proof permits the final owner-issued SHIPPED record. Dispatch and cancellation use the same consignment revision: a dispatch lock excludes cancellation, and a reversal lock excludes dispatch. This does not call or qualify a live carrier, verify a tracking callback, or turn the existing offline carrier simulator into a real shipment integration.\n\n## Package receipts, inspections and stock disposition\n\nA RETURN may be reviewed before the goods arrive. The first approved refund attempt creates the return intent and locks the consignment, then remains RECONCILIATION_REQUIRED until all actual packages are received and inspected. No stock settlement or Payment is allowed during this wait. Each package command uses its own stable key while retaining the original review case. After logistics completes, retry the original refund case with its original approval command and reason. A new customer case or financial key is not a recovery mechanism.\n\n| Fulfillment POST Path | Required Additional Fields | Retained Authority | Not Allowed |\n| --- | --- | --- | --- |\n| /physical/reviews/:code/receipt | confirmed:true, reason, receiptReference, lines:[{reservationCode,quantity}] | Original reviewed RETURN, its owner-issued shipment, signed employee and exact remaining shipped quantity | Foreign holds, duplicate package references, zero/negative/noncanonical quantities or cumulative over-receipt |\n| /physical/reviews/:code/inspection | confirmed:true, reason, receiptCode returned by the owner, disposition | One exact retained package and one immutable employee-reviewed inspection | Invented receipt codes, changed disposition replay, caller refundEligible or direct balance changes |\n\nSeveral packages can cover one shipped line, and one package can contain several original lines. Cumulative received quantity must never exceed the original shipment and must equal it before this full-order refund settles. Receipts serialize on the consignment CAS revision, including concurrently received packages. The same physical package reference cannot be received twice under different keys. Every package needs its own accepted inspection; a complete receipt total without inspection is still pending. Quantities are exact decimal strings, normalized and checked by the Inventory owner, not rounded browser totals.\n\n| Owner Event | reserved | available | onHand | Movement And Eligibility |\n| --- | --- | --- | --- | --- |\n| Pre-dispatch cancellation of quantity q | Subtract q | Add q | Unchanged | Original ACTIVE hold becomes RELEASED; one reviewed RELEASE movement |\n| Actual manual dispatch of quantity q | Subtract q | Unchanged | Subtract q | Original hold becomes CONSUMED; one owner-bound SHIP movement |\n| Accepted RESTOCK of quantity q | Unchanged | Add q | Add q | Genuine RETURN movement bound to receipt/inspection; original returnedQuantity advances |\n| Accepted SCRAP of quantity q | Unchanged | Unchanged | Unchanged | Genuine RETURN disposal evidence; returned goods are not made saleable |\n| REJECT_RETURN | Unchanged | Unchanged | Unchanged | Inspection remains rejected; stock settlement and Payment are blocked |\n| REFURBISH or other disposition | No inferred change | No inferred change | No inferred change | Requires a qualified quarantine/disposition extension; never relabel as ADJUST or RECEIVE |\n\n```mermaid\nflowchart LR\n  Shipment[Original owner-issued shipment quantity] --> A[Actual package receipt A]\n  Shipment --> B[Actual package receipt B]\n  A --> IA[Immutable inspection A]\n  B --> IB[Immutable inspection B]\n  IA --> Gate{Full original quantity and all inspections accepted}\n  IB --> Gate\n  Gate -->|Missing or rejected| Wait[No stock settlement and no Payment]\n  Gate -->|Confirmed| Tx[Inventory transaction: exact balance delta, returnedQuantity and RETURN movements]\n  Tx --> Refund[Original Payment refund and final physical projection]\n```\n\n## Physical recovery and qualification\n\nThe five physical authority models must be installed nonversioned with unconditional unique code indexes, compare-and-set support, explicit side-effect-free transaction eligibility and disabled cache/event side effects. Generic CRUD writes are disabled; reviewing a schema does not authorize writing a shipment or inspection record. Existing installations need an owner migration or explicitly approved disposable reset. Inventory separately checks its installed balance, reservation and movement models plus exact stock-scope uniqueness. A configured flag or an in-memory test does not prove these installed contracts.\n\n| Failure Or Question | Required Response | Forbidden Shortcut |\n| --- | --- | --- |\n| Lost dispatch, receipt or stock acknowledgement | Read the original command, owner status and exact movement proof; replay only that identity | Create another shipment, receive again or replenish a balance to look correct |\n| Payment uncertain after successful stock reversal | Keep original physical/Order locks and reconciliation checkpoints; resume original Payment authority | Pretend financial success or undo physical proof from a browser action |\n| Employee scope revoked during recovery | Refuse further effects until a currently scoped employee resumes the original reviewed case | Reuse a cached employee grant or impersonate the original customer |\n| One receipt rejected or one unit missing | Keep the full-order refund pending for explicit operational resolution | Refund a full capture from partial receipt or substitute a caller-supplied inspection |\n| Partner needs split or refurbished returns | Extend the owning services and qualify new quantity, quarantine, approval and recovery contracts | Copy the bridge into an accelerator or invent a second stock ledger |\n\nFulfillment and Inventory use separate transactions. Their opaque database tokens never cross owner databases; the durable monotonic consignment lock coordinates the sequence instead of claiming distributed atomicity. Stock balance, original hold state and unique movements commit together inside Inventory. Shipment or final physical projection follows stock proof; Payment follows confirmed settlement; completion follows confirmed Payment. Lost acknowledgements recover from retained proof only. Unmatched revisions, foreign records and inconsistent remaining quantities stay reconciliation work. Replaying after other orders consume available stock never restores the old opening or cancellation balance.\n\nThe focused physicalOrderReversalContract.test.js connects the real Order, Fulfillment and Inventory services with rollback-capable isolated generated stores. It covers full cancellation/replay, shipment-linked multi-package returns, RESTOCK/SCRAP/rejection, foreign or missing authority, installed model/index refusals, concurrent receipts and stock settlement, lost acknowledgement recovery, multi-entry rollback and later-layer customization. Operators separately qualify normal APIs and readback in the selected native deployment. Business acceptance must include actual warehouse attestations; production carrier and financial providers need their own evidence. These layers of proof are deliberately not interchangeable.\n\n## ITEM benefit delivery is not a shipment status\n\nA purchased ITEM coupon promises an exact bundle of goods, not a discount inferred from its title and not proof of handover. Promotion owns the retained promise and resolves the selected Fulfillment evidence owner. DefaultFulfillmentItemDeliveryEvidenceService exports only a non-mutating admission boundary: contract() reports available: false with AUTHENTICATED_ALLOCATION_RECEIPT_NOT_IMPLEMENTED, and evaluate(input) always throws ERR_FULFILLMENT_ITEM_DELIVERY_UNCONFIRMED. Authenticated Shipment allocation receipt issuance is absent. Human approval of a demo bundle or staff confirmation cannot fill this source gap.\n\n| Input or observed record | What current source establishes | What it cannot establish |\n| --- | --- | --- |\n| Exact context | Own plain data fields for tenant, vendor enterprise, issuer, buyer, coupon, Product, campaign/revision, outlet, target, original merchant receipt handle and items are validated and detached | Not authenticated shipment or delivered-allocation proof |\n| Bounded bundle | One to twenty unique sorted SKU lines, integer quantity one to one hundred each, unit EACH | No partial, substituted, duplicate or missing bundle delivery is accepted |\n| Manual dispatch or handover | Reviewed physical dispatch and original Inventory SHIP proof | Not authenticated customer ITEM bundle delivery |\n| DELIVERED tracking or lifecycle field | Generic tracking/status data | Not immutable provider admission, contents or receipt ownership |\n| ReturnReceipt and ReturnInspection | Actual returned-package attestations for the reviewed physical return bridge | Not original ITEM delivery proof |\n| Offline sandbox, receipt-shaped JSON or readiness flag | No delivery authority | Cannot override available:false or qualify real ITEM redemption |\n\n```mermaid\nflowchart TD\n  Promise[Promotion retained exact ITEM promise] --> Context[Detached bounded allocation context]\n  Context --> Owner[Real delivery evaluate]\n  Owner --> Refusal[ERR_FULFILLMENT_ITEM_DELIVERY_UNCONFIRMED]\n  Refusal --> Stop[VERIFIED path refuses delivery and redemption]\n  Tracking[Generic DELIVERED tracking] -.-> Refusal\n  Manual[Staff handover or caller receipt] -.-> Refusal\n```\n\nFor the VERIFIED path, operators retain the typed refusal and report the missing canonical delivery source. Do not retry with new receipt handles, switch the promise to a monetary benefit, manually mark stock delivered or bypass qualification. The existing physical cancellation/return bridge remains independently supported by original Shipment, receipt/inspection, Inventory, Order and Payment evidence; its success does not qualify ITEM delivery. Coupon-bound budget COMMIT is not a delivery receipt either. Read promotion.campaigns-coupon-issuance#promotion-coupon-bound-benefit-accounting and digital.purchase-delivery-reveal#digital-issuer-merchant-confirmation for those separate owners.\n\nA later-loaded implementation needs reviewed Shipment-owner authenticated provider admission and protected original allocation receipt reads before this capability can establish delivery. Framework maintainers own shared persistence/private-write changes; partners cannot manufacture an evidence object or override a proof flag. Original allocation binding, exact contents, replay across coupon/target/receipt, current revocation and return guards require owner acceptance. The canonical llm/contracts/verified-item-delivery.md defines that boundary, not an implemented provider. test/fulfillmentItemDeliveryEvidenceContract.test.js proves refusal, bounds and non-mutation only; it is not successful native delivery, installed schema or provider qualification.\n\n## Explicit deployment-selected ITEM simulation, not delivery\n\nAn explicitly selected deployment simulation may deliberately select DefaultFulfillmentItemSimulationService to exercise the existing merchant journey. This is a separate evaluator, not a replacement real-delivery provider: the real evidence owner still always refuses. Simulation can complete a coupon workflow against approved disposable records, but no goods are delivered, allocated or returned and no Inventory, carrier, transport, database or physical-receipt operation occurs in the simulator. An ITEM issuance cap is not a monetary budget. Simulation does not change approved SKU quantities, create menu Products, publish campaigns or replenish coupon stock.\n\n| Selection gate | Exact source requirement | Meaning and refusal |\n| --- | --- | --- |\n| Deployment classification | LOCAL, QA, STAGING and PRODUCTION classification neither admits nor denies simulation | Only the canonical selected environment and explicit owner allowlist/selection govern admission; request fields and name heuristics grant nothing |\n| Selected environment | NODICS.getSelectedEnvironmentName(), with legacy getEnvironmentName fallback only if the selected getter is absent | A present selected getter cannot be overridden by a legacy name |\n| Explicit allowlist | fulfillmentCore.itemSimulation.environmentAllowlist: one to twenty unique names, each 1-128 permitted characters | The actual selected environment must appear; an empty, duplicate or malformed list refuses |\n| Simulator selection | fulfillmentCore.itemSimulation.enabled and promotion.merchantBenefits.enabled are exactly true | Framework defaults remain disabled; source flags do not qualify installed persistence or delivery |\n| Matching owner | itemEvidenceMode is SIMULATION and itemEvidenceService is exactly DefaultFulfillmentItemSimulationService | Wrong or retired mode/service and revoked selection refuse; no automatic fallback to real or monetary evidence |\n\nThese are reusable admission rules, not a customer enablement runbook. Intentional approved environment selections belong to the owning application/deployment later layer; never hardcode a reference project or its environment into Framework defaults. The simulator checks selection before and after context canonicalization. Promotion independently invokes that admission and rechecks mode after awaiting evaluation. Ordinary signed staff, current Profile/Store scopes, original consent, secure purchase, private persistence and publication gates remain with their existing owners. Retired LOCAL_SIMULATION configuration is rejected, not silently mapped to SIMULATION. Existing ITEM_SIMULATION/SIMULATED_ITEMS hashes and immutable receipt contents remain historical evidence; readability never authorizes execution under a retired, disabled or unselected policy.\n\n## SIM: handle and nonimmutable evidence contract\n\n| Coordinate or result | Exact boundary | What it does not prove |\n| --- | --- | --- |\n| Input selectors | Own plain data fields only: tenant, enterpriseCode, issuerEnterpriseCode, ownerId, couponCode, productCode, promotionCode, promotionRevision, storeCode, targetCode, merchantReceiptReference, items, storeRevision | No buyer/tenant aliases, inherited/accessor fields, caller proof JSON or injected evidence callback |\n| Bundle and outlet | One to twenty unique SKU lines, quantity integer 1-100, unit EACH; sorted and detached; storeRevision positive safe integer from the merchant owner | No substitution, partial bundle, display-text inference or default outlet revision |\n| Simulation handle | Fulfillment grammar ^SIM:[A-Za-z0-9_.:@-]{1,115}$; exact original reference retained | The prefix declares simulation, not a physical receipt or secret token |\n| Evaluator flags | eligible:true, simulated:true, verified:false, immutable:false, status:SIMULATED | Never verified or immutable delivery |\n| Kind and integrity | sourceType:ITEM_SIMULATION, sourceStage:SIMULATED_ITEMS, sourceRevision:0; sourceReference is original SIM: handle | Not ITEM_DELIVERY or FULFILLED_ITEMS; no deliveredAt, shipmentCode or physical receiptCode |\n| Deterministic hash | SHA-256 of JSON containing protocol ITEM_SIMULATION_V1 and canonical context including original identities, sorted items and observed outlet revision | Correlation only: not authentication, immutable storage, unique receipt issuance or durable physical replay protection |\n\nFor example, SIM:reviewed-order-1 with the exact purchased bundle and observed outlet revision produces the same hash on identical evaluations. Changing the coupon, buyer, outlet/revision, target, reference or quantity changes the canonical hash; it does not authorize the changed operation. Digital binds that projection into its existing protected merchant instruction and coordination receipt. A nonimmutable simulator result and a protected workflow receipt have different meanings: saving the latter cannot authenticate physical delivery or promote the former.\n\n```mermaid\nflowchart TD\n  Request[Signed staff and exact purchased ITEM rights] --> Gate{Explicit deployment selection admitted?}\n  Gate -->|No| Refuse[Typed refusal - no fallback]\n  Gate -->|Yes| Context[Exact SIM handle, bundle and owner Store revision]\n  Context --> Sim[Deterministic in-memory projection]\n  Sim --> Tags[SIMULATED_ITEMS - verified false - immutable false]\n  Tags --> Promotion[Promotion validates exact original binding]\n  Promotion --> Digital[Existing protected merchant claim and receipt flow]\n  Digital --> Outcome[Simulated workflow outcome - no goods delivery]\n  Real[Real evidence evaluate] --> Missing[Authenticated allocation receipt still absent]\n```\n\n## Simulation rejection, recovery and safe extension\n\n| Case | Required response | Forbidden shortcut |\n| --- | --- | --- |\n| Missing/malformed selected environment, absent allowlist entry, retired/unknown mode or mismatched owner | Typed ERR_FULFILLMENT_ITEM_DELIVERY_UNCONFIRMED / ITEM_SIMULATION_NOT_ADMITTED | No VERIFIED, monetary, staff-attestation or environment-name fallback |\n| Missing/extra selectors, invalid revision, duplicate SKU or non-SIM handle | Refuse malformed context before simulated acknowledgement | Do not invent identities, a delivery timestamp or a replacement promise |\n| Selection revoked or evidence promoted to verified/immutable/DELIVERED | Promotion refuses the changed mode or proof | No flag can qualify the simulator as real delivery |\n| Interrupted merchant confirmation | Inspect/replay the existing original command and protected receipt through Digital | A deterministic hash alone does not prove a persisted commit; never change keys to hide uncertainty |\n| Already REDEEMED benefit | Keep inverse/replenishment disabled under the supported local-demo scope | Simulation approval does not admit RELEASE or a used-coupon refund |\n\nBusiness evaluators can assess the simulated journey, not delivery readiness; business users must see explicitly simulated/unverified goods. Operators use approved disposable simulation data and retain uncertainty rather than fabricating success. Partner developers and AI tools may narrow exported admission through existing later-layer overrides and this calls, but must preserve tags, exact selectors and the independent real-delivery gate. Framework maintainers must still implement and qualify authenticated original allocation admission, revocation/return/replay checks and installed protection before any real success claim.\n\nSource tests fulfillmentItemSimulationContract.test.js check bounds, deterministic concurrent projections, detachment, selection revocation, narrowing overrides and zero simulator persistence/transport. The Promotion consumer and Digital merchant tests exercise owner orchestration with isolated ports; they are not native/browser acceptance, installed cross-worker qualification or goods delivery. Continue with promotion.campaigns-coupon-issuance#promotion-local-item-simulation and digital.purchase-delivery-reveal#digital-local-item-simulation for their distinct responsibilities. Unused purchase refunds and original-sale DIGITAL_OWNERSHIP refunds retain separate approvals and policies.\n",
      "previous": {
        "title": "Payment and fulfillment operations",
        "route": "/docs/framework/commerce-payment-fulfillment"
      },
      "next": {
        "title": "Order Management Lifecycle",
        "route": "/docs/framework/order-management-lifecycle"
      },
      "source": {
        "repository": "nodics.ai",
        "functionalModule": "nodics.commerce",
        "technicalModule": "fulfillmentCore",
        "owner": "fulfillmentCore",
        "sourcePath": "data/docs-v001/records/documentation/fulfillmentCoreDocumentationRelease004ComponentData.js",
        "path": "data/docs-v001/records/documentation/fulfillmentCoreDocumentationRelease004ComponentData.js",
        "wordCount": 4405,
        "checksum": "af24118d796554f826a7f9b087e2dbfb772addeaac35440e3c6ccdcb6ef4dfe4"
      },
      "slug": "fulfillment-shipping-management",
      "locale": "en",
      "navigationGroup": "Shipping and Fulfillment Flow",
      "navigationGroupCode": "shipping-and-fulfillment-flow",
      "navigationGroupOrder": 10,
      "navigationOrder": 10,
      "references": [
        {
          "documentId": "commerce.payment-fulfillment",
          "owner": "paymentCore"
        },
        {
          "documentId": "inventory.stock-management",
          "owner": "inventory"
        },
        {
          "documentId": "order.management-lifecycle",
          "owner": "order"
        },
        {
          "documentId": "commerce.cart-order",
          "owner": "checkoutCore"
        },
        {
          "documentId": "security.identity-access-governance",
          "owner": "profile"
        },
        {
          "documentId": "promotion.campaigns-coupon-issuance",
          "owner": "promotion",
          "anchor": "promotion-coupon-bound-benefit-accounting"
        },
        {
          "documentId": "digital.purchase-delivery-reveal",
          "owner": "digitalCore",
          "anchor": "digital-issuer-merchant-confirmation"
        },
        {
          "documentId": "promotion.campaigns-coupon-issuance",
          "owner": "promotion",
          "anchor": "promotion-local-item-simulation"
        },
        {
          "documentId": "digital.purchase-delivery-reveal",
          "owner": "digitalCore",
          "anchor": "digital-local-item-simulation"
        }
      ]
    },
    "active": true
  },
  "record1": {
    "code": "nodicsDocsComponentcommerceFulfillmentCoreSourceMap",
    "typeCode": "nodicsDocumentationArticleComponentType",
    "renderer": "documentation.component.article",
    "accessMode": "PUBLIC",
    "properties": {
      "code": "commerce.fulfillment-core-source-map",
      "title": "Fulfillment Core Source Map",
      "route": "/docs/framework/commerce-fulfillment-core-source-map",
      "section": "shipping-and-fulfillment",
      "sectionTitle": "Shipping and Fulfillment",
      "group": "shipping-and-fulfillment",
      "groupTitle": "Shipping and Fulfillment",
      "parentId": "shipping-and-fulfillment",
      "hierarchyPath": [
        "Shipping and Fulfillment",
        "Fulfillment Core Source Map"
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
      "summary": "Exact source map for fulfillment execution, carrier adapters, return execution, integration readiness, customer policy, operator evidence, and recovery.",
      "visibility": "public",
      "accessMode": "PUBLIC",
      "publiclyAvailable": true,
      "requiresAuthentication": false,
      "allowedRoles": [],
      "allowedGroups": [],
      "allowedPermissions": [],
      "lifecycleState": "STAGED",
      "version": "0.0.4",
      "maturityState": "operational",
      "implementationState": "current",
      "renderingComponent": "documentation.component.article",
      "relatedPages": [
        "fulfillment.shipping-management",
        "commerce.data-authoring-fulfillment",
        "commerce.payment-provider-boundaries"
      ],
      "sourceEvidence": [
        "../../../../../nodics.docs/data/manifest.json",
        "../../../../../nodics.docs/data/docs-v001/records/documentation/nodicsDocumentationComponentData.js",
        ".",
        "src/service/defaultFulfillmentLifecycleService.js",
        "src/service/defaultFulfillmentReturnExecutionService.js",
        "test",
        "package.json",
        "src/schemas",
        "src/service",
        "src/service/defaultFulfillmentItemDeliveryEvidenceService.js",
        "llm/contracts/verified-item-delivery.md",
        "test/fulfillmentItemDeliveryEvidenceContract.test.js",
        "src/service/defaultFulfillmentItemSimulationService.js",
        "test/fulfillmentItemSimulationContract.test.js"
      ],
      "visualRequirements": [
        "diagram",
        "table",
        "code-example",
        "troubleshooting-matrix"
      ],
      "searchKeywords": [
        "fulfillment-core",
        "carrier",
        "return-execution",
        "readiness",
        "operator"
      ],
      "topicKeywords": [
        "Shipping and Fulfillment",
        "Shipping and Fulfillment Flow",
        "Fulfillment Core Source Map"
      ],
      "headings": [
        {
          "text": "Business problem",
          "anchor": "commerceFulfillmentCoreSourceMap-1-business-problem",
          "level": 2
        },
        {
          "text": "Source map",
          "anchor": "commerceFulfillmentCoreSourceMap-2-source-map",
          "level": 2
        },
        {
          "text": "Execution flow",
          "anchor": "commerceFulfillmentCoreSourceMap-3-execution-flow",
          "level": 2
        },
        {
          "text": "Contract",
          "anchor": "commerceFulfillmentCoreSourceMap-4-contract",
          "level": 2
        },
        {
          "text": "Customization and extension guidance",
          "anchor": "commerceFulfillmentCoreSourceMap-5-customization-and-extension-guidance",
          "level": 2
        },
        {
          "text": "Operating rules",
          "anchor": "commerceFulfillmentCoreSourceMap-6-operating-rules",
          "level": 2
        },
        {
          "text": "Common mistakes",
          "anchor": "commerceFulfillmentCoreSourceMap-7-common-mistakes",
          "level": 2
        },
        {
          "text": "Verification",
          "anchor": "commerceFulfillmentCoreSourceMap-8-verification",
          "level": 2
        }
      ],
      "blocks": [
        {
          "kind": "paragraph",
          "text": "Fulfillment Core owns shipping, carrier execution, return execution, integration readiness, and customer-safe fulfillment actions. The broader Fulfillment page explains the business journey; this source map shows developers, operators, QA owners, and AI tools where the implementation lives. For beginners, this is the place where an order becomes work that can be picked, shipped, returned, or blocked with clear evidence."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Business problem",
          "anchor": "commerceFulfillmentCoreSourceMap-1-business-problem"
        },
        {
          "kind": "paragraph",
          "text": "The business problem is trustworthy order execution. After checkout, the business must prove which carrier was selected, whether integration was ready, whether a shipment failed, and whether a return can be accepted. Fulfillment Core keeps execution state near the services that own fulfillment behavior, while product, payment, and identity authority stay in their own modules."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Source map",
          "anchor": "commerceFulfillmentCoreSourceMap-2-source-map"
        },
        {
          "kind": "table",
          "headers": [
            "Area",
            "Source location"
          ],
          "rows": [
            [
              "Fulfillment Core module",
              "`.`"
            ],
            [
              "Schemas and routes",
              "`src/schemas/schemas.js`, `src/router/routers.js`"
            ],
            [
              "Customer controller",
              "`src/controller/defaultFulfillmentCustomerController.js`"
            ],
            [
              "Lifecycle and operations",
              "`src/service/defaultFulfillmentLifecycleService.js`, `src/service/defaultFulfillmentOperationService.js`"
            ],
            [
              "Carrier execution",
              "`src/service/defaultCarrierExecutionService.js`"
            ],
            [
              "Return execution",
              "`src/service/defaultFulfillmentReturnExecutionService.js`"
            ],
            [
              "Reviewed physical Order reversal and manual operations",
              "`src/service/defaultPhysicalOrderReversalService.js`, `src/controller/defaultPhysicalFulfillmentController.js`"
            ],
            [
              "Connected physical owner contract and adverse tests",
              "`llm/contracts/physical-order-reversal.md`, `test/physicalOrderReversalContract.test.js`"
            ],
            [
              "Readiness checks",
              "`src/service/defaultFulfillmentIntegrationReadinessService.js`"
            ],
            [
              "Contract tests",
              "`test`"
            ],
            [
              "ITEM delivery evidence refusal boundary",
              "src/service/defaultFulfillmentItemDeliveryEvidenceService.js, llm/contracts/verified-item-delivery.md, test/fulfillmentItemDeliveryEvidenceContract.test.js"
            ],
            [
              "Explicit deployment-selected ITEM simulation",
              "src/service/defaultFulfillmentItemSimulationService.js, config/properties.js, test/fulfillmentItemSimulationContract.test.js; simulated/unverified/nonimmutable projection only"
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Execution flow",
          "anchor": "commerceFulfillmentCoreSourceMap-3-execution-flow"
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart TD\n  Order[Original Order and retained consignment] --> Policy[Explicit Store selection and current Profile employee scope]\n  Policy --> Dispatch[Reviewed manual handover]\n  Dispatch --> Stock[Inventory original hold SHIP proof]\n  Stock --> Shipment[Owner-issued shipment]\n  Policy --> Approval[Reviewed Order cancellation or return approval]\n  Approval --> Physical[Physical prepare and consignment CAS lock]\n  Shipment --> Physical\n  Physical --> Receipt[Return only: full actual receipt and inspection]\n  Physical --> Cancel[Cancellation only: pre-dispatch original holds]\n  Receipt --> Settle[Inventory atomic original-stock reversal]\n  Cancel --> Settle\n  Settle --> Payment[Payment original-capture refund]\n  Payment --> Complete[Physical and Order completion or retained reconciliation]"
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Contract",
          "anchor": "commerceFulfillmentCoreSourceMap-4-contract"
        },
        {
          "kind": "paragraph",
          "text": "Fulfillment Core records identify original Order, consignment, owner-issued shipment, actual package receipt, immutable inspection and safe recovery state without duplicating catalogue, Payment or Profile authority. The reviewed physical bridge is DefaultPhysicalOrderReversalService, not the legacy convenience return-record writer. Generic lifecycle actions and body-supplied shipment/inspection fields cannot substitute for its retained evidence. Read fulfillment.shipping-management, physical-cancellation-return-owner-bridge and physical-return-receipt-inspection for the full business process. Manual attestation, offline carrier conformance and live provider qualification are different evidence classes."
        },
        {
          "kind": "code",
          "language": "js",
          "text": "const receiptCommand = {\n  confirmed: true,\n  reason: 'Returned package physically received and reviewed',\n  receiptReference: 'actual-package-reference',\n  lines: [{ reservationCode: 'original-order:original-entry', quantity: '1' }]\n};\n// Submit against the original approved return case after actual reception.\n// The command is a manual attestation, not a replacement shipment or approval."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Customization and extension guidance",
          "anchor": "commerceFulfillmentCoreSourceMap-5-customization-and-extension-guidance"
        },
        {
          "kind": "paragraph",
          "text": "Developers can add carrier adapters, warehouse allocation rules, return inspection policies, integration readiness checks, customer-facing actions, or operator recovery commands. Business users should see fulfillment progress, blocked setup, and safe retry actions through Axis. Operators need production evidence for integration status, retry count, carrier reference, and return receipt. QA should test successful execution, blocked readiness, carrier failure, retry, return approval, and customer policy boundaries."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Operating rules",
          "anchor": "commerceFulfillmentCoreSourceMap-6-operating-rules"
        },
        {
          "kind": "paragraph",
          "text": "Every fulfillment extension should declare its stable code, owning module, supported states, retry behavior, and operator evidence before it is enabled for a tenant. Import data can seed carriers, rules, and policies, but services must still validate whether an action is currently allowed. Axis can expose commands such as retry or approve return only when the backend reports that the command is available."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Common mistakes",
          "anchor": "commerceFulfillmentCoreSourceMap-7-common-mistakes"
        },
        {
          "kind": "unordered-list",
          "items": [
            "Treating Fulfillment Core as product, payment, or identity authority.",
            "Calling a carrier before readiness checks pass.",
            "Showing raw carrier errors to customers.",
            "Creating return execution without original order and receipt evidence.",
            "Adding provider-specific logic without tests and operator recovery data."
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Verification",
          "anchor": "commerceFulfillmentCoreSourceMap-8-verification"
        },
        {
          "kind": "paragraph",
          "text": "Run fulfillment customer policy, integration readiness, and return execution contracts. In a fresh schema, place a controlled order, start fulfillment, force a carrier failure, retry, and run a return path. Production readiness requires safe status, source traceability, operator evidence, and QA proof that failed execution does not corrupt order state."
        },
        {
          "kind": "paragraph",
          "text": "Paths in this source map are relative to the fulfillmentCore module. Its optional documentation pack supplies guidance and CMS records only; it does not install carriers, create orders, grant operator permissions or qualify an external fulfillment integration."
        },
        {
          "kind": "paragraph",
          "text": "ITEM delivery currently has no authenticated original Shipment allocation receipt source. Its exported evidence owner always refuses; physical dispatch/manual handover and generic DELIVERED tracking cannot be described as successful ITEM fulfillment. Read fulfillment.shipping-management#fulfillment-item-delivery-boundary for exact limits and the non-mutating refusal flow. Source coverage and isolated tests are not installed or native E2E qualification. A separately selected SIMULATION evaluator exercises existing merchant orchestration without physical delivery, inventory or receipt issuance. Its SIM: handles, SIMULATED_ITEMS stage and verified:false/immutable:false result must not be promoted by a generic workflow DELIVERED status. Read fulfillment.shipping-management#fulfillment-local-item-simulation and #fulfillment-sim-receipt-boundary. Already-redeemed benefit inverses remain disabled."
        }
      ],
      "searchText": "# Fulfillment Core Source Map\n\nFulfillment Core owns shipping, carrier execution, return execution, integration readiness, and customer-safe fulfillment actions. The broader Fulfillment page explains the business journey; this source map shows developers, operators, QA owners, and AI tools where the implementation lives. For beginners, this is the place where an order becomes work that can be picked, shipped, returned, or blocked with clear evidence.\n\n## Business problem\n\nThe business problem is trustworthy order execution. After checkout, the business must prove which carrier was selected, whether integration was ready, whether a shipment failed, and whether a return can be accepted. Fulfillment Core keeps execution state near the services that own fulfillment behavior, while product, payment, and identity authority stay in their own modules.\n\n## Source map\n\n| Area | Source location |\n| --- | --- |\n| Fulfillment Core module | `.` |\n| Schemas and routes | `src/schemas/schemas.js`, `src/router/routers.js` |\n| Customer controller | `src/controller/defaultFulfillmentCustomerController.js` |\n| Lifecycle and operations | `src/service/defaultFulfillmentLifecycleService.js`, `src/service/defaultFulfillmentOperationService.js` |\n| Carrier execution | `src/service/defaultCarrierExecutionService.js` |\n| Return execution | `src/service/defaultFulfillmentReturnExecutionService.js` |\n| Reviewed physical Order reversal and manual operations | `src/service/defaultPhysicalOrderReversalService.js`, `src/controller/defaultPhysicalFulfillmentController.js` |\n| Connected physical owner contract and adverse tests | `llm/contracts/physical-order-reversal.md`, `test/physicalOrderReversalContract.test.js` |\n| Readiness checks | `src/service/defaultFulfillmentIntegrationReadinessService.js` |\n| Contract tests | `test` |\n| ITEM delivery evidence refusal boundary | src/service/defaultFulfillmentItemDeliveryEvidenceService.js, llm/contracts/verified-item-delivery.md, test/fulfillmentItemDeliveryEvidenceContract.test.js |\n| Explicit deployment-selected ITEM simulation | src/service/defaultFulfillmentItemSimulationService.js, config/properties.js, test/fulfillmentItemSimulationContract.test.js; simulated/unverified/nonimmutable projection only |\n\n## Execution flow\n\n```mermaid\nflowchart TD\n  Order[Original Order and retained consignment] --> Policy[Explicit Store selection and current Profile employee scope]\n  Policy --> Dispatch[Reviewed manual handover]\n  Dispatch --> Stock[Inventory original hold SHIP proof]\n  Stock --> Shipment[Owner-issued shipment]\n  Policy --> Approval[Reviewed Order cancellation or return approval]\n  Approval --> Physical[Physical prepare and consignment CAS lock]\n  Shipment --> Physical\n  Physical --> Receipt[Return only: full actual receipt and inspection]\n  Physical --> Cancel[Cancellation only: pre-dispatch original holds]\n  Receipt --> Settle[Inventory atomic original-stock reversal]\n  Cancel --> Settle\n  Settle --> Payment[Payment original-capture refund]\n  Payment --> Complete[Physical and Order completion or retained reconciliation]\n```\n\n## Contract\n\nFulfillment Core records identify original Order, consignment, owner-issued shipment, actual package receipt, immutable inspection and safe recovery state without duplicating catalogue, Payment or Profile authority. The reviewed physical bridge is DefaultPhysicalOrderReversalService, not the legacy convenience return-record writer. Generic lifecycle actions and body-supplied shipment/inspection fields cannot substitute for its retained evidence. Read fulfillment.shipping-management, physical-cancellation-return-owner-bridge and physical-return-receipt-inspection for the full business process. Manual attestation, offline carrier conformance and live provider qualification are different evidence classes.\n\n```js\nconst receiptCommand = {\n  confirmed: true,\n  reason: 'Returned package physically received and reviewed',\n  receiptReference: 'actual-package-reference',\n  lines: [{ reservationCode: 'original-order:original-entry', quantity: '1' }]\n};\n// Submit against the original approved return case after actual reception.\n// The command is a manual attestation, not a replacement shipment or approval.\n```\n\n## Customization and extension guidance\n\nDevelopers can add carrier adapters, warehouse allocation rules, return inspection policies, integration readiness checks, customer-facing actions, or operator recovery commands. Business users should see fulfillment progress, blocked setup, and safe retry actions through Axis. Operators need production evidence for integration status, retry count, carrier reference, and return receipt. QA should test successful execution, blocked readiness, carrier failure, retry, return approval, and customer policy boundaries.\n\n## Operating rules\n\nEvery fulfillment extension should declare its stable code, owning module, supported states, retry behavior, and operator evidence before it is enabled for a tenant. Import data can seed carriers, rules, and policies, but services must still validate whether an action is currently allowed. Axis can expose commands such as retry or approve return only when the backend reports that the command is available.\n\n## Common mistakes\n\n- Treating Fulfillment Core as product, payment, or identity authority.\n- Calling a carrier before readiness checks pass.\n- Showing raw carrier errors to customers.\n- Creating return execution without original order and receipt evidence.\n- Adding provider-specific logic without tests and operator recovery data.\n\n## Verification\n\nRun fulfillment customer policy, integration readiness, and return execution contracts. In a fresh schema, place a controlled order, start fulfillment, force a carrier failure, retry, and run a return path. Production readiness requires safe status, source traceability, operator evidence, and QA proof that failed execution does not corrupt order state.\n\nPaths in this source map are relative to the fulfillmentCore module. Its optional documentation pack supplies guidance and CMS records only; it does not install carriers, create orders, grant operator permissions or qualify an external fulfillment integration.\n\nITEM delivery currently has no authenticated original Shipment allocation receipt source. Its exported evidence owner always refuses; physical dispatch/manual handover and generic DELIVERED tracking cannot be described as successful ITEM fulfillment. Read fulfillment.shipping-management#fulfillment-item-delivery-boundary for exact limits and the non-mutating refusal flow. Source coverage and isolated tests are not installed or native E2E qualification. A separately selected SIMULATION evaluator exercises existing merchant orchestration without physical delivery, inventory or receipt issuance. Its SIM: handles, SIMULATED_ITEMS stage and verified:false/immutable:false result must not be promoted by a generic workflow DELIVERED status. Read fulfillment.shipping-management#fulfillment-local-item-simulation and #fulfillment-sim-receipt-boundary. Already-redeemed benefit inverses remain disabled.\n",
      "previous": {
        "title": "Release and Upgrade Compatibility",
        "route": "/docs/framework/framework-release-upgrade-compatibility"
      },
      "next": {
        "title": "Domain Commerce Accelerator Source Map",
        "route": "/docs/framework/accelerators-domain-commerce-source-map"
      },
      "source": {
        "repository": "nodics.ai",
        "functionalModule": "nodics.commerce",
        "technicalModule": "fulfillmentCore",
        "owner": "fulfillmentCore",
        "sourcePath": "data/docs-v001/records/documentation/fulfillmentCoreDocumentationRelease004ComponentData.js",
        "path": "data/docs-v001/records/documentation/fulfillmentCoreDocumentationRelease004ComponentData.js",
        "wordCount": 797,
        "checksum": "8a79bd50e35645351b7f2394656548c990999541c962c6c3d8d66c6d23986fd5"
      },
      "slug": "commerce-fulfillment-core-source-map",
      "locale": "en",
      "navigationGroup": "Shipping and Fulfillment Flow",
      "navigationGroupCode": "shipping-and-fulfillment-flow",
      "navigationGroupOrder": 10,
      "navigationOrder": 20,
      "references": [
        {
          "documentId": "fulfillment.shipping-management",
          "owner": "fulfillmentCore"
        },
        {
          "documentId": "commerce.data-authoring-fulfillment",
          "owner": "nodics.docs"
        },
        {
          "documentId": "commerce.payment-provider-boundaries",
          "owner": "paymentCore"
        },
        {
          "documentId": "fulfillment.shipping-management",
          "owner": "fulfillmentCore",
          "anchor": "fulfillment-item-delivery-boundary"
        },
        {
          "documentId": "fulfillment.shipping-management",
          "owner": "fulfillmentCore",
          "anchor": "fulfillment-local-item-simulation"
        }
      ]
    },
    "active": true
  }
};
