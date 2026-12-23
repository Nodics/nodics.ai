/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
/**
 * @module bidding/test/biddingAuctionReadBoundary
 * @description Composes auction reads with actual generated query initialization and Mongo adapter using
 *   isolated driver I/O.
 * @layer test
 * @owner bidding
 * @override Extend the bidding test fixtures and expectations when this owner contract changes.
 */
const test = require('node:test'), assert = require('node:assert/strict');
const auction = require('../src/service/defaultBiddingAuctionService');
const offers = require('../src/service/defaultBiddingOfferService');
const bidding = require('../src/service/defaultBiddingService');
const quote = require('../../baseCommerce/modules/pricing/src/service/defaultNegotiatedPriceService');
const ports = require('../src/service/defaultBiddingAuctionPortsService');
const init = require('../../../../nodics.foundation/modules/nDatabase/database/src/service/procs/get/defaultModelsGetInitializerService');
const mongo = require('../../../../nodics.foundation/modules/nDatabase/mongodb/src/schemas/model').default;
const definitions = require('../src/utils/statusDefinitions');

function fixture(t) {
  const old = Object.fromEntries(['SERVICE','CONFIG','UTILS','CLASSES','NODICS'].map(k => [k,global[k]]));
  t.after(() => Object.entries(old).forEach(([k,v]) => v === undefined ? delete global[k] : global[k] = v));
  class NodicsError extends Error { constructor(code) { super(definitions[code]?.message || String(code)); this.code = code; } }
  global.CLASSES = { NodicsError };
  global.UTILS = { ...require('../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils'), isObject: x => x && typeof x === 'object', isBlank: x => !x || !Object.keys(x).length };
  global.CONFIG = { get: key => key === 'bidding' ? { stores: { store: { enterpriseCode:'merchant', locale:'en' } } } : undefined };
  global.SERVICE = { DefaultModuleService: { isLocalModuleActive: moduleName => ["bidding"].includes(moduleName), }, DefaultBiddingService:bidding, DefaultNegotiatedPriceService:quote, DefaultBiddingAuctionPortsService:ports };
  SERVICE.DefaultBiddingStorePolicyService = { ...require('../src/service/defaultBiddingStorePolicyService'), read: async () => null };
  const state = { rows:[], calls:[], fail:false };
  const schema = { ...mongo, versioned:false, rawSchema:require('../src/schemas/schemas').bidding.biddingAuctionRound,
    transactionOptions: () => ({}),
    countDocuments: async q => state.rows.filter(row => Object.entries(q).every(([k,v]) => row[k] === v)).length,
    find: (query, options) => {
      state.calls.push({query:structuredClone(query),options:structuredClone(options)});
      if (state.fail) throw Error('private database diagnostic');
      const rows=state.rows.filter(row => Object.entries(query).every(([k,v]) => row[k] === v));
      return { toArray:async () => rows.slice(options.skip, options.skip + options.limit) };
    } };
  const initializer={...init,LOG:{debug(){}}};
  SERVICE.DefaultBiddingAuctionRoundService={get:async r => {
    const request={...r,schemaModel:schema};
    const step=method => new Promise((resolve,reject) => initializer[method](request,{}, {
      nextSuccess:resolve,error:(_r,_s,e)=>reject(e)
    }));
    await step('validateRequest'); await step('buildQuery'); await step('buildOptions');
    const result=await initializer.readItems(request);
    return {code:'SUC_FIND_00000',...result};
  }};
  return state;
}

