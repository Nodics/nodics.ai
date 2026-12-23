/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module customerReleaseDecision.test
 * @description Preserve the original version, permission and active reference protections for staff review.
 * @owner media
 * @layer test
 * @override Preserve the owner scope and the negative cases.
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const lifecycle=require('../src/service/storage/defaultMediaLifecycleCoordinationService');
test("review binds the actual upload version and protects retained content, holds and references",async()=>{
 const input={mediaCode:"photo",ownerReference:"shopper",checksum:"c".repeat(64)};
 const photo={...input,code:"photo",version:1,ownerType:"CUSTOMER",active:true,status:"READY",reusable:false,
   formatCode:"original",businessPurpose:"CUSTOMER_SUBMISSION"};
 const request={tenant:"t",authData:{principalType:"human",tenant:"t",loginId:"reviewer",entCode:"e"}};
 let granted=true, referenced=false, retained=false;
 const svc={...lifecycle,load:async()=>photo,assertPhysicalCleanup:async()=>{if(retained)throw Error("retained");}};
 global.CONFIG={get:()=>({publication:"STAGED"})};
 global.SERVICE={DefaultLoggerService:{assertSensitiveRequest(){}},DefaultSecuredRequestPipelineService:{
   getGrantedPermissions:()=>[],isPermissionGranted:p=>p==="media.cleanup.manage" && granted},
   DefaultMediaCleanupLifecycleService:{hasActiveReferences:async()=>referenced}};
 const review=()=>svc.customerReleaseDecision(request,input);
 assert.equal((await review()).deletionAuthorized,false);
 granted=false;await assert.rejects(review);granted=true;
 referenced=true;await assert.rejects(review);referenced=false;
 retained=true;await assert.rejects(review);retained=false;
 photo.legalHold=true;assert.equal((await review()).deletionAuthorized,false);
 photo.version=undefined;await assert.rejects(review);
 photo.versionId=0;svc.isVersioned=()=>true;
 const versioned=await review();
 assert.equal(versioned.version,0);
 assert.equal(versioned.versioned,true);
 assert.equal(versioned.deletionAuthorized,false);
 granted=false; await assert.rejects(review);
});
