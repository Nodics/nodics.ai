/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.wcms/media/test/mediaSchemaWorkbenchContract
 * @description Validates that media exposes safe Schema Workbench search and
 * filtering metadata without returning raw storage locator fields.
 * @layer test
 * @owner media
 * @override Later media schema extensions may add safe fields, but must not
 * expose provider storage internals through BackOffice Workbench records.
 */

const assert = require('assert');
const path = require('path');
const schemas = require('../src/schemas/schemas');
const coreRoot = path.dirname(require.resolve('nodics.foundation/package.json'));

const mediaModule = {
    rawSchema: schemas.media,
};

global.NODICS = {
    getModule: (name) => (name === 'media' ? mediaModule : undefined),
};
let publicationContext = 'STAGED';
global.CONFIG = {
    get: (key) => {
        if (key === 'runtimeRole') return { code: 'TEST_RUNTIME', publication: publicationContext };
        if (key === 'accessPoints') {
            return {
                readAccessPoint: 1,
                writeAccessPoint: 2,
                removeAccessPoint: 3,
            };
        }
        if (key === 'schemaApi') {
            return {
                discoverModelsByDefault: true,
                defaultModelOperations: ['search', 'read', 'create', 'update', 'delete'],
                defaultRelationshipActions: ['SELECT_EXISTING', 'CREATE_RELATED'],
                defaultMutationMode: 'GENERATED_CRUD',
                defaultPageSize: 25,
                allowedPageSizes: [10, 25, 50],
                maximumPageSize: 50,
                maximumSearchLength: 100,
                maximumFilterConditions: 20,
                maximumFilterDepth: 3,
            };
        }
        return undefined;
    },
};
let lastMediaSearchInput;
global.SERVICE = {
    DefaultSchemaAuthoringPolicyService: require(path.join(coreRoot, 'modules/nDatabase/database/src/service/schema/defaultSchemaAuthoringPolicyService')),
    DefaultSchemaReadAccessPolicyService: require(path.join(coreRoot, 'modules/nDatabase/database/src/service/schema/defaultSchemaReadAccessPolicyService')),
    DefaultSchemaUtilityService: require(path.join(coreRoot, 'modules/nDatabase/database/src/service/schema/defaultSchemaUtilityService')),
    DefaultSchemaAccessHandlerService: {
        getAccessPoint: () => 10,
    },
    DefaultMediaService: {
        get: (input) => {
            lastMediaSearchInput = input;
            assert.strictEqual(input.searchOptions.projection.storageKey, undefined);
            assert.strictEqual(input.searchOptions.projection.relativePath, undefined);
            assert.strictEqual(input.searchOptions.projection.fullPath, undefined);
            assert.strictEqual(input.searchOptions.projection.url, undefined);
            assert.strictEqual(input.searchOptions.projection.accessUrl, undefined);
            return Promise.resolve({
                code: 'SUC_FIND_00000',
                count: 1,
                result: [
                    {
                        code: 'home-banner',
                        originalFileName: 'home-banner.png',
                        folderCode: 'cmsAssets',
                        formatCode: 'desktop',
                        access: 'PUBLIC',
                        status: 'READY',
                    },
                ],
            });
        },
    },
};
global.CLASSES = {
    NodicsError: class NodicsError extends Error {
        constructor(code, message) {
            super(message);
            this.code = code;
        }
    },
};

const service = require(path.join(coreRoot, 'modules/nDatabase/database/test/helpers/schemaApiHarness'));

(async function () {
    let request = {
        moduleName: 'media',
        tenant: 'default',
        authData: { userGroups: ['adminGroup'] },
        httpRequest: { params: { schema: 'media' } },
    };
    let descriptor = (await SERVICE.DefaultSchemaUtilityService.getSchema(request, 'media')).data;
    for (const stage of ['STAGED', 'ONLINE', 'OPERATIONAL']) {
        publicationContext = stage;
        const files = (await SERVICE.DefaultSchemaUtilityService.getSchema(request, 'media')).data;
        assert(!files.operations.includes('delete'));
        assert(!files.fields.some(field => field.name === 'legalHold'));
        assert.throws(() => SERVICE.DefaultSchemaAuthoringPolicyService.assertMutationAllowed('media', 'media', 'delete'),
            error => error.code === 'ERR_AUTH_00003');
        for (const schemaName of ['mediaPlacement', 'mediaTransferManifest', 'mediaPublicationReceipt', 'mediaPhysicalArtifact', 'mediaReplicationQueue', 'mediaCleanupCandidate']) {
            const described = (await SERVICE.DefaultSchemaUtilityService.getSchema(request, schemaName)).data;
            assert.equal(described.mutationMode, 'READ_ONLY', `${schemaName} evidence must not be authored generically in ${stage}`);
            assert.deepEqual([...described.operations].sort(), ['read', 'search']);
            for (const operation of ['create', 'update', 'delete']) {
                assert.throws(() => SERVICE.DefaultSchemaAuthoringPolicyService.assertMutationAllowed('media', schemaName, operation),
                    error => error.code === 'ERR_AUTH_00003', `${schemaName}/${operation} must reject before persistence`);
            }
        }
    }
    publicationContext = 'STAGED';
    assert(!descriptor.fields.some((field) => field.name === 'storageKey'), 'media Workbench descriptor must not expose storageKey');
    assert(!descriptor.fields.some((field) => field.name === 'fullPath'), 'media Workbench descriptor must not expose fullPath');
    assert(descriptor.queryCapabilities.searchableFields.includes('originalFileName'), 'media Workbench search must include originalFileName');
    assert(descriptor.queryCapabilities.searchableFields.includes('folderCode'), 'media Workbench search must include folderCode');
    assert(
        descriptor.queryCapabilities.filterFields.some((field) => field.field === 'folderCode' && field.operators.includes('EQUALS')),
        'media Workbench must allow folderCode filtering',
    );
    assert(
        descriptor.queryCapabilities.filterFields.some((field) => field.field === 'access' && field.operators.includes('IN')),
        'media Workbench must allow access enum filtering',
    );
    let searched = await service.search(
        Object.assign({}, request, {
            httpRequest: {
                params: { schema: 'media' },
                body: {
                    search: 'banner',
                    pageNumber: 1,
                    pageSize: 10,
                    sort: { field: 'code', direction: 'ASC' },
                    filters: {
                        operator: 'AND',
                        items: [
                            {
                                field: 'folderCode',
                                operator: 'EQUALS',
                                value: 'cmsAssets',
                            },
                            {
                                field: 'access',
                                operator: 'IN',
                                value: ['PUBLIC'],
                            },
                        ],
                    },
                },
            },
        }),
    );
    assert.strictEqual(searched.data.totalCount, 1);
    assert.deepStrictEqual(searched.data.records[0], {
        code: 'home-banner',
        originalFileName: 'home-banner.png',
        folderCode: 'cmsAssets',
        formatCode: 'desktop',
        access: 'PUBLIC',
        status: 'READY',
    });
    assert.deepStrictEqual(lastMediaSearchInput.searchOptions.projection, {
        _id: 0,
        code: 1,
        name: 1,
        description: 1,
        folderCode: 1,
        formatCode: 1,
        providerCode: 1,
        enterpriseCode: 1,
        originalFileName: 1,
        mimeType: 1,
        extension: 1,
        sizeBytes: 1,
        checksum: 1,
        checksumAlgorithm: 1,
        access: 1,
        status: 1,
        businessPurpose: 1,
        ownerType: 1,
        ownerReference: 1,
        reusable: 1,
        retentionUntil: 1,
    });
    console.log('media Schema Workbench contract validated');
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