test('store terms bind an existing signed runtime, exact Store and active Tax jurisdiction', async t => {
  fixture(t);
  CONFIG.get = key => key === "authSecurity" ? require("../../../../nodics.foundation/modules/nAuth/config/properties").authSecurity : key === "runtimeRole" ? { publication: "OPERATIONAL" } : undefined;
  const request = { tenant: "tenant", payload: { storeCode: "store" },
    authData: { tenant: "tenant", principalType: "service", tokenType: "service", serviceId: "existing-service",
      entCode: "caller", runtimeInstanceId: "instance", modules: ["bidding"], permissions: ["auth.internal.token.read"],
      runtimeScope: { projectCode: "project", environmentCode: "local", serverCode: "reader",
        instanceCode: "instance", assignmentCode: "existing" } } };
  const policy = SERVICE.DefaultBiddingStorePolicyService;
  policy.read = async tenant => {
    assert.equal(tenant, request.tenant);
    return { stores: [{ storeCode: "store", enterpriseCode: "merchant", currency: "POINTS",
      orderCodePrefix: "ORDER_", allowOwnerReference: false, taxRootCode: "root" }] };
  };
  SERVICE.DefaultServiceTokenService = require("../../../../nodics.foundation/modules/nAuth/src/service/identity/defaultServiceTokenService");
  policy.persistenceAuth = () => ({});
  SERVICE.DefaultModuleService.isLocalModuleActive = name => ["bidding", "store"].includes(name);
  SERVICE.DefaultStoreContextService = { resolveMerchantStore: async (r, enterprise) => {
    assert.equal(r.tenant, request.tenant);
    assert.equal(r.storeCode, "store");
    assert.equal(enterprise, "merchant");
    return { code: "store", enterpriseCode: "merchant", revision: 1 };
  } };
  const tax = { schema: "taxPolicy", policy: { code: "root", tenant: "tenant", enterpriseCode: "merchant",
    status: "ACTIVE", active: true, jurisdiction: "AE" } };
  SERVICE.DefaultTaxPublicationService = { readConfigured: async () => [tax] };
  assert.deepEqual(await policy.publicTerms(request), { tenant: "tenant", storeCode: "store", currency: "POINTS", jurisdiction: "AE" });
  await assert.rejects(policy.publicTerms({ ...request, payload: { storeCode: "other" } }));
  await assert.rejects(policy.publicTerms({ ...request, authData: { ...request.authData, permissions: [] } }));
  await assert.rejects(policy.publicTerms({ ...request, tenant: "foreign" }));
  for (const patch of [{modules: []}, {enterpriseCode: "foreign"}, {permissions: ["commerce.bid.participate"]}])
    await assert.rejects(policy.publicTerms({ ...request, authData: { ...request.authData, ...patch } }));
  SERVICE.DefaultTaxPublicationService.readConfigured = async () => [tax, tax];
  await assert.rejects(policy.publicTerms(request));
  policy.read = async () => null;
  await assert.rejects(policy.publicTerms(request));
});

