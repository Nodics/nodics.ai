/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module order/src/schemas/schemas
 * @description Defines governed Commerce lifecycle evidence.
 * @layer schema
 * @owner order
 * @override A later active module can extend the existing schema declarations at src/schemas/schemas.js through the schema loader.
 */
module.exports = { order: {
    commerceOrder: Object.assign({ super: 'base', model: true, schemaPolicies: ['operational'], service: { enabled: true }, router: { groups: { schemaOperations: true }, enabled: true }, cache: { enabled: false }, event: { enabled: false }, search: { enabled: false } }, { definition: { code: { type: 'string', required: true , description: 'Uniquely identifies this record for references, APIs, imports, and business administration.'}, tenant: { type: 'string', required: true , description: 'Identifies the runtime tenant partition that scopes this record.'}, enterpriseCode: { type: 'string', required: false , description: 'Stores the enterprise code used to classify, link, or resolve this record.'}, ownerId: { type: 'string', required: false , description: 'Identifies the principal or business owner responsible for this record.'}, orderCode: { type: 'string', required: false , description: 'Stores the order code used to classify, link, or resolve this record.'}, applicationCode: { type: 'string', required: false, readOnly: true, readOnlyOnUpdate: true, description: 'Immutable verified application of original checkout placement, absent on historical Orders without evidence.' }, channelCode: { type: 'string', required: false, readOnly: true, readOnlyOnUpdate: true, description: 'Immutable verified semantic sales channel of original checkout placement, absent on historical Orders without evidence.' }, salesChannelCode: { type: 'string', required: false, readOnly: true, readOnlyOnUpdate: true, description: 'Optional immutable Store Sales Channel record identity of original checkout placement.' }, cartCode: { type: 'string', required: false , description: 'Stores the cart code used to classify, link, or resolve this record.'}, status: { type: 'string', required: true , description: 'Tracks the lifecycle state that controls whether this record can be used in business processes.'}, revision: { type: 'int', required: true , description: 'Tracks the business revision used for governance, review, and optimistic update checks.'}, idempotencyKey: { type: 'string', required: false , description: 'Stores the idempotency key value used by this record.'}, correlationId: { type: 'string', required: true , description: 'Stores the correlation identifier used to correlate this record.'}, evidence: { type: 'object', required: false , description: 'Stores structured evidence details used by this record.'}, occurredAt: { type: 'date', required: false , description: 'Records when the occurred event or value applies.'}, currency: { type: 'string', required: false , description: 'Stores the currency code used for monetary amounts on this record.'}, subtotalAmount: { type: 'string', required: false , description: 'Stores the subtotal amount used for calculation, reporting, or settlement.'}, promotionDiscountAmount: { type: 'string', required: false , description: 'Stores the promotion discount amount used for calculation, reporting, or settlement.'}, taxAmount: { type: 'string', required: false , description: 'Stores the tax amount used for calculation, reporting, or settlement.'}, totalAmount: { type: 'string', required: false , description: 'Stores the total amount used for calculation, reporting, or settlement.'}, promotionCode: { type: 'string', required: false , description: 'Stores the promotion code used to classify, link, or resolve this record.'}, couponCode: { type: 'string', required: false , description: 'Stores the coupon code used to classify, link, or resolve this record.'} } }),
    commerceOrderEntry: Object.assign({ super: 'base', model: true, schemaPolicies: ['operational'], service: { enabled: true }, router: { groups: { schemaOperations: true }, enabled: true }, cache: { enabled: false }, event: { enabled: false }, search: { enabled: false } }, { definition: { code: { type: 'string', required: true , description: 'Uniquely identifies this record for references, APIs, imports, and business administration.'}, tenant: { type: 'string', required: true , description: 'Identifies the runtime tenant partition that scopes this record.'}, enterpriseCode: { type: 'string', required: false , description: 'Stores the enterprise code used to classify, link, or resolve this record.'}, ownerId: { type: 'string', required: false , description: 'Identifies the principal or business owner responsible for this record.'}, orderCode: { type: 'string', required: false , description: 'Stores the order code used to classify, link, or resolve this record.'}, cartCode: { type: 'string', required: false , description: 'Stores the cart code used to classify, link, or resolve this record.'}, status: { type: 'string', required: true , description: 'Tracks the lifecycle state that controls whether this record can be used in business processes.'}, revision: { type: 'int', required: true , description: 'Tracks the business revision used for governance, review, and optimistic update checks.'}, idempotencyKey: { type: 'string', required: false , description: 'Stores the idempotency key value used by this record.'}, correlationId: { type: 'string', required: true , description: 'Stores the correlation identifier used to correlate this record.'}, evidence: { type: 'object', required: false , description: 'Stores structured evidence details used by this record.'}, occurredAt: { type: 'date', required: false , description: 'Records when the occurred event or value applies.'}, productCode: { type: 'string', required: false , description: 'Stores the product code used to classify, link, or resolve this record.'}, sku: { type: 'string', required: false , description: 'Stores the SKU used to identify the purchasable product or variant.'}, quantity: { type: 'string', required: false , description: 'Stores the quantity value used by this record.'}, unitAmount: { type: 'string', required: false , description: 'Stores the unit amount used for calculation, reporting, or settlement.'} } }),
    orderHistory: Object.assign({ super: 'base', model: true, schemaPolicies: ['operational'], service: { enabled: true }, router: { groups: { schemaOperations: true }, enabled: true }, cache: { enabled: false }, event: { enabled: false }, search: { enabled: false } }, { definition: { code: { type: 'string', required: true , description: 'Uniquely identifies this record for references, APIs, imports, and business administration.'}, tenant: { type: 'string', required: true , description: 'Identifies the runtime tenant partition that scopes this record.'}, enterpriseCode: { type: 'string', required: false , description: 'Stores the enterprise code used to classify, link, or resolve this record.'}, ownerId: { type: 'string', required: false , description: 'Identifies the principal or business owner responsible for this record.'}, orderCode: { type: 'string', required: false , description: 'Stores the order code used to classify, link, or resolve this record.'}, cartCode: { type: 'string', required: false , description: 'Stores the cart code used to classify, link, or resolve this record.'}, status: { type: 'string', required: true , description: 'Tracks the lifecycle state that controls whether this record can be used in business processes.'}, revision: { type: 'int', required: true , description: 'Tracks the business revision used for governance, review, and optimistic update checks.'}, idempotencyKey: { type: 'string', required: false , description: 'Stores the idempotency key value used by this record.'}, correlationId: { type: 'string', required: true , description: 'Stores the correlation identifier used to correlate this record.'}, evidence: { type: 'object', required: false , description: 'Stores structured evidence details used by this record.'}, occurredAt: { type: 'date', required: false , description: 'Records when the occurred event or value applies.'} } }),
    orderLifecycleRequest: Object.assign({ super: 'base', model: true, schemaPolicies: ['operational'], service: { enabled: true }, router: { groups: { schemaOperations: true }, enabled: true }, cache: { enabled: false }, event: { enabled: false }, search: { enabled: false } }, { definition: { code: { type: 'string', required: true , description: 'Uniquely identifies this record for references, APIs, imports, and business administration.'}, tenant: { type: 'string', required: true , description: 'Identifies the runtime tenant partition that scopes this record.'}, enterpriseCode: { type: 'string', required: false , description: 'Stores the enterprise code used to classify, link, or resolve this record.'}, ownerId: { type: 'string', required: false , description: 'Identifies the principal or business owner responsible for this record.'}, orderCode: { type: 'string', required: false , description: 'Stores the order code used to classify, link, or resolve this record.'}, cartCode: { type: 'string', required: false , description: 'Stores the cart code used to classify, link, or resolve this record.'}, status: { type: 'string', required: true , description: 'Tracks the lifecycle state that controls whether this record can be used in business processes.'}, revision: { type: 'int', required: true , description: 'Tracks the business revision used for governance, review, and optimistic update checks.'}, idempotencyKey: { type: 'string', required: false , description: 'Stores the idempotency key value used by this record.'}, correlationId: { type: 'string', required: true , description: 'Stores the correlation identifier used to correlate this record.'}, evidence: { type: 'object', required: false , description: 'Stores structured evidence details used by this record.'}, occurredAt: { type: 'date', required: false , description: 'Records when the occurred event or value applies.'}, requestType: { type: 'string', required: false , description: 'Classifies this record by request type for validation and business handling.'}, reasonCode: { type: 'string', required: false , description: 'Stores the reason code used to classify, link, or resolve this record.'} } }),
    orderLifecycleVersion: Object.assign({ super: 'base', model: true, schemaPolicies: ['operational'], service: { enabled: true }, router: { groups: { schemaOperations: true }, enabled: true }, cache: { enabled: false }, event: { enabled: false }, search: { enabled: false } }, { definition: { code: { type: 'string', required: true , description: 'Uniquely identifies this record for references, APIs, imports, and business administration.'}, tenant: { type: 'string', required: true , description: 'Identifies the runtime tenant partition that scopes this record.'}, enterpriseCode: { type: 'string', required: false , description: 'Stores the enterprise code used to classify, link, or resolve this record.'}, ownerId: { type: 'string', required: false , description: 'Identifies the principal or business owner responsible for this record.'}, orderCode: { type: 'string', required: false , description: 'Stores the order code used to classify, link, or resolve this record.'}, cartCode: { type: 'string', required: false , description: 'Stores the cart code used to classify, link, or resolve this record.'}, status: { type: 'string', required: true , description: 'Tracks the lifecycle state that controls whether this record can be used in business processes.'}, revision: { type: 'int', required: true , description: 'Tracks the business revision used for governance, review, and optimistic update checks.'}, idempotencyKey: { type: 'string', required: false , description: 'Stores the idempotency key value used by this record.'}, correlationId: { type: 'string', required: true , description: 'Stores the correlation identifier used to correlate this record.'}, evidence: { type: 'object', required: false , description: 'Stores structured evidence details used by this record.'}, occurredAt: { type: 'date', required: false , description: 'Records when the occurred event or value applies.'}, requestType: { type: 'string', required: false , description: 'Classifies this record by request type for validation and business handling.'}, reasonCode: { type: 'string', required: false , description: 'Stores the reason code used to classify, link, or resolve this record.'} } }),
    orderReversalCalculation: Object.assign({ super: 'base', model: true, schemaPolicies: ['operational'], service: { enabled: true }, router: { groups: { schemaOperations: true }, enabled: true }, cache: { enabled: false }, event: { enabled: false }, search: { enabled: false } }, { definition: { code: { type: 'string', required: true , description: 'Uniquely identifies this record for references, APIs, imports, and business administration.'}, tenant: { type: 'string', required: true , description: 'Identifies the runtime tenant partition that scopes this record.'}, enterpriseCode: { type: 'string', required: false , description: 'Stores the enterprise code used to classify, link, or resolve this record.'}, ownerId: { type: 'string', required: false , description: 'Identifies the principal or business owner responsible for this record.'}, orderCode: { type: 'string', required: false , description: 'Stores the order code used to classify, link, or resolve this record.'}, cartCode: { type: 'string', required: false , description: 'Stores the cart code used to classify, link, or resolve this record.'}, status: { type: 'string', required: true , description: 'Tracks the lifecycle state that controls whether this record can be used in business processes.'}, revision: { type: 'int', required: true , description: 'Tracks the business revision used for governance, review, and optimistic update checks.'}, idempotencyKey: { type: 'string', required: false , description: 'Stores the idempotency key value used by this record.'}, correlationId: { type: 'string', required: true , description: 'Stores the correlation identifier used to correlate this record.'}, evidence: { type: 'object', required: false , description: 'Stores structured evidence details used by this record.'}, occurredAt: { type: 'date', required: false , description: 'Records when the occurred event or value applies.'} } }),
    orderLifecycleCheckpoint: Object.assign({ super: 'base', model: true, schemaPolicies: ['operational'], service: { enabled: true }, router: { groups: { schemaOperations: true }, enabled: true }, cache: { enabled: false }, event: { enabled: false }, search: { enabled: false } }, { definition: { code: { type: 'string', required: true , description: 'Uniquely identifies this record for references, APIs, imports, and business administration.'}, tenant: { type: 'string', required: true , description: 'Identifies the runtime tenant partition that scopes this record.'}, enterpriseCode: { type: 'string', required: false , description: 'Stores the enterprise code used to classify, link, or resolve this record.'}, ownerId: { type: 'string', required: false , description: 'Identifies the principal or business owner responsible for this record.'}, orderCode: { type: 'string', required: false , description: 'Stores the order code used to classify, link, or resolve this record.'}, cartCode: { type: 'string', required: false , description: 'Stores the cart code used to classify, link, or resolve this record.'}, status: { type: 'string', required: true , description: 'Tracks the lifecycle state that controls whether this record can be used in business processes.'}, revision: { type: 'int', required: true , description: 'Tracks the business revision used for governance, review, and optimistic update checks.'}, idempotencyKey: { type: 'string', required: false , description: 'Stores the idempotency key value used by this record.'}, correlationId: { type: 'string', required: true , description: 'Stores the correlation identifier used to correlate this record.'}, evidence: { type: 'object', required: false , description: 'Stores structured evidence details used by this record.'}, occurredAt: { type: 'date', required: false , description: 'Records when the occurred event or value applies.'}, requestType: { type: 'string', required: false , description: 'Classifies this record by request type for validation and business handling.'}, reasonCode: { type: 'string', required: false , description: 'Stores the reason code used to classify, link, or resolve this record.'} } })
} };
module.exports.order.commerceOrder.backoffice = { operations: ['search', 'read'], description: 'Immutable order projection.' };
module.exports.order.orderLifecycleRequest.backoffice = { operations: ['search', 'read'], description: 'Order-owned cancellation, return, and refund workflow evidence.' };

