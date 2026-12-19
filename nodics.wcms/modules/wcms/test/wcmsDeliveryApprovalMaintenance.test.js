/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
/**
 * @module wcms/test/wcmsDeliveryApprovalMaintenance
 * @description Verifies signed Enterprise resolution, exact CMS and Media adoption, permanent revocation and receiver-local receipt replay.
 * @owner wcms
 * @layer test
 * @override Extend owner fixtures when the signed maintenance contract changes.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const maintenance = require('../src/utils/deliveryApprovalMaintenance');
const nAuth = require('../../../../nodics.foundation/modules/nAuth/src/service/identity/defaultRuntimeReceiverApprovalService');
const imports = require('../../../../nodics.foundation/modules/nData/nImport/import/src/service/release/defaultDataReleaseService');

/** Builds an isolated canonical-plan and receipt port with the real nAuth source/tenant semantics. */
function fixture(t) {
    const globals = ['SERVICE', 'CONFIG', 'NODICS', 'CLASSES'];
    const before = new Map(globals.map(name => [name, Object.getOwnPropertyDescriptor(global, name)]));
    t.after(() => before.forEach((value, name) => value ? Object.defineProperty(global, name, value) : delete global[name]));
    const selection = { mode: 'preflight', token: 'sample-signed-operator', enterpriseCode: 'shop', projectCode: 'project',
        environmentCode: 'environment', serverCode: 'delivery', releaseCode: 'sample:reviewed', version: '0.0.0', checksum: '7'.repeat(64) };
    const receiver = { project: 'project', environment: 'environment', server: 'delivery' };
    const operator = { principalType: 'human', tokenType: 'access', entCode: 'shop', tenant: 'assigned', loginId: 'user' };
    const policies = [['cms', 'immutableDelivery', 'IMMUTABLE'], ['media', 'retainedPublication', 'RETAINED']].map(
        ([moduleName,scopeCode,mode]) => ({moduleName,scopeCode,action:'ADOPT',entries:[mode],digest:nAuth.digest([mode])}));
    const payload={contractVersion:1,receiver,tenant:'assigned',policies};
    const release={releaseCode:selection.releaseCode,moduleName:'sample',sectionCode:'reviewed',version:selection.version,
        checksum:selection.checksum,dataType:'sample',owningDomain:'wcms',installer:'RUNTIME_RECEIVER_APPROVALS',lifecycle:'REFERENCE',
        selectionPolicy:'EXPLICIT',destinationRole:'DELIVERY',declaredFiles:['runtimeReceiverApprovals.json'],prerequisites:[]};
    const plan={dataType:'sample',tenant:'assigned',releases:[release],referenceReleases:[],prerequisiteReferences:[]};
    const protectedRequests=new WeakSet();
    const state={metadata: {role:{code:'DELIVERY',publication:'ONLINE'},enabled:false},auth:operator,enterpriseTenant:'assigned',receipts:[],
        decisions:['ABSENT','ABSENT'],writes:0,verifications:0,skipReceipt:false,skipDecisions:false};
    global.CLASSES={NodicsError:class extends Error {constructor(code,message){super(message||code);this.code=code;}}};
    global.CONFIG={get:key=>({environment:{class:'LOCAL'},runtimeRole:state.metadata.role,
        apiExposure:{categories:{dataImport:{enabled:state.metadata.enabled}}}})[key]};
    global.NODICS={getServerName:()=>receiver.server,getEnvironmentName:()=>receiver.project,getSelectedEnvironmentName:()=>receiver.environment};
    global.SERVICE={
        DefaultLoggerService:{runSensitiveOperation:(request,callback)=>{protectedRequests.add(request);return callback();},
            assertSensitiveRequest:request=>assert(protectedRequests.has(request))},
        DefaultModuleService:{isLocalModuleActive:name=>['cms','media','import'].includes(name)},
        DefaultRequestHandlerPipelineService:{isApiExposureEnabled:()=>state.metadata.enabled},
        DefaultAuthorizationProviderService:{authorizeToken:async request=>{
            ++state.verifications; assert.equal(request.authToken,selection.token);
            if(state.verifications===2 && state.revokeDuringPreflight) throw new Error('operator revoked');
            if(state.verifications===2 && state.revokeDuringReplay) state.decisions[1]='REVOKED';
            return {code:'SUC_SYS_00000',result:state.auth};}},
        DefaultEnterpriseProviderService:{resolveEnterpriseTenant:async(code,request)=>{
            assert(protectedRequests.has(request));assert.equal(request.authToken,selection.token);
            assert.equal(code,request.entCode);assert.equal(code,state.auth.entCode);assert.equal(request.tenant,state.auth.tenant);
            assert.deepEqual(request.authData,state.auth);return state.enterpriseTenant;
        }},
        DefaultRuntimeReceiverApprovalService:{...nAuth,operator:request=>{
            assert.equal(request.tenant,'assigned');
            if(state.missingPermissions)throw new CLASSES.NodicsError('ERR_AUTH_00003');
            return request.authData;}},
        DefaultDataReleaseService:{...imports,configuration:()=>({installers:{RUNTIME_RECEIVER_APPROVALS:'DefaultRuntimeReceiverApprovalService'}}),
            preparePlan: async request=>{assert.deepEqual(request.releaseRequest,{dataType:'sample',releaseCodes:['sample:reviewed'],
                expectedReleases:{'sample:reviewed':'0.0.0'}});return plan;},
            readContributionPayload:async()=>payload,
            getInstallations:async()=>state.receipts,
            preflight:async()=>({code:'SUC_IMP_00000',data:{tenant:'assigned',validation:{ready:!state.decisions.includes('REVOKED'),validationOnly:true,importExecuted:false},
                contributionPlans:[{releaseCode:selection.releaseCode,ready:!state.decisions.includes('REVOKED'),policies:2,
                    approvalStates:policies.map((p,i)=>({moduleName:p.moduleName,scopeCode:p.scopeCode,status:state.decisions[i],
                        digest:state.decisions[i]==='ABSENT'?null:p.digest}))}]}}),
            execute:async function(request,selected){
                assert.equal(selected,plan);assert.equal(request.tenant,state.enterpriseTenant);++state.writes;
                if(!state.skipDecisions)state.decisions=['APPROVED','APPROVED'];
                if(!state.skipReceipt)state.receipts=[{code:this.installationCode(request.tenant,release),active:true,tenant:request.tenant,
                    environment:selection.environmentCode,moduleName:release.moduleName,sectionCode:release.sectionCode,releaseCode:release.releaseCode,
                    dataType:'sample',destinationRole:release.destinationRole,status:'CURRENT',availableChecksum:release.checksum,
                    availableVersion:release.version,checksum:release.checksum,version:release.version}];
                return {code:'SUC_IMP_00000'};
            }
        },
    };
    return {selection,state,payload,plan,release};
}

