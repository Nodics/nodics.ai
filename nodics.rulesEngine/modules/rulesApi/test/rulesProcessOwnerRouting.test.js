/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
/**
 * @module rulesApi/test/rulesProcessOwnerRouting
 * @description Offline Rules approval and claim routing with original signed scope.
 * @layer test
 * @owner rulesApi
 * @override Extend the rulesApi test fixtures and expectations when this owner contract changes.
 */
const {test}=require('node:test'), assert=require('node:assert/strict');
const service=require('../src/service/defaultRuleApprovalService');
const controller=require('../src/controller/defaultRuleProcessActionController');
function fixture(t) {
    const saved={CONFIG:global.CONFIG,SERVICE:global.SERVICE};t.after(()=>Object.assign(global,saved));
    const settings=structuredClone(require('../config/properties').rulesEngine);
    for(const name of ['processTarget','actionAuthority']) settings.approval[name].connectionName='relocatedWorkflow';
    global.CONFIG={get:()=>settings};const calls=[];
    const auth={runtimeInstanceId:'workflow-instance',entCode:'signed-enterprise'};
    global.SERVICE={DefaultRuleApprovalService:service,
        DefaultServiceTokenService:{requireRuntimePrincipal:(request,module)=>{assert.equal(module,'workflow');assert.equal(request.authData,auth);return auth;}},
        DefaultProcessRuntimeLifecycleService:{startInstance:()=>{throw Error('unguarded service-presence shortcut');}},
        DefaultModuleService:{invokeModule:async input=>{calls.push(input);return {instance:{code:'approved-instance'}};}}};
    const request={tenant:'tenant',authorization:'Bearer original',authData:auth,httpRequest:{body:{instanceCode:'rules-instance',executionCode:'00000000-0000-4000-8000-000000000001'}}};
    return {settings,calls,request};
}
test('Rules start and claim use exact Workflow APIs and publication pins with distinct credentials',async t=>{
    const f=fixture(t), original=structuredClone(f.request.authData);
    const pins={publication:'OPERATIONAL',server:'combined',environment:'selected'};
    f.settings.approval.processTarget.targetAuthority=pins;
    f.settings.approval.actionAuthority.targetAuthority=pins;
    const operation={definitionCode:'rulesPolicyApproval',instanceCode:'rules-instance',context:{requestedBy:'maker'}};
    await service.startProcess(f.request,operation);
    await controller.claimExecution(f.request);
    for(const call of f.calls){assert.equal(call.moduleName,'workflow');assert.equal(call.local,false);assert.equal(call.maxAttempts,1);assert.deepEqual(call.targetAuthority,pins);assert.equal(call.tenant,'tenant');}
    assert.equal(f.calls[0].apiName,'/instances');assert.equal(f.calls[0].header.Authorization,'Bearer original');assert.equal(f.calls[0].requestBody,operation);
    assert.equal(f.calls[1].apiName,'/instances/rules-instance/actions/claim');assert.equal(f.calls[1].header,undefined,'claim uses existing internal auth, never human bearer');
    assert.deepEqual(f.calls[1].requestBody,{executionCode:f.request.httpRequest.body.executionCode,actionKey:'rulesApi.applyDecision',sourceRuntimeInstanceId:'workflow-instance'});
    assert.deepEqual(f.request.authData,original);
});
test('Rules rejects retired/malformed selectors and missing original start bearer before dispatch',async t=>{
    const f=fixture(t);
    for(const authority of [{runtimeRole:'PROCESS'},{publication:'STAGED'},{publication:'OPERATIONAL',server:''},{publication:'OPERATIONAL',runtimeRole:'PROCESS'}]) {
        f.settings.approval.processTarget.targetAuthority=authority;f.settings.approval.actionAuthority.targetAuthority=authority;
        assert.throws(()=>service.startProcess(f.request,{}),/authority/);
        await assert.rejects(controller.claimExecution(f.request),/authority/);
    }
    f.settings.approval.processTarget.targetAuthority={publication:'OPERATIONAL'};
    delete f.request.authorization;assert.throws(()=>service.startProcess(f.request,{}),/authenticated requester/);
    assert.equal(f.calls.length,0);
});
test('Rules claims reject injected decision bodies and preserve signed principal denial',async t=>{
    const f=fixture(t);f.request.httpRequest.body.decision={approved:true};
    await assert.rejects(controller.claimExecution(f.request),/handle is invalid/);
    SERVICE.DefaultServiceTokenService.requireRuntimePrincipal=()=>{throw Error('signed scope denied');};
    await assert.rejects(controller.claimExecution(f.request),/signed scope denied/);assert.equal(f.calls.length,0);
});
test('Rules derives both connections from the exact Operational Workflow receiver and preserves explicit selection', async t => {
    const f = fixture(t);
    const authority = { publication: 'OPERATIONAL', environment: 'selected', server: 'combined' };
    for (const target of Object.values(f.settings.approval).filter(value => value?.targetAuthority)) {
        target.targetAuthority = authority;
        target.connectionName = null;
    }
    const resolutions = [];
    SERVICE.DefaultDeploymentModuleOwnershipService = { staticModuleReceiver: (moduleName, targetAuthority) => {
        resolutions.push({ moduleName, targetAuthority });
        return { connectionName: 'process' };
    } };
    await service.startProcess(f.request, {});
    await controller.claimExecution(f.request);
    assert.deepEqual(resolutions, Array.from({ length: 2 }, () => ({ moduleName: 'workflow', targetAuthority: authority })));
    assert.equal(f.calls[0].header.Authorization, 'Bearer original');
    assert.equal(f.calls[1].header, undefined);
    for (const call of f.calls) {
        assert.equal(call.connectionName, 'process');
        assert.equal(call.local, false);
        assert.deepEqual(call.targetAuthority, authority);
        assert.deepEqual(call.secureTransport, { required: true });
        assert.equal(call.followRedirects, false);
    }
    SERVICE.DefaultDeploymentModuleOwnershipService.staticModuleReceiver = () => undefined;
    assert.throws(() => service.startProcess(f.request, {}), /authority is unavailable/);
    await assert.rejects(controller.claimExecution(f.request), /authority is unavailable/);
    assert.equal(f.calls.length, 2);
    f.settings.approval.processTarget.connectionName = 'reviewedCustomAlias';
    await service.startProcess(f.request, {});
    assert.equal(f.calls[2].connectionName, 'reviewedCustomAlias');
});

