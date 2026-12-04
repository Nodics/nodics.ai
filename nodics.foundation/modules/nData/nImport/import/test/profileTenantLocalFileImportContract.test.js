/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nData/nImport/import/test/profileTenantLocalFileImportContract
 * @description Validates the Profile-owned tenant sample data import use case for CSV and XLSX files with real headers.
 * @layer test
 * @owner import
 * @override Projects may add their own module-owned sample import data while preserving header-owned schema routing and file processor dispatch.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('path');

const localInitializer = require('../src/service/local/defaultLocalDataImportInitializerService');
const importUtility = require('../src/service/import/defaultImportUtilityService');
const importDiagnostics = require('../src/service/diagnostics/defaultImportDiagnosticsService');
const csvProcessor = require('../../csvImport/src/service/init/defaultCsvFileDataProcessService');
const excelProcessor = require('../../excelImport/src/service/init/defaultExcelFileDataProcessService');

global.UTILS = {
    isBlank: value => value === null || value === undefined || value === ''
};

global.CLASSES = {
    DataImportError: class DataImportError extends Error {
        constructor(error, message) {
            super(message || (error && error.message) || error);
            this.code = error && error.code ? error.code : error;
        }
    }
};

global.CONFIG = {
    get: function (key) {
        if (key === 'data') {
            return {
                dataDirName: 'temp',
                readBufferSize: 1,
                importDataConvertEncoding: 'utf8',
                csvTypeParserOptions: {
                    output: 'json',
                    trim: true,
                    ignoreEmpty: true
                },
                excelTypeParserOptions: {
                    sheet: 1,
                    omitEmptyFields: false
                },
                fileTypeProcess: {
                    csv: 'csvFileDataInitializerPipeline',
                    xlsx: 'excelFileDataInitializerPipeline'
                }
            };
        }
        return undefined;
    }
};

global.NODICS = {
    getServerPath: function () {
        return path.join(__dirname, 'tmp');
    }
};

function createService(definition) {
    return Object.assign({}, definition, {
        LOG: {
            debug: function () {},
            warn: function () {}
        }
    });
}

function invoke(service, methodName, request) {
    return new Promise((resolve, reject) => {
        service[methodName](request, {}, {
            nextSuccess: function () {
                resolve({ type: 'next' });
            },
            stop: function (_request, _response, success) {
                resolve({ type: 'stop', success: success });
            },
            error: function (_request, _response, error) {
                reject(error);
            }
        });
    });
}

const profileRoot = path.resolve(__dirname, '../../../../../..', 'nodics.platform/modules/profile');
const liveRoot = path.join(profileRoot, 'data');
const originalRoot = path.join(profileRoot, 'test/fixtures/unreleasedPredecessor/tenantSample001/data');

function verifyFiles(dataRoot, version) {
    const section = require(path.join(dataRoot, 'manifest.json')).sections['sample-v001'];
    assert.equal(section.version, version);
    for (const [file, checksum] of Object.entries(section.files)) {
        const bytes = fs.readFileSync(path.join(dataRoot, file));
        assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'), checksum, file);
    }
    return section;
}

async function prepareLocalImport(dataRoot) {
    const rootPath = path.join(dataRoot, 'sample-v001/tenant');
    let request = {
        inputPath: {
            rootPath: rootPath
        },
        outputPath: {
            rootPath: path.join(__dirname, 'tmp', 'profile-tenant-sample-import')
        },
        tenant: 'default',
        authData: {
            tenant: 'default',
            userGroups: ['importTestUserGroup']
        }
    };
    let service = createService(localInitializer);

    global.SERVICE = {
        DefaultImportUtilityService: importUtility,
        DefaultImportDiagnosticsService: importDiagnostics,
        DefaultFileHandlerService: {
            moveSyncToProcessing: function (filePath) {
                return filePath;
            }
        }
    };

    await invoke(service, 'validateRequest', request);
    await invoke(service, 'prepareInputPath', request);
    await invoke(service, 'prepareOutputPath', request);
    await invoke(service, 'loadHeaderFileList', request);
    await invoke(service, 'buildHeaderInstances', request);
    await invoke(service, 'loadDataFileList', request);
    await invoke(service, 'resolveFileType', request);

    return request;
}

