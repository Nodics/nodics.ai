/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module wcms/test/wcmsPublicationWorkflowContract
 * @description Verifies Process-owned CMS approval and the authenticated Staged-to-Online publication handoff.
 * @layer test
 * @owner wcms
 * @override Extend workflow evidence while retaining the actual module authority and dispatch checks.
 */
const assert = require('assert');
const cmsDefaults = require('../../cms/config/properties').cms.publication;
const moduleService = require('../../../../nodics.foundation/modules/nService/src/service/module/defaultModuleService');
const transport = require('../../cms/src/service/publication/defaultCmsPublicationModuleTransportService');
class NodicsError extends Error {
    constructor(code, message) { super(message || code); this.code = code; }
}
global.CLASSES = { NodicsError: NodicsError };

const cmsManifest = require('../../cms/data/manifest.json');
const approval = require('../../cms/data/init-v001/records/process/cmsPublicationApprovalDefinitionData').definitions[0];
assert.strictEqual(cmsManifest.sections.cmsPublicationApproval.destinationRole, 'PROCESS');
assert.strictEqual(cmsManifest.sections.cmsPublicationApproval.installer, 'PROCESS_DEFINITION');
assert.strictEqual(approval.code, 'cmsPublicationApproval');
assert(approval.graph.nodes.some(node => node.action && node.action.operation === 'applyPublicationDecision'));
assert.strictEqual(require('../data/manifest.json').sections['init-v001'], undefined,
    'the superseded local Workflow import must not return');

global.SERVICE = {};

(async () => {
    const calls = [];
    const publication = {
        runtimeRole: 'STAGED',
        target: {
            ...cmsDefaults.target,
            connectionName: 'cmsOnline',
            connectionType: 'server',
            nodeId: 'online-node',
            timeoutMs: 1000,
            maxAttempts: 2
        }
    };
    const runtimeRole = { code: 'contentAuthoring', publication: 'STAGED' };
    const properties = { cms: { publication }, runtimeRole };
    global.CONFIG = { get: key => properties[key] };
    global.NODICS = {
        isModuleActive: name => name === 'cms',
        getInternalAuthToken: tenant => 'internal-' + tenant
    };
    SERVICE.DefaultModuleService = {
        ...moduleService,
        invokeLocalModule: () => assert.fail('Online deployment must use remote dispatch'),
        invokeRemoteModule: async options => {
            calls.push(options);
            return options.responseSelector({ code: 'SUC_SYS_00000', result: { version: 'target-release-a' } });
        }
    };
    const manifest = { code: 'release-a' };
    const request = { tenant: 'tenant-a', correlationId: 'approval-a' };
    const result = await transport.deploy({ manifest }, request);
    assert.deepStrictEqual(result, { version: 'target-release-a' });
    assert.strictEqual(calls.length, 1);
    const [outbound] = calls;
    assert.deepStrictEqual(outbound.targetAuthority, { publication: 'ONLINE' });
    assert.strictEqual(outbound.local, false);
    assert.strictEqual(outbound.connectionType, 'server');
    assert.strictEqual(outbound.moduleName, 'cms');
    assert.strictEqual(outbound.connectionName, 'cmsOnline');
    assert.strictEqual(outbound.nodeId, 'online-node');
    assert.strictEqual(outbound.header.Authorization, 'Bearer internal-tenant-a');
    assert.strictEqual(outbound.methodName, 'POST');
    assert.strictEqual(outbound.apiName, '/publication/target/deploy');
    assert.deepStrictEqual(outbound.requestBody, { tenant: 'tenant-a', correlationId: 'approval-a', manifest });
    assert.strictEqual(outbound.idempotencyKey, 'release-a');
    assert.strictEqual(outbound.timeoutMs, 1000);
    assert.strictEqual(outbound.maxAttempts, 2);

    runtimeRole.publication = 'ONLINE';
    await assert.rejects(() => transport.deploy({ manifest }, request), { code: 'CMS_PUBLICATION_SOURCE_ROLE_INVALID' });
    runtimeRole.publication = 'STAGED';
    publication.runtimeRole = 'ONLINE';
    await assert.rejects(() => transport.deploy({ manifest }, request), { code: 'CMS_PUBLICATION_SOURCE_ROLE_INVALID' });
    assert.strictEqual(calls.length, 1);

    console.log('WCMS approval-to-publication workflow contract validated');
})().catch(error => { console.error(error); process.exit(1); });
