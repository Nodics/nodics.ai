/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module import/test/importRunHistoryService.test
 * @description Checks scoped history persistence, pagination and lookup of a run by its original identifier.
 * @layer test
 * @owner import
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('assert');

global.CONFIG = {
    get: function (key) {
        if (key === 'defaultTenant') {
            return 'default';
        }
        return undefined;
    }
};

global.CLASSES = {
    DataImportError: class DataImportError extends Error {
        constructor(code, message) {
            super(message || code);
            this.code = code;
        }
    }
};

let savedRequest;
let historyRequest;

global.SERVICE = {
    DefaultImportRunService: {
        save: function (request) {
            savedRequest = request;
            return Promise.resolve({ code: 'SUC_SAVE_00000', success: true, result: request.model });
        },
        get: function (request) {
            historyRequest = request;
            if (request.query.fingerprint) return Promise.resolve({ code: 'SUC_FIND_00000', count: 0, result: [] });
            return Promise.resolve({ code: 'SUC_FIND_00000',
                result: [{
                    code: 'importRun_sample_1',
                    runId: 'importRun_sample_1',
                    status: 'COMPLETED',
                    dataType: 'sample',
                    tenant: 'testTenant'
                }]
            });
        }
    }
};

const historyService = require('../src/service/history/defaultImportRunHistoryService');
const diagnostics = require('../src/service/diagnostics/defaultImportDiagnosticsService');

historyService.LOG = {
    warn: function () {},
    error: function () {}
};

global.SERVICE.DefaultImportRunHistoryService = historyService;

