/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module search/test/searchRuntimeLifecycleContract
 * @description Validates search readiness and central shutdown contribution without requiring a live provider.
 * @layer test
 * @owner search
 * @override Use a test engine that reports its readiness and records close calls to check a different engine lifecycle.
 */
const assert = require('assert');

let lifecycleContributors = {};
let readinessContributors = {};
global.SERVICE = {
    DefaultRuntimeLifecycleService: { registerContributor: (name, value) => { lifecycleContributors[name] = value; } },
    DefaultHealthService: { registerReadinessContributor: (name, value) => { readinessContributors[name] = value; } }
};
global.CONFIG = { get: key => key === 'search' ? {
    default: { options: { enabled: false, fallback: true, engine: 'elastic' }, elastic: { options: {} } },
    runtimeRoleProfiles: { PLATFORM: { productProjection: { options: { enabled: true } } } },
    cms: { options: { enabled: true } },
} : key === 'runtimeRole' ? { code: 'PLATFORM' } : undefined };
global.NODICS = { getModules: () => ({ cms: {}, profile: {} }) };
global.NODICS.isModuleActive = name => Object.hasOwn(NODICS.getModules(), name);
global.NODICS.getActiveTenants = () => ['default'];
const definition = require('../src/service/config/defaultSearchConfigurationService');
let active = true;
let closed = 0;
let connection = { close: () => { closed++; return Promise.resolve(); } };
let service = Object.assign({}, definition, { searchEngines: {
    cms: { default: { isActive: () => active, getConnection: () => connection } }
} });

service.init();
assert(lifecycleContributors.searchEngines, 'search lifecycle contributor must be registered');
assert(readinessContributors.searchEngines, 'search readiness contributor must be registered');
assert.strictEqual(service.getSearchReadiness(), true);
let readiness = service.readiness();
assert.strictEqual(readiness.contractVersion, 1);
assert.strictEqual(readiness.businessStatus, 'READY');
assert.strictEqual(readiness.summary.readSourcePolicy, 'SEARCH_ENGINE');
assert.strictEqual(readiness.summary.runtimeRole, 'PLATFORM');
assert.strictEqual(readiness.summary.configuredModuleCount, 1);
assert.deepStrictEqual(readiness.summary.enabledModuleCodes, ['cms']);
assert.strictEqual(readiness.summary.enabledModuleCount, 1);
assert.strictEqual(readiness.summary.runtimeProfileCount, undefined);
assert.strictEqual(readiness.summary.initializedEngineCount, 1);
assert(readiness.summary.repairActions.every(action => action.available === false && action.reason === 'OWNER_COMMAND_REQUIRED'));
assert.strictEqual(readiness.summary.indexFreshness, 'UNKNOWN');
assert.strictEqual(readiness.summary.projectionFreshness, 'UNKNOWN');
assert.strictEqual(readiness.summary.policyEvidence, 'CONFIGURATION_ONLY');
service.searchEngines.cms.unknown = {};
assert.strictEqual(service.getSearchReadiness(), false);
assert.strictEqual(service.readiness().businessStatus, 'NEEDS_ATTENTION');
assert.equal(service.readiness({ tenant: 'default' }).businessStatus, 'READY');
delete service.searchEngines.cms.unknown;
const selected = service.searchEngines.cms.default;
delete service.searchEngines.cms.default;
assert.equal(service.readiness({ tenant: 'default' }).blockers[0].code, 'SEARCH_ENGINE_NOT_INITIALIZED');
service.searchEngines.cms.default = selected;
active = false;
assert.strictEqual(service.getSearchReadiness(), false);
let blocked = service.readiness();
assert.strictEqual(blocked.businessStatus, 'NEEDS_ATTENTION');
assert(blocked.blockers.some(blocker => blocker.code === 'SEARCH_ENGINE_UNAVAILABLE'
    && blocker.repair.operation === 'search.refreshEngines'));
active = true;
lifecycleContributors.searchEngines.shutdown().then(() => {
    assert.strictEqual(closed, 1);
    assert.deepStrictEqual(service.searchEngines, {});
    console.log('Search runtime lifecycle contract validated');
}).catch(error => { console.error(error); process.exit(1); });

