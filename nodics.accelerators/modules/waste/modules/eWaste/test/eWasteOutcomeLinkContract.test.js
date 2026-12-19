/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics - Copyright (c) 2026. Governed by the root LICENSE. */
/** @module eWaste/test/eWasteOutcomeLinkContract @description Protects record-specific outcome links and immutable Communication intent recovery. @owner eWaste @layer test
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const service=require('../src/service/defaultEWasteOutcomeCommunicationService');
const { intentCode: communicationIntentCode } = require('../../../../../../nodics.communication/modules/commsCore/src/service/defaultCommunicationCoreService');
const firstIntent = communicationIntentCode('tenant-a', 'waste-outcome:WST_A:REVIEW');
const config={enabled:true,connectionName:'engagement',templateCode:'TEST',detailLinks:{TELEGRAM:{url:'https://t.me/test_bot',parameter:'startapp'},IN_APP:{url:'https://example.test/mobile',parameter:'submission'}}};
const legacyJourney = { readPolicy: async () => ({ active: true }) };
test('outcome commands keep exact Operational Communication authority without a connection alias', async t => {
 const experience = require('../src/service/defaultEWasteExperienceService');
 const previous = global.SERVICE;
 t.after(() => { if (previous === undefined) delete global.SERVICE; else global.SERVICE = previous; });
 const authority = { publication: 'OPERATIONAL', environment: 'pilot', server: 'communications' };
 const history = [];
 global.SERVICE = {
  DefaultEWasteExperienceService: { ...experience, settings: () => ({ targetAuthorities: { engagement: authority } }) },
  DefaultModuleService: { invokeModule: async input => { history.push(input); return { data: { accepted: true } }; } },
 };
 const request = { tenant: 'customerTenant', authData: { entCode: 'authorizedEnterprise' }, idempotencyKey: 'original' };
 const payload = { sourceModule: 'eWaste', sourceCode: 'SUBMISSION' };
 assert.deepEqual(await service.invokeCommunication(request, { ...config, connectionName: null }, '/internal/communications', payload), { accepted: true });
 await service.invokeCommunication(request, { ...config, connectionName: 'explicitCommsAlias' }, '/internal/communications', payload);
 assert.deepEqual(history.map(call => call.connectionName), [null, 'explicitCommsAlias']);
 for (const call of history) {
  assert.equal(call.moduleName, 'commsApi');
  assert.equal(call.local, false);
  assert.deepEqual(call.targetAuthority, authority);
  assert.deepEqual(call.secureTransport, { required: true });
  assert.equal(call.followRedirects, false);
  assert.equal(call.maxAttempts, 1);
  assert.equal(call.header.Authorization, undefined);
  assert.equal(call.header['X-Enterprise-Code'], 'authorizedEnterprise');
  assert.equal(call.header['Idempotency-Key'], 'original');
  assert.equal(call.requestBody, payload);
 }
});
test('outcome links preserve the exact record and use deployment-owned destinations',()=>{
 assert.equal(service.detailLink(config,'TELEGRAM','WST_A'),'https://t.me/test_bot?startapp=WST_A');
 assert.equal(service.detailLink(config,'IN_APP','WST_A'),'https://example.test/mobile?submission=WST_A');
 assert.equal(service.detailLink({},'TELEGRAM','WST_A'),null);
 assert.throws(()=>service.detailLink(config,'TELEGRAM','../../other'));
 assert.throws(()=>service.detailLink({detailLinks:{TELEGRAM:{url:'javascript:alert(1)',parameter:'code'}}},'TELEGRAM','WST_A'));
});
test("in-app links follow the selected experience endpoint independently of CORS admission", (t) => {
  const owner = require("../config/properties").eWaste;
  const router = require("../../../../../../nodics.foundation/modules/nRouter/src/service/defaultHttpHardeningService");
  const previous = { CONFIG: global.CONFIG, SERVICE: global.SERVICE, NODICS: global.NODICS };
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete global[key];
      else global[key] = value;
    }
  });
  const cors = {
    enabled: true,
    originDefaults: { host: "standalone.example.test", protocol: "https" },
    originEndpointDefaults: {
      partnerBrowser: { port: 4460 },
      partnerMiniApp: "https://mini.example.test",
    },
    originEndpointOverrides: { partnerBrowser: false },
  };
  const effective = { eWaste: structuredClone(owner), httpHardening: { cors } };
  global.CONFIG = { get: (key) => effective[key] };
  global.SERVICE = { DefaultHttpHardeningService: router };
  let activeModules = ["partner.experience"];
  global.NODICS = { getActiveModules: () => activeModules };

  const communication = effective.eWaste.outcomeCommunication;
  assert.equal(service.detailLink(communication, "IN_APP", "WST_A"), null);
  effective.eWaste.application.frontendModuleName = "custom.experience";
  assert.equal(service.detailLink(communication, "IN_APP", "WST_A"), null);
  communication.detailLinks.IN_APP.endpointCode = "partnerBrowser";
  assert.equal(service.detailLink(communication, "IN_APP", "WST_A"), null);
  effective.eWaste.application.projectModuleName = "partner.experience";
  const origin = "https://standalone.example.test:4460";
  assert.equal(router.resolveAllowedOrigin(origin, cors), undefined);
  assert.equal(service.detailLink(communication, "IN_APP", "WST_A"), origin + "/mobile?submission=WST_A");
  assert.equal(service.detailLink(communication, "TELEGRAM", "WST_A"), null);

  activeModules = [];
  assert.equal(service.detailLink(communication, "IN_APP", "WST_A"), null);
  activeModules = ["partner.experience"];
  cors.originEndpoints = [{ code: "partnerBrowser", port: 443, host: "proxy.example.test" }];
  assert.equal(service.detailLink(communication, "IN_APP", "WST_A"), "https://proxy.example.test/mobile?submission=WST_A");
  cors.originEndpoints = { partnerBrowser: "https://proxy.example.test/cannot-be-an-origin" };
  assert.throws(() => service.detailLink(communication, "IN_APP", "WST_A"), /concrete HTTP/);
  delete cors.originEndpoints;
  delete cors.originEndpointDefaults.partnerBrowser;
  assert.equal(service.detailLink(communication, "IN_APP", "WST_A"), null);
});

test("an active pack and matching local storefront metadata supply the inherited mobile endpoint", (t) => {
  const owner = require("../config/properties");
  const metadata = require("../package.json");
  const router = require("../../../../../../nodics.foundation/modules/nRouter/src/service/defaultHttpHardeningService");
  const Nodics = require("../../../../../../nodics.foundation/modules/nConfig/bin/nodics");
  const moduleService = require("../../../../../../nodics.foundation/modules/nService/src/service/module/defaultModuleService");
  const moduleTopology = require("../../../../../../nodics.foundation/modules/nService/src/service/module/defaultModulesConfigurationService");
  const routerService = require("../../../../../../nodics.foundation/modules/nRouter/src/service/router/defaultRouterService");
  const previous = { CONFIG: global.CONFIG, SERVICE: global.SERVICE, NODICS: global.NODICS, UTILS: global.UTILS };
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete global[key];
      else global[key] = value;
    }
  });

  const roles = metadata.nodics.storefrontCors.frontend;
  const definitions = owner.httpHardening.cors.originEndpointDefaults;
  const browser = definitions[roles.endpoints.browser];
  const telegram = definitions[roles.endpoints.telegram];
  const cors = {
    enabled: true,
    originDefaults: { host: "standalone.example.test", protocol: "https" },
    originEndpointDefaults: {
      [roles.endpoints.browser]: { ...browser, port: browser.port.fallback },
      [roles.endpoints.telegram]: telegram.fallback,
    },
    originEndpointOverrides: { [roles.endpoints.browser]: false },
  };
  const eWaste = structuredClone(owner.eWaste);
  eWaste.application.projectModuleName = "selected.waste.pack";
  eWaste.application.frontendModuleName = roles.packageName;
  const moduleConfig = { endpoint: { port: 4300 }, options: {} };
  global.CONFIG = { get: key => ({ eWaste, httpHardening: { cors } })[key] };
  global.UTILS = { isBlank: value => value === undefined };
  global.SERVICE = {
    DefaultHttpHardeningService: router,
    DefaultModuleService: moduleService,
    DefaultRouterService: routerService,
    DefaultModulesConfigurationService: {
      ...moduleTopology,
      modules: { eWaste: { getOptions: () => moduleTopology.normalizeModuleConfiguration(moduleConfig).options } },
    },
  };
  global.NODICS = new Nodics();
  NODICS.addRawModule(metadata, __dirname);
  NODICS.setActiveModules(["eWaste", eWaste.application.projectModuleName]);

  const communication = eWaste.outcomeCommunication;
  const browserOrigin = "https://standalone.example.test:" + browser.port.fallback;
  assert.equal(service.inAppDetailDestination(), browserOrigin + "/mobile");
  assert.equal(service.detailLink(communication, "IN_APP", "WST_B"), browserOrigin + "/mobile?submission=WST_B");
  assert.equal(router.resolveAllowedOrigin(browserOrigin, cors), undefined);
  assert.equal(service.detailLink(communication, "TELEGRAM", "WST_B"), null);

  cors.originEndpointDefaults[roles.endpoints.browser].port = 3690;
  assert.equal(service.inAppDetailDestination(), "https://standalone.example.test:3690/mobile");
  cors.originEndpoints = { [roles.endpoints.browser]: "https://custom.example.test" };
  assert.equal(service.inAppDetailDestination(), "https://custom.example.test/mobile");

  communication.detailLinks.IN_APP.endpointCode = null;
  assert.equal(service.inAppDetailDestination(), null);
  communication.detailLinks.IN_APP.url = "https://custom.example.test/items";
  assert.equal(service.detailLink(communication, "IN_APP", "WST_B"), "https://custom.example.test/items?submission=WST_B");
  delete communication.detailLinks.IN_APP.url;
  delete communication.detailLinks.IN_APP.endpointCode;

  eWaste.application.frontendModuleName = "foreign.waste.experience";
  assert.equal(service.inAppDetailDestination(), null);
  eWaste.application.frontendModuleName = roles.packageName;
  moduleConfig.remoteOnly = true;
  assert.equal(service.inAppDetailDestination(), null);
  delete moduleConfig.remoteOnly;
  moduleConfig.options.remoteOnly = true;
  assert.equal(service.inAppDetailDestination(), null);
  delete moduleConfig.options.remoteOnly;
  NODICS.setActiveModules(["eWaste"]);
  assert.equal(service.inAppDetailDestination(), null);
  NODICS.setActiveModules([eWaste.application.projectModuleName]);
  assert.equal(service.inAppDetailDestination(), null);
  NODICS.setActiveModules(["eWaste", eWaste.application.projectModuleName]);
  NODICS.addRawModule({ ...metadata, nodics: { ...metadata.nodics, storefrontCors: undefined } }, __dirname);
  assert.equal(service.inAppDetailDestination(), null);
});

test('new recorded outcomes pass the exact public feedback and detail link to Communication',async()=>{
 let payload;
 const submission={code:'WST_A',submissionStatus:'APPROVED',submitterRef:{code:'OWNER'},metadata:{origin:{channel:'TELEGRAM',identityLinkCode:'LINK'},publicReason:'Accepted after inspection.',reviewKey:'REVIEW'}};
 global.SERVICE={DefaultEWasteJourneyService:legacyJourney,DefaultEWasteExperienceService:{settings:()=>({outcomeCommunication:config}),remote:async(_r,_m,_c,_p,_v,body)=>{payload=body;return{intentCode:firstIntent,status:'DELIVERED',revision:2,ignoredPrivateMember:'exclude this'};},store:()=>({one:async()=>submission,update:async(_s,_r,current,patch)=>({...current,...patch})})}};
 const result=await service.notify({tenant:"tenant-a"},submission);
 assert.deepEqual(payload.variables,{submissionCode:'WST_A',status:'APPROVED',comment:'Accepted after inspection.',detailUrl:'https://t.me/test_bot?startapp=WST_A'});
 assert.deepEqual(result.metadata.outcomeDelivery,{intentCode:firstIntent,status:'DELIVERED',revision:2});
});
test('existing delivered content is not recreated and explicit retry uses the original intent after template changes',async()=>{
 let calls=[];
 const submission={code:'WST_A',submissionStatus:'APPROVED',metadata:{reviewKey:'R',outcomeDelivery:{intentCode:'ORIGINAL',status:'RETRY_PENDING'}}};
 global.SERVICE={DefaultEWasteJourneyService:legacyJourney,DefaultEWasteExperienceService:{settings:()=>({outcomeCommunication:{...config,detailLinks:{IN_APP:{url:'invalid',parameter:'x'}}}}),remote:async(...args)=>{calls.push(args);return{intentCode:'ORIGINAL',status:'DELIVERED',revision:2};},store:()=>({one:async()=>submission,update:async(_s,_r,current,patch)=>({...current,...patch})})}};
 await service.notify({tenant:"tenant-a"},submission);assert.equal(calls.length,0);
 await service.notify({tenant:"tenant-a",retryDelivery:true},submission);assert.equal(calls.length,1);assert.equal(calls[0][3],'/internal/communications/ORIGINAL/retry');
});

function recoveryFixture(pointer, remote, readback) {
 const submission={code:'WST_A',submissionStatus:'REJECTED',submitterRef:{code:'OWNER'},metadata:{reviewKey:'REVIEW',outcomeDelivery:pointer}};
 const writes=[],calls=[];
 global.SERVICE={DefaultEWasteJourneyService:legacyJourney,DefaultEWasteExperienceService:{settings:()=>({outcomeCommunication:config}),remote:async(...args)=>{calls.push(args);return remote(...args);},store:()=>({one:async()=>readback||submission,update:async(_s,_r,current,patch)=>{writes.push(patch);return {...current,...patch};}})}};
 return {submission,writes,calls};
}
test('failed retries retain the original uncertain or retry-pending intent without metadata writes',async()=>{
 for(const status of ['UNCERTAIN','RETRY_PENDING']) {
  const pointer={intentCode:'ORIGINAL',status,revision:3};
  const f=recoveryFixture(pointer,async()=>{throw Error('Transport unavailable');});
  const result=await service.notify({tenant:"tenant-a",retryDelivery:true},f.submission);
  assert.deepEqual(result.metadata.outcomeDelivery,pointer);
  assert.equal(f.writes.length,0);
  assert.equal(f.calls.length,1);
  assert.equal(f.calls[0][3],'/internal/communications/ORIGINAL/retry');
 }
});
test('malformed, mismatched and regressive retry acknowledgements cannot erase or replace the pointer',async()=>{
 for(const delivery of [null,{}, {intentCode:'OTHER',status:'DELIVERED',revision:4}, {intentCode:'ORIGINAL',status:'',revision:4}, {intentCode:'ORIGINAL',status:'DELIVERED'}, {intentCode:'ORIGINAL',status:'DELIVERED',revision:2}]) {
  const pointer={intentCode:'ORIGINAL',status:'UNCERTAIN',revision:3};
  const f=recoveryFixture(pointer,async()=>delivery);
  const result=await service.notify({tenant:"tenant-a",retryDelivery:true},f.submission);
  assert.deepEqual(result.metadata.outcomeDelivery,pointer);
  assert.equal(f.writes.length,0);
 }
});
test('failed or stale retries preserve a concurrently advanced source pointer',async()=>{
 for(const fail of [true,false]) {
  const pointer={intentCode:'ORIGINAL',status:'RETRY_PENDING',revision:3};
  const readback={code:'WST_A',submissionStatus:'REJECTED',submitterRef:{code:'OWNER'},metadata:{reviewKey:'REVIEW',outcomeDelivery:{intentCode:'ORIGINAL',status:'DELIVERED',revision:5}}};
  const f=recoveryFixture(pointer,async()=>{if(fail)throw Error('Transport unavailable');return{intentCode:'ORIGINAL',status:'RETRY_PENDING',revision:4};},readback);
  assert.equal(await service.notify({tenant:"tenant-a",retryDelivery:true},f.submission),readback);
  assert.equal(f.writes.length,0);
 }
});
test('a confirmed original retry may replace the source projection',async()=>{
 const delivery={intentCode:'ORIGINAL',status:'DELIVERED',revision:4};
 const f=recoveryFixture({intentCode:'ORIGINAL',status:'RETRY_PENDING',revision:3},async()=>delivery);
 const result=await service.notify({tenant:"tenant-a",retryDelivery:true},f.submission);
 assert.deepEqual(result.metadata.outcomeDelivery,delivery);
 assert.equal(f.writes.length,1);
});
test('an equal-revision or different-intent readback never overwrites the fresh source pointer',async()=>{
 for(const intentCode of ['ORIGINAL','CONCURRENT']) {
  const readback={code:'WST_A',submissionStatus:'REJECTED',submitterRef:{code:'OWNER'},metadata:{reviewKey:'REVIEW',outcomeDelivery:{intentCode,status:'UNCERTAIN',revision:4}}};
  const f=recoveryFixture({intentCode:'ORIGINAL',status:'RETRY_PENDING',revision:3},async()=>({intentCode:'ORIGINAL',status:'DELIVERED',revision:4}),readback);
  assert.equal(await service.notify({tenant:"tenant-a",retryDelivery:true},f.submission),readback);
  assert.equal(f.writes.length,0);
 }
});
test('a first acknowledgement survives failure of its immediate explicit retry',async()=>{
 let attempts=0;
 const delivery={intentCode:firstIntent,status:'RETRY_PENDING',revision:1};
 const f=recoveryFixture(undefined,async()=>{if(++attempts===2)throw Error('Transport unavailable');return delivery;});
 const result=await service.notify({tenant:"tenant-a",retryDelivery:true},f.submission);
 assert.deepEqual(result.metadata.outcomeDelivery,delivery);
 assert.equal(f.calls.length,2);
 assert.equal(f.calls[1][3],'/internal/communications/'+firstIntent+'/retry');
});
test('an unavailable initial notification remains pending without inventing an intent',async()=>{
 const f=recoveryFixture(undefined,async()=>{throw Error('Transport unavailable');});
 const result=await service.notify({tenant:"tenant-a"},f.submission);
 assert.equal(result.metadata.outcomeDelivery.status,'PENDING');
 assert.equal(result.metadata.outcomeDelivery.intentCode,undefined);
});

function governedPolicyFixture(t, outcome) {
 const previousConfig = global.CONFIG;
 const previousService = global.SERVICE;
 t.after(() => { global.CONFIG = previousConfig; global.SERVICE = previousService; });
 const rows = [];
 const read = [];
 const current = { code: 'APPLICATION', tenant: 'tenant-a', active: true, outcomeCommunication: outcome };
 const fixture = recoveryFixture(undefined, async () => {
  return { intentCode: firstIntent, status: 'RETRY_PENDING', revision: 1 };
 });
 fixture.submission.metadata.origin = { channel: 'TELEGRAM', identityLinkCode: 'ORIGINAL_LINK' };
 const request = { tenant: current.tenant, authData: { tenant: current.tenant, entCode: 'enterprise-a' } };
 global.CONFIG = { get: () => ({ application: { code: current.code } }) };
 global.SERVICE.DefaultEWasteJourneyService = require('../src/service/defaultEWasteJourneyService');
 global.SERVICE.DefaultWastePersistenceService = {
  context: input => ({ tenant: input.tenant, authData: { ownerFixture: true } }),
  fail: code => { throw new Error(code); },
 };
 global.SERVICE.DefaultEWasteJourneyPolicyService = {
  get: async input => {
   read.push(input);
   assert.deepEqual(input.query, { tenant: current.tenant, code: current.code });
   assert.equal(input.options.skipItemCache, true);
   return { code: 'SUC_FIND_00000', count: rows.length, total: rows.length, result: rows.map(row => structuredClone(row)) };
  },
 };
 return { ...fixture, current, request, rows, read };
}

test('governed consent and Telegram destination drive first use with only exact active owner evidence', async t => {
 const configured = { enabled: true, telegramDetailUrl: 'https://t.me/approved_bot' };
 const fixture = governedPolicyFixture(t, configured);
 fixture.rows.push(fixture.current);
 await service.notify(fixture.request, fixture.submission);
 const [, , , path, , body] = fixture.calls[0];
 assert.equal(path, '/internal/communications');
 assert.equal(body.recipientAddressReference, 'ORIGINAL_LINK');
 assert.equal(body.variables.detailUrl, 'https://t.me/approved_bot?startapp=WST_A');
 assert.equal(fixture.read.length, 1);
});

test('only an acknowledged missing policy can use an explicit legacy opt-in', async t => {
 const fixture = governedPolicyFixture(t, { enabled: true, telegramDetailUrl: null });
 assert.equal((await service.settingsFor(fixture.request)).enabled, true);
 const owner = global.SERVICE.DefaultEWasteExperienceService;
 owner.settings = () => ({ outcomeCommunication: { ...config, enabled: null } });
 assert.equal((await service.settingsFor(fixture.request)).enabled, false);
 fixture.rows.push(fixture.current);
 assert.equal((await service.settingsFor(fixture.request)).enabled, true);
 owner.settings = tenant => ({ outcomeCommunication: { ...config, enabled: tenant !== fixture.request.tenant } });
 assert.equal((await service.settingsFor(fixture.request)).enabled, false);
 owner.settings = () => ({ outcomeCommunication: { ...config, enabled: 'true' } });
 await assert.rejects(service.settingsFor(fixture.request), /Outcome delivery policy is unavailable/);
});

test('revoked, malformed or wrong-tenant policy cannot fall back to an enabled deployment', async t => {
 const fixture = governedPolicyFixture(t, { enabled: false, telegramDetailUrl: null });
 const original = { intentCode: 'ORIGINAL', status: 'RETRY_PENDING', revision: 1 };
 fixture.submission.metadata.outcomeDelivery = original;
 const retry = { ...fixture.request, retryDelivery: true };
 fixture.rows.push(fixture.current);
 assert.equal(await service.notify(retry, fixture.submission), fixture.submission);
 fixture.current.active = false;
 fixture.current.outcomeCommunication.enabled = true;
 assert.equal(await service.notify(retry, fixture.submission), fixture.submission);
 fixture.current.active = true;
 fixture.current.outcomeCommunication.telegramDetailUrl = 'https://other.example/unsafe_bot';
 await assert.rejects(service.notify(retry, fixture.submission), /Outcome delivery policy is unavailable/);
 fixture.current.tenant = 'other-tenant';
 await assert.rejects(service.notify(retry, fixture.submission), /ERR_EWASTE_JOURNEY_UNAVAILABLE/);
 await assert.rejects(service.notify({ ...retry, tenantCode: 'other-tenant' }, fixture.submission),
   /ERR_EWASTE_JOURNEY_UNAVAILABLE/);
 assert.equal(fixture.calls.length, 0);
 assert.equal(fixture.writes.length, 0);
 assert.deepEqual(fixture.submission.metadata.outcomeDelivery, original);
});

test('count and scope drift cannot reinterpret a policy read as legacy absence', async t => {
 const fixture = governedPolicyFixture(t, { enabled: false, telegramDetailUrl: null });
 const owner = global.SERVICE.DefaultEWasteJourneyPolicyService;
 owner.get = async () => ({ code: 'SUC_FIND_00000', count: 0, total: 1, result: [] });
 await assert.rejects(service.settingsFor(fixture.request), /ERR_EWASTE_JOURNEY_UNAVAILABLE/);
 owner.get = async () => {
  global.CONFIG = { get: () => ({ application: { code: 'CHANGED' } }) };
  return { code: 'SUC_FIND_00000', count: 0, total: 0, result: [] };
 };
 await assert.rejects(service.settingsFor(fixture.request), /ERR_EWASTE_JOURNEY_UNAVAILABLE/);
 assert.equal(fixture.calls.length, 0);
});

for (const revoked of [false, true]) {
 test('lost first reply retains the source-authorized original after policy ' + (revoked ? 'revocation' : 'link change'), async t => {
  const { createHash } = require('node:crypto');
  const fixture = governedPolicyFixture(t, { enabled: true, telegramDetailUrl: 'https://t.me/first_bot' });
  fixture.rows.push(fixture.current);
  let original;
  let lookupAvailable = false;
  let sends = 0;
  let lookups = 0;
  global.SERVICE.DefaultEWasteExperienceService.remote = async (_request, _module, _connection, path, _method, body) => {
   if (path === '/internal/communications') {
    if (original) {
     assert.equal(body.idempotencyKey, original.command.idempotencyKey);
     assert.notEqual(body.variables.detailUrl, original.command.variables.detailUrl);
     throw new Error('Communication idempotency conflict');
    }
    sends++;
    const intentCode = 'COMM_' + createHash('sha256')
      .update(JSON.stringify([fixture.request.tenant, body.idempotencyKey])).digest('hex');
    original = { intentCode, command: structuredClone(body) };
    throw new Error('Lost initial reply');
   }
   lookups++;
   assert.equal(path, '/internal/communications/' + original.intentCode + '/diagnostic');
   assert.deepEqual(body, { sourceModule: 'eWaste', sourceType: 'wasteSubmission', sourceCode: fixture.submission.code });
   if (!lookupAvailable) throw new Error('Original not confirmed yet');
   return { intentCode: original.intentCode, status: 'DELIVERED', revision: 4 };
  };
  const first = await service.notify(fixture.request, fixture.submission);
  assert.equal(first.metadata.outcomeDelivery.status, 'PENDING');
  fixture.submission.metadata = first.metadata;
  fixture.current.outcomeCommunication = { enabled: !revoked, telegramDetailUrl: 'https://t.me/successor_bot' };
  lookupAvailable = true;
  const recovered = await service.notify({ ...fixture.request, retryDelivery: true }, fixture.submission);
  assert.deepEqual(recovered.metadata.outcomeDelivery, { intentCode: original.intentCode, status: 'DELIVERED', revision: 4 });
  assert.equal(original.command.variables.detailUrl, 'https://t.me/first_bot?startapp=WST_A');
  assert.equal(sends, 1);
  assert.equal(lookups, 2);
 });
}

test('revocation between owner acknowledgement and retry holds the original intent', async t => {
 const fixture = governedPolicyFixture(t, { enabled: true, telegramDetailUrl: null });
 fixture.rows.push(fixture.current);
 const owner = global.SERVICE.DefaultEWasteExperienceService;
 const remote = owner.remote;
 owner.remote = async (...args) => {
  const result = await remote(...args);
  fixture.current.outcomeCommunication.enabled = false;
  return result;
 };
 const result = await service.notify({ ...fixture.request, retryDelivery: true }, fixture.submission);
 assert.equal(fixture.read.length, 2);
 assert.equal(fixture.calls.length, 1);
 assert.equal(result.metadata.outcomeDelivery.intentCode, firstIntent);
});

test('a foreign first receipt cannot attach its intent, status or extra content to a Waste outcome', async () => {
 const foreign = communicationIntentCode('tenant-b','waste-outcome:WST_A:REVIEW');
 const f = recoveryFixture(undefined,async()=>({intentCode:foreign,status:'DELIVERED',revision:2}));
 const result = await service.notify({tenant:'tenant-a'},f.submission);
 assert.equal(result.metadata.outcomeDelivery.status,'PENDING');
 assert.equal(result.metadata.outcomeDelivery.intentCode,undefined);
});

test("a response cannot attach to a different recipient, decision or reviewed source", async () => {
  for (const changed of [{ submitterRef: { code: "OTHER" } }, { submissionStatus: "APPROVED" },
    { tenant: "foreign" }, { metadata: { reviewKey: "REVIEW", publicReason: "other" } }]) {
    const current = { code: "WST_A", submissionStatus: "REJECTED", submitterRef: { code: "OWNER" },
      metadata: { reviewKey: "REVIEW" }, ...changed };
    const f = recoveryFixture(undefined, async () => ({ intentCode: firstIntent, status: "DELIVERED", revision: 1 }), current);
    const sending = service.notify({ tenant: "tenant-a" }, f.submission);
    await assert.rejects(sending, /source changed/);
    assert.equal(f.calls.length, 1);
    assert.equal(f.writes.length, 0);
  }
});
