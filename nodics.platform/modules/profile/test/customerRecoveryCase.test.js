/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module customerRecoveryCase.test
 * @description Test private credential possession, single-use proof, scope, decision and revocation.
 * @owner profile
 * @layer test
 * @override Preserve the owner scope and the negative cases.
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const service=require('../src/service/customer/defaultCustomerRecoveryService');
const eligibility=require('../src/service/customer/defaultCustomerEligibilityDecisionGovernanceService');
function setup(){
 const person={loginId:'one',code:'customer',active:true,authVersion:1,_id:'id',principalType:'customer',
   customerEligibilityDecision:{current:{tenantCode:'t',enterpriseCode:'shop',outcome:'ALLOW'}}};
 const credential={loginId:'one',_id:'credential',password:'original',active:true};
 const identity={tenant:'t',enterpriseCode:'shop',customer:{code:'customer',loginId:'one'}};
 let writes=0, current=person, next='NONE';
 const db={...eligibility,policy:()=>({recoveryQualified:true,maximumDecisionHistory:10}),inventory:async()=>[structuredClone(current)],
   onboardingReview:async()=>next,operatorCustomer:async request=>({input:request.body,person:structuredClone(current),
     actor:{identity:{recordKind:'EMPLOYEE',recordId:'reviewer'}}}),
   update:async(row,tenant,data)=>{
     if(row.authVersion!==current.authVersion) throw Error('stale');
     current={...current,customerEligibilityDecision:data,authVersion:row.authVersion+1};
     return structuredClone(current);
   }};
 global.CONFIG={get:k=>k==='passwordLengthLimit'?128:{minimumPasswordCharacters:12,maximumPasswordCharacters:128,
   maximumEmailCharacters:120,browser:{rates:{request:{limit:2,windowSeconds:10},identity:{limit:2,windowSeconds:10}}}}};
 global.CLASSES={NodicsError:Error};
 global.UTILS={compareHash:async(a,b)=>a===b,encryptPassword:async()=> 'newHash'};
 global.SERVICE={DefaultCustomerEligibilityDecisionGovernanceService:db,
   DefaultLoggerService:{assertSensitiveRequest(){},inheritRequestPrivacy(){}},
   DefaultBrowserSessionService:{validateOrigin(){},config(){}},
   DefaultRateLimitService:{enforce:async input=>assert.equal(input.requireDistributed,true)},
   DefaultPasswordSaveInterceptorService:{readPrincipalCredential:async()=>({...credential}),mutationQuery:()=>undefined},
   DefaultPasswordService:{update:async({query,model})=>{assert.equal(query.password,credential.password);writes++;credential.password=model.password;current={...current,authVersion:current.authVersion+1};
     return {code:'SUC_UPD_00000',result:{matchedCount:1,modifiedCount:1,acknowledged:true}};}},
   DefaultIdentityGovernanceService:{getSystemAuthData:()=>({})},DefaultPrincipalSecurityStampService:{validate:async({authVersion})=>assert.equal(authVersion,current.authVersion)},
   DefaultCustomerRegistrationService:{readActiveRegistrationPlacement:async()=>{}}};
 const http=body=>({tenant:'t',entCode:'shop',httpRequest:{body,secure:true,ip:'ip',headers:{'x-enterprise-code':'shop'}}});
 const call=body=>service.enrollment({...http(body),authData:{tenant:'t',entCode:'shop',principalType:'customer',
   authVersion:current.authVersion,loginId:'one',tokenType:'access'}},identity);
 const enroll=async(password='original')=>{
   const {version,purpose}=await call({action:'INSPECT'});
   return (await call({action:'REQUEST',version,purpose,currentPassword:password,consent:true,expiresAt:new Date(Date.now()+120000).toISOString()})).recoveryCode;
 };
 const decide=action=>service.decide({tenant:'t',body:{authVersion:current.authVersion,
   changeId:current.customerEligibilityDecision.recoveryReview.caseId}},action);
 const reset=code=>service.redeem(http({loginId:'one',password:'a-new-password',recoveryCode:code}));
 return {enroll,decide,reset,get:()=>({current,writes}),drift:()=>{next='REVIEW_CONTACT';},call};
}
test('customer-held code requires native proof, independent approval and one winning revision',async()=>{
 const f=setup();
 await assert.rejects(f.enroll('incorrect'));
 const code=await f.enroll();
 assert.ok(!JSON.stringify(f.get()).includes(code));
 await assert.rejects(f.reset(code));
 await f.decide('APPROVED');
 await assert.rejects(f.reset('b'.repeat(43)));
 const result=await Promise.allSettled([f.reset(code),f.reset(code)]);
 assert.equal(result.filter(i=>i.value?.passwordChanged).length,1);
 assert.equal(f.get().writes,1);
 await assert.rejects(f.reset(code));
});
test('changed verified evidence, withdrawal and revocation stop a previously approved code',async()=>{
 for (const outcome of ['changed','withdrawn','revoked']){
   const f=setup(),code=await f.enroll();
   await f.decide('APPROVED');
   if(outcome==='revoked') await f.decide('REVOKED');
   if(outcome==='changed') f.drift();
   if(outcome==='withdrawn') await f.call({action:'WITHDRAW',version:(await f.call({action:'INSPECT'})).version});
   await assert.rejects(f.reset(code));
   assert.equal(f.get().writes,0);
 }
});
