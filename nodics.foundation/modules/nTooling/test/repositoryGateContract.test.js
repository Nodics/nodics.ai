/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/test/RepositoryGateContract
 * @description Verifies exact outgoing commit, CI parity, hook safety and GitHub promotion refusal.
 * @owner nTooling
 * @layer test
 * @override Exercise any added workflow grammar with both accepted and refused fixtures.
 */
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const gate = require('../src/service/command/defaultRepositoryGateService');
const sha = 'a'.repeat(40);
const other = 'b'.repeat(40);
const zero = '0'.repeat(40);
const update = (ref, id = sha) => 'refs/heads/topic ' + id + ' refs/heads/' + ref + ' ' + other + '\n';

test('the outgoing Git object is checked once even when HEAD is different', async () => {
    const calls = [];
    const owner = { ...gate, run: () => sha, check: async (...args) => calls.push(args) };
    await owner.prePush('origin', update('feature') + update('development'));
    assert.deepEqual(calls, [[sha, false, 'origin']]);
    await owner.prePush('origin', update('master'));
    assert.deepEqual(calls[1], [sha, true, 'origin']);
    await assert.rejects(owner.prePush('origin', update('master') + update('development')), /separately/);
    for (const ref of ['master', 'development']) {
        await assert.rejects(owner.prePush('origin', update(ref, zero)), /deletion/);
    }
    await assert.rejects(owner.prePush('origin', 'invalid'), /Invalid/);
    await assert.rejects(gate.prePush.call({ ...owner, check: async () => { throw Error('red'); } }, 'origin', update('development')), /red/);
});

test('promotion rejects missing, stale, skipped, failed and unrelated GitHub evidence', async () => {
    const file = 'verification.yml';
    const green = { id: 1, run_attempt: 1, head_sha: sha, head_branch: 'development', event: 'push',
        path: '.github/workflows/' + file, status: 'completed', conclusion: 'success' };
    assert.equal(gate.approved([green], sha, file), true);
    for (const bad of [{ event: 'pull_request' }, { head_sha: other }, { head_branch: 'master' },
        { path: 'different' }, { conclusion: 'skipped' }, { status: 'queued' }, { conclusion: 'failure' }]) {
        assert.equal(gate.approved([{ ...green, ...bad }], sha, file), false);
    }
    assert.equal(gate.approved([], sha, file), false);
    assert.equal(gate.approved([green, { ...green, id: 2, status: 'in_progress' }], sha, file), false);
    assert.equal(gate.approved([{ ...green, run_attempt: 2, conclusion: 'failure' }, green], sha, file), false);
    await assert.rejects(gate.promote('file:///tmp/other', sha, file), /destination/);
});

test('Framework pre-push selects the governed executed full gate and refuses partial plans', () => {
    const root = path.resolve(__dirname, '../../../..');
    const { job } = gate.workflow(root);
    const labels = gate.commands(root, job).map(step => step.args.join(' '));
    assert(labels.includes('npm ci'));
    assert(labels.includes('npm run release:check -- --execute --full'));
    assert.throws(() => gate.commands(root, { steps: [{ run: 'npm ci' }, { run: 'npm test' }] }), /audit/);
    assert.throws(() => gate.commands(root, { steps: [{ run: 'npm ci && true' }] }), /Unrecognized/);
    assert.throws(() => gate.commands(root, { steps: [{ run: 'npm ci' }, { run: 'npm audit --omit=dev' }] }), /tests/);
});

test('install is idempotent and refuses to overwrite an unrelated hook', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-hook-test-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    gate.run(root, ['git', 'init', '--quiet']);
    const args = ['--repository=' + root];
    assert.equal(gate.install(args), true);
    assert.equal(gate.install(args), true);
    const hook = path.join(root, '.git/hooks/pre-push');
    for (const type of ['module', 'commonjs']) {
        fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ type }));
        gate.run(root, [process.execPath, hook, 'origin', 'unused']);
    }
    fs.writeFileSync(hook, 'custom');
    assert.throws(() => gate.install(args), /preserved/);
    assert.equal(fs.readFileSync(hook, 'utf8'), 'custom');
});
