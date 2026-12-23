/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
/**
 * @module nConfig/test/activeModuleGraph
 * @description Offline graph parity, direct provenance, immutable metadata, indexing and failure contracts.
 * @layer test
 * @owner config
 * @override Exercise project-specific behavior in the contributing module’s tests and retain the config owner checks.
 */
const {test}=require('node:test'),assert=require('node:assert/strict');
const graph=require('../src/service/defaultActiveModuleGraphService');
const initializer=require('../src/service/DefaultFrameworkInitializerService');
function fixture(){
    const descriptors={};
    const add=(name,kind,parent,index,extra={})=>descriptors[name]={name,parent,index,path:'/fixture/'+name,metaData:{name,nodics:{kind,runtime:{router:false,publish:false,web:false}},...extra}};
    add('project','application',null,'100');add('environment','environment','project','100.1');add('server','server','environment','100.1.1');add('node','node','server','100.1.1.1');
    add('foundation','group',null,'1');add('external','group',null,'2');add('business','group',null,'3');
    descriptors.server.metaData.nodics.extends=['business'];descriptors.business.metaData.nodics.extends=['foundation','external'];
    add('selected','capability','business','3.10',{requiredModules:['token']});add('token','capability','external','2.1');
    add('unrelated','capability','business','3.2');add('content','content-pack','business','3.11');add('dynamo','capability','foundation','1.2');
    descriptors.business.metaData.selected=['selected','content'];
    return {descriptors,input:{properties:{activeModules:{groups:[],modules:['selected','content']},dynamoEnabled:false,publishEnabled:false},
        serverName:'server',rootName:'environment',nodeName:'node',projectName:'project',projectPath:'/fixture/project',resolveModule:name=>descriptors[name],normalizeModuleIdentity:name=>name}};
}
function globals(t,f){const saved=global.NODICS;t.after(()=>{global.NODICS=saved;});global.NODICS={addLogger:()=>{},getRawModule:name=>f.descriptors[name],getRawModules:()=>f.descriptors,
    getEnvironmentName:()=>f.input.projectName,getEnvironmentPath:()=>f.input.projectPath,getServerRootName:()=>f.input.rootName,getServerName:()=>f.input.serverName,
    getNodeName:()=>f.input.nodeName,getNodePath:()=>f.input.nodeName?'/node':undefined};}
