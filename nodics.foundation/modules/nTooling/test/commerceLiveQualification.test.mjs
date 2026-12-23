/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module nTooling/test/commerceLiveQualification @description Independent deployment and failure-stop evidence for canonical Commerce composition. @owner nTooling @layer test
 * @override Add project-specific cases in the contributing module’s test suite.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { commerceQualificationPlan, runCommerceLiveQualification } from '../src/service/project/defaultCommerceLiveQualificationService.mjs';
import { createAcceptanceContext, fetchAcceptanceReceiver } from '../src/service/project/defaultProjectAcceptanceService.mjs';

const roles = ['PLATFORM', 'WCMS_STAGED', 'WCMS_ONLINE', 'PROCESS', 'COMMERCE_STAGED', 'COMMERCE'];
const configuration = { topology: { groups: { backends: roles.map((role, index) => ({ role, functionalModules: role === 'PROCESS' ? ['engagementApi'] : [], server: 'partner-' + index, port: 12000 + index, host: 'localhost' })) } } };
const selection = { releaseModules: ['partner.catalogue'] };
test('no mutation without explicit execution and approval', async () => {
  for (const flags of [{}, { execute: true }, { approvePublications: true }])
    await assert.rejects(runCommerceLiveQualification({ ...flags, configuration, selection }), /Explicit/);
});
test('release fixtures cannot replace canonical gates or inject command arguments', () => {
  assert.throws(() => commerceQualificationPlan({ releaseModules: ['--skip'] }), /releaseModules/);
  assert.throws(() => commerceQualificationPlan(), /releaseModules/);
  assert.deepEqual(commerceQualificationPlan(selection).map(step => step[0]), [
    'acceptance:staged-sample-data', 'acceptance:commerce-publication', 'acceptance:commerce-journey',
  ]);
});
test('independent topology includes Staged Commerce and propagates exact failure', async () => {
  const calls = [], urls = [];
  const options = { configuration, selection, execute: true, approvePublications: true, projectRoot: '/partner', environment: {},
    fetch: async (url, options) => { urls.push(String(url)); assert(options.signal); return Response.json({code: 'SUC_SYS_HEALTH_READY', data: {status: 'UP'}}); },
    run: async (command, args, options) => { calls.push(args); assert.equal(options.cwd, '/partner'); assert(options.timeout > 0); return {}; },
  };
  assert.equal((await runCommerceLiveQualification(options)).status, 'PASSED');
  assert.equal(urls.length, roles.length);
  assert.equal(urls.filter(url => url.includes(':12003/')).length, 1);
  const ambiguous = structuredClone(configuration);
  ambiguous.topology.groups.backends[0].functionalModules.push('engagementApi');
  await assert.rejects(runCommerceLiveQualification({ ...options, configuration: ambiguous }), /configured endpoint/);
  assert(urls.some(url => url.includes(':12005/')));
  assert.equal(calls.length, 3);
  assert(calls[0][0].endsWith('/nTooling/bin/nodics-tool.js'));
  let invoked = 0;
  const denied = new Error('publication denied');
  await assert.rejects(runCommerceLiveQualification({ ...options, run: async () => { if (++invoked === 2) throw denied; } }), error => error === denied);
  assert.equal(invoked, 2);
});
test('unready owner prevents every command and does not start a runtime', async () => {
  let commands = 0;
  for (const notReady of [new Response('{}', { status: 503 }), Response.json({}), Response.json({data: {status:'DOWN'}}),
    Response.json({code:'SUC_SYS_HEALTH_LIVE',data:{status:'UP'}}), new Response('malformed')]) {
    let calls = 0;
    await assert.rejects(runCommerceLiveQualification({ configuration, selection, execute: true, approvePublications: true,
      fetch: async () => ++calls === roles.length ? notReady : Response.json({data: {status:'UP'}}),
      run: async () => { commands++; },
    }), /not ready/);
    assert.equal(calls, roles.length);
  }
  assert.equal(commands, 0);
});
test('shared API context is inert, role-based, bounded and preserves false/zero responses', async () => {
  const calls = [];
  const context = await createAcceptanceContext({ configuration, environment: { NODICS_ACCEPTANCE_ORIGIN: 'https://partner.invalid', NODICS_AUTH_TOKEN: 'test-token' },
    fetch: async (url, options) => { calls.push({ url, options }); return new Response('{"data":false}'); },
  });
  assert.equal(calls.length, 0);
  assert.deepEqual(await context.authenticate(), { Authorization: 'Bearer test-token' });
  assert.equal(await context.request('COMMERCE', '/probe', { headers: { 'x-enterprise-code': 'partner' } }), false);
  assert.equal(calls[0].url.port, String(12000 + roles.indexOf('COMMERCE')));
  assert.equal(calls[0].options.headers['x-enterprise-code'], 'partner');
  assert.equal(calls[0].options.headers.Origin, 'https://partner.invalid');
  assert(calls[0].options.signal);
  const denied = await createAcceptanceContext({ configuration, environment: { NODICS_ACCEPTANCE_ORIGIN: 'https://partner.invalid' },
    fetch: async () => new Response('{"error":"denied"}', { status: 403 }),
  });
  await assert.rejects(denied.request('PLATFORM', '/denied'), /403/);
});

