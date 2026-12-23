/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/*
    Nodics - Enterprise Micro-Services Management Framework
    Copyright (c) 2026 Nodics. Governed by the root LICENSE.
 */
/**
 * @module profile/test/tenantNamespaceSuccessorContract
 * @description Exercises private operator review, immutable receipts and refusal on physical, tenant, grant
 *   and CAS drift.
 * @layer test
 * @owner profile
 * @override Extend the profile test fixtures and expectations when this owner contract changes.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const successor = require("../src/service/enterprise/defaultTenantNamespaceSuccessorService");
const provisioning = require("../src/service/enterprise/defaultEnterpriseTenantProvisioningService");
const database = require("../../../../nodics.foundation/modules/nDatabase/database/src/service/config/defaultDatabaseConfigurationService");
function build() {
  global._ = require("lodash");
  global.CLASSES = {NodicsError: class extends Error {constructor(code) {super(code);this.code=code;}}};
  const scope={projectCode:"project",environmentCode:"env",serverCode:"receiver"}, instanceCode="instance";
  const scopeKey="deployment_"+createHash("sha256").update(JSON.stringify(Object.values(scope))).digest("hex");
  const physical={databaseType:"mongo",connectionHandler:"engine", channels:{master:{
    base:{databaseType:"mongo",connectionHandler:"engine",databaseName:"source",endpointFingerprint:"a".repeat(64)},
    destination:{databaseName:"dedicated",endpointFingerprint:"b".repeat(64)}}}};
  const binding={version:1,tenantCode:"target",scope,modules:{default:physical,oldModel:physical,retired:physical}};
  const candidate={scopeKey,binding:{...binding,modules:{default:physical,newModel:structuredClone(physical)}}};
  const setup={setupRequestKey:"b".repeat(64),setupRequestHash:"c".repeat(64)};
  const original={version:1,enterpriseCode:"enterprise",...setup,deploymentScopes:{[scopeKey]:{scope,modules:["profile","oldGroup","oldModel","retired","other"]}}};
  const env={tenant:{_id:"row",code:"target",active:true,properties:{enterpriseProvisioning:original,
    database:{tenantNamespaceBindings:{[scopeKey]:binding}}}},
    candidate, grants:{default:1,target:2},writes:0};
  const settings={defaultTenant:"default",defaultEnterprise:"default",defaultAuthDetail:{entCode:"default"},
    identityGovernance:{principalPolicy:{serviceGroup:"automationGroup"}},
    profile:{tenantProvisioning:{enabled:true,permission:"profile.tenant.namespace.bind"}}};
  global.CONFIG={get:key=>settings[key]};
  global.NODICS={getEnvironmentName:()=>scope.projectCode,getSelectedEnvironmentName:()=>scope.environmentCode};
  const auth={authVersion:1,loginId:"admin",userGroups:["adminGroup"],tenant:"default",entCode:"default",principalType:"human",tokenType:"access",authenticationMethod:"PASSWORD"};
  const transport={tenant:"default",headers:{authorization:"Bearer ownerProof"},params:{tenantCode:"target"},
    body:{serverCode:"receiver",successorGroup:"newGroup"}};
  env.transport=transport;env.auth=auth;env.scopeKey=scopeKey;env.scope={...scope,instanceCode};
  global.SERVICE={
    DefaultTenantNamespaceSuccessorService:successor,
    DefaultEnterpriseTenantProvisioningService:{rows:async(name,query)=> name==="DefaultTenantService" ?
      [structuredClone(env.tenant)] : [{code:"enterprise",tenant:"target",active:true,...setup}]},
    DefaultLoggerService:{assertSensitiveRequest:()=>{}},
    DefaultAuthorizationProviderService:{authorizeToken:async({authToken})=>authToken==="ownerProof"?{code:"SUC_AUTH",result:auth}:{}},
    DefaultEnterpriseMembershipService:{permission:()=>{},verifyEnterpriseOperator:async(request,code,permission)=>{
      assert.equal(permission,"identity.migration.apply");
      return {person:{active:true,loginId:"admin",principalType:"human"}};
    }},
    DefaultEnterpriseManagementService:require("../src/service/enterprise/defaultEnterpriseManagementService"),
    DefaultIdentityGovernanceService:{getSystemAuthData:()=>({isSystem:true})},
    DefaultDeploymentModuleOwnershipService:{
      runtimeTopology:()=>[{...scope,instanceCode, modules:["profile","newGroup","newModel","web","other"],remoteModules:[]}],
      runtimeGroupDeclaration:(_,n)=>n==="newGroup"?{members:["newModel","web"],value:{version:1,previousGroup:"oldGroup",renames:[{from:"oldModel",to:"newModel"}],retirements:["retired"]}}:undefined},
    DefaultMandatoryIdentityBootstrapService:{getProjectRoot:()=>"/project"},
    DefaultDatabaseConfigurationService:{...database,projectTenantNamespaceBinding:async()=>structuredClone(candidate)},
    DefaultRuntimeAuthorizationService:{approvedDeploymentRecord:async(subject,claims,modules)=>{
      assert.equal(claims.instanceCode,instanceCode);assert.ok(modules.includes("newModel"));
      return env.grants[subject.tenant]?{_id:subject.tenant+"-grant",code:"assignment",revision:env.grants[subject.tenant],runtimeScope:{...claims,modules}}:undefined;}},
    DefaultTenantProvisioningGuardService:{invoke:async(op,request)=>{
      assert.equal(op,"update");assert.equal(request.options.upsert,false);env.writes++;
      if (env.onWrite) env.onWrite();
      if(_.isEqual(env.tenant.properties,request.query.properties)) env.tenant.properties=structuredClone(request.model.properties);
      if(env.uncertain) throw new Error("unknown");
    }}
  };
  env.review=()=>successor.execute(transport,false);
  env.adopt=review=>successor.execute({...transport,body:{...transport.body,expectedReview:review}},true);
  return env;
}
test("approved successor preserves original properties, unrelated module ceiling, exact targets, historical receipt and replay",async()=>{
  const e=build(), original=structuredClone(e.tenant.properties);
  const preview=await e.review();assert.equal(e.writes,0);e.uncertain=true;
  const result=await e.adopt(preview.review);assert.equal(result.adopted,true);assert.equal(result.review,preview.review);
  assert.deepEqual(e.tenant.properties.database,original.database);
  assert.deepEqual(e.tenant.properties.enterpriseProvisioning.deploymentScopes,original.enterpriseProvisioning.deploymentScopes);
  const effective=await provisioning.currentNamespace(e.tenant,e.scopeKey,e.scope);
  assert.deepEqual(effective.binding,e.candidate.binding);assert.ok(effective.original.modules.includes("other"));
  assert.ok(effective.original.modules.includes("retired"));assert.ok(!effective.original.modules.includes("oldModel"));
  assert.equal(provisioning.runtimeBootstrapView(effective.tenant).properties.enterpriseProvisioning.namespaceSuccessors,undefined);
  assert.equal((await e.adopt(preview.review)).adopted,true);assert.equal(e.writes,1);
});
test("stored grants, physical configuration and private human admission cannot be substituted by caller values",async()=>{
  for(const mutate of [
    e=>{e.transport.headers.authorization="Bearer altered";},e=>{e.auth.principalType="service";},e=>{e.transport.body.candidate={};},e=>{e.auth.userGroups.push("serviceAccountUserGroup");},
    e=>{e.auth.userGroups.push("automationGroup");},e=>{e.auth.allUserGroupCodes=["serviceAccountUserGroup"];},
    e=>{e.auth.allUserGroupCodes=["automationGroup"];},e=>{e.auth.userGroups=[];},
    e=>{e.transport.body.successorGroup="another";},e=>{e.transport.params.tenantCode="other";},
    e=>{e.candidate.binding.modules.newModel.channels.master.destination.databaseName="other";},
    e=>{e.grants.default=0;},e=>{e.grants.target=0;}
  ]) { const e=build();mutate(e);await assert.rejects(e.review());assert.equal(e.writes,0); }
});
test("a stale confirmation, concurrent Tenant update and post-adoption grant revocation remain held",async()=>{
  const e=build();const before=await e.review();e.grants.default=2;
  await assert.rejects(e.adopt(before.review));assert.equal(e.writes,0);
  const fresh=await e.review();e.onWrite=()=>{e.tenant.properties.other="concurrent";};
  await assert.rejects(e.adopt(fresh.review));assert.equal(e.tenant.properties.other,"concurrent");
  assert.equal(e.tenant.properties.enterpriseProvisioning.namespaceSuccessors,undefined);
  delete e.onWrite;await e.adopt(fresh.review);e.grants.target=0;
  await assert.rejects(provisioning.currentNamespace(e.tenant,e.scopeKey,e.scope));
  assert.equal(e.tenant.properties.enterpriseProvisioning.namespaceSuccessors[e.scopeKey].length,1);
});
test("forged direct calls and a different replica cannot receive successor authority",async()=>{
  const e=build(),proof=await e.review();
  await assert.rejects(successor.executeAdmitted({authData:e.auth},true));
  await e.adopt(proof.review);
  await assert.rejects(provisioning.currentNamespace(e.tenant,e.scopeKey,{...e.scope,instanceCode:"another"}));
  assert.equal(e.writes,1);
});

test("withdrawal during grant reads denies both review and adoption before any namespace write", async () => {
  for (const adopt of [false, true]) {
    const e = build();
    const preview = await e.review();
    const owner = SERVICE.DefaultRuntimeAuthorizationService;
    const read = owner.approvedDeploymentRecord;
    owner.approvedDeploymentRecord = async (...args) => {
      const grant = await read(...args);
      SERVICE.DefaultEnterpriseMembershipService.verifyEnterpriseOperator = async () => { throw Error("revoked"); };
      return grant;
    };
    await assert.rejects(adopt ? e.adopt(preview.review) : e.review(), /revoked/);
    assert.equal(e.writes, 0);
  }
});