// Executes the former getActiveModules algorithm through its existing owner methods,
// rather than asserting a second rewritten interpretation of group/dependency rules.
function priorGraph(f){const owner={...initializer,normalizeModuleIdentity:name=>name},modules=[];
    owner.getConfiguredActiveModuleGroups(f.input.properties).forEach(name=>owner.prepareModuleLevelActiveGroup(f.input.properties,name,modules));
    [f.input.rootName,f.input.serverName,f.input.nodeName].filter(Boolean).forEach(name=>owner.addRuntimeActiveModule(f.input.properties,name,modules,{explicit:true}));
    owner.getConfiguredActiveModuleNames(f.input.properties).forEach(name=>owner.addRuntimeActiveModule(f.input.properties,name,modules,{explicit:true}));
    modules.forEach(name=>owner.resolveModuleHierarchy(name));const dependencies=[];
    modules.forEach(name=>{owner.resolveSubDependency(name,dependencies);owner.resolveParentDependency(name,dependencies);});
    dependencies.forEach(name=>{if(!modules.includes(name))modules.push(name);});return modules;
}
test('canonical helper preserves existing group, direct module, required and parent encounter order',t=>{
    const f=fixture();globals(t,f);const expected=priorGraph(f);
    for(const descriptor of Object.values(f.descriptors))delete descriptor.parentModules;
    const before=structuredClone(f.descriptors),actual=graph.resolve(f.input);
    assert.deepEqual(actual.modules,expected);assert.deepEqual(f.descriptors,before);
    assert.deepEqual(actual.explicitGroups,['business']);assert.deepEqual(actual.explicitModules,['server','node','selected','content']);
    assert(!actual.modules.includes('unrelated'));assert(!actual.explicitGroups.includes('external'));assert(!actual.explicitModules.includes('token'));
});
test('initializer delegates to the same graph and retains numeric dotted index ordering and duplicate refusal',t=>{
    const f=fixture();globals(t,f);const owner={...initializer,loadServerProperties:()=>f.input.properties,normalizeModuleIdentity:name=>name};
    const result=owner.getActiveModules();assert.deepEqual(result,graph.resolve(f.input).modules);
    let indexed, active;NODICS.setActiveModules=value=>{active=value;};NODICS.isModuleActive=name=>result.includes(name);NODICS.setIndexedModules=value=>{indexed=value;};owner.loadModuleIndex();
    assert.deepEqual([...indexed.keys()],initializer.sortModules(result.map(name=>f.descriptors[name].index)));
    assert.deepEqual(active,[...indexed.values()].map(module=>module.name));
    f.descriptors.content.index=f.descriptors.selected.index;assert.throws(()=>owner.loadModuleIndex(),/already exist/);
    const original=Error('resolver unavailable');NODICS.getRawModule=()=>{throw original;};assert.throws(()=>owner.getActiveModules(),error=>error===original);
});
test('selectors activate only their named children and direct intent never includes selected children or transitive groups',()=>{
    const f=fixture();f.input.properties.activeModules={groups:['business:selected'],modules:[]};
    f.input.normalizeModuleIdentity=name=>name==='alias'?'business':name;
    f.input.properties.activeModules.groups=['alias:selected'];
    const actual=graph.resolve(f.input);assert(actual.modules.includes('selected'));assert(actual.modules.includes('content'));
    assert(!actual.modules.includes('unrelated'));assert.deepEqual(actual.explicitGroups,['business']);assert.deepEqual(actual.explicitModules,['server','node']);
    for(const list of Object.values(actual))assert(list.every(name=>!name.includes(':')));
});
test('short activation, extends and dependency selectors project only canonical identities', () => {
    const f = fixture();
    const renamed = {
        foundation: 'another.platform.foundation',
        business: 'partner.portfolio.business',
        selected: 'partner.offering.selected',
        token: 'identity.services.token',
    };
    for (const [name, canonical] of Object.entries(renamed)) {
        const descriptor = f.descriptors[name];
        delete f.descriptors[name];
        f.descriptors[canonical] = { ...descriptor, name: canonical,
            parent: renamed[descriptor.parent] || descriptor.parent,
            metaData: { ...descriptor.metaData, name: canonical } };
    }
    f.input.moduleRegistry = f.descriptors;
    f.input.properties.activeModules = { groups: ['business:selected'], modules: ['selected'] };
    const result = graph.resolve(f.input);
    assert.deepEqual(result.explicitGroups, [renamed.business]);
    assert.deepEqual(result.explicitModules, ['server', 'node', renamed.selected]);
    for (const name of Object.values(renamed)) assert.ok(result.modules.includes(name), name);
    assert.ok(!result.modules.includes('unrelated'));
    assert.deepEqual(initializer.normalizeActiveModuleConfiguration(f.input.properties,
        name => initializer.normalizeModuleIdentity(name, { modules: f.descriptors, aliases: {} })).activeModules,
        { groups: [renamed.business + ':selected'], modules: [renamed.selected] });
    assert.deepEqual(f.input.properties.activeModules, { groups: ['business:selected'], modules: ['selected'] });
    f.descriptors['ambiguous.other.token'] = f.descriptors[renamed.token];
    assert.throws(() => graph.resolve(f.input), /Ambiguous configuration module name: token/);
});

