/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
/** @module commsSchema/src/schemas/schemas @description Declares provider-neutral Communication source schemas; all generated generic routes remain disabled. @layer schema @owner commsSchema @override Later schema overlays may add compatible fields without moving domain or provider authority. */
module.exports = { commsSchema: {
    commsTemplate: { dataReleaseOperations: { saveAll: { preview: 'DefaultDataReleaseService.previewKeyedSaves' } }, super: 'base', model: true, schemaPolicies: ['operational'], service: { enabled: true }, router: { groups: { schemaOperations: true }, enabled: true }, cache: { enabled: false }, event: { enabled: false }, search: { enabled: false }, definition: { tenant: { type: 'string', required: true , description: 'Identifies the runtime tenant partition that scopes this record.'}, code: { type: 'string', required: true , description: 'Uniquely identifies this record for references, APIs, imports, and business administration.'}, purpose: { type: 'string', required: true , description: 'Stores the purpose value used by this record.'}, channels: { type: 'array', required: true , description: 'Lists the channels associated with this record.'}, declaredVariables: { type: 'array', required: true , description: 'Lists the declared variables associated with this record.'}, currentVersion: { type: 'int', required: true , description: 'Stores the numeric current version used by this record.'}, status: { type: 'string', required: true, enum: ['DRAFT', 'ACTIVE', 'RETIRED'] , description: 'Tracks the lifecycle state that controls whether this record can be used in business processes.'}, correlationId: { type: 'string', required: true , description: 'Stores the correlation identifier used to correlate this record.'} } },
    commsTemplateVersion: { dataReleaseOperations: { saveAll: { preview: 'DefaultDataReleaseService.previewKeyedSaves' } }, super: 'base', model: true, schemaPolicies: ['operational'], service: { enabled: true }, router: { groups: { schemaOperations: true }, enabled: true }, cache: { enabled: false }, event: { enabled: false }, search: { enabled: false }, definition: { tenant: { type: 'string', required: true , description: 'Identifies the runtime tenant partition that scopes this record.'}, templateCode: { type: 'string', required: true , description: 'Stores the template code used to classify, link, or resolve this record.'}, version: { type: 'int', required: true , description: 'Stores the numeric version used by this record.'}, locale: { type: 'string', required: true , description: 'Stores the locale code used for language, formatting, and regional behavior.'}, channel: { type: 'string', required: true , description: 'Stores the channel value used by this record.'}, subjectTemplate: { type: 'string', required: false , description: 'Stores the subject template value used by this record.'}, bodyTemplate: { type: 'string', required: true , description: 'Stores the body template value used by this record.'}, checksum: { type: 'string', required: true , description: 'Stores the checksum value used by this record.'}, status: { type: 'string', required: true, enum: ['VALIDATED', 'ACTIVE', 'RETIRED'] , description: 'Tracks the lifecycle state that controls whether this record can be used in business processes.'}, validatedAt: { type: 'date', required: true , description: 'Records when the validated event or value applies.'}, correlationId: { type: 'string', required: true , description: 'Stores the correlation identifier used to correlate this record.'} } },
    commsIntent: { super: 'base', model: true, schemaPolicies: ['operational'], service: { enabled: true }, router: { groups: { schemaOperations: true }, enabled: true }, cache: { enabled: false }, event: { enabled: false }, search: { enabled: false }, definition: { tenant: { type: 'string', required: true , description: 'Identifies the runtime tenant partition that scopes this record.'}, sourceModule: { type: 'string', required: true , description: 'Stores the source module value used by this record.'}, sourceType: { type: 'string', required: true , description: 'Classifies this record by source type for validation and business handling.'}, sourceCode: { type: 'string', required: true , description: 'Stores the source code used to classify, link, or resolve this record.'}, templateCode: { type: 'string', required: true , description: 'Stores the template code used to classify, link, or resolve this record.'}, templateVersion: { type: 'int', required: true , description: 'Stores the numeric template version used by this record.'}, recipientId: { type: 'string', required: true , description: 'Stores the recipient identifier used to correlate this record.'}, recipientAddressReference: { type: 'string', required: true , description: 'Stores the recipient address reference value used by this record.'}, purpose: { type: 'string', required: true , description: 'Stores the purpose value used by this record.'}, channel: { type: 'string', required: true , description: 'Stores the channel value used by this record.'}, locale: { type: 'string', required: true , description: 'Stores the locale code used for language, formatting, and regional behavior.'}, variablesHash: { type: 'string', required: true , description: 'Stores the variables hash value used by this record.'}, idempotencyKey: { type: 'string', required: true , description: 'Stores the idempotency key value used by this record.'}, status: { type: 'string', required: true, enum: ['ACCEPTED', 'SUPPRESSED', 'QUEUED', 'DELIVERING', 'DELIVERED', 'FAILED', 'CANCELLED', 'RETRY_PENDING', 'UNCERTAIN', 'DEAD_LETTER'] , description: 'Tracks the lifecycle state that controls whether this record can be used in business processes.'}, createdAt: { type: 'date', required: true , description: 'Records when the created event or value applies.'}, expiresAt: { type: 'date', required: false , description: 'Records when the expires event or value applies.'}, correlationId: { type: 'string', required: true , description: 'Stores the correlation identifier used to correlate this record.'} } },
    commsDeliveryAttempt: { super: 'base', model: true, schemaPolicies: ['operational'], service: { enabled: true }, router: { groups: { schemaOperations: true }, enabled: true }, cache: { enabled: false }, event: { enabled: false }, search: { enabled: false }, definition: { tenant: { type: 'string', required: true , description: 'Identifies the runtime tenant partition that scopes this record.'}, intentCode: { type: 'string', required: true , description: 'Stores the intent code used to classify, link, or resolve this record.'}, providerCode: { type: 'string', required: true , description: 'Stores the provider code used to classify, link, or resolve this record.'}, channel: { type: 'string', required: true , description: 'Stores the channel value used by this record.'}, attempt: { type: 'int', required: true , description: 'Stores the numeric attempt used by this record.'}, status: { type: 'string', required: true, enum: ['PENDING', 'ACCEPTED', 'DELIVERED', 'FAILED', 'RETRY_PENDING', 'DEAD_LETTER', 'UNCERTAIN', 'SUPPRESSED'] , description: 'Tracks the lifecycle state that controls whether this record can be used in business processes.'}, providerReference: { type: 'string', required: false , description: 'Stores provider-specific reference data needed to resolve this record.'}, responseCode: { type: 'string', required: false , description: 'Stores the response code used to classify, link, or resolve this record.'}, nextAttemptAt: { type: 'date', required: false , description: 'Records when the next attempt event or value applies.'}, attemptedAt: { type: 'date', required: true , description: 'Records when the attempted event or value applies.'}, deliveredAt: { type: 'date', required: false , description: 'Records when the delivered event or value applies.'}, correlationId: { type: 'string', required: true , description: 'Stores the correlation identifier used to correlate this record.'} } },
    commsSuppression: { super: 'base', model: true, schemaPolicies: ['operational'], service: { enabled: true }, router: { groups: { schemaOperations: true }, enabled: true }, cache: { enabled: false }, event: { enabled: false }, search: { enabled: false }, definition: { tenant: { type: 'string', required: true , description: 'Identifies the runtime tenant partition that scopes this record.'}, recipientId: { type: 'string', required: true , description: 'Stores the recipient identifier used to correlate this record.'}, purpose: { type: 'string', required: true , description: 'Stores the purpose value used by this record.'}, channel: { type: 'string', required: true , description: 'Stores the channel value used by this record.'}, reasonCode: { type: 'string', required: true , description: 'Stores the reason code used to classify, link, or resolve this record.'}, source: { type: 'string', required: true , description: 'Stores the source value used by this record.'}, activeFrom: { type: 'date', required: true , description: 'Records when the active from event or value applies.'}, activeUntil: { type: 'date', required: false , description: 'Records when the active until event or value applies.'}, correlationId: { type: 'string', required: true , description: 'Stores the correlation identifier used to correlate this record.'} } },
    commsInboxMessage: { super: 'base', model: true, schemaPolicies: ['customerOwned'], service: { enabled: true }, router: { groups: { schemaOperations: true }, enabled: true }, cache: { enabled: false }, event: { enabled: false }, search: { enabled: false }, definition: { tenant: { type: 'string', required: true , description: 'Identifies the runtime tenant partition that scopes this record.'}, recipientId: { type: 'string', required: true , description: 'Stores the recipient identifier used to correlate this record.'}, intentCode: { type: 'string', required: true , description: 'Stores the intent code used to classify, link, or resolve this record.'}, title: { type: 'string', required: true , description: 'Stores the title value used by this record.'}, body: { type: 'string', required: true , description: 'Stores the body value used by this record.'}, actionReferences: { type: 'array', required: false , description: 'Lists the action references associated with this record.'}, status: { type: 'string', required: true, enum: ['UNREAD', 'READ', 'ARCHIVED', 'EXPIRED'] , description: 'Tracks the lifecycle state that controls whether this record can be used in business processes.'}, createdAt: { type: 'date', required: true , description: 'Records when the created event or value applies.'}, readAt: { type: 'date', required: false , description: 'Records when the read event or value applies.'}, expiresAt: { type: 'date', required: false , description: 'Records when the expires event or value applies.'}, correlationId: { type: 'string', required: true , description: 'Stores the correlation identifier used to correlate this record.'} } },
    commsVerificationChallenge: { super: 'base', model: true, schemaPolicies: ['operational'], service: { enabled: true }, router: { groups: { schemaOperations: true }, enabled: true }, cache: { enabled: false }, event: { enabled: false }, search: { enabled: false }, definition: { tenant: { type: 'string', required: true , description: 'Identifies the runtime tenant partition that scopes this record.'}, purpose: { type: 'string', required: true , description: 'Stores the purpose value used by this record.'}, subjectReference: { type: 'string', required: true , description: 'Stores the subject reference value used by this record.'}, channel: { type: 'string', required: true , description: 'Stores the channel value used by this record.'}, destinationHash: { type: 'string', required: true , description: 'Stores the destination hash value used by this record.'}, secretHash: { type: 'string', required: true , description: 'Stores the secret hash value used by this record.'}, attempt: { type: 'int', required: true , description: 'Stores the numeric attempt used by this record.'}, maximumAttempts: { type: 'int', required: true , description: 'Stores the numeric maximum attempts used by this record.'}, status: { type: 'string', required: true, enum: ['PENDING', 'DELIVERED', 'VERIFIED', 'EXPIRED', 'LOCKED', 'CANCELLED'] , description: 'Tracks the lifecycle state that controls whether this record can be used in business processes.'}, expiresAt: { type: 'date', required: true , description: 'Records when the expires event or value applies.'}, verifiedAt: { type: 'date', required: false , description: 'Records when the verified event or value applies.'}, correlationId: { type: 'string', required: true , description: 'Stores the correlation identifier used to correlate this record.'} } }
} };

