/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';

// @nodics-capability-behavior @nodics-area system

/**
 * @module nNms/test/nodeMonitoringRoutes
 * @description Verifies peer notifications and scoped timer cleanup through the declared routes.
 * @layer test
 * @owner nms
 * @override Exercise project-specific behavior in the contributing module’s tests and retain the nms owner checks.
 */
const assert = require('node:assert/strict');
const test = require('node:test');
const owner = require('../src/service/node/defaultNodeManagerService');
const controller = require('../src/controller/defaultNodeManagerController');
const facade = require('../src/facade/defaultNodeManagerFacade');
const routes = require('../src/router/routers').common;

test('notify the System owner at the monitored peer and preserve secured module pings', async t => {
    const requests = [];
    const observed = [];
    const original = Object.getOwnPropertyDescriptors(global);
    t.after(() => {
        for (const key of ['CONFIG', 'NODICS', 'SERVICE']) {
            if (original[key]) Object.defineProperty(global, key, original[key]);
            else delete global[key];
        }
    });
    global.CONFIG = { get: key => ({ nodeId: 'node A', defaultTenant: 'tenant-a' })[key] };
    global.NODICS = { getInternalAuthToken: tenant => { assert.equal(tenant, 'tenant-a'); return 'test-credential'; } };
    global.SERVICE = {
        DefaultNodeConfigurationService: {
            isNodeActive: (name, node) => name === 'cronjob' && node === 'peer',
            updateNodeActive: (name, node) => observed.push([name, node]),
        },
        DefaultModuleService: {
            buildInternalAuthorizationHeader: require('../../nService/src/service/module/defaultModuleService').buildInternalAuthorizationHeader,
            buildRequest: options => { requests.push(options); return options; },
            fetch: async () => true,
        },
    };
    const manager = { ...owner, LOG: { info() {}, error() {} } };
    await manager.notifyNode('cronjob', ['node A', 'inactive', 'peer']);
    await manager.checkActiveNode('cronjob', ['peer']);
    const route = routes.nodeStateChanges.nodeActivatedPost;
    assert.equal(route.secured, true);
    assert.deepEqual(routes.nodeStateChanges.options.targetModules, [requests[0].moduleName]);
    assert.equal(requests[0].methodName, route.method);
    assert.equal('/' + requests[0].apiName, route.key.replace(':nodeId', 'node%20A'));
    assert.equal(requests[0].connectionName, 'cronjob');
    assert.deepEqual(requests.map(r => r.nodeId), ['peer', 'peer']);
    assert.deepEqual(observed, [['cronjob', 'peer']]);
    assert.equal(requests[1].methodName, 'GET');
    assert.equal(requests[1].moduleName, 'cronjob');
    assert.equal(requests[1].apiName, 'ping');
    for (const req of requests) {
        assert.deepEqual(req.secureTransport, { required: true });
        assert.equal(req.followRedirects, false);
        assert.equal(req.header.Authorization, 'Bearer test-credential');
    }
});

test('separate transport outages from refusals and process every eligible peer', async t => {
    const prior = { CONFIG: global.CONFIG, SERVICE: global.SERVICE };
    t.after(() => Object.assign(global, prior));
    global.CONFIG = { get: key => ({nodeId: 'self', defaultTenant: 'tenant-a'})[key] };
    const refusal = Object.assign(new Error('operator not authorized'), {status: 403});
    const unavailable = Object.assign(new Error('offline'), {metadata: {transportFailure: {code: 'ECONNREFUSED'}}});
    const requested = [], active = [], inactive = [], down = [];
    global.SERVICE = {
        DefaultModuleService: {
            classifyTransportFailure: require('../../nService/src/service/module/defaultModuleService').classifyTransportFailure,
            buildInternalAuthorizationHeader: () => ({}), buildRequest: options => options,
            async fetch(request) {
                requested.push(request.nodeId);
                if (request.nodeId === 'offline') throw unavailable;
                if (request.nodeId === 'denied') throw refusal;
            }
        },
        DefaultNodeConfigurationService: {
            isNodeActive: (module, node) => node !== 'disabled',
            updateNodeActive: (module, node) => active.push(node),
            updateNodeInActive: (module, node) => inactive.push(node),
        },
        DefaultNodeStateChangeHandlerService: { handleNodeInactive: (module, node) => down.push(node) }
    };
    const manager = { ...owner, LOG: { info() {}, error() {} } };
    for (const operation of ['notifyNode', 'checkActiveNode']) {
        requested.length = 0;
        await assert.rejects(manager[operation]('cronjob', ['self','disabled','denied','offline','healthy']), e => e === refusal);
        assert.deepEqual(requested, ['denied','offline','healthy']);
    }
    assert.deepEqual(active, ['healthy']);
    assert.deepEqual(inactive, ['offline','offline']);
    assert.deepEqual(down, [], 'the disabled monitor may not dispatch work');
});