test('functional inheritance resolves its owner while exact packages and direct selections retain their own scopes', () => {
    const f = fixture();
    f.input.moduleRegistry = f.descriptors;
    f.descriptors.external.metaData.nodics.functionalModule = { identity: 'partner.business' };
    f.input.properties.activeModules.modules = ['business', 'selected'];
    const inherited = f.descriptors.server.metaData.nodics;
    inherited.extends = ['external'];
    const expected = graph.resolve(f.input);
    const authored = { functionalModule: 'business' };
    inherited.extends = [authored];
    assert.deepEqual(graph.resolve(f.input), expected);
    assert.deepEqual(expected.explicitGroups, ['external']);
    assert.ok(expected.explicitModules.includes('business'));
    inherited.extends = ['business'];
    assert.deepEqual(graph.resolve(f.input).explicitGroups, ['business']);
    inherited.extends = [authored];
    f.descriptors.foundation.metaData.nodics.functionalModule = { identity: 'other.business' };
    assert.throws(() => graph.resolve(f.input), /Ambiguous functional module owner/);
    f.descriptors.foundation.metaData.nodics.functionalModule.identity = 'business';
    assert.throws(() => graph.resolve(f.input), /Ambiguous functional module owner/);
    inherited.extends = [{ functionalModule: 'partner.business' }];
    assert.deepEqual(graph.resolve(f.input), expected);
    f.descriptors.foundation.metaData.nodics.functionalModule.identity = 'partner.business';
    assert.throws(() => graph.resolve(f.input), /Ambiguous functional module owner/);
    for (const selector of [{ functionalModule: 'absent' }, { functionalModule: '../business' },
        { functionalModule: 'business', scope: '*' }, { owner: 'business' }]) {
        inherited.extends = [selector];
        assert.throws(() => graph.resolve(f.input), /functional module/);
    }
    assert.deepEqual(authored, { functionalModule: 'business' });
});

test('publication/dynamo gates and explicit content activation preserve loader admission semantics',t=>{
    for(const publication of ['STAGED','ONLINE','OPERATIONAL']){
        const f=fixture();globals(t,f);f.descriptors.external.metaData.nodics.runtime.publish=true;
        f.input.properties.runtimeRole={publication};f.input.properties.publishEnabled=publication==='STAGED';
        f.input.properties.activeModules.modules.push('dynamo');
        assert.deepEqual(graph.resolve(f.input).modules,priorGraph(f));
        assert(!graph.resolve(f.input).modules.includes('dynamo'));
        f.input.properties.dynamoEnabled='false';
        assert(!graph.resolve(f.input).modules.includes('dynamo'));
        assert(!priorGraph(f).includes('dynamo'));
        f.input.properties.dynamoEnabled=true;assert(graph.resolve(f.input).modules.includes('dynamo'));
    }
});
test('project parent boundary matches existing loader without cached hierarchy mutation',t=>{
    const f=fixture();f.descriptors.project.parent='container';f.descriptors.container={name:'container',path:'/fixture',index:'0',metaData:{name:'container',nodics:{kind:'group',runtime:{}}}};
    globals(t,f);const expected=priorGraph(f);for(const descriptor of Object.values(f.descriptors))delete descriptor.parentModules;
    assert.deepEqual(graph.resolve(f.input).modules,expected);assert(!expected.includes('project'));
});
test('missing references and each traversed cycle fail closed without swallowed resolver errors',()=>{
    for(const change of [
        f=>{delete f.descriptors.server;},f=>{f.descriptors.server.metaData.nodics.extends=['missing'];},
        f=>{f.input.properties.activeModules.modules=['missing'];},f=>{f.descriptors.selected.metaData.requiredModules=['missing'];},
        f=>{f.descriptors.selected.parent='missing';},f=>{f.descriptors.foundation.metaData.nodics.extends=['business'];},
        f=>{f.descriptors.token.metaData.requiredModules=['selected'];},f=>{f.descriptors.business.parent='selected';},
        f=>{f.input.properties.activeModules.groups='business';},f=>{f.descriptors.selected.metaData.requiredModules='token';},
    ]){const f=fixture();change(f);assert.throws(()=>graph.resolve(f.input),/Invalid Nodics configuration/);}
    const f=fixture(),error=Error('canonical source failure');f.input.resolveModule=()=>{throw error;};assert.throws(()=>graph.resolve(f.input),e=>e===error);
});

