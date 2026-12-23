/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module nTooling/test/configurationOwnershipRestrictions @description Guards static configuration ownership without evaluating customer code. @layer test @owner nTooling
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const audit = require('../src/service/quality/defaultDesignPrincipleAuditService');

test('knowledge selection is runtime data, including role profiles and replacement bindings', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-knowledge-ownership-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'config'));
  const file = path.join(root, 'config/properties.js');
  for (const definitions of [[{ code: 'sample' }], { $config: 'replace', value: [] }, { $config: 'env', name: 'SOURCES' }]) {
    for (const copilot of [{ knowledge: { sourceRegistry: { definitions } } }, { runtimeRoleProfiles: { ANY: { knowledge: { sourceRegistry: { definitions } } } } }]) {
      fs.writeFileSync(file, 'throw new Error("must not execute"); module.exports = ' + JSON.stringify({ copilot }));
      const failures = [];
      audit.auditConfigurationSources(failures, root);
      assert(failures.some(value => value.includes('governed runtime data')));
    }
  }
  fs.writeFileSync(file, 'module.exports = ' + JSON.stringify({ copilot: { knowledge: {
    sourceRegistry: { definitions: [] }, repositoryRoots: { project: { $config: 'path', base: 'project', relative: '' } }, ingestion: { enabled: true },
  } } }));
  const failures = [];
  audit.auditConfigurationSources(failures, root);
  assert.deepEqual(failures, []);
});

test('configuration audit rejects retired authorities and secrets without printing their values', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-config-restrictions-'));
  t.after(() => fs.rmSync(root, {recursive:true,force:true}));
  fs.mkdirSync(path.join(root, 'config'));
  const secret = 'isolated-test-secret-must-not-appear-in-diagnostics';
  const file = path.join(root, 'config/properties.js');
  fs.writeFileSync(file, 'throw new Error("must not execute"); module.exports = ' + JSON.stringify({
    authSecurity:{jwt:{secret}}, configurationValues:{remoteEndpoints:{}},
    origins:{$config:'profile',path:'frontends'},
  }));
  fs.writeFileSync(path.join(root, 'nodics.environment.json'), '{}');
  const failures = [];
  audit.auditConfigurationSources(failures, root);
  assert.equal(failures.length, 5);
  assert(!failures.join(' ').includes(secret));
  assert(failures.some(value => value.includes('authSecurity.jwt.secret')));
  fs.unlinkSync(path.join(root, 'nodics.environment.json'));
  fs.writeFileSync(file, 'module.exports = ' + JSON.stringify({
    authSecurity:{jwt:{secret:{$config:'env',name:'CUSTOMER_JWT',fallback:null}}},
    servers:{default:{endpoint:{httpPort:4400}}},
    search:{default:{elastic:{connection:{hosts:['https://search.customer.example']}}}},
  }));
  const valid = [];
  audit.auditConfigurationSources(valid, root);
  assert.deepEqual(valid, []);
});


test('two Framework modules cannot author the same static exposure gate', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-exposure-ownership-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const owner of ['first', 'second']) {
    const directory = path.join(root, owner, 'config');
    fs.mkdirSync(directory, { recursive: true });
    fs.writeFileSync(path.join(directory, 'properties.js'), 'module.exports = { apiExposure: { categories: { shared: { enabled: true } } } };');
  }
  const failures = [];
  audit.auditConfigurationSources(failures, root);
  assert.deepEqual(failures, ['second/config/properties.js: apiExposure.categories.shared.enabled repeats the Framework gate owned by first/config/properties.js']);
  const first = path.join(root, 'first/config/properties.js');
  fs.writeFileSync(first, 'module.exports = { apiExposure: { categories: { shared: { inheritUnknown: true } } } };');
  const independent = [];
  audit.auditConfigurationSources(independent, root);
  assert.deepEqual(independent, []);
  const second = path.join(root, 'second/config/properties.js');
  fs.writeFileSync(second, 'module.exports = { apiExposure: { categories: { shared: { enabled: false, inheritUnknown: true } } } };');
  const repeatedFallback = [];
  audit.auditConfigurationSources(repeatedFallback, root);
  assert.deepEqual(repeatedFallback, ['second/config/properties.js: apiExposure.categories.shared.inheritUnknown repeats the Framework gate owned by first/config/properties.js']);
  const deployment = [];
  audit.auditConfigurationSources(deployment, root, { customerProject: true });
  assert.deepEqual(deployment, []);
});