test('Staged adopts only its exact Store reader scope and never enables seller-owner fallback', async t => {
  fixture(t);
  const policy = require('../src/service/defaultBiddingStorePolicyService');
  SERVICE.DefaultBiddingStorePolicyService = policy;
  const placement = { projectCode: 'project', environmentCode: 'local', serverCode: 'staged' };
  global.NODICS = {
    getEnvironmentName: () => placement.projectCode,
    getSelectedEnvironmentName: () => placement.environmentCode,
    getServerName: () => placement.serverCode,
  };
  const configuration = {
    runtimeRole: { code: 'COMMERCE_STAGED', publication: 'STAGED' },
    bidding: { stores: { stageStore: { enterpriseCode: 'merchant', currency: 'POINTS' } }, locale: 'en' },
  };
  CONFIG.get = key => configuration[key];
  SERVICE.DefaultIdentityGovernanceService = { getSystemAuthData: () => ({ service: 'owner' }) };
  SERVICE.DefaultSecuredRequestPipelineService = {
    getAuthorizationView: require('../../../../nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService').getAuthorizationView,
    hasPlatformFullAccess: request => request.authData.loginId === 'operator',
    getGrantedPermissions: () => ['import.sample.run', 'commerce.bid.manage'],
    isPermissionGranted: (permission, granted) => granted.includes(permission),
  };
  const tenant = 'staged-owner-test';
  const payload = { contractVersion: 1, tenant, placement: structuredClone(placement),
    stores: [{ storeCode: 'stageStore', ...configuration.bidding.stores.stageStore }] };
  const request = { tenant, authData: { principalType: 'human', tokenType: 'access',
    tenant, entCode: 'merchant', loginId: 'operator' }, contribution: {
    installer: 'BIDDING_AUCTION_STORE_POLICY', owningDomain: 'bidding', dataType: 'sample',
    selectionPolicy: 'EXPLICIT', lifecycle: 'REFERENCE', destinationRole: 'COMMERCE_STAGED',
    moduleName: 'projectCore', version: '0.0.1', checksum: 'a'.repeat(64), releaseCode: 'projectCore:stagedStorePolicy',
  } };
  SERVICE.DefaultDataReleaseService = { readContributionPayload: async (_, __, file) => {
    assert.equal(file, 'auctionPublicationStorePolicy.json');
    return structuredClone(payload);
  } };
  let row;
  SERVICE.DefaultBiddingAuctionStorePolicyService = {
    get: async input => {
      const result = row && row.tenant === input.tenant && row.code === input.query.code ? [structuredClone(row)] : [];
      return { code: 'SUC_FIND_00000', count: result.length, result };
    },
    save: async input => {
      assert.equal(policy.guardSave(input), true);
      assert.equal(row, undefined);
      row = structuredClone(input.model);
      return { code: 'SUC_SAVE_00000', result: structuredClone(row) };
    },
  };
  await assert.rejects(policy.preflightContribution({ ...request, tenant: 'foreign' }));
  placement.serverCode = 'otherStaged';
  await assert.rejects(policy.preflightContribution(request));
  placement.serverCode = 'staged';
  configuration.bidding.stores.stageStore.allowOwnerReference = true;
  await assert.rejects(policy.preflightContribution(request));
  delete configuration.bidding.stores.stageStore.allowOwnerReference;
  const generated = SERVICE.DefaultBiddingAuctionStorePolicyService;
  const read = generated.get, save = generated.save;
  generated.get = async () => ({ code: 'SUC_FIND_00000', failed: true, count: 0, result: [] });
  await assert.rejects(policy.preflightContribution(request));
  generated.get = read;
  generated.save = async input => ({ code: 'SUC_SAVE_00000', result: { ...input.model, tenant: 'foreign' } });
  await assert.rejects(policy.installContribution(request));
  generated.save = save;
  assert.equal((await policy.preflightContribution(request)).data.status, 'READY');
  const originalPayload = structuredClone(payload);
  delete payload.placement;
  payload.contractVersion = 3;
  await assert.rejects(policy.preflightContribution(request));
  SERVICE.DefaultRuntimeReceiverApprovalService = { matchesDeploymentReceiver(role, modules, receiver) {
    return role === 'COMMERCE_STAGED' && modules.length === 1 && modules[0] === 'bidding' &&
      receiver.project === 'project' && receiver.environment === 'local' && receiver.server === 'staged';
  } };
  placement.serverCode = 'otherStaged';
  await assert.rejects(policy.preflightContribution(request));
  placement.serverCode = 'staged';
  assert.equal((await policy.preflightContribution(request)).data.status, 'READY');
  payload.placement = originalPayload.placement;
  await assert.rejects(policy.preflightContribution(request));
  delete payload.placement;
  assert.equal(row, undefined);
  assert.equal((await policy.installContribution(request)).data.status, 'INSTALLED');
  assert.equal((await policy.installContribution(request)).data.status, 'CURRENT');
  delete configuration.bidding.stores.stageStore;
  const sellerRef = { module: 'customer', schema: 'customer', code: 'seller' };
  const product = { productCode: 'published', price: { currency: 'POINTS' }, localizedAttributes: { ownerRef: sellerRef } };
  SERVICE.DefaultProductDiscoveryService = { detail: async () => ({ product }) };
  await assert.rejects(offers.resolve({ tenant, enterpriseCode: 'merchant' }, 'published', 'stageStore'));
  product.localizedAttributes.commerceBidding = { enabled: true, sellerRef };
  assert.deepEqual((await offers.resolve({ tenant, enterpriseCode: 'merchant' }, 'published', 'stageStore')).sellerRef, sellerRef);
  await assert.rejects(offers.resolve({ tenant, enterpriseCode: 'foreign' }, 'published', 'stageStore'));
  await assert.rejects(policy.customerTerms(tenant, 'stageStore'), 'Staged must never return Operational checkout terms');
  assert.equal(await policy.selected({ tenant: 'foreign' }, 'stageStore'), undefined);
  row = undefined;
  configuration.bidding.stores.stageStore = { enterpriseCode: 'merchant', currency: 'POINTS' };
  await assert.rejects(policy.selected({ tenant }, 'stageStore'), 'A disappeared adopted record cannot restore the fallback');
});

