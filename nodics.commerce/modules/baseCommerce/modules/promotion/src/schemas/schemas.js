/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module promotion/src/schemas/schemas
 * @description Defines governed Phase 2 promotion persistence and decision evidence.
 * @layer schema
 * @owner promotion
 * @override A later active module can extend the existing schema declarations at src/schemas/schemas.js through the schema loader.
 */
const enterpriseAssociationDefinitions = {
  enterpriseCode: {
    type: "string",
    required: false,
    description:
      "Compatibility enterprise code alias. New logic should also populate enterpriseRef, issuerEnterpriseRef, or vendorEnterpriseRef.",
  },
  enterpriseRef: {
    type: "object",
    required: false,
    description:
      "References the related enterprise record used by this record.",
  },
  issuerEnterpriseRef: {
    type: "object",
    required: false,
    description:
      "References the related issuer enterprise record used by this record.",
  },
  vendorEnterpriseRef: {
    type: "object",
    required: false,
    description:
      "References the related vendor enterprise record used by this record.",
  },
};

const enterpriseAssociationRefSchema = {
  enterpriseRef: {
    enabled: true,
    moduleName: "profile",
    schemaName: "enterprise",
    type: "one",
    propertyName: "code",
  },
  issuerEnterpriseRef: {
    enabled: true,
    moduleName: "profile",
    schemaName: "enterprise",
    type: "one",
    propertyName: "code",
  },
  vendorEnterpriseRef: {
    enabled: true,
    moduleName: "profile",
    schemaName: "enterprise",
    type: "one",
    propertyName: "code",
  },
};

