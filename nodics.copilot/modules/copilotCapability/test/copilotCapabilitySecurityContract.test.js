/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module copilotCapability/test/copilotCapabilitySecurityContract.test
 * @description Checks capability-level permission and mutation constraints during Copilot dispatch.
 * @layer test
 * @owner copilotCapability
 * @override Extend the copilotCapability test fixtures and expectations when this owner contract changes.
 */

'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const capability = require('../src/service/defaultCopilotCapabilityService');
const moduleRegistry = require('../src/service/defaultCopilotModuleRegistryCapabilityService');
const policy = require('../../copilotPolicy/src/service/defaultCopilotPolicyService');

test('capabilities enforce permission and mutation boundaries', async () => {
    const tool = { code: 'customer.list', permission: 'customer.read', riskClass: 'SENSITIVE_READ', handler: async () => ['ok'] };
    await assert.rejects(capability.invoke(tool, {}, { permissions: [] }), /COPILOT_CAPABILITY_FORBIDDEN/);
    assert.deepEqual(await capability.invoke(tool, {}, { permissions: ['customer.read'] }), ['ok']);
    await assert.rejects(capability.invoke(Object.assign({}, tool, { mutates: true }), {}, { permissions: ['customer.read'] }), /COPILOT_MUTATION_REQUIRES_GOVERNED_EXECUTION/);
});

test('capability catalogue and invocation use policy decisions when security context is present', async () => {
    let invoked = false;
    const tools = [
        { code: 'docs.public', permission: null, riskClass: 'PUBLIC_READ', public: true, mutates: false, handler: async () => 'public' },
        { code: 'data.export', permission: 'copilot.data.export', riskClass: 'EXPORT', export: true, mutates: false, handler: async () => { invoked = true; return 'export'; } },
        { code: 'product.create', permission: 'copilot.product.create', riskClass: 'CREATE', mutates: true, handler: async () => 'created' }
    ];
    const publicContext = policy.normalizeSecurityContext({ channel: 'PUBLIC' }, {});
    const publicTools = capability.listAllowed(tools, publicContext, { policyService: policy });
    assert.deepEqual(publicTools.map(tool => tool.code), ['docs.public']);
    assert.equal(publicTools[0].handler, undefined);
    await assert.rejects(capability.invoke(tools[1], {}, publicContext, { policyService: policy }), /COPILOT_CAPABILITY_FORBIDDEN/);
    assert.equal(invoked, false);
    const employeeContext = policy.normalizeSecurityContext({ channel: 'EMPLOYEE', actor: 'u1', tenant: 't1', permissions: ['copilot.data.export', 'copilot.product.create'] }, {});
    assert.deepEqual(await capability.invoke(tools[1], {}, employeeContext, { policyService: policy }), 'export');
    await assert.rejects(capability.invoke(tools[2], {}, employeeContext, { policyService: policy }), /COPILOT_MUTATION_REQUIRES_GOVERNED_EXECUTION/);
});

