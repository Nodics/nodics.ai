/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module promotion/test/fixtures/promotionDocumentationFrozen005/docs-v001/records/documentation/promotionDocumentationRelease005ComponentData
 * @description Retains article components, ordered content blocks and their source references for historical publication comparisons.
 * @owner promotion
 * @layer test
 * @override Use a successor fixture to review changed content. Preserve the exact historical member for checksum replay.
 */
/** @description Canonical promotion documentation CMS records; business setup remains independently selectable. */
module.exports = {
  "record0": {
    "code": "nodicsDocsComponentpromotionCampaignsCouponIssuance",
    "typeCode": "nodicsDocumentationArticleComponentType",
    "renderer": "documentation.component.article",
    "accessMode": "PUBLIC",
    "properties": {
      "code": "promotion.campaigns-coupon-issuance",
      "title": "Promotion Campaigns and Secure Coupon Issuance",
      "route": "/docs/framework/promotion-campaigns-coupon-issuance",
      "section": "pricing-promotions-and-tax",
      "sectionTitle": "Pricing, Promotions, and Tax",
      "group": "pricing-promotions-and-tax",
      "groupTitle": "Pricing, Promotions, and Tax",
      "parentId": "pricing-promotions-and-tax",
      "hierarchyPath": [
        "Pricing, Promotions, and Tax",
        "Promotion Campaigns and Secure Coupon Issuance"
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
      "summary": "Prepare approved campaign policy, admit live budgets, issue encrypted coupon stock, and replay original setup safely without replenishing spent or sold units.",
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
        "inventory.stock-management",
        "commerce.cart-order",
        "commerce.payment-provider-boundaries",
        "security.identity-access-governance",
        "cart.customer-intent-calculation",
        "digital.purchase-delivery-reveal",
        "fulfillment.shipping-management"
      ],
      "sourceEvidence": [
        "src/service/defaultPromotionSetupContributionService.js",
        "src/service/defaultPromotionBudgetAdmissionService.js",
        "src/service/defaultCouponSecureIssuanceService.js",
        "src/service/defaultCouponSecureRevealService.js",
        "src/service/defaultCouponSellerAuthorizationService.js",
        "src/service/defaultPromotionOperationService.js",
        "src/service/defaultPromotionPublicationService.js",
        "src/interceptors/interceptors.js",
        "src/schemas/schemas.js",
        "config/properties.js",
        "llm/contracts/accelerator-setup-contributions.md",
        "llm/contracts/issuer-seller-and-merchant-benefits.md",
        "test/promotionSetupContributionContract.test.js",
        "test/couponSecureIssuanceContract.test.js",
        "test/promotionIssuerAuthorityContract.test.js",
        "test/purchasedCouponLifecycleContract.test.js",
        "src/service/defaultPromotionMerchantScopeService.js",
        "src/service/defaultPromotionCouponBudgetService.js",
        "src/service/defaultPromotionBudgetMutationService.js",
        "llm/contracts/coupon-bound-issuer-budget.md",
        "test/promotionMerchantScopeContract.test.js",
        "test/promotionDelegatedCouponBudgetContract.test.js",
        "src/service/defaultPromotionItemBenefitService.js",
        "llm/contracts/verified-item-benefits.md",
        "test/promotionItemBenefitContract.test.js",
        "test/promotionItemSimulationContract.test.js",
        "test/promotionUsedBenefitReversalDisabledContract.test.js",
        "src/service/defaultCouponOfferService.js",
        "src/service/defaultCouponOfferAllocationService.js",
        "src/service/defaultCouponRedeemerParticipationService.js",
        "src/service/defaultCouponAcquisitionReportingService.js",
        "llm/contracts/coupon-offers-and-acquisition.md"
      ],
      "visualRequirements": [
        "diagram",
        "configuration-table",
        "code-example",
        "troubleshooting-matrix",
        "source-map-table"
      ],
      "searchKeywords": [
        "promotion.campaigns-coupon-issuance",
        "promotion",
        "original-replay",
        "scope",
        "recovery"
      ],
      "topicKeywords": [
        "Promotion Campaigns and Secure Coupon Issuance",
        "Commerce owner evidence"
      ],
      "headings": [
        {
          "text": "Immutable coupon offers, supply and purchasing rights",
          "anchor": "promotion-governed-coupon-offers",
          "level": 2
        },
        {
          "text": "Accepted redemption scopes and private acquisition reporting",
          "anchor": "promotion-coupon-participation-reporting",
          "level": 2
        },
        {
          "text": "Coupon delivery ownership and source qualification",
          "anchor": "promotion-coupon-delivery-verification",
          "level": 2
        },
        {
          "text": "Business context and reader paths",
          "anchor": "promotion-business-context",
          "level": 2
        },
        {
          "text": "Policy versus live budget and issued stock",
          "anchor": "promotion-policy-live-budget",
          "level": 2
        },
        {
          "text": "Exact setup contribution and JSON contract",
          "anchor": "promotion-setup-contract",
          "level": 2
        },
        {
          "text": "First-use budget admission and original replay",
          "anchor": "promotion-budget-admission",
          "level": 2
        },
        {
          "text": "Purpose keys and atomic secure issuance",
          "anchor": "promotion-secure-issuance",
          "level": 2
        },
        {
          "text": "Purchase, quote, redemption and reversal boundaries",
          "anchor": "promotion-purchase-redemption",
          "level": 2
        },
        {
          "text": "Exact issuer merchant authority, not owner switching",
          "anchor": "promotion-issuer-merchant-scope",
          "level": 2
        },
        {
          "text": "Coupon-bound issuer benefit COMMIT and inverse boundary",
          "anchor": "promotion-coupon-bound-benefit-accounting",
          "level": 2
        },
        {
          "text": "ITEM rights: VERIFIED delivery versus explicit simulation",
          "anchor": "promotion-local-item-simulation",
          "level": 2
        },
        {
          "text": "Already-redeemed benefits: inverse remains disabled",
          "anchor": "promotion-used-benefit-inverses-disabled",
          "level": 2
        },
        {
          "text": "Failure and recovery matrix",
          "anchor": "promotion-recovery",
          "level": 2
        },
        {
          "text": "Customization and extension",
          "anchor": "promotion-customization",
          "level": 2
        },
        {
          "text": "Source map and evidence limits",
          "anchor": "promotion-source-map",
          "level": 2
        },
        {
          "text": "Common mistakes",
          "anchor": "promotion-common-mistakes",
          "level": 2
        },
        {
          "text": "Verification",
          "anchor": "promotion-verification",
          "level": 2
        }
      ],
      "blocks": [
        {
          "kind": "heading",
          "level": 2,
          "text": "Immutable coupon offers, supply and purchasing rights",
          "anchor": "promotion-governed-coupon-offers"
        },
        {
          "kind": "paragraph",
          "text": "The governed couponOffer is authored through the existing Promotion draft owner and published through normal governance. Benefits, conditions, acquisition requirements, supply and terms become immutable at creation, including across successor versions. Existing metadata correction remains separate. Prefill returns unsaved reusable content for a new identity, never existing stock, purchase history, approvals or accepted participation."
        },
        {
          "kind": "paragraph",
          "text": "Supply is LIMITED with a positive quantity or UNLIMITED without quantity. A finite offer limit is global across its technical batches, not a Store quota. Optional ownerLimit is lifetime per typed purchasing Customer or Enterprise, not per Employee. Reservations count against available supply and allowance; confirmed sale atomically commits them. Redemption, expiry and withdrawal do not restore completed allowance. Unlimited issuance securely creates one unit per original command and does not require a technical batch selected by the buyer."
        },
        {
          "kind": "paragraph",
          "text": "Requirements are REWARDS, CERTIFICATES or BOTH, with only applicable Pricing references and certificate criteria. Certificate quantity/category/milestone and optional brand/model restrictions are checked by the certificate owner. Promotion does not own certificate facts or calculate reward balances. Digital coordinates prepared inputs, reservation, confirmed consideration, sale and failure recovery through existing Checkout and Waste owners."
        },
        {
          "kind": "paragraph",
          "text": "Purchased purchasePolicy version 2 freezes FIXED absolute expiry or explicit NONE, original typed owner, benefits, requirements, terms and accepted scopes. Completed purchases are final: no refund, transfer or allowance restoration. Version-1 purchase-relative expiry and refund paths below remain historical separate contracts, not overrides of version-2 finality. No-expiry presentation must say No expiry and must never enter an expiry-reminder sweep."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Accepted redemption scopes and private acquisition reporting",
          "anchor": "promotion-coupon-participation-reporting"
        },
        {
          "kind": "paragraph",
          "text": "Issuer AUTHORIZE and redeemer ACCEPT are separate governed participation commands with expectedRevision and stable commandReference. Selected Store scope or ALL_ELIGIBLE scope is retained at purchase. Acceptance checks Store ownership; fresh Profile staff authority and DENY still apply at redemption. WITHDRAW stops new acquisitions without deleting already-purchased rights. QR and manual entry share validation, and only explicit merchant confirmation consumes a right."
        },
        {
          "kind": "paragraph",
          "text": "The retained receipt distinguishes issuer, actual redeemer, Store, Employee and purchasing owner. With integrated merchant benefits disabled and Digital's effective standard merchant-screen provider explicitly selected, authorized staff may mark an externally used monetary or ITEM coupon redeemed, including at an accepted other Enterprise. Fresh staff/outlet authority, retained participation, exact terms, expiry and single-use guards remain mandatory. The receipt is staff attestation only, not independently verified delivery or discount application; Nodics performs no delivery, bill calculation or automatic reimbursement/settlement in this flow. Integrated item/priced fulfillment remains separate and requires its own qualified evidence; missing evidence cannot fall back to staff recording."
        },
        {
          "kind": "paragraph",
          "text": "DefaultCouponAcquisitionReportingService.refresh consumes complete bounded canonical Digital purchase/redemption history under a stable snapshot and source coverage, then persists a private projection. Reporting is New/Returning THROUGH the selected channel, not claims about a partner CRM. An Enterprise purchaser counts once regardless of acting Employees. Missing owner/history remains Unknown; late authoritative events reclassify the affected history."
        },
        {
          "kind": "paragraph",
          "text": "The acquisition-report API returns issuer campaign aggregates or redeemer New/Returning/Unknown aggregates only. Small or unknown-owner cells protect related counts with null and PROTECTED, never a misleading zero. No owner IDs, contacts, tokens, raw rows, arbitrary outlet/date filters or alternate export bypass are allowed. dataUpdatedThrough is successful UTC source coverage; failed refresh preserves the prior projection."
        },
        {
          "kind": "paragraph",
          "text": "The public-safe couponIssuerMemberships(request, productCodes) port returns only canonical active issuer membership for eligible published coupon Products so Commerce Search can apply governed boosts. It is not private owner reporting or arbitrary campaign search authority. Axis authoring and acquisition-reporting workspaces use backend-owned presentation/help definitions; exports use the same protected reporting endpoint."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Coupon delivery ownership and source qualification",
          "anchor": "promotion-coupon-delivery-verification"
        },
        {
          "kind": "paragraph",
          "text": "Digital owns expiry source/timing and current purchase evidence; Profile owns current typed recipient selection and preferences; Communication owns durable delivery, frozen rendering and retries. Promotion supplies current coupon rights/status and does not create another outbox, contact registry or schedule. Fixed-expiry eligible purchases can enter the inert Digital couponExpirySweep; NONE cannot. See the existing Digital Purchase, Delivery and Private Reveal article for delivery and configuration contracts."
        },
        {
          "kind": "paragraph",
          "text": "Focused owner tests prove immutable offers, atomic counters, persisted acquisition, privacy and the actual Digital/Waste callback composition with isolated generated storage/transport. Distinct Enterprise buyer and issuer list/reveal is source-tested. These results do not claim installed transaction/index qualification, live providers, activated schedules or browser/end-to-end acceptance. CMS source edits preserve document identities and do not import or publish documentation or business releases."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Business context and reader paths",
          "anchor": "promotion-business-context"
        },
        {
          "kind": "paragraph",
          "text": "A promotion is an approved commercial promise; coupon stock is a finite operational resource used to deliver that promise. A business can publish a discount policy without issuing a single recoverable coupon, and can issue opening stock without selling or redeeming it. Keep those decisions separate so a catalog repair cannot reset spend, regenerate sold tokens, or grant a buyer rights that were never purchased. This guide documents the implemented Promotion setup owners and their guarded handoffs, not a guarantee that every deployment or external provider is qualified."
        },
        {
          "kind": "table",
          "headers": [
            "Reader",
            "Decision supported",
            "Starting point"
          ],
          "rows": [
            [
              "Business evaluator",
              "Understand campaign cost, finite supply and auditable replay",
              "Policy versus live budget"
            ],
            [
              "Business user",
              "Select reviewed campaign terms and inspect remaining stock",
              "Admission and safe replay"
            ],
            [
              "Administrator and operator",
              "Prove scope, installed persistence and private key readiness",
              "Prerequisite and recovery tables"
            ],
            [
              "Beginner partner developer",
              "Place immutable instructions in the accelerator or customer business pack",
              "Exact JSON contract"
            ],
            [
              "Framework maintainer and QA",
              "Exercise installed guards and owner tests without manufacturing receipts",
              "Source map and verification"
            ],
            [
              "AI tool",
              "Follow canonical module ownership and preserve current evidence",
              "Customization and common mistakes"
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "Promotion owns campaign policy, coupon batches, coupon lifecycle, discount decisions and live consumption evidence. Pricing owns price selection and exact money. Product owns the offer and retained catalog identity. Cart asks for non-reserving decisions; Checkout commits owners during placement. DigitalCore owns the purchased entitlement/delivery coordination; Payment owns financial receipts. Profile supplies signed human/customer scope and Enterprise relationships. A display name, documentation reference, or catalog entry never grants those permissions."
        },
        {
          "kind": "paragraph",
          "text": "The lifecycle CAS now preserves encrypted issuance in place. DefaultPromotionOperationService.commitLifecycleCoupon rejects any supplied change or clearing of protectedToken, secureIssuance or secureIssuanceCode with ERR_PROMOTION_SECURE_ISSUANCE_UNCONFIRMED. Equal original fields are omitted from the generated mutation, not rewritten. The private seller write owner, secure generated guard, exact tenant/enterprise/code/revision/status selector and fresh successor readback remain required. This lets the actual guarded claim/redemption path operate without weakening generic encrypted-record write protection. The actual secure-guard regression verifies both owner guards and confirms ordinary generic writes remain excluded; it is isolated source evidence, not installed monetary or native acceptance."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Policy versus live budget and issued stock",
          "anchor": "promotion-policy-live-budget"
        },
        {
          "kind": "table",
          "headers": [
            "Layer",
            "Authoritative record or owner",
            "What it must not do"
          ],
          "rows": [
            [
              "Reviewed policy",
              "Activated Store-specific Promotion root and retained fingerprint",
              "Read a mutable draft when the mapped root is unavailable"
            ],
            [
              "Live campaign",
              "Promotion budget admission receipt and current spent/revision",
              "Reset consumption to the published opening limit"
            ],
            [
              "Issuance intent",
              "Immutable promotionSetup.json selected through nImport",
              "Contain raw tokens, ciphertext, actor overrides or pre-owned stock"
            ],
            [
              "Issued units",
              "Atomic couponBatch secureIssuance plus encrypted coupon aggregates",
              "Become ordinary importable snapshots"
            ],
            [
              "Cart quote",
              "Promotion quote and immutable decision evidence",
              "Consume campaign budget or reserve a unit"
            ],
            [
              "Order commitment",
              "Promotion apply and redemption/ledger evidence",
              "Treat an unconfirmed acknowledgement as committed spend"
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "Promotion compares the request tenant with the signed tenant before it asks the publication owner about a Store. A mismatch stops the request before that lookup, including on the compatibility path. The adopted Store rollout supplies the exact roots. Every activated campaign must be ACTIVE and match the signed Enterprise, tenant, promotion code, root and policy fingerprint. The live campaign supplies consumption. When governed delivery is unselected, the existing compatibility path may read ACTIVE campaigns in the request scope. It excludes budget-admitted rows because they carry live consumption only."
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart TD\n  Policy[Reviewed campaign policy] --> Approvals[Existing publication governance]\n  Approvals --> Activated[Exact activated Store root]\n  Pack[Explicit immutable business pack] --> Reader[nImport validates release identity and all bytes]\n  Reader --> Preflight[Promotion preflights all campaigns and batches]\n  Activated --> Preflight\n  Preflight --> Budget[Insert-only opening budget with receipt]\n  Budget --> Issue[Atomic encrypted batch issuance]\n  Issue --> Stock[Finite original units]\n  Stock --> Cart[Non-reserving availability and quote]\n  Cart --> Checkout[Checkout reserves then commits domain owners]"
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Exact setup contribution and JSON contract",
          "anchor": "promotion-setup-contract"
        },
        {
          "kind": "paragraph",
          "text": "A reusable accelerator owns its business choices; a customer project owns intentional application choices. Put promotionSetup.json in the selected sample release, not in this documentation pack. Declare a DATA_RELEASE with selectionPolicy EXPLICIT, dataType sample, destinationRole COMMERCE, lifecycle OPERATIONAL_VERSIONED and installer PROMOTION_CAMPAIGN_ISSUANCE. The existing data.dataReleases.installers map dispatches to DefaultPromotionSetupContributionService. Selecting documentation alone must never install campaigns, stock, Products or CMS business content."
        },
        {
          "kind": "code",
          "language": "json",
          "text": "{\n  \"campaigns\": [{\n    \"promotionCode\": \"reviewedCampaign\",\n    \"storeCode\": \"reviewedStore\",\n    \"rootCode\": \"reviewedRoot\",\n    \"policyFingerprint\": \"<exact 64 lowercase hexadecimal characters>\",\n    \"commandReference\": \"openingCampaign001\"\n  }],\n  \"couponBatches\": [{\n    \"promotionCode\": \"reviewedCampaign\",\n    \"batchCode\": \"openingBatch001\",\n    \"quantity\": 100,\n    \"commandReference\": \"openingIssuance001\"\n  }]\n}"
        },
        {
          "kind": "paragraph",
          "text": "This is a shape example, not executable seed data: replace the fingerprint using the reviewed exact source policy captured by DefaultPromotionPublicationService.capturePolicy and its fingerprint member. Source version, revision, dates and Enterprise references must match the retained publication. Do not hash a release wrapper, mutable live counter or hand-assembled runtime approximation. The fixed nImport readContributionPayload reader requalifies the complete contribution and containment before returning detached JSON; this installer never loads arbitrary JavaScript paths."
        },
        {
          "kind": "table",
          "headers": [
            "Field or limit",
            "Required contract",
            "Failure meaning"
          ],
          "rows": [
            [
              "Top-level object",
              "Exactly campaigns and couponBatches",
              "Extra fields are not deployment overrides"
            ],
            [
              "Campaign fields",
              "Exactly promotionCode, storeCode, rootCode, policyFingerprint, commandReference",
              "Missing provenance cannot be reconstructed from latest state"
            ],
            [
              "Identifiers",
              "Campaign and batch instruction identifiers use A-Z, a-z, 0-9, underscore, dot, colon or hyphen; 1-128 characters",
              "Malformed commands reject before writes"
            ],
            [
              "Campaign count",
              "At least one; configured maximumCampaignsPerContribution defaults 50, hard ceiling 50",
              "Later layers can narrow, not silently expand"
            ],
            [
              "Batch fields",
              "Exactly promotionCode, batchCode, quantity, commandReference",
              "Tokens and provider overrides are forbidden"
            ],
            [
              "Batch count and quantity",
              "At most 50 intents; each integer quantity 1-1000",
              "Fractional, empty or oversized issuance rejects"
            ],
            [
              "Uniqueness",
              "Distinct campaign codes, batch codes and batch command references; each batch references a campaign in the payload",
              "Duplicate or foreign bindings are ambiguous"
            ],
            [
              "Scope",
              "Tenant, Enterprise and actor derive from signed management authority",
              "Payload does not grant commerce.promotion.manage"
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "First-use budget admission and original replay",
          "anchor": "promotion-budget-admission"
        },
        {
          "kind": "paragraph",
          "text": "All campaign and coupon preflights finish before the first campaign mutation. On first use the budget owner requires no existing operational history, then inserts spent zero together with its opening receipt in one generated insert-only operation. The effective schema must be unversioned, declare the receipt and private guards, avoid managed-counter save semantics, and prove an unconditional installed unique code index. Declared metadata and configuration flags are insufficient. Failed history reads are not empty history; an old row with missing spent is not a fresh campaign."
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart TD\n  Plan[Qualified signed command] --> Existing{Existing campaign?}\n  Existing -->|No| History[Require no ledger redemption batch or coupon history]\n  History --> Insert[Atomic insert-only counter and opening receipt]\n  Insert --> Verify[Fresh exact owner readback]\n  Existing -->|Yes exact receipt| Replay[Return current spent and revision]\n  Existing -->|Yes unmanaged or conflicting| Refuse[Reject and inspect original authority]\n  Verify --> Receipt[Verified admission]\n  Replay --> Preserve[Preserve original actor and later consumption]"
        },
        {
          "kind": "paragraph",
          "text": "Replay belongs to the original pack intent and scope, not to one operator. A different currently authorized operator can inspect the same immutable selection, but the receipt retains the original actor and source checksum. Changed policy, command, quantity or provenance conflicts; it is not an invitation to initialize another budget. Lost insert acknowledgement requires exact readback. Unique insertion plus retained evidence resolves an identical concurrent command; conflicting commands reject. A pack with multiple campaigns is not one distributed transaction: earlier verified inserts can remain if a later command fails."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Purpose keys and atomic secure issuance",
          "anchor": "promotion-secure-issuance"
        },
        {
          "kind": "paragraph",
          "text": "Coupon recovery requires reversible protection, not a one-way token hash. Promotion generates independent 256-bit random tokens in private owner memory, retains canonical hashes and nSystem-authenticated AES-256-GCM envelopes on coupon aggregates, and returns only secret-free setup evidence. couponBatch.secureIssuance binds the immutable original command, actor, creation time and complete unit proof. There is no plaintext issuance response, exportable code list, alternate vault or startup-generated replacement stock."
        },
        {
          "kind": "table",
          "headers": [
            "Prerequisite",
            "Owning control",
            "Operator obligation"
          ],
          "rows": [
            [
              "Private request capture",
              "Existing request privacy and qualified console/upstream capture paths",
              "Verify capture is disabled for private operations; do not infer readiness from a key"
            ],
            [
              "Purpose material",
              "secretProtection.purposes.PROMOTION_COUPON_TOKEN",
              "Provision NODICS_PROMOTION_COUPON_TOKEN_KEY privately; null fallback is refusal"
            ],
            [
              "Key rotation",
              "nSystem activeKeyId and historical key resolution",
              "Keep original key IDs and exact historical bytes; back up separately from business data"
            ],
            [
              "Atomic persistence",
              "One opaque generated transaction for batch receipt and all coupons",
              "Qualify actual topology/transaction support, not only schema flags"
            ],
            [
              "Uniqueness",
              "Installed unconditional batch/coupon code indexes and tenant/tokenHash uniqueness",
              "Inspect database-owner evidence; never bypass conflicts"
            ],
            [
              "Private hooks",
              "Effective read protection and pre-save/update/remove guards",
              "Prevent generic manufacture, erasure, projection or export of private fields"
            ],
            [
              "Business relationship",
              "Retained issuerEnterpriseRef and vendorEnterpriseRef",
              "Self-issued scope or exact seller-consented issuance under the original signed issuer; references alone grant nothing"
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "The envelope binding includes tenant, issuer, vendor, promotion, batch, coupon identity, token hash and canonical intent digest. A historical key is needed to authenticate original retention on replay; merely finding ciphertext is not readiness. Losing a key requires recovery of that exact key, not reissue. nSystem owns encryption/envelope parsing; do not substitute the runtime-configuration encryptor, an OTP store or an API-key digest. Promotion must not print or receive resolved key bytes as data-pack content."
        },
        {
          "kind": "paragraph",
          "text": "When an issuer distributes through a different seller, consent administration requires the original human access session, commerce.coupon.seller.manage and fresh Profile scope. Every supplied signed or routed tenant/enterprise alias must agree; an empty conflicting alias is not a fallback. Profile responses are checked through at most seven wrappers, and both effective ALLOW and DENY arrays must be well formed with at most 1,000 combined rows. Failed or ambiguous envelopes, inconsistent scope counts and malformed denials refuse the whole operation. Relevant DENY wins, including wildcard capability denials and enterprise-qualified GLOBAL or TENANT scopes. Profile enterprise lookup requires exactly one matching active identity. Its business Tenant relationship is not the storage partition: an issuer registered for a different business Tenant is not rejected merely because Enterprise.tenant differs from the routed lookup tenant. Profile owns lookup isolation."
        },
        {
          "kind": "paragraph",
          "text": "For example, a current issuer employee with matching Enterprise scope may review a seller grant; a GLOBAL grant qualified for another enterprise or a revoked matching scope cannot authorize it. Inspection and management detach the original command and actor before owner reads, so changing the caller object during an asynchronous read cannot replace the reviewed seller. Secure delegated issuance retains the original consent revision, canonical issuer/vendor references and purpose-bound encrypted unit evidence. Expired, revoked or revoke/regrant consent refuses original receipt replay instead of creating replacement units. Current Profile checks and consent observations are not a distributed lock. Issuance, retained seller-policy reads and issuer management permission do not grant general vendor access or delegated campaign spending. The separate exact-unit MerchantScope bridge and coupon-bound COMMIT receiver below provide source integration only for the original purchased benefit under explicit original benefit consent; canonical RELEASE integration remains absent. These source checks are not proof of installed Profile, private persistence or native merchant acceptance."
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "sequenceDiagram\n  participant I as nImport\n  participant P as Promotion\n  participant K as nSystem key owner\n  participant DB as Generated transaction owner\n  I->>P: Exact selected issuance intent\n  P->>K: Assert fixed purpose and private readiness\n  P->>DB: Inspect original batch and complete units\n  alt Original exact batch exists\n    P->>K: Authenticate original envelopes and binding\n    P-->>I: Secret-free CURRENT receipt, no writes\n  else New qualified batch\n    P->>K: Protect independent random tokens\n    P->>DB: Atomic batch receipt and all encrypted units\n    P->>DB: Fresh exact readback\n    P-->>I: Verified original issuance receipt\n  end"
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Purchase, quote, redemption and reversal boundaries",
          "anchor": "promotion-purchase-redemption"
        },
        {
          "kind": "paragraph",
          "text": "Availability resolves an approved sourceProductCode campaign and generated batch through Promotion; caller batch selectors are not Product binding. Cart receives non-reserving availability and quote evidence. Checkout later reserves exact units with original entry identity, captures through Payment, and confirms sale/delivery with DigitalCore. A coupon required for a discount can additionally require current purchased ownership; adding a guessed code or matching display name does not satisfy it. Follow the linked Cart and DigitalCore guides rather than copying their orchestration here."
        },
        {
          "kind": "paragraph",
          "text": "Legacy fixed-window sale retains the approved campaign window intersected with any narrower original unit window. The separately qualified purchase-relative policy is not implicitly enabled to fill absent expiry. Replay preserves original sale time and retained rights. Budget reversal uses exact prior-spend revision comparison and fresh readback; missing consumption, over-release and uncertain writes reject instead of clamping or replenishing. Redemption/ledger recovery is not a distributed transaction guarantee. Order review, original Payment authority and digital owner preparation remain separate gates before refund completion."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Exact issuer merchant authority, not owner switching",
          "anchor": "promotion-issuer-merchant-scope"
        },
        {
          "kind": "paragraph",
          "text": "An issuer employee can fulfill an exact purchased coupon held in a different vendor enterprise only through DefaultPromotionMerchantScopeService and the canonical Digital merchant flow. The original signed human identity, bounded Bearer, technical tenant and issuer enterprise remain unchanged. Fresh Profile ALLOW/DENY and the verified redemption outlet are checked repeatedly. Private owner reads resolve exactly the presented token or original entitlement, secure batch/unit membership, protected-token fingerprint, active issuer/vendor identities and original seller-consent revision. General vendor lists, arbitrary issuer selectors and raw owner switching are not granted."
        },
        {
          "kind": "table",
          "headers": [
            "Boundary",
            "Required source authority",
            "Refused shortcut"
          ],
          "rows": [
            [
              "Exact purchased unit",
              "Coupon, vendor, buyer, Product, Order and sole entitlement match original secure issuance",
              "A friendly issuer name, copied request or guessed vendor selector"
            ],
            [
              "Operational consent",
              "Original active unexpired grant and completed selected distribution Store policy",
              "A new grant revision used to upgrade old stock"
            ],
            [
              "Mutation phase",
              "Digital private confirmation mints an in-flight command for the exact request, arguments and phase",
              "Read admission or a direct execute call used as write permission"
            ],
            [
              "Private persistence",
              "Fixed owner operations obtain separate Identity Governance system persistence context only after admission",
              "Replacing signed issuer authentication with vendor authentication"
            ],
            [
              "Lifecycle forwarding",
              "Exact claim/redeem child retains short-lived private Promotion identity; finally removes admission",
              "A cloned or retained command treated as authority"
            ]
          ]
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "sequenceDiagram\n  participant S as Signed issuer employee\n  participant D as Digital merchant confirmation\n  participant M as Promotion MerchantScope\n  participant P as Profile and private owners\n  S->>D: Original token or entitlement and verified outlet\n  D->>P: Current staff scope with original Bearer\n  D->>M: Exact private unit admission\n  M->>P: Original issuance, consent and purchase checks\n  D->>D: Canonical confirmed flow and private phase command\n  D->>M: Fixed marker, claim, receipt or redeem action\n  M->>P: Recheck identity and phase before effects\n  M-->>D: Exact owner evidence, never a vendor session"
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Coupon-bound issuer benefit COMMIT and inverse boundary",
          "anchor": "promotion-coupon-bound-benefit-accounting"
        },
        {
          "kind": "paragraph",
          "text": "Distribution consent alone does not authorize benefit spending. A newly reviewed GRANT must explicitly retain benefitConsumption: ISSUED_COUPON_BENEFIT_V1 on the original consent revision under fresh issuer management authority and the actual installed Distribution.assertInstalled owner. Omitting the purpose remains distribution-only; imported data, management permission, readiness flags and this guide cannot upgrade existing grants. REVOKE preserves the original purpose; a changed or regranted revision cannot revive previously issued stock. This purpose authorizes only the monetary benefit of the original securely issued purchased coupon, not general issuer campaign accounting."
        },
        {
          "kind": "table",
          "headers": [
            "Step",
            "Exact owner evidence and effect",
            "Current limit"
          ],
          "rows": [
            [
              "Confirmed flow",
              "Digital phases: VALIDATED marker, CLAIMABLE claim, PROVIDER_ACKNOWLEDGED receipt persistence, RECEIPT_CONFIRMED redeem",
              "Arbitrary direct callers cannot mint a phase"
            ],
            [
              "COMMIT handoff",
              "Reread original merchant receipt, target POS, buyer, verified outlet and original priced benefit; CLAIMED first use requires fresh independent pricing",
              "Distribution Store and redemption outlet are different coordinates"
            ],
            [
              "Atomic first use",
              "Qualified Promotion transaction fences unused CLAIMED coupon revision, inserts ledger receipt and CAS-updates issuer campaign spend/revision using original issuance/grant/policy/admission pins",
              "No vendor budget and no distributed transaction with Digital, Payment or fulfillment"
            ],
            [
              "Lifetime identity",
              "Contract-v2 COMMIT binds tenant, issuer, vendor and original coupon, not a fresh retry key",
              "Changing operation, target or amount cannot create a second charge"
            ],
            [
              "REDEEMED recovery",
              "Original persisted priced merchant evidence can recover only the exact existing COMMIT",
              "No first charge without actual original receipt"
            ],
            [
              "RELEASE receiver",
              "Inverse must reference actual original COMMIT and private canonical reversal evidence",
              "Receiver exists; current MerchantScope resolves COMMIT only, with no canonical RELEASE caller"
            ]
          ]
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "flowchart TD\n  Confirm[Canonical Digital confirmation] --> Receipt[Persist and reread original merchant receipt]\n  Receipt --> Purpose{Original grant has explicit benefit purpose}\n  Purpose -->|No| Refuse[Refuse new accounting]\n  Purpose -->|Yes| Handoff[Private original coupon benefit handoff]\n  Handoff --> Existing{Exact lifetime COMMIT exists}\n  Existing -->|Yes| Replay[Verify original receipt and accounting state]\n  Existing -->|No CLAIMED only| Tx[Promotion transaction: coupon fence, ledger insert, budget CAS]\n  Tx --> Redeem[Continue original coupon and entitlement redemption]\n  Tx -.-> Unknown[Later failure retains original recovery evidence]\n  Unknown -.-> Gap[No canonical RELEASE caller: no blind inverse]"
        },
        {
          "kind": "paragraph",
          "text": "Budget COMMIT can precede a later Digital/provider failure. Keep the original receipt, coupon revision, target, amount and command; spend totals or a browser banner are not confirmation. Do not invent a reversal command, blindly release after uncertain delivery, reactivate revoked consent to reverse or change retry identity to escape a conflict. The receiver defines an exact inverse but does not supply its missing canonical admission. Installed private hooks, indexes, transaction topology, actual Profile/consent and native merchant E2E remain uncompleted qualification gates. ITEM delivery is not qualified by monetary COMMIT."
        },
        {
          "kind": "paragraph",
          "text": "Continue with digital.purchase-delivery-reveal#digital-issuer-merchant-confirmation for confirmation and fulfillment.shipping-management#fulfillment-item-delivery-boundary for ITEM evidence. Source contracts coupon-bound-issuer-budget.md, issuer-seller-and-merchant-benefits.md and verified-item-benefits.md retain detailed authority rules. Later-loaded extensions may narrow admission but must preserve phase identity, original receipts, denial precedence, private transaction gates and explicit benefit purpose; never broaden consent into general issuer management."
        },
        {
          "kind": "heading",
          "level": 2,
          "anchor": "promotion-local-item-simulation",
          "text": "ITEM rights: VERIFIED delivery versus explicit simulation"
        },
        {
          "kind": "paragraph",
          "text": "DefaultPromotionItemBenefitService preserves the original purchased ITEM promise in both modes. An action contains benefitType:ITEM, exact items and only the optional benefitDescription, reasonCode and exclusionGroup fields. One to twenty unique SKU lines each require integer quantity 1-100 and unit EACH; retained campaign conditions require a nonempty unique bounded storeCodes list. Descriptions, monetary price fields, substitutions and choice sets cannot replace the approved bundle. Simulation never rewrites retained promises or their quantities, authorizes new issuance, replenishes units or changes refund rights."
        },
        {
          "kind": "table",
          "headers": [
            "Boundary",
            "VERIFIED mode",
            "SIMULATION mode"
          ],
          "rows": [
            [
              "Selection",
              "Default mode or omitted mode; merchantBenefits.enabled and qualified exactly true, callable selected delivery evaluator",
              "Enabled plus exact DefaultFulfillmentItemSimulationService; simulationSelected invokes its actual selected-environment allowlist admission; unknown modes refuse"
            ],
            [
              "Qualification",
              "Independently authenticated original delivery owner still required; current Framework real evaluator always refuses",
              "Does not require or set real qualified:true; no installed-persistence, staff, consent, Store or publication gate is bypassed"
            ],
            [
              "Raw owner proof",
              "eligible/verified/immutable:true, DELIVERED, ITEM_DELIVERY, FULFILLED_ITEMS",
              "eligible/simulated:true, verified/immutable:false, SIMULATED, ITEM_SIMULATION, SIMULATED_ITEMS"
            ],
            [
              "Receipt and outlet",
              "Original bounded reference, exact original identities/bundle, source hash/revision and positive Store revision",
              "SIM: original handle and the same binding; observed merchant Store revision is passed to Fulfillment, not guessed"
            ],
            [
              "Delivery time",
              "Parseable nonfuture deliveredAt no earlier than original soldAt",
              "deliveredAt must be absent; no physical receipt, stock movement or delivered quantity is asserted"
            ],
            [
              "Bound benefit",
              "Exact ITEM list, source integrity, outlet/revision and normalized deliveredAt",
              "Exact ITEM list, source integrity, outlet/revision, simulated:true, verified:false, sourceType:ITEM_SIMULATION; no monetary amount or deliveredAt"
            ]
          ]
        },
        {
          "kind": "paragraph",
          "text": "The simulator raw proof explicitly carries immutable:false. Promotion checks that false value before projecting its bound benefit; the projected benefit does not include an immutable field. Its deterministic sourceHash is correlation, not authentication or an immutable delivery receipt. The canonical Fulfillment section fulfillment.shipping-management#fulfillment-sim-receipt-boundary owns exact SIM: syntax, input limits, hash serialization and non-persistence behavior. A SIM: prefix alone is not admission. Reusable Framework defaults stay VERIFIED, disabled and unqualified; deliberate approved deployment selection belongs to the owning application/environment layer, never an application-named Framework default."
        },
        {
          "kind": "diagram",
          "language": "mermaid",
          "text": "sequenceDiagram\n  participant D as Digital merchant owner\n  participant P as Promotion ITEM owner\n  participant F as Fulfillment selected simulator\n  D->>P: Exact purchased coupon, staff scope and observed Store revision\n  P->>P: Retained ITEM rights and explicit simulator admission\n  P->>F: Detached original identities, SIM handle and exact bundle\n  F-->>P: SIMULATED_ITEMS, verified false, immutable false\n  P->>P: Recheck mode and every original selector, quantity and source field\n  P-->>D: Bound simulated ITEM benefit, no money or deliveredAt\n  D->>P: Exact private dispatcher revalidation at confirmation\n  Note over D,P: Existing protected receipt and redemption flow, not goods delivery"
        },
        {
          "kind": "paragraph",
          "text": "Promotion rechecks mode after the evaluator await and rejects promoted verified/immutable flags, DELIVERED/FULFILLED_ITEMS shape, an injected deliveredAt, changed Store revision, wrong scope, quantity or hash. VERIFIED mode cannot consume simulated evidence even when qualified is true. Digital confirmation must reuse the exact pricedAuthority object through Merchant.validateCoupon so original issuer-to-vendor admission is retained; a clone or direct Operation call loses that private identity. Staff confirmed:true acknowledges the reviewed command, not delivery. See digital.purchase-delivery-reveal#digital-local-item-simulation for public labels and original-command recovery."
        },
        {
          "kind": "heading",
          "level": 2,
          "anchor": "promotion-used-benefit-inverses-disabled",
          "text": "Already-redeemed benefits: inverse remains disabled"
        },
        {
          "kind": "paragraph",
          "text": "The approved local-demo scope intentionally excludes already-redeemed benefit reversals and budget replenishment. DefaultPromotionMerchantScopeService.resolveBudgetRequest admits only genuine in-flight COMMIT, never RELEASE, even with the genuine COMMIT object, explicit original benefit consent or a plausible inverse receipt. A defensive RELEASE receiver is not a usable caller or refund permission. ITEM redemption skips monetary coupon-bound budget consumption; simulated goods have no discountAmount or currency and cannot enter priced Cart settlement. No simulation approval enables a used-coupon refund, physical return or automatic compensation after an uncertain effect."
        },
        {
          "kind": "paragraph",
          "text": "Preserve the original protected merchant receipt, coupon, entitlement, outlet, source binding and command on interrupted confirmation. Exact replay/readback is recovery, not a newly authorized inverse. Unused purchase refunds and original-sale DIGITAL_OWNERSHIP refunds continue under their separate retained policies, Order approvals and canonical financial owners. Operators and AI tools must not revive consent, reset stock or issue a new receipt/key to turn an uncertain outcome into success."
        },
        {
          "kind": "paragraph",
          "text": "promotionItemSimulationContract.test.js exercises actual consumer/evaluator validation and promotion refusals with isolated configuration; promotionMerchantScopeContract.test.js covers the actual private issuer flow through claim, protected receipt, redemption, replay and safe queries. promotionUsedBenefitReversalDisabledContract.test.js proves genuine COMMIT cannot admit RELEASE and independently checks existing unused-refund behavior. These source fixtures are not native checkout, installed persistence, browser acceptance or real delivery. Later-layer customizations may narrow admission, never remove exact rights, simulation tags, private identity or the real qualification boundary."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Failure and recovery matrix",
          "anchor": "promotion-recovery"
        },
        {
          "kind": "table",
          "headers": [
            "Observed condition",
            "Safe action",
            "Never do"
          ],
          "rows": [
            [
              "Missing token owner/key readiness",
              "Resolve the typed ERR_PROMOTION_SETUP_TOKEN_OWNER_REQUIRED blocker and re-preflight same selection",
              "Enable a success flag or issue hash-only stock"
            ],
            [
              "Installed transaction/index/private-hook refusal",
              "Repair the owning model/provider boundary and verify installation",
              "Swap to generic upsert or disable guards"
            ],
            [
              "Earlier campaign/batch committed, later one failed",
              "Inspect receipts and replay same pinned release",
              "Delete successful records or select a new command to replenish"
            ],
            [
              "Lost batch commit acknowledgement",
              "Verify original complete unit set and authenticated envelopes",
              "Regenerate tokens from the requested quantity"
            ],
            [
              "Missing/extra unit or modified ciphertext",
              "Recover original evidence; retain unconfirmed state",
              "Treat truncated reads as complete stock"
            ],
            [
              "Sale consumed units before setup replay",
              "Preserve lifecycle and current consumption",
              "Reset SOLD/RESERVED to ACTIVE"
            ],
            [
              "Another operator retries",
              "Require current signed scope and preserve original actor",
              "Rewrite receipt provenance"
            ],
            [
              "Private reveal denied",
              "Inspect customer-safe entitlement/order references through their owners",
              "Log raw token, ciphertext or another buyer's existence"
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Customization and extension",
          "anchor": "promotion-customization"
        },
        {
          "kind": "paragraph",
          "text": "Partner developers extend the concrete Promotion capability in their later-loaded backend module; they do not modify framework source or introduce an alternate importer. Business records and immutable setup instructions belong to the owning accelerator/customer release. Later layers may narrow campaign counts, eligibility and exported owner checks while retaining nImport byte qualification, activated Store policy, signed scope, private writes, exact arithmetic and original replay. Canonical documentation remains an optional CONTENT_PACK, separately selected from business DATA_RELEASE sections."
        },
        {
          "kind": "paragraph",
          "text": "Deployment tooling owns private purpose-key material and backup policy. Store-specific roots, real commercial terms and intentional enablement belong in the appropriate later business/deployment layer. Do not copy a local accepted topology's readiness into another deployment, or turn a documentation sample into an authorization setting. A replacement owner must preserve request-private admission and fresh readback and prove a customization regression; a wrapper accepting caller policy, key bytes or stock snapshots is not a supported extension."
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Source map and evidence limits",
          "anchor": "promotion-source-map"
        },
        {
          "kind": "table",
          "headers": [
            "Source under Promotion",
            "Responsibility",
            "Evidence boundary"
          ],
          "rows": [
            [
              "defaultPromotionSetupContributionService.js",
              "Strict detached JSON, all-command preflight, existing installer dispatch",
              "No startup provisioning or whole-pack transaction"
            ],
            [
              "defaultPromotionBudgetAdmissionService.js",
              "Signed scoped first-use admission, original receipt replay",
              "Installed model/index/hooks required"
            ],
            [
              "defaultCouponSecureIssuanceService.js",
              "Atomic encrypted batch and original unit proof",
              "No actual external issuer/provider certification"
            ],
            [
              "defaultCouponSecureRevealService.js",
              "Final private purchased reveal checks and authenticated decryption",
              "No general export or durable reveal quota"
            ],
            [
              "defaultPromotionOperationService.js",
              "Quote, pool binding, coupon lifecycle, consumption and reversal",
              "Per-owner recovery must be inspected"
            ],
            [
              "defaultPromotionPublicationService.js",
              "Exact retained policy and Store roots",
              "Projection capture alone is not immutable-storage qualification"
            ]
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Common mistakes",
          "anchor": "promotion-common-mistakes"
        },
        {
          "kind": "unordered-list",
          "items": [
            "Importing live budget/coupon snapshots alongside reviewed policy instead of selecting immutable setup instructions.",
            "Treating a published campaign, stock existence, hash or reservation as permission to reveal a token.",
            "Regenerating a purpose key on startup or removing a historical key while original stock still exists.",
            "Repeating setup with a changed command to repair a partial failure and accidentally replenishing stock.",
            "Assuming source fixtures, offline Payment simulators, or documentation publication establish production financial execution.",
            "Placing reusable Promotion terms or secrets in frontend code, documentation records, or a composition-only module."
          ]
        },
        {
          "kind": "heading",
          "level": 2,
          "text": "Verification",
          "anchor": "promotion-verification"
        },
        {
          "kind": "paragraph",
          "text": "QA and AI tools should first validate this canonical seven-file CMS family, typed reference anchors and manifest hashes without selecting business setup. Then run the focused Promotion suites below in an isolated source test context. Cover new admission, unchanged original replay after spend/sale, another authorized operator, changed provenance, key loss, missing installed hooks/indexes, ambiguous acknowledgements and bounded complete reads. These tests use isolated owner/provider doubles; they prove source contracts, not a live database, capture path or financial provider."
        },
        {
          "kind": "code",
          "language": "bash",
          "text": "node --test nodics.commerce/modules/baseCommerce/modules/promotion/test/promotionSetupContributionContract.test.js nodics.commerce/modules/baseCommerce/modules/promotion/test/couponSecureIssuanceContract.test.js nodics.commerce/modules/baseCommerce/modules/promotion/test/purchasedCouponLifecycleContract.test.js"
        },
        {
          "kind": "paragraph",
          "text": "For controlled runtime acceptance, the operator must separately prove actual installed persistence, private key/capture readiness, signed management scope, exact approved Store roots and original receipts before first setup. Inspect secret-free campaign/batch status after replay and after actual customer consumption; counts and provenance must remain unchanged except legitimate business consumption. Record executed evidence separately from authored content. This guide does not authorize a reset, grant, key rotation, production issuance or automatic financial reversal."
        }
      ],
      "searchText": "# Promotion Campaigns and Secure Coupon Issuance\n\n## Immutable coupon offers, supply and purchasing rights\n\nThe governed couponOffer is authored through the existing Promotion draft owner and published through normal governance. Benefits, conditions, acquisition requirements, supply and terms become immutable at creation, including across successor versions. Existing metadata correction remains separate. Prefill returns unsaved reusable content for a new identity, never existing stock, purchase history, approvals or accepted participation.\n\nSupply is LIMITED with a positive quantity or UNLIMITED without quantity. A finite offer limit is global across its technical batches, not a Store quota. Optional ownerLimit is lifetime per typed purchasing Customer or Enterprise, not per Employee. Reservations count against available supply and allowance; confirmed sale atomically commits them. Redemption, expiry and withdrawal do not restore completed allowance. Unlimited issuance securely creates one unit per original command and does not require a technical batch selected by the buyer.\n\nRequirements are REWARDS, CERTIFICATES or BOTH, with only applicable Pricing references and certificate criteria. Certificate quantity/category/milestone and optional brand/model restrictions are checked by the certificate owner. Promotion does not own certificate facts or calculate reward balances. Digital coordinates prepared inputs, reservation, confirmed consideration, sale and failure recovery through existing Checkout and Waste owners.\n\nPurchased purchasePolicy version 2 freezes FIXED absolute expiry or explicit NONE, original typed owner, benefits, requirements, terms and accepted scopes. Completed purchases are final: no refund, transfer or allowance restoration. Version-1 purchase-relative expiry and refund paths below remain historical separate contracts, not overrides of version-2 finality. No-expiry presentation must say No expiry and must never enter an expiry-reminder sweep.\n\n## Accepted redemption scopes and private acquisition reporting\n\nIssuer AUTHORIZE and redeemer ACCEPT are separate governed participation commands with expectedRevision and stable commandReference. Selected Store scope or ALL_ELIGIBLE scope is retained at purchase. Acceptance checks Store ownership; fresh Profile staff authority and DENY still apply at redemption. WITHDRAW stops new acquisitions without deleting already-purchased rights. QR and manual entry share validation, and only explicit merchant confirmation consumes a right.\n\nThe retained receipt distinguishes issuer, actual redeemer, Store, Employee and purchasing owner. With integrated merchant benefits disabled and Digital's effective standard merchant-screen provider explicitly selected, authorized staff may mark an externally used monetary or ITEM coupon redeemed, including at an accepted other Enterprise. Fresh staff/outlet authority, retained participation, exact terms, expiry and single-use guards remain mandatory. The receipt is staff attestation only, not independently verified delivery or discount application; Nodics performs no delivery, bill calculation or automatic reimbursement/settlement in this flow. Integrated item/priced fulfillment remains separate and requires its own qualified evidence; missing evidence cannot fall back to staff recording.\n\nDefaultCouponAcquisitionReportingService.refresh consumes complete bounded canonical Digital purchase/redemption history under a stable snapshot and source coverage, then persists a private projection. Reporting is New/Returning THROUGH the selected channel, not claims about a partner CRM. An Enterprise purchaser counts once regardless of acting Employees. Missing owner/history remains Unknown; late authoritative events reclassify the affected history.\n\nThe acquisition-report API returns issuer campaign aggregates or redeemer New/Returning/Unknown aggregates only. Small or unknown-owner cells protect related counts with null and PROTECTED, never a misleading zero. No owner IDs, contacts, tokens, raw rows, arbitrary outlet/date filters or alternate export bypass are allowed. dataUpdatedThrough is successful UTC source coverage; failed refresh preserves the prior projection.\n\nThe public-safe couponIssuerMemberships(request, productCodes) port returns only canonical active issuer membership for eligible published coupon Products so Commerce Search can apply governed boosts. It is not private owner reporting or arbitrary campaign search authority. Axis authoring and acquisition-reporting workspaces use backend-owned presentation/help definitions; exports use the same protected reporting endpoint.\n\n## Coupon delivery ownership and source qualification\n\nDigital owns expiry source/timing and current purchase evidence; Profile owns current typed recipient selection and preferences; Communication owns durable delivery, frozen rendering and retries. Promotion supplies current coupon rights/status and does not create another outbox, contact registry or schedule. Fixed-expiry eligible purchases can enter the inert Digital couponExpirySweep; NONE cannot. See the existing Digital Purchase, Delivery and Private Reveal article for delivery and configuration contracts.\n\nFocused owner tests prove immutable offers, atomic counters, persisted acquisition, privacy and the actual Digital/Waste callback composition with isolated generated storage/transport. Distinct Enterprise buyer and issuer list/reveal is source-tested. These results do not claim installed transaction/index qualification, live providers, activated schedules or browser/end-to-end acceptance. CMS source edits preserve document identities and do not import or publish documentation or business releases.\n\n## Business context and reader paths\n\nA promotion is an approved commercial promise; coupon stock is a finite operational resource used to deliver that promise. A business can publish a discount policy without issuing a single recoverable coupon, and can issue opening stock without selling or redeeming it. Keep those decisions separate so a catalog repair cannot reset spend, regenerate sold tokens, or grant a buyer rights that were never purchased. This guide documents the implemented Promotion setup owners and their guarded handoffs, not a guarantee that every deployment or external provider is qualified.\n\n| Reader | Decision supported | Starting point |\n| --- | --- | --- |\n| Business evaluator | Understand campaign cost, finite supply and auditable replay | Policy versus live budget |\n| Business user | Select reviewed campaign terms and inspect remaining stock | Admission and safe replay |\n| Administrator and operator | Prove scope, installed persistence and private key readiness | Prerequisite and recovery tables |\n| Beginner partner developer | Place immutable instructions in the accelerator or customer business pack | Exact JSON contract |\n| Framework maintainer and QA | Exercise installed guards and owner tests without manufacturing receipts | Source map and verification |\n| AI tool | Follow canonical module ownership and preserve current evidence | Customization and common mistakes |\n\nPromotion owns campaign policy, coupon batches, coupon lifecycle, discount decisions and live consumption evidence. Pricing owns price selection and exact money. Product owns the offer and retained catalog identity. Cart asks for non-reserving decisions; Checkout commits owners during placement. DigitalCore owns the purchased entitlement/delivery coordination; Payment owns financial receipts. Profile supplies signed human/customer scope and Enterprise relationships. A display name, documentation reference, or catalog entry never grants those permissions.\n\nThe lifecycle CAS now preserves encrypted issuance in place. DefaultPromotionOperationService.commitLifecycleCoupon rejects any supplied change or clearing of protectedToken, secureIssuance or secureIssuanceCode with ERR_PROMOTION_SECURE_ISSUANCE_UNCONFIRMED. Equal original fields are omitted from the generated mutation, not rewritten. The private seller write owner, secure generated guard, exact tenant/enterprise/code/revision/status selector and fresh successor readback remain required. This lets the actual guarded claim/redemption path operate without weakening generic encrypted-record write protection. The actual secure-guard regression verifies both owner guards and confirms ordinary generic writes remain excluded; it is isolated source evidence, not installed monetary or native acceptance.\n\n## Policy versus live budget and issued stock\n\n| Layer | Authoritative record or owner | What it must not do |\n| --- | --- | --- |\n| Reviewed policy | Activated Store-specific Promotion root and retained fingerprint | Read a mutable draft when the mapped root is unavailable |\n| Live campaign | Promotion budget admission receipt and current spent/revision | Reset consumption to the published opening limit |\n| Issuance intent | Immutable promotionSetup.json selected through nImport | Contain raw tokens, ciphertext, actor overrides or pre-owned stock |\n| Issued units | Atomic couponBatch secureIssuance plus encrypted coupon aggregates | Become ordinary importable snapshots |\n| Cart quote | Promotion quote and immutable decision evidence | Consume campaign budget or reserve a unit |\n| Order commitment | Promotion apply and redemption/ledger evidence | Treat an unconfirmed acknowledgement as committed spend |\n\nPromotion compares the request tenant with the signed tenant before it asks the publication owner about a Store. A mismatch stops the request before that lookup, including on the compatibility path. The adopted Store rollout supplies the exact roots. Every activated campaign must be ACTIVE and match the signed Enterprise, tenant, promotion code, root and policy fingerprint. The live campaign supplies consumption. When governed delivery is unselected, the existing compatibility path may read ACTIVE campaigns in the request scope. It excludes budget-admitted rows because they carry live consumption only.\n\n```mermaid\nflowchart TD\n  Policy[Reviewed campaign policy] --> Approvals[Existing publication governance]\n  Approvals --> Activated[Exact activated Store root]\n  Pack[Explicit immutable business pack] --> Reader[nImport validates release identity and all bytes]\n  Reader --> Preflight[Promotion preflights all campaigns and batches]\n  Activated --> Preflight\n  Preflight --> Budget[Insert-only opening budget with receipt]\n  Budget --> Issue[Atomic encrypted batch issuance]\n  Issue --> Stock[Finite original units]\n  Stock --> Cart[Non-reserving availability and quote]\n  Cart --> Checkout[Checkout reserves then commits domain owners]\n```\n\n## Exact setup contribution and JSON contract\n\nA reusable accelerator owns its business choices; a customer project owns intentional application choices. Put promotionSetup.json in the selected sample release, not in this documentation pack. Declare a DATA_RELEASE with selectionPolicy EXPLICIT, dataType sample, destinationRole COMMERCE, lifecycle OPERATIONAL_VERSIONED and installer PROMOTION_CAMPAIGN_ISSUANCE. The existing data.dataReleases.installers map dispatches to DefaultPromotionSetupContributionService. Selecting documentation alone must never install campaigns, stock, Products or CMS business content.\n\n```json\n{\n  \"campaigns\": [{\n    \"promotionCode\": \"reviewedCampaign\",\n    \"storeCode\": \"reviewedStore\",\n    \"rootCode\": \"reviewedRoot\",\n    \"policyFingerprint\": \"<exact 64 lowercase hexadecimal characters>\",\n    \"commandReference\": \"openingCampaign001\"\n  }],\n  \"couponBatches\": [{\n    \"promotionCode\": \"reviewedCampaign\",\n    \"batchCode\": \"openingBatch001\",\n    \"quantity\": 100,\n    \"commandReference\": \"openingIssuance001\"\n  }]\n}\n```\n\nThis is a shape example, not executable seed data: replace the fingerprint using the reviewed exact source policy captured by DefaultPromotionPublicationService.capturePolicy and its fingerprint member. Source version, revision, dates and Enterprise references must match the retained publication. Do not hash a release wrapper, mutable live counter or hand-assembled runtime approximation. The fixed nImport readContributionPayload reader requalifies the complete contribution and containment before returning detached JSON; this installer never loads arbitrary JavaScript paths.\n\n| Field or limit | Required contract | Failure meaning |\n| --- | --- | --- |\n| Top-level object | Exactly campaigns and couponBatches | Extra fields are not deployment overrides |\n| Campaign fields | Exactly promotionCode, storeCode, rootCode, policyFingerprint, commandReference | Missing provenance cannot be reconstructed from latest state |\n| Identifiers | Campaign and batch instruction identifiers use A-Z, a-z, 0-9, underscore, dot, colon or hyphen; 1-128 characters | Malformed commands reject before writes |\n| Campaign count | At least one; configured maximumCampaignsPerContribution defaults 50, hard ceiling 50 | Later layers can narrow, not silently expand |\n| Batch fields | Exactly promotionCode, batchCode, quantity, commandReference | Tokens and provider overrides are forbidden |\n| Batch count and quantity | At most 50 intents; each integer quantity 1-1000 | Fractional, empty or oversized issuance rejects |\n| Uniqueness | Distinct campaign codes, batch codes and batch command references; each batch references a campaign in the payload | Duplicate or foreign bindings are ambiguous |\n| Scope | Tenant, Enterprise and actor derive from signed management authority | Payload does not grant commerce.promotion.manage |\n\n## First-use budget admission and original replay\n\nAll campaign and coupon preflights finish before the first campaign mutation. On first use the budget owner requires no existing operational history, then inserts spent zero together with its opening receipt in one generated insert-only operation. The effective schema must be unversioned, declare the receipt and private guards, avoid managed-counter save semantics, and prove an unconditional installed unique code index. Declared metadata and configuration flags are insufficient. Failed history reads are not empty history; an old row with missing spent is not a fresh campaign.\n\n```mermaid\nflowchart TD\n  Plan[Qualified signed command] --> Existing{Existing campaign?}\n  Existing -->|No| History[Require no ledger redemption batch or coupon history]\n  History --> Insert[Atomic insert-only counter and opening receipt]\n  Insert --> Verify[Fresh exact owner readback]\n  Existing -->|Yes exact receipt| Replay[Return current spent and revision]\n  Existing -->|Yes unmanaged or conflicting| Refuse[Reject and inspect original authority]\n  Verify --> Receipt[Verified admission]\n  Replay --> Preserve[Preserve original actor and later consumption]\n```\n\nReplay belongs to the original pack intent and scope, not to one operator. A different currently authorized operator can inspect the same immutable selection, but the receipt retains the original actor and source checksum. Changed policy, command, quantity or provenance conflicts; it is not an invitation to initialize another budget. Lost insert acknowledgement requires exact readback. Unique insertion plus retained evidence resolves an identical concurrent command; conflicting commands reject. A pack with multiple campaigns is not one distributed transaction: earlier verified inserts can remain if a later command fails.\n\n## Purpose keys and atomic secure issuance\n\nCoupon recovery requires reversible protection, not a one-way token hash. Promotion generates independent 256-bit random tokens in private owner memory, retains canonical hashes and nSystem-authenticated AES-256-GCM envelopes on coupon aggregates, and returns only secret-free setup evidence. couponBatch.secureIssuance binds the immutable original command, actor, creation time and complete unit proof. There is no plaintext issuance response, exportable code list, alternate vault or startup-generated replacement stock.\n\n| Prerequisite | Owning control | Operator obligation |\n| --- | --- | --- |\n| Private request capture | Existing request privacy and qualified console/upstream capture paths | Verify capture is disabled for private operations; do not infer readiness from a key |\n| Purpose material | secretProtection.purposes.PROMOTION_COUPON_TOKEN | Provision NODICS_PROMOTION_COUPON_TOKEN_KEY privately; null fallback is refusal |\n| Key rotation | nSystem activeKeyId and historical key resolution | Keep original key IDs and exact historical bytes; back up separately from business data |\n| Atomic persistence | One opaque generated transaction for batch receipt and all coupons | Qualify actual topology/transaction support, not only schema flags |\n| Uniqueness | Installed unconditional batch/coupon code indexes and tenant/tokenHash uniqueness | Inspect database-owner evidence; never bypass conflicts |\n| Private hooks | Effective read protection and pre-save/update/remove guards | Prevent generic manufacture, erasure, projection or export of private fields |\n| Business relationship | Retained issuerEnterpriseRef and vendorEnterpriseRef | Self-issued scope or exact seller-consented issuance under the original signed issuer; references alone grant nothing |\n\nThe envelope binding includes tenant, issuer, vendor, promotion, batch, coupon identity, token hash and canonical intent digest. A historical key is needed to authenticate original retention on replay; merely finding ciphertext is not readiness. Losing a key requires recovery of that exact key, not reissue. nSystem owns encryption/envelope parsing; do not substitute the runtime-configuration encryptor, an OTP store or an API-key digest. Promotion must not print or receive resolved key bytes as data-pack content.\n\nWhen an issuer distributes through a different seller, consent administration requires the original human access session, commerce.coupon.seller.manage and fresh Profile scope. Every supplied signed or routed tenant/enterprise alias must agree; an empty conflicting alias is not a fallback. Profile responses are checked through at most seven wrappers, and both effective ALLOW and DENY arrays must be well formed with at most 1,000 combined rows. Failed or ambiguous envelopes, inconsistent scope counts and malformed denials refuse the whole operation. Relevant DENY wins, including wildcard capability denials and enterprise-qualified GLOBAL or TENANT scopes. Profile enterprise lookup requires exactly one matching active identity. Its business Tenant relationship is not the storage partition: an issuer registered for a different business Tenant is not rejected merely because Enterprise.tenant differs from the routed lookup tenant. Profile owns lookup isolation.\n\nFor example, a current issuer employee with matching Enterprise scope may review a seller grant; a GLOBAL grant qualified for another enterprise or a revoked matching scope cannot authorize it. Inspection and management detach the original command and actor before owner reads, so changing the caller object during an asynchronous read cannot replace the reviewed seller. Secure delegated issuance retains the original consent revision, canonical issuer/vendor references and purpose-bound encrypted unit evidence. Expired, revoked or revoke/regrant consent refuses original receipt replay instead of creating replacement units. Current Profile checks and consent observations are not a distributed lock. Issuance, retained seller-policy reads and issuer management permission do not grant general vendor access or delegated campaign spending. The separate exact-unit MerchantScope bridge and coupon-bound COMMIT receiver below provide source integration only for the original purchased benefit under explicit original benefit consent; canonical RELEASE integration remains absent. These source checks are not proof of installed Profile, private persistence or native merchant acceptance.\n\n```mermaid\nsequenceDiagram\n  participant I as nImport\n  participant P as Promotion\n  participant K as nSystem key owner\n  participant DB as Generated transaction owner\n  I->>P: Exact selected issuance intent\n  P->>K: Assert fixed purpose and private readiness\n  P->>DB: Inspect original batch and complete units\n  alt Original exact batch exists\n    P->>K: Authenticate original envelopes and binding\n    P-->>I: Secret-free CURRENT receipt, no writes\n  else New qualified batch\n    P->>K: Protect independent random tokens\n    P->>DB: Atomic batch receipt and all encrypted units\n    P->>DB: Fresh exact readback\n    P-->>I: Verified original issuance receipt\n  end\n```\n\n## Purchase, quote, redemption and reversal boundaries\n\nAvailability resolves an approved sourceProductCode campaign and generated batch through Promotion; caller batch selectors are not Product binding. Cart receives non-reserving availability and quote evidence. Checkout later reserves exact units with original entry identity, captures through Payment, and confirms sale/delivery with DigitalCore. A coupon required for a discount can additionally require current purchased ownership; adding a guessed code or matching display name does not satisfy it. Follow the linked Cart and DigitalCore guides rather than copying their orchestration here.\n\nLegacy fixed-window sale retains the approved campaign window intersected with any narrower original unit window. The separately qualified purchase-relative policy is not implicitly enabled to fill absent expiry. Replay preserves original sale time and retained rights. Budget reversal uses exact prior-spend revision comparison and fresh readback; missing consumption, over-release and uncertain writes reject instead of clamping or replenishing. Redemption/ledger recovery is not a distributed transaction guarantee. Order review, original Payment authority and digital owner preparation remain separate gates before refund completion.\n\n## Exact issuer merchant authority, not owner switching\n\nAn issuer employee can fulfill an exact purchased coupon held in a different vendor enterprise only through DefaultPromotionMerchantScopeService and the canonical Digital merchant flow. The original signed human identity, bounded Bearer, technical tenant and issuer enterprise remain unchanged. Fresh Profile ALLOW/DENY and the verified redemption outlet are checked repeatedly. Private owner reads resolve exactly the presented token or original entitlement, secure batch/unit membership, protected-token fingerprint, active issuer/vendor identities and original seller-consent revision. General vendor lists, arbitrary issuer selectors and raw owner switching are not granted.\n\n| Boundary | Required source authority | Refused shortcut |\n| --- | --- | --- |\n| Exact purchased unit | Coupon, vendor, buyer, Product, Order and sole entitlement match original secure issuance | A friendly issuer name, copied request or guessed vendor selector |\n| Operational consent | Original active unexpired grant and completed selected distribution Store policy | A new grant revision used to upgrade old stock |\n| Mutation phase | Digital private confirmation mints an in-flight command for the exact request, arguments and phase | Read admission or a direct execute call used as write permission |\n| Private persistence | Fixed owner operations obtain separate Identity Governance system persistence context only after admission | Replacing signed issuer authentication with vendor authentication |\n| Lifecycle forwarding | Exact claim/redeem child retains short-lived private Promotion identity; finally removes admission | A cloned or retained command treated as authority |\n\n```mermaid\nsequenceDiagram\n  participant S as Signed issuer employee\n  participant D as Digital merchant confirmation\n  participant M as Promotion MerchantScope\n  participant P as Profile and private owners\n  S->>D: Original token or entitlement and verified outlet\n  D->>P: Current staff scope with original Bearer\n  D->>M: Exact private unit admission\n  M->>P: Original issuance, consent and purchase checks\n  D->>D: Canonical confirmed flow and private phase command\n  D->>M: Fixed marker, claim, receipt or redeem action\n  M->>P: Recheck identity and phase before effects\n  M-->>D: Exact owner evidence, never a vendor session\n```\n\n## Coupon-bound issuer benefit COMMIT and inverse boundary\n\nDistribution consent alone does not authorize benefit spending. A newly reviewed GRANT must explicitly retain benefitConsumption: ISSUED_COUPON_BENEFIT_V1 on the original consent revision under fresh issuer management authority and the actual installed Distribution.assertInstalled owner. Omitting the purpose remains distribution-only; imported data, management permission, readiness flags and this guide cannot upgrade existing grants. REVOKE preserves the original purpose; a changed or regranted revision cannot revive previously issued stock. This purpose authorizes only the monetary benefit of the original securely issued purchased coupon, not general issuer campaign accounting.\n\n| Step | Exact owner evidence and effect | Current limit |\n| --- | --- | --- |\n| Confirmed flow | Digital phases: VALIDATED marker, CLAIMABLE claim, PROVIDER_ACKNOWLEDGED receipt persistence, RECEIPT_CONFIRMED redeem | Arbitrary direct callers cannot mint a phase |\n| COMMIT handoff | Reread original merchant receipt, target POS, buyer, verified outlet and original priced benefit; CLAIMED first use requires fresh independent pricing | Distribution Store and redemption outlet are different coordinates |\n| Atomic first use | Qualified Promotion transaction fences unused CLAIMED coupon revision, inserts ledger receipt and CAS-updates issuer campaign spend/revision using original issuance/grant/policy/admission pins | No vendor budget and no distributed transaction with Digital, Payment or fulfillment |\n| Lifetime identity | Contract-v2 COMMIT binds tenant, issuer, vendor and original coupon, not a fresh retry key | Changing operation, target or amount cannot create a second charge |\n| REDEEMED recovery | Original persisted priced merchant evidence can recover only the exact existing COMMIT | No first charge without actual original receipt |\n| RELEASE receiver | Inverse must reference actual original COMMIT and private canonical reversal evidence | Receiver exists; current MerchantScope resolves COMMIT only, with no canonical RELEASE caller |\n\n```mermaid\nflowchart TD\n  Confirm[Canonical Digital confirmation] --> Receipt[Persist and reread original merchant receipt]\n  Receipt --> Purpose{Original grant has explicit benefit purpose}\n  Purpose -->|No| Refuse[Refuse new accounting]\n  Purpose -->|Yes| Handoff[Private original coupon benefit handoff]\n  Handoff --> Existing{Exact lifetime COMMIT exists}\n  Existing -->|Yes| Replay[Verify original receipt and accounting state]\n  Existing -->|No CLAIMED only| Tx[Promotion transaction: coupon fence, ledger insert, budget CAS]\n  Tx --> Redeem[Continue original coupon and entitlement redemption]\n  Tx -.-> Unknown[Later failure retains original recovery evidence]\n  Unknown -.-> Gap[No canonical RELEASE caller: no blind inverse]\n```\n\nBudget COMMIT can precede a later Digital/provider failure. Keep the original receipt, coupon revision, target, amount and command; spend totals or a browser banner are not confirmation. Do not invent a reversal command, blindly release after uncertain delivery, reactivate revoked consent to reverse or change retry identity to escape a conflict. The receiver defines an exact inverse but does not supply its missing canonical admission. Installed private hooks, indexes, transaction topology, actual Profile/consent and native merchant E2E remain uncompleted qualification gates. ITEM delivery is not qualified by monetary COMMIT.\n\nContinue with digital.purchase-delivery-reveal#digital-issuer-merchant-confirmation for confirmation and fulfillment.shipping-management#fulfillment-item-delivery-boundary for ITEM evidence. Source contracts coupon-bound-issuer-budget.md, issuer-seller-and-merchant-benefits.md and verified-item-benefits.md retain detailed authority rules. Later-loaded extensions may narrow admission but must preserve phase identity, original receipts, denial precedence, private transaction gates and explicit benefit purpose; never broaden consent into general issuer management.\n\n## ITEM rights: VERIFIED delivery versus explicit simulation\n\nDefaultPromotionItemBenefitService preserves the original purchased ITEM promise in both modes. An action contains benefitType:ITEM, exact items and only the optional benefitDescription, reasonCode and exclusionGroup fields. One to twenty unique SKU lines each require integer quantity 1-100 and unit EACH; retained campaign conditions require a nonempty unique bounded storeCodes list. Descriptions, monetary price fields, substitutions and choice sets cannot replace the approved bundle. Simulation never rewrites retained promises or their quantities, authorizes new issuance, replenishes units or changes refund rights.\n\n| Boundary | VERIFIED mode | SIMULATION mode |\n| --- | --- | --- |\n| Selection | Default mode or omitted mode; merchantBenefits.enabled and qualified exactly true, callable selected delivery evaluator | Enabled plus exact DefaultFulfillmentItemSimulationService; simulationSelected invokes its actual selected-environment allowlist admission; unknown modes refuse |\n| Qualification | Independently authenticated original delivery owner still required; current Framework real evaluator always refuses | Does not require or set real qualified:true; no installed-persistence, staff, consent, Store or publication gate is bypassed |\n| Raw owner proof | eligible/verified/immutable:true, DELIVERED, ITEM_DELIVERY, FULFILLED_ITEMS | eligible/simulated:true, verified/immutable:false, SIMULATED, ITEM_SIMULATION, SIMULATED_ITEMS |\n| Receipt and outlet | Original bounded reference, exact original identities/bundle, source hash/revision and positive Store revision | SIM: original handle and the same binding; observed merchant Store revision is passed to Fulfillment, not guessed |\n| Delivery time | Parseable nonfuture deliveredAt no earlier than original soldAt | deliveredAt must be absent; no physical receipt, stock movement or delivered quantity is asserted |\n| Bound benefit | Exact ITEM list, source integrity, outlet/revision and normalized deliveredAt | Exact ITEM list, source integrity, outlet/revision, simulated:true, verified:false, sourceType:ITEM_SIMULATION; no monetary amount or deliveredAt |\n\nThe simulator raw proof explicitly carries immutable:false. Promotion checks that false value before projecting its bound benefit; the projected benefit does not include an immutable field. Its deterministic sourceHash is correlation, not authentication or an immutable delivery receipt. The canonical Fulfillment section fulfillment.shipping-management#fulfillment-sim-receipt-boundary owns exact SIM: syntax, input limits, hash serialization and non-persistence behavior. A SIM: prefix alone is not admission. Reusable Framework defaults stay VERIFIED, disabled and unqualified; deliberate approved deployment selection belongs to the owning application/environment layer, never an application-named Framework default.\n\n```mermaid\nsequenceDiagram\n  participant D as Digital merchant owner\n  participant P as Promotion ITEM owner\n  participant F as Fulfillment selected simulator\n  D->>P: Exact purchased coupon, staff scope and observed Store revision\n  P->>P: Retained ITEM rights and explicit simulator admission\n  P->>F: Detached original identities, SIM handle and exact bundle\n  F-->>P: SIMULATED_ITEMS, verified false, immutable false\n  P->>P: Recheck mode and every original selector, quantity and source field\n  P-->>D: Bound simulated ITEM benefit, no money or deliveredAt\n  D->>P: Exact private dispatcher revalidation at confirmation\n  Note over D,P: Existing protected receipt and redemption flow, not goods delivery\n```\n\nPromotion rechecks mode after the evaluator await and rejects promoted verified/immutable flags, DELIVERED/FULFILLED_ITEMS shape, an injected deliveredAt, changed Store revision, wrong scope, quantity or hash. VERIFIED mode cannot consume simulated evidence even when qualified is true. Digital confirmation must reuse the exact pricedAuthority object through Merchant.validateCoupon so original issuer-to-vendor admission is retained; a clone or direct Operation call loses that private identity. Staff confirmed:true acknowledges the reviewed command, not delivery. See digital.purchase-delivery-reveal#digital-local-item-simulation for public labels and original-command recovery.\n\n## Already-redeemed benefits: inverse remains disabled\n\nThe approved local-demo scope intentionally excludes already-redeemed benefit reversals and budget replenishment. DefaultPromotionMerchantScopeService.resolveBudgetRequest admits only genuine in-flight COMMIT, never RELEASE, even with the genuine COMMIT object, explicit original benefit consent or a plausible inverse receipt. A defensive RELEASE receiver is not a usable caller or refund permission. ITEM redemption skips monetary coupon-bound budget consumption; simulated goods have no discountAmount or currency and cannot enter priced Cart settlement. No simulation approval enables a used-coupon refund, physical return or automatic compensation after an uncertain effect.\n\nPreserve the original protected merchant receipt, coupon, entitlement, outlet, source binding and command on interrupted confirmation. Exact replay/readback is recovery, not a newly authorized inverse. Unused purchase refunds and original-sale DIGITAL_OWNERSHIP refunds continue under their separate retained policies, Order approvals and canonical financial owners. Operators and AI tools must not revive consent, reset stock or issue a new receipt/key to turn an uncertain outcome into success.\n\npromotionItemSimulationContract.test.js exercises actual consumer/evaluator validation and promotion refusals with isolated configuration; promotionMerchantScopeContract.test.js covers the actual private issuer flow through claim, protected receipt, redemption, replay and safe queries. promotionUsedBenefitReversalDisabledContract.test.js proves genuine COMMIT cannot admit RELEASE and independently checks existing unused-refund behavior. These source fixtures are not native checkout, installed persistence, browser acceptance or real delivery. Later-layer customizations may narrow admission, never remove exact rights, simulation tags, private identity or the real qualification boundary.\n\n## Failure and recovery matrix\n\n| Observed condition | Safe action | Never do |\n| --- | --- | --- |\n| Missing token owner/key readiness | Resolve the typed ERR_PROMOTION_SETUP_TOKEN_OWNER_REQUIRED blocker and re-preflight same selection | Enable a success flag or issue hash-only stock |\n| Installed transaction/index/private-hook refusal | Repair the owning model/provider boundary and verify installation | Swap to generic upsert or disable guards |\n| Earlier campaign/batch committed, later one failed | Inspect receipts and replay same pinned release | Delete successful records or select a new command to replenish |\n| Lost batch commit acknowledgement | Verify original complete unit set and authenticated envelopes | Regenerate tokens from the requested quantity |\n| Missing/extra unit or modified ciphertext | Recover original evidence; retain unconfirmed state | Treat truncated reads as complete stock |\n| Sale consumed units before setup replay | Preserve lifecycle and current consumption | Reset SOLD/RESERVED to ACTIVE |\n| Another operator retries | Require current signed scope and preserve original actor | Rewrite receipt provenance |\n| Private reveal denied | Inspect customer-safe entitlement/order references through their owners | Log raw token, ciphertext or another buyer's existence |\n\n## Customization and extension\n\nPartner developers extend the concrete Promotion capability in their later-loaded backend module; they do not modify framework source or introduce an alternate importer. Business records and immutable setup instructions belong to the owning accelerator/customer release. Later layers may narrow campaign counts, eligibility and exported owner checks while retaining nImport byte qualification, activated Store policy, signed scope, private writes, exact arithmetic and original replay. Canonical documentation remains an optional CONTENT_PACK, separately selected from business DATA_RELEASE sections.\n\nDeployment tooling owns private purpose-key material and backup policy. Store-specific roots, real commercial terms and intentional enablement belong in the appropriate later business/deployment layer. Do not copy a local accepted topology's readiness into another deployment, or turn a documentation sample into an authorization setting. A replacement owner must preserve request-private admission and fresh readback and prove a customization regression; a wrapper accepting caller policy, key bytes or stock snapshots is not a supported extension.\n\n## Source map and evidence limits\n\n| Source under Promotion | Responsibility | Evidence boundary |\n| --- | --- | --- |\n| defaultPromotionSetupContributionService.js | Strict detached JSON, all-command preflight, existing installer dispatch | No startup provisioning or whole-pack transaction |\n| defaultPromotionBudgetAdmissionService.js | Signed scoped first-use admission, original receipt replay | Installed model/index/hooks required |\n| defaultCouponSecureIssuanceService.js | Atomic encrypted batch and original unit proof | No actual external issuer/provider certification |\n| defaultCouponSecureRevealService.js | Final private purchased reveal checks and authenticated decryption | No general export or durable reveal quota |\n| defaultPromotionOperationService.js | Quote, pool binding, coupon lifecycle, consumption and reversal | Per-owner recovery must be inspected |\n| defaultPromotionPublicationService.js | Exact retained policy and Store roots | Projection capture alone is not immutable-storage qualification |\n\n## Common mistakes\n\n- Importing live budget/coupon snapshots alongside reviewed policy instead of selecting immutable setup instructions.\n- Treating a published campaign, stock existence, hash or reservation as permission to reveal a token.\n- Regenerating a purpose key on startup or removing a historical key while original stock still exists.\n- Repeating setup with a changed command to repair a partial failure and accidentally replenishing stock.\n- Assuming source fixtures, offline Payment simulators, or documentation publication establish production financial execution.\n- Placing reusable Promotion terms or secrets in frontend code, documentation records, or a composition-only module.\n\n## Verification\n\nQA and AI tools should first validate this canonical seven-file CMS family, typed reference anchors and manifest hashes without selecting business setup. Then run the focused Promotion suites below in an isolated source test context. Cover new admission, unchanged original replay after spend/sale, another authorized operator, changed provenance, key loss, missing installed hooks/indexes, ambiguous acknowledgements and bounded complete reads. These tests use isolated owner/provider doubles; they prove source contracts, not a live database, capture path or financial provider.\n\n```bash\nnode --test nodics.commerce/modules/baseCommerce/modules/promotion/test/promotionSetupContributionContract.test.js nodics.commerce/modules/baseCommerce/modules/promotion/test/couponSecureIssuanceContract.test.js nodics.commerce/modules/baseCommerce/modules/promotion/test/purchasedCouponLifecycleContract.test.js\n```\n\nFor controlled runtime acceptance, the operator must separately prove actual installed persistence, private key/capture readiness, signed management scope, exact approved Store roots and original receipts before first setup. Inspect secret-free campaign/batch status after replay and after actual customer consumption; counts and provenance must remain unchanged except legitimate business consumption. Record executed evidence separately from authored content. This guide does not authorize a reset, grant, key rotation, production issuance or automatic financial reversal.\n",
      "previous": null,
      "next": null,
      "source": {
        "repository": "nodics.ai",
        "functionalModule": "nodics.commerce",
        "technicalModule": "promotion",
        "owner": "promotion",
        "sourcePath": "data/docs-v001/records/documentation/promotionDocumentationRelease005ComponentData.js",
        "path": "data/docs-v001/records/documentation/promotionDocumentationRelease005ComponentData.js",
        "wordCount": 5009,
        "checksum": "f4ec6c6f014145ff76a5494ea733bd5711d94c7dcf94ad9be18c34f5fc23b61a"
      },
      "slug": "promotion-campaigns-coupon-issuance",
      "locale": "en",
      "navigationGroup": "Pricing, Promotions, and Tax",
      "navigationGroupCode": "pricing-promotions-and-tax",
      "navigationGroupOrder": 10,
      "navigationOrder": 305,
      "references": [
        {
          "documentId": "inventory.stock-management",
          "owner": "inventory",
          "anchor": "inventory-opening-stock-packs"
        },
        {
          "documentId": "commerce.cart-order",
          "owner": "checkoutCore",
          "anchor": "commerceCartOrder-1-customer-journey"
        },
        {
          "documentId": "commerce.payment-provider-boundaries",
          "owner": "paymentCore",
          "anchor": "commercePaymentProviderBoundaries-2-boundary-model"
        },
        {
          "documentId": "security.identity-access-governance",
          "owner": "profile",
          "anchor": "securityIdentityAccessGovernance-25-personal-memberships-and-enterprise-context"
        },
        {
          "documentId": "cart.customer-intent-calculation",
          "owner": "cart",
          "anchor": "cart-calculation-evidence"
        },
        {
          "documentId": "digital.purchase-delivery-reveal",
          "owner": "digitalCore",
          "anchor": "digital-private-reveal"
        },
        {
          "documentId": "digital.purchase-delivery-reveal",
          "owner": "digitalCore",
          "anchor": "digital-issuer-merchant-confirmation"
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
        },
        {
          "documentId": "fulfillment.shipping-management",
          "owner": "fulfillmentCore",
          "anchor": "fulfillment-sim-receipt-boundary"
        },
        {
          "documentId": "digital.purchase-delivery-reveal",
          "owner": "digitalCore",
          "anchor": "digital-local-item-simulation"
        }
      ]
    },
    "active": true
  }
};
