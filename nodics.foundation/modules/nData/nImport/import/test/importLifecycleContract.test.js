/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const assert = require('assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-import-lifecycle-'));

/**
 * @module import/test/importLifecycleContract
 * @description Verifies init, core, sample, local, remote, and media import lifecycles, including import types, tenant propagation, finalized local processing, validation-only media staging, and non-finalizing discovery behavior.
 * @layer test
 * @owner import
 * @override Project modules may extend import initializer pipelines and fixtures while preserving these public lifecycle contracts.
 */

global.CONFIG = {
    get: function (key) {
        if (key === 'defaultTenant') return 'default';
        if (key === 'data') return { dataDirName: 'temp' };
        return undefined;
    }
};
global.NODICS = {
    getServerPath: function () { return path.join(fixtureRoot, 'server'); }
};

const importServiceDefinition = require('../src/service/import/defaultImportService');

function createHarness() {
    const calls = [];
    const service = Object.assign({}, importServiceDefinition);
    global.SERVICE = {
        DefaultImportService: service,
        DefaultPipelineService: {
            start: function (pipelineName, request) {
                calls.push({ pipelineName: pipelineName, request: request });
                if (pipelineName === 'systemDataImportInitializerPipeline') {
                request.outputPath = { rootPath: '/private-fixture/original-output' };
                    request.importRun = { runId: request.dataType + '_run', summary: {}, failures: [], validationErrors: [] };
                    return Promise.resolve({ code: 'SUC_IMP_READY' });
                }
                if (pipelineName === 'localDataImportInitializerPipeline') {
                    request.importRun = request.importRun || { runId: 'local_run', summary: {}, failures: [], validationErrors: [] };
                    request.outputPath = request.outputPath || { rootPath: path.join(fixtureRoot, 'local-output') };
                    return Promise.resolve({ code: 'SUC_IMP_READY' });
                }
                if (pipelineName === 'remoteDataImportInitializerPipeline') {
                    request.importRun = request.importRun || { runId: 'remote_run', summary: {}, failures: [], validationErrors: [] };
                    request.outputPath = {
                        rootPath: path.join(fixtureRoot, 'remote-output'),
                        dataPath: path.join(fixtureRoot, 'remote-output/data'),
                        successPath: path.join(fixtureRoot, 'remote-output/success'),
                        errorPath: path.join(fixtureRoot, 'remote-output/error')
                    };
                    return Promise.resolve({ code: 'SUC_IMP_REMOTE_READY' });
                }
                if (pipelineName === 'processDataImportPipeline') {
                    return Promise.resolve({ code: 'SUC_IMP_PROCESSED' });
                }
                return Promise.reject(new Error('Unexpected pipeline: ' + pipelineName));
            }
        },
        DefaultRemoteImportTransportService: { cleanup: function () { return Promise.resolve(true); } }
    };
    global.SERVICE.DefaultMediaImportDefinitionService = {
        prepare: function (request) {
            request.importRun = request.importRun || { runId: 'media_run', summary: {}, failures: [], validationErrors: [] };
            return Promise.resolve({
                inputPath: {
                    rootPath: path.join(fixtureRoot, 'media-input'),
                    dataPath: path.join(fixtureRoot, 'media-input/data'),
                    headerPath: path.join(fixtureRoot, 'media-input/headers'),
                    successPath: path.join(fixtureRoot, 'media-input/success'),
                    errorPath: path.join(fixtureRoot, 'media-input/error'),
                    importType: 'media'
                },
                outputPath: {
                    rootPath: path.join(fixtureRoot, 'media-output'),
                    dataPath: path.join(fixtureRoot, 'media-output/data'),
                    successPath: path.join(fixtureRoot, 'media-output/success'),
                    errorPath: path.join(fixtureRoot, 'media-output/error')
                },
                mediaSource: { mediaCode: request.mediaCode || request.source && request.source.mediaCode },
                importDefinition: { code: request.definitionCode || 'tenantCsv' },
                stagedFile: { fileName: 'tenantData.csv' }
            });
        }
    };
    return { service: service, calls: calls };
}