(async function () {
    let recordResult = await historyService.recordRun({
        tenant: 'testTenant',
        dataType: 'sample',
        modules: ['profile'],
        authData: {
            code: 'adminUser'
        },
        correlationId: 'corr-1',
        importRun: {
            runId: 'importRun_sample_1',
            status: 'COMPLETED',
            startedAt: '2026-06-17T00:00:00.000Z',
            finishedAt: '2026-06-17T00:00:01.000Z',
            summary: {
                totalRecordsHandled: 2
            }
        }
    });

    assert.strictEqual(recordResult.success, true);
    assert.strictEqual(savedRequest.tenant, 'testTenant');
    assert.strictEqual(savedRequest.model.code, 'importRun_sample_1');
    assert.strictEqual(savedRequest.model.runId, 'importRun_sample_1');
    assert.strictEqual(savedRequest.model.dataType, 'sample');
    assert.deepStrictEqual(savedRequest.model.modules, ['profile']);
    assert.strictEqual(savedRequest.model.requestedBy, 'adminUser');
    assert.strictEqual(savedRequest.model.correlationId, 'corr-1');

    const originalModel = global.SERVICE.DefaultImportRunService;
    let crossed = 0;
    global.SERVICE.DefaultImportRunService = { get: async () => { crossed++; return { code: 'SUC_FIND_00000', result: [] }; },
        save: async () => { crossed++; return {}; } };
    for (const context of [
        { tenant: 'testTenant', authData: { tenant: 'otherTenant' } },
        { httpRequest: { query: { tenant: 'otherTenant' } } },
        { tenant: 'testTenant', filters: { tenant: 'otherTenant' } }
    ]) await assert.rejects(historyService.getImportRunHistory(context), error => error.code === 'ERR_AUTH_00002');
    for (const context of [
        { tenant: 'testTenant', importRun: { tenant: 'otherTenant', code: 'retained' } },
        { authData: { tenant: 'testTenant' }, importRun: { tenant: 'testTenant', code: 'retained' } }
    ]) await assert.rejects(historyService.recordRun(context), error => error.code === 'ERR_AUTH_00002');
    assert.equal(crossed, 0);
    global.SERVICE.DefaultImportRunService = originalModel;

    let history = await historyService.getImportRunHistory({
        tenant: 'testTenant',
        httpRequest: {
            query: {
                status: 'COMPLETED',
                dataType: 'sample',
                moduleName: 'profile',
                mediaCode: 'tenant-upload',
                limit: '10'
            }
        }
    });

    assert.strictEqual(history.code, 'SUC_IMP_00000');
    assert.strictEqual(history.metadata.tenant, 'testTenant');
    assert.strictEqual(history.metadata.count, 1);
    assert.strictEqual(historyRequest.query.$and[0].status, 'COMPLETED');
    assert.strictEqual(historyRequest.query.$and[0].dataType, 'sample');
    assert.strictEqual(historyRequest.query.$and[0].modules, 'profile');
    assert.strictEqual(historyRequest.query.$and[0].sourceName, 'media:tenant-upload');
    assert.strictEqual(historyRequest.searchOptions.pageSize, 10);
    assert.deepStrictEqual(historyRequest.searchOptions.sort, { created: -1, code: -1 });

    await historyService.getImportRunHistory({ tenant: 'testTenant', searchOptions: {}, filters: { limit: 5, skip: 10 } });
    assert.deepStrictEqual(historyRequest.searchOptions, { pageSize: 5, pageNumber: 3, sort: { created: -1, code: -1 } });
    await historyService.getImportRunHistory({ tenant: 'testTenant', searchOptions: { sort: { startedAt: 1 } }, filters: { limit: 5 } });
    assert.deepStrictEqual(historyRequest.searchOptions, { pageSize: 5, sort: { startedAt: 1 } });

    let detail = await historyService.getImportRun({
        tenant: 'testTenant',
        runId: 'importRun_sample_1'
    });

    assert.strictEqual(detail.data.runId, 'importRun_sample_1');
    assert.strictEqual(historyRequest.query.$and[0].runId, 'importRun_sample_1');

    const originalGet = SERVICE.DefaultImportRunService.get;
    const boundRequest = { tenant: 'testTenant', authData: { tenant: 'testTenant' }, runId: 'unused',
        filters: { runId: 'unused-filter' }, httpRequest: { params: { runId: 'importRun_sample_1' },
            query: { runId: 'unused-query', skip: 100 }, body: { runId: 'unused-body', projection: { runId: 0 } } } };
    assert.equal((await historyService.getImportRun(boundRequest)).data.runId, 'importRun_sample_1');
    assert.deepEqual(historyRequest, { tenant: 'testTenant', query: historyService.ordinaryHistoryQuery({ runId: 'importRun_sample_1' }),
        searchOptions: { pageSize: 2, pageNumber: 1 } });
    let reads = 0;
    SERVICE.DefaultImportRunService.get = async () => { reads++; return { code: 'SUC_FIND_00000', result: [] }; };
    for (const runId of [undefined, '', ' ', ' padded ', {}]) {
        await assert.rejects(historyService.getImportRun({ tenant: 'testTenant', runId }), /identifier/);
    }
    await assert.rejects(historyService.getImportRun({ ...boundRequest, httpRequest: {} }), /identifier/);
    await assert.rejects(historyService.getImportRun({ ...boundRequest, authData: { tenant: 'other' } }),
        error => error.code === 'ERR_AUTH_00002');
    assert.equal(reads, 0);
    assert.equal((await historyService.getImportRun(boundRequest)).data, null);
    const historical = { runId: 'importRun_sample_1' };
    SERVICE.DefaultImportRunService.get = async () => ({ code: 'SUC_FIND_00000', result: [historical] });
    assert.deepEqual((await historyService.getImportRun(boundRequest)).data, historical);
    for (const result of [{}, { code: 'ERR_SYS_00000', result: [] }, { result: [historical, historical] },
        { result: [{ runId: 'other' }] }, { result: [{ ...historical, tenant: 'other' }] }]) {
        SERVICE.DefaultImportRunService.get = async () => ({ code: 'SUC_FIND_00000', ...result });
        await assert.rejects(historyService.getImportRun(boundRequest), /exact result/);
    }
    const rows = Array.from({ length: 11 }, (_, index) => ({ runId: 'row-' + index }));
    const pages = [];
    SERVICE.DefaultImportRunService.get = async (request) => {
        const { pageSize, pageNumber } = request.searchOptions;
        assert(Number.isSafeInteger(pageNumber));
        pages.push(pageNumber);
        return { code: 'SUC_FIND_00000', result: rows.slice((pageNumber - 1) * pageSize, pageNumber * pageSize) };
    };
    const offsetHistory = await historyService.getImportRunHistory({ tenant: 'testTenant', filters: { limit: 3, skip: 4 } });
    assert.deepStrictEqual(offsetHistory.data, rows.slice(4, 7));
    assert.equal(offsetHistory.metadata.count, 3);
    assert.deepStrictEqual(pages, [2, 3]);
    pages.length = 0;
    const lastPage = await historyService.getImportRunHistory({ tenant: 'testTenant', filters: { limit: 3, skip: 10 } });
    assert.deepStrictEqual(lastPage.data, rows.slice(10));
    assert.deepStrictEqual(pages, [4]);
    for (const invalid of [{ code: 'SUC_SAVE_00000', result: [] }, { code: 'SUC_FIND_00000', failed: true, result: [] },
        { code: 'SUC_FIND_00000', result: [{ runId: 'kept', tenant: 'other' }] },
        { code: 'SUC_FIND_00000', result: [{ migration: { private: true } }] },
        { code: 'SUC_FIND_00000', result: [{ runId: 'installedMigration_retained' }] }]) {
        SERVICE.DefaultImportRunService.get = async () => invalid;
        await assert.rejects(historyService.getImportRunHistory({ tenant: 'testTenant', filters: { limit: 1 } }), /confirmed/);
        await assert.rejects(historyService.getImportRun(boundRequest), /confirmed/);
    }
    SERVICE.DefaultImportRunService.get = originalGet;

    let diagnosticsRequest = {
        tenant: 'testTenant',
        dataType: 'core',
        importRun: {
            runId: 'importRun_core_1',
            startedAt: '2026-06-17T00:00:00.000Z',
            summary: {
                recordsSucceeded: 1
            },
            failures: [],
            validationErrors: []
        }
    };

    diagnostics.finalizeRun(diagnosticsRequest, 'COMPLETED', {
        finishedAt: '2026-06-17T00:00:01.000Z'
    });
    await new Promise(resolve => setTimeout(resolve, 0));

    assert.strictEqual(savedRequest.model.runId, 'importRun_core_1');
    assert.strictEqual(savedRequest.model.dataType, 'core');
    assert.strictEqual(diagnosticsRequest.importRun.history.persisted, true);

    delete global.SERVICE.DefaultImportRunService;
    let skipped = await historyService.recordRun({
        importRun: {
            runId: 'importRun_skipped',
            status: 'COMPLETED'
        }
    });
    assert.strictEqual(skipped.skipped, true);
    assert.strictEqual(skipped.entry.runId, 'importRun_skipped');

    console.log('Import run history service validated');
})().catch(error => {
    console.error(error);
    process.exit(1);
});