test('round get accepts omitted sort/filter defaults through actual initializer and Mongo read',async t=>{
  const f=fixture(t), request={tenant:'tenant',enterpriseCode:'merchant'};
  assert.deepEqual(await auction.records(request,{code:'round'}),[]);
  f.rows.push({code:'round',enterpriseCode:'merchant',status:'OPEN'}, {code:'round',enterpriseCode:'foreign',status:'OPEN'});
  assert.equal((await auction.records(request,{code:'round'})).length,1);
  assert.deepEqual(f.calls[0].query,{code:'round',enterpriseCode:'merchant'});
  assert.equal(f.calls[0].options.limit,1); assert.equal(f.calls[0].options.skip,0);
  assert.equal(f.calls[0].options.sort,undefined);
});

test('round persistence failure exposes only registered safe boundary code',async t=>{
  const f=fixture(t);f.fail=true;
  await assert.rejects(auction.records({tenant:'tenant',enterpriseCode:'merchant'},{code:'round'}),e=>
    e.code==='ERR_BIDDING_ROUND_READ_UNAVAILABLE' && !e.message.includes('private'));
  assert.equal(definitions.ERR_BIDDING_ROUND_READ_UNAVAILABLE.code,'503');
});

test('Product discovery failure is distinguished from round storage without changing signed actor',async t=>{
  const f=fixture(t),request={tenant:'tenant',enterpriseCode:'merchant',authData:{entCode:'participant',loginId:'original'}};
  const original=structuredClone(request);
  SERVICE.DefaultProductDiscoveryService={detail:async r=>{
    assert.deepEqual(r,{tenant:'tenant',productCode:'product',storeCode:'store',locale:'en',query:{}});
    throw Error('private search diagnostic');
  }};
  await assert.rejects(offers.resolve(request,'product','store'),e=>e.code==='ERR_BIDDING_OFFER_READ_UNAVAILABLE' && !e.message.includes('private'));
  assert.deepEqual(request,original);assert.equal(f.calls.length,0);
  assert.equal(definitions.ERR_BIDDING_OFFER_READ_UNAVAILABLE.code,'503');
});

