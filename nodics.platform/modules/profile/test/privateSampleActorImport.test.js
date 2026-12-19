/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
/**
 * @module profile/test/privateSampleActorImport
 * @description Exercises private Sample first use, independent credentials, source admission, crash recovery and identity preservation.
 * @owner profile
 * @layer test
 * @override Keep generated writer acknowledgements, credential verification and privacy boundaries in coverage.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const bcrypt = require('bcryptjs');
const { randomBytes } = require('node:crypto');
const service = require('../src/service/identity/defaultProfileSampleActorService');
const prepare = require('../src/utils/prepareSampleActors');
const interceptor = require('../src/service/interceptors/defaultPasswordSaveInterceptorService');
const receiver = { project: 'partner', environment: 'demoLocal', server: 'people' }, tenant = 'business';
const employee = { code: 'ops', loginId: 'ops@example.invalid', principalType: 'human', name: { firstName: 'Example' }, active: true, userGroups: ['operators'] };
const customer = { code: 'buyer', loginId: 'buyer@example.invalid', principalType: 'customer', name: { firstName: 'Buyer' },
  active: true, userGroups: ['customerUserGroup'], ownerType: 'customer', ownerId: 'buyer@example.invalid' };

/** Uses the generated owner method contracts and enforces the two persisted uniqueness constraints. */
function harness(t) {
  const before = Object.fromEntries(['SERVICE', 'CONFIG', 'NODICS', 'CLASSES'].map(key => [key, global[key]]));
  t.after(() => Object.assign(global, before));
  const tables = { DefaultEmployeeService: [], DefaultCustomerService: [], DefaultPasswordService: [] };
  let interrupted = false, admitted = true, seq = 0;
  const find = (name, query) => tables[name].filter(row => query.$or ?
    query.$or.some(part => Object.entries(part).every(([key, v]) => row[key] === v)) :
    Object.entries(query).every(([key, v]) => row[key] === v));
  global.CLASSES = { NodicsError: Error };
  global.CONFIG = { get: key => key === 'encryptSaltLength' ? 10 : undefined };
  global.NODICS = { getModels: () => ({ PasswordModel: {} }), getEnvironmentName: () => receiver.project, getSelectedEnvironmentName: () => receiver.environment, getServerName: () => receiver.server };
  global.SERVICE = { DefaultDataReleaseService: { isOwnerSampleOperation: () => admitted },
    DefaultProfileService: { getProfileModuleName: () => 'profile' },
    DefaultDatabaseModelHandlerService: { inspectIndexes: async () => ({ versioned: false,
      indexes: ['loginId', 'sampleActorCode'].map(field => ({ unique: true, key: { [field]: 1 }, partialFilterExpression: { sampleFirstUse: true } })),
    }) },
    DefaultLoggerService: { runSensitiveOperation: (_request, execute) => execute() },
    DefaultPasswordSaveInterceptorService: { ...interceptor, ownershipRows: async (name, _tenant, query) => find(name, query) } };
  for (const [name, rows] of Object.entries(tables)) SERVICE[name] = {
    save: async ({ model, options }) => {
      assert.equal(options.insertOnly, true);
      const schemaName = { DefaultPasswordService: 'password', DefaultEmployeeService: 'employee', DefaultCustomerService: 'customer' }[name];
      const owner = SERVICE.DefaultPasswordSaveInterceptorService, req = { tenant, schemaModel: { schemaName }, model, options };
      if (schemaName === 'password') await owner.encryptPassword(req);
      else await owner.guardPrincipalCredential(req);
      if (name !== 'DefaultPasswordService' && interrupted) { interrupted = false; throw new Error('held write'); }
      if (rows.some(row => row.loginId === model.loginId || (name === 'DefaultPasswordService' && row.sampleActorCode === model.sampleActorCode)))
        throw new Error('duplicate key');
      const saved = { ...model, _id: String(++seq) };
      rows.push(saved);
      return { code: 'SUC_SAVE_00000', result: structuredClone(saved) };
    },
  };
  const run = (kind, ...models) => service.ensureActors({ tenant, authData: {}, models: structuredClone(models) }, kind);
  return { tables, run, interrupt: () => { interrupted = true; }, deny: () => { admitted = false; } };
}