test('stop clears only the routed owner timer and re-entry starts one replacement', async t => {
    const original = Object.getOwnPropertyDescriptors(global);
    const handles = [], cleared = [], modules = { system: {}, other: { nms: { checker: 73 } } };
    t.after(() => {
        for (const key of ['CONFIG', 'NODICS', 'SERVICE', 'FACADE', 'UTILS', 'CLASSES']) {
            if (original[key]) Object.defineProperty(global, key, original[key]);
            else delete global[key];
        }
    });
    global.CONFIG = { get: key => ({ nodePingableModules: { system: { enabled: true } }, nodePingTimeout: 12345 })[key] };
    global.NODICS = { getModule: name => modules[name], isModuleActive: name => Object.hasOwn(modules, name) };
    global.SERVICE = { DefaultNodeManagerService: owner, DefaultRouterService: { getModuleServerConfig: () => ({ getNodes: () => ({}) }) } };
    global.FACADE = { DefaultNodeManagerFacade: facade };
    global.UTILS = { isRouterEnabled: () => true };
    global.CLASSES = { NodicsError: Error };
    t.mock.method(global, 'setInterval', (_, delay) => { assert.equal(delay, 12345); handles.push({}); return handles.at(-1); });
    t.mock.method(global, 'clearInterval', timer => cleared.push(timer));
    const route = routes.stopNodeHealthCheck.stopNodeHealthCheckPost;
    assert.deepEqual(routes.stopNodeHealthCheck.options.targetModules, ['system']);
    assert.equal(route.secured, true);
    owner.checkActiveNodes();
    owner.checkActiveNodes();
    assert.equal(handles.length, 1);
    const req = { moduleName: 'system', httpRequest: { body: { moduleName: 'other' } } };
    for (let i = 0; i < 2; i++) assert.equal((await controller[route.operation](req)).code, 'SUC_SYS_00000');
    assert.deepEqual(cleared, [handles[0]]);
    assert.equal(modules.other.nms.checker, 73);
    assert.equal(modules.system.nms.checker, undefined);
    await assert.rejects(controller[route.operation]({ moduleName: 'missing', httpRequest: {} }));
    owner.checkActiveNodes();
    assert.equal(handles.length, 2);
});

test('runtime drain releases owned timers even after configuration changes and delayed startup cannot rearm them', async t => {
    const saved = Object.getOwnPropertyDescriptors(global);
    t.after(() => {
        for (const key of ['CONFIG', 'NODICS', 'SERVICE', 'UTILS']) {
            if (saved[key]) Object.defineProperty(global, key, saved[key]);
            else delete global[key];
        }
    });
    const selected = { system: {} };
    const config = { nodePingableModules: { system: { enabled: true } }, nodePingTimeout: 0 };
    const manager = { ...owner };
    const scheduled = [], cleared = [];
    let lifecycle;
    global.CONFIG = { get: key => config[key] };
    global.NODICS = { getModules: () => selected, getModule: name => selected[name], isModuleActive: () => true };
    global.UTILS = { isRouterEnabled: () => true };
    global.SERVICE = { DefaultRuntimeLifecycleService: { registerContributor: (_, hooks) => { lifecycle = hooks; } },
        DefaultRouterService: { getModuleServerConfig: () => ({ getNodes: () => ({}) }) } };
    t.mock.method(global, 'setInterval', (_, interval) => { scheduled.push(interval); return scheduled.length; });
    t.mock.method(global, 'clearInterval', handle => cleared.push(handle));
    await manager.init();
    for (const invalid of [0, null, true, 'invalid', 2147483648]) {
        config.nodePingTimeout = invalid;
        assert.throws(() => manager.checkActiveNodes(), /nodePingTimeout/);
    }
    config.nodePingTimeout = require('../config/properties').nodePingTimeout;
    manager.checkActiveNodes();
    delete config.nodePingableModules;
    await lifecycle.drain();
    await lifecycle.drain();
    manager.checkActiveNodes();
    assert.deepEqual(scheduled, [config.nodePingTimeout]);
    assert.deepEqual(cleared, [1]);
    assert.equal(selected.system.nms.checker, undefined);
    assert.equal(await manager.notifyNodeStarted(), true);
});

