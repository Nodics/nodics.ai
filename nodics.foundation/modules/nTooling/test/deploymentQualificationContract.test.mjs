/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/test/deploymentQualificationContract.test
 * @description Verifies how the tooling classifies local, external and production deployment qualification evidence.
 * @layer test
 * @owner nTooling
 * @override Add project-specific cases in the contributing module’s test suite.
 */
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const qualificationService = await import('../src/service/project/defaultDeploymentQualificationService.mjs');
const {
  createQualificationPlan,
  createReport,
  executeLocalPlan,
  resolveSourceCommits,
  sanitizeStep,
} = qualificationService;

const localRoot = fs.mkdtempSync(path.join((await import('node:os')).tmpdir(), 'nodics-project-qualification-'));
try {
  fs.writeFileSync(path.join(localRoot,'package.json'), JSON.stringify({name:'qualificationProject',nodics:{kind:'application'}}));
  for (const [name, deploymentClass] of [['developerDesk','LOCAL'],['dangerouslyNamedLocal','PRODUCTION']]) {
    const folder = path.join(localRoot,'envs',name);
    fs.mkdirSync(path.join(folder,'config'),{recursive:true});
    fs.writeFileSync(path.join(folder,'package.json'),JSON.stringify({name,nodics:{kind:'group',runtimeModule:true,deploymentClass}}));
    fs.writeFileSync(path.join(folder,'config','properties.js'),'module.exports = {};');
  }
  assert.equal(qualificationService.resolveLocalEnvironment(localRoot,'developerDesk'),'developerDesk');
  assert.throws(()=>qualificationService.resolveLocalEnvironment(localRoot,'dangerouslyNamedLocal'),/requires a Local deployment/);
} finally { fs.rmSync(localRoot,{recursive:true,force:true}); }

const workspace = { framework: '/framework', project: '/project', axis: '/axis', nexus: '/nexus', agora: '/agora' };
const plan = createQualificationPlan({ workspace });
assert.deepStrictEqual(plan.local.map((step) => step.id), [
  'publishing-capacity-baseline',
  'publishing-sustained-reliability',
  'automated-security-boundary',
  'framework-release',
  'project-retained-acceptance',
  'redis-cache-live',
  'redis-backoffice-registry-live',
]);
assert(!plan.local.some((step) => step.destructive), 'Default qualification must be non-destructive');
assert.strictEqual(plan.external.length, 9, 'Every production-only evidence class must remain explicit');
assert(plan.external.every((gate) => gate.state === 'NOT_EXECUTED'), 'External gates must never be inferred from local evidence');

const freshPlan = createQualificationPlan({ workspace, includeFresh: true });
const fresh = freshPlan.local.find((step) => step.id === 'project-fresh-acceptance');
assert(fresh && fresh.destructive === true, 'Fresh acceptance must be explicitly marked destructive');

for (const [entry, name] of [[plan.local.find(step => step.id === 'project-retained-acceptance'), 'acceptance:local'],
  [fresh, 'acceptance:local:fresh']]) {
  assert.equal(entry.command, process.execPath);
  assert.equal(entry.cwd, workspace.project);
  assert.deepEqual(entry.args, [path.join(workspace.framework, 'nodics.foundation/modules/nTooling/bin/nodics-project.js'),
    'project:run', name, '--execute', '--approve-publications']);
}

const sanitized = sanitizeStep(plan.local.find((step) => step.id === 'redis-cache-live'));
assert(!Object.hasOwn(sanitized, 'environment'), 'Reports must not include environment variables or provider URLs');

let callCount = 0;
const spawnOptions = [];
const results = executeLocalPlan({ local: plan.local.slice(0, 2) }, {
  spawn: (_command, _args, options) => {
    spawnOptions.push(options);
    return { status: callCount++ === 0 ? 0 : 2 };
  },
  now: (() => {
    let tick = 0;
    return () => new Date(1_000 + tick++ * 10);
  })(),
});
assert.strictEqual(results[0].state, 'PASSED');
assert.strictEqual(results[1].state, 'FAILED');
assert.strictEqual(results[1].failureCode, 'COMMAND_FAILED');
assert.deepStrictEqual(spawnOptions[0].stdio, ['ignore', 'inherit', 'inherit'],
  'Qualification children must remain non-interactive even when the parent has a terminal');

const report = createReport(plan, results, { now: () => new Date(2_000), environmentName: 'qualification' });
assert.strictEqual(report.productionApproved, false, 'Tooling must not self-approve production');
assert.strictEqual(report.summary.passed, 1);
assert.strictEqual(report.summary.failed, 1);
assert.strictEqual(report.summary.externalPending, 9);
assert.match(report.integrity.digest, /^[a-f0-9]{64}$/);
const commits = resolveSourceCommits({ framework: '/framework' }, () => ({ status: 0, stdout: 'abc123\n' }));
assert.deepStrictEqual(commits, { framework: 'abc123' });

console.log('Deployment qualification contract validated');

assert(plan.local.slice(0, 3).every(step => step.command === process.execPath && step.args[0].startsWith('/framework/')), 'Mandatory framework gates must not delegate to customer npm aliases');

const { recoveryComparison, qualificationSources } = await import('../src/service/project/defaultProjectQualificationEvidenceService.mjs');
const original = qualificationSources({ framework: '/framework', project: '/project' }, (_, args) =>
  ({ status: 0, stdout: args[0] === 'status' ? '' : 'a'.repeat(40) }));
const pair = ['project-fresh-acceptance', 'project-retained-acceptance'].map(id => ({ id, state: 'PASSED', exitCode: 0 }));
const compare = (after, steps = pair) => recoveryComparison(original, after, steps, 'qa');
assert.equal(compare(original).comparable, true);
assert.equal(compare(original).browserAcceptance, 'SEPARATE');
assert.equal(compare({ ...original, clean: false }).comparable, false);
assert.equal(compare({ clean: true, commits: { ...original.commits, project: 'b'.repeat(40) } }).comparable, false);
assert.equal(compare(original, pair.slice(1)).comparable, false);
assert.equal(compare(original, [...pair, pair[0]]).comparable, false);
assert.equal(compare(original, [pair[0], { ...pair[1], exitCode: 1 }]).comparable, false);
