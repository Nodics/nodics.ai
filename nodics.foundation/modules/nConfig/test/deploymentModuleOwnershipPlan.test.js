/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

/** @module config/test/deploymentModuleOwnershipPlan @description Verifies entry-root ownership and remote dependency derivation without deployment role catalogues. @layer test @owner config
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const owner = require('../src/service/defaultDeploymentModuleOwnershipService');
const source = {
  domain: { name: 'domain', metaData: { nodics: { kind: 'group', runtime: { router: false } } } },
  product: { name: 'product', parent: 'domain', metaData: { nodics: { owns: ['schema'], runtime: { router: true } } } },
  wallet: { name: 'wallet', metaData: { nodics: { owns: ['schema'], runtime: { router: true } } } },
  health: { name: 'health', metaData: { nodics: { owns: ['schema'], runtime: { ownership: 'runtimeLocal', router: true } } } },
  helper: { name: 'helper', metaData: { nodics: { runtime: { ownership: 'sourceOnly' } } } },
  coordinator: { name: 'coordinator', metaData: { nodics: { runtime: { ownership: 'functional' } } } },
};
const runtime = (server, modules, extra = {}) => ({ projectCode: 'partner', environment: 'local', server, publication: 'OPERATIONAL', modules, explicitModules: [], explicitGroups: [], ...extra });
const plan = runtimes => owner.plan(runtimes, name => source[name]);
test('unique selected owner serves dependencies without copying their module inventory', () => {
  const result = plan([runtime('author', ['product'], { explicitGroups: ['domain'] }), runtime('consumer', ['product', 'wallet'], { explicitModules: ['wallet'] })]);
  assert.equal(result.find(x => x.moduleName === 'product').server, 'author');
  assert.equal(result.find(x => x.moduleName === 'wallet').server, 'consumer');
});
test('group containment never claims an external dependency', () => {
  const result = plan([runtime('domainHost', ['product', 'wallet'], { explicitGroups: ['domain'] }), runtime('walletHost', ['wallet'], { explicitModules: ['wallet'] })]);
  assert.equal(result.find(x => x.moduleName === 'wallet').server, 'walletHost');
});
test('competing explicit owners and ambiguous dependency-only placement reject', () => {
  assert.throws(() => plan(['a', 'b'].map(s => runtime(s, ['product'], { explicitModules: ['product'] }))), /Ambiguous functional owner/);
  assert.throws(() => plan(['a', 'b'].map(s => runtime(s, ['product']))), /select the capability in one runtime/);
});
test('one consuming runtime may own an otherwise unassigned dependency', () => {
  assert.equal(plan([runtime('only', ['product'])])[0].server, 'only');
});
test('runtime-local infrastructure and source-only helpers do not compete', () => {
  assert.deepEqual(plan(['a', 'b'].map(s => runtime(s, ['health', 'helper']))), []);
});
test('service-only functional authority must still have one owner', () => {
  assert.throws(() => plan(['a', 'b'].map(s => runtime(s, ['coordinator']))), /Ambiguous functional owner/);
});
test('publication, environment and project isolate owners', () => {
  const result = plan([runtime('a', ['product'], { publication: 'STAGED' }), runtime('b', ['product'], { publication: 'ONLINE' }), runtime('c', ['product'], { environment: 'other' }), runtime('d', ['product'], { projectCode: 'other' })]);
  assert.equal(result.length, 4);
});
test('unknown sources, contexts and ownership classifications fail closed', () => {
  assert.throws(() => plan([runtime('a', ['missing'])]), /Missing installed/);
  assert.throws(() => plan([runtime('a', ['product'], { publication: 'UNKNOWN' })]), /publication context/);
  assert.throws(() => owner.plan([runtime('a', ['product'])], () => ({ metaData: { nodics: { runtime: { ownership: 'all' } } } })), /Invalid ownership/);
});

test('explicit remote source loading does not become local functional ownership', () => {
  const result = plan([runtime('owner', ['product'], { explicitModules: ['product'] }), runtime('consumer', ['product'], { explicitModules: ['product'], remoteModules: ['product'] })]);
  assert.equal(result.length, 1);
  assert.equal(result[0].server, 'owner');
});

test('real layered runtime selections derive a remote dependency and preserve module DB overrides', t => {
  const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
  const initializer = require('../src/service/DefaultFrameworkInitializerService');
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-owner-plan-'));
  t.after(() => fs.rmSync(temporary, { recursive: true, force: true }));
  const framework = path.join(temporary, 'framework'), project = path.join(temporary, 'partner');
  const write = (folder, name, kind, extra = {}, properties) => {
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(path.join(folder, 'package.json'), JSON.stringify({ name, version: '0.0.0', index: '1',
      ...extra, nodics: { kind, runtimeModule: true, loadableByNodicsModuleLoader: true, runtime: { router: false }, ...extra.nodics } }));
    if (properties) { fs.mkdirSync(path.join(folder, 'config')); fs.writeFileSync(path.join(folder, 'config/properties.js'), 'module.exports = ' + JSON.stringify(properties)); }
  };
  write(path.join(framework, 'domain'), 'domain', 'group', { requiredModules: ['product', 'helper'] });
  write(path.join(framework, 'domain/modules/product'), 'product', 'capability', { prefix: 'catalog', nodics: { runtime: { router: true } } });
  write(path.join(framework, 'domain/modules/helper'), 'helper', 'capability',
    { nodics: { runtime: { router: false, ownership: 'sourceOnly' } } });
  write(path.join(framework, 'client'), 'client', 'capability', { requiredModules: ['product', 'helper'], nodics: { runtime: { router: true } } });
  write(project, 'partner', 'application');
  write(path.join(project, 'envs'), 'environments', 'group');
  const env = path.join(project, 'envs/local'); write(env, 'local', 'group');
  const config = (port, modules) => ({ activeModules: { modules, groups: [] }, runtimeRole: { code: 'arbitrary', publication: 'OPERATIONAL' },
    servers: { default: { endpoint: { host: 'localhost', port, protocol: 'http' } } }, database: { default: { name: 'base' }, product: { name: 'preserved-product' } } });
  write(path.join(env, 'owner'), 'owner', 'server', { nodics: { extends: ['domain'], runtimeAliases: ['authoring'] } },
    { ...config(4301, ['helper', 'helperCompat']), moduleIdentityAliases: { helperCompat: 'helper' } });
  write(path.join(env, 'consumer'), 'consumer', 'server', {}, config(4302, ['client']));
  const context = initializer.deploymentPropertyContext({ projectRoot: project, frameworkRoot: framework, environmentCode: 'local', serverCode: 'consumer' });
  const properties = config(4302, ['client']), before = structuredClone(properties);
  const result = owner.derive(properties, { ...context, nodeCode: null }, initializer);
  assert.equal(result.servers.product.remoteOnly, true);
  assert.equal(result.servers.product.endpoint.port, 4301);
  assert.equal(result.servers.client.remoteOnly, false);
  assert.deepEqual(owner.runtimeTopology().filter(runtime => runtime.modules.includes('helper'))
    .map(runtime => runtime.serverCode).sort(), ['consumer', 'owner']);
  assert.equal(result.servers.helper, undefined, 'A source-only dependency cannot become a remote endpoint');
  assert.equal(result.servers.helperCompat, undefined, 'A module name alias cannot change source ownership');
  assert.equal(owner.hasStaticPeerConnection('helper'), false);
  assert.equal(owner.staticModuleReceiver('helper', { publication: 'OPERATIONAL' }), undefined);
  assert.equal(result.servers.authoring.endpoint.port, 4301);
  assert.equal(result.servers.authoring.remoteOnly, true);
  assert.deepEqual(result.database, before.database);
  assert.deepEqual(properties, before);
  const placements = owner.functionalModulePlacements("product");
  assert.equal(placements.length, 1);
  assert.equal(placements[0].server, "owner");
  assert.equal(placements[0].publication, "OPERATIONAL");
  placements[0].server = "caller-cannot-replace-owner";
  assert.equal(owner.functionalModulePlacements("product")[0].server, "owner");
  assert.deepEqual(owner.functionalModulePlacements("absent"), []);
  const authority = { publication: "OPERATIONAL" };
  assert.equal(owner.hasStaticPeerConnection("owner"), true);
  const cold = owner.staticModuleReceiver("product", authority);
  assert.equal(cold.connectionName, "owner");
  assert.equal(cold.prefix, "catalog");
  assert.equal(cold.server, "owner");
  assert.equal(cold.environment, "local");
  assert.equal(cold.runtimeRole.publication, "OPERATIONAL");
  assert.deepEqual(owner.staticModuleReceiver("product", { ...authority, environment: "local", server: "owner" }, { connectionName: "owner" }), cold);
  assert.deepEqual(owner.staticModuleReceiver('product', authority, { connectionName: 'authoring' }),
    { ...cold, connectionName: 'authoring' });
  for (const mismatch of [{ publication: "STAGED" }, { ...authority, environment: "elsewhere" },
    { ...authority, server: "consumer" }, { ...authority, node: "unknown" }])
    assert.equal(owner.staticModuleReceiver("product", mismatch), undefined);
  for (const connectionName of ["default", "consumer", "unownedAlias"])
    assert.equal(owner.staticModuleReceiver("product", authority, { connectionName }), undefined);
  assert.equal(owner.staticModuleReceiver("absent", authority), undefined);
  assert.ok(owner.peerAliases(context).owner.includes("product"), "A uniquely owned dependency can supply an alias");

  const stageConfig = { ...config(4305, ["product"]), runtimeRole: { code: "review", publication: "STAGED" } };
  write(path.join(env, "staged"), "staged", "server", { nodics: { extends: ["domain"] } }, stageConfig);
  const observerConfig = config(4306, []);
  write(path.join(env, "observer"), "observer", "server", {}, observerConfig);
  const observerContext = initializer.deploymentPropertyContext({ projectRoot: project, frameworkRoot: framework,
    environmentCode: "local", serverCode: "observer" });
  const ownerProperties = require(path.join(env, "owner/config/properties.js"));
  ownerProperties.activeModules.modules.push("product");
  const explicit = owner.derive(observerConfig, observerContext, initializer);
  ownerProperties.activeModules.modules.pop();
  const inherited = owner.derive(observerConfig, observerContext, initializer);
  assert.deepEqual(inherited.servers, explicit.servers, "Dependency placement keeps the same aliases after deduplication");
  assert.equal(inherited.servers.product, undefined, "A module spanning publications has no untyped peer alias");
  assert.equal(inherited.servers.authoring.endpoint.port, 4301);
  assert.equal(inherited.servers.staged.endpoint.port, 4305);
  assert.equal(owner.hasStaticPeerConnection("product"), true);
  assert.equal(owner.staticModuleReceiver("product", authority, { connectionName: "product" }).server, "owner");
  assert.equal(owner.staticModuleReceiver("product", { publication: "STAGED" }, { connectionName: "product" }).server, "staged");
  assert.equal(owner.staticModuleReceiver("product", authority, { connectionName: "staged" }), undefined);
  assert.equal(owner.peerAliases({ ...observerContext, environmentCode: "elsewhere" }), undefined);
  const early = initializer.readDeploymentConfiguration({ projectRoot: project, frameworkRoot: framework,
    environmentCode: "local", serverCode: "observer" });
  assert.equal(early.servers.product, undefined, "Bootstrap never infers ownership from activation lists");
  assert.equal(early.servers.authoring.endpoint.port, 4301);

  // Previously derived endpoint hints are not authored ownership intent.
  write(path.join(env, 'other'), 'other', 'server', {}, config(4303, ['product']));
  const hinted = { ...properties, servers: { ...properties.servers, product: { remoteOnly: true } } };
  assert.equal(owner.derive(hinted, context, initializer).servers.product.endpoint.port, 4303);
  write(path.join(env, 'other2'), 'other2', 'server', {}, config(4304, ['product']));
  assert.throws(() => owner.derive(hinted, context, initializer), /Ambiguous functional owner/);
  assert.deepEqual(owner.functionalModulePlacements("product"), [], "Failed derivation cannot leave stale target authority");
  assert.equal(owner.staticModuleReceiver("product", authority), undefined);
  fs.rmSync(path.join(env, 'other2'), { recursive: true });
  fs.rmSync(path.join(env, 'other'), { recursive: true });
  // A capability selected on a peer node is still owned by that logical server.
  fs.writeFileSync(path.join(env, 'owner/package.json'), JSON.stringify({ name: 'owner', index: '1', nodics: { kind: 'server', runtimeModule: true, loadableByNodicsModuleLoader: true } }));
  write(path.join(env, 'owner/worker'), 'worker', 'node', {}, { activeModules: { modules: ['product'], groups: [] },
    servers: { default: { endpoint: { httpsPort: 4401, httpsHost: 'worker.invalid' },
      options: { contextRoot: 'partner-api' } } } });
  write(path.join(env, 'consumer/retired'), 'retired', 'node', { nodics: { retired: true } }, { activeModules: { modules: ['product'], groups: [] } });
  const nodeResult = owner.derive(properties, context, initializer);
  assert.equal(nodeResult.servers.product.remoteOnly, true);
  assert.equal(nodeResult.servers.product.endpoint.port, 4301);
  assert.equal(owner.functionalModulePlacements("product")[0].server, "owner", "Node replicas retain logical-server placement");
  const replica = owner.staticModuleReceiver("product", { ...authority, node: "worker", server: "owner" });
  assert.equal(replica.node, "worker");
  assert.equal(replica.contextRoot, "partner-api");
  assert.equal(replica.nodeEndpoint.httpsPort, 4401);
  assert.equal(replica.nodeEndpoint.httpsHost, "worker.invalid");
  assert.equal(owner.staticModuleReceiver("product", { ...authority, server: "owner" }), undefined);
  assert.equal(owner.staticModuleReceiver("product", { ...authority, node: "retired" }), undefined);
});

test('peer activation resolves short extends and requirements while ownership reads stay canonical', t => {
  const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
  const initializer = require('../src/service/DefaultFrameworkInitializerService');
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-peer-short-selector-'));
  t.after(() => fs.rmSync(temporary, { recursive: true, force: true }));
  const framework = path.join(temporary, 'framework');
  const project = path.join(temporary, 'project');
  const environment = path.join(project, 'envs/local');
  const group = path.join(framework, 'sales-domain');
  const write = (directory, name, kind, metadata = {}, requiredModules = []) => {
    fs.mkdirSync(directory, { recursive: true });
    fs.writeFileSync(path.join(directory, 'package.json'), JSON.stringify({
      name, index: '1', requiredModules, nodics: { kind, runtimeModule: true, runtime: { router: false }, ...metadata },
    }));
  };
  const configure = (server, port, modules) => {
    const properties = { activeModules: { groups: [], modules },
      servers: { default: { endpoint: { port, host: 'localhost', protocol: 'http' } } } };
    const directory = path.join(environment, server, 'config');
    fs.mkdirSync(directory);
    fs.writeFileSync(path.join(directory, 'properties.js'), 'module.exports = ' + JSON.stringify(properties));
    return properties;
  };
  write(framework, 'framework', 'framework', { runtimeModule: false });
  write(project, 'project', 'application');
  write(path.join(project, 'envs'), 'envs', 'group');
  write(environment, 'local', 'group');
  write(group, 'company.business.sales', 'group', {}, ['catalog']);
  write(path.join(group, 'modules/catalog'), 'partner.catalog', 'capability', { runtime: { router: true } });
  write(path.join(framework, 'viewer'), 'customer.viewer', 'capability', { runtime: { router: true } }, ['catalog']);
  write(path.join(environment, 'owner'), 'owner', 'server', {
    extends: ['sales'], runtimeRole: { code: 'OWNER', publication: 'OPERATIONAL' },
  });
  write(path.join(environment, 'consumer'), 'consumer', 'server', {
    runtimeRole: { code: 'CONSUMER', publication: 'OPERATIONAL' },
  });
  configure('owner', 4301, []);
  const input = configure('consumer', 4302, ['viewer']);
  const context = initializer.deploymentPropertyContext({ projectRoot: project, frameworkRoot: framework,
    environmentCode: 'local', serverCode: 'consumer' });
  const early = initializer.readDeploymentConfiguration({ projectRoot: project, frameworkRoot: framework,
    environmentCode: 'local', serverCode: 'consumer' });
  const result = owner.derive(input, context, initializer);
  assert.deepEqual(early.activeModules, result.activeModules);
  assert.deepEqual(input.activeModules.modules, ['viewer']);
  assert.deepEqual(result.activeModules.modules, ['customer.viewer']);
  assert.equal(result.servers['partner.catalog'].remoteOnly, true);
  assert.equal(result.servers['partner.catalog'].endpoint.port, 4301);
  assert.equal(owner.functionalModulePlacements('partner.catalog')[0].server, 'owner');
  assert.deepEqual(owner.functionalModulePlacements('catalog'), []);

  const physicalParent = path.join(framework, 'fulfillment-domain');
  const nestedRoot = 'fulfillment-domain/modules/shipping';
  const isolatedServer = path.join(environment, 'isolated');
  write(physicalParent, 'partner.fulfillment', 'group', {}, ['shipping']);
  write(path.join(framework, nestedRoot), 'partner.shipping', 'capability', { runtime: { router: true } });
  write(isolatedServer, 'isolated', 'server', { runtimeModuleRoots: [nestedRoot] });
  configure('isolated', 4303, ['shipping']);
  for (const declaration of [{ runtimeModuleRoots: [nestedRoot] }, { extends: ['shipping'] }]) {
    write(isolatedServer, 'isolated', 'server', {
      ...declaration, runtimeRole: { code: 'ISOLATED', publication: 'OPERATIONAL' },
    });
    owner.derive(input, context, initializer);
    const runtime = owner.runtimeTopology().find(item => item.serverCode === 'isolated');
    assert.ok(runtime.modules.includes('partner.shipping'));
    assert.equal(runtime.modules.includes('partner.fulfillment'), false, JSON.stringify(declaration));
    assert.equal(owner.functionalModulePlacements('partner.shipping')[0].server, 'isolated');
  }
});

test('contradictory source-only callable metadata rejects before projection', () => {
  assert.throws(() => owner.plan([runtime('a', ['bad'])], () => ({ name: 'bad', metaData: { nodics: { runtime: { ownership: 'sourceOnly', router: true } } } })), /Source-only helper/);
});

test('explicit module placement overrides broad group default ownership without duplication', () => {
  const result = plan([runtime('groupHost', ['product'], { explicitGroups: ['domain'] }), runtime('selectedOwner', ['product'], { explicitModules: ['product'] })]);
  assert.equal(result.length, 1);
  assert.equal(result[0].server, 'selectedOwner');
});

test("co-hosted targets require every selected module to share one receiver", () => {
    const first = { projectCode: "project", environment: "sample", server: "owner", connectionName: "alias" };
    const service = { ...owner, functionalModuleReceiver: name => ({ product: first, pricing: first, other: { ...first, server: "another" } })[name] };
    assert.deepEqual(service.commonFunctionalModuleReceiver(["product", "pricing"], "STAGED"), first);
    assert.equal(service.commonFunctionalModuleReceiver(["product", "other"], "STAGED"), undefined);
    assert.equal(service.commonFunctionalModuleReceiver(["product", "missing"], "STAGED"), undefined);
});
