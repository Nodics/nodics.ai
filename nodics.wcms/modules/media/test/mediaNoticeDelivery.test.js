/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module mediaNoticeDelivery.test
 * @description Verify exact in-app rights notice and version-specific receipt.
 * @owner media
 * @layer test
 * @override Preserve the owner scope and the negative cases.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const owner = require('../src/service/storage/defaultMediaLifecycleCoordinationService');
test('only the intended reviewer can acknowledge the current exact use and renewal supersedes it',async()=>{
 const request={tenant:'partition',authData:{entCode:'e'},mediaCode:'new',rightsNotice:{leadDays:3,recipient:'employee'}};
 const evidence={checksum:'abc',licenseExpiresAt:new Date(Date.now()+86400000).toISOString(),targetCode:'page'};
 let reference={code:'use',ownerCode:'page',enterpriseCode:'e',mediaCode:'old',status:'INACTIVE',evidence:{checksum:'def'}};
 owner.scheduleRightsNotice(request,reference,evidence,'reviewer');
 assert.equal(evidence.previousUse.mediaCode,'old');
 reference={...reference,mediaCode:'new',evidence};
 let login='other',writes=0;
 global.SERVICE={DefaultMediaLibraryService:{inScope:()=>true}};
 const service={...owner,referenceDecision:async()=>({login,reference,verify(){}}),load:async()=>({checksum:'abc'}),
     persistReference:async(q,prior,next)=>{writes++;reference=next;}};
 await assert.rejects(service.rightsNotice(request));
 login='employee';
 const first=await service.rightsNotice(request);
 assert.equal(writes,0);
 await assert.rejects(service.rightsNotice({...request,acknowledge:'stale'}));
 const read=()=>service.rightsNotice({...request,acknowledge:first.digest});
 assert.deepEqual(await read(),await read());
 assert.equal(writes,1);
 const next={...evidence,approvalTimestamp:new Date().toISOString()};
 owner.scheduleRightsNotice(request,reference,next,'reviewer');
 reference.evidence=next;
 await assert.rejects(read());
});

test('due rights are discoverable only by the authorized recipient without exposing the asset or writing a receipt',async()=>{
 const authData={tenant:'t',principalType:'human',tokenType:'access',entCode:'shop',loginId:'reviewer'};
 const request={tenant:'t',authData};
 const notice={recipient:'reviewer',mediaCode:'photo',checksum:'abc',dueAt:new Date(Date.now()-1000).toISOString(),
     licenseExpiresAt:new Date(Date.now()+60000).toISOString()};
 const row={code:'image',active:true,status:'ACTIVE',enterpriseCode:'shop',ownerCode:'page',mediaCode:'photo',
     evidence:{rightsNotice:notice,checksum:'abc',targetCode:'page',licenseExpiresAt:notice.licenseExpiresAt}};
 global.SERVICE={DefaultMediaLibraryService:{identifier:code=>typeof code==='string',assertOperator:(_,permission)=>{
   assert.equal(permission,'media.reference.lifecycle.manage');
 }},DefaultMediaReferenceService:{get:async({query})=>{
   assert.equal(query.enterpriseCode,'shop');
   assert.equal(query['evidence.rightsNotice.recipient'],'reviewer');
   return {result:[row]};
 }}};
 assert.deepEqual(await owner.dueRightsNotices(request),{records:[{referenceCode:'image',licenseExpiresAt:notice.licenseExpiresAt}],next:null});
 await assert.rejects(owner.dueRightsNotices({...request,after:'image'}));
 notice.recipient='other';
 await assert.rejects(owner.dueRightsNotices(request));
 assert.equal(notice.receipt,undefined);
});
