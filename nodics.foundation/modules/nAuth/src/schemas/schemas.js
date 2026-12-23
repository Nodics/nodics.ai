/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nAuth/src/schemas/schemas
 * @description Defines nAuth schema metadata, model contracts, and generated capability settings.
 * @layer schema
 * @owner auth
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    default: {
        runtimeOperationControl: {
            super: 'base', model: false,
            service: { enabled: false }, router: { enabled: false }, backoffice: { enabled: false },
            cache: { enabled: false }, event: { enabled: false }, search: { enabled: false },
            accessGroups: { serviceAccountUserGroup: 10 },
            indexes: { individual: { operationIdentity: { name: 'code', enabled: true, options: { unique: true } } } },
            definition: {
                revision: { type: 'int', required: true, description: 'Last confirmed owner revision for conditional changes.' },
                enabled: { type: 'bool', required: true, description: 'Whether the owner allows new operations in this scope.' },
                changedBy: { type: 'string', required: true, description: 'Administrator recording the last change.' },
                reason: { type: 'string', required: true, description: 'Reason for changing operation availability.' },
                subject: { type: 'object', required: true, description: 'Receiver scope and exact business operation controlled here.' },
            },
        },
        runtimeDelegationControl: {
            super: 'runtimeOperationControl', model: false,
            service: { enabled: false }, router: { enabled: false }, backoffice: { enabled: false },
            definition: {
                grants: { type: 'array', required: true, description: 'Exact authorized entries for one receiving operation.' },
                sourceDigest: { type: 'string', required: true, description: 'Original receipt or compatibility selection at the first edit.' },
                suspended: { type: 'array', required: false, description: 'Individual approved effects paused by the owning Enterprise. Cannot add an authorization.' },
                grantDigest: { type: 'string', required: true, description: 'Integrity check over the current decision entries.' },
            },
        },
        runtimeReceiverApprovalRecord: {
            super: 'base', model: false,
            service: { enabled: false }, router: { enabled: false },
            backoffice: { enabled: false }, cache: { enabled: false }, event: { enabled: false }, search: { enabled: false },
            accessGroups: { serviceAccountUserGroup: 10 },
            indexes: { individual: { receiverApprovalIdentity: { name: 'code', enabled: true, options: { unique: true } } } },
            definition: {
                tenant: { type: 'string', required: true, description: 'Tenant of the original permission check.' },
                receiver: { type: 'object', required: true, description: 'Canonical project, environment, server, module and publication receiving the operation.' },
                scopeCode: { type: 'string', required: true, description: 'Exact owner-defined operation selection.' },
                entries: { type: 'array', required: true, description: 'Complete reviewed scope snapshot in its original order.' },
                digest: { type: 'string', required: true, description: 'Canonical checksum of the exact scoped entries.' },
                status: { type: 'string', required: true, description: 'Current approved or permanent revoked state.' },
                adoptedBy: { type: 'string', required: true, description: 'Original signed operator who adopted the selection.' },
                adoptionSource: { type: 'object', required: true, description: 'Original reviewed release identity.' },
                revokedBy: { type: 'string', required: false, description: 'Original signed operator who revoked the selection.' },
                revocationSource: { type: 'object', required: false, description: 'Original reviewed revocation release identity.' },
            },
        },
    },
};