/** Enforces a single canonical lifecycle case for deterministic command codes. */
module.exports.order.orderLifecycleRequest.indexes = {
  individual: { commandIdentity: { name: "code", enabled: true, options: { unique: true } } },
  composite: {
    tenant: { name: "tenant", enabled: true, options: { unique: true, partialFilterExpression: { "evidence.submissionIntent": { $type: "object" } } } },
    ownerId: { name: "ownerId", enabled: true },
    idempotencyKey: { name: "idempotencyKey", enabled: true }
  }
};

/** Stores one adopted review decision without editing the retained Order or Cart. */
module.exports.order.orderReviewAdmissionRecord = {
  super: "base",
  model: true,
  schemaPolicies: ["operational"],
  service: { enabled: true },
  router: { enabled: false },
  cache: { enabled: false },
  event: { enabled: false },
  search: { enabled: false },
  backoffice: { enabled: false },
  definition: {
    tenant: { type: "string", required: true, description: "Verified original Order tenant." },
    orderCode: { type: "string", required: true, description: "Exact retained Order identity." },
    operation: { type: "string", required: true, description: "One Order dispute or refund admission decision." },
    placement: { type: "object", required: true, description: "Verified local Order deployment and publication context." },
    pins: { type: "object", required: true, description: "Immutable original Order and Cart scope and terms." },
    decision: { type: "object", required: true, description: "Previously admitted Store and physical owner decision." },
    status: { type: "string", required: true, description: "Reviewed admission lifecycle state." },
    revision: { type: "int", required: true, description: "Exact admission revision for revocation." },
    review: { type: "object", required: true, description: "Original independent human review and command." },
    revocation: { type: "object", required: false, description: "Permanent revocation receipt." },
  },
  indexes: { individual: { orderReviewAdmissionIdentity: { name: "code", enabled: true, options: { unique: true } } } },
};

