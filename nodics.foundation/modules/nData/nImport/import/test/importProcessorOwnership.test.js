/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module import/test/importProcessorOwnership @description Verifies actual source formats, scoped parsers, owner workspace and complete chunk recovery. @layer test @owner import
 * @override Add project-specific cases in the contributing module’s test suite.
 */
'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const path = require('node:path'), fs = require('node:fs/promises'), os = require('node:os');
const ExcelJS = require('exceljs'), JSZip = require('jszip');
const csv = require('../../csvImport/src/service/init/defaultCsvFileDataProcessService');
const json = require('../../jsonImport/src/service/init/defaultJsonFileDataProcessService');
const excel = require('../../excelImport/src/service/init/defaultExcelFileDataProcessService');
const excelDefaults = require('../../excelImport/config/properties').data;
const dataCore = require('../../../dataCore/src/utils/utils');
const defaults = require('../config/properties').data;
const remote = require('../src/service/remote/defaultRemoteImportTransportService');
const registered = require('../../../dataCore/src/service/proc/finalizer/defaultDataFinalizerService');

function runtime(overrides = {}) {
    const tenant = 'parserTenant', calls = [], reads = [];
    const values = { ...defaults, ...overrides };
    global.CONFIG = { get(key, target) { assert.equal(key, 'data'); reads.push(target); return target === tenant ? values : {}; } };
    global.SERVICE = { DefaultPipelineService: { start: async (pipeline, request) => {
        assert.equal(pipeline, 'receiver'); assert.equal(request.tenant, tenant);
        calls.push({ version: request.outputPath.version, models: request.models }); return true;
    } } };
    global.CLASSES = { DataImportError: class extends Error { constructor(code, message) { super(message); this.code=code; } } };
    return { tenant, calls, reads, request: { tenant, header: { options: {dataHandler:'receiver'} }, outputPath: {} } };
}

test('concurrent initializer output, processing and archival paths belong to the original request', t => {
    const imports = require('../src/utils/utils'), system = require('../src/service/system/defaultSystemDataImportInitializerService');
    const local = require('../src/service/local/defaultLocalDataImportInitializerService');
    const service = require('../src/service/import/defaultImportService');
    const before = { CONFIG: global.CONFIG, NODICS: global.NODICS };
    t.after(() => Object.assign(global, before));
    global.CONFIG = { get: key => key === 'servers' ? { default: { storage: { root: 'scratch' } } } : undefined };
    global.NODICS = { getServerPath: () => '/private-fixture' };
    const pipe = { nextSuccess() {} }, log = { debug() {} };
    const requests = ['tenant-a', 'tenant-b', 'tenant-a'].map(tenant => ({ tenant, dataType: 'sample' }));
    const roots = requests.map(request => {
        system.prepareOutputPath.call({ LOG: log }, request, {}, pipe);
        const { inputPath } = service.createSystemProcessRequest(request);
        assert.equal(inputPath.dataPath, request.outputPath.dataPath);
        assert.equal(inputPath.successPath, request.outputPath.successPath);
        assert.equal(inputPath.errorPath, request.outputPath.errorPath);
        return inputPath.rootPath;
    });
    assert.equal(new Set(roots).size, requests.length);
    const localRequest = { tenant: 'tenant-a', outputPath: { rootPath: '/explicit-input/selected' } };
    local.prepareOutputPath.call({ LOG: log }, localRequest, {}, pipe);
    assert.equal(imports.finalizedImportInput(localRequest.outputPath, 'local').dataPath, '/explicit-input/selected/data');
    assert.throws(() => imports.finalizedImportInput({}, 'sample'), /workspace/);
});