(async function () {
    for (const type of ['init', 'core', 'sample']) {
        const harness = createHarness();
        const operation = 'import' + type.charAt(0).toUpperCase() + type.slice(1) + 'Data';
        const result = await harness.service[operation]({ tenant: 'nodicsTest', modules: ['profile'] });
        assert.deepStrictEqual(harness.calls.map(call => call.pipelineName), ['systemDataImportInitializerPipeline', 'processDataImportPipeline']);
        assert.strictEqual(harness.calls[0].request.dataType, type);
        assert.strictEqual(harness.calls[1].request.inputPath.dataType, type);
        assert.strictEqual(harness.calls[1].request.tenant, 'nodicsTest');
        assert.strictEqual(result.importRun.status, 'COMPLETED');
    }

    let harness = createHarness();
    let localResult = await harness.service.importLocalData({
        importFinalizeData: true,
        inputPath: { rootPath: path.join(fixtureRoot, 'local-input') }
    });
    assert.deepStrictEqual(harness.calls.map(call => call.pipelineName), ['localDataImportInitializerPipeline', 'processDataImportPipeline']);
    assert.strictEqual(harness.calls[0].request.dataType, 'local');
    assert.strictEqual(harness.calls[1].request.tenant, 'default');
    assert.strictEqual(harness.calls[1].request.inputPath.dataType, 'local');
    assert.strictEqual(localResult.importRun.status, 'COMPLETED');

    harness = createHarness();
    await harness.service.importLocalData({
        importFinalizeData: false,
        inputPath: { rootPath: path.join(fixtureRoot, 'local-input') }
    });
    assert.deepStrictEqual(harness.calls.map(call => call.pipelineName), ['localDataImportInitializerPipeline']);
    assert.strictEqual(harness.calls[0].request.dataType, 'local');

    harness = createHarness();
    const remoteRequest = { tenant: 'nodicsTest', modules: ['profile'], remoteImport: { source: 'projectSource' } };
    const remoteResult = await harness.service.importRemoteData(remoteRequest);
    assert.deepStrictEqual(harness.calls.map(call => call.pipelineName), ['remoteDataImportInitializerPipeline', 'processDataImportPipeline']);
    assert.strictEqual(harness.calls[1].request.inputPath.dataType, 'remote');
    assert.strictEqual(remoteResult.importRun.status, 'COMPLETED');

    harness = createHarness();
    const discoveryRequest = { modules: ['profile'], remoteImport: { source: 'projectSource' }, importFinalizeData: false };
    await harness.service.importRemoteData(discoveryRequest);
    assert.deepStrictEqual(harness.calls.map(call => call.pipelineName), ['remoteDataImportInitializerPipeline']);
    assert.strictEqual(discoveryRequest.dataType, 'remote');

    harness = createHarness();
    const mediaValidation = await harness.service.importMediaData({
        tenant: 'nodicsTest',
        mediaCode: 'tenant-upload',
        definitionCode: 'tenantCsv',
        options: { validateOnly: true }
    });
    assert.deepStrictEqual(harness.calls.map(call => call.pipelineName), ['localDataImportInitializerPipeline']);
    assert.strictEqual(harness.calls[0].request.dataType, 'media');
    assert.strictEqual(mediaValidation.validationOnly, true);
    assert.strictEqual(mediaValidation.validationPassed, true);
    assert.strictEqual(mediaValidation.validationErrorCount, 0);
    assert.strictEqual(mediaValidation.finalizer.code, 'SUC_IMP_READY');
    assert.strictEqual(mediaValidation.importRun.status, 'VALIDATED');

    harness = createHarness();
    const mediaResult = await harness.service.importMediaData({
        tenant: 'nodicsTest',
        mediaCode: 'tenant-upload',
        definitionCode: 'tenantCsv'
    });
    assert.deepStrictEqual(harness.calls.map(call => call.pipelineName), ['localDataImportInitializerPipeline', 'processDataImportPipeline']);
    assert.strictEqual(harness.calls[0].request.dataType, 'media');
    assert.strictEqual(harness.calls[1].request.inputPath.dataType, undefined);
    assert.strictEqual(harness.calls[1].request.inputPath.dataPath, path.join(fixtureRoot, 'media-output/data'));
    assert.strictEqual(mediaResult.importRun.status, 'COMPLETED');

    console.log('Import lifecycle contract validated for init, core, sample, local, remote, and media');
})().catch(error => {
    console.error(error);
    process.exitCode = 1;
}).finally(() => fs.rmSync(fixtureRoot, { recursive: true, force: true }));