test('public catalogue handoff composes real Product discovery and retained enterprise guard without actor rewrite',async t=>{
  fixture(t);
  const discovery=require('../../baseCommerce/modules/product/src/service/defaultProductDiscoveryService');
  const enrichment=require('../../baseCommerce/modules/product/src/service/defaultProductSearchEnrichmentService');
  const version='a'.repeat(64), sellerRef={module:'customer',schema:'customer',code:'seller'};
  const row={code:'projection',tenant:'tenant',enterpriseCode:'merchant',storeCode:'store',locale:'en',
    productCode:'product',publicationVersion:version,sourceHash:'hash',status:'STALE',payload:{
      variantSkuMap:{variant:'SKU'},localizedAttributes:{commerceBidding:{enabled:true,sellerRef}}}};
  const config={bidding:{stores:{store:{enterpriseCode:'merchant',locale:'en',currency:'POINTS'}}},
    product:structuredClone(require('../../baseCommerce/modules/product/config/properties').product)};
  config.product.discovery.activationService='ActiveReader';
  CONFIG.get=key=>config[key];
  const requests=[], prices=[];
  const reader={...discovery,publicationSelections:new WeakMap(),searchSelected:async(r,q)=>{
    requests.push(structuredClone(r));
    assert.equal(q.status,'STALE');assert.deepEqual(q.publicationVersion,[version]);
    return [structuredClone(row)];
  }};
  Object.assign(SERVICE,{
    DefaultProductDiscoveryService:reader,ActiveReader:{activeVersions:async()=>[version]},
    DefaultProductSearchEnrichmentService:enrichment,
    DefaultProductSearchProjectionService:{get:async r=>{
      assert.deepEqual(r.query,{tenant:'tenant',storeCode:'store',code:{$in:['projection']}});
      return {code:'SUC_FIND_00000',count:1,result:[structuredClone(row)]};
    }},
    DefaultStoreService:{get:async()=>({code:'SUC_FIND_00000',count:1,result:[{tenant:'tenant',code:'store',enterpriseRef:{code:'merchant'},status:'ACTIVE',defaultCurrency:'POINTS'}]})},
    DefaultCustomerPriceSummaryService:{summarize:async r=>{
      prices.push(r);return {product:{unitAmount:'1',currency:'POINTS'}};
    }},
    DefaultCustomerAvailabilitySummaryService:{summarize:async()=>({product:{available:true,status:'IN_STOCK'}})}
  });
  const request={tenant:'tenant',enterpriseCode:'merchant',participantEnterpriseCode:'participant',
    authData:{tenant:'tenant',entCode:'participant',enterpriseCode:'participant',loginId:'seller'},
    headers:{authorization:'original-token'},payload:{owner:'private'},query:{view:'PRIVATE'},
    productReferences:[{targetVersion:'forged'}],indexConfiguration:{code:'forged'},sellerRefs:[sellerRef]};
  const before=structuredClone(request);
  // The original mixed signed scope must still fail Product's unchanged guard.
  await assert.rejects(reader.detail({...request,productCode:'product',storeCode:'store',locale:'en',query:{}}),/Activated Product enterprise scope is invalid/);
  assert.equal(prices.length,0);requests.length=0;
  const offer=await offers.resolve(request,'product','store');
  assert.deepEqual(offer.sellerRef,sellerRef);assert.equal(offer.product.price.currency,'POINTS');
  assert.deepEqual(request,before);
  assert.deepEqual(Object.keys(requests[0]).sort(),['indexConfiguration','locale','productCode','query','storeCode','tenant']);
  assert.equal(requests[0].indexConfiguration,undefined);
  assert.equal(prices[0].enterpriseCode,'merchant');
  assert.deepEqual(prices[0].productReferences,[{productCode:'product',storeCode:'store',targetVersion:version}]);
  const count=requests.length;
  await assert.rejects(offers.resolve({...request,enterpriseCode:'foreign'},'product','store'));
  assert.equal(requests.length,count,'Store admission still fails before public discovery');
  row.tenant='foreign';
  await assert.rejects(offers.resolve(request,'product','store'),{code:'ERR_BIDDING_OFFER_READ_UNAVAILABLE'});
});