test('private actor preparation produces a checked Node launch file and never overwrites credentials', async t => {
  const { tables, run, interrupt, deny } = harness(t);
  const parent = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'profile-private-actors-')));
  const output = path.join(parent, 'bundle');
  t.after(() => fs.rmSync(parent, { force: true, recursive: true }));
  const selected = [{ schema: 'employee', actor: employee }, { schema: 'customer', actor: customer }];
  const input = { selected, receiver, tenant, output, roots: [process.cwd()], cost: 10 };
  assert.deepEqual(await prepare.prepare(input), { actors: 2 });
  assert.equal(fs.statSync(output).mode & 0o777, 0o700);
  for (const f of ['handoff.json', 'launch.env']) assert.equal(fs.statSync(path.join(output, f)).mode & 0o777, 0o600);
  await assert.rejects(prepare.prepare(input));
  const handoff = JSON.parse(fs.readFileSync(path.join(output, 'handoff.json')));
  const envFile = path.join(output, 'launch.env');
  const variables = require('node:util').parseEnv(fs.readFileSync(envFile, 'utf8'));
  assert.equal(new Set(Object.values(handoff)).size, 2);
  const keys = selected.map(s => service.credentialSlot(receiver, tenant, s.schema, s.actor));
  const checkLaunch = execFileSync(process.execPath, ['--env-file=' + envFile, '-e',
    'process.stdout.write(String(process.argv.slice(1).every(k=>typeof process.env[k]==="string" && process.env[k].length===60)))', ...keys],
    { encoding: 'utf8' });
  assert.equal(checkLaunch, 'true');
  t.after(() => keys.forEach(key => { delete process.env[key]; }));
  await assert.rejects(run('employee', employee));
  process.env[keys[0]] = randomBytes(24).toString('hex');
  await assert.rejects(run('employee', employee));
  Object.assign(process.env, variables);
  process.env[keys[1]] = variables[keys[0]];
  await assert.rejects(run('employee', employee));
  process.env[keys[1]] = variables[keys[1]];
  assert.equal(tables.DefaultPasswordService.length, 0);
  const inspect = SERVICE.DefaultDatabaseModelHandlerService.inspectIndexes;
  SERVICE.DefaultDatabaseModelHandlerService.inspectIndexes = async () => ({ versioned: false, indexes: [] });
  await assert.rejects(run('employee', employee));
  assert.equal(tables.DefaultPasswordService.length, 0);
  SERVICE.DefaultDatabaseModelHandlerService.inspectIndexes = inspect;
  interrupt();
  await assert.rejects(run('employee', employee));
  assert.equal(tables.DefaultPasswordService.length, 1);
  process.env[keys[0]] = await bcrypt.hash(randomBytes(24).toString('hex'), 10);
  await assert.rejects(run('employee', employee));
  assert.equal(tables.DefaultEmployeeService.length, 0);
  process.env[keys[0]] = variables[keys[0]];
  assert.deepEqual(await service.ensureActors({ tenant, models: [employee] }, 'employee', true), { ready: true });
  assert.equal(tables.DefaultEmployeeService.length, 0);
  assert.deepEqual(await run('employee', employee), { result: [{ code: 'ops' }] });
  assert.deepEqual(await run('customer', customer), { result: [{ code: 'buyer' }] });
  for (const row of tables.DefaultPasswordService) {
    assert.equal(await bcrypt.compare(handoff[row.loginId], row.password), true);
    assert.deepEqual(row.password, variables[keys[selected.findIndex(({ actor }) => actor.loginId === row.loginId)]]);
  }
  keys.forEach(key => { delete process.env[key]; });
  const person = tables.DefaultEmployeeService[0];
  person.active = false; person.userGroups = ['changed'];
  const baseline = structuredClone(tables);
  await run('employee', employee); await run('customer', customer);
  assert.deepEqual(tables, baseline);
  const credential = tables.DefaultPasswordService.find(row => row._id === person.password);
  const retainedVerifier = credential.password;
  credential.password = 'damaged';
  await assert.rejects(run('employee', employee));
  credential.password = retainedVerifier;
  delete person.password;
  await assert.rejects(run('employee', employee));
  deny();
  await assert.rejects(run('customer', customer));
});