test('Redis cleanup configuration uses the existing engine authority', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-redis-cleanup-ownership-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'config'));
  const file = path.join(root, 'config/properties.js');
  fs.writeFileSync(file, 'module.exports = { redisLocalResetMaintenance: { maximumKeys: 1000 } };');
  const failures = [];
  audit.auditConfigurationSources(failures, root);
  assert(failures.some(message => message.includes('cache.default.engines.redis.authNamespaceCleanup')));
  fs.writeFileSync(file, 'module.exports = { cache: { default: { engines: { redis: { authNamespaceCleanup: { maximumKeys: 1000 } } } } } };');
  const valid = [];
  audit.auditConfigurationSources(valid, root);
  assert.deepEqual(valid, []);
});

test('retired configuration cannot return in direct, included or replacement properties', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-retired-config-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const folder = path.join(root, 'envs/partnerTest/platform/config');
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, 'selection.json'), JSON.stringify({
    profileTenantProvisioning: { enabled: true },
    digitalCore: { couponReminders: { enabled: true } },
    loyalty: { sampleCredits: { approvedSources: [] } },
  }));
  const file = path.join(folder, 'properties.js');
  fs.writeFileSync(file, `const selection = require('./selection.json');
    module.exports = {
      ...selection,
      identityGovernance: { migration: { runtimeDeploymentBootstrapEnabled: false } },
      profileCouponNotifications: { $config: 'replace', value: { enabled: false, maximumRecipients: 15 } },
      order: { refunds: { $config: 'replace', value: { policyExceptions: { enabled: true } } } },
    };`);
  for (const customerProject of [false, true]) {
    const failures = [];
    audit.auditConfigurationSources(failures, root, { customerProject });
    assert.equal(failures.filter(message => message.includes('declare overrides directly in module.exports')).length, customerProject ? 1 : 0);
    const retired = failures.filter(message => message.includes('retired configuration at '));
    assert.deepEqual(retired.map(message => message.split('retired configuration at ')[1].split(';')[0]).sort(), [
      'digitalCore.couponReminders.enabled',
      'identityGovernance.migration.runtimeDeploymentBootstrapEnabled',
      'loyalty.sampleCredits.approvedSources',
      'order.refunds.policyExceptions',
      'profileCouponNotifications.enabled',
      'profileTenantProvisioning',
    ]);
  }

  fs.writeFileSync(file, `module.exports = {
    profile: { tenantProvisioning: { runtimeDeploymentBootstrapEnabled: false } },
    apiExposure: { categories: { profileTenantProvisioning: { enabled: true } } },
    profileCouponNotifications: { maximumRecipients: 15 },
    digitalCore: { couponReminders: { leadTimeSeconds: 1296000 } },
    loyalty: { sampleCredits: { enabled: false } },
    order: { refunds: { enabled: false } },
    httpHardening: { cors: { originEndpointOverrides: { storefront: false } } },
    backofficeRegistry: { store: { mode: 'distributed' } },
  };`);
  const failures = [];
  audit.auditConfigurationSources(failures, root, { customerProject: true });
  assert.deepEqual(failures, []);
});

