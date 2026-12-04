/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module copilotProvider/src/schemas/schemas
 * @description Schema definition registry for this boundary.
 * @layer schema
 * @owner copilotProvider
 * @override Later active modules may extend or replace this registry through Nodics layering.
 */
module.exports = {
    copilotProvider: {
        copilotUsageReceipt: {
            super: 'base',
            model: true,
            service: { enabled: true },
            router: { groups: { schemaOperations: false }, enabled: false },
            event: { enabled: false },
            cache: { enabled: false },
            definition: {
                tenantCode: {
                    type: 'string',
                    required: true,
                    description: 'Framework evidence isolation envelope.',
                },
                enterpriseCode: {
                    type: 'string',
                    required: true,
                    description: 'Trusted owning enterprise.',
                },
                principalCode: {
                    type: 'string',
                    required: true,
                    description: 'Original model-call principal.',
                },
                periodKey: {
                    type: 'string',
                    required: true,
                    description: 'Original accounting period.',
                },
                callId: {
                    type: 'string',
                    required: true,
                    description: 'Original reservation identity.',
                },
                measurement: {
                    type: 'object',
                    required: true,
                    description:
                        'Measured provider counters only, never prompt or response.',
                },
                measuredAt: {
                    type: 'date',
                    required: true,
                    description: 'Capture instant.',
                },
                digest: {
                    type: 'string',
                    required: true,
                    description: 'Canonical receipt content binding.',
                },
            },
            indexes: {
                individual: {
                    receiptIdentity: {
                        name: 'code',
                        enabled: true,
                        options: { unique: true },
                    },
                },
            },
        },
        copilotBudget: {
            super: 'base',
            model: true,
            service: { enabled: true },
            router: { groups: { schemaOperations: false }, enabled: false },
            cache: { enabled: false },
            event: { enabled: false },
            transaction: { enabled: true, sideEffects: 'none' },
            definition: {
                tenantCode: { type: 'string', required: true, description: 'Tenant obtained from the owning Enterprise in Profile.' },
                enterpriseCode: { type: 'string', required: true, description: 'Enterprise whose token spending is governed by this allocation.' },
                ownerType: { type: 'string', required: true, description: 'Identifies the Enterprise budget or an individual employee allocation.' },
                principalCode: { type: 'string', required: false, description: 'Profile employee identifier for an individual allocation.' },
                parentBudgetCode: { type: 'string', required: false, description: 'Enterprise budget from which the employee allocation draws.' },
                limit: { type: 'int', required: true, description: 'Maximum token allowance for this budget during an accounting period.' },
                defaultLimit: { type: 'int', required: false, description: 'Fallback token allowance used when the accounting owner resolves an allocation.' },
                adapters: { type: 'array', required: false, description: 'Provider adapters the Enterprise permits under this budget.' },
                profiles: { type: 'array', required: false, description: 'Provider profiles the Enterprise permits under this budget.' },
                revision: { type: 'int', required: true, description: 'Budget revision used to reject stale allocation changes.' },
                changes: { type: 'array', required: true, description: 'Audit trail of allocations, amendments and revocations.' },
            },
            indexes: {
                individual: {
                    copilotBudgetIdentity: { name: 'code', enabled: true, options: { unique: true } },
                },
            },
        },
        copilotUsagePeriod: {
            super: 'base',
            model: true,
            service: { enabled: true },
            router: { groups: { schemaOperations: false }, enabled: false },
            event: { enabled: false },
            cache: { enabled: false },
            definition: {
                tenantCode: {
                    type: 'string',
                    required: true,
                    description:
                        'Framework accounting envelope runtime isolation key.',
                },
                periodKey: {
                    type: 'string',
                    required: true,
                    description: 'Immutable local calendar period identity.',
                },
                revision: {
                    type: 'int',
                    required: true,
                    description: 'Atomic accounting revision.',
                },
                journal: {
                    type: 'object',
                    required: true,
                    description:
                        'Bounded attribution and reservation entries; never prompt or response content.',
                },
                createdAt: {
                    type: 'date',
                    required: true,
                    description: 'Period accounting creation instant.',
                },
                updatedAt: {
                    type: 'date',
                    required: true,
                    description: 'Last accounting transition instant.',
                },
            },
            indexes: {
                individual: {
                    usagePeriodIdentity: {
                        name: 'code',
                        enabled: true,
                        options: { unique: true },
                    },
                },
            },
        },
    },
};
