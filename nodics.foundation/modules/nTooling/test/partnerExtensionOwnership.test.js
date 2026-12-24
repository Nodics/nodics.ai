/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/test/partnerExtensionOwnership
 * @description Guards project isolation, independent extension removal, script ownership and ambiguity.
 * @owner nTooling
 * @layer test
 * @override Exercise new supported extension points with disposable consumer fixtures.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const tooling = require('../src/service/defaultToolingCommandService');
const generator = require('../src/service/generation/defaultStructureGeneratorService');
const commands = require('../src/service/command/defaultProjectCommandService');
const runner = require('../src/service/command/defaultTestSuiteCommandService');
const framework = path.resolve(__dirname, '../../../..');

/** Write only test-owned inputs. */
function input(home, file, value) {
    const target = path.join(home, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, typeof value === 'string' ? value : JSON.stringify(value));
}

/** Capture owner sources outside the two disposable consumers. */
function snapshot() {
    return tooling.collectModules(framework).flatMap(item =>
        ['package.json', 'config/properties.js', 'nodics.js'].map(file => path.join(item.path, file))
            .filter(file => fs.existsSync(file)).map(file => [file, fs.readFileSync(file, 'utf8')]));
}

test('independent customer registration, extension removal and protected owner operations', t => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-consumer-'));
    t.after(() => fs.rmSync(workspace, { recursive: true, force: true }));
    const before = snapshot();
    const base = tooling.loadCommands(framework);
    const first = path.join(workspace, 'retail.one');
    const second = path.join(workspace, 'retail.two');
    for (const root of [first, second]) {
        input(root, 'package.json', { name: path.basename(root), index: '9700.1', nodics: { kind: 'application' } });
        input(root, 'nodics.js', 'module.exports = {};');
    }
    const modulePath = path.join(first, 'modules', 'retailOrders');
    const generated = generator.generate(generator.createOptions([
        '--kind=capability', '--index=9701.17', '--name=retailOrders', '--path=' + modulePath, '--owns=configuration,service'
    ]));
    for (const file of generated.files) assert(fs.realpathSync(path.join(modulePath, file)).startsWith(fs.realpathSync(first) + path.sep));
    const properties = 'config/properties.js';
    input(modulePath, properties, "module.exports = { tooling: { commands: { 'retail:verify': { handler: 'src/service/defaultRetailVerifyService.js' } } } };");
    input(modulePath, 'src/service/defaultRetailVerifyService.js', 'module.exports = { selected: true };');
    assert.equal(tooling.loadCommands(first)['retail:verify'].sourceModule, 'retailOrders');
    assert.equal(tooling.loadMergedService(first, 'defaultRetailVerifyService').selected, true);
    assert.deepEqual(tooling.loadCommands(second), base);
    assert.deepEqual(tooling.loadMergedService(second, 'defaultRetailVerifyService'), {});
    const canonical = Object.keys(base).find(key => base[key].acceptanceContract === true);
    assert(canonical);
    input(modulePath, properties, 'module.exports = ' + JSON.stringify({ tooling: { commands: {
        [canonical]: { $override: { mode: 'replace' }, handler: 'src/service/defaultRetailVerifyService.js' }
    } } }) + ';');
    assert.throws(() => tooling.loadCommands(first), /cannot be overridden/);
    fs.rmSync(modulePath, { recursive: true });
    assert.deepEqual(tooling.loadCommands(first), base);
    assert.deepEqual(tooling.loadMergedService(first, 'defaultRetailVerifyService'), {});
    assert.deepEqual(snapshot(), before);
});

test('reject ambiguous launch and acceptance aliases and keep offline plans bounded', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-alias-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    for (const name of ['first', 'second'])
        input(root, 'envs/' + name + '/orderServer/package.json', { nodics: { kind: 'server' } });
    input(root, 'envs/first/pausedServer/package.json', { nodics: { kind: 'server', runtimeModule: false } });
    input(root, 'envs/first/hiddenServer/package.json', { nodics: { kind: 'server', loadableByNodicsModuleLoader: false } });
    assert.deepEqual(Object.keys(commands.discoverRuntimeStartCommands(root)), ['start:order']);
    const runtime = require('../src/service/project/defaultProjectRuntimeStartService');
    for (const code of ['paused', 'hidden'])
        assert.throws(() => runtime.discoverServer(root, 'first', code), /disabled/);
    input(root, 'envs/third/OrderServer/package.json', { nodics: { kind: 'server' } });
    assert.throws(() => commands.discoverRuntimeStartCommands(root), /Ambiguous runtime alias/);
    for (const name of ['Retail', 'RetailJourney'])
        input(root, 'scripts/acceptance/defaultProject' + name + 'AcceptanceService.mjs', '');
    assert.throws(() => commands.discoverAcceptanceCommands(root), /defaultProjectRetailAcceptanceService.*defaultProjectRetailJourneyAcceptanceService/);
    input(root, 'test/suites.json', { local: [{ tool: 'quality:ownership' }], write: [{ tool: 'structure:generate' }] });
    assert.deepEqual(runner.projectPlan(root, 'local'), [{ tool: ['quality:ownership'] }]);
    assert.throws(() => runner.projectPlan(root, 'write'), /Invalid project test step/);
});

test('metadata selects the same uniquely named local deployment for project and runtime commands', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-named-project-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const runtime = require('../src/service/project/defaultProjectRuntimeStartService');
    const credentials = require('../src/service/project/defaultProjectLocalRuntimeCredentialService');
    input(root, 'package.json', { name: 'retail.startio', nodics: { kind: 'application' } });
    const declare = (name, deploymentClass) => input(root, 'envs/' + name + '/package.json',
        { name, nodics: { kind: 'group', runtimeModule: true, deploymentClass } });
    declare('review', 'TEST');
    assert.throws(() => runtime.resolveEnvironmentName(root, {}), /explicit project environment/);
    declare('storeLocal', 'LOCAL');
    assert.equal(runtime.resolveEnvironmentName(root, {}), 'storeLocal');
    assert.equal(runtime.resolveEnvironmentName(root, { E: 'review', ENV: 'storeLocal' }), 'review');
    commands.projectCommandEnvironment(root, {});
    assert(fs.existsSync(credentials.credentialPath(root, 'storeLocal')));
    assert(!fs.existsSync(credentials.credentialPath(root, 'startioLocal')));
    declare('otherLocal', 'LOCAL');
    assert.throws(() => runtime.resolveEnvironmentName(root, {}), /Select an available environment/);
    assert.equal(runtime.resolveEnvironmentName(root, { NODICS_ENVIRONMENT: 'otherLocal' }), 'otherLocal');
});

test('the offline helper selects exactly one registered source in the requested owner', () => {
    const { ownerArtifact } = require('./helpers/projectConfiguration');
    const command = ownerArtifact(framework, 'nTooling', 'defaultProjectCommandService');
    assert.equal(require(command), commands);
    assert.equal(require(ownerArtifact(framework, 'nTooling', 'properties', 'config')), require('../config/properties'));
    for (const [owner, name, kind] of [
        ['nTooling', '../defaultProjectCommandService'],
        ['nTooling', 'defaultProjectCommandService', 'controller'],
        ['nTooling', 'properties', '..'],
        ['absentOwner', 'defaultProjectCommandService']
    ]) assert.throws(() => ownerArtifact(framework, owner, name, kind), /artifact/);
});
