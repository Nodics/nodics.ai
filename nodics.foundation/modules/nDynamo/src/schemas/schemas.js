/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nDynamo/src/schemas/schemas
 * @description Defines nDynamo schema metadata, model contracts, and generated capability settings.
 * @layer schema
 * @owner dynamo
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    dynamo: {
        classConfiguration: {
            super: 'base',
            model: true,
            service: {
                enabled: true
            },
            event: {
                enabled: true,
                type: 'SYNC'
            },
            router: { groups: { schemaOperations: true },
                enabled: true
            },
            tenants: ['default'],
            definition: {
                type: {
                    enum: [ENUMS.ClassType.SERVICE.key, ENUMS.ClassType.FACADE.key, ENUMS.ClassType.CONTROLLER.key, ENUMS.ClassType.UTILS.key],
                    required: true,
                    description: 'What is type of class [SERVICE, FACADE, CONTROLLER, UTILS]'
                }
            }
        },

        routerConfiguration: {
            super: 'base',
            model: true,
            service: {
                enabled: true
            },
            event: {
                enabled: true,
                type: 'SYNC'
            },
            router: {
                enabled: true
            },
            tenants: ['default'],
            definition: {
                moduleName: {
                    type: 'string',
                    required: true,
                    description: 'Required moduleName'
                },
                groupName: {
                    type: 'string',
                    required: false,
                    default: 'runtime',
                    description: 'Router group where this runtime route belongs'
                },
                key: {
                    type: 'string',
                    required: true,
                    description: 'Route path relative to the module API version'
                },
                method: {
                    type: 'string',
                    required: true,
                    description: 'HTTP method for this runtime route'
                },
                controller: {
                    type: 'string',
                    required: true,
                    description: 'Controller service name that owns the operation'
                },
                operation: {
                    type: 'string',
                    required: true,
                    description: 'Controller operation to execute'
                },
                secured: {
                    type: 'bool',
                    required: false,
                    default: true,
                    description: 'Whether this runtime route requires authentication'
                },
                apiVersion: {
                    type: 'string',
                    required: false,
                    default: 'v0',
                    description: 'API version segment for this runtime route'
                },
                accessGroups: {
                    type: 'array',
                    required: false,
                    default: ['userGroup'],
                    description: 'User groups allowed to execute this runtime route'
                },
                cache: {
                    type: 'object',
                    required: false,
                    description: 'Optional route cache configuration'
                },
                requestBody: {
                    type: 'object',
                    required: false,
                    description: 'Optional request body contract metadata'
                },
                $override: {
                    type: 'object',
                    required: false,
                    description: 'Governed override metadata for runtime route changes'
                },
            }
        },
        pipeline: {
            super: 'base',
            model: true,
            service: {
                enabled: true
            },
            event: {
                enabled: true,
                type: 'SYNC'
            },
            router: {
                enabled: true
            },
            tenants: ['default'],
            definition: {

            }
        },

        configurationActivationLog: {
            super: 'base',
            model: true,
            service: {
                enabled: true
            },
            event: {
                enabled: false
            },
            router: { groups: { schemaOperations: true },
                enabled: true
            },
            tenants: ['default'],
            definition: {
                configurationType: {
                    type: 'string',
                    required: true,
                    description: 'Runtime configuration type being activated'
                },
                moduleName: {
                    type: 'string',
                    required: false,
                    description: 'Owning module for the runtime configuration'
                },
                configurationCode: {
                    type: 'string',
                    required: true,
                    description: 'Code of the runtime configuration record'
                },
                action: {
                    type: 'string',
                    required: true,
                    description: 'Runtime configuration action being audited'
                },
                status: {
                    type: 'string',
                    required: true,
                    description: 'Activation result status'
                },
                tenant: {
                    type: 'string',
                    required: false,
                    description: 'Tenant used for activation'
                },
                requestedBy: {
                    type: 'string',
                    required: false,
                    description: 'User or process that requested the activation'
                },
                approvalStatus: {
                    type: 'string',
                    required: false,
                    description: 'Approval state for the runtime activation'
                },
                approvedBy: {
                    type: 'string',
                    required: false,
                    description: 'User or process that approved the runtime activation'
                },
                approvalReason: {
                    type: 'string',
                    required: false,
                    description: 'Reason supplied for approving the runtime activation'
                },
                riskLevel: {
                    type: 'string',
                    required: false,
                    description: 'Risk level assigned by runtime activation policy'
                },
                previousSnapshot: {
                    type: 'object',
                    required: false,
                    description: 'Previous effective configuration snapshot'
                },
                nextSnapshot: {
                    type: 'object',
                    required: false,
                    description: 'Next runtime configuration snapshot'
                },
                warnings: {
                    type: 'array',
                    required: false,
                    description: 'Warnings collected during activation'
                },
                error: {
                    type: 'object',
                    required: false,
                    description: 'Activation error details'
                },
                correlationId: {
                    type: 'string',
                    required: false,
                    description: 'Correlation id from the triggering event or request'
                },
                activationRequestCode: {
                    type: 'string',
                    required: false,
                    description: 'Activation request code linked to this activation attempt'
                }
            }
        },

        configurationActivationRequest: {
            super: 'base',
            model: true,
            service: {
                enabled: true
            },
            event: {
                enabled: false
            },
            router: { enabled: false },
            cache: { enabled: false },
            indexes: {
                individual: { activationRequestIdentity: { name: 'code', enabled: true, options: { unique: true } } },
                composite: {
                    active: { name: 'active', enabled: true },
                    configurationType: { name: 'configurationType', enabled: true },
                    status: { name: 'status', enabled: true },
                    approvalStatus: { name: 'approvalStatus', enabled: true },
                    notBefore: { name: 'notBefore', enabled: true },
                    code: { name: 'code', enabled: true }
                }
            },
            tenants: ['default'],
            definition: {
                revision: { type: 'number', required: true, default: 0, description: 'Exact-revision lifecycle guard; legacy requests must be recreated' },
                lifecycle: { type: 'array', required: true, description: 'Atomic actor and timestamp evidence for request transitions' },
                requestEnterpriseCode: { type: 'string', required: false, description: 'Trusted enterprise at request creation; origin context, not a claim that activation affects only this enterprise. Legacy unbound requests remain unassigned.' },
                notBefore: { type: 'date', required: false, description: 'Earliest permitted activation; optional bounded dispatch is invoked by the existing CronJob owner' },
                configurationType: {
                    type: 'string',
                    required: true,
                    description: 'Runtime configuration type requested for activation'
                },
                configurationCode: {
                    type: 'string',
                    required: true,
                    description: 'Code of the runtime configuration requested for activation'
                },
                moduleName: {
                    type: 'string',
                    required: false,
                    description: 'Owning module for the runtime configuration'
                },
                requestedBy: {
                    type: 'string',
                    required: false,
                    description: 'User or process that created the activation request'
                },
                requestReason: {
                    type: 'string',
                    required: false,
                    description: 'Reason supplied for requesting activation'
                },
                approvalStatus: {
                    type: 'string',
                    required: false,
                    default: 'PENDING',
                    description: 'Approval status for the activation request'
                },
                approvedBy: {
                    type: 'string',
                    required: false,
                    description: 'User or process that approved the activation request'
                },
                approvalReason: {
                    type: 'string',
                    required: false,
                    description: 'Reason supplied during approval or rejection'
                },
                riskLevel: {
                    type: 'string',
                    required: false,
                    description: 'Risk level computed from activation preview'
                },
                preview: {
                    type: 'object',
                    required: false,
                    description: 'Preview captured when the activation request was created'
                },
                configuration: {
                    type: 'object',
                    required: false,
                    description: 'Integrity-bound property patch used for property configuration activation'
                },
                configurationDigest: {
                    type: 'string',
                    required: false,
                    description: 'SHA-256 digest binding approval to the exact property patch'
                },
                status: {
                    type: 'string',
                    required: false,
                    default: 'REQUESTED',
                    description: 'Lifecycle status of the activation request'
                },
                correlationId: {
                    type: 'string',
                    required: false,
                    description: 'Correlation id from the request'
                },
                activationLogCode: {
                    type: 'string',
                    required: false,
                    description: 'Activation audit log code linked after activation'
                },
                activatedBy: {
                    type: 'string',
                    required: false,
                    description: 'Operator that activated the approved runtime change'
                }
            }
        },

        runtimeConfigurationValue: {
            super: 'base',
            model: true,
            service: {
                enabled: true
            },
            event: {
                enabled: false
            },
            router: {
                enabled: false
            },
            tenants: ['default'],
            cache: { enabled: false },
            indexes: { individual: { runtimeGovernedPropertyIdentity: {
                name: 'code', enabled: true,
                options: { unique: true, partialFilterExpression: { ownerModule: 'dynamo', schemaCode: 'tenantProperties' } }
            } } },
            definition: {
                governedProperties: {
                    type: 'object', required: false,
                    description: 'Owner-managed approved property overrides and atomic revision audit; never a generic field update'
                },
                propertyReadFence: {
                    type: ['object', 'null'], required: false,
                    description: 'Private nDynamo operation fence preserving one committed property revision until exact consumer release; never a time-expiring lease or browser-editable configuration'
                },
                ownerModule: {
                    type: 'string',
                    required: true,
                    description: 'Module that owns the runtime configuration contract'
                },
                schemaCode: {
                    type: 'string',
                    required: true,
                    description: 'Runtime configuration schema code declared by the owner module'
                },
                capabilityGroup: {
                    type: 'string',
                    required: false,
                    description: 'Capability group used by operations surfaces'
                },
                category: {
                    type: 'string',
                    required: false,
                    description: 'Schema category used by operations surfaces'
                },
                scope: {
                    type: 'object',
                    required: true,
                    description: 'Runtime scope such as tenant, environment, server, or node'
                },
                tenant: {
                    type: 'string',
                    required: false,
                    description: 'Tenant where the runtime configuration applies'
                },
                fields: {
                    type: 'object',
                    required: true,
                    description: 'Field-code keyed values; sensitive fields contain encrypted envelopes and masked values only'
                },
                status: {
                    type: 'string',
                    required: true,
                    default: 'CONFIGURED',
                    description: 'Effective runtime configuration status'
                },
                revision: {
                    type: 'string',
                    required: true,
                    description: 'Opaque revision for cluster reload and optimistic UI checks'
                },
                requestedBy: {
                    type: 'string',
                    required: false,
                    description: 'User or process that changed the value'
                },
                updatedAt: {
                    type: 'date',
                    required: false,
                    description: 'Runtime configuration update timestamp'
                },
                changedFieldCodes: {
                    type: 'array',
                    required: false,
                    default: [],
                    description: 'Field codes changed in the last update'
                },
                refreshBehavior: {
                    type: 'string',
                    required: false,
                    default: 'runtime',
                    description: 'Owner-declared refresh behavior: runtime or restartRequired'
                }
            }
        },

        schemaAccessPolicy: {
            super: 'base',
            model: true,
            service: {
                enabled: true
            },
            event: {
                enabled: true,
                type: 'SYNC'
            },
            router: {
                enabled: true
            },
            tenants: ['default'],
            definition: {
                moduleName: {
                    type: 'string',
                    required: true,
                    description: 'Owning module for the schema access policy'
                },
                schemaName: {
                    type: 'string',
                    required: true,
                    description: 'Schema controlled by this access policy'
                },
                propertyName: {
                    type: 'string',
                    required: false,
                    description: 'Property controlled by this access policy; omit or use * for schema-level defaults'
                },
                userGroups: {
                    type: 'array',
                    required: false,
                    default: [],
                    description: 'User group codes targeted by this access policy'
                },
                actions: {
                    type: 'array',
                    required: true,
                    description: 'Controlled actions: read, create, update, delete, import, or export'
                },
                effect: {
                    type: 'string',
                    required: true,
                    description: 'Policy effect: ALLOW, DENY, MASK, HIDE, or READONLY'
                },
                priority: {
                    type: 'number',
                    required: false,
                    default: 100,
                    description: 'Lower priority values are evaluated first when multiple policies match'
                },
                appliesToTenants: {
                    type: 'array',
                    required: false,
                    default: [],
                    description: 'Optional tenant codes where this policy applies; empty means all active tenants'
                },
                maskStrategy: {
                    type: 'string',
                    required: false,
                    description: 'Masking strategy used when effect is MASK'
                },
                condition: {
                    type: 'object',
                    required: false,
                    description: 'Optional runtime condition evaluated by project-specific policy resolvers'
                },
                effectiveFrom: {
                    type: 'date',
                    required: false,
                    description: 'Optional activation start date for the policy'
                },
                effectiveUntil: {
                    type: 'date',
                    required: false,
                    description: 'Optional activation end date for the policy'
                },
                status: {
                    type: 'string',
                    required: false,
                    default: 'ACTIVE',
                    description: 'Policy lifecycle status'
                },
                reason: {
                    type: 'string',
                    required: false,
                    description: 'Business or governance reason for the policy'
                },
                $override: {
                    type: 'object',
                    required: false,
                    description: 'Governed override metadata for runtime schema access policy changes'
                },
            }
        },

        schemaConfiguration: {
            super: 'base',
            model: true,
            service: {
                enabled: true
            },
            event: {
                enabled: true,
                type: 'SYNC'
            },
            router: {
                enabled: true
            },
            tenants: ['default'],
            definition: {
                moduleName: {
                    type: 'string',
                    required: true,
                    description: 'Required moduleName'
                },
                super: {
                    type: 'string',
                    required: false,
                    description: 'Optional parent schema within the owning module'
                },
                model: {
                    type: 'bool',
                    required: false,
                    description: 'Whether runtime model generation is enabled'
                },
                service: {
                    type: 'object',
                    required: false,
                    description: 'Runtime service generation configuration'
                },
                router: {
                    type: 'object',
                    required: false,
                    description: 'Runtime router generation configuration'
                },
                event: {
                    type: 'object',
                    required: false,
                    description: 'Runtime event configuration'
                },
                cache: {
                    type: 'object',
                    required: false,
                    description: 'Runtime cache configuration'
                },
                transaction: {
                    type: 'object',
                    required: false,
                    description: 'Provider-neutral transaction eligibility controlled by nDatabase'
                },
                tenants: {
                    type: 'array',
                    required: false,
                    description: 'Tenants where this runtime schema is active'
                },
                definition: {
                    type: 'object',
                    required: false,
                    description: 'Runtime schema property definitions'
                },
                indexes: {
                    type: 'object',
                    required: false,
                    description: 'Runtime database index definitions'
                },
                search: {
                    type: 'object',
                    required: false,
                    description: 'Runtime search schema configuration'
                },
                options: {
                    type: 'object',
                    required: false,
                    description: 'Runtime schema options'
                },
                accessGroups: {
                    type: 'object',
                    required: true,
                    default: { employeeUserGroup: 2 },
                    description: 'Schema access points keyed by user group code'
                },
                $override: {
                    type: 'object',
                    required: false,
                    description: 'Governed override metadata for runtime schema changes'
                },
            }
        }
    }
};