test('only the selected monitoring owner starts peer checks after readiness', async t => {
    const saved = Object.getOwnPropertyDescriptors(global);
    t.after(() => {
        for (const key of ['CONFIG', 'SERVICE', 'NODICS']) {
            if (saved[key]) Object.defineProperty(global, key, saved[key]);
            else delete global[key];
        }
    });
    let hooks, enabled = false, acknowledge;
    const events = [];
    global.CONFIG = { get: key => key === 'activateNodePing' && enabled };
    global.SERVICE = { DefaultRuntimeLifecycleService: { registerContributor: (_, value) => { hooks = value; } } };
    global.NODICS = { getModules: () => ({}) };
    const manager = { ...owner, LOG: { error: (_, error) => events.push(error.message) },
        notifyNodeStarted: () => { events.push('notify'); return new Promise(resolve => { acknowledge = resolve; }); },
        checkActiveNodes: () => { if (!manager.stopping) events.push('armed'); } };
    await manager.init();
    hooks.ready();
    assert.deepEqual(events, []);
    enabled = 'false';
    hooks.ready();
    assert.deepEqual(events, []);
    enabled = true;
    assert.equal(hooks.ready(), undefined);
    assert.deepEqual(events, ['notify']);
    acknowledge();
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(events, ['notify', 'armed']);
    manager.notifyNodeStarted = async () => { throw new Error('unavailable'); };
    hooks.ready();
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(events, ['notify', 'armed', 'unavailable']);
    hooks.drain();
    hooks.ready();
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(events, ['notify', 'armed', 'unavailable']);
});