test('one signed Enterprise reaches its Profile tenant, adopts through nImport, and replays the same receipt', async t => {
    const {selection,state}=fixture(t);
    const pre=await maintenance.run(selection);
    assert.equal(pre.ready,true); assert.equal(pre.receipt.status,'ABSENT');assert.equal(state.writes,0);
    const adopted=await maintenance.run({...selection,mode:'execute'});
    assert.equal(adopted.status,'ADOPTED');assert.equal(adopted.receipt.status,'CURRENT');
    assert.deepEqual(adopted.policies.map(x=>x.status),['APPROVED','APPROVED']);
    assert(!JSON.stringify(adopted).includes(selection.token));
    assert.equal((await maintenance.run({...selection,mode:'execute'})).status,'CURRENT');
    assert.equal(state.writes,1);
    state.verifications=0;state.revokeDuringReplay=true;
    await assert.rejects(maintenance.run({...selection,mode:'execute'}),/replay/);
    assert.equal(state.writes,1);
    assert.equal((await maintenance.run(selection)).ready,false);
    await assert.rejects(maintenance.run({...selection,mode:'execute'}));assert.equal(state.writes,1);
});

test('a portable delivery Sample requires both owners on the unique closed Online receiver', async t => {
    const { selection, payload, state } = fixture(t);
    payload.contractVersion = 3;
    delete payload.receiver;
    const local = { projectCode: selection.projectCode, environmentCode: selection.environmentCode, serverCode: selection.serverCode,
        runtimeRole: state.metadata.role, modules: ['cms', 'media'], remoteModules: [] };
    const topology = [local];
    SERVICE.DefaultDeploymentModuleOwnershipService = { runtimeTopology: () => topology };
    assert.equal((await maintenance.run(selection)).ready, true);
    topology.push({ ...local, serverCode: 'other', modules: ['media'] });
    await assert.rejects(maintenance.run(selection), /selection/);
    assert.equal(state.writes, 0);
});

test('a foreign actor, changed Enterprise tenant, missing permissions or changed authorization cannot execute', async t => {
    const {state,selection}=fixture(t);const execute={...selection,mode:'execute'};
    for(const key of [{principalType:'service'},{tenant:'foreign'},{entCode:'other'},{isSystem:true},{runtimeScope:{}}]) {
        const actor=state.auth;state.auth={...actor,...key};
        await assert.rejects(maintenance.run(execute));state.auth=actor;
    }
    state.enterpriseTenant='other';await assert.rejects(maintenance.run(execute));state.enterpriseTenant='assigned';
    state.missingPermissions=true;await assert.rejects(maintenance.run(execute));state.missingPermissions=false;
    state.verifications=0;state.revokeDuringPreflight=true;await assert.rejects(maintenance.run(execute));
    assert.equal(state.writes,0);
});