test('exports are bounded and neutralize spreadsheet formulas', () => {
    const csv = capability.renderExport([{ name: '=IMPORTXML("https://example.invalid")', count: 2 }], 'csv', { maximumRows: 10 });
    assert.match(csv.content, /"'=IMPORTXML/);
    const text = capability.renderExport([{ value: '+cmd' }], 'text', { maximumRows: 10 });
    assert.equal(text.content, "'+cmd");
    assert.throws(() => capability.renderExport([{}, {}], 'csv', { maximumRows: 1 }), /COPILOT_EXPORT_LIMIT_EXCEEDED/);
});

test('export format admission restricts the real renderer before delegation', async () => {
    const rows = [{ code: 'record' }];
    assert.equal(capability.renderExport(rows, 'text', { allowedExportFormats: ['text'] }).format, 'text');
    for (const allowedExportFormats of [[], ['csv'], ['xlsx', 'unknown'], null]) {
        await assert.rejects(capability.renderExportArtifact(rows, 'xlsx', { allowedExportFormats }),
            /COPILOT_EXPORT_FORMAT_UNSUPPORTED/);
    }
    assert.throws(() => capability.renderExport(rows, 'unknown', { allowedExportFormats: ['unknown'] }),
        /COPILOT_EXPORT_FORMAT_UNSUPPORTED/);
});

test('module registry capability uses authorized BackOffice state and fails before access when forbidden', async () => {
    const originalService = global.SERVICE;
    let invoked = false;
    global.SERVICE = { DefaultBackofficeRegistryService: { list: async () => {
        invoked = true;
        return { code: 'SUC_BOF_00002', data: { modules: { profile: [{ state: 'UP' }], cms: [{ state: 'UP' }, { state: 'DEGRADED' }] } } };
    } } };
    try {
        await assert.rejects(moduleRegistry.invoke('framework.modules.count', { authData: { permissions: [] } }, {}), /COPILOT_CAPABILITY_FORBIDDEN/);
        assert.equal(invoked, false);
        const counted = await moduleRegistry.invoke('framework.modules.count', { authData: { permissions: ['backoffice.registry.view'] } }, {});
        assert.equal(counted.count, 2);
        const listed = await moduleRegistry.invoke('framework.modules.list', { authData: { permissions: ['backoffice.registry.view'] } }, {});
        assert.deepEqual(listed.modules[0], { moduleName: 'cms', activeInstances: 2, states: ['DEGRADED', 'UP'] });
    } finally {
        global.SERVICE = originalService;
    }
});

test('registry reads distinguish a confirmed empty inventory from an unavailable response and retain original permission', async t => {
    const original = global.SERVICE;
    t.after(() => { global.SERVICE = original; });
    const valid = { code: 'SUC_BOF_00002', data: { modules: {} } };
    const request = { tenant: 'one', authData: { tenant: 'one', permissions: ['backoffice.registry.view'] } };
    let receipt = valid, reads = 0;
    global.SERVICE = { DefaultBackofficeRegistryService: { list: async () => { reads++; return receipt; } } };
    assert.equal((await moduleRegistry.snapshot(request, {})).count, 0);
    for (receipt of [null, {}, { ...valid, acknowledged: false }, { ...valid, failed: true },
        { ...valid, data: { ...valid.data, success: false } }, { ...valid, data: { modules: { profile: [{ state: {} }] } } }, { ...valid, code: 'ERR_BOF_00001' },
        { ...valid, data: { modules: { profile: null } } }]) {
        await assert.rejects(moduleRegistry.snapshot(request, {}), /COPILOT_CAPABILITY_UNAVAILABLE/);
    }
    const previous = reads;
    await assert.rejects(moduleRegistry.snapshot({ ...request, tenant: 'other' }, {}), /COPILOT_CAPABILITY_FORBIDDEN/);
    await assert.rejects(moduleRegistry.snapshot({ authData: { permissions: 'backoffice.registry.view' } }, {}),
        /COPILOT_CAPABILITY_FORBIDDEN/);
    assert.equal(reads, previous);
    SERVICE.DefaultBackofficeRegistryService.list = async () => { request.authData.permissions = []; return valid; };
    await assert.rejects(moduleRegistry.snapshot(request, {}), /COPILOT_CAPABILITY_FORBIDDEN/);
});

test('the permission-only extension path requires exact grants and returns rejected handler promises', async () => {
    const tool = { permission: 'example.read', handler() { throw new Error('owner could not read'); } };
    for (const permissions of ['unrelated.example.read', 'publish:*', {}]) {
        assert.deepEqual(capability.listAllowed([tool], { permissions }), []);
        await assert.rejects(capability.invoke(tool, {}, { permissions }), /COPILOT_CAPABILITY_FORBIDDEN/);
    }
    await assert.rejects(capability.invoke(tool, {}, { permissions: ['example.read'] }), /owner could not read/);
});
