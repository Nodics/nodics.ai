/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nSystem/src/router/routers
 * @description Defines nSystem route registration and HTTP exposure metadata.
 * @layer router
 * @owner system
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    system: {
        localResetProvider: {
            execute: {
                secured: true,
                authTokenTypes: ['service'],
                accessGroups: ['userGroup'],
                permissionConfig: 'authSecurity.internalToken.routePermission',
                apiExposure: 'moduleInternal',
                key: '/operations/local-reset',
                method: 'POST',
                controller: 'DefaultLocalResetProviderController',
                operation: 'execute',
                cache: { enabled: false },
                requestPrivacy: { sensitive: true },
            },
            preflight: {
                secured: true,
                authTokenTypes: ['service'],
                accessGroups: ['userGroup'],
                permissionConfig: 'authSecurity.internalToken.routePermission',
                apiExposure: 'moduleInternal',
                key: '/operations/local-reset/preflight',
                method: 'POST',
                controller: 'DefaultLocalResetProviderController',
                operation: 'preflight',
                cache: { enabled: false },
                requestPrivacy: { sensitive: true },
            },
        },
        health: {
            getLiveness: {
                secured: false,
                accessGroups: ['userGroup'],
                publicProbe: true,
                key: '/health/live',
                method: 'GET',
                controller: 'DefaultHealthController',
                operation: 'getLiveness',
                help: {
                    requestType: 'public',
                    message: 'Low-disclosure process liveness probe. Do not include secrets, topology paths, provider endpoints, or tenant data.'
                }
            },
            getReadiness: {
                secured: false,
                accessGroups: ['userGroup'],
                publicProbe: true,
                apiExposure: 'operationalHealth',
                key: '/health/ready',
                method: 'GET',
                controller: 'DefaultHealthController',
                operation: 'getReadiness',
                help: {
                    requestType: 'public',
                    message: 'Low-disclosure traffic readiness probe. Returns only UP or DOWN.'
                }
            },
            getReadinessDetails: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'system.health.readiness.view',
                apiExposure: 'operationalHealth',
                key: '/health/ready/details',
                method: 'GET',
                controller: 'DefaultHealthController',
                operation: 'getReadinessDetails',
                help: {
                    requestType: 'secured',
                    message: 'Returns sanitized runtime and dependency readiness details without secrets or provider endpoints.'
                }
            }
        },

        contentPacks: {
            status: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'import.contentPack.view',
                apiExposure: { category: 'dataImport', requireAdmission: false },
                key: '/content-packs/:packCode',
                method: 'GET',
                controller: 'DefaultContentPackController',
                operation: 'getStatus'
            },
            importPack: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'import.contentPack.run',
                apiExposure: { category: 'dataImport', requireAdmission: false },
                key: '/content-packs/:packCode/imports',
                method: 'POST',
                controller: 'DefaultContentPackController',
                operation: 'importPack'
            },
            internalStatus: {
                secured: true,
                authTokenTypes: ['service'],
                accessGroups: ['userGroup'],
                permissionConfig: 'authSecurity.internalToken.routePermission',
                apiExposure: { category: 'dataImport', requireAdmission: false },
                key: '/internal/content-packs/:packCode',
                method: 'GET',
                controller: 'DefaultContentPackController',
                operation: 'getStatus'
            },
            internalImportPack: {
                secured: true,
                authTokenTypes: ['service'],
                accessGroups: ['userGroup'],
                permissionConfig: 'authSecurity.internalToken.routePermission',
                apiExposure: { category: 'dataImport', requireAdmission: false },
                key: '/internal/content-packs/:packCode/imports',
                method: 'POST',
                controller: 'DefaultContentPackController',
                operation: 'importPack'
            }
        },

        changeLogLevel: {
            changeLevelPost: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'system.log.level.update',
                apiExposure: 'logManagement',
                key: '/log/level',
                method: 'POST',
                controller: 'DefaultLogController',
                operation: 'changeLogLevel',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        entityName: 'like EnterpriseService',
                        logLevel: 'A more verbose level registered by this logger',
                        durationMs: 'Positive whole milliseconds within the remaining access session',
                        requestReason: 'Change or incident reference, for example INC-1234',
                        approvalReference: 'For sensitive levels a different operator repeats the same request with the returned reference'
                    }
                }
            }
        },

        changeConfig: {
            changeConfigPost: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'runtime.config.request.create',
                apiExposure: 'runtimeConfiguration',
                key: '/config',
                method: 'POST',
                controller: 'DefaultConfigurationController',
                operation: 'changeConfig',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        configuration: 'Tenant property patch; sensitive values must use external configuration or a secret manager',
                        requestReason: 'Required organizational change context when policy demands it'
                    }
                }
            }
        },

        runtimeConfigurationRollback: {
            getRuntimeConfigurationHistory: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'runtime.config.history.view',
                apiExposure: 'runtimeConfiguration',
                key: '/config/runtime/history',
                method: 'GET',
                controller: 'DefaultConfigurationController',
                operation: 'getRuntimeConfigurationHistory',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated'
                }
            },
            getRuntimeConfigurationGovernanceSummary: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'runtime.config.summary.view',
                apiExposure: 'runtimeConfiguration',
                key: '/config/runtime/summary',
                method: 'GET',
                controller: 'DefaultConfigurationController',
                operation: 'getRuntimeConfigurationGovernanceSummary',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated'
                }
            },
            previewRuntimeConfigurationGovernanceCleanupPost: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'runtime.config.cleanup.preview',
                apiExposure: 'runtimeConfiguration',
                key: '/config/runtime/cleanup/preview',
                method: 'POST',
                controller: 'DefaultConfigurationController',
                operation: 'previewRuntimeConfigurationGovernanceCleanup',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        cleanupTarget: 'all, requests, or logs',
                        olderThanDays: 'Optional retention age in days',
                        allowPending: 'Defaults to false',
                        allowHighRisk: 'Defaults to false'
                    }
                }
            },
            cleanupRuntimeConfigurationGovernancePost: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'runtime.config.cleanup.execute',
                apiExposure: 'runtimeConfiguration',
                key: '/config/runtime/cleanup',
                method: 'POST',
                controller: 'DefaultConfigurationController',
                operation: 'cleanupRuntimeConfigurationGovernance',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        dryRun: 'Must be false to apply cleanup',
                        confirmCleanup: 'Must be true to apply cleanup',
                        cleanupTarget: 'all, requests, or logs',
                        olderThanDays: 'Optional retention age in days',
                        allowPending: 'Defaults to false',
                        allowHighRisk: 'Defaults to false'
                    }
                }
            },
            previewRuntimeConfigurationPost: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'runtime.config.preview',
                apiExposure: 'runtimeConfiguration',
                key: '/config/runtime/preview',
                method: 'POST',
                controller: 'DefaultConfigurationController',
                operation: 'previewRuntimeConfiguration',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        configurationType: 'schemaConfiguration, routerConfiguration, or propertyConfiguration',
                        configurationCode: 'Optional code to fetch persisted runtime configuration',
                        configuration: 'Optional proposed runtime configuration payload'
                    }
                }
            },
            createRuntimeConfigurationActivationRequestPost: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'runtime.config.request.create',
                apiExposure: 'runtimeConfiguration',
                key: '/config/runtime/request',
                method: 'POST',
                controller: 'DefaultConfigurationController',
                operation: 'createRuntimeConfigurationActivationRequest',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated'
                }
            },
            listRuntimeConfigurationSchemas: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'runtime.config.schema.view',
                apiExposure: 'runtimeConfiguration',
                key: '/config/runtime/schema',
                method: 'GET',
                controller: 'DefaultConfigurationController',
                operation: 'listRuntimeConfigurationSchemas',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated'
                }
            },
            getRuntimeConfigurationSchema: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'runtime.config.schema.view',
                apiExposure: 'runtimeConfiguration',
                key: '/config/runtime/schema/:schemaCode',
                method: 'GET',
                controller: 'DefaultConfigurationController',
                operation: 'getRuntimeConfigurationSchema',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated'
                }
            },
            getRuntimeConfigurationEffectiveValues: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'runtime.config.effective.view',
                apiExposure: 'runtimeConfiguration',
                key: '/config/runtime/schema/:schemaCode/effective',
                method: 'GET',
                controller: 'DefaultConfigurationController',
                operation: 'getRuntimeConfigurationEffectiveValues',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated'
                }
            },
            validateRuntimeConfigurationUpdatePost: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'runtime.config.validate',
                apiExposure: 'runtimeConfiguration',
                key: '/config/runtime/schema/:schemaCode/validate',
                method: 'POST',
                controller: 'DefaultConfigurationController',
                operation: 'validateRuntimeConfigurationUpdate',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        values: 'Field-code keyed update payload; sensitive fields must not be submitted as plain source values'
                    }
                }
            },
            saveRuntimeConfigurationUpdatePost: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'runtime.config.update',
                apiExposure: 'runtimeConfiguration',
                key: '/config/runtime/schema/:schemaCode',
                method: 'POST',
                controller: 'DefaultConfigurationController',
                operation: 'saveRuntimeConfigurationUpdate',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        values: 'Field-code keyed update payload; sensitive values are encrypted by the dedicated runtime configuration store and never enter generic property activation audit'
                    }
                }
            },
            getRuntimeConfigurationActivationRequests: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'runtime.config.request.view',
                apiExposure: 'runtimeConfiguration',
                key: '/config/runtime/request',
                method: 'GET',
                controller: 'DefaultConfigurationController',
                operation: 'getRuntimeConfigurationActivationRequests',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated'
                }
            },
            approveRuntimeConfigurationActivationRequestPost: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'runtime.config.request.approve',
                apiExposure: 'runtimeConfiguration',
                key: '/config/runtime/request/approve',
                method: 'POST',
                controller: 'DefaultConfigurationController',
                operation: 'approveRuntimeConfigurationActivationRequest',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated'
                }
            },
            rejectRuntimeConfigurationActivationRequestPost: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'runtime.config.request.reject',
                apiExposure: 'runtimeConfiguration',
                key: '/config/runtime/request/reject',
                method: 'POST',
                controller: 'DefaultConfigurationController',
                operation: 'rejectRuntimeConfigurationActivationRequest',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated'
                }
            },
            activateRuntimeConfigurationActivationRequestPost: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'runtime.config.request.activate',
                apiExposure: 'runtimeConfiguration',
                key: '/config/runtime/request/activate',
                method: 'POST',
                controller: 'DefaultConfigurationController',
                operation: 'activateRuntimeConfigurationActivationRequest',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated'
                }
            },
            rollbackRuntimeConfigurationPost: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'runtime.config.rollback',
                apiExposure: 'runtimeConfiguration',
                key: '/config/runtime/rollback',
                method: 'POST',
                controller: 'DefaultConfigurationController',
                operation: 'rollbackRuntimeConfiguration',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        activationCode: 'Code of configurationActivationLog entry to rollback'
                    }
                }
            },
            activateDueRuntimeConfigurationRequestsPost: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'runtime.config.request.activate',
                apiExposure: 'runtimeConfiguration',
                key: '/config/runtime/request/activate-due',
                method: 'POST',
                controller: 'DefaultConfigurationController',
                operation: 'activateDueRuntimeConfigurationRequests',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {}
                }
            },
            reconcileRuntimePropertyActivationPost: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'runtime.config.request.activate',
                apiExposure: 'runtimeConfiguration',
                key: '/config/runtime/request/reconcile-property',
                method: 'POST',
                controller: 'DefaultConfigurationController',
                operation: 'reconcileRuntimePropertyActivation'
            }
        },

        apiContracts: {
            getInternalOpenApiContract: {
                secured: true,
                accessGroups: ['userGroup'],
                permissionConfig: 'authSecurity.internalToken.routePermission',
                apiExposure: 'serviceRegistry',
                key: '/contract/openapi/internal',
                method: 'GET',
                controller: 'DefaultApiContractController',
                operation: 'getOpenApiContract',
                help: {
                    requestType: 'internalService',
                    message: 'Returns the effective runtime OpenAPI contract to authenticated service-registry consumers.'
                }
            },
            getOpenApiContract: {
                secured: false,
                accessGroups: ['userGroup'],
                permission: 'system.contract.openapi.view',
                apiExposure: 'openApiContract',
                publicAccess: true,
                key: '/contract/openapi',
                method: 'GET',
                controller: 'DefaultApiContractController',
                operation: 'getOpenApiContract',
                help: {
                    requestType: 'publicDocumentation',
                    message: 'Returns the active runtime OpenAPI contract when openApiContract exposure is enabled. Disable the category in production environments that should not expose API documentation.'
                }
            },
            getSwaggerUi: {
                secured: false,
                accessGroups: ['userGroup'],
                permission: 'system.contract.swagger.view',
                apiExposure: 'openApiContract',
                publicAccess: true,
                key: '/contract/swagger',
                method: 'GET',
                controller: 'DefaultApiContractController',
                operation: 'getSwaggerUi',
                responseHandler: 'textResponseHandler',
                help: {
                    requestType: 'publicDocumentation',
                    message: 'Opens interactive Swagger UI backed by the active runtime OpenAPI contract when openApiContract exposure is enabled.'
                }
            },
            getSwaggerAsset: {
                secured: false,
                accessGroups: ['userGroup'],
                permission: 'system.contract.swagger.view',
                apiExposure: 'openApiContract',
                publicAccess: true,
                key: '/contract/swagger/asset/:assetName',
                method: 'GET',
                controller: 'DefaultApiContractController',
                operation: 'getSwaggerAsset',
                responseHandler: 'textResponseHandler',
                help: {
                    requestType: 'publicDocumentation',
                    message: 'Serves approved local Swagger UI assets only when openApiContract exposure is enabled.',
                    parameters: [{ name: 'assetName', in: 'path', required: true, schema: { type: 'string' }, example: 'swagger-ui.css' }]
                }
            }
        },

        updateAllIndexes: {
            updateAllModulesIndexes: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'system.schema.index.rebuild',
                apiExposure: 'schemaMaintenance',
                key: '/schema/indexes/all',
                method: 'POST',
                controller: 'DefaultSchemaIndexController',
                operation: 'updateModulesIndexes',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated'
                }
            },
        },
    }
};