// Private retry material and managed compare-and-set claims belong to Communication storage.
module.exports.commsSchema.commsIntent.definition.requiresSourceEligibility = {
    type: 'bool', required: false,
    description: 'Immutable command requires fresh read-only source and recipient eligibility before every send attempt.',
};
module.exports.commsSchema.commsTemplate.definition.revision = {
    type: 'int', required: true, default: 1, description: 'Owner revision for concurrent channel changes.'
};
module.exports.commsSchema.commsTemplate.definition.sourceModules = {
    type: 'array', required: false, description: 'Explicit authorized source modules; legacy missing lists never imply wildcard authority.'
};
module.exports.commsSchema.commsTemplateVersion.definition.resourceCode = {
    type: 'string', required: false, description: 'Stable module-owned template resource identity; reference records carry no presentation body.'
};
module.exports.commsSchema.commsTemplateVersion.definition.bodyTemplate.required = false;

module.exports.commsSchema.commsSchemaRuntimeReceiverApproval = {
    super: 'runtimeReceiverApprovalRecord',
    model: true,
    service: { enabled: true },
    runtimeReceiverApprovalScopes: {
        intentSources: null,
        verificationSources: null,
        telegramOutboundDelivery: null,
        employeeSmtpDelivery: null,
    },
};

Object.assign(module.exports.commsSchema.commsIntent, {backoffice:{enabled:false,concurrency:{managed:true,field:'revision'}}});
Object.assign(module.exports.commsSchema.commsIntent.definition, {
 revision:{type:'int',default:0,required:true,description:'Managed optimistic revision for delivery claims.'},
 lastMutationId:{type:'string',required:false,description:'Private delivery transition marker; only an exact acknowledged owner revision may invoke the provider.'},
 reconciliation:{type:'array',description:'Audited explicit operator decisions for uncertain deliveries; a resend requires a separate retry.'},
 commandHash:{type:'string',description:'Immutable command fingerprint that detects idempotency collisions.'},
 renderedContent:{type:'object',description:'Private immutable rendered message used for durable retry.'},
 attempt:{type:'int',default:0,description:'Number of claimed delivery attempts.'},
 leaseExpiresAt:{type:'date',description:'Expiry after which an interrupted external send becomes uncertain.'},
 nextAttemptAt:{type:'date',description:'Earliest permitted time for a known retryable failure.'},
 providerReference:{type:'string',description:'Provider acceptance reference without recipient or message content.'}
});