require('node:test')('provider connection defaults reach consumers and later overrides stay isolated', () => {
    const bindings = require('../../../nConfig/src/service/defaultConfigurationBindingService');
    const defaults = bindings.merge(require('../config/properties').search, require('../../elastic/config/properties').search);
    const originalConfig = global.CONFIG;
    const previousModules = global.NODICS.getModules;
    global.NODICS.getModules = () => ({ independentIndex: {}, otherIndex: {} });
    let selected = bindings.merge(defaults, { independentIndex: { options: { enabled: true } } });
    try {
        global.CONFIG = { get: key => key === 'search' ? selected : undefined };
        const inherited = definition.getSearchConfiguration('independentIndex', 'default');
        assert.deepStrictEqual(inherited.connection.hosts, ['http://localhost:9200']);
        assert.strictEqual(inherited.options.enabled, true);
        selected = bindings.merge(selected, {
            default: { elastic: { connection: { hosts: ['https://search.example.test:9243'] } } }
        });
        assert.deepStrictEqual(definition.getSearchConfiguration('independentIndex', 'default').connection.hosts,
            ['https://search.example.test:9243']);
        selected = bindings.merge(selected, {
            independentIndex: { elastic: { connection: { hosts: ['https://isolated.example.test:9243'] } } }
        });
        assert.deepStrictEqual(definition.getSearchConfiguration('independentIndex', 'default').connection.hosts,
            ['https://isolated.example.test:9243']);
        assert.deepStrictEqual(definition.getSearchConfiguration('otherIndex', 'default').connection.hosts,
            ['https://search.example.test:9243']);
        assert.strictEqual(definition.getSearchConfiguration('otherIndex', 'default').options.enabled, false);
        assert.deepStrictEqual(inherited.connection.hosts, ['http://localhost:9200']);
        assert.deepStrictEqual(defaults.default.elastic.connection.hosts, ['http://localhost:9200']);
    } finally {
        global.CONFIG = originalConfig;
        global.NODICS.getModules = previousModules;
    }
});


require('node:test')('the registered Search interceptor notification refreshes only installed System-owned cache entries', async t => {
    const globals = new Map(['CONFIG','SERVICE','CLASSES','UTILS','ENUMS','NODICS','_'].map(k=>[k,Object.getOwnPropertyDescriptor(global,k)]));
    t.after(()=>{for(const [k,v] of globals) if(v) Object.defineProperty(global,k,v); else delete global[k];});
    const registered = require('../src/event/listeners').common.searchInterceptorUpdatedListener;
    const owner = {...definition, interceptors:{product:{old:true},order:{old:true}}, validators:{tenantB:{untouched:true}}};
    const reads=[];
    global.CONFIG = {get: key=>({defaultTenant:'systemTenant',systemModuleName:'system',event:{processAsSyncHandler:true}})[key]};
    global.CLASSES = {NodicsError:class extends Error {}};
    global.UTILS = {isBlank:v=>!v||!Object.keys(v).length};
    global.ENUMS = {InterceptorType:{search:{key:'search'}},TargetType:{MODULE:{key:'MODULE'}}};
    global.SERVICE = {DefaultSearchConfigurationService:owner, DefaultInterceptorConfigurationService:{
        prepareItemInterceptors(name,type){assert.equal(type,'search');reads.push(name);return {selected:name};}
    }};
    const [serviceName,method]=registered.listener.split('.');
    const input=()=>({tenant:'systemTenant',event:{tenant:'systemTenant',sourceName:'system',target:'system',event:registered.event,data:['product']}});
    const fire=request=>new Promise((resolve,reject)=>SERVICE[serviceName][method](request,(error,result)=>error?reject(error):resolve(result)));
    await fire(input());assert.deepEqual(reads,['product']);assert.deepEqual(owner.interceptors.order,{old:true});
    for(const mutate of [r=>r.tenant='tenantB',r=>r.event.tenant='tenantB',r=>r.authData={tenant:'tenantB'},
        r=>r.event.sourceName='other',r=>r.event.target='other',r=>r.event.event='other',r=>r.event.data=[null]]) {
        const attempted=input();mutate(attempted);await assert.rejects(fire(attempted));
    }
    const unmatched=input();unmatched.event.data=['missing','constructor'];await fire(unmatched);
    assert.deepEqual(reads,['product']);
    const all=input();all.event.data=['default'];await fire(all);
    assert.deepEqual(reads,['product','product','order']);
    assert.deepEqual(owner.validators,{tenantB:{untouched:true}});
    const log = {debug(){},warn(){},error(){}};
    global._ = require('lodash');
    CLASSES.EventService = require('../../../nEvent/src/lib/eventService');
    CLASSES.EventError = class extends Error {};
    const system = {};
    global.NODICS = {getModules:()=>({system}),getModule:name=>name==='system'?system:undefined};
    SERVICE.DefaultEventService = {...require('../../../nEvent/src/service/event/defaultEventService'),LOG:log};
    await SERVICE.DefaultEventService.registerEventListeners({common:{searchInterceptorUpdatedListener:registered}});
    const producer = require('../../../nCommon/src/service/pipeline/defaultInterceptorUpdatedPipelineService');
    const canonical = {tenant:'systemTenant',moduleName:'system',interceptorList:[{type:'search',item:'order'}]};
    await new Promise((resolve,reject)=>producer.publishCleanup.call({LOG:log},canonical,{},
        {nextSuccess:resolve,error:(_r,_s,error)=>reject(error)}));
    assert.deepEqual(reads,['product','product','order','order']);
});