test('a changed initial role cannot produce a successful owner receipt', async t => {
  const { run, tables } = harness(t);
  const slot = service.credentialSlot(receiver, tenant, 'employee', employee);
  process.env[slot] = await bcrypt.hash(randomBytes(24).toString('hex'), 10);
  t.after(() => { delete process.env[slot]; });
  const insert = SERVICE.DefaultEmployeeService.save;
  SERVICE.DefaultEmployeeService.save = async request => {
    const saved = await insert(request);
    tables.DefaultEmployeeService[0].userGroups = ['unexpected-role'];
    return saved;
  };
  await assert.rejects(run('employee', employee));
});

for (const collision of ['loginId', 'code']) test('concurrent actor imports preserve the single owner of ' + collision, async t => {
  const { tables, run } = harness(t);
  const buyer = collision === 'code' ? { ...customer, code: employee.code } : { ...customer, loginId: employee.loginId, ownerId: employee.loginId };
  for (const [kind, actor] of [['employee', employee], ['customer', buyer]]) {
    const slot = service.credentialSlot(receiver, tenant, kind, actor);
    process.env[slot] = await bcrypt.hash(randomBytes(24).toString('hex'), 10);
    t.after(() => { delete process.env[slot]; });
  }
  const results = await Promise.allSettled([run('employee', employee), run('customer', buyer)]);
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
  assert.equal(tables.DefaultPasswordService.length, 1);
  assert.equal(tables.DefaultEmployeeService.length + tables.DefaultCustomerService.length, 1);

});

test('private preparation reads the same exact declared files as owner preflight and rejects a changed manifest', t => {
  const previous = { SERVICE: global.SERVICE, CONFIG: global.CONFIG };
  t.after(() => Object.assign(global, previous));
  const release = { releaseCode: 'example:staff', moduleName: 'example', sectionCode: 'staff', version: '0.0.0',
    checksum: 'a'.repeat(64), declaredFiles: ['sample-v001/team/records/staffData.js'], dataType: 'sample',
    lifecycle: 'REFERENCE', destinationRole: 'PLATFORM', selectionPolicy: 'EXPLICIT' };
  const target = { moduleName: 'profile', schemaName: 'employee', operation: 'ensurePrivateSampleActors', dataFilePrefix: 'staffData' };
  const importer = require('../../../../nodics.foundation/modules/nData/nImport/import/src/service/release/defaultDataReleaseService');
  const root = path.resolve(__dirname, '..');
  const api = { ...importer, discoverReleases: () => [release], discoverManifestRelease: () => release,
    isDestinationCompatible: () => true, releaseDestinationTargets: () => [target], ownerSampleOperation: () => true,
    releaseSourceOwner: () => ({path:root}), requireReleaseFile(file) {
      assert.equal(file, path.join(root, 'data', release.declaredFiles[0]));
      return {record0:employee};
    } };
  global.SERVICE = { DefaultDataReleaseService:api };
  global.CONFIG = {get: () => ({code:'PLATFORM'})};
  assert.deepEqual(prepare.selections([release.releaseCode]), [{schema:'employee', actor:employee}]);
  api.discoverManifestRelease = () => ({...release,checksum:'b'.repeat(64)});
  assert.throws(() => prepare.selections([release.releaseCode]), /stable actor section/);
});