test('real tenant-configured CSV and JSON parsers emit all rows in order, pause for failure and reject malformed input', async t => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'nodics-import-rows-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
    const f = runtime({ readBufferSize: 1, importDataConvertEncoding: 'utf16le', csvTypeParserOptions: { delimiter:';',trim:true } });
    const source = path.join(dir,'catalog.csv');
    await fs.writeFile(source, 'code;label\n001; Café \n002; Té \n003; Eau \n', 'utf16le');
    await csv.handleFiles(f.request, {}, [source], 2);
    assert.deepEqual(f.calls.map(x=>x.version), ['2_0','2_1','2_2']);
    assert.deepEqual(f.calls.flatMap(x=>x.models).map(r=>[r.code,r.label]), [['001','Café'],['002','Té'],['003','Eau']]);
    assert.ok(f.reads.every(tenant=>tenant===f.tenant));
    const file=path.join(dir,'catalog.json');
    await fs.writeFile(file,JSON.stringify([{code:'a'},{code:'b'},{code:'c'}]));
    f.calls.length=0;
    await json.handleFiles(f.request,{},[file],4);
    assert.deepEqual(f.calls.flatMap(c=>c.models).map(row=>row.code),['a','b','c']);
    assert.deepEqual(f.calls.map(c=>c.version),['4_0','4_1','4_2']);
    const ownerFailure = new Error('owner write refused');
    let attempts = 0;
    SERVICE.DefaultPipelineService.start = async () => { attempts++; throw ownerFailure; };
    await assert.rejects(csv.handleFiles(f.request, {}, [source], 0), error => error === ownerFailure);
    await assert.rejects(json.handleFiles(f.request, {}, [file], 0), error => error === ownerFailure);
    assert.equal(attempts, 2);
    await assert.rejects(json.handleFiles(f.request, {}, [path.join(dir, 'missing.json')], 0), { code: 'ENOENT' });
    await fs.writeFile(file,'[{"code":"a"}');
    await assert.rejects(json.handleFiles(f.request,{},[file],0));
    const invalid=runtime({readBufferSize:0});
    await assert.rejects(csv.handleFiles(invalid.request,{},[source],0),/readBufferSize/);
});

test('real OOXML imports preserve workbook types, indexed sheet selection and empty fields', async t => {
    const dir=await fs.mkdtemp(path.join(os.tmpdir(),'nodics-import-workbook-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
    const book=new ExcelJS.Workbook();book.addWorksheet('First').addRows([['code'],['first']]);
    book.addWorksheet('Selected').addRows([['code','quantity','note'],['0012',7,'']]);
    const xlsx=path.join(dir,'catalog.xlsx');await book.xlsx.writeFile(xlsx);
    assert.deepEqual(await excel.convertExcelFile(xlsx,{sheet:2,omitEmptyFields:true}),[{code:'0012',quantity:7}]);
    assert.deepEqual(await excel.convertExcelFile(xlsx,{}),[{code:'first'}]);
    assert.deepEqual(await excel.convertExcelFile(xlsx,{sheet:2,omitEmptyFields:false}),[{code:'0012',quantity:7,note:''}]);
    for(const value of [0,3,'bad',false]) await assert.rejects(excel.convertExcelFile(xlsx,{sheet:value}),/worksheet/);
    const zip=await JSZip.loadAsync(await fs.readFile(xlsx)),types=await zip.file('[Content_Types].xml').async('string');
    zip.file('[Content_Types].xml',types.replace('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml','application/vnd.ms-excel.sheet.macroEnabled.main+xml'));
    const xlsm=path.join(dir,'catalog.xlsm');await fs.writeFile(xlsm,await zip.generateAsync({type:'nodebuffer'}));
    assert.deepEqual(await excel.convertExcelFile(xlsm,{sheet:2,omitEmptyFields:true}),[{code:'0012',quantity:7}]);
    const f=runtime({ excelTypeParserOptions:{sheet:2,omitEmptyFields:true} });
    await excel.handleFiles(f.request,{},[xlsx,xlsm],0);assert.equal(f.calls.length,2);assert.ok(f.reads.every(tenant=>tenant===f.tenant));
    assert.deepEqual(Object.keys(excelDefaults.fileTypeProcess),['xlsm','xlsx']);
});

test('active processor registration uses the loaded file type mapping',async()=>{
    const p=Object.create({inherited:'inheritedPipeline'});p.xlsx='customPipeline';p.disabled=false;
    global.CONFIG={get(key,tenant){assert.equal(key,'data');assert.equal(tenant,undefined);return {fileTypeProcess:p};}};
    assert.equal(dataCore.importFilePipeline('xlsx'),'customPipeline');
    assert.equal(dataCore.importFilePipeline('inherited'),undefined);
    assert.equal(dataCore.importFilePipeline('disabled'),undefined);
    assert.equal(await new Promise((resolve,reject)=>{
        global.SERVICE={DefaultPipelineService:{async start(pipeline){assert.equal(pipeline,'customPipeline');}}};
        registered.redirectToFileTypeProcess.call({LOG:{debug(){}}},{inputPath:{fileType:'xlsx'}},{},
            {nextSuccess:()=>resolve(true),error:(_r,_s,e)=>reject(e)});
    }),true);
});

test('remote policy keeps explicit empty extensions and refuses malformed limits before staging',()=>{
    runtime();
    const selected=policy=>({source:{},transport:{},config:{policy}});
    const none=remote.buildPolicy(selected({allowedExtensions:[],retries:0}));assert.deepEqual(none.allowedExtensions,[]);
    assert.equal(none.retries,0);assert.equal(none.requireChecksums,true);
    for(const patch of [{allowedExtensions:null},{allowedExtensions:'json'},{requireChecksums:'false'},{timeoutMs:2147483648}])
        assert.throws(()=>remote.buildPolicy(selected(patch)),{code:'ERR_IMP_00003'});
});

test('owner batch fallback and retry evidence honor explicit zero and the existing legacy spelling',()=>{
    const f=runtime({batchImport:{enabled:true},importGovernance:{retry:{maxAttempts:5}}});
    const staging=require('../src/service/process/file/defaultFileDataImportProcessService');
    const history=require('../src/service/history/defaultImportRunHistoryService');
    assert.deepEqual(staging.resolveBatchImportOptions(f.request),{enabled:true,size:defaults.batchImport.size});
    assert.throws(()=>staging.resolveBatchImportOptions({...f.request,fileData:{header:{options:{batchImport:{size:'3oops'}}}}}), {code:'ERR_IMP_00003'});
    const record={tenant:f.tenant};
    assert.equal(history.prepareRetryMetadata({...f.request,retry:{max:2}},record).maxAttempts,2);
    const retained=history.prepareRetryMetadata({...f.request,retry:{max:2},retryAttempt:3},{...record,retry:{maxAttempts:0,attempt:0}});
    assert.equal(retained.maxAttempts,0);assert.equal(retained.attempt,0);assert.equal(retained.retryable,false);
    assert.throws(()=>history.prepareRetryMetadata({...f.request,retry:{maxAttempts:'bad'}},record),{code:'ERR_IMP_00003'});
});

test('generated finalized JavaScript retains decoded text across CSV source encodings and dotted filenames', async t => {
    runtime({importDataConvertEncoding:'utf16le'});
    const workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'nodics-finalized-text-'));
    t.after(() => fs.rm(workspace, {recursive:true,force:true}));
    const before = global.NODICS;
    global.NODICS = { ...before, getNodicsHome:() => workspace };
    t.after(() => { global.NODICS = before; });
    const writer = { ...require('../../../dataCore/src/service/writer/defaultDataWriterService'), LOG:{debug(){}} };
    const data = { receipt: { label:'Café 東京' } };
    await writer.writeToFile({header:{name:'records'},finalData:data,
        outputPath:{dataPath:workspace,fileName:'catalog.rows.csv',version:'0_1'}});
    const filename = path.join(workspace,'catalog.rows_0_1.js');
    const emitted = await fs.readFile(filename, 'utf8');
    for (const tag of ['@generated', '@module generated/data/finalizedImportRecords', '@layer data', '@owner dataCore', '@description ', '@override '])
        assert(emitted.slice(0, emitted.indexOf('module.exports')).includes(tag), tag);

    assert.deepEqual(require(filename).models, data);
    delete require.cache[filename];
    assert.equal(require('../../csvImport/config/properties').data.importDataConvertEncoding,'utf8');
    assert.equal(Object.hasOwn(defaults,'importDataConvertEncoding'),false);
});

