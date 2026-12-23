/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.wcms/media/src/router/routers
 * @description Defines media route registration and HTTP exposure metadata.
 * @layer router
 * @owner media
 * @override Later active modules may add media operations while preserving media storage authority.
 */
module.exports = {
    media: {
        library: {
            listDraftImages: {
                secured: true, authTokenTypes: ['access'], accessGroups: ['userGroup'],
                permission: 'media.content.read', apiExposure: 'mediaManagement',
                key: '/library/draft-images', method: 'GET',
                controller: 'DefaultMediaStorageController', operation: 'listDraftImages',
                parameters: [{ name: 'pageNumber', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 10000 } }],
                responses: { '200': { description: 'Staged image choices in the employee enterprise' } }
            },
            previewDraftImage: {
                secured: true, authTokenTypes: ['access'], accessGroups: ['userGroup'],
                permission: 'media.content.read', apiExposure: 'mediaManagement',
                key: '/library/:mediaCode/draft-image', method: 'GET',
                controller: 'DefaultMediaStorageController', operation: 'previewDraftImage',
                responseHandler: 'mediaContentResponseHandler',
                parameters: [{ name: 'mediaCode', in: 'path', required: true, schema: { type: 'string' } },
                    { name: 'formatCode', in: 'query', schema: { type: 'string', enum: ['thumbnail'] } }],
                responses: { '200': { description: 'Authorized Staged image for authoring preview' } }
            },
            reviewPublication: { secured: true, authTokenTypes: ['access'],
                accessGroups: ['employeeUserGroup', 'runtimeConfigAdminUserGroup', 'commerceSetupPublisherUserGroup'],
                permission: 'media.storage.policy.view', apiExposure: 'mediaManagement',
                key: '/library/publications/:publicationCode/review', method: 'GET',
                controller: 'DefaultMediaLibraryController', operation: 'reviewPublication',
                parameters: [{ name: 'publicationCode', in: 'path', required: true, schema: { type: 'string' } },
                    { name: 'localeCode', in: 'query', schema: { type: 'string', enum: ['en', 'ar'] } }],
                responses: { '200': { description: 'Scoped exact retained Media review metadata; no provider paths or current-asset fallback' } } },
            reviewImage: { secured: true, authTokenTypes: ['access'],
                accessGroups: ['employeeUserGroup', 'runtimeConfigAdminUserGroup', 'commerceSetupPublisherUserGroup'],
                permission: 'media.content.read', apiExposure: 'mediaManagement',
                key: '/library/publications/:publicationCode/review/image', method: 'GET',
                controller: 'DefaultMediaLibraryController', operation: 'reviewImage', responseHandler: 'mediaContentResponseHandler',
                parameters: [{ name: 'publicationCode', in: 'path', required: true, schema: { type: 'string' } }],
                responses: { '200': { description: 'Authorized bounded retained raster image; does not activate public delivery' } } },
            list: { secured: true, authTokenTypes: ['access'], accessGroups: ['userGroup'],
                permission: 'media.storage.policy.view', apiExposure: 'mediaManagement',
                key: '/library', method: 'GET', controller: 'DefaultMediaLibraryController', operation: 'list' },
            inspect: { secured: true, authTokenTypes: ['access'], accessGroups: ['userGroup'],
                permission: 'media.storage.policy.view', apiExposure: 'mediaManagement',
                key: '/library/:mediaCode', method: 'GET', controller: 'DefaultMediaLibraryController', operation: 'inspect',
                parameters: [{ name: 'mediaCode', in: 'path', required: true, schema: { type: 'string' } },
                    { name: 'use', in: 'query', schema: { type: 'string', enum: ['publication', 'intake'] } },
                    ...['ownerModule', 'ownerSchema', 'ownerCode'].map(name => ({ name, in: 'query', schema: { type: 'string' } }))] },
            requestPublication: { secured: true, authTokenTypes: ['access'], accessGroups: ['runtimeConfigAdminUserGroup'],
                permission: 'publish.lifecycle.create', apiExposure: 'mediaManagement',
                key: '/library/publications', method: 'POST', controller: 'DefaultMediaLibraryController', operation: 'requestPublication' }
        },
        storagePolicy: {
            createRetainedPublication: {
                secured: true, authTokenTypes: ['access'], accessGroups: ['runtimeConfigAdminUserGroup'],
                permission: 'publish.lifecycle.create', apiExposure: 'mediaManagement',
                key: '/publication/requests', method: 'POST', controller: 'DefaultMediaStorageController',
                operation: 'createRetainedPublication',
                help: { requestType: 'secured', message: 'Captures an exact Media metadata version and requests governed publication approval.' },
                responses: { '200': { description: 'Media publication workflow request' } }
            },
            authorizeRetainedPublication: {
                secured: true, authTokenTypes: ['service'], accessGroups: ['userGroup'],
                permissionConfig: 'authSecurity.internalToken.routePermission', apiExposure: 'moduleInternal',
                key: '/publication/authorize-target', method: 'POST', controller: 'DefaultMediaStorageController',
                operation: 'authorizeRetainedPublication',
                help: { requestType: 'internalService', message: 'Checks stored Media publication intent on Staged.' },
                responses: { '200': { description: 'Exact source operation authorization' } }
            },
            deployRetainedPublication: {
                secured: true, authTokenTypes: ['service'], accessGroups: ['userGroup'],
                permissionConfig: 'authSecurity.internalToken.routePermission', apiExposure: 'moduleInternal',
                bodyParserHandler: 'mediaPublicationBodyParserHandler',
                key: '/publication/target/deploy', method: 'POST', controller: 'DefaultMediaStorageController',
                operation: 'deployRetainedPublication',
                help: { requestType: 'internalService', message: 'Prepares or activates retained Media content on the qualified Online target.' },
                responses: { '200': { description: 'Retained Media target receipt' } }
            },
            retainedPublicationStatus: {
                secured: true, authTokenTypes: ['service'], accessGroups: ['userGroup'],
                permissionConfig: 'authSecurity.internalToken.routePermission', apiExposure: 'moduleInternal',
                key: '/publication/target/status', method: 'POST', controller: 'DefaultMediaStorageController',
                operation: 'retainedPublicationStatus',
                help: { requestType: 'internalService', message: 'Reads activated Media version evidence.' },
                responses: { '200': { description: 'Active Media version' } }
            },
            rollbackRetainedPublication: {
                secured: true, authTokenTypes: ['service'], accessGroups: ['userGroup'],
                permissionConfig: 'authSecurity.internalToken.routePermission', apiExposure: 'moduleInternal',
                key: '/publication/target/rollback', method: 'POST', controller: 'DefaultMediaStorageController',
                operation: 'rollbackRetainedPublication',
                help: { requestType: 'internalService', message: 'Restores a retained Media manifest without rereading Staged content.' },
                responses: { '200': { description: 'Retained Media rollback receipt' } }
            },
            reconcileRetainedPublication: {
                secured: true, authTokenTypes: ['service'], accessGroups: ['userGroup'],
                permissionConfig: 'authSecurity.internalToken.routePermission', apiExposure: 'moduleInternal',
                key: '/publication/target/reconcile', method: 'POST', controller: 'DefaultMediaStorageController',
                operation: 'reconcileRetainedPublication',
                help: { requestType: 'internalService', message: 'Checks retained Media integrity without pointer repair or deletion.' },
                responses: { '200': { description: 'Retained Media integrity evidence' } }
            },
            applyPublicationDecision: {
                secured: true, authTokenTypes: ['service'], accessGroups: ['userGroup'],
                permissionConfig: 'authSecurity.internalToken.routePermission', apiExposure: 'moduleInternal',
                key: '/workflow/actions/applyPublicationDecision', method: 'POST', controller: 'DefaultMediaStorageController',
                operation: 'applyPublicationDecision',
                help: { requestType: 'internalService', message: 'Claims a fixed Media publication decision from Process before nPublish transitions.' },
                responses: { '200': { description: 'Claimed Media publication decision result' } }
            },
            listMediaContexts: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.context.view',
                apiExposure: 'mediaManagement',
                key: '/contexts',
                method: 'GET',
                controller: 'DefaultMediaStorageController',
                operation: 'listMediaContexts',
                help: {
                    requestType: 'secured',
                    message: 'Returns backend-owned media source context metadata for upload and management clients. Does not expose provider secrets.'
                },
                responses: { '200': { description: 'Media source context metadata' } }
            },
            summarizeStorageProviders: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.storage.policy.view',
                apiExposure: 'mediaManagement',
                key: '/storage/providers/summary',
                method: 'GET',
                controller: 'DefaultMediaStorageController',
                operation: 'summarizeStorageProviders',
                help: {
                    requestType: 'secured',
                    message: 'Returns safe storage provider and delivery summary metadata without exposing paths, buckets, credentials, or secrets.'
                },
                responses: { '200': { description: 'Safe media storage provider summary' } }
            },
            resolveStoragePolicy: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.storage.policy.view',
                apiExposure: 'mediaManagement',
                key: '/storage/policy',
                method: 'POST',
                controller: 'DefaultMediaStorageController',
                operation: 'resolveStoragePolicy',
                help: {
                    requestType: 'secured',
                    message: 'Returns upload/storage policy for a backend-owned media folder. Does not expose provider secrets.',
                    body: {
                        folderCode: 'importSources',
                        fileName: 'catalog.xlsx',
                        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                        sizeBytes: 20480
                    }
                }
            },
            createFolderPolicy: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.folder.policy.manage',
                apiExposure: 'mediaManagement',
                key: '/folders/policy',
                method: 'PUT',
                controller: 'DefaultMediaStorageController',
                operation: 'createFolderPolicy',
                help: {
                    requestType: 'secured',
                    message: 'Creates a backend-owned media folder policy in effective runtime configuration. Does not accept provider secrets or raw paths.',
                    body: {
                        code: 'businessDocuments',
                        name: 'Business documents',
                        storagePrefix: 'media/business',
                        access: 'PRIVATE',
                        allowedExtensions: ['pdf'],
                        allowedMimeTypes: ['application/pdf'],
                        maximumFileSizeBytes: 10485760,
                        retentionDays: 90
                    }
                }
            },
            updateFolderPolicy: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.folder.policy.manage',
                apiExposure: 'mediaManagement',
                key: '/folders/policy/:folderCode',
                method: 'PATCH',
                controller: 'DefaultMediaStorageController',
                operation: 'saveFolderPolicy',
                help: {
                    requestType: 'secured',
                    message: 'Updates a backend-owned media folder policy in effective runtime configuration. Does not accept provider secrets or raw paths.'
                }
            },
            activateFolderPolicy: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.folder.policy.manage',
                apiExposure: 'mediaManagement',
                key: '/folders/policy/:folderCode/activate',
                method: 'POST',
                controller: 'DefaultMediaStorageController',
                operation: 'activateFolderPolicy'
            },
            deactivateFolderPolicy: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.folder.policy.manage',
                apiExposure: 'mediaManagement',
                key: '/folders/policy/:folderCode/deactivate',
                method: 'POST',
                controller: 'DefaultMediaStorageController',
                operation: 'deactivateFolderPolicy'
            },
            createFormatPolicy: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.format.policy.manage',
                apiExposure: 'mediaManagement',
                key: '/formats/policy',
                method: 'PUT',
                controller: 'DefaultMediaStorageController',
                operation: 'createFormatPolicy',
                help: {
                    requestType: 'secured',
                    message: 'Creates a backend-owned media format policy in effective runtime configuration.'
                }
            },
            updateFormatPolicy: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.format.policy.manage',
                apiExposure: 'mediaManagement',
                key: '/formats/policy/:formatCode',
                method: 'PATCH',
                controller: 'DefaultMediaStorageController',
                operation: 'saveFormatPolicy'
            },
            activateFormatPolicy: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.format.policy.manage',
                apiExposure: 'mediaManagement',
                key: '/formats/policy/:formatCode/activate',
                method: 'POST',
                controller: 'DefaultMediaStorageController',
                operation: 'activateFormatPolicy'
            },
            deactivateFormatPolicy: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.format.policy.manage',
                apiExposure: 'mediaManagement',
                key: '/formats/policy/:formatCode/deactivate',
                method: 'POST',
                controller: 'DefaultMediaStorageController',
                operation: 'deactivateFormatPolicy'
            },
            addMediaSetEntry: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.set.manage',
                apiExposure: 'mediaManagement',
                key: '/sets/:mediaSetCode/entries',
                method: 'POST',
                controller: 'DefaultMediaStorageController',
                operation: 'addMediaSetEntry'
            },
            updateMediaSetEntry: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.set.manage',
                apiExposure: 'mediaManagement',
                key: '/sets/:mediaSetCode/entries/:entryCode',
                method: 'PATCH',
                controller: 'DefaultMediaStorageController',
                operation: 'updateMediaSetEntry'
            },
            removeMediaSetEntry: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.set.manage',
                apiExposure: 'mediaManagement',
                key: '/sets/:mediaSetCode/entries/:entryCode',
                method: 'DELETE',
                controller: 'DefaultMediaStorageController',
                operation: 'removeMediaSetEntry'
            },
            reorderMediaSetEntries: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.set.manage',
                apiExposure: 'mediaManagement',
                key: '/sets/:mediaSetCode/entries/reorder',
                method: 'POST',
                controller: 'DefaultMediaStorageController',
                operation: 'reorderMediaSetEntries'
            },
            setPrimaryMediaSetEntry: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.set.manage',
                apiExposure: 'mediaManagement',
                key: '/sets/:mediaSetCode/entries/:entryCode/primary',
                method: 'POST',
                controller: 'DefaultMediaStorageController',
                operation: 'setPrimaryMediaSetEntry'
            },
            dueRightsNotices: {
                secured:true, accessGroups:['userGroup'], permission:'media.reference.lifecycle.manage',
                authTokenTypes:['access'], apiExposure:'mediaManagement', cache:{enabled:false}, requestPrivacy:{sensitive:true},
                key:'/rights-notices', method:'GET',
                controller:'DefaultMediaStorageController', operation:'dueRightsNotices'
            },
            rightsNotice: {
                secured:true, accessGroups:['userGroup'], permission:'media.reference.lifecycle.manage',
                authTokenTypes:['access'], apiExposure:'mediaManagement', cache:{enabled:false},
                key:'/references/:referenceCode/notice', method:'POST', requestPrivacy:{sensitive:true},
                controller:'DefaultMediaStorageController', operation:'rightsNotice'
            },
            inspectMediaReference: {
                secured: true, accessGroups: ['userGroup'], permission: 'media.reference.lifecycle.manage',
                authTokenTypes: ['access'], apiExposure: 'mediaManagement', cache: { enabled: false },
                key: '/references/:referenceCode/review', method: 'GET',
                controller: 'DefaultMediaStorageController', operation: 'inspectMediaReference'
            },
            approveMediaReference: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.reference.lifecycle.manage',
                apiExposure: 'mediaManagement',
                key: '/references/:referenceCode/approve',
                method: 'POST',
                controller: 'DefaultMediaStorageController',
                operation: 'approveMediaReference'
            },
            activateMediaReference: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.reference.lifecycle.manage',
                apiExposure: 'mediaManagement',
                key: '/references/:referenceCode/activate',
                method: 'POST',
                controller: 'DefaultMediaStorageController',
                operation: 'activateMediaReference'
            },
            deactivateMediaReference: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.reference.lifecycle.manage',
                apiExposure: 'mediaManagement',
                key: '/references/:referenceCode/deactivate',
                method: 'POST',
                controller: 'DefaultMediaStorageController',
                operation: 'deactivateMediaReference'
            },
            resolveStorageLocation: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.storage.location.resolve',
                apiExposure: 'mediaManagement',
                key: '/storage/location',
                method: 'POST',
                controller: 'DefaultMediaStorageController',
                operation: 'resolveStorageLocation',
                help: {
                    requestType: 'secured',
                    message: 'Resolves a safe provider storage key and URL for a parsed media descriptor. Raw filesystem paths are rejected.',
                    body: {
                        folderCode: 'importSources',
                        fileName: 'catalog.xlsx',
                        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                        sizeBytes: 20480
                    }
                }
            },
            inspectIntake: {
                secured: true, authTokenTypes: ['access'], accessGroups: ['adminGroup', 'platformAdministratorUserGroup'],
                permission: 'media.folder.policy.manage', apiExposure: 'mediaManagement', cache: { enabled: false },
                key: '/customer-upload-access/:scopeCode', method: 'GET', controller: 'DefaultCustomerMediaController', operation: 'inspectIntake',
            },
            changeIntake: {
                secured: true, authTokenTypes: ['access'], accessGroups: ['adminGroup', 'platformAdministratorUserGroup'],
                permission: 'media.folder.policy.manage', apiExposure: 'mediaManagement', cache: { enabled: false },
                key: '/customer-upload-access/:scopeCode', method: 'POST', controller: 'DefaultCustomerMediaController', operation: 'changeIntake',
            },
            uploadCustomerPhoto: {
                secured: true, authTokenTypes: ['access'], accessGroups: ['customerUserGroup'],
                permission: 'media.customer.upload', apiExposure: 'mediaManagement',
                bodyParserHandler: 'mediaMultipartUploadBodyParserHandler',
                key: '/customer/photos', method: 'POST', controller: 'DefaultCustomerMediaController', operation: 'upload',
                help: { requestType:'secured', message:'Stores an immutable customer-owned photo.' }
            },
            uploadEncodedPhoto: {
                secured: true, authTokenTypes: ['access'], accessGroups: ['customerUserGroup'],
                permissionConfig: 'media.customerUploads.permission', apiExposure: 'mediaManagement', jsonBodyLimit: '8mb',
                key: '/photos/encoded', method: 'POST', controller: 'DefaultCustomerMediaController', operation: 'uploadEncoded',
            },
            uploadSubmissionPhoto: {
                secured: true, authTokenTypes: ['access'], accessGroups: ['customerUserGroup'],
                permissionConfig: 'media.customerUploads.permission', apiExposure: 'mediaManagement', jsonBodyLimit: '8mb',
                requestPrivacy: { sensitive: true },
                key: '/submission/photos/encoded', method: 'POST', controller: 'DefaultCustomerMediaController', operation: 'uploadSubmission',
            },
            readInternalEvidencePhoto:{secured:true,authTokenTypes:['service'],accessGroups:['serviceAccountUserGroup'],permission:'media.evidence.read',apiExposure:'mediaManagement',key:'/internal/evidence/photos/:code',method:'GET',controller:'DefaultCustomerMediaController',operation:'readInternal'},
            readCustomerPhoto: {
                secured: true, authTokenTypes: ['access'], accessGroups: ['customerUserGroup','adminGroup','employeeUserGroup'],
                permission: 'media.customer.read', apiExposure: 'mediaManagement',
                key: '/customer/photos/:code', method: 'GET', controller: 'DefaultCustomerMediaController', operation: 'read',
                help: { requestType:'secured', message:'Reads a photo for its owner or authorized reviewer.' }
            },
            readReadiness: {
                secured: true, authTokenTypes: ['access'], accessGroups: ['userGroup'],
                permission: 'media.upload.create', apiExposure: 'mediaManagement',
                key: '/storage/readiness', method: 'POST', controller: 'DefaultMediaStorageController', operation: 'readReadiness',
                requestBody: { required: true, content: { 'application/json': { schema: {
                    type: 'object', additionalProperties: false, required: ['assets'],
                    properties: { assets: { type: 'array', minItems: 1, maxItems: 100, items: { type: 'object' } } }
                } } } },
                responses: { '200': { description: 'Bounded persisted CURRENT Media metadata readiness; no byte verification or mutation' } }
            },
            inspectUpload: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.upload.create',
                apiExposure: 'mediaManagement',
                key: '/storage/upload/inspect',
                method: 'POST',
                controller: 'DefaultMediaStorageController',
                operation: 'inspectUpload',
                requestBody: {
                    required: true,
                    content: { 'application/json': { schema: {
                        type: 'object', required: ['mediaCode', 'checksum', 'sizeBytes', 'originalFileName'],
                        properties: {
                            mediaCode: { type: 'string', minLength: 1, maxLength: 256 },
                            checksum: { type: 'string', pattern: '^[a-f0-9]{64}$' },
                            sizeBytes: { type: 'integer', minimum: 1 },
                            originalFileName: { type: 'string' },
                            mimeType: { type: 'string' }, folderCode: { type: 'string' }, formatCode: { type: 'string' },
                            name: { type: 'string' }, description: { type: 'string' }, businessPurpose: { type: 'string' },
                            ownerType: { type: 'string' }, ownerReference: { type: 'string' }
                        }
                    } } }
                },
                responses: { '200': { description: 'Path-free current Media upload inspection; no mutation' } }
            },
            uploadMedia: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.upload.create',
                apiExposure: 'mediaManagement',
                bodyParserHandler: 'mediaMultipartUploadBodyParserHandler',
                key: '/storage/upload',
                method: 'POST',
                controller: 'DefaultMediaStorageController',
                operation: 'uploadMedia',
                help: {
                    requestType: 'secured',
                    message: 'Uploads one file through media-owned multipart intake and stores it as media-owned media metadata.',
                    body: {
                        folderCode: 'importSources',
                        formatCode: 'importFile',
                        file: '<multipart file field>'
                    }
                },
                requestBody: {
                    required: true,
                    content: {
                        'multipart/form-data': {
                            schema: {
                                type: 'object',
                                required: ['file'],
                                properties: {
                                    file: { type: 'string', format: 'binary' },
                                    folderCode: { type: 'string' },
                                    formatCode: { type: 'string' },
                                    moduleName: { type: 'string' },
                                    schemaName: { type: 'string' },
                                    indexName: { type: 'string' },
                                    keyStrategy: { type: 'string' },
                                    mediaCode: { type: 'string' },
                                    versionId: { type: 'integer', minimum: 0 },
                                    name: { type: 'string' },
                                    description: { type: 'string' }
                                }
                            }
                        }
                    }
                },
                responses: { '200': { description: 'Stored media metadata descriptor' } }
            },
            importPublishedMediaAssets: {
                secured: true,
                authTokenTypes: ['service'],
                accessGroups: ['userGroup'],
                permissionConfig: 'authSecurity.internalToken.routePermission',
                apiExposure: 'moduleInternal',
                bodyParserHandler: 'mediaPublicationBodyParserHandler',
                key: '/publication/target/assets/import',
                method: 'POST',
                controller: 'DefaultMediaStorageController',
                operation: 'importPublishedMediaAssets',
                help: {
                    requestType: 'internalService',
                    message: 'Imports checksum-verified path-free media assets into a publication target runtime.'
                },
                responses: { '200': { description: 'Imported media publication assets' } }
            },
            reconcilePublishedMediaReplication: {
                secured: true,
                authTokenTypes: ['service'],
                accessGroups: ['userGroup'],
                permissionConfig: 'authSecurity.internalToken.routePermission',
                apiExposure: 'moduleInternal',
                bodyParserHandler: 'mediaPublicationBodyParserHandler',
                key: '/publication/target/assets/reconcile-replication',
                method: 'POST',
                controller: 'DefaultMediaStorageController',
                operation: 'reconcilePublishedMediaReplication',
                help: {
                    requestType: 'internalService',
                    message: 'Replays checksum-verified media assets to the configured replication target through governed media providers.'
                },
                responses: { '200': { description: 'Media replication reconciliation result' } }
            },
            retryPendingMediaReplication: {
                secured: true,
                authTokenTypes: ['service'],
                accessGroups: ['userGroup'],
                permissionConfig: 'authSecurity.internalToken.routePermission',
                apiExposure: 'moduleInternal',
                key: '/publication/replication/retry-pending',
                method: 'POST',
                controller: 'DefaultMediaStorageController',
                operation: 'retryPendingMediaReplication',
                help: {
                    requestType: 'internalService',
                    message: 'Retries due generic media replication obligations for content, product, import, export, and custom media owners.'
                },
                responses: { '200': { description: 'Generic media replication retry result' } }
            },
            buildArtifactTransferManifest: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.publication.artifact.manage',
                apiExposure: 'mediaManagement',
                key: '/publication/artifacts/manifest',
                method: 'POST',
                controller: 'DefaultMediaStorageController',
                operation: 'buildArtifactTransferManifest',
                help: { requestType: 'secured', message: 'Builds a provider-neutral physical media transfer manifest for publishable content, product, documentation, accelerator, import, export, or custom media artifacts.' },
                responses: { '200': { description: 'Physical media transfer manifest' } }
            },
            recordArtifactPublicationReceipt: {
                secured: true,
                authTokenTypes: ['service'],
                accessGroups: ['userGroup'],
                permissionConfig: 'authSecurity.internalToken.routePermission',
                apiExposure: 'moduleInternal',
                key: '/publication/artifacts/receipt',
                method: 'POST',
                controller: 'DefaultMediaStorageController',
                operation: 'recordArtifactPublicationReceipt',
                help: { requestType: 'internalService', message: 'Records target import, publication, replication, or cleanup receipt for physical media artifacts.' },
                responses: { '200': { description: 'Physical media publication receipt' } }
            },
            switchProdDrMediaRoles: {
                secured: true,
                authTokenTypes: ['service'],
                accessGroups: ['userGroup'],
                permissionConfig: 'authSecurity.internalToken.routePermission',
                apiExposure: 'moduleInternal',
                key: '/publication/topology/prod-dr/switch-roles',
                method: 'POST',
                controller: 'DefaultMediaStorageController',
                operation: 'switchProdDrMediaRoles',
                help: { requestType: 'internalService', message: 'Resolves PROD/DR active and replication media role switch behavior for failover/failback orchestration.' },
                responses: { '200': { description: 'PROD/DR media role switch descriptor' } }
            },
            previewCleanupCandidates: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.cleanup.view',
                apiExposure: 'mediaManagement',
                key: '/cleanup/candidates/preview',
                method: 'POST',
                controller: 'DefaultMediaStorageController',
                operation: 'previewCleanupCandidates',
                help: { requestType: 'secured', message: 'Previews unused or expired media cleanup candidates without persisting records or deleting physical media.' },
                responses: { '200': { description: 'Dry-run media cleanup candidate result' } }
            },
            receiveRepair: {
                requestPrivacy: { sensitive:true },
                secured:true, accessGroups:['userGroup'], authTokenTypes:['access'], permission:'backoffice.operationalReadiness.repair',
                apiExposure:'mediaManagement', key:'/operations/readiness/receive', method:'POST', cache:{enabled:false},
                controller:'DefaultMediaStorageController', operation:'receiveRepair',
                responses:{200:{description:'Signed owner repair acknowledgement'}}
            },
            customerReleaseDecision: {
                secured:true,accessGroups:['userGroup'],authTokenTypes:['access'],permission:'media.cleanup.manage',
                apiExposure:'mediaManagement',key:'/cleanup/customer/review',method:'POST',
                requestPrivacy:{sensitive:true},cache:{enabled:false},controller:'DefaultMediaStorageController',
                operation:'customerReleaseDecision',responses:{200:{description:'Private upload protection decision'}}
            },
            scanCleanupCandidates: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.cleanup.manage',
                apiExposure: 'mediaManagement',
                key: '/cleanup/candidates/scan',
                method: 'POST',
                controller: 'DefaultMediaStorageController',
                operation: 'scanCleanupCandidates',
                help: { requestType: 'secured', message: 'Scans for generic media cleanup candidates and persists safe operator-visible review records.' },
                responses: { '200': { description: 'Persisted media cleanup candidate scan result' } }
            },
            markCleanupCandidatePassive: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.cleanup.manage',
                apiExposure: 'mediaManagement',
                key: '/cleanup/candidates/:candidateCode/mark-passive',
                method: 'POST',
                controller: 'DefaultMediaStorageController',
                operation: 'markCleanupCandidatePassive',
                help: { requestType: 'secured', message: 'Marks one cleanup candidate passive without physically deleting provider media.' },
                parameters: [{ name: 'candidateCode', in: 'path', required: true, schema: { type: 'string' } }],
                responses: { '200': { description: 'Passive media cleanup candidate' } }
            },
            runPassiveRetentionCleanup: {
                secured: true,
                authTokenTypes: ['service'],
                accessGroups: ['userGroup'],
                permissionConfig: 'authSecurity.internalToken.routePermission',
                apiExposure: 'moduleInternal',
                key: '/cleanup/retention/run',
                method: 'POST',
                controller: 'DefaultMediaStorageController',
                operation: 'runPassiveRetentionCleanup',
                help: { requestType: 'internalService', message: 'Runs approved passive-retention physical media cleanup through governed provider APIs.' },
                responses: { '200': { description: 'Passive retention cleanup result' } }
            },
            deliverMediaContent: {
                secured: true,
                permission: 'media.content.read',
                accessGroups: ['userGroup'],
                publicAccess: true,
                apiExposure: 'mediaDelivery',
                key: '/content/:mediaCode',
                method: 'GET',
                controller: 'DefaultMediaStorageController',
                operation: 'deliverMediaContent',
                responseHandler: 'mediaContentResponseHandler',
                help: {
                    requestType: 'publicMediaDelivery',
                    message: 'Delivers media content by media code after media access policy validation.'
                },
                parameters: [
                    { name: 'mediaCode', in: 'path', required: true, schema: { type: 'string' } }
                ],
                responses: { '200': { description: 'Media binary content' } }
            },
            downloadMediaContent: {
                secured: true,
                accessGroups: ['userGroup'],
                permission: 'media.content.download',
                apiExposure: 'mediaManagement',
                key: '/download/:mediaCode',
                method: 'GET',
                controller: 'DefaultMediaStorageController',
                operation: 'downloadMediaContent',
                responseHandler: 'fileDownloadResponseHandler',
                help: {
                    requestType: 'secured',
                    message: 'Downloads private or public media content by media code after media access policy validation.'
                },
                parameters: [
                    { name: 'mediaCode', in: 'path', required: true, schema: { type: 'string' } }
                ],
                responses: { '200': { description: 'Media binary download' } }
            }
        },
        referenceLookup: {
            validate: {
                secured: true,
                authTokenTypes: ['service'],
                accessGroups: ['userGroup'],
                permissionConfig: 'authSecurity.internalToken.routePermission',
                apiExposure: 'moduleInternal',
                key: '/references/media/validate',
                method: 'POST',
                controller: 'DefaultMediaReferenceLookupController',
                operation: 'validate',
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                additionalProperties: false,
                                required: ['referenceType', 'referenceCode'],
                                properties: {
                                    referenceType: { type: 'string', enum: ['MEDIA', 'MEDIA_SET'] },
                                    referenceCode: { type: 'string' }
                                }
                            }
                        }
                    }
                },
                responses: { '200': { description: 'Bounded media reference validation result' } }
            }
        }
    }
};
