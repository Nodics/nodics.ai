/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module defaultCustomerRecoveryService
 * @description Bind voluntary account recovery to current Profile evidence, a live credential and a reviewed one-time proof.
 * @owner profile
 * @layer service
 * @override Preserve the signed actor, existing permissions, owner checks and exact replay.
 */
const crypto = require("node:crypto");
const { isDeepStrictEqual: same } = require("node:util");
const { isConfirmedGeneratedRevisionUpdate } = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");
const purpose = "CUSTOMER_PASSWORD_RECOVERY";
module.exports = {
  /** Return one failure shape without confirming login, case or credential existence. */
  refuse: function () { throw new CLASSES.NodicsError("ERR_AUTH_00003"); },
  /** Preserve the actual Profile browser and sensitive-capture gates on both paths. */
  scope: function (request) {
    SERVICE.DefaultLoggerService.assertSensitiveRequest(request);
    const http = request.httpRequest, tenant = request.tenant, enterprise = request.authData?.entCode || request.entCode;
    if (!tenant || !enterprise || http?.secure !== true || !http.ip || http.headers?.["x-enterprise-code"] !== enterprise ||
        [request.entCode,request.enterpriseCode,request.authData?.enterpriseCode].some(v=>v!==undefined && v!==enterprise) ||
        [http.headers?.tenant,http.headers?.["x-tenant-code"]].some(v=>v!==undefined && v!==tenant) ||
        Object.keys(http.query || {}).length) this.refuse();
    const sessions=SERVICE.DefaultBrowserSessionService;
    const browser={...request,browserSessionPrincipalType:"Customer"};
    sessions.validateOrigin(browser,sessions.config(browser));
    return {tenant,enterprise,ip:http.ip,origin:http.headers.origin};
  },
  /** Reuse distributed Profile throttles. Keep the bearer, credential and code out of the rate key. */
  limit: async function (scope,login) {
    const policy=CONFIG.get("profileCustomerRegistrationForm");
    for (const [operation,identity] of [["request",[scope.ip]],["identity",[scope.enterprise,login]]]) {
      const rule=policy.browser.rates[operation];
      if (!Number.isSafeInteger(rule.limit) || rule.limit<=0 || !Number.isSafeInteger(rule.windowSeconds) ||
          rule.windowSeconds<=0) this.refuse();
      await SERVICE.DefaultRateLimitService.enforce({moduleName:"profile",channelName:"rateLimit",tenant:scope.tenant,
        capability:"profile.customerRecovery",operation,identity,limit:rule.limit,windowSeconds:rule.windowSeconds,requireDistributed:true});
    }
  },
  /** Verify a native individual credential only. Linked, disabled or shared principals require their own identity owner. */
  credential: async function (person,tenant) {
    if (!person || person.active!==true || person.disabled || person.registrationSuspended ||
        person.authenticationIdentity || person.principalType!=="customer") this.refuse();
    const row=await SERVICE.DefaultPasswordSaveInterceptorService.readPrincipalCredential(tenant,person,"Customer");
    if (row.active!==true || !row.password || !row._id || row.loginId!==person.loginId) this.refuse();
    return row;
  },
  /** The random code authenticates the exact original credential. Rotation invalidates an existing code. */
  fingerprint: function (code,item,password) {
    return crypto.createHmac("sha256",code).update(JSON.stringify([item.caseId,item.purpose,item.basis,
      item.expiresAt,String(password._id),password.revision,password.password])).digest("hex");
  },
  /** No contact review, approval from another policy, or previous password can open this operation. */
  state: async function (person,tenant) {
    const owner=SERVICE.DefaultCustomerEligibilityDecisionGovernanceService;
    const item=person.customerEligibilityDecision.recoveryReview;
    if (!item) return "NONE";
    if (["WITHDRAWN","REVOKED","CONSUMED","DECLINED"].includes(item.status)) return item.status;
    if (item.purpose!==purpose || !item.consentedAt || !item.caseId || item.basis!==owner.reviewBasis(person) ||
        !["REQUESTED","APPROVED"].includes(item.status) || (item.status==="APPROVED" && !item.reviewer?.employee) ||
        await owner.onboardingReview(person,tenant)!=="NONE") return "STALE";
    return Date.parse(item.expiresAt)>Date.now()?item.status:"EXPIRED";
  },
  /** Persist a single guarded revision. Inactive records contain no usable proof. */
  save: async function (person,tenant,item) {
    const owner=SERVICE.DefaultCustomerEligibilityDecisionGovernanceService;
    const data=person.customerEligibilityDecision;
    const history=data.recoveryHistory || [];
    if (!Array.isArray(history)) this.refuse();
    const next={...data,recoveryReview:{...item}};
    if (!["REQUESTED","APPROVED"].includes(item.status)) delete next.recoveryReview.proof;
    if (data.recoveryReview && item.status==="REQUESTED") {
      if (history.length>=owner.policy().maximumDecisionHistory) this.refuse();
      const archived={...data.recoveryReview};
      delete archived.proof;
      next.recoveryHistory=[...history,archived];
    }
    return owner.update(person,tenant,next);
  },
  /** Enrol or withdraw under the original customer access token. Return the random value only once. */
  enrollment: async function (request,identity) {
    const scope=this.scope(request), {tenant,enterprise}=scope;
    const actor=structuredClone(request.authData), body=structuredClone(request.httpRequest.body);
    const owner=SERVICE.DefaultCustomerEligibilityDecisionGovernanceService;
    const check=()=>{
      if (!same(scope,this.scope(request)) || !same(actor,request.authData) || !same(body,request.httpRequest.body) ||
          actor.principalType!=="customer" || actor.tokenType!=="access" || actor.isSystem || actor.runtimeScope ||
          actor.tenant!==tenant || identity.tenant!==tenant || identity.enterpriseCode!==enterprise ||
          identity.customer.loginId!==actor.loginId) this.refuse();
    };
    check();
    const person=owner.customer(await owner.inventory(tenant,{loginId:actor.loginId}),actor.loginId);
    const data=person?.customerEligibilityDecision;
    if (person?.code!==identity.customer.code || person.authVersion!==actor.authVersion ||
        data?.current?.enterpriseCode!==enterprise || data.current.tenantCode!==tenant) this.refuse();
    const status=await this.state(person,tenant);
    const version=owner.digest([person.authVersion,data.recoveryReview || null,owner.reviewBasis(person)]);
    check();
    const keys=Object.keys(body).sort().join();
    if (body.action==="INSPECT" && keys==="action")
      return {purpose,version,status,expiresAt:data.recoveryReview?.expiresAt,available:owner.policy().recoveryQualified===true};
    if (version!==body.version) this.refuse();
    if (body.action==="WITHDRAW" && keys==="action,version" && ["REQUESTED","APPROVED"].includes(data.recoveryReview?.status)) {
      await this.save(person,tenant,{...data.recoveryReview,status:"WITHDRAWN",endedAt:new Date().toISOString()});
      return {status:"WITHDRAWN",signInRequired:true};
    }
    if (body.action!=="REQUEST" || keys!=="action,consent,currentPassword,expiresAt,purpose,version" ||
        body.purpose!==purpose || body.consent!==true || typeof body.currentPassword!=="string" ||
        !body.currentPassword || body.currentPassword.length>CONFIG.get("passwordLengthLimit") ||
        !(Date.parse(body.expiresAt)>Date.now()) || new Date(body.expiresAt).toISOString()!==body.expiresAt ||
        ["REQUESTED","APPROVED"].includes(status) || owner.policy().recoveryQualified!==true) this.refuse();
    await this.limit(scope,actor.loginId);
    const password=await this.credential(person,tenant);
    if (!await UTILS.compareHash(body.currentPassword,password.password) ||
        await owner.onboardingReview(person,tenant)!=="NONE") this.refuse();
    const code=crypto.randomBytes(32).toString("base64url");
    const item={caseId:crypto.randomUUID(),purpose,status:"REQUESTED",consentedAt:new Date().toISOString(),
      basis:owner.reviewBasis(person),expiresAt:body.expiresAt};
    item.proof=this.fingerprint(code,item,password);
    check();
    await this.save(person,tenant,item);
    return {status:item.status,recoveryCode:code,signInRequired:true};
  },
  /** Reviewer sees the credential verification outcome only. Use the private eligibility operator admission twice. */
  decide: async function (request,action) {
    const owner=SERVICE.DefaultCustomerEligibilityDecisionGovernanceService;
    const read=()=>owner.operatorCustomer(request,"profile.customerEligibility.reconcile");
    const {person,actor,input}=await read(), tenant=request.tenant;
    const item=person.customerEligibilityDecision.recoveryReview;
    if (!item?.caseId || item.caseId!==input.changeId || person.authVersion!==input.authVersion ||
        !["APPROVED","DECLINED","REVOKED"].includes(action) ||
        (action==="REVOKED" ? !["REQUESTED","APPROVED"].includes(item.status) : await this.state(person,tenant)!=="REQUESTED"))
      this.refuse();
    const fresh=await read();
    if (!same(fresh.input,input) || !same(fresh.actor.identity,actor.identity) || fresh.person.authVersion!==person.authVersion ||
        !same(fresh.person.customerEligibilityDecision,person.customerEligibilityDecision) || request.tenant!==tenant) this.refuse();
    const review={employee:actor.identity,at:new Date().toISOString()};
    await this.save(person,tenant,{...item,status:action,...(action==="REVOKED"?{revokedBy:review}:{reviewer:review})});
    return {status:action};
  },
  /** Consume once before attempting the Password CAS. No implicit login, retry or cross-principal reset. */
  redeem: async function (request) {
    const scope=this.scope(request), {tenant,enterprise}=scope;
    const body=structuredClone(request.httpRequest.body);
    const {loginId,recoveryCode,password}=body;
    const owner=SERVICE.DefaultCustomerEligibilityDecisionGovernanceService;
    const policy=CONFIG.get("profileCustomerRegistrationForm");
    if (!Number.isSafeInteger(policy.minimumPasswordCharacters) || policy.minimumPasswordCharacters<1 ||
        !Number.isSafeInteger(policy.maximumPasswordCharacters) || !Number.isSafeInteger(policy.maximumEmailCharacters)) this.refuse();
    if (owner.policy().recoveryQualified!==true || Object.keys(body).sort().join()!=="loginId,password,recoveryCode" ||
        typeof loginId!=="string" || !loginId || loginId.length>policy.maximumEmailCharacters ||
        typeof recoveryCode!=="string" || !/^[A-Za-z0-9_-]{43}$/.test(recoveryCode) || typeof password!=="string" ||
        password.length<policy.minimumPasswordCharacters || password.length>policy.maximumPasswordCharacters) this.refuse();
    await this.limit(scope,loginId);
    const person=owner.customer(await owner.inventory(tenant,{loginId}),loginId);
    const data=person?.customerEligibilityDecision, item=data?.recoveryReview;
    if (data?.current?.enterpriseCode!==enterprise || data.current.tenantCode!==tenant ||
        !/^[a-f0-9]{64}$/.test(item?.proof || "")) this.refuse();
    const original=await this.credential(person,tenant);
    if (!crypto.timingSafeEqual(Buffer.from(item.proof),Buffer.from(this.fingerprint(recoveryCode,item,original))) ||
        await UTILS.compareHash(password,original.password)) this.refuse();
    const hash=await UTILS.encryptPassword(password);
    const managed=SERVICE.DefaultPasswordSaveInterceptorService.mutationQuery(tenant,original);
    await SERVICE.DefaultCustomerRegistrationService.readActiveRegistrationPlacement(tenant,enterprise);
    if (await this.state(person,tenant)!=="APPROVED" || !same(scope,this.scope(request)) ||
        !same(body,request.httpRequest.body) || owner.policy().recoveryQualified!==true) this.refuse();
    const claimed=await this.save(person,tenant,{...item,status:"CONSUMED",endedAt:new Date().toISOString()});
    const change={tenant,authData:SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
      query:managed || {_id:original._id,loginId,password:original.password,active:true,identityLinkRetirement:{$exists:false}},
      model:{loginId,password:hash},options:{recursive:false,upsert:false}};
    SERVICE.DefaultLoggerService.inheritRequestPrivacy(change,request);
    if (!same(scope,this.scope(request)) || !isConfirmedGeneratedRevisionUpdate(await SERVICE.DefaultPasswordService.update(change)))
      this.refuse();
    const current=owner.customer(await owner.inventory(tenant,{loginId}),loginId);
    const saved=await this.credential(current,tenant);
    if (String(saved._id)!==String(original._id) || saved.password!==hash || current.code!==person.code ||
        current.customerEligibilityDecision?.recoveryReview?.caseId!==item.caseId ||
        !(current.authVersion>claimed.authVersion && claimed.authVersion>person.authVersion) ||
        (managed && saved.revision!==original.revision+1)) this.refuse();
    await SERVICE.DefaultPrincipalSecurityStampService.validate({tenant,loginId,authVersion:current.authVersion});
    return {passwordChanged:true,signInRequired:true};
  }
};