test('each registered file processor reports one completion and preserves downstream failure', async t => {
    const js = require('../../jsImport/src/service/init/defaultJsFileDataProcessService');
    const before = { SERVICE: global.SERVICE, CLASSES: global.CLASSES };
    t.after(() => Object.assign(global, before));
    global.CLASSES = { ...global.CLASSES, DataImportError: class extends Error {} };
    global.SERVICE = { DefaultPipelineService: { async start() {} } };
    for (const owner of [js, json, csv, excel]) {
        const observer = new Error('downstream refused completion');
        const service = { ...owner, LOG: { debug() {}, warn() {} }, handleFiles: async () => ({ selected: {} }) };
        const input = { files: [], header: { options: { dataHandler: 'selectedPipeline' } }, outputPath: {} };
        let successes = 0, failures = 0;
        await assert.rejects(service.processDataChunk(input, {}, {
            nextSuccess() { successes++; throw observer; },
            error() { failures++; },
        }), error => error === observer);
        assert.equal(successes, 1); assert.equal(failures, 0);
        service.handleFiles = async () => { throw new Error('format failed'); };
        await service.processDataChunk(input, {}, {
            nextSuccess() { successes++; }, error() { failures++; },
        });
        assert.equal(successes, 1); assert.equal(failures, 1);
    }
});

