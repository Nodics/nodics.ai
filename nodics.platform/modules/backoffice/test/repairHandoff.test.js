/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module repairHandoff.test
 * @description Require a scoped human claim and a single owner acknowledgement.
 * @owner backoffice
 * @layer test
 * @override Preserve the owner scope and the negative cases.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const harness = require('./support/repairEvidenceHarness');
const peer = require('../src/service/operations/defaultBackofficeRepairPeerService');
const properties = require('../config/properties');
global.CONFIG = {get:key=>properties[key]};
global.CLASSES = {NodicsError:Error};
test('only one receiver consumes a claim and lost response reconciliation cannot replay a mutation',async()=>{
 const {services} = harness();
 global.SERVICE = {...services,DefaultBackofficeRepairPeerService:peer,
    DefaultDeploymentModuleOwnershipService:{runtimeTopology:()=>['platform','stage'].map((serverCode,i)=>({
      projectCode:'project',environmentCode:'local',serverCode,modules:i?['media']:['backoffice'],
      runtimeRole:{publication:i?'STAGED':null},remoteModules:[]}))}};
 const request={tenant:'tenant',authData:{principalType:'human',tokenType:'access',tenant:'tenant',entCode:'enterprise',loginId:'employee'}};
 const repair={ownerModule:'media',operation:'media.repairObjects',action:'REPAIR_MEDIA_OBJECT_METADATA',dryRun:false,
    idempotencyKey:'repair-1',context:{reviewDigest:'b'.repeat(64)},targetIdentifiers:{sourceCode:'asset'}};
 const evidence=services.DefaultBackofficeRepairEvidenceService;
 const claim=await evidence.dispatch(await evidence.claim(request,repair),peer.receiver(repair));
 const accept=body=>evidence.acceptHandoff({...request,httpRequest:{body:{repair,phase:'accept',ticket:claim.ticket,...body}}});
 await assert.rejects(accept({ticket:'0'.repeat(64)}));
 await assert.rejects(accept({repair:{...repair,action:'other'}}));
 const pair=await Promise.allSettled([accept(),accept()]);
 assert.equal(pair.filter(r=>r.status==='fulfilled').length,1);
 const proof=pair.find(r=>r.value).value.token;
 await assert.rejects(accept({phase:'confirm',proof:claim.ticket}));
 assert.equal(await evidence.handoffResult(request,repair),undefined);
 await evidence.uncertain(claim);
 await assert.rejects(accept());
 await accept({phase:'confirm',proof});
 await assert.rejects(accept({phase:'confirm',proof}));
 assert.equal((await evidence.handoffResult(request,repair)).evidenceReference,repair.context.reviewDigest);
});

test('the remote owner returns a single confirmed effect over the original human transport',async()=>{
 const {services} = harness();
 const media = require('../../../../nodics.wcms/modules/media/src/service/defaultMediaReadinessRepairService');
 const evidence = services.DefaultBackofficeRepairEvidenceService;
 const request={tenant:'tenant',authData:{principalType:'human',tokenType:'access',tenant:'tenant',entCode:'enterprise',loginId:'employee'},
   httpRequest:{headers:{authorization:'Bearer employee-credential'}}};
 const repair={ownerModule:'media',...media.operations()[0],dryRun:false,idempotencyKey:'repair-2',
   context:{reviewDigest:'a'.repeat(64)},targetIdentifiers:{sourceCode:'asset'}};
 const topology=['platform','stage'].map((serverCode,i)=>({serverCode,projectCode:'project',environmentCode:'local',
   modules:i?['media']:['backoffice'],runtimeRole:{publication:i?'STAGED':null},remoteModules:[]}));
 let host=0,effects=0;
 const receiver={...media,checkProposal:async()=>{},executeRepair:async()=>{
   effects++;
   return {completionVerified:true,evidenceReference:repair.context.reviewDigest};
 }};
 global.CONFIG={get:key=>key==='runtimeRole'?topology[host].runtimeRole:properties[key]};
 global.SERVICE={...services,DefaultBackofficeApplicationInitializationService:require('../src/service/defaultBackofficeApplicationInitializationService'),
   DefaultMediaLibraryService:{identifier:value=>['asset','second'].includes(value),assertOperator:(req,permission)=>assert.equal(permission,'media.upload.create')},
   DefaultInfraService:{getValidatedBuildIdentity:()=>({...services.DefaultInfraService.getValidatedBuildIdentity(),server:topology[host].serverCode})},
   DefaultDeploymentModuleOwnershipService:{runtimeTopology:()=>topology},DefaultBackofficeRepairPeerService:peer,
   DefaultModuleService:{invokeModule:async call=>{
     const previous=host;
     assert.equal(call.secureTransport.required,true);
     assert.equal(call.followRedirects,false);
     assert.equal(call.maxAttempts,1);
     assert.equal(call.header.Authorization,request.httpRequest.headers.authorization);
     assert.equal(call.header['x-enterprise-code'],'enterprise');
     const forwarded={...request,httpRequest:{headers:call.header,body:JSON.parse(JSON.stringify(call.requestBody))}};
     try {
       host=call.moduleName==='media'?1:0;
       if (host) assert.deepEqual(call.targetAuthority,{server:'stage',publication:'STAGED'});
       const result=host?await receiver.receive(forwarded):await evidence.acceptHandoff(forwarded);
       return call.responseSelector({code:'SUC_SYS_00000',result});
     } finally { host=previous; }
   }}};
 const claim=await evidence.dispatch(await evidence.claim(request,repair),peer.receiver(repair));
 assert.equal((await peer.executeRepair(repair,request,claim.ticket)).completionVerified,true);
 await assert.rejects(peer.executeRepair(repair,request,claim.ticket));
 assert.equal(effects,1);
 const dispatcher=require('../src/service/operations/defaultBackofficeOperationalReadinessService');
 const submission={...request,readinessRepair:{...repair,available:true,eligibility:'MANUAL',
   idempotencyKey:'reviewed-repair-key',correlationId:'operator-2'}};
 assert.equal((await dispatcher.executeRepair(submission)).state,'REPAIR_LOCKED');
 submission.readinessRepair.targetIdentifiers={sourceCode:'second'};
 const result=await dispatcher.executeRepair(submission);
 assert.equal(result.state,'COMPLETED');
 assert.equal(result.receipt.durable,true);
 const replay=await dispatcher.executeRepair(submission);
 assert.equal(replay.receipt.receiptCode,result.receipt.receiptCode);
 assert.equal(effects,2);
 topology.push({...topology[1],serverCode:'other'});
 assert.equal(peer.receiver(repair),undefined);
});