/** Stores an exact first-use policy separately from existing individual review decisions. */
module.exports.order.orderReviewPolicyRecord = {
  super: "base",
  model: true,
  isVersionedEnabled: false,
  schemaPolicies: ["operational"],
  service: { enabled: true },
  router: { enabled: false },
  cache: { enabled: false },
  event: { enabled: false },
  search: { enabled: false },
  backoffice: { enabled: false },
  definition: {
    tenant: { type: "string", required: true, description: "Verified tenant selected by the original import." },
    placement: { type: "object", required: true, description: "Verified Order receiver and publication context." },
    decisions: { type: "object", required: true, description: "Reviewed first-use eligibility for each separately enabled operation." },
    source: { type: "object", required: true, description: "Current EXPLICIT Sample identity, version and checksum." },
    selectorHistory: { type: "array", required: false, description: "Prior signed release, unchanged Store scope, and original receipt for a reviewed selector handoff." },
  },
  indexes: { individual: { orderReviewPolicyIdentity: { name: "code", enabled: true, options: { unique: true } } } },
};

/** Holds first-use approval and permanent revocation for an exact original-capture exception. */
module.exports.order.orderRefundExceptionApproval = {
  super: "base",
  model: true,
  schemaPolicies: ["operational"],
  service: { enabled: true },
  router: { enabled: false },
  cache: { enabled: false },
  event: { enabled: false },
  search: { enabled: false },
  definition: {
    code: { type: "string", required: true, description: "Deterministic approval key for the scoped case and environment." },
    tenant: { type: "string", required: true, description: "Original Order tenant." },
    enterpriseCode: { type: "string", required: true, description: "Original Order Enterprise." },
    environmentName: { type: "string", required: true, description: "Exact canonical environment where the original case was approved." },
    caseCode: { type: "string", required: true, description: "Canonical Order dispute case code." },
    status: { type: "string", required: true, description: "Current approval lifecycle, APPROVED or REVOKED." },
    revision: { type: "int", required: true, description: "Compare-and-set revision for the approval record." },
    pins: { type: "object", required: true, description: "Exact original Order, coupon, entitlement, policy and capture evidence." },
    review: { type: "object", required: true, description: "Immutable human approval command, reason and original case revision." },
    revocation: { type: "object", required: false, description: "Permanent human revocation receipt." },
  },
  indexes: { individual: { approvalIdentity: { name: "code", enabled: true, options: { unique: true } } } },
};

/** Preserves the Fulfillment-owned physical delivery selection on its original Order. */
Object.assign(module.exports.order.commerceOrder.definition, {
  shippingMethod: { type: 'string', required: false, description: 'Fulfillment-approved method code at original Checkout.' },
  deliveryReference: { type: 'string', required: false, description: 'Opaque shopper, Store and Order scoped Fulfillment reference. Shipping address stays with its owner.' }
});

module.exports.order.orderReviewSelection = {
  super: 'runtimeOperationControl', model: true, service: { enabled: true }, router: { enabled: false },
  definition: {
    entries: { type: 'array', required: true, description: 'Reviewed Store choices. An empty selection withdraws access.' },
    baseline: { type: 'string', required: true, description: 'Original immutable owner decision digest.' },
    checksum: { type: 'string', required: true, description: 'Digest of current Store choices.' },
  },
};