// Model-purpose presentation belongs to this schema owner; it grants no operations.
module.exports.dynamo.classConfiguration.backoffice = Object.assign({ description: "Governed runtime class customizations. Activation is separate from saving a definition." }, module.exports.dynamo.classConfiguration.backoffice);
module.exports.dynamo.routerConfiguration.backoffice = Object.assign({ description: "Governed runtime route definitions. Exposure, permission and activation checks remain mandatory." }, module.exports.dynamo.routerConfiguration.backoffice);
module.exports.dynamo.pipeline.backoffice = Object.assign({ description: "Governed runtime pipeline definitions and ordered processing steps." }, module.exports.dynamo.pipeline.backoffice);
module.exports.dynamo.configurationActivationLog.backoffice = Object.assign({ description: "Recorded runtime configuration activation outcomes and diagnostics." }, module.exports.dynamo.configurationActivationLog.backoffice);
module.exports.dynamo.configurationActivationRequest.backoffice = Object.assign({ description: "Reviewed configuration activation requests. Use the activation workspace; generic record operations are unavailable." }, module.exports.dynamo.configurationActivationRequest.backoffice);
module.exports.dynamo.runtimeConfigurationValue.backoffice = Object.assign({ description: "Committed runtime property values and revision evidence. Use Runtime Configuration to validate, review and apply changes." }, module.exports.dynamo.runtimeConfigurationValue.backoffice);
module.exports.dynamo.schemaAccessPolicy.backoffice = Object.assign({ description: "Governed schema and property access policies. Active definitions are evaluated by the schema access owner." }, module.exports.dynamo.schemaAccessPolicy.backoffice);
module.exports.dynamo.schemaConfiguration.backoffice = Object.assign({ description: "Governed runtime schema customizations. Native schema validation and explicit activation remain authoritative." }, module.exports.dynamo.schemaConfiguration.backoffice);
