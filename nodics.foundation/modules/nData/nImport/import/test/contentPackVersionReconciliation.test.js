/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module import/test/contentPackVersionReconciliation.test
 * @description Verifies first-install revisions and reconciles stored versions only for the matching governed release.
 * @layer test
 * @owner import
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('assert');
global.UTILS = require('../../../../nDatabase/database/src/utils/utils');
global.CLASSES = { NodicsError: class extends Error { constructor(code) { super(code); this.code = code; } } };
const service = require('../src/service/process/model/defaultModelImportProcessService');

function request(overrides) {
    return Object.assign({
        tenant: 'default',
        importRun: {
            contentPackCode: 'kickoffDocumentation',
            contentPackVersion: '0.6.2'
        },
        header: {
            rawSchema: {
                isVersionedEnabled: true
            },
            query: {
                code: '$code'
            },
            options: {
                schemaName: 'cmsComponent',
                userGroups: ['employeeUserGroup']
            }
        }
    }, overrides || {});
}

async function validatesGovernedReleasePinsStoredRevisionForProviderReconciliation() {
    let observed;
    const models = [{ code: 'documentation', versionId: 0 }];
    const result = await service.reconcileContentPackVersions(request(), {
        get: function (input) {
            observed = input;
            return Promise.resolve({
                code: 'SUC_FIND_00000', count: 5,
                result: [{ code: 'documentation', versionId: 4 }]
            });
        }
    }, models);

    assert.strictEqual(observed.query.code, 'documentation');
    assert.deepStrictEqual(observed.searchOptions, {
        pageNumber: 1,
        pageSize: 1,
        sort: { versionId: -1 }
    });
    assert.strictEqual(result[0].versionId, 4);
}

async function validatesFirstInstallPreservesPortableInitialRevision() {
    const models = [{ code: 'new-documentation', versionId: 0 }];
    const result = await service.reconcileContentPackVersions(request(), {
        get: function () {
            return Promise.resolve({ code: 'SUC_FIND_00000', result: [] });
        }
    }, models);
    assert.strictEqual(result[0].versionId, 0);
}

async function validatesGuidedDataReleasePinsCurrentOwnerRevision() {
    let reads = 0;
    const guidedRequest = request({
        tenant: 'catalogue-tenant',
        importRun: {
            runId: 'guided-core-run',
            dataReleases: [{
                releaseCode: 'nexus.web:corporate',
                version: '0.0.0'
            }]
        },
        dataReleasePlan: [{
            releaseCode: 'nexus.web:corporate',
            version: '0.0.0'
        }]
    });
    const models = [{ code: 'nexusHomePage', versionId: 0 }];
    const result = await service.reconcileContentPackVersions(guidedRequest, {
        get: function (readRequest) {
            reads += 1;
            assert.strictEqual(readRequest.tenant, guidedRequest.tenant);
            assert.deepStrictEqual(readRequest.query, { code: 'nexusHomePage' });
            assert.deepStrictEqual(readRequest.searchOptions, {
                pageNumber: 1, pageSize: 1, sort: { versionId: -1 }
            });
            return Promise.resolve({ code: 'SUC_FIND_00000', result: [{ code: 'nexusHomePage', versionId: 2 }] });
        }
    }, models);

    assert.strictEqual(reads, 1);
    assert.strictEqual(result[0].versionId, 2);
}

async function requiresCurrentOriginalVersionEvidence() {
    const good = { code: 'SUC_FIND_00000', result: [{ code: 'original', versionId: 2 }] };
    for (const response of [undefined, { ...good, success: false }, { ...good, result: [], count: 2 },
        { ...good, result: [{ code: 'other', versionId: 2 }] },
        { ...good, result: [{ code: 'original', tenant: 'different', versionId: 2 }] },
        { ...good, result: [{ code: 'original', versionId: -1 }] }]) {
        const source = [{ code: 'original', versionId: 0 }];
        await assert.rejects(service.reconcileContentPackVersions(request(), { get: async input => {
            assert.equal(input.options.skipItemCache, true);
            return response;
        } }, source), { code: 'ERR_CONCURRENCY_00003' });
        assert.equal(source[0].versionId, 0);
    }
}

async function validatesOrdinaryImportsRetainStrictCallerRevision() {
    let reads = 0;
    const ordinaryRequest = request({ importRun: { runId: 'ordinary-import' } });
    const models = [{ code: 'ordinary', versionId: 0 }];
    const result = await service.reconcileContentPackVersions(ordinaryRequest, {
        get: function () {
            reads += 1;
            return Promise.resolve({ result: [{ versionId: 7 }] });
        }
    }, models);
    assert.strictEqual(reads, 0);
    assert.strictEqual(result[0].versionId, 0);
}

validatesGovernedReleasePinsStoredRevisionForProviderReconciliation()
    .then(validatesFirstInstallPreservesPortableInitialRevision)
    .then(validatesGuidedDataReleasePinsCurrentOwnerRevision)
    .then(requiresCurrentOriginalVersionEvidence)
    .then(validatesOrdinaryImportsRetainStrictCallerRevision)
    .then(() => {
        console.log('Content-pack version reconciliation validated');
    })
    .catch(error => {
        console.error(error);
        process.exit(1);
    });