module.exports = {
  promotion: {
    promotion: Object.assign(
      {
        super: "base",
        dataRelease: { samplePreparation: "DefaultCouponOfferService" },
        model: true,
        schemaPolicies: ["tenantOwned", "publicationVersioned"],
        service: { enabled: true },
        router: { groups: { schemaOperations: true }, enabled: true },
        cache: { enabled: false },
        event: { enabled: false },
        search: { enabled: false },
      },
      {
        definition: Object.assign({}, enterpriseAssociationDefinitions, {
          code: {
            type: "string",
            required: true,
            description:
              "Uniquely identifies this record for references, APIs, imports, and business administration.",
          },
          tenant: {
            type: "string",
            required: true,
            description:
              "Identifies the runtime tenant partition that scopes this record.",
          },
          name: {
            type: "string",
            required: true,
            description:
              "Stores the business display name shown to administrators and related user journeys.",
          },
          status: {
            type: "string",
            required: true,
            enum: [
              "DRAFT",
              "SUBMITTED",
              "APPROVED",
              "SCHEDULED",
              "ACTIVE",
              "SUSPENDED",
              "ARCHIVED",
            ],
            description:
              "Tracks the lifecycle state that controls whether this record can be used in business processes.",
          },
          priority: {
            type: "int",
            required: true,
            description:
              "Stores the priority used to order or resolve this record against competing records.",
          },
          conditions: {
            type: "object",
            required: true,
            description:
              "Stores the structured conditions that determine when this record applies.",
          },
          actions: {
            type: "object",
            required: true,
            description:
              "Stores the structured actions this record can apply during business processing.",
          },
          budget: {
            type: "object",
            required: false,
            description:
              "Stores the budget controls used to govern financial exposure for this record.",
          },
          approval: {
            type: "object",
            required: false,
            description:
              "Stores approval evidence and review state for this record.",
          },
          analytics: {
            type: "object",
            required: false,
            description:
              "Stores analytics attributes used for reporting and performance review.",
          },
          validFrom: {
            type: "date",
            required: false,
            description: "Defines the starting valid boundary for this record.",
          },
          validTo: {
            type: "date",
            required: false,
            description: "Defines the ending valid boundary for this record.",
          },
          revision: {
            type: "int",
            required: true,
            description:
              "Tracks the business revision used for governance, review, and optimistic update checks.",
          },
        }),
        refSchema: enterpriseAssociationRefSchema,
      },
    ),
    couponBatch: Object.assign(
      {
        super: "base",
        model: true,
        schemaPolicies: ["tenantOwned"],
        service: { enabled: true },
        router: { groups: { schemaOperations: true }, enabled: true },
        cache: { enabled: false },
        event: { enabled: false },
        search: { enabled: false },
      },
      {
        definition: Object.assign({}, enterpriseAssociationDefinitions, {
          code: {
            type: "string",
            required: true,
            description:
              "Uniquely identifies this record for references, APIs, imports, and business administration.",
          },
          tenant: {
            type: "string",
            required: true,
            description:
              "Identifies the runtime tenant partition that scopes this record.",
          },
          promotionCode: {
            type: "string",
            required: true,
            description:
              "Stores the promotion code used to classify, link, or resolve this record.",
          },
          status: {
            type: "string",
            required: true,
            enum: [
              "DRAFT",
              "GENERATED",
              "RESERVED",
              "ACTIVE",
              "RELEASED",
              "EXPIRED",
            ],
            description:
              "Tracks the lifecycle state that controls whether this record can be used in business processes.",
          },
          issuedCount: {
            type: "int",
            required: true,
            description:
              "Stores the issued count used for validation, calculation, or operational decisions.",
          },
          reservedCount: {
            type: "int",
            required: true,
            description:
              "Stores the reserved count used for validation, calculation, or operational decisions.",
          },
          tokenHashPolicy: {
            type: "string",
            required: true,
            description:
              "Defines the token hash policy that controls how this record is handled.",
          },
          sourceReference: {
            type: "string",
            required: false,
            description:
              "Stores the external or upstream source reference for this record.",
          },
          revision: {
            type: "int",
            required: true,
            description:
              "Tracks the business revision used for governance, review, and optimistic update checks.",
          },
        }),
        refSchema: enterpriseAssociationRefSchema,
      },
    ),
    coupon: Object.assign(
      {
        super: "base",
        model: true,
        schemaPolicies: ["tenantOwned"],
        service: { enabled: true },
        router: { groups: { schemaOperations: true }, enabled: true },
        cache: { enabled: false },
        event: { enabled: false },
        search: { enabled: false },
      },
      {
        definition: Object.assign({}, enterpriseAssociationDefinitions, {
          code: {
            type: "string",
            required: true,
            description:
              "Uniquely identifies this record for references, APIs, imports, and business administration.",
          },
          tenant: {
            type: "string",
            required: true,
            description:
              "Identifies the runtime tenant partition that scopes this record.",
          },
          promotionCode: {
            type: "string",
            required: true,
            description:
              "Stores the promotion code used to classify, link, or resolve this record.",
          },
          batchCode: {
            type: "string",
            required: false,
            description:
              "Stores the batch code used to classify, link, or resolve this record.",
          },
          tokenHash: {
            type: "string",
            required: true,
            description:
              "Stores the protected hash used to validate the token without exposing its raw value.",
          },
          status: {
            type: "string",
            required: true,
            enum: [
              "ACTIVE",
              "AVAILABLE",
              "RESERVED",
              "SOLD",
              "DELIVERED",
              "CLAIMED",
              "REDEEMED",
              "CANCELLED",
              "REFUNDED",
              "SUSPENDED",
              "EXPIRED",
            ],
            description:
              "Tracks the lifecycle state that controls whether this record can be used in business processes.",
          },
          saleStatus: {
            type: "string",
            required: false,
            description: "Stores the sale status value used by this record.",
          },
          benefitStatus: {
            type: "string",
            required: false,
            description: "Stores the benefit status value used by this record.",
          },
          maxUses: {
            type: "int",
            required: true,
            description:
              "Stores the maximum number of times this record may be used.",
          },
          usedCount: {
            type: "int",
            required: true,
            description:
              "Stores the used count used for validation, calculation, or operational decisions.",
          },
          reservedFor: {
            type: "string",
            required: false,
            description: "Stores the reserved for value used by this record.",
          },
          soldTo: {
            type: "string",
            required: false,
            description:
              "Identifies the customer or principal this record was sold to.",
          },
          orderCode: {
            type: "string",
            required: false,
            description:
              "Stores the order code used to classify, link, or resolve this record.",
          },
          cartCode: {
            type: "string",
            required: false,
            description:
              "Stores the cart code used to classify, link, or resolve this record.",
          },
          entryCode: {
            type: "string",
            required: false,
            description:
              "Stores the entry code used to classify, link, or resolve this record.",
          },
          productCode: {
            type: "string",
            required: false,
            description:
              "Stores the product code used to classify, link, or resolve this record.",
          },
          sku: {
            type: "string",
            required: false,
            description:
              "Stores the SKU used to identify the purchasable product or variant.",
          },
          idempotencyKey: {
            type: "string",
            required: false,
            description:
              "Stores the idempotency key used to prevent duplicate processing of the same business request.",
          },
          reservedAt: {
            type: "date",
            required: false,
            description: "Records when the reserved event or value applies.",
          },
          reservedUntil: {
            type: "date",
            required: false,
            description: "Stores the reserved until value used by this record.",
          },
          soldAt: {
            type: "date",
            required: false,
            description: "Records when the sold event or value applies.",
          },
          deliveredAt: {
            type: "date",
            required: false,
            description: "Records when the delivered event or value applies.",
          },
          claimedAt: {
            type: "date",
            required: false,
            description: "Records when the claimed event or value applies.",
          },
          redeemedAt: {
            type: "date",
            required: false,
            description: "Records when the redeemed event or value applies.",
          },
          revokedAt: {
            type: "date",
            required: false,
            description: "Records when the revoked event or value applies.",
          },
          revision: {
            type: "int",
            required: true,
            description:
              "Tracks the business revision used for governance, review, and optimistic update checks.",
          },
        }),
        refSchema: enterpriseAssociationRefSchema,
      },
    ),
    promotionBudgetLedger: Object.assign(
      {
        super: "base",
        model: true,
        schemaPolicies: ["operational"],
        service: { enabled: true },
        router: { groups: { schemaOperations: true }, enabled: true },
        cache: { enabled: false },
        event: { enabled: false },
        search: { enabled: false },
      },
      {
        definition: {
          code: {
            type: "string",
            required: true,
            description:
              "Uniquely identifies this record for references, APIs, imports, and business administration.",
          },
          tenant: {
            type: "string",
            required: true,
            description:
              "Identifies the runtime tenant partition that scopes this record.",
          },
          promotionCode: {
            type: "string",
            required: true,
            description:
              "Stores the promotion code used to classify, link, or resolve this record.",
          },
          mutationType: {
            type: "string",
            required: true,
            enum: ["COMMIT", "RELEASE", "RECONCILE"],
            description:
              "Classifies this record by mutation type for validation and business handling.",
          },
          amount: {
            type: "string",
            required: true,
            description: "Stores the amount value used by this record.",
          },
          beforeSpent: {
            type: "string",
            required: true,
            description: "Stores the before spent value used by this record.",
          },
          afterSpent: {
            type: "string",
            required: true,
            description: "Stores the after spent value used by this record.",
          },
          targetCode: {
            type: "string",
            required: false,
            description:
              "Stores the target code used to classify, link, or resolve this record.",
          },
          idempotencyKey: {
            type: "string",
            required: true,
            description:
              "Stores the idempotency key value used by this record.",
          },
          actorId: {
            type: "string",
            required: false,
            description:
              "Stores the actor identifier used to correlate this record.",
          },
          correlationId: {
            type: "string",
            required: false,
            description:
              "Stores the correlation identifier used to correlate this record.",
          },
          occurredAt: {
            type: "date",
            required: true,
            description: "Records when the occurred event or value applies.",
          },
        },
      },
    ),
    promotionRedemption: Object.assign(
      {
        super: "base",
        model: true,
        schemaPolicies: ["operational"],
        service: { enabled: true },
        router: { groups: { schemaOperations: true }, enabled: true },
        cache: { enabled: false },
        event: { enabled: false },
        search: { enabled: false },
      },
      {
        definition: Object.assign({}, enterpriseAssociationDefinitions, {
          allocation: {
            type: "object",
            description: "Exact Checkout benefit and line shares for a combined monetary decision without a coupon or budget debit.",
          },
          code: {
            type: "string",
            required: true,
            description:
              "Uniquely identifies this record for references, APIs, imports, and business administration.",
          },
          tenant: {
            type: "string",
            required: true,
            description:
              "Identifies the runtime tenant partition that scopes this record.",
          },
          promotionCode: {
            type: "string",
            required: true,
            description:
              "Stores the promotion code used to classify, link, or resolve this record.",
          },
          couponCode: {
            type: "string",
            required: false,
            description:
              "Stores the coupon code used to classify, link, or resolve this record.",
          },
          orderCode: {
            type: "string",
            required: false,
            description:
              "Stores the order code used to classify, link, or resolve this record.",
          },
          cartCode: {
            type: "string",
            required: false,
            description:
              "Stores the cart code used to classify, link, or resolve this record.",
          },
          ownerId: {
            type: "string",
            required: true,
            description:
              "Identifies the principal or business owner responsible for this record.",
          },
          targetType: {
            type: "string",
            required: true,
            enum: ["CART", "ENTRY", "DELIVERY", "ORDER"],
            description:
              "Classifies this record by target type for validation and business handling.",
          },
          targetCode: {
            type: "string",
            required: true,
            description:
              "Stores the target code used to classify, link, or resolve this record.",
          },
          discountAmount: {
            type: "string",
            required: true,
            description:
              "Stores the discount amount used for calculation, reporting, or settlement.",
          },
          currency: {
            type: "string",
            required: true,
            description:
              "Stores the currency code used for monetary amounts on this record.",
          },
          status: {
            type: "string",
            required: true,
            enum: ["APPLIED", "REVERSED", "RECONCILIATION_REQUIRED"],
            description:
              "Tracks the lifecycle state that controls whether this record can be used in business processes.",
          },
          decisionCode: {
            type: "string",
            required: false,
            description:
              "Stores the decision code used to classify, link, or resolve this record.",
          },
          idempotencyKey: {
            type: "string",
            required: true,
            description:
              "Stores the idempotency key used to prevent duplicate processing of the same business request.",
          },
          reversalReasonCode: {
            type: "string",
            required: false,
            description:
              "Stores the reversal reason code used to classify, link, or resolve this record.",
          },
          correlationId: {
            type: "string",
            required: true,
            description:
              "Stores the correlation identifier used to trace related requests, jobs, and events.",
          },
          revision: {
            type: "int",
            required: true,
            description:
              "Tracks the business revision used for governance, review, and optimistic update checks.",
          },
          appliedAt: {
            type: "date",
            required: true,
            description: "Records when the applied event or value applies.",
          },
          reversedAt: {
            type: "date",
            required: false,
            description: "Records when the reversed event or value applies.",
          },
        }),
        refSchema: enterpriseAssociationRefSchema,
      },
    ),
    discountDecision: Object.assign(
      {
        super: "base",
        model: true,
        schemaPolicies: ["operational"],
        service: { enabled: true },
        router: { groups: { schemaOperations: true }, enabled: true },
        cache: { enabled: false },
        event: { enabled: false },
        search: { enabled: false },
      },
      {
        definition: {
          allocation: {
            type: "object",
            description: "Exact Checkout benefit and line shares for a combined monetary decision without a coupon or budget debit.",
          },
          code: {
            type: "string",
            required: true,
            description:
              "Uniquely identifies this record for references, APIs, imports, and business administration.",
          },
          tenant: {
            type: "string",
            required: true,
            description:
              "Identifies the runtime tenant partition that scopes this record.",
          },
          promotionCode: {
            type: "string",
            required: true,
            description:
              "Stores the promotion code used to classify, link, or resolve this record.",
          },
          targetType: {
            type: "string",
            required: true,
            enum: ["CART", "ENTRY", "DELIVERY"],
            description:
              "Classifies this record by target type for validation and business handling.",
          },
          targetCode: {
            type: "string",
            required: true,
            description:
              "Stores the target code used to classify, link, or resolve this record.",
          },
          discountAmount: {
            type: "string",
            required: true,
            description:
              "Stores the discount amount used for calculation, reporting, or settlement.",
          },
          currency: {
            type: "string",
            required: true,
            description:
              "Stores the currency code used for monetary amounts on this record.",
          },
          reasonCode: {
            type: "string",
            required: true,
            description:
              "Stores the reason code used to classify, link, or resolve this record.",
          },
          ruleVersion: {
            type: "string",
            required: true,
            description: "Stores the rule version value used by this record.",
          },
          sourceHash: {
            type: "string",
            required: true,
            description:
              "Stores a fingerprint of the source data used to detect changes or duplicates.",
          },
          correlationId: {
            type: "string",
            required: true,
            description:
              "Stores the correlation identifier used to correlate this record.",
          },
          decidedAt: {
            type: "date",
            required: true,
            description: "Records when the decided event or value applies.",
          },
        },
      },
    ),
  },
};
module.exports.promotion.promotion.backoffice = {
  operations: ["search", "read", "create", "update"],
  description: "Promotion rule master data.",
};

