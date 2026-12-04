/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTest/test/testSuiteReporter
 * @description Verifies Nodics test-output metric parsing and structured report construction.
 * @layer test
 * @owner nTest
 * @override New test output formats should add parser scenarios while preserving existing report fields.
 */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-test-reporter-'));

/**
 * Writes a synthetic project module file used by the reporter contract.
 *
 * @param {string} relativePath relative path under the fixture root.
 * @param {string} content file content.
 */
function writeFixture(relativePath, content) {
    const filePath = path.join(fixtureRoot, relativePath);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content);
}

writeFixture('env.js', `
module.exports = {
    defaultOptions: {
        defaultEnvironment: 'localEnvironment',
        defaultServer: 'platformServer'
    }
};
`);
writeFixture('envs/localEnvironment/package.json', JSON.stringify({
    name: 'localEnvironment',
    nodics: {
        kind: 'group'
    }
}, null, 2));
writeFixture('envs/localEnvironment/platformServer/package.json', JSON.stringify({
    name: 'platformServer',
    nodics: {
        kind: 'server'
    }
}, null, 2));

process.env.NODICS_HOME = fixtureRoot;

const { parseOutput, createReport, parseArgs, resolveServerReportDir } = require('../src/service/tooling/defaultTestSuiteReportRunnerService');

['temp', 'tmp'].forEach(directoryName => {
    assert.strictEqual(
        fs.existsSync(path.join(process.cwd(), directoryName)),
        false,
        'Repository root `' + directoryName + '` must not own generated test reports or runtime output'
    );
});

let serverReportDir = resolveServerReportDir('platformServer');
assert.strictEqual(serverReportDir, path.join(
    fixtureRoot,
    'envs/localEnvironment/platformServer/generated/test-reports'
));
assert.strictEqual(resolveServerReportDir('platformServer', 'localEnvironment'), path.join(
    fixtureRoot,
    'envs/localEnvironment/platformServer/generated/test-reports'
));
let parsedArgs = parseArgs(['--server=platformServer', '--', 'npm', 'test']);
assert.strictEqual(parsedArgs.environmentName, 'localEnvironment');
assert.strictEqual(parsedArgs.serverName, 'platformServer');
assert.strictEqual(parsedArgs.reportDir, serverReportDir);
assert.throws(() => parseArgs([
    '--server=platformServer',
    '--report-dir=temp/test-reports',
    '--',
    'npm',
    'test'
]), /must be written under the selected server module/);

// @nodics-capability-behavior @nodics-area testing
let output = [
    '> nodics@0.0.1 test:topology',
    '',
    'Running nodics.platform/modules/profile/test/profileRouteContract.test.js',
    'Route contract tests passed: 7',
    'Capability behavior tests passed for area profile: 3',
    'Generated tests passed: 149',
    'Runtime topology smoke passed',
    'Mode: all',
    'Consolidated: monoServer:3000',
    'Consolidated communication: http://127.0.0.1:3000/nodics/profile/v0/ping?help -> 200',
    'Modular: profileServer:3000, nemsServer:3020',
    'Communication: http://127.0.0.1:3020/nodics/nems/v0/ping?help -> 200'
].join('\n');

let parsed = parseOutput(output);
assert.strictEqual(parsed.summary.suiteCount, 1);
assert.strictEqual(parsed.summary.testCount, 162);
assert.strictEqual(parsed.summary.passedCount, 162);
assert(parsed.modules.includes('profile'));
assert(parsed.modules.includes('nems'));
assert(parsed.modules.includes('generated'));
assert.strictEqual(parsed.topology.mode, 'all');
assert.deepStrictEqual(parsed.topology.consolidated, ['monoServer:3000']);
assert.deepStrictEqual(parsed.topology.modular, ['profileServer:3000', 'nemsServer:3020']);
assert.strictEqual(parsed.topology.communication.length, 2);

let importParsed = parseOutput([
    '> nodics@0.0.1 test:import',
    '> nodics@0.0.1 test:import-validation',
    '> nodics@0.0.1 test:import-run-summary'
].join('\n'));

assert.strictEqual(importParsed.summary.suiteCount, 3);
assert.strictEqual(importParsed.summary.testCount, 3);
assert.strictEqual(importParsed.summary.passedCount, 3);
assert(importParsed.modules.includes('import'));