test('extra tenant or import inputs, changed source pins, wrong receipt and wider selectors fail closed', async t => {
    const {selection,state,payload,plan,release}=fixture(t);const execute={...selection,mode:'execute'};
    for (const replacement of [{tenant:'assigned'},{authData:state.auth},{checksum:'8'.repeat(64)},
        {version:'0.0.1'},{serverCode:'other'},{mode:'force'},{path:'/tmp/prepared'}]) {
        await assert.rejects(maintenance.run({...execute,...replacement}));
    }
    state.metadata.enabled=true;await assert.rejects(maintenance.run(execute));state.metadata.enabled=false;
    state.metadata.role.publication='STAGED';await assert.rejects(maintenance.run(execute));state.metadata.role.publication='ONLINE';
    plan.releases.push(release);await assert.rejects(maintenance.run(execute));plan.releases.pop();
    release.declaredFiles.push('other.js');await assert.rejects(maintenance.run(execute));release.declaredFiles.pop();
    const p=payload.policies[0];payload.policies[0]={...p,action:'REVOKE'};await assert.rejects(maintenance.run(execute));
    payload.policies[0]={...p,moduleName:'other'};await assert.rejects(maintenance.run(execute));payload.policies[0]=p;
    payload.tenant='other';await assert.rejects(maintenance.run(execute));payload.tenant='assigned';
    assert.equal(state.writes,0);
    state.skipReceipt=true;await assert.rejects(maintenance.run(execute),/readback/);
    state.skipReceipt=false;state.skipDecisions=true;state.decisions=['ABSENT','ABSENT'];
    await assert.rejects(maintenance.run(execute),/readback/);
    state.receipts[0].tenant='other';await assert.rejects(maintenance.run(execute),/receipt/);
});

test('Online protects each tenant without a baseline grant and honors local revocation', async t => {
    fixture(t);
    const cms = require('../../cms/src/service/delivery/defaultCmsDeliveryService');
    const media = require('../../media/src/service/publication/defaultMediaRetainedPublicationService');
    const lifecycle = { ...require('../../media/src/service/storage/defaultMediaLifecycleCoordinationService'), isVersioned: () => false };
    const stores = new Map();
    global.CONFIG = { get: key => ({
        runtimeRole: { publication: 'ONLINE', code: 'DELIVERY' }, defaultTenant: 'baseline',
        cms: { publication: { runtimeRole: 'ONLINE', enabled: null } },
        media: { publication: { runtimeRole: 'ONLINE', versionProviderEnabled: null } },
    })[key] };
    NODICS.getModule = moduleName => ({ rawSchema: { [moduleName+'RuntimeReceiverApproval']: {
        runtimeReceiverApprovalScopes: { [moduleName === 'cms' ? 'immutableDelivery' : 'retainedPublication']: null },
    } } });
    SERVICE.DefaultRuntimeReceiverApprovalService = nAuth;
    SERVICE.DefaultMediaRetainedPublicationService = media;
    SERVICE.DefaultIdentityGovernanceService = { getSystemAuthData: () => ({ isSystem: true }) };
    for (const owner of ['Cms', 'Media']) {
        SERVICE['Default'+owner+'RuntimeReceiverApprovalService'] = { get: async input => {
            nAuth.guardRead(input);
            const row = stores.get(input.query.code);
            return { code: 'SUC_FIND_00000', result: row ? [row] : [], count: row ? 1 : 0 };
        } };
    }
    const request = { tenant: 'newTenant', authData: { tenant: 'newTenant' } };
    assert.equal(await cms.immutableDelivery(request), true); assert.equal(await media.isEnabled(request), true);
    const source = { moduleName: 'reference', releaseCode: 'reference:approved', version: '0.0.0', checksum: '1'.repeat(64) };
    function set(tenant, moduleName, scopeCode, value, status) {
        const scope = nAuth.scope(tenant, moduleName, scopeCode);
        stores.set(scope.code, { code: scope.code, tenant, scopeCode, receiver: scope.receiver, status,
            active: status === 'APPROVED', entries: [value], digest: nAuth.digest([value]), adoptedBy: 'operator',
            adoptionSource: source, ...(status === 'REVOKED' ? { revokedBy: 'reviewer', revocationSource: source } : {}) });
    }
    for (const status of ['APPROVED','REVOKED']) {
        set('baseline','cms','immutableDelivery','IMMUTABLE',status);
        set('baseline','media','retainedPublication','RETAINED',status);
        assert.equal(await cms.immutableDelivery(request), true);
        assert.equal(await media.isEnabled(request), true);
        await assert.rejects(lifecycle.assertPhysicalCleanup(request), { code: 'ERR_MED_00019' });
    }
    set('newTenant','cms','immutableDelivery','IMMUTABLE','APPROVED');
    set('newTenant','media','retainedPublication','RETAINED','APPROVED');
    assert.equal(await cms.immutableDelivery(request),true);assert.equal(await media.isEnabled(request),true);
    set('newTenant','cms','immutableDelivery','IMMUTABLE','REVOKED');
    set('newTenant','media','retainedPublication','RETAINED','REVOKED');
    await assert.rejects(cms.immutableDelivery(request), { code: 'ERR_CMS_00090' });
    await assert.rejects(media.isEnabled(request), { code: 'ERR_MED_00014' });
    await assert.rejects(lifecycle.assertPhysicalCleanup(request), { code: 'ERR_MED_00019' });
});