test('backend properties reject frontend launch catalogues while accepting explicit CORS policy', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-frontend-boundary-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'config'));
  const file = path.join(root, 'config/properties.js');
  fs.writeFileSync(file, 'module.exports = { frontends: { shop: { command: "npm", port: 3000 } } };');
  const failures = [];
  audit.auditConfigurationSources(failures, root);
  assert(failures.some(value => value.includes('frontend lifecycle')));
  fs.writeFileSync(file, 'module.exports = { httpHardening: { cors: { enabled: true, originEndpoints: { public: { port: 3000 } } } } };');
  const allowed = [];
  audit.auditConfigurationSources(allowed, root);
  assert.deepEqual(allowed, []);
});


test('customer validation rejects direct administrator bootstrap values', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-customer-bootstrap-'));
  t.after(() => fs.rmSync(root, {recursive:true,force:true}));
  fs.mkdirSync(path.join(root, 'config'));
  const file = path.join(root, 'config/properties.js');
  const secret = 'customer-fixture-value-not-for-deployment';
  const write = value => fs.writeFileSync(file, 'module.exports = ' + JSON.stringify(value));
  write({bootstrapIdentity:{adminPassword:secret}});
  const framework = [], customer = [];
  audit.auditConfigurationSources(framework, root);
  audit.auditConfigurationSources(customer, root, {customerProject:true});
  assert.equal(framework.length, 1);
  assert.equal(customer.length, 1);
  write({bootstrapIdentity:{adminPassword:{$config:'env',name:'ADMIN_PASSWORD',fallback:secret},servicePassword:secret,serviceApiKey:secret},authSecurity:{jwt:{secret},apiKey:{pepper:secret}},defaultAuthDetail:{apiKey:secret}});
  const rejected = [];
  audit.auditConfigurationSources(rejected, root, {customerProject:true});
  assert.equal(rejected.length, 6);
  assert(!rejected.join(' ').includes(secret));
});


test('customer project root rejects framework and runtime default namespace leakage', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-customer-leakage-'));
  t.after(() => fs.rmSync(root, {recursive:true,force:true}));
  fs.mkdirSync(path.join(root, 'config'), { recursive: true });
  fs.writeFileSync(path.join(root, 'config/properties.js'), 'module.exports = { backofficeRegistry: {}, apiExposure: {}, servers: {} };\n');
  const failures = [];
  audit.auditConfigurationSources(failures, root, {customerProject:true});
  assert.equal(failures.length, 3);
  assert(failures.some(value => value.includes('backofficeRegistry')));
  fs.mkdirSync(path.join(root, 'envs/customerLocal/platformServer/config'), { recursive: true });
  fs.writeFileSync(path.join(root, 'config/properties.js'), 'module.exports = { project: { code: "customer" } };\n');
  fs.writeFileSync(path.join(root, 'envs/customerLocal/platformServer/config/properties.js'), 'module.exports = { servers: { default: { endpoint: { httpPort: 4400 } } } };\n');
  const scoped = [];
  audit.auditConfigurationSources(scoped, root, {customerProject:true});
  assert.deepEqual(scoped, []);

  const deployment = path.join(root, 'envs/customerLocal/platformServer/config/properties.js');
  fs.writeFileSync(path.join(path.dirname(deployment), 'endpoint.json'), '{"httpPort":4400}');
  fs.writeFileSync(deployment, 'module.exports = { servers: { default: { endpoint: require("./endpoint.json") } } };');
  const imported = [];
  audit.auditConfigurationSources(imported, root, {customerProject:true});
  assert.equal(imported.filter(message => message.includes('declare overrides directly in module.exports')).length, 1);

  const sample = path.join(root, 'modules/reference/config');
  fs.mkdirSync(sample, { recursive: true });
  fs.writeFileSync(path.join(sample, 'properties.js'), 'const title = "Example"; module.exports = { title };');
  const moduleAssembly = [];
  audit.auditConfigurationSources(moduleAssembly, root, {customerProject:true});
  assert(moduleAssembly.some(message => message.startsWith('modules/reference/config/properties.js:') &&
    message.includes('declare overrides directly in module.exports')));
});