// Verification uses its existing private schema; managed revisions prevent stale proof mutations.
Object.assign(module.exports.commsSchema.commsVerificationChallenge, {
    router: { groups: { schemaOperations: false }, enabled: false },
    backoffice: { enabled: false, concurrency: { managed: true, field: 'revision' } }
});
Object.assign(module.exports.commsSchema.commsVerificationChallenge.definition, {
    revision: { type: 'int', default: 0, required: true, description: 'Managed optimistic revision for verification transitions.' },
    sourceModule: { type: 'string', description: 'Authorised purpose owner requesting verification, not an identity grant.' },
    bindingHash: { type: 'string', description: 'Digest binding the tenant, source, purpose, subject, destination and trusted continuation.' },
    generation: { type: 'int', description: 'Current code generation; replacement atomically invalidates earlier code and proof.' },
    issuedAt: { type: 'date', description: 'Server-controlled time of the current issue.' },
    nextIssueAt: { type: 'date', description: 'Server-controlled earliest replacement time.' },
    proofHash: { type: 'string', description: 'Private digest of the transient verified continuation proof; never returned by generic APIs.' },
    proofExpiresAt: { type: 'date', description: 'Verified proof expiry, never later than challenge expiry.' },
    consumedAt: { type: 'date', description: 'Time of the one acknowledged proof consumption.' },
    consumedOperationHash: { type: 'string', description: 'Private receipt binding consumption to an owning business command; not authorisation to rerun it.' },
    consumedProofHash: { type: 'string', description: 'Private verifier for read-only consumption receipt recovery; never a second execution grant or public API field.' },
    lastMutationId: { type: 'string', description: 'Private per-attempt write marker used to confirm exact acknowledged persistence.' }
});
module.exports.commsSchema.commsVerificationChallenge.definition.status.enum.push('CONSUMED');