/** First-use admission evidence is committed with the live counter, never imported as policy. */
module.exports.promotion.promotion.definition.budgetAdmission = {
  type: "object",
  required: false,
  description: "Private first-use command evidence retained atomically with the opening live budget.",
};

/** Activated accounting uses the existing ledger as an append-only transaction receipt. */
for (const name of ['promotion', 'promotionBudgetLedger']) {
  const schema = module.exports.promotion[name];
  schema.transaction = { enabled: true, sideEffects: 'none' };
  schema.indexes = schema.indexes || {};
  schema.indexes.individual = { ...(schema.indexes.individual || {}),
    budgetIdentity: { name: 'code', enabled: true, options: { unique: true } } };
}
Object.assign(module.exports.promotion.promotionBudgetLedger.definition, enterpriseAssociationDefinitions, {
  budgetMutation: { type: 'object', required: false,
    description: 'Private immutable activated budget command, fingerprint and before/after revision proof; owner transaction inserts only.' },
});
module.exports.promotion.promotionBudgetLedger.refSchema = enterpriseAssociationRefSchema;
module.exports.promotion.promotionBudgetLedger.readProtection = { owner: 'DefaultPromotionBudgetMutationService' };

/** Locks purchased coupon benefits to their reviewed fulfillment target. */
for (const name of ['coupon', 'couponBatch']) {
  const schema = module.exports.promotion[name];
  schema.transaction = { enabled: true, sideEffects: 'none' };
  schema.readProtection = { owner: 'DefaultCouponSecureIssuanceService' };
  schema.indexes = { individual: { issuanceIdentity: { name: 'code', enabled: true, options: { unique: true } } } };
}
module.exports.promotion.coupon.indexes.composite = {
  tenant: { name: 'tenant', enabled: true, options: { unique: true } },
  tokenHash: { name: 'tokenHash', enabled: true, options: { unique: true } },
};
module.exports.promotion.coupon.definition.protectedToken = {
  type: 'object', required: false,
  description: 'Private authenticated token ciphertext retained only by secure issuance; excluded from generic reads and exports.',
};
module.exports.promotion.coupon.definition.secureIssuanceCode = {
  type: 'string', required: false,
  description: 'Private original batch receipt identity; never a caller-provided issuance grant.',
};
module.exports.promotion.couponBatch.definition.secureIssuance = {
  type: 'object', required: false,
  description: 'Private immutable intent and encrypted-unit fingerprints committed atomically with the original issued coupons.',
};