test('responsibility negotiates with the System route and grants only its original enrolled runtime scope', async t => {
    const saved = Object.getOwnPropertyDescriptors(global);
    t.after(() => {
        for (const key of ['CONFIG', 'NODICS', 'SERVICE', 'FACADE', 'CLASSES', 'UTILS']) {
            if (saved[key]) Object.defineProperty(global, key, saved[key]);
            else delete global[key];
        }
    });
    const down = 'down A', nodes = { source: {}, peer: {}, [down]: {}, inactive: {} };
    const monitors = { cronjob: { enabled: true }, disabled: { enabled: false } };
    const grants = [], requests = [];
    let token = 'fixture-token', receivingNode = 'source', receipt = { code:'SUC_RES_00001', responseCode:'200' };
    global.CONFIG = { get: key => ({ defaultTenant: 'tenant-a', nodeId: receivingNode, nodePingableModules: monitors })[key] };
    global.NODICS = { getInternalAuthToken: tenant => tenant === 'tenant-a' ? token : undefined,
        isModuleActive: name => name === 'cronjob', getModule: () => ({}),
        getEnvironmentName: () => 'project', getSelectedEnvironmentName: () => 'environment', getServerName: () => 'server' };
    global.UTILS = { isRouterEnabled: name => name === 'cronjob' };
    global.CLASSES = { NodicsError: class extends Error { constructor(code) { super(code); this.code = code; } } };
    const transport = require('../../nService/src/service/module/defaultModuleService');
    global.SERVICE = { DefaultNodeManagerService: owner, DefaultServiceTokenService: require('../../nAuth/src/service/identity/defaultServiceTokenService'),
        DefaultRouterService: { getModuleServerConfig: () => ({ getNodes: () => nodes }) },
        DefaultNodeConfigurationService: { isNodeActive: (_, node) => node !== 'inactive',
            grantNodeResponsibility: (capability, node) => grants.push([capability, node]) },
        DefaultModuleService: { ...transport, buildRequest: x => x, fetch: async x => { requests.push(x); return receipt; } } };
    global.FACADE = { DefaultNodeManagerFacade: facade };
    const sender = require('../src/service/node/defaultNodeDownHandlerService');
    await sender.requestResponsibility('cronjob', down, Object.keys(nodes));
    assert.equal(requests.length, 1);
    const command = requests[0], route = routes.nodeStateChanges.requestResponsibilityPost;
    assert.equal(route.secured, true);
    assert.equal(command.nodeId, 'peer');
    assert.equal(command.connectionName, 'cronjob');
    assert.deepEqual([command.moduleName], routes.nodeStateChanges.options.targetModules);
    assert.equal(command.methodName, route.method);
    assert.equal('/' + command.apiName, route.key.replace(':nodeId', encodeURIComponent(down)));
    assert.deepEqual(command.secureTransport, { required: true });
    assert.equal(command.followRedirects, false);
    assert.equal(command.header.Authorization, 'Bearer fixture-token');
    assert.deepEqual(command.requestBody, { monitoredModule: 'cronjob' });
    token = undefined;
    await assert.rejects(sender.requestResponsibility('cronjob', down, Object.keys(nodes)));
    assert.equal(requests.length, 1);
    token = 'fixture-token';
    for (receipt of [undefined, true, { code:'SUC_SYS_00000' }, { code:'SUC_RES_00001', success:false }, { code:'SUC_RES_00001', responseCode:403 }]) {
        await assert.rejects(sender.requestResponsibility('cronjob', down, Object.keys(nodes)), {code:'ERR_RES_00001'});
    }
    receivingNode = 'peer';
    const scope = { projectCode:'project', environmentCode:'environment', serverCode:'server', instanceCode:'source', assignmentCode:'grant' };
    const authData = { tokenType:'service', serviceId:'peer', tenant:'tenant-a', entCode:'enterprise',
        runtimeInstanceId:'source', runtimeScope:scope, modules:['cronjob'] };
    const invoke = (auth, body = command.requestBody, nodeId = down, tenant = 'tenant-a') => controller[route.operation]({
        tenant, moduleName:command.moduleName, authData:auth, httpRequest:{ params:{nodeId}, body } });
    assert.equal((await invoke(authData)).code, 'SUC_RES_00001');
    for (const auth of [{ ...authData, tokenType:'access' }, { ...authData, modules:['system'] },
        { ...authData, tenant:'other' }, { ...authData, runtimeScope:{ ...scope, serverCode:'foreign' } },
        { ...authData, runtimeScope:{ ...scope, projectCode:'foreign' } }, { ...authData, runtimeScope:{ ...scope, environmentCode:'foreign' } }]) {
        await assert.rejects(invoke(auth), { code:'ERR_AUTH_00003' });
    }
    await assert.rejects(invoke(authData, { monitoredModule:'disabled' }), { code:'ERR_AUTH_00003' });
    await assert.rejects(invoke(authData, { monitoredModule:'cronjob', nodeId:'other' }), { code:'ERR_AUTH_00003' });
    await assert.rejects(invoke(authData, command.requestBody, 'unregistered'), { code:'ERR_AUTH_00003' });
    await assert.rejects(invoke(authData, command.requestBody, 'peer'), { code:'ERR_AUTH_00003' });
    assert.deepEqual(grants, [['cronjob', down]]);
});