test('Rules refuses contradictory Process decisions before any policy transition or replay', async t => {
    const {request} = fixture(t);
    SERVICE.DefaultRuleDefinitionLifecycleService = { requireRuleSet: async () => ({
        code: 'SAMPLE', status: 'DRAFT', approval: { processInstanceCode:'approved-instance', draftRevision: 1, status: 'PENDING' }
    }) };
    const instance = { code: 'approved-instance', context: { ruleSetCode: 'SAMPLE', draftRevision: 1 } };
    for (const decision of [{ approved: false, action: 'APPROVE' }, { approved: true, action: 'REJECT' }, {}]) {
        await assert.rejects(service.applyProcessDecision(request, { instance, decision }), /decision is invalid/);
    }
});

test('Rules binds the decision to the submitted policy revision, original employee and Enterprise', async t => {
    const {request} = fixture(t);
    const instance = { code: service.instanceCode('SAMPLE', 1), version: 2, definitionCode: 'rulesPolicyApproval',
        context: { ruleSetCode: 'SAMPLE', draftRevision: 1, consumerModule: 'order', policyType: 'ELIGIBILITY',
            scopeType: 'ENTERPRISE', scopeCode: 'business', correlationId: 'original-review', requestedBy: 'author', enterpriseCode: 'business' } };
    const approval = { status: 'APPROVED', processDefinitionCode: instance.definitionCode, processInstanceCode: instance.code,
        draftRevision: 1, processVersion: 2, enterpriseCode: 'business', requestedBy: 'author', correlationId: 'original-review' };
    const row = { ...instance.context, code: 'SAMPLE', approval, status: 'PUBLISHED' };
    SERVICE.DefaultRuleDefinitionLifecycleService = { requireRuleSet: async () => row };
    const execution = { instance, taskCode: 'review', actor: 'employee', decision: { approved: true },
        reviewedSubject: { tenant: request.tenant, enterpriseCode: 'business', actor: 'employee', taskCode: 'review' } };
    assert.equal((await service.applyProcessDecision(request, execution)).status, 'COMPLETED');
    for (const replacement of [{ enterpriseCode: 'elsewhere' }, { actor: 'another' }, { tenant: 'another' }, { taskCode: 'other' }])
        await assert.rejects(service.applyProcessDecision(request, { ...execution, reviewedSubject: { ...execution.reviewedSubject, ...replacement } }));
    for (const change of [{ consumerModule: 'other' }, { scopeCode: 'other' }, { requestedBy: 'other' }, { correlationId: 'other' }])
        await assert.rejects(service.applyProcessDecision(request, { ...execution, instance: { ...instance, context: { ...instance.context, ...change } } }));
    delete approval.processVersion;
    await assert.rejects(service.applyProcessDecision(request, execution));
    assert.equal((await service.applyProcessDecision(request, { ...execution, reviewedSubject: undefined })).status, 'COMPLETED');
});