module.exports.promotion.coupon.definition.claimTargetCode = {
  type: "string",
  required: false,
  description:
    "Immutable fulfillment binding recorded when the purchased coupon benefit is claimed or redeemed.",
};
module.exports.promotion.coupon.definition.claimTargetType = {
  type: "string",
  required: false,
  description:
    "Immutable fulfillment binding recorded when the purchased coupon benefit is claimed or redeemed.",
};
module.exports.promotion.coupon.definition.redeemedTargetCode = {
  type: "string",
  required: false,
  description:
    "Immutable fulfillment binding recorded when the purchased coupon benefit is claimed or redeemed.",
};
module.exports.promotion.coupon.definition.redeemedTargetType = {
  type: "string",
  required: false,
  description:
    "Immutable fulfillment binding recorded when the purchased coupon benefit is claimed or redeemed.",
};

module.exports.promotion.coupon.definition.refundReference = {
  type: "string",
  required: false,
  description:
    "Identifies the approved Order refund that exclusively revoked this purchased coupon.",
};

/** Retained purchase-relative policy remains Promotion-owned and separately qualified. */
module.exports.promotion.promotion.definition.purchasedCouponPolicy = {
  type: "object",
  required: false,
  description:
    "Owner-authored purchase validity duration and disclosed terms; not caller-supplied policy.",
};
module.exports.promotion.promotion.definition.sellerAuthorizations = {
  type: "array",
  required: false,
  description:
    "Private bounded issuer-reviewed seller consents, changed only by the qualified consent owner.",
};
module.exports.promotion.coupon.definition.sellerAuthorizationProof = {
  type: "object",
  required: false,
  description:
    "Owner-managed reservation binding to issuer, seller, campaign and consent revision; never a caller authority flag.",
};
module.exports.promotion.coupon.definition.purchasePolicy = {
  type: "object",
  required: false,
  description:
    "Retained owner campaign revision, benefit/outlet terms and original purchase time.",
};
module.exports.promotion.coupon.definition.validFrom = {
  type: "date",
  required: false,
  description:
    "Coupon entitlement validity start, separate from campaign sale dates.",
};
module.exports.promotion.coupon.definition.validTo = {
  type: "date",
  required: false,
  description:
    "Retained expiration derived from original purchase where qualified.",
};

