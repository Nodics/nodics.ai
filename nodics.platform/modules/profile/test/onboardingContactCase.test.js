/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module onboardingContactCase.test
 * @description Consent is separate from participation, scoped and revocable without changing Rules.
 * @owner profile
 * @layer test
 * @override Preserve the owner scope and the negative cases.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const owner = require('../src/service/customer/defaultCustomerEligibilityDecisionGovernanceService');
global.CLASSES={NodicsError:Error};
test('current onboarding contact evidence can be reviewed once, goes stale and can be revoked',async()=>{
 let next='NONE',recoveryQualified=false;
 const identity={tenant:'one',enterpriseCode:'shop',customer:{code:'customer',loginId:'shopper'}};
 const authData={tenant:'one',entCode:'shop',principalType:'customer',tokenType:'access',loginId:'shopper',authVersion:1};
 const person={_id:'id',code:'customer',loginId:'shopper',principalType:'customer',authVersion:1,
   customerEligibilityDecision:{current:{decisionId:'first',tenantCode:'one',enterpriseCode:'shop',outcome:'ALLOW'}}};
 const service={...owner,policy:()=>({maximumDecisionHistory:10,recoveryQualified}),inventory:async()=>[person],
   onboardingReview:async()=>next,update:async(row,tenant,data)=>{person.customerEligibilityDecision=data;person.authVersion++;return person;},
   operatorCustomer:async request=>({input:request.body,person,actor:{identity:{recordKind:'EMPLOYEE',recordId:'employee'}}})};
 const call=body=>service.reviewConsent({tenant:'one',authData,httpRequest:{body}},identity);
 const {version,purpose}=await call({action:'INSPECT'});
 const command={version,purpose,action:'REQUEST',consent:true,expiresAt:new Date(Date.now()+60000).toISOString()};
 await assert.rejects(call(command));
 recoveryQualified=true;
 await assert.rejects(call({...command,consent:false}));
 await assert.rejects(call({...command,purpose:'OTHER'}));
 await assert.rejects(call({...command,expiresAt:new Date(0).toISOString()}));
 assert.equal((await call(command)).status,'REQUESTED');
 await assert.rejects(call(command));
 const decide=action=>service.reviewOnboardingContact({tenant:'one',body:{changeId:person.customerEligibilityDecision.onboardingReview.caseId,
    authVersion:person.authVersion}},action);
 assert.equal((await decide('REVIEWED')).status,'REVIEWED');
 await assert.rejects(decide('REVIEWED'));
 next='REVIEW_CONTACT';
 assert.equal(service.reviewState(person,next),'STALE');
 assert.equal((await decide('REVOKED')).status,'REVOKED');
 next='NONE';
 authData.authVersion=person.authVersion;
 const fresh=await call({action:'INSPECT'});
 assert.equal((await call({...command,version:fresh.version})).status,'REQUESTED');
 assert.equal(person.customerEligibilityDecision.reviewHistory[0].status,'REVOKED');
 authData.authVersion=person.authVersion;
 recoveryQualified=false;
 const current=await call({action:'INSPECT'});
 assert.equal((await call({action:'WITHDRAW',version:current.version})).status,'WITHDRAWN');
 await assert.rejects(decide('REVIEWED'));
 assert.equal(person.customerEligibilityDecision.current.outcome,'ALLOW');
});