test('a completed Rules decision propagates a failing caller callback exactly once', async t => {
    const f = fixture(t);
    SERVICE.DefaultIdentityGovernanceService = { getSystemAuthData: () => ({}) };
    SERVICE.DefaultRuleApprovalService = { ...SERVICE.DefaultRuleApprovalService, applyProcessDecision: async () => 'REVIEWED' };
    const failure = new Error('caller completion refused');
    let completions = 0;
    await assert.rejects(controller.applyDecision(f.request, (error, result) => {
        completions++;
        assert.ifError(error);
        assert.equal(result.result, 'REVIEWED');
        throw failure;
    }), error => error === failure);
    assert.equal(completions, 1);
});

test('pending approval requires the confirmed original Workflow start and one source draft update', async t => {
    const {request} = fixture(t);
    const lifecycle = require('../../rulesDefinition/src/service/defaultRuleDefinitionLifecycleService');
    const current = {code:'SAMPLE', status:'DRAFT', draftRevision:2, consumerModule:'sample',
        policyType:'SCORE', scopeType:'DOMAIN', scopeCode:'TEST'};
    const calls = [];
    SERVICE.DefaultRuleDefinitionLifecycleService = {...lifecycle,
        requireRuleSet:async () => current, validateRuleSetDraft:async () => {}, assertCurrentSimulation:async () => {}};
    SERVICE.DefaultRuleSetService = {update:async input => {
        assert.equal(input.query.draftRevision,2);
        assert.equal(input.tenant,request.tenant);
        calls.push(input);
        return {code:'SUC_UPD_00000',result:{modifiedCount:1,matchedCount:1}};
    }};
    SERVICE.DefaultRuleAuditService = {record:async () => {}};
    const receipt = operation => ({code:'SUC_PROCESS_00007',data:{instance:{code:operation.instanceCode,
        definitionCode:operation.definitionCode, startCompleted:true,status:'WAITING',context:operation.context}}});
    for (const project of [() => undefined, op => ({...receipt(op),failed:true}),
        op => ({...receipt(op),code:'ERR_PROCESS_00001'}),
        op => ({code:'SUC_PROCESS_00000',data:{instance:{...receipt(op).data.instance,context:{}}}})]) {
        SERVICE.DefaultModuleService.invokeModule = async input => project(input.requestBody);
        await assert.rejects(service.submit(request), /Process start could not be confirmed/);
    }
    assert.equal(calls.length,0);
    SERVICE.DefaultModuleService.invokeModule = async input => receipt(input.requestBody);
    assert.equal((await service.submit(request)).data.processInstanceCode,service.instanceCode('SAMPLE',2));
    let audits = 0;
    SERVICE.DefaultRuleAuditService.record = async () => audits++;
    SERVICE.DefaultRuleSetService.update = async () => ({result:{modifiedCount:0}});
    await assert.rejects(service.submit(request), /draft write could not be confirmed/);
    assert.equal(audits,0);
    current.approval = {status:'REJECTED', draftRevision:2};
    await assert.rejects(service.submit(request), /Revise the rejected/);
});