module.exports.promotion.coupon.definition.status.enum.push(
  "REFUND_PENDING",
  "REVOKED",
);

/** Promotion owns retained policy content; nPublish remains lifecycle authority. */
module.exports.promotion.promotionPolicyRelease = {
  super: "base",
  model: true,
  isVersionedEnabled: false,
  schemaPolicies: ["operational"],
  service: {
    enabled: true,
  },
  router: {
    enabled: false,
  },
  cache: {
    enabled: false,
  },
  event: {
    enabled: false,
  },
  search: {
    enabled: false,
  },
  backoffice: {
    operations: ["search", "read"],
    concurrency: {
      managed: true,
      field: "revision",
    },
  },
  indexes: {
    individual: {
      policyIdentity: {
        name: "code",
        enabled: true,
        options: {
          unique: true,
        },
      },
    },
  },
  definition: {
    code: {
      type: "string",
      required: true,
      description: "Content or operation identity including trusted scope.",
    },
    tenant: {
      type: "string",
      required: true,
      description: "Runtime tenant partition.",
    },
    enterpriseCode: {
      type: "string",
      required: true,
      description: "Owning business enterprise.",
    },
    revision: {
      type: "int",
      required: true,
      description: "Managed compare-and-set counter, not policy version.",
    },
    rootType: {
      type: "string",
      required: true,
      description: "Owning source schema identity.",
    },
    rootCode: {
      type: "string",
      required: true,
      description: "Owning policy root.",
    },
    payload: {
      type: "object",
      required: true,
      description: "Retained exact policy-only content.",
    },
    fingerprint: {
      type: "string",
      required: true,
      description: "Canonical SHA256 content identity.",
    },
  },
};
/** Promotion owns retained policy activation pointer; nPublish remains lifecycle authority. */
module.exports.promotion.promotionPolicyPointer = {
  super: "base",
  model: true,
  isVersionedEnabled: false,
  schemaPolicies: ["operational"],
  service: {
    enabled: true,
  },
  router: {
    enabled: false,
  },
  cache: {
    enabled: false,
  },
  event: {
    enabled: false,
  },
  search: {
    enabled: false,
  },
  backoffice: {
    operations: ["search", "read"],
    concurrency: {
      managed: true,
      field: "revision",
    },
  },
  indexes: {
    individual: {
      policyIdentity: {
        name: "code",
        enabled: true,
        options: {
          unique: true,
        },
      },
    },
  },
  definition: {
    code: {
      type: "string",
      required: true,
      description: "Content or operation identity including trusted scope.",
    },
    tenant: {
      type: "string",
      required: true,
      description: "Runtime tenant partition.",
    },
    enterpriseCode: {
      type: "string",
      required: true,
      description: "Owning business enterprise.",
    },
    revision: {
      type: "int",
      required: true,
      description: "Managed compare-and-set counter, not policy version.",
    },
    rootType: {
      type: "string",
      required: true,
      description: "Owning source schema identity.",
    },
    rootCode: {
      type: "string",
      required: true,
      description: "Owning policy root.",
    },
    version: {
      type: "string",
      required: false,
      description: "Activated retained release; null before first activation.",
    },
    receiptCode: {
      type: "string",
      required: false,
      description: "Receipt committed by the same pointer CAS.",
    },
    legacyCasRecovery: {
      type: "object",
      required: false,
      description:
        "Reviewed pre-fix CAS recovery evidence, committed atomically by managed concurrency.",
    },
  },
};
/** Promotion owns retained policy operation evidence; nPublish remains lifecycle authority. */
module.exports.promotion.promotionPolicyReceipt = {
  super: "base",
  model: true,
  isVersionedEnabled: false,
  schemaPolicies: ["operational"],
  service: {
    enabled: true,
  },
  router: {
    enabled: false,
  },
  cache: {
    enabled: false,
  },
  event: {
    enabled: false,
  },
  search: {
    enabled: false,
  },
  backoffice: {
    operations: ["search", "read"],
    concurrency: {
      managed: true,
      field: "revision",
    },
  },
  indexes: {
    individual: {
      policyIdentity: {
        name: "code",
        enabled: true,
        options: {
          unique: true,
        },
      },
    },
  },
  definition: {
    code: {
      type: "string",
      required: true,
      description: "Content or operation identity including trusted scope.",
    },
    tenant: {
      type: "string",
      required: true,
      description: "Runtime tenant partition.",
    },
    enterpriseCode: {
      type: "string",
      required: true,
      description: "Owning business enterprise.",
    },
    revision: {
      type: "int",
      required: true,
      description: "Managed compare-and-set counter, not policy version.",
    },
    pointerCode: {
      type: "string",
      required: true,
      description: "Scoped root pointer identity.",
    },
    operationKey: {
      type: "string",
      required: true,
      description: "Pinned nPublish operation identity.",
    },
    publicationCode: {
      type: "string",
      required: true,
      description: "Owning nPublish request.",
    },
    sourceVersion: {
      type: "string",
      required: true,
      description: "Approved retained source release.",
    },
    targetVersion: {
      type: "string",
      required: true,
      description: "Exact target release.",
    },
    previousOnlineVersion: {
      type: "string",
      required: false,
      description: "Original Online version, null for first release.",
    },
    expectedRevision: {
      type: "int",
      required: true,
      description: "Pointer revision before CAS.",
    },
    fingerprint: {
      type: "string",
      required: true,
      description: "Target content fingerprint.",
    },
    applied: {
      type: "bool",
      required: true,
      description: "Pointer CAS is durably evidenced; not an approval state.",
    },
  },
};

