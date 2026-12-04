/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
/**
 * @module nConfig/test/installedActivationDependency
 * @description Isolated installed dependency closure and transactional registry admission.
 * @layer test
 * @owner config
 * @override Exercise project-specific behavior in the contributing module’s tests and retain the config owner checks.
 */
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const initializer=require('../src/service/DefaultFrameworkInitializerService'),utils=require('../src/utils/utils');
function fixture(t){
 const root=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'installed-activation-'))),framework=path.join(root,'framework'),project=path.join(root,'project');
 const saved=global.NODICS;t.after(()=>{global.NODICS=saved;fs.rmSync(root,{recursive:true,force:true});});
 const write=(folder,name,kind,extra={})=>{fs.mkdirSync(folder,{recursive:true});fs.writeFileSync(path.join(folder,'package.json'),JSON.stringify({name,index:'1',nodics:{kind,runtime:{router:false}},...extra}));};
 write(framework,'framework','framework',{nodics:{kind:'framework',runtimeModule:false}});write(project,'project','application');
 const foundation=path.join(framework,'foundation');write(foundation,'foundation','group');
 write(path.join(foundation,'modules/client'),'client','capability',{requiredModules:['externalCore']});
 const external=path.join(framework,'external');write(external,'external','group',{requiredModules:['unrelated']});write(path.join(external,'modules/core'),'externalCore','capability',{requiredModules:['publication']});write(path.join(external,'modules/publication'),'publication','capability');write(path.join(external,'modules/unrelated'),'unrelated','capability');
 write(path.join(project,'env'),'environment','group');write(path.join(project,'env/server'),'server','server');
 let raw={};const records=[];utils.collectModuleRecords(foundation,records,null);utils.collectModuleRecords(project,records,null);utils.indexModuleRecords(records,raw);
 let registrations=0;
 global.NODICS={getRawModule:name=>raw[name],getRawModules:()=>raw,addRawModules:value=>{registrations++;raw=value;},getNodicsHome:()=>foundation,getCustomHome:()=>project,
 getServerName:()=> 'server',getServerRootName:()=> 'environment',getNodeName:()=>undefined,getEnvironmentName:()=> 'project',getEnvironmentPath:()=>project,addLogger:()=>{}};
 const owner={...initializer,normalizeModuleIdentity:name=>name,loadServerProperties:()=>({activeModules:{groups:[],modules:['client']},runtimeRole:{publication:'OPERATIONAL'}})};
 return {write,external,framework,owner,raw:()=>raw,registrations:()=>registrations};
}
test('missing installed dependency closure registers canonical parents and transitive sources without siblings or executable loading',t=>{
 const f=fixture(t);fs.mkdirSync(path.join(f.external,'config'));fs.writeFileSync(path.join(f.external,'config/properties.js'),'throw Error("must not load config during graph resolution")');
 const existing={...f.raw()};
 const modules=f.owner.getActiveModules();for(const [key,value] of Object.entries(existing))assert.equal(f.raw()[key],value);for(const name of ['client','externalCore','publication','external'])assert(modules.includes(name));
 assert(!modules.includes('unrelated'));assert(f.raw().unrelated);
 assert.equal(f.raw().externalCore.parent,'external');assert.equal(f.raw().externalCore.canonicalIdentity,'external/externalCore');assert.equal(f.registrations(),1);
 const again=f.owner.getActiveModules();assert.deepEqual(again,modules);assert.equal(f.registrations(),1);
});
test('short installed dependency discovers its canonical descriptor outside selected roots', t => {
 const f = fixture(t);
 f.raw().client.metaData.requiredModules = ['gateway'];
 f.write(path.join(f.external, 'modules/gateway'), 'vendor.identity.gateway', 'capability');
 const modules = f.owner.getActiveModules();
 assert.ok(modules.includes('vendor.identity.gateway'));
 assert.ok(!modules.includes('gateway'));
 assert.equal(f.raw()['vendor.identity.gateway'].name, 'vendor.identity.gateway');
 assert.equal(f.registrations(), 1);
});

test('startup and implicit discovery roots find a functional owner outside the selected tree and reject installed conflicts', t => {
 const f = fixture(t);
 const project = NODICS.getCustomHome();
 const extension = { functionalModule: 'shipping' };
 const ownerMetadata = { kind: 'group', runtimeModule: true, functionalModule: { identity: 'vendor.shipping' } };
 f.write(f.external, 'external', 'group', { nodics: ownerMetadata });
 f.write(path.join(f.framework, 'accelerator'), 'shipping', 'group');
 f.raw().server.metaData.nodics.extends = [extension];
 const roots = () => utils.configurationModuleRoots({ extends: [extension] }, f.framework, project);
 assert.deepEqual(roots(), ['external']);
 const active = f.owner.getActiveModules();
 assert.ok(active.includes('external'));
 assert.ok(!active.includes('shipping'));
 f.write(path.join(f.framework, 'competing'), 'unselected', 'group', {
   nodics: { ...ownerMetadata, functionalModule: { identity: 'customer.shipping' } },
 });
 assert.throws(roots, /Ambiguous functional module owner/);
 const registrations = f.registrations();
 assert.throws(() => f.owner.getActiveModules(), /Ambiguous functional module owner/);
 assert.equal(f.registrations(), registrations);
});

for(const mode of ['missing','cycle','duplicate','escape'])test('installed dependency '+mode+' fails without partial registry mutation',t=>{
 const f=fixture(t),before=JSON.stringify(f.raw());
 if(mode==='missing')f.write(path.join(f.external,'modules/core'),'externalCore','capability',{requiredModules:['absent']});
 if(mode==='cycle')f.write(path.join(f.external,'modules/publication'),'publication','capability',{requiredModules:['externalCore']});
 if(mode==='duplicate')f.write(path.join(f.framework,'duplicate'),'externalCore','capability');
 if(mode==='escape')fs.symlinkSync(f.external,path.join(f.framework,'linked'));
 assert.throws(()=>f.owner.getActiveModules(),/Missing installed|Circular requiredModules|Duplicate runtime|escapes its trusted root/);
 assert.equal(JSON.stringify(f.raw()),before);assert.equal(f.registrations(),0);
});