test('round creation and transitions obey generated nullable schema, real managed save/update and BSON adapter',async t=>{
  fixture(t);
  const {BSON,ObjectId}=require('mongodb'), clone=v=>BSON.deserialize(BSON.serialize(v));
  const concurrency=require('../../../../nodics.foundation/modules/nDatabase/database/src/service/schema/defaultModelConcurrencyService');
  const saveInit=require('../../../../nodics.foundation/modules/nDatabase/database/src/service/procs/save/defaultModelSaveInitializerService');
  const updateInit=require('../../../../nodics.foundation/modules/nDatabase/database/src/service/procs/update/defaultModelsUpdateInitializerService');
  const timestamp=require('../../../../nodics.foundation/modules/nDatabase/database/src/service/interceptors/defaultInterceptorService');
  const handler=require('../../../../nodics.foundation/modules/nDatabase/mongodb/src/service/model/defaultMongodbDatabaseModelHandlerService');
  const rawSchema=require('../src/schemas/schemas').bidding.biddingAuctionRound;
  assert.equal(concurrency.getField(rawSchema),'revision');
  let rows=[],writes=0,loseAck=false,race=false,historical=false;
  const match=(row,q)=>Object.entries(q).every(([k,v])=>row[k]===v);
  function validate(model){
    for(const key of ['startsAt','endsAt','graceEndsAt','pending','selection']) {
      const types=handler.resolveBsonType(rawSchema.definition[key].type);
      const type=model[key]===null?'null':model[key] instanceof Date?'date':typeof model[key];
      assert.ok(types.includes(type),`${key} must satisfy generated BSON type`);
    }
  }
  const schema={...mongo,rawSchema,primaryKey:'code',versioned:false,transactionOptions:()=>({}),
    getItems:async r=>rows.filter(row=>match(row,r.query)).map(clone),
    insertOne:async model=>{
      validate(model); const persisted=clone({...model,_id:new ObjectId()});
      if(race){race=false;rows.push(persisted);throw Error('duplicate identity');}
      assert.ok(!rows.some(row=>row.code===model.code||row.listingKey===model.listingKey));
      writes++;rows.push(persisted);
      if(loseAck){loseAck=false;throw Error('lost insert acknowledgement');}
      return {acknowledged:true,insertedId:persisted._id};
    },
    findOneAndUpdate:async(q,update,options)=>{
      assert.equal(options.upsert,false);
      const row=rows.find(row=>match(row,q));if(!row)return {ok:1,value:null};
      const next=clone({...row,...update.$set});validate(next);writes++;Object.assign(row,next);return {ok:1,value:clone(row)};
    }};
  Object.assign(SERVICE,{DefaultModelConcurrencyService:concurrency,
    DefaultModelValidatorService:{validateMandate:async()=>true,validateDataType:async()=>true},
    DefaultBiddingAuctionNotificationService:{capture:(_r,p)=>p},
    DefaultBiddingAuctionRoundService:{
      get:async r=>{ const result=await schema.getItems(r);return {code:"SUC_FIND_00000",count:result.length,result}; },
      save:async r=>{
        assert.equal(Object.hasOwn(r.model,'revision'),false);
        if(historical) rows.push(clone({...r.model,revision:0,_id:new ObjectId(),floor:'99'}));
        r={...r,schemaModel:schema};concurrency.initializeSave(r);await timestamp.setUpdatedTimestamp(r,{});
        return {code:"SUC_SAVE_00000",result:await saveInit.persistModel(r)};
      },
      update:async r=>{r={...r,schemaModel:schema};await timestamp.setUpdatedTimestamp(r,{});return new Promise((resolve,reject)=>({...updateInit,LOG:{debug(){}}}).executeQuery(r,{},
        {nextSuccess:(_r,res)=>resolve(res.success),error:(_r,_s,e)=>reject(e)}));}
    }});
  const sellerRef={module:'profile',schema:'customer',code:'seller'},request={tenant:'tenant',enterpriseCode:'merchant',storeCode:'store',
    sellerRefs:[sellerRef],buyerRef:sellerRef,idempotencyKey:'original-round',payload:{confirmed:true,storeCode:'store',productCode:'product',variantCode:'variant'}};
  let endsAt='2099-01-01T00:00:00.000Z';
  CONFIG.get=key=>key==='bidding'?{offerService:'TestOffer'}:undefined;
  SERVICE.TestOffer={auction:async()=>({product:{variantCodes:['variant']},sellerRef,publicationCode:'publication',floor:'1',store:{currency:'POINTS'},startsAt:null,endsAt})};
  const owner={...auction,participant:async r=>r,policy:()=>({graceHours:1,holdTiming:'RESERVE_ON_BID',maximumBids:100,maximumCommands:200}),
    ports:()=>({publication:async()=>({confirmed:true,publicationCode:'publication'})})};
  for(const fault of ['none','lost-ack','duplicate']){
    rows=[];writes=0;loseAck=fault==='lost-ack';race=fault==='duplicate';
    const result=await owner.open(request),stored=rows[0];
    assert.equal(result.revision,1);assert.equal(stored.startsAt,null);assert.ok(stored.endsAt instanceof Date);
    assert.equal((await owner.load(request,result.code)).endsAt,endsAt);
    const count=writes;await owner.open(request);assert.equal(writes,count);assert.equal(rows.length,1);
    const previous=await owner.load(request,result.code);
    const next=await owner.save(request,previous,{status:'GRACE',pending:{action:'CLOSE',bidCode:undefined}});assert.equal(next.revision,2);
    await assert.rejects(owner.save(request,previous,{status:'CANCELLED'}));assert.equal(rows[0].status,'GRACE');
  }
  rows=[];endsAt=null;
  await owner.open(request);assert.equal(rows[0].endsAt,null);assert.equal(rows[0].graceEndsAt,null);
  rows=[];writes=0;historical=true;
  await assert.rejects(owner.open(request));assert.equal(writes,0);assert.equal(rows[0].floor,'99');assert.equal(rows[0].revision,0);
  await assert.rejects(owner.open(request));assert.equal(writes,0);
});