// Runtime/provider configuration failures are persisted outcomes, not successful delivery.
module.exports.commsSchema.commsIntent.definition.status.enum.push('UNCONFIGURED');
module.exports.commsSchema.commsDeliveryAttempt.definition.status.enum.push('UNCONFIGURED');

// Private transport receipt: tenant is an isolation key, never business ownership.
module.exports.commsSchema.commsTelegramUpdate = {
    super: 'base', model: true, schemaPolicies: ['telegramInbound'],
    service: { enabled: true }, router: { enabled: false, groups: { schemaOperations: false } },
    backoffice: { enabled: false }, cache: { enabled: false },
    event: { enabled: false }, search: { enabled: false },
    indexes: { composite: {
        tenant: { enabled: true, name: 'tenant', options: { unique: true } },
        applicationSubject: { enabled: true, name: 'applicationSubject', options: { unique: true } },
        updateId: { enabled: true, name: 'updateId', options: { unique: true } }
    } },
    definition: {
        code: { type: 'string', primary: true, required: true, description: 'Stable digest of tenant, bot subject and Telegram update id; insert-only replay key.' },
        tenant: { type: 'string', required: true, description: 'Trusted runtime partition for durable transport deduplication, not enterprise ownership.' },
        applicationSubject: { type: 'string', required: true, description: 'Configured stable bot id, independent of secret and receiver-path rotation.' },
        updateId: { type: 'int', required: true, description: 'Telegram update_id bound to exactly one canonical payload digest.' },
        payloadHash: { type: 'string', required: true, description: 'Digest of the complete bounded canonical update; no raw message storage.' },
        claimId: { type: 'string', required: true, description: 'Private random insertion marker proving the one acknowledged response claimant.' },
        disposition: { type: 'string', required: true, enum: ['LAUNCH_REPLY_RESERVED', 'IGNORED'], description: 'Transport reservation only, never sent, delivered, linked or logged-in proof.' },
        receivedAt: { type: 'date', required: true, description: 'Owner receipt creation time; receipts have no automatic replay expiry.' }
    }
};

module.exports.commsSchema.commsSchemaDelegationControl = {
    super: 'runtimeDelegationControl', model: true, service: { enabled: true }, router: { enabled: false },
    // Both sender resolvers return module codes. Neither represents a business Enterprise.
    delegationWorkspace: {
        label: 'Communication', subject: 'module', permission: '*',
        category: 'communicationManagement', order: 1866,
    },
    delegationActions: {
        intentSources: { receiver: 'OPERATIONAL', choices: [{
            label: 'Request messages', field: 'Sending module', options: 'DefaultCommunicationRuntimeService.senderOptions',
            resolver: 'DefaultCommunicationRuntimeService.reviewSender',
        }] },
        verificationSources: { receiver: 'OPERATIONAL', choices: [{
            label: 'Request identity verification', field: 'Sending module', options: 'DefaultCommunicationRuntimeService.senderOptions',
            resolver: 'DefaultCommunicationRuntimeService.reviewSender',
        }] },
    },
};

module.exports.commsSchema.commsSchemaOperationControl = {
    super: 'runtimeOperationControl', model: true, service: { enabled: true }, router: { enabled: false },
    selectionScope: ['telegramOutboundDelivery', 'employeeSmtpDelivery'],
    definition: { selection: { type: 'string', description: 'Private logical credential reference only.' } },
};
