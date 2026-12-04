/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module import/test/importFileArchivalLifecycle
 * @description Verifies finalized import processing does not complete before
 * processed files reach their governed success location.
 * @layer test
 * @owner import
 * @override Later import processors must preserve completion-after-archival.
 */

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const serviceDefinition = require(
    '../src/service/process/init/defaultDataImportProcessService'
);

(async function () {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-import-archive-'));
    const filePath = path.join(workspace, 'record_processing.js');
    fs.writeFileSync(filePath, 'module.exports = [{ code: "record" }];\n');

    let releaseMove;
    let moveStarted = false;
    let settled = false;
    global.NODICS = {
        /** Returns the isolated test workspace. */
        getNodicsHome: function () {
            return workspace;
        }
    };
    global.CLASSES = {
        NodicsError: Error
    };
    global.SERVICE = {
        DefaultPipelineService: {
            /** Simulates successful import-pipeline execution. */
            start: function () {
                return Promise.resolve(true);
            }
        },
        DefaultFileHandlerService: {
            /** Holds file movement until the test explicitly releases it. */
            moveFile: function () {
                moveStarted = true;
                return new Promise(resolve => {
                    releaseMove = resolve;
                });
            }
        },
        DefaultImportUtilityService: {
            /** Reports that no additional import work remains. */
            isImportPending: function () {
                return false;
            }
        }
    };

    const service = Object.assign({
        LOG: {
            /** Discards debug output during the focused contract test. */
            debug: function () {},
            /** Discards error output during the focused contract test. */
            error: function () {}
        }
    }, serviceDefinition);
    const request = {
        tenant: 'default',
        dataFiles: {
            record: {
                file: filePath,
                name: 'record',
                processed: [],
                done: false
            }
        },
        inputPath: {
            successPath: path.join(workspace, 'success')
        }
    };
    const promise = service.processFiles(request, {}, {
        phase: 0,
        phaseLimit: 1,
        pendingFiles: ['record']
    }).then(result => {
        settled = true;
        return result;
    });

    await new Promise(resolve => setImmediate(resolve));
    assert.strictEqual(moveStarted, true);
    assert.strictEqual(settled, false);
    releaseMove(true);
    assert.strictEqual(await promise, true);
    assert.strictEqual(settled, true);
    const initializer = require('../src/service/defaultDataImportInitializerService');
    const finalizer = require('../../../dataCore/src/service/proc/finalizer/defaultDataFinalizerService');
    const log = { debug() {}, error() {} };
    class ImportError extends Error { constructor(code, message) { super(message); this.code = code; } }
    Object.assign(CLASSES, { DataError: ImportError, DataImportError: ImportError });
    const calls = [];
    SERVICE.DefaultPipelineService.handleSucessEnd = () => calls.push('success');
    SERVICE.DefaultPipelineService.handleErrorEnd = (req, res) => calls.push(res.error);
    const headerData = { first: { options: { fileName: 'same', filePath } }, last: { options: { fileName: 'same', filePath } } };
    const envelope = { inputPath: { importType: 'media', successPath: workspace, errorPath: workspace },
        outputPath: {}, files: [filePath], data: { headers: headerData } };
    const denied = new Error('original input error');
    for (const [invoke, expected] of [
        [() => finalizer.handleSucessEnd(envelope, {}, {}), 'success'],
        [() => finalizer.handleErrorEnd.call({ LOG: log }, envelope, { error: denied }, {}), denied],
        [() => initializer.processHeaders.call({ LOG: log }, envelope, {}, { pendingHeaders: ['first','last'] }).then(() => calls.push('headers')), 'headers'],
        [() => serviceDefinition.handleErrorEnd.call({ LOG: log }, { inputPath: envelope.inputPath, dataFiles: { row: { file: filePath } } }, { error: denied }, {}), denied],
    ]) {
        calls.length = 0;
        let resume;
        SERVICE.DefaultFileHandlerService.moveFile = () => new Promise(resolve => { assert.equal(resume, undefined); resume = resolve; });
        const pending = invoke();
        await new Promise(resolve => setImmediate(resolve));
        assert.equal(typeof resume, 'function');
        assert.deepEqual(calls, []);
        resume(true);
        await pending;
        assert.deepEqual(calls, [expected]);
    }
    calls.length = 0;
    SERVICE.DefaultFileHandlerService.moveFile = async () => { throw new Error('private filename'); };
    await finalizer.handleSucessEnd(envelope, {}, {});
    assert.equal(calls.length, 1);
    assert.equal(calls[0].code, 'ERR_DATA_00003');
    assert.doesNotMatch(calls[0].message, /private filename/);
    await finalizer.handleErrorEnd.call({ LOG: log }, envelope, { error: denied }, {});
    assert.strictEqual(calls.at(-1), denied);
    fs.rmSync(workspace, { recursive: true, force: true });
    console.log('Import file archival lifecycle contract validated');
})().catch(error => {
    console.error(error);
    process.exit(1);
});