test('failover and release are ordered per monitored peer, including pending grants and failed release', async t => {
    const saved = Object.getOwnPropertyDescriptors(global);
    t.after(() => {
        for (const key of ['CONFIG', 'NODICS', 'SERVICE', 'UTILS']) {
            if (saved[key]) Object.defineProperty(global, key, saved[key]);
            else delete global[key];
        }
    });
    const down = require('../src/service/node/defaultNodeDownHandlerService');
    const up = require('../src/service/node/defaultNodeUpHandlerService');
    const config = require('../src/service/config/defaultNodeConfigurationService');
    const peers = { first: {}, second: {} }, module = {nms: {nodes: peers}}, activity = [];
    const observed = remoteNode => ({target: 'jobs', localNode: 'here', remoteNode});
    const monitor = { nodeDownHandler: 'claim', nodeUpHandler: 'release', enabled: true };
    global.CONFIG = { get: key => key === 'nodePingableModules' ? {jobs: monitor} : 'here' };
    global.NODICS = { getModule: name => name === 'jobs' && module };
    global.UTILS = { isBlank: value => !value };
    let releaseGrant, releaseFailed = true;
    const granted = new Promise(resolve => { releaseGrant = resolve; });
    const owner = { ...down, requestResponsibility: async (_, node) => {
        activity.push('grant ' + node);
        if (node === 'first') await granted;
    } };
    global.SERVICE = { DefaultNodeConfigurationService: config,
        // This unit isolates serialization. The dispatcher test below exercises the real proof.
        DefaultNodeManagerService: {
            consumeHealthObservation: event => ({moduleName:event.target, localNode:event.localNode,
                nodeId:event.remoteNode, monitor, state:peers[event.remoteNode]}),
            assertHealthScope() {}
        },
        DefaultRouterService: {getModuleServerConfig: () => ({getNodes: () => peers})},
        DefaultPipelineService: {start: async (pipeline, event) => {
            activity.push(pipeline + ' ' + event.remoteNode);
            if (pipeline === 'claim') peers[event.remoteNode].remoteData = {tenant: ['original']};
            else {
                assert.deepEqual(event.remoteData, {tenant: ['original']});
                if (releaseFailed) throw Error('release failed');
            }
        }} };
    const finish = (error, value) => { if (error) throw error; return value; };
    const claim = owner.handleNodeDown(observed('first'), finish);
    const release = up.handleNodeUp(observed('first'), finish);
    await owner.handleNodeDown(observed('second'), finish);
    assert.deepEqual(activity, ['grant first', 'grant second', 'claim second']);
    releaseGrant();
    await claim;
    await assert.rejects(release, /release failed/);
    assert.deepEqual(peers.first.remoteData, {tenant:['original']});
    releaseFailed = false;
    let deliveries = 0;
    await assert.rejects(up.handleNodeUp(observed('first'), (error, result) => {
        deliveries++;
        assert.equal(error, null);
        assert.equal(result.code, 'SUC_EVNT_00000');
        throw Error('callback failed');
    }), /callback failed/);
    assert.equal(deliveries, 1);
    assert.equal(peers.first.remoteData, undefined);
    assert.deepEqual(peers.second.remoteData, {tenant:['original']});
    assert.deepEqual(activity, ['grant first','grant second','claim second','claim first','release first','release first']);
});

test('node activation projects its declared node identifier onto the routed request', async t => {
    const previous = global.FACADE;
    t.after(() => { global.FACADE = previous; });
    const seen = [];
    global.FACADE = {DefaultNodeManagerFacade:{handleNodeActivated: async request => {
        seen.push([request.nodeId, request.moduleName, request.tenant, request.authData]);
        return {code:'SUC_SYS_00000'};
    }}};
    const auth = {tenant:'owner-tenant'};
    const input = { moduleName:'system',tenant:'owner-tenant',authData:auth,
        httpRequest:{params:{nodeId:'routed-peer'},body:{nodeId:'body-peer',moduleName:'display-only'}} };
    await controller.handleNodeActivated(input);
    input.httpRequest.params = {};
    await controller.handleNodeActivated(input);
    assert.deepEqual(seen, [
        ['routed-peer','system','owner-tenant',auth],['body-peer','system','owner-tenant',auth],
    ]);
});