test('module parent boundaries distinguish project ancestors from same-prefix siblings', t => {
    const f = fixture();
    const sibling = { name: 'sibling', parent: 'container', path: '/fixture/pro',
        metaData: { name: 'sibling', nodics: { kind: 'group', runtime: {} } } };
    const container = { name: 'container', parent: 'installation', path: '/fixture',
        metaData: { name: 'container', nodics: { kind: 'group', runtime: {} } } };
    Object.assign(f.descriptors, { sibling, container });
    f.descriptors.selected.parent = 'sibling';
    globals(t, f);
    const selection = graph.resolve(f.input);
    assert(selection.modules.includes('sibling'));
    assert(!selection.modules.includes('container'));
    assert.deepEqual(initializer.resolveModuleHierarchy('selected'), ['selected', 'sibling']);
});

test('required modules shared by several branches are expanded once per graph', () => {
    const f = fixture();
    f.descriptors.content.metaData.requiredModules = ['token'];
    let expansions = 0;
    Object.defineProperty(f.descriptors.token.metaData, 'requiredModules', {
        get() { expansions++; return []; },
    });
    const first = graph.resolve(f.input);
    assert.equal(expansions, 1);
    assert.deepEqual(graph.resolve(f.input), first);
    assert.equal(expansions, 2);
});

test('resolution is immutable and independent on every call',()=>{
    const f=fixture();const freeze=value=>{if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}return value;};
    freeze(f.descriptors);freeze(f.input.properties);const before=JSON.stringify(f.descriptors),a=graph.resolve(f.input);a.modules.length=0;a.explicitGroups.push('forged');
    const b=graph.resolve(f.input);assert(b.modules.includes('selected'));assert.deepEqual(b.explicitGroups,['business']);assert.equal(JSON.stringify(f.descriptors),before);
});

test('canonical dependency selectors reach database membership, registration and recursive import', t => {
    const Registry = require('../bin/nodics');
    const runtime = new Registry();
    const previous = global.NODICS;
    t.after(() => { if (previous === undefined) delete global.NODICS; else global.NODICS = previous; });
    global.NODICS = runtime;
    const descriptors = {
        'partner.accounts': { name: 'partner.accounts', metaData: { name: 'partner.accounts',
            requiredModules: ['ledger'], nodics: { kind: 'group' } } },
        'partner.ledger': { name: 'partner.ledger', parent: 'partner.accounts',
            metaData: { name: 'partner.ledger', nodics: { kind: 'capability' } } },
    };
    runtime.addRawModules(descriptors);
    runtime.setActiveModules(Object.keys(descriptors));
    runtime.getModule = name => descriptors[name];
    const database = require('../../nDatabase/database/src/service/config/defaultDatabaseConfigurationService');
    const registration = require('../../nService/src/service/module/defaultModuleRegistrationAgentService');
    const imports = require('../../nData/nImport/import/src/service/system/defaultSystemDataImportInitializerService');
    assert.equal(database.getDatabaseGroupName('partner.ledger'), 'partner.accounts');
    assert.equal(registration.getActiveAuthorityGroup('partner.ledger'), 'partner.accounts');
    assert.deepEqual(imports.getSubModules('partner.accounts'), ['partner.accounts', 'partner.ledger']);
    assert.equal(runtime.getRawModule('ledger'), undefined);
    runtime.addRawModules({ ...descriptors, 'other.ledger': { name: 'other.ledger',
        metaData: { name: 'other.ledger', nodics: { kind: 'capability' } } } });
    assert.throws(() => database.getDatabaseGroupName('partner.ledger'), /Ambiguous/);
});

test('discovery defers enabled server file sinks until all layers are resolved', t => {
    const f = fixture();
    globals(t, f);
    const file = { fileRestLog: { enabled: true } };
    f.input.properties.log = { transports: { file } };
    const logger = require('../src/service/DefaultLoggerService');
    const output = t.mock.method(logger, 'createFileTransport', () => assert.fail('early file transport'));
    const owner = { ...initializer, loadServerProperties: () => f.input.properties, normalizeModuleIdentity: name => name };
    owner.getActiveModules();
    assert.equal(output.mock.callCount(), 0);
    assert.equal(file.fileRestLog.enabled, true);
    owner.LOG.close();
});