test('runtime placement rules cover arbitrary customer server names without evaluating source', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-runtime-placement-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const folder = path.join(root, 'envs/partnerTest/authoring/config');
  fs.mkdirSync(folder, { recursive: true });
  const file = path.join(folder, 'properties.js');
  const inspect = value => {
    fs.writeFileSync(file, 'module.exports = ' + JSON.stringify(value));
    const failures = [];
    audit.auditConfigurationSources(failures, root, { customerProject: true });
    return failures;
  };
  for (const key of ['copilot', 'dataResetProvider', 'profileBrowserSession', 'apiExposure', 'product', 'publishEnabled']) {
    assert.deepEqual(inspect({ [key]: { enabled: true } }), []);
  }
  assert(inspect({ servers: { peer: { endpoint: { $config: 'runtime', name: 'other', path: 'servers.default.endpoint' } } } })
    .some(message => message.includes('derive peer endpoints')));
  assert(inspect({ servers: { peer: { remoteOnly: true } } }).some(message => message.includes('derive peer remoteness')));
  assert.deepEqual(inspect({data:{dataReleases:{contributions:[{moduleName:'owner',sections:['selected']}]}}}), []);
  assert(inspect({data:{dataReleases:{installers:{DOMAIN:'CustomerInstaller'}}}}).some(message=>message.includes('implementing module')));
  assert(inspect({feature:{runtimeRoleProfiles:{CUSTOM:{enabled:true}}}}).some(message=>message.includes('retired role')));
  assert(inspect({runtimeRole:{roles:['CUSTOM']}}).some(message=>message.includes('retired role')));
  assert.deepEqual(inspect({
    activeModules: { modules: ['partnerApp'] }, runtimeRole: { code: 'WCMS_STAGED', publication: 'STAGED' },
    servers: { default: { endpoint: { httpPort: 4400 } } },
    database: { default: { mongodb: { master: { databaseName: 'partnerTest' } } } },
  }), []);
  fs.unlinkSync(file);
  const envFile = path.join(root, 'envs/partnerTest/config/properties.js');
  fs.mkdirSync(path.dirname(envFile), { recursive: true });
  fs.writeFileSync(envFile, 'module.exports = { profileBrowserSession: { enabled: true }, httpHardening: { cors: { enabled: true } } };');
  const failures = [];
  audit.auditConfigurationSources(failures, root, { customerProject: true });
  assert.deepEqual(failures, []);
});

test('credential map values use private deployment input rather than authored secrets', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-credential-map-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'config'));
  const file = path.join(root, 'config/properties.js');
  const secret = 'synthetic-credential-never-print-this';
  for (const field of ['value', 'token']) {
    for (const value of [secret, { $config: 'env', name: 'PROVIDER_TOKEN', fallback: secret }]) {
      fs.writeFileSync(file, 'throw new Error("must not execute"); module.exports = ' + JSON.stringify({ credentials: { 'partner.provider': { [field]: value } } }));
      const failures = [];
      audit.auditConfigurationSources(failures, root, { customerProject: true });
      assert.equal(failures.length, 2, 'credential and executable source must both be rejected');
      assert(!failures.join(' ').includes(secret));
    }
  }
  for (const value of [null, { $config: 'env', name: 'PROVIDER_TOKEN', fallback: null }]) {
    fs.writeFileSync(file, 'module.exports = ' + JSON.stringify({ credentials: { 'partner.provider': { value, secret: true } } }));
    const failures = [];
    audit.auditConfigurationSources(failures, root, { customerProject: true });
    assert.deepEqual(failures, []);
  }
});

