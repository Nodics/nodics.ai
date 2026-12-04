/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/test/cmsPublicationWorkflowService.test
 * @description Exercises publication approval requests and immutable CMS delivery through the selected
 *   Process workflow.
 * @layer test
 * @owner cms
 * @override Extend the cms test fixtures and expectations when this owner contract changes.
 */

/** Validates bounded, authenticated, idempotent Staged-to-Process approval submission. */
const assert = require('assert');
const publicationDefaults = require('../config/properties').cms.publication;
assert.strictEqual(publicationDefaults.enabled, null, 'The exact receiver approval governs immutable delivery');
assert.strictEqual(publicationDefaults.workflow.target.connectionName, null, 'Deployment chooses Process connection');
assert.strictEqual(publicationDefaults.target.connectionName, null, 'Deployment chooses Online connection');
class NodicsError extends Error { constructor(code, message) { super(message); this.code = code; } }
global.CLASSES = { NodicsError: NodicsError };
let role = 'STAGED';
global.CONFIG = { get: key => key === 'cms' ? { publication: { runtimeRole: role, workflow: { target: {
    moduleName: 'workflow', publication: 'OPERATIONAL', connectionName: 'process', connectionType: 'abstract', timeoutMs: 1000, maxAttempts: 2
} } } } : key === 'runtimeRole' ? { code: 'RENAMED_CMS', publication: role } : undefined };
global.NODICS = { isModuleActive: name => name === 'cms', getInternalAuthToken: () => 'service-token' };
let descriptor;
global.SERVICE = { DefaultModuleService: {
    ...require('../../../../nodics.foundation/modules/nService/src/service/module/defaultModuleService'),
    invokeModule: async input => {
        descriptor = input;
        return input.responseSelector({ result: { instance: { code: 'approval-1' } } });
    }
} };
const service = require('../src/service/publication/defaultCmsPublicationWorkflowService');
const request = { tenant: 'default', environment: 'local', correlationId: 'correlation-1',
    authData: { loginId: 'creator-a', tenant: 'default', enterpriseCode: 'enterprise-a' } };
const publication = { code: 'home-v2', revision: 4, sourceVersion: '0', tenantCode: 'default',
    enterpriseCode: 'enterprise-a', profileCode: 'nexus', siteCode: 'site', catalogCode: 'catalog' };
service.requestApproval(publication, request).then(async result => {
    const delivery = require('../src/service/delivery/defaultCmsDeliveryService');
    assert.strictEqual(await delivery.immutableDelivery(request), false, 'Without receiver admission or an explicit opt-in the source remains mutable');
    assert.strictEqual(result.instance.code, 'approval-1');
    assert.deepStrictEqual(descriptor.targetAuthority, { publication: 'OPERATIONAL' });
    assert.strictEqual(descriptor.connectionName, 'process');
    assert.strictEqual(descriptor.apiName, '/instances/publication-approval');
    assert.strictEqual(descriptor.idempotencyKey, 'home-v2:4');
    assert.strictEqual(descriptor.header.Authorization, 'Bearer service-token');
    assert.strictEqual(descriptor.requestBody.tenantCode, 'default');
    assert.strictEqual(descriptor.requestBody.enterpriseCode, 'enterprise-a');
    assert.strictEqual(descriptor.requestBody.environmentCode, 'local');
    assert.strictEqual(descriptor.requestBody.profileCode, 'nexus');
    assert.strictEqual(descriptor.requestBody.requestedBy, 'creator-a');
    assert.throws(() => service.requestApproval(Object.assign({}, publication, { tenantCode: 'other' }), request),
        /tenant scope is invalid/);
    assert.throws(() => service.requestApproval(Object.assign({}, publication, { enterpriseCode: 'enterprise-b' }), request),
        /enterprise scope is invalid/);
    const native = {...request, authData:{ tokenType:'access', principalType:'human', loginId:'creator-a',
        principalId:'employee-code', tenant:'default', entCode:'enterprise-a' },
        httpRequest:{headers:{ authorization:'Bearer employee-original' },body:{requestedBy:'forged'}}};
    const pending = {...publication, state:'PENDING_APPROVAL', requestedBy:'employee-code'};
    pending.workflowRef = service.reference(pending);
    SERVICE.DefaultPublicationLifecycleService = {getActor: r => r.authData.principalId};
    const evidence = service.approvalEvidence(pending,native);
    assert.deepEqual(evidence.cmsEmployee, {requestedBy:'creator-a',requestedActor:'employee-code',
        tenantCode:'default',enterpriseCode:'enterprise-a'});
    pending.auditTrail = [{toState:'PENDING_APPROVAL', revision:pending.revision,
        details:{workflow:{instanceCode:pending.workflowRef,...evidence}}}];
    await service.requestApproval(pending,native);
    assert.equal(descriptor.header.Authorization,'Bearer service-token');
    assert.equal(descriptor.header.accesstoken,undefined);
    assert.equal(descriptor.requestBody.authToken,'employee-original');
    assert.equal(descriptor.requestBody.requestedBy,'creator-a');
    assert.equal(descriptor.requestBody.enterpriseCode,'enterprise-a');
    assert.equal(JSON.stringify([evidence,pending]).includes('employee-original'),false);
    const duplicate={...pending,auditTrail:[...pending.auditTrail,...pending.auditTrail]};
    assert.throws(()=>service.requestApproval(duplicate,native),{code:'ERR_PUB_00004'});
    for(const change of [{entCode:'other'},{tenant:'other'},{loginId:'other'},{tokenType:'service'}]) {
        assert.throws(()=>service.requestApproval(pending,{...native,authData:{...native.authData,...change}}));
    }
    assert.throws(()=>service.approvalEvidence(pending,{...native,httpRequest:{headers:{}}}),{code:'ERR_AUTH_00003'});
    role = 'ONLINE';
    assert.throws(() => service.requestApproval(publication, request), /only from CMS Staged/);
    console.log('CMS publication workflow submission validated');
}).catch(error => { console.error(error); process.exit(1); });