test('finalized file writer settles through its original pipeline callback once', async t => {
    const previous = Object.getOwnPropertyDescriptor(global, 'SERVICE');
    t.after(() => { if (previous) Object.defineProperty(global, 'SERVICE', previous); else delete global.SERVICE; });
    const owner = { ...require('../../../dataCore/src/service/proc/writer/defaultFileWriterProcessService'), LOG: { debug() {} } };
    const recorded = [], observer = new Error('downstream observer failed');
    global.SERVICE = { DefaultDataWriterService: { writeToFile: async () => true } };
    await assert.rejects(owner.writeIntoFile({ header: {}, finalData: {}, outputPath: {} }, {}, {
        nextSuccess() { recorded.push('success'); throw observer; },
        error() { recorded.push('error'); }
    }), error => error === observer);
    assert.deepEqual(recorded, ['success']);
});

test('system, local, content, Media and remote imports share the selected server workspace without touching retained files', async t => {
    const before = { CONFIG: global.CONFIG, NODICS: global.NODICS, CLASSES: global.CLASSES };
    const fixture = await fs.mkdtemp(path.join(os.tmpdir(), 'nodics-workspace-'));
    const server = path.join(fixture, 'server');
    await fs.mkdir(server);
    t.after(async () => {
        Object.assign(global, before);
        await fs.rm(fixture, { recursive: true, force: true });
    });
    const system = require('../src/utils/utils');
    const packs = require('../src/service/contentPack/defaultContentPackService');
    const media = require('../src/service/media/defaultMediaImportSourceStagingService');
    const data = { import: {} }, storage = {};
    global.CONFIG = { get: key => key === 'data' ? data : key === 'servers' ? { default: { storage } } : undefined };
    global.NODICS = { getServerPath: () => server };
    global.CLASSES = { DataImportError: class extends Error {
        constructor(code, message) { super(message); this.code = code; }
    } };
    assert.equal(path.dirname(system.createImportOutputRoot('init')), path.join(server, 'runtimeData/import/init'));
    assert.deepEqual(await fs.readdir(server), []);
    const retained = path.join(server, 'temp/media/data/export');
    await fs.mkdir(retained, { recursive: true });
    await fs.writeFile(path.join(retained, 'original.csv'), 'retained');
    storage.root = 'work/private';
    const root = path.join(server, 'work/private/import');
    for (const kind of ['init', 'core', 'sample', 'local'])
        assert.equal(path.dirname(system.createImportOutputRoot(kind)), path.join(root, kind));
    assert.equal(media.resolveRootPath({runId: 'upload'}), path.join(root, 'media/upload'));
    assert.equal(packs.createStagingRoot(undefined, 'pack'), await fs.realpath(path.join(root, 'content-packs/pack')));
    const remoteRun = await remote.allocateWorkspace({ importRun: { runId: 'transfer' } });
    assert.equal(path.dirname(remoteRun.paths.rootPath), path.join(root, 'remote'));
    storage.root = path.join(fixture, 'volume');
    assert.equal(path.dirname(system.createImportOutputRoot('local')), path.join(storage.root, 'import/local'));
    for (const directory of ['incoming', path.join(fixture, 'separate')]) {
        data.import.directory = directory;
        const base = path.resolve(storage.root, directory);
        assert.equal(path.dirname(system.createImportOutputRoot('local')), path.join(base, 'local'));
        assert.equal(media.resolveRootPath({runId: 'upload'}), path.join(base, 'media/upload'));
        assert.equal(packs.createStagingRoot(undefined, 'pack'), await fs.realpath(path.join(base, 'content-packs/pack')));
        const run = await remote.allocateWorkspace({ importRun: { runId: 'transfer' } });
        assert.equal(path.dirname(run.paths.rootPath), path.join(base, 'remote'));
    }
    delete data.import.directory;
    await fs.symlink(retained, path.join(server, 'redirect'), 'junction');
    for (const bad of ['..', '.', path.parse(server).root, 'redirect', path.join(server, 'redirect', 'child')]) {
        storage.root = bad;
        assert.throws(() => system.createImportOutputRoot('core'));
        assert.throws(() => media.resolveRootPath({runId: 'upload'}), {code: 'ERR_IMP_00008'});
        assert.throws(() => packs.createStagingRoot(undefined, 'pack'), {code: 'ERR_IMP_00003'});
        await assert.rejects(remote.allocateWorkspace({}), {code: 'ERR_IMP_00003'});
    }
    assert.deepEqual(await fs.readdir(retained), ['original.csv']);
    assert.equal(await fs.readFile(path.join(retained, 'original.csv'), 'utf8'), 'retained');
});