test('configuration inspection follows local constants and JSON without executing source or leaking values', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-source-indirection-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'config'));
  fs.writeFileSync(path.join(root, 'config/selection.json'), JSON.stringify({ credentials: { test: { value: 'test-secret-never-print' } } }));
  fs.writeFileSync(path.join(root, 'config/properties.js'), 'const value = require("./selection.json"); module.exports = value;');
  const failures = []; audit.auditConfigurationSources(failures, root);
  assert(failures.some(value => value.includes('credential secret'))); assert(!failures.join().includes('test-secret-never-print'));
  fs.writeFileSync(path.join(root, 'config/selection.json'), JSON.stringify({ feature: { enabled: true }, activeModules: { compositions: {} } }));
  const allowed = []; audit.auditConfigurationSources(allowed, root); assert.deepEqual(allowed, []);
  fs.writeFileSync(path.join(root, 'config/properties.js'), 'const values = new Map(); module.exports = { selected: [1].map(value => values.get(value)) };');
  const executable = []; audit.auditConfigurationSources(executable, root); assert(executable.some(value => value.includes('declarative')));
  fs.writeFileSync(path.join(root, 'config/properties.js'), 'const a = b; const b = a; module.exports = a;');
  const cycle = []; audit.auditConfigurationSources(cycle, root); assert(cycle.some(value => value.includes('declarative')));
});


test('configuration inspection rejects statements and mutation hidden outside the exported literal', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-declarative-statements-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'properties.js');
  fs.writeFileSync(path.join(root, 'unsafe.json'), '{"__proto__":{"hidden":true}}');
  for (const source of [
    'const settings = {}; settings.authSecurity = {}; module.exports = settings;',
    'const unused = [1].map(value => value); module.exports = {};',
    'module.exports = (global.hidden = {});',
    'if (true) global.hidden = true; module.exports = {};',
    'const settings = require("./unsafe.json"); module.exports = {...settings};',
    'module.exports = { owner: {} }; module.exports.owner = { hidden: true };'
  ]) {
    fs.writeFileSync(file, source);
    assert.throws(() => audit.readPropertySource(file, root));
  }
  assert.equal(global.hidden, undefined, 'source inspection never executes project statements');
  fs.writeFileSync(file, 'module.exports = { owner: {} }; module.exports.owner.policy = { enabled: true };');
  assert.deepEqual(audit.readPropertySource(file, root), { owner: { policy: { enabled: true } } });
  fs.writeFileSync(file, 'const shared = {}; module.exports = { first: shared, second: shared }; module.exports.first.enabled = true;');
  assert.deepEqual(audit.readPropertySource(file, root), { first: { enabled: true }, second: { enabled: true } });
  fs.writeFileSync(file, 'module.exports = later; const later = {};');
  assert.throws(() => audit.readPropertySource(file, root), /unresolved/);
});

test('setup audit flags empty markers and repeated source facts but preserves explicit selections', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-setup-ownership-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const folder of ['config', 'data']) fs.mkdirSync(path.join(root, folder));
  fs.writeFileSync(path.join(root, 'data/manifest.json'), JSON.stringify({ module: 'owner',
    sections: { site: { kind: 'DATA_RELEASE', dataType: 'sample' } } }));
  const value = {
    backofficeApplicationInitialization: {
      profiles: { shop: {}, guides: { type: 'DOCUMENTATION_BUNDLE', contentPackCode: 'docs' } },
      preparationReleases: { owner: { 'owner:site': { dataType: 'sample', trigger: 'USER' } } },
    },
    cms: { publication: { baselines: { guides: { contentPackCode: 'docs' } } } },
    data: { dataReleases: { contributions: { remove: [] } } },
  };
  const inspect = () => {
    fs.writeFileSync(path.join(root, 'config/properties.js'), 'module.exports = ' + JSON.stringify(value));
    const failures = [];
    audit.auditConfigurationSources(failures, root);
    return failures;
  };
  assert.equal(inspect().length, 4);
  value.backofficeApplicationInitialization.profiles.shop = { enabled: false };
  delete value.backofficeApplicationInitialization.profiles.guides.contentPackCode;
  delete value.backofficeApplicationInitialization.preparationReleases.owner['owner:site'].dataType;
  value.data.dataReleases.contributions.remove.push('other');
  assert.deepEqual(inspect(), []);
});