test('Bidding accepts only its original generated merchant page and acknowledged exact successor', async t => {
  fixture(t);
  const request={tenant:'tenant',enterpriseCode:'merchant'}, row={code:'round',tenant:'tenant',enterpriseCode:'merchant',revision:3};
  const fail=error=>error.code==='ERR_BIDDING_ROUND_READ_UNAVAILABLE';
  const get=response=>{SERVICE.DefaultBiddingAuctionRoundService.get=async()=>response;};
  for(const response of [{code:'SUC_OTHER',count:0,result:[]},{code:'SUC_FIND_00000',count:1,result:[]},
    {code:'SUC_FIND_00000',count:2,result:[row]}, {code:'SUC_FIND_00000',count:1,result:[{...row,tenant:'other'}]},
    {code:'SUC_FIND_00000',count:1,result:[{...row,code:'other'}]}, {code:'SUC_FIND_00000',count:1,result:[row],data:[]}]) {
    get(response);await assert.rejects(auction.records(request,{code:'round'}),fail);
  }
  const successor={...row,revision:4,status:'CANCELLED'};
  get({code:'SUC_FIND_00000',count:1,result:[successor]});
  SERVICE.DefaultBiddingAuctionNotificationService={capture:(_r,p)=>p};
  for(const receipt of [{code:'SUC_UPD_00000',result:{acknowledged:false,matchedCount:1,modifiedCount:1}},
    {code:'SUC_UPD_00000',result:{matchedCount:1,modifiedCount:0}},
    {code:'SUC_OTHER',result:{acknowledged:true,matchedCount:1,modifiedCount:1}}]){
    SERVICE.DefaultBiddingAuctionRoundService.update=async()=>receipt;
    await assert.rejects(auction.save(request,row,{status:'CANCELLED'}));
  }
  SERVICE.DefaultBiddingAuctionRoundService.update=async r=>{
    r.model.status='CANCELLED';return {code:'SUC_UPD_00000',result:{matchedCount:1,modifiedCount:1}};
  };
  await assert.rejects(auction.save(request,row,{status:'GRACE'}));
});
