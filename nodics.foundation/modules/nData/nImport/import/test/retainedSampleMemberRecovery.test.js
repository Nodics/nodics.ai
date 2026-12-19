/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module import/test/retainedSampleMemberRecovery
 * @description Verifies exact actor-bound partial Sample recovery, stale evidence rejection and interrupted progress.
 * @layer test
 * @owner import
 * @override Preserve negative cases whenever another installer supplies an independent member proof.
 */
const assert = require('node:assert/strict');
const test = require('node:test');
const service = require('../src/service/release/defaultDataReleaseExecutionService');
test('an original failed member installation can advance only with exact live proof and a single revision claim', async t => {
  const globals = { NODICS: global.NODICS, SERVICE: global.SERVICE };
  t.after(() => Object.assign(global, globals));
  const request = { tenant: 'partition', authData: { tenant: 'partition', entCode: 'enterprise', principalId: 'operator', principalType: 'human', tokenType: 'access' },
    releaseRequest: { dataType: 'sample', continuation: true } };
  const prerequisite = { releaseCode:'pack:assets', sectionCode:'assets', moduleName:'pack', dataType:'sample', version:'0.0.8', checksum:'a'.repeat(64) };
  const target = { releaseCode:'pack:gallery', sectionCode:'gallery', moduleName:'pack', dataType:'sample', version:'0.0.0', checksum:'b'.repeat(64),
    installer:'OWNED', lifecycle:'REFERENCE', selectionPolicy:'EXPLICIT', prerequisites:[{...prerequisite}] };
  const plan = { dataType:'sample',tenant:'partition',releases:[prerequisite,target] };
  let permitted=true, assetsCurrent=true, first=true, dispatches=0;
  let proof={label:'Complete verified set',binding:'b'.repeat(64),members:{},missing:['a','b']};
  const owner={ error:(code,message)=>Object.assign(new Error(message),{code}), clientActions:()=>permitted?['install']:[],
    publicReferenceReleases:()=>[],preparePlan:async()=>plan,configuration:()=>({installers:{OWNED:'Provider'}}),
    assertPrerequisiteReceipts:async()=>{if(!assetsCurrent)throw Error('prerequisite changed');},
    installationCode:(_,release)=>release.releaseCode,operationReleases:async()=>[],
    getInstallations:async()=>[structuredClone(receipt), ...(assetsCurrent ? [
      { ...prerequisite, code: prerequisite.releaseCode, status: 'CURRENT', tenant: plan.tenant, active: true }
    ] : [])],
    executePreparedPlan:async(_,selected)=>{
      dispatches++;assert.equal(service.executionIdentity(selected),row.code);
      const recovery=service.recoveryPreimage(selected);assert.equal(recovery.command.releaseCode,target.releaseCode);
      if(first){first=false;proof.members.a='c'.repeat(64);proof.missing=['b'];receipt.revision+=2;receipt.lastAttemptAt=new Date().toISOString();throw Error('interrupted after the first member');}
      Object.assign(receipt,{status:'CURRENT',checksum:target.checksum,version:target.version,runId:null});
    }};
  global.NODICS={getEnvironmentName:()=> 'project',getSelectedEnvironmentName:()=> 'local',getServerName:()=> 'staged'};
  global.SERVICE={DefaultDataReleaseService:owner,Provider:{proveRetainedFirstInstallMembers:async()=>structuredClone(proof)},
    DefaultIdentityGovernanceService:{getSystemAuthData:()=>({isSystem:true})}};
  const scope=service.scope(request,true), identity=service.identity(plan), hash=service.hash(identity);
  let row={code:'releaseExecution_'+service.hash([scope.key,hash]),active:true,scopeKey:scope.key, requestedBy:'operator', dataType:'sample',
    plan:identity,planHash:hash,steps:identity.releases.map((s,i)=>({...s,status:i?'RUNNING':'SKIPPED',runId:null})),status:'UNCERTAIN',revision:3,
    createdAt:'2026-01-01T00:00:00Z',updatedAt:'2026-01-01T00:01:00Z'};
  const receipt={...target,code:target.releaseCode,tenant:'partition',environment:'local',active:true,status:'FAILED',executionId:row.code,
    availableVersion:target.version,availableChecksum:target.checksum,version:undefined,checksum:undefined,revision:2,lastAttemptAt:'2026-01-01T00:00:30Z'};
  global.SERVICE.DefaultDataReleaseExecutionRecordService={save:async()=>assert.fail('fresh installation'),
    get:async input=>({code:'SUC_FIND_00000',result:Object.entries(input.query).every(([k,v])=>row[k]===v)?[structuredClone(row)]:[]}),
    update:async input=>{if(input.query.revision!==row.revision)return {code:'SUC_UPD_00000',result:{acknowledged:true,matchedCount:0,modifiedCount:0}};
      row={...row,...structuredClone(input.model),revision:row.revision+1};return {code:'SUC_UPD_00000',result:{acknowledged:true,matchedCount:1,modifiedCount:1}};}};
  const command=async()=> (await service.projectOwnedRecovery(request,row,true)).ownerRecovery?.command;
  Object.assign(request.releaseRequest,{executionCode:row.code,releaseCodes:[prerequisite.releaseCode,target.releaseCode],
    expectedReleases:{[prerequisite.releaseCode]:prerequisite.version,[target.releaseCode]:target.version}});
  const dispatch=cmd=>service.continue({...request,releaseRequest:{...request.releaseRequest,recoverOwnedMembers:cmd}},plan);
  const original=await command();assert.equal(original.expectedExecutionRevision,3);assert.equal(original.expectedInstallationRevision,2);
  for(const key of ['checksum','planHash','proofDigest'])await assert.rejects(dispatch({...original,[key]:'0'.repeat(64)}));
  for(const key of ['expectedExecutionRevision','expectedInstallationRevision'])await assert.rejects(dispatch({...original,[key]:9}));
  await assert.rejects(dispatch({...original,releaseCode:prerequisite.releaseCode}));
  for (const [key,value] of [['principalId','other'],['entCode','other'],['tenant','other']]) {
    await assert.rejects(service.continue({...request,authData:{...request.authData,[key]:value},
      releaseRequest:{...request.releaseRequest,recoverOwnedMembers:original}},plan));
  }
  permitted=false;await assert.rejects(dispatch(original));permitted=true;
  target.installer='OTHER';assert.equal(await command(),undefined);target.installer='OWNED';
  assetsCurrent=false;assert.equal(await command(),undefined);assetsCurrent=true;
  assert.equal(dispatches,0);
  const simultaneous=await Promise.allSettled([dispatch(original),dispatch(original)]);assert(simultaneous.some(r=>r.status==='fulfilled'), simultaneous.map(r=>r.reason?.message).join('; '));
  assert.equal(dispatches,1);assert.equal(row.status,'UNCERTAIN');await dispatch(original);assert.equal(dispatches,1);
  const retained=row.steps[1].recovery;
  const previousCommand=structuredClone(retained.command);
  retained.command.proofDigest='d'.repeat(64);assert.equal(await command(),undefined);retained.command=previousCommand;
  const next=await command();assert.equal(next.expectedExecutionRevision,5);assert.equal(next.expectedInstallationRevision,4);
  proof.members={};proof.missing=['a','b'];assert.equal(await command(),undefined);
  proof.members={a:'c'.repeat(64)};proof.missing=['b'];await dispatch(next);
  assert.deepEqual(row.steps[1].recovery.previousConfirmation.command,previousCommand);
  assert.equal(dispatches,2);assert.equal(row.status,'COMPLETED');assert.equal(row.steps[0].status,'SKIPPED');
  await dispatch(next);assert.equal(dispatches,2);assert.equal(await command(),undefined);
});
