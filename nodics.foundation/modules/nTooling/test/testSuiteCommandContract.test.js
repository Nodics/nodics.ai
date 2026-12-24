/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/test/testSuiteCommandContract
 * @description Verifies package-script normalization through the configurable nTooling test suite command contract.
 * @layer test
 * @owner nTooling
 * @override Project tooling modules may add suite command scenarios without weakening configured-suite ownership.
 */
const assert = require('assert');
const path = require('path');

const testSuiteCommandService = require('../src/service/command/defaultTestSuiteCommandService');

assert.strictEqual(testSuiteCommandService.resolveSuiteName(['--suite=basic']), 'basic',
    'The suite command must accept explicit --suite=<name> arguments');
assert.strictEqual(testSuiteCommandService.resolveSuiteName(['workflow']), 'workflow',
    'The suite command must accept a positional suite name');
assert.strictEqual(testSuiteCommandService.resolveSuiteName(['--home=/tmp/project', '--suite=profile']), 'profile',
    'The suite command must ignore command context options while resolving suite names');

const configuredSuites = testSuiteCommandService.getSuites();
assert(Array.isArray(configuredSuites.basic), 'The basic suite must be configured in nTooling properties');
assert(configuredSuites.basic.some(step => step.suite === 'config'),
    'The basic suite must compose lower-level configured suites instead of duplicating long script chains');
assert(configuredSuites.full.some(step => step.suite === 'basic'),
    'The full suite must compose the current framework basic suite from the suite registry');
assert(configuredSuites.tooling.some(step => step.node === 'nodics.foundation/modules/nTooling/test/testSuiteCommandContract.test.js'),
    'The tooling suite must guard the suite command contract');

const originalSpawn = testSuiteCommandService.spawn;
const spawned = [];
testSuiteCommandService.spawn = function (context, command, args) {
    spawned.push({
        cwd: context.home,
        command: command,
        args: args
    });
};

try {
    const context = {
        frameworkHome: path.resolve(__dirname, '../../../..'),
        home: path.resolve(__dirname, '../../../..')
    };
    testSuiteCommandService.runSuite(context, {
        composed: [
            { suite: 'leaf' },
            { npm: 'test:sample', args: ['--', '--fast'] },
            { node: 'nodics.foundation/modules/nTooling/test/sample.test.js', args: ['--dry-run'] },
            { tool: ['quality:docs'], args: ['--limit=1'] }
        ],
        leaf: [
            { npm: 'check:syntax' }
        ]
    }, 'composed', []);

    assert.deepStrictEqual(spawned[0].args, ['run', 'check:syntax'],
        'Nested suite steps must execute before following steps');
    assert.deepStrictEqual(spawned[1].args, ['run', 'test:sample', '--', '--fast'],
        'NPM suite steps must preserve configured arguments');
    assert.strictEqual(spawned[2].command, process.execPath,
        'Node suite steps must run through the current Node executable');
    assert(spawned[2].args[0].endsWith('nodics.foundation/modules/nTooling/test/sample.test.js'),
        'Node suite steps must resolve project-relative paths');
    assert.deepStrictEqual(spawned[3].args.slice(-2), ['quality:docs', '--limit=1'],
        'Tool suite steps must delegate to the governed Nodics tooling CLI');

    assert.throws(() => {
        testSuiteCommandService.runSuite(context, {
            loop: [{ suite: 'loop' }]
        }, 'loop', []);
    }, /Circular Nodics test suite reference/,
    'Circular suite references must fail with a clear governance error');

    assert.throws(() => {
        testSuiteCommandService.runStep(context, {}, { unknown: true }, []);
    }, /Invalid test suite step/,
    'Invalid suite steps must fail before spawning external commands');
} finally {
    testSuiteCommandService.spawn = originalSpawn;
}

// Exercise the suite dispatcher with file-only selections. Never execute the fixture.
const fs = require('node:fs');
require('node:test')('project suites run only validated files in the authored order', async () => {
    const temporary = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'nodics-offline-suite-'));
    try {
        const root = fs.realpathSync(temporary);
        const choices = path.join(root, 'test', 'suites.json');
        const regular = 'test/owner.test.js';
        fs.mkdirSync(path.dirname(choices));
        fs.writeFileSync(path.join(root, regular), 'throw new Error("discovery cannot execute project tests");');
        fs.symlinkSync(path.join(root, regular), path.join(root, 'test/linked.test.js'));
        fs.writeFileSync(choices, JSON.stringify({
            cyclic: [{ suite: 'cyclic' }], unsafe: [{ tool: 'release:check' }], injected: [{ tool: 'docs:check', args: ['--execute'] }],
            repeated: [{ suite: 'valid' }, { node: regular }], invalid: [{ node: regular }, { npm: 'test' }],
            plan: [{ tool: 'docs:check', environment: 'demo' }, { suite: 'valid', concurrency: 2 }],
            valid: [regular], duplicate: [regular, regular], empty: [], option: ['--watch'],
            escape: ['test/../owner.test.js'], linked: ['test/linked.test.js'], outside: ['src/owner.test.js']
        }));
        for (const name of ['missing', 'duplicate', 'empty', 'option', 'escape', 'linked', 'outside']) {
            assert.throws(() => testSuiteCommandService.projectTestFiles(root, name));
        }
        const calls = [];
        const runner = { ...testSuiteCommandService, spawn(context, command, args) {
            calls.push({ command, args });
        } };
        await runner.run({ home: root, args: ['--suite=project:valid', '--test-concurrency=2'] });
        assert.deepEqual(calls, [{ command: process.execPath, args: ['--test', '--test-concurrency=2', regular] }]);
        await assert.rejects(runner.run({ home: root, args: ['--suite=project:valid', '--test-concurrency=0'] }),
            /Invalid project test concurrency/);
        for (const name of ['cyclic', 'unsafe', 'injected', 'repeated', 'invalid'])
            await assert.rejects(runner.run({ home: root, args: ['--suite=project:' + name] }));
        assert.equal(calls.length, 1);
        const context = { home: root, frameworkHome: root, args: ['--suite=project:plan'] };
        await runner.run(context);
        assert.deepEqual(calls[1].args.slice(1), ['project:run', 'docs:check', '--environment=demo', '--home=' + root]);
        assert.deepEqual(calls[2], calls[0]);
        const fail = { ...runner, spawn() { throw new Error('check failed'); } };
        await assert.rejects(fail.run(context), /check failed/);
    } finally {
        fs.rmSync(temporary, { recursive: true, force: true });
    }
});
console.log('nTooling test suite command contract validated');