module.exports.promotion.promotion.definition.couponOffer = {
  type: 'object', required: false,
  description: 'Immutable coupon supply, lifetime owner cap, fixed/NONE expiry and typed acquisition requirements.',
};
module.exports.promotion.coupon.definition.offerAllocationCode = {
  type: 'string', required: false, description: 'Original private offer allocation reservation; never reassigned.',
};
module.exports.promotion.promotionReportChannelCatalogue = {
  super: 'base', model: true, isVersionedEnabled: false,
  service: { enabled: true }, router: { enabled: false },
  cache: { enabled: false }, event: { enabled: false }, search: { enabled: false },
  backoffice: { enabled: false }, accessGroups: { adminGroup: 10, serviceAccountUserGroup: 10 },
  indexes: { individual: { reportChannelCatalogueIdentity: { name: 'code', enabled: true, options: { unique: true } } } },
  definition: {
    code: { type: 'string', required: true, description: 'Stable reportChannels catalogue identity within this tenant.' },
    tenant: { type: 'string', required: true, description: 'Tenant whose Promotion workspace projects these choices.' },
    channels: { type: 'array', required: true, description: 'Ordered reporting channel codes and display names.' },
    source: { type: 'object', required: true, description: 'Exact immutable nImport release identity that supplied the catalogue.' },
  },
};
for (const name of ['couponOfferSupply', 'couponOwnerAllowance', 'couponAcquisitionReservation',
  'couponRedeemerAgreement', 'couponAcquisitionProjection']) {
  module.exports.promotion[name] = {
    super: 'base', model: true, schemaPolicies: ['operational'],
    service: { enabled: true }, router: { enabled: false },
    transaction: { enabled: true, sideEffects: 'none' },
    cache: { enabled: false }, event: { enabled: false }, search: { enabled: false },
    readProtection: { owner: 'DefaultCouponAcquisitionPersistenceService' },
    indexes: { individual: { couponRecordIdentity: { name: 'code', enabled: true, options: { unique: true } } } },
    definition: {
      code: { type: 'string', required: true, description: 'Deterministic owner identity.' },
      tenant: { type: 'string', required: true, description: 'Runtime isolation and generated persistence key.' },
      enterpriseCode: { type: 'string', required: name !== 'couponAcquisitionProjection', description: 'Issuing Enterprise association; tenant-wide private reporting has no invented Enterprise.' },
      promotionCode: { type: 'string', required: false, description: 'Original offer identity.' },
      revision: { type: 'int', required: true, description: 'Owner compare-and-set revision.' },
      evidence: { type: 'object', required: true, description: 'Private typed owner state, counters or immutable source evidence.' },
    },
  };
}

module.exports.promotion.promotionRuntimeReceiverApproval = {
    super: 'runtimeReceiverApprovalRecord',
    model: true,
    service: { enabled: true },
    runtimeReceiverApprovalScopes: {
        acquisitionRefresh: ["promotion", "acquisitionReporting", "refresh", "callers"],
    },
};

/** Only these owner operations can be delegated. Resolve caller placement from the active graph. */
module.exports.promotion.promotionDelegationControl = {
    super: 'runtimeDelegationControl', model: true, service: { enabled: true }, router: { enabled: false },
    delegationWorkspace: { label: 'Promotion', permission: 'commerce.promotion.manage', category: 'commerceManagement', order: 1856 },
    delegationActions: {
        "acquisitionRefresh": {
            "receiver": "OPERATIONAL",
            "choices": [
                {
                    "label": "Refresh coupon acquisition reports",
                    "callerModule": "promotion",
                    "publication": "OPERATIONAL"
                }
            ]
        }
    },
};