test('the real nEvent envelope requires a current local observation, confirmed grants and release', async t => {
    const saved = Object.getOwnPropertyDescriptors(global);
    t.after(() => {
        for (const key of ['CONFIG', 'NODICS', 'SERVICE', 'UTILS', 'CLASSES']) {
            if (saved[key]) Object.defineProperty(global, key, saved[key]);
            else delete global[key];
        }
    });
    const Listener = require('../../nEvent/src/lib/eventService');
    const listeners = require('../src/event/listeners').common;
    const emitter = new Listener();
    const LOG = { info() {}, error() {}, debug() {} };
    const manager = { ...owner, LOG };
    const nodes = Object.fromEntries(['self','peer','witness'].map(id => [id,{getNodeId:()=>id}]));
    const module = {eventService:emitter, nms:{nodes:{peer:{active:true}}}};
    const peer = module.nms.nodes.peer;
    const settings = { nodeId:'self', defaultTenant:'t', activateNodePing:true,
        nodePingableModules:{jobs:{enabled:true,nodeDownHandler:'claim',nodeUpHandler:'release'}} };
    global.CONFIG = {get:key=>settings[key]};
    global.NODICS = {getModule:name=>name==='jobs'&&module,isModuleActive:name=>name==='jobs'};
    global.UTILS = {isRouterEnabled:name=>name==='jobs'};
    global.CLASSES = { EventError:Error, NodicsError:class extends Error {
        static enrich(error) { return error; }
    }};
    let receipt, observed, failed = true, grants = 0, stale = false;
    const actions = [];
    const events = require('../../nEvent/src/service/event/defaultEventService');
    const transport = require('../../nService/src/service/module/defaultModuleService');
    global.SERVICE = {
        DefaultNodeManagerService:manager,
        DefaultNodeStateChangeHandlerService:require('../src/service/node/defaultNodeStateChangeHandlerService'),
        DefaultNodeDownHandlerService:require('../src/service/node/defaultNodeDownHandlerService'),
        DefaultNodeUpHandlerService:require('../src/service/node/defaultNodeUpHandlerService'),
        DefaultNodeConfigurationService:require('../src/service/config/defaultNodeConfigurationService'),
        DefaultEventService:{...events,LOG,handleEvent(request) {
            observed=request;
            return events.handleEvent.call(this,request);
        }},
        DefaultRouterService:{getModuleServerConfig:()=>({getNodes:()=>nodes})},
        DefaultModuleService:{
            classifyTransportFailure:transport.classifyTransportFailure,
            buildInternalAuthorizationHeader:()=>({}),buildRequest:input=>input,
            async fetch(input) {
                if (input.nodeId==='witness') {
                    grants++;
                    if (stale) nodes.peer = {getNodeId:()=>'peer'};
                    return {code:'SUC_RES_00001'};
                }
                if (!receipt) throw Object.assign(new Error('unavailable'),{code:'ECONNREFUSED'});
                return receipt;
            }
        },
        DefaultPipelineService:{start:async (name,event) => {
            actions.push(name);
            assert.equal(event.remoteNode,'peer');
            if (name==='claim') peer.remoteData={held:true};
            else if (failed) throw new Error('release failed');
        }}
    };
    for (const listener of Object.values(listeners)) emitter.registerListener(listener);
    const ping = () => manager.checkActiveNode('jobs',['peer']);
    await assert.rejects(SERVICE.DefaultNodeDownHandlerService.requestResponsibility('jobs','peer',['self','peer']),
        /ERR_RES_00001/);
    await ping();
    const original = observed;
    assert.equal(original.event.processSync,true);
    assert.equal(original.tenant,'t');
    assert.deepEqual(actions,['claim']);
    for (const invalid of [original,structuredClone(original)]) {
        await assert.rejects(SERVICE.DefaultEventService.handleEvent(invalid));
    }
    await ping();
    assert.equal(grants,1);
    assert.equal(peer.active,false);
    await manager.handleNodeActivated({moduleName:'jobs',nodeId:'peer'});
    assert.equal(peer.active,false);
    assert.deepEqual(actions,['claim']);
    receipt={code:'SUC_SYS_00000',success:false};
    await assert.rejects(ping(),/not confirmed/);
    receipt.success=true;
    await assert.rejects(ping(),/release failed/);
    assert.equal(peer.active,false);
    assert.equal(peer.remoteData.held,true);
    failed=false;
    await ping();
    await ping();
    assert.equal(peer.active,true);
    assert.equal(peer.remoteData,undefined);
    assert.deepEqual(actions,['claim','release','release']);
    receipt=undefined;
    stale=true;
    await assert.rejects(ping(),/Stale node observation/);
    assert.deepEqual(actions,['claim','release','release']);
});
