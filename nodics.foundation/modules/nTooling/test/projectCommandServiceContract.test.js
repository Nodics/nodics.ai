/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/test/projectCommandServiceContract
 * @description Guards structure-discovered project commands so generated projects avoid duplicate command descriptors while framework tooling owns execution and validation.
 * @layer test
 * @owner nTooling
 * @override Add project-specific cases in the contributing module’s test suite.
 */

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const service = require('../src/service/command/defaultProjectCommandService');
const temporaryRoots = [];
process.on('exit', () => temporaryRoots.forEach(root => fs.rmSync(root, { recursive: true, force: true })));

function createProject(packageOverrides = {}) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-project-contract-'));
    temporaryRoots.push(root);
    fs.mkdirSync(path.join(root, 'scripts', 'acceptance'), { recursive: true });
    fs.writeFileSync(
        path.join(root, 'scripts', 'acceptance', 'defaultProjectCustomerReceiptAcceptanceService.mjs'),
        [
            'if (!process.env.NODICS_BOOTSTRAP_ADMIN_PASSWORD) throw new Error("missing local bootstrap admin password");',
            'if (!process.env.NODICS_BOOTSTRAP_SERVICE_PASSWORD) throw new Error("missing local bootstrap service password");',
            'if (!process.env.NODICS_RUNTIME_CONFIGURATION_ENCRYPTION_KEY) throw new Error("missing local configuration encryption key");',
            'if (!process.env.NODICS_JWT_SECRET) throw new Error("missing local JWT secret");',
            'if (!process.env.NODICS_API_KEY_PEPPER) throw new Error("missing local API-key pepper");',
            'if (!process.env.NODICS_API_KEY) throw new Error("missing local runtime API key");',
            'if (process.env.NODICS_PROJECT_CODE !== "duShop") throw new Error("missing project code");',
            'console.log("hello project command");'
        ].join('\n') + '\n'
    );
    const packageJson = Object.assign({ name: 'duShop', version: '0.0.0', private: true }, packageOverrides);
    fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify(packageJson, null, 2));
    fs.mkdirSync(path.join(root, 'envs', 'duShopLocal', 'platformServer'), { recursive: true });
    fs.writeFileSync(path.join(root, 'envs', 'duShopLocal', 'platformServer', 'package.json'), JSON.stringify({
        name: 'platformServer',
        nodics: { kind: 'server' }
    }, null, 2));
    return root;
}

const validRoot = createProject();
service.validateProject(validRoot);
assert.equal(service.runProjectCommand(validRoot, 'acceptance:customer-receipt', []), true);
assert.equal(service.resolveCommands(validRoot)['acceptance:local'].type, 'frameworkCommand');
assert.equal(service.resolveCommands(validRoot)['start:platform'].command, 'project:runtime-start');
const nativeCommands = service.resolveCommands(validRoot);
assert.equal(Object.values(nativeCommands).some(entry => entry.command?.startsWith('project:container')), false);
assert.equal(nativeCommands['acceptance:documentation:fresh-browser'], undefined);
for (const name of ['security-boundary', 'publishing-capacity', 'publishing-soak', 'publishing-interruption-contracts']) {
    const key = 'qualification:' + name;
    assert.deepStrictEqual(nativeCommands[key], { type: 'frameworkCommand', command: key });
}
const containerRoot = createProject();
for (const code of ['partnerSimulation', 'conflict']) {
    const root = path.join(containerRoot, 'envs', code);
    fs.mkdirSync(path.join(root, 'config'), { recursive: true });
    fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ name: code, nodics: { kind: 'group', runtimeModule: true } }));
    fs.writeFileSync(path.join(root, 'config/properties.js'), "module.exports = { tooling: { container: { code: 'dockerLocal' } } };");
    const commands = service.resolveCommands(containerRoot);
    if (code === 'partnerSimulation') {
        assert.equal(commands['docker-local:preflight'].command, 'project:container');
        assert.deepStrictEqual(commands['acceptance:documentation:fresh-browser'].args,
            ['dockerLocal', 'acceptance', '--expect-documentation-not-installed']);
    } else assert.equal(commands['docker-local:preflight'], undefined);
}
assert.equal(service.resolveCommands(validRoot)['post-reset:readiness'].command, 'project:post-reset-readiness');

const minimalRoot = createProject({ name: 'acme.startio' });
service.validateProject(minimalRoot);
assert.equal(service.resolveProjectCode(minimalRoot), 'acme.startio');
assert.equal(service.resolveCommands(minimalRoot)['docs:generate'].command, 'project:documentation-content');
assert.equal(service.defaultCommands()['post-reset:readiness'].home, 'project');
assert.equal(Object.keys(service.defaultCommands()).some(name => /kickoff/.test(name)), false);

const scopedRoot = createProject();
const environmentProperties = path.join(scopedRoot, 'envs', 'duShopContainer', 'config');
fs.mkdirSync(environmentProperties, { recursive: true });
fs.writeFileSync(path.join(environmentProperties, 'properties.js'), 'module.exports = { runtimeRoleProfiles: {} };');
service.validateProject(scopedRoot, 'duShopLocal');
assert.throws(() => service.validateProject(scopedRoot), /duShopContainer.*retired role configuration/);
assert.throws(() => service.validateProject(scopedRoot, 'duShopContainer'), /duShopContainer.*retired role configuration/);
assert.throws(() => service.validateProject(scopedRoot, '../envs/duShopLocal'), /Unknown project environment/);
const sharedProperties = path.join(scopedRoot, 'config');
fs.mkdirSync(sharedProperties);
fs.writeFileSync(path.join(sharedProperties, 'properties.js'), 'module.exports = { runtimeRoleProfiles: {} };');
assert.throws(() => service.validateProject(scopedRoot, 'duShopLocal'), /config\/properties.js.*retired role configuration/);

const descriptorProjectCodeRoot = createProject({ name: 'right.shop' });
fs.writeFileSync(path.join(descriptorProjectCodeRoot, 'nodics.project.json'), JSON.stringify({ projectCode: 'right.shop' }, null, 2));
assert.throws(
    () => service.validateProject(descriptorProjectCodeRoot),
    /Unsupported nodics\.project\.json/
);

const forbiddenRoot = createProject();
fs.writeFileSync(path.join(forbiddenRoot, 'scripts', 'acceptance', 'local-security-boundary-qualificationService.mjs'), 'console.log("unsafe");\n');
assert.throws(
    () => service.validateProject(forbiddenRoot),
    /Forbidden framework-owned script pattern/
);

const shadowRoot = createProject();
fs.writeFileSync(path.join(shadowRoot, 'scripts', 'acceptance', 'defaultProjectLocalBootstrapAcceptanceService.mjs'), 'throw new Error("must not execute");\n');
assert.throws(() => service.validateProject(shadowRoot), /shadows framework acceptance contract: acceptance:local/);

const forbiddenDirectoryRoot = createProject();
fs.mkdirSync(path.join(forbiddenDirectoryRoot, 'src'), { recursive: true });
assert.throws(
    () => service.validateProject(forbiddenDirectoryRoot),
    /Forbidden project-owned implementation directory exists: src/
);

console.log('nTooling project command service contract validated');