let importReport = createReport({
    suiteName: 'import',
    command: ['npm', 'run', 'test:import'],
    output: [
        '> nodics@0.0.1 test:import',
        '> nodics@0.0.1 test:import-validation',
        '> nodics@0.0.1 test:import-run-summary'
    ].join('\n'),
    exitCode: 0,
    startedAt: new Date('2026-06-16T00:00:00.000Z'),
    endedAt: new Date('2026-06-16T00:00:01.000Z'),
    env: {}
});

assert.deepStrictEqual(importReport.modules, ['import']);
assert(importReport.tests.every(test => test.moduleName === 'import'));

const counters = ['tests 5', 'suites 1', 'pass 1', 'fail 1', 'cancelled 1', 'skipped 1', 'todo 1', 'duration_ms 12.2'];
const mixed = ['> nodics.ai@0.0.0 test:basic', 'Running module/test/failed.test.js',
    ...counters.map(line => 'ℹ ' + line), ...counters.map(line => '# ' + line), '# tests 9000'].join('\n');
const measured = parseOutput(mixed, { completed: false }).summary;
assert.deepEqual(measured, { suiteCount: 1, testCount: 10, passedCount: 2, failedCount: 2, skippedCount: 2,
    cancelledCount: 2, todoCount: 2, countSource: 'node:test' });
assert.equal(parseOutput('# tests 5\n# pass 5').summary.testCount, 0, 'incomplete summaries have no observed outcomes');

const failedRun = parseOutput('> nodics.ai@0.0.0 test:basic\nRunning example/test/owner.test.js', { completed: false });
assert.strictEqual(failedRun.summary.suiteCount, 1);
assert.strictEqual(failedRun.summary.passedCount, 0);
const { spawnSync } = require('node:child_process');
const reporterPath = require.resolve('../src/service/tooling/defaultTestSuiteReportRunnerService');
const interrupted = spawnSync(process.execPath, [reporterPath, '--suite=interrupted', '--', process.execPath,
    '-e', "process.kill(process.pid, 'SIGTERM')"], { encoding: 'utf8' });
assert(interrupted.status > 0, 'an interrupted child must fail the reporter');
const [reportFile] = fs.readdirSync(serverReportDir).filter(name => name.startsWith('interrupted-'));
const interruptedReport = JSON.parse(fs.readFileSync(path.join(serverReportDir, reportFile), 'utf8'));
assert.strictEqual(interruptedReport.status, 'FAILED');
assert.strictEqual(interruptedReport.exitCode, interrupted.status);

let report = createReport({
    suiteName: 'basic',
    command: ['npm', 'run', 'test:basic'],
    output: output,
    exitCode: 0,
    startedAt: new Date('2026-06-16T00:00:00.000Z'),
    endedAt: new Date('2026-06-16T00:00:05.000Z'),
    env: {
        SERVER: 'monoServer',
        NODE: '/opt/homebrew/bin/node',
        NODICS_NODE: 'monoNode0',
        NODICS_TEST_TENANT: 'nodicsTest'
    }
});

assert.strictEqual(report.status, 'PASSED');
assert.strictEqual(report.durationMs, 5000);
assert.strictEqual(report.environment.server, 'monoServer');
assert.strictEqual(report.environment.node, 'monoNode0');
assert.strictEqual(report.environment.tenant, 'nodicsTest');

// A managed application's selector and environment follow the same resolver as startup.
writeFixture('package.json', JSON.stringify({ name: 'example.reports', nodics: { kind: 'application' } }));
writeFixture('envs/reportsLocal/workerServer/package.json', JSON.stringify({
    name: 'workerServer', nodics: { kind: 'server', runtimeModuleRoots: [] }
}));
const managed = parseArgs(['--server=platform', '--environment=localEnvironment', '--', 'node']);
assert.strictEqual(managed.serverName, 'platformServer');
assert.strictEqual(managed.reportDir, serverReportDir);
const generated = require('../src/service/tooling/defaultGeneratedTestRunnerService');
const selectedRoot = generated.resolveTestRoot([], { NODICS_HOME: fixtureRoot, SERVER: 'worker', E: 'reportsLocal' });
assert.strictEqual(selectedRoot, path.join(fixtureRoot, 'envs/reportsLocal/workerServer/test/gen'));

fs.rmSync(fixtureRoot, { recursive: true, force: true });
console.log('Test suite reporter validated');
