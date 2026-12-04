/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTest/test/liveTestRunnerServiceLoad
 * @description Verifies guarded live-test runner services remain safe to load during normal runtime service discovery.
 * @layer test
 * @owner nTest
 * @override Projects may extend runner behavior without introducing module-load side effects.
 */
const assert = require('assert');

const crudRunner = require('../src/service/tooling/defaultGeneratedCrudLiveTestRunnerService');
const accessPolicyRunner = require('../src/service/tooling/defaultGeneratedAccessPolicyLiveTestRunnerService');

// @nodics-capability-behavior @nodics-area testing
[crudRunner, accessPolicyRunner].forEach(runner => {
    assert.strictEqual(typeof runner.run, 'function');
    assert.strictEqual(typeof runner.runCli, 'function');
    assert.strictEqual(typeof runner.getArgValue, 'function');
});

const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-guarded-suite-'));
const args = process.argv.slice();
(async () => {
    try {
        for (const server of ['selected', 'peer']) {
            const target = path.join(root, server, 'test', 'gen', 'crud', 'owner');
            fs.mkdirSync(target, { recursive: true });
            fs.writeFileSync(path.join(target, 'case.test.js'), 'module.exports = {moduleName:"owner",schemaName:' + JSON.stringify(server) + '};');
        }
        process.argv.push('--root=' + path.join(root, 'selected', 'test', 'gen'));
        const seen = [];
        await crudRunner.run.call({ ...crudRunner, runSpec: async spec => seen.push(spec.schemaName) });
        assert.deepStrictEqual(seen, ['selected']);
        assert.deepStrictEqual(accessPolicyRunner.collectSpecs().map(spec => spec.schemaName), ['selected']);
    } finally {
        process.argv.splice(0, process.argv.length, ...args);
        fs.rmSync(root, { recursive: true, force: true });
    }
    console.log('Live generated test runner service loading and receiver selection validated');
})().catch(error => { console.error(error); process.exitCode = 1; });
