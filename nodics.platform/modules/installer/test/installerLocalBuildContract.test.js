/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics - Copyright (c) 2026. Governed by the root LICENSE. */

/**
 * @module installer/test/installerLocalBuildContract
 * @description Verifies confirmed generation, scope, receipts and exact reversal.
 * @layer test
 * @owner installer
 * @override Extend the installer test fixtures and expectations when this owner contract changes.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const owner = require('../src/service/defaultInstallerLocalBuildService');
const fixture = require('../../../../nodics.foundation/modules/nTooling/test/helpers/applicationBuilderWorkspace');

test('a confirmed canonical Local plan generates once and reverses only its unchanged output', async t => {
    const source = fixture();
    const framework = path.resolve(__dirname, '../../../..');
    const original = { CONFIG: global.CONFIG, NODICS: global.NODICS, SERVICE: global.SERVICE };
    let enabled = false;
    let frontendCode;
    let allowedRoots;
    let allowedPresets = 'apparel, commerce';
    const environment = { code: 'teamWorkbench', class: 'LOCAL' };
    global.CONFIG = { get: key => key === 'environment' ? environment : key === 'installer' ? { applicationBuilder: {
        workspace: { allowedRoots },
        buildExecution: { enabled, experienceRoot: source.experience, frontendCode, allowedPresets },
    } } : undefined };
    global.NODICS = { getCustomHome: () => source.customer, getNodicsHome: () => path.join(framework, 'nodics.foundation'),
        getServerPath: () => source.root };
    global.SERVICE = { DefaultSecuredRequestPipelineService: {
        getGrantedPermissions: request => request.authData.permissions,
        getRouteActionAuthorizationConfig: () => ({}),
        isPermissionGranted: (permission, granted) => granted.includes(permission),
    } };
    const root = owner.receiptRoot();
    t.after(() => { fs.rmSync(root, { recursive: true, force: true }); Object.assign(global, original); });
    const runId = randomUUID();
    const authority = { tenant: 'default', entCode: 'default', loginId: 'operator', principalType: 'human',
        tokenType: 'access', permissions: ['installer.workspace.build'] };
    const prepare = { runId, workspaceRoot: source.customer, applicationName: 'axis-k04-verified',
        accelerator: 'apparel', environment: environment.code };
    const call = async (command, payload, authData = authority) => (await owner.execute({ authData, payload }, command)).data;
    await assert.rejects(call('prepare', prepare), { code: 'INSTALLER_API_DISABLED' });
    enabled = true;
    environment.class = 'QA';
    await assert.rejects(call('prepare', { ...prepare, environment: 'local' }), { code: 'INSTALLER_API_DISABLED' });
    environment.class = 'LOCAL';
    await assert.rejects(call('prepare', { ...prepare, environment: 'local' }), { code: 'INSTALLER_BUILD_INVALID' });
    await assert.rejects(call('prepare', prepare, { ...authority, permissions: ['installer.workspace.plan'] }),
        { code: 'INSTALLER_PERMISSION_DENIED' });
    assert.equal(owner.available({ authData: authority }), true);
    const manifest = path.join(source.customer, 'package.json');
    const originalManifest = fs.readFileSync(manifest, 'utf8');
    try {
        fs.writeFileSync(manifest, JSON.stringify({ name: 'independent.project', nodics: { kind: 'application' } }));
        assert.equal(owner.available({ authData: authority }), true);
        assert.equal(owner.available({ authData: { ...authority, permissions: ['installer.workspace.plan'] } }), false);
        const review = await call('prepare', { ...prepare, runId: randomUUID() });
        assert.equal(review.state, 'REVIEWED');
        assert.equal(review.accelerator, 'apparel');
        assert.equal(fs.existsSync(path.join(root, review.runId, 'project')), false);
    } finally {
        fs.writeFileSync(manifest, originalManifest);
    }
    const controller = require('../src/controller/defaultInstallerApplicationBuilderController');
    const request = { tenant: 'default', authData: { ...authority, permissions: [...authority.permissions, 'installer.workspace.view'] },
        httpRequest: { params: { command: 'inspect' }, body: { runId } } };
    let visible = false;
    const received = [];
    global.SERVICE.DefaultInstallerLocalBuildService = {
        available: input => { assert.equal(input.authData, request.authData); return visible; },
        execute: async (input, command) => {
            received.push([input.authData, input.payload.runId, command]);
            return { code: 'SUC_SYS_00000', data: { state: 'REVIEWED' } };
        },
    };
    assert.deepEqual((await controller.info(request)).data.localBuildPresets, []);
    visible = true;
    assert.deepEqual((await controller.info(request)).data.localBuildPresets, ['apparel', 'commerce']);
    assert.equal((await controller.buildCommand(request)).data.state, 'REVIEWED');
    assert.deepEqual(received, [[request.authData, runId, 'inspect']]);
    delete global.SERVICE.DefaultInstallerLocalBuildService;
    allowedPresets = [];
    assert.equal(owner.available({ authData: authority }), false);
    await assert.rejects(call('prepare', prepare), { code: 'INSTALLER_API_DISABLED' });
    allowedPresets = ['unqualified'];
    assert.equal(owner.available({ authData: authority }), false);
    await assert.rejects(call('prepare', { ...prepare, accelerator: 'unqualified' }), { code: 'INSTALLER_BUILD_INVALID' });
    allowedPresets = 'apparel,commerce';

    const appsFile = path.join(source.experience, 'apps.json');
    const catalogue = JSON.parse(fs.readFileSync(appsFile, 'utf8'));
    const alternative = path.join(source.experience, 'another-storefront');
    fs.mkdirSync(alternative);
    fs.writeFileSync(path.join(alternative, 'package.json'), JSON.stringify({ name: 'fixture.alternative' }));
    fs.writeFileSync(appsFile, JSON.stringify({ ...catalogue, apps: { ...catalogue.apps,
        alternative: { name: 'fixture.alternative', type: 'storefront', folder: 'another-storefront', packageName: 'fixture.alternative' } } }));
    assert.equal(owner.available({ authData: authority }), false);
    frontendCode = 'storefront';
    assert.equal(owner.available({ authData: authority }), true);
    fs.writeFileSync(appsFile, JSON.stringify(catalogue));
    frontendCode = undefined;

    const commerce = await call('prepare', {
        ...prepare, runId: randomUUID(), applicationName: 'commerce-reference', accelerator: 'commerce',
    });
    assert.equal(commerce.state, 'REVIEWED');
    assert.equal(commerce.accelerator, 'commerce');
    await assert.rejects(call('prepare', { ...prepare, accelerator: 'unavailable' }), { code: 'INSTALLER_BUILD_INVALID' });
    const reviewed = await call('prepare', prepare);
    assert.equal(reviewed.state, 'REVIEWED');
    assert.equal(reviewed.environment, environment.code);
    assert.deepEqual(await call('prepare', prepare), reviewed);
    await assert.rejects(call('prepare', { ...prepare, applicationName: 'different-app' }), { code: 'INSTALLER_BUILD_CONFLICT' });
    await assert.rejects(call('read', { runId }, { ...authority, loginId: 'another' }), { code: 'INSTALLER_BUILD_NOT_FOUND' });
    const action = { runId, reviewDigest: reviewed.reviewDigest, confirmed: true };
    await assert.rejects(call('generate', { ...action, reviewDigest: 'sha256:' + '0'.repeat(64) }), { code: 'INSTALLER_BUILD_CONFLICT' });
    await assert.rejects(call('generate', { ...action, confirmed: false }), { code: 'INSTALLER_BUILD_INVALID' });
    const project = path.join(root, runId, 'project');
    assert.equal(fs.existsSync(project), false);
    allowedRoots = [];
    assert.equal(owner.available({ authData: authority }), false);
    await assert.rejects(call('generate', action), { code: 'INSTALLER_WORKSPACE_ALLOWLIST_REQUIRED' });
    assert.equal(fs.existsSync(project), false);
    allowedRoots = undefined;
    allowedPresets = ['commerce'];
    await assert.rejects(call('generate', action), { code: 'INSTALLER_BUILD_CONFLICT' });
    allowedPresets = ['apparel', 'commerce'];
    const generated = await call('generate', action);
    assert.equal(generated.state, 'GENERATED');
    assert.ok(generated.artifactCount > 20);
    assert.deepEqual(await call('generate', action), generated);
    const lock = JSON.parse(fs.readFileSync(path.join(project, 'solution-lock.json'), 'utf8'));
    assert.equal(lock.planDigest, reviewed.reviewDigest);
    assert.equal(lock.qualification.state, 'NOT_RUN');
    const extra = path.join(project, 'unexpected.txt');
    fs.writeFileSync(extra, 'Do not remove changed output.');
    await assert.rejects(call('rollback', action), { code: 'INSTALLER_BUILD_CONFLICT' });
    assert.equal(fs.readFileSync(extra, 'utf8'), 'Do not remove changed output.');
    fs.unlinkSync(extra);
    const rolled = await call('rollback', action);
    assert.equal(rolled.state, 'ROLLED_BACK');
    assert.equal(fs.existsSync(project), false);
    assert.deepEqual(await call('rollback', action), rolled);
    assert.deepEqual(await call('read', { runId }), rolled);
    assert.deepEqual(rolled.audit.map(row => row.state), ['REVIEWED', 'GENERATING', 'GENERATED', 'ROLLING_BACK', 'ROLLED_BACK']);
    assert.ok(!JSON.stringify(rolled).includes(source.root));
});