async function processPreparedImport(request, processor, headerName, dataFileName) {
    let header = request.data.headers[headerName];
    let dataFile = header.dataFiles[dataFileName];
    let capturedModels = [];

    global.SERVICE.DefaultPipelineService = {
        start: function (pipelineName, pipelineRequest) {
            capturedModels = capturedModels.concat(pipelineRequest.models.map(model => Object.assign({}, model)));
            assert.strictEqual(pipelineName, 'schemaDataHandlerPipeline');
            assert.strictEqual(pipelineRequest.header.options.schemaName, 'tenant');
            assert.strictEqual(pipelineRequest.header.options.operation, 'saveAll');
            assert.deepStrictEqual(pipelineRequest.header.options.userGroups, ['importTestUserGroup']);
            return Promise.resolve(true);
        }
    };

    await new Promise((resolve, reject) => {
        createService(processor).processDataChunk({
            files: dataFile.list,
            header: header,
            outputPath: {},
            importRun: {
                summary: {}
            }
        }, {}, {
            nextSuccess: function () {
                resolve(true);
            },
            error: function (_request, _response, error) {
                reject(error);
            }
        });
    });

    return {
        headerName: headerName,
        dataFileName: dataFileName,
        dataFile: dataFile,
        models: capturedModels
    };
}

(async function () {
    const current = verifyFiles(liveRoot, '0.0.0');
    const predecessor = verifyFiles(originalRoot, '0.0.1');
    const originalSeal = Object.keys(predecessor.files).sort().map(key => key + ':' + predecessor.files[key]).join('|');
    assert.equal(crypto.createHash('sha256').update(originalSeal).digest('hex'), '0635733eb72a092f2f725166d4b7acd1ccd7c69cff90c359bd1beca01e8178d6');
    assert.equal(Object.keys(current.files).length, 5);
    assert.equal(Object.keys(predecessor.files).length, 7);
    const request = await prepareLocalImport(liveRoot);
    assert.deepEqual(request.data.headers.defaultTenantExcel.options.tenants, ['default']);
    assert.deepEqual(request.data.headers.defaultTenantCsv.options.tenants, ['default']);
    assert.deepStrictEqual(Object.keys(request.data.headers).sort(), [
        'defaultTenantCsv',
        'defaultTenantExcel'
    ]);
    assert.strictEqual(request.data.headers.defaultTenantCsv.options.fileName, 'tenantCsvDataHeader_js');
    assert.deepStrictEqual(Object.keys(request.data.headers.defaultTenantCsv.dataFiles), ['defaultTenantCsvData_csv']);
    assert.strictEqual(request.data.headers.defaultTenantCsv.dataFiles.defaultTenantCsvData_csv.type, 'csv');
    assert.strictEqual(request.data.headers.defaultTenantExcel.options.fileName, 'tenantExcelDataHeader_js');
    assert.deepStrictEqual(Object.keys(request.data.headers.defaultTenantExcel.dataFiles), ['defaultTenantExcelData_xlsx']);
    assert.strictEqual(request.data.headers.defaultTenantExcel.dataFiles.defaultTenantExcelData_xlsx.type, 'xlsx');
    const historical = await prepareLocalImport(originalRoot);
    const legacy = historical.data.headers.defaultTenantLegacyExcel;
    assert.equal(legacy.options.enabled, false);
    assert.equal(legacy.dataFiles.defaultTenantLegacyExcelData_xls.type, 'xls');
    const oldText = fs.readFileSync(legacy.dataFiles.defaultTenantLegacyExcelData_xls.list[0], 'utf8');
    assert.match(oldText, /^code,active,description,/);
    assert.equal(require('../../excelImport/config/properties').data.fileTypeProcess.xls, undefined);

    let csvResult = await processPreparedImport(request, csvProcessor, 'defaultTenantCsv', 'defaultTenantCsvData_csv');
    assert.strictEqual(csvResult.headerName, 'defaultTenantCsv');
    assert.strictEqual(csvResult.dataFileName, 'defaultTenantCsvData_csv');
    assert.deepStrictEqual(csvResult.models.map(model => model.code), [
        'testOne',
        'testTwo',
        'testThree',
        'testFour',
        'testFive',
        'testSeven',
        'testNine',
        'testTen'
    ]);
    assert.strictEqual(csvResult.models[0].description, 'This tenant is just for testing purpose Import');
    assert(csvResult.models.every(row => row.code && ['true', 'false', true, false].includes(row.active)));
    const malformed = await processPreparedImport(historical, csvProcessor, 'defaultTenantCsv', 'defaultTenantCsvData_csv');
    assert.equal(malformed.models[5].code, undefined);
    assert.equal(malformed.models[5].description, 'Intentional failure row missing tenant code');
    assert.equal(malformed.models[7].active, 'notABoolean');

    let xlsxResult = await processPreparedImport(request, excelProcessor, 'defaultTenantExcel', 'defaultTenantExcelData_xlsx');
    assert.strictEqual(xlsxResult.headerName, 'defaultTenantExcel');
    assert.strictEqual(xlsxResult.dataFileName, 'defaultTenantExcelData_xlsx');
    assert.deepStrictEqual(xlsxResult.models.map(model => model.code), ['testOne']);
    assert.strictEqual(xlsxResult.models[0].description, 'This tenant is just for testing purpose');

    console.log('Profile tenant sample CSV and XLSX file import contract validated');
})().catch(error => {
    console.error(error);
    process.exit(1);
});