test('private acceptance requests select their own HTTPS receiver and refuse transport overrides before fetch', async t => {
  const calls = [];
  const configured = { topology: { groups: { backends: [
    { role: 'PLATFORM', host: 'http.invalid', port: 8050, httpsHost: 'secure.invalid', httpsPort: 9443 },
    { role: 'COMMERCE', host: 'localhost', port: 8100 },
  ] } } };
  const context = await createAcceptanceContext({ configuration: configured, environment: { NODICS_ACCEPTANCE_ORIGIN: 'https://ui.invalid' },
    fetch: async (url, options) => { calls.push({url, options}); return Response.json({data: true}); } });
  const headers = { Authorization: 'Bearer synthetic-acceptance' };
  await context.request('PLATFORM', '/lookup?code=a%2Fb', {headers, redirect: 'follow'});
  assert.equal(calls[0].url.href, 'https://secure.invalid:9443/lookup?code=a%2Fb');
  assert.equal(calls[0].options.redirect, 'error');
  assert.equal(calls[0].options.headers.Authorization, headers.Authorization);
  await context.request('PLATFORM', '/auth', {method: 'POST', body: '{}'});
  assert.equal(calls[1].url.origin, calls[0].url.origin);
  await context.request('COMMERCE', '/ready');
  assert.equal(calls[2].url.origin, 'http://localhost:8100');
  for (const options of [{headers}, {headers: new Headers({'x-custom-credential':'synthetic'})}, {method: 'POST',body:'{}'}])
    await assert.rejects(context.request('COMMERCE', '/test', options), /HTTPS endpoint/);
  for (const route of ['https://other.invalid/path','//other.invalid/path','/path#fragment'])
    await assert.rejects(context.request('PLATFORM', route, {headers}), /selected receiver/);
  await assert.rejects(context.request('PLATFORM', '/test', {headers, dispatcher: {}}), /verified receiver/);
  await assert.rejects(context.request('PLATFORM', '/test', {headers, secureTransport: {required:true,allowInsecureLoopback:true}}), /exact loopback/);
  await assert.rejects(context.request('COMMERCE', '/test', {headers, secureTransport: Object.create({required:true,allowInsecureLoopback:true})}), /Invalid acceptance transport policy/);
  const inherited = Object.assign(Object.create({allowInsecureLoopback:true}), {required:true});
  await assert.rejects(context.request('COMMERCE', '/test', {headers, secureTransport: inherited}), /configured HTTPS endpoint/);
  assert.equal(calls.length, 3);
  await context.request('COMMERCE', '/local', {headers, secureTransport: {required:true,allowInsecureLoopback:true}});
  assert.equal(calls[3].url.origin, 'http://localhost:8100');
  const previous = process.env.NODE_TLS_REJECT_UNAUTHORIZED;
  t.after(() => { if (previous === undefined) delete process.env.NODE_TLS_REJECT_UNAUTHORIZED; else process.env.NODE_TLS_REJECT_UNAUTHORIZED = previous; });
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
  await assert.rejects(context.request('PLATFORM', '/test', {headers}), /verified receiver/);
  assert.equal(calls.length, 4);
});
test('acceptance failures expose only status or malformed format to operators', async () => {
  const configured = {topology: {groups: {backends: [{role:'PLATFORM',host:'owner.invalid',port:443,protocol:'https'}]}}};
  let response = new Response('synthetic-private-diagnostic',{status:403});
  const context = await createAcceptanceContext({configuration:configured,environment:{NODICS_ACCEPTANCE_ORIGIN:'https://ui.invalid'},fetch:async()=>response});
  await assert.rejects(context.request('PLATFORM','/lookup?secret=synthetic',{headers:{Authorization:'Bearer synthetic'}}), {
    message:'Acceptance request returned HTTP 403'});
  response = Response.json({responseCode:'403',code:'ERR_AUTH_00001',message:'synthetic-private-diagnostic'}, {status:403});
  await assert.rejects(context.request('PLATFORM','/lookup'), {message:'Acceptance request returned HTTP 403 (ERR_AUTH_00001)',code:'ERR_AUTH_00001'});
  response = Response.json({responseCode:'500',code:'ERR_AUTH_00001',message:'synthetic-private-diagnostic'}, {status:403});
  await assert.rejects(context.request('PLATFORM','/lookup'), {message:'Acceptance request returned HTTP 403'});
  response = new Response('synthetic-private-diagnostic');
  await assert.rejects(context.request('PLATFORM','/lookup'), {message:'Acceptance receiver returned invalid JSON'});
});

test('an explicit partner origin uses the same bounded transport and returns the original response', async () => {
  const calls = [];
  const response = Response.json({ready:true});
  const fetchRequest = async (url, options) => { calls.push({url, options}); return response; };
  const options = {method:'POST', headers:{Authorization:'Bearer synthetic'}, body:'{}', redirect:'follow'};
  assert.equal(await fetchAcceptanceReceiver(new URL('https://partner.invalid'), '/probe', options, fetchRequest), response);
  assert.equal(calls[0].url.href, 'https://partner.invalid/probe');
  assert.equal(calls[0].options.redirect, 'error');
  assert(calls[0].options.signal instanceof AbortSignal);
  assert.equal(calls[0].options.headers.Authorization, options.headers.Authorization);
  for (const base of ['http://partner.invalid','https://partner.invalid/foreign','https://partner.invalid/?key=private'])
    await assert.rejects(fetchAcceptanceReceiver(base, '/probe', options, fetchRequest));
  await assert.rejects(fetchAcceptanceReceiver('https://partner.invalid','//foreign.invalid/path',options,fetchRequest));
  assert.equal(calls.length, 1);
});
