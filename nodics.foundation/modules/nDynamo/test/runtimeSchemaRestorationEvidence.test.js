/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module dynamo/test/runtimeSchemaRestorationEvidence
 * @description Verifies the governed schema source, effective preview, persisted decision and captured activation history together.
 * @layer test
 * @owner dynamo
 * @override Add owner-scope and recovery cases without weakening the existing governance gates.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const _ = require('lodash');
const database = require('../../nDatabase/database/src/service/schema/defaultDatabaseSchemaHandlerService');
const loader = require('../../nConfig/src/service/defaultFilesLoaderService');
const preview = require('../src/service/audit/defaultRuntimeConfigurationPreviewService');
const policy = require('../src/service/audit/defaultRuntimeConfigurationActivationPolicyService');
const requests = require('../src/service/audit/defaultRuntimeConfigurationActivationRequestService');
const audit = require('../src/service/audit/defaultRuntimeConfigurationAuditService');
const owner = require('../src/service/schema/defaultSchemaConfigurationService');
const update = require('../src/service/pipeline/defaultSchemaUpdatedPipelineService');
const disable = require('../src/service/pipeline/defaultSchemaDeActivatedPipelineService');
const enable = require('../src/service/pipeline/defaultSchemaActivatedPipelineService');
const LOG = { debug() {}, error() {} };

/** Install local exact owner registries and route calls through the actual policy and mutation stages. */
function fixture(t) {
    const saved = Object.fromEntries(['NODICS','CONFIG','CLASSES','SERVICE'].map(k=>[k,global[k]]));
    t.after(()=>Object.assign(global,saved));
    const authored = { default: { base: { definition: { code: { type: 'string' } } } },
        profile: { example: { super: 'base', model: true, definition: { native: { type: 'string' } } },
            child: { super: 'example', model: true, definition: { flag: { type: 'boolean' } } } } };
    const registry = { raw: _.cloneDeep(authored) };
    const modules = { profile: {rawSchema: {}}, dynamo: {rawSchema: { schemaConfiguration: {tenants:['default']} }} };
    const state = { reads: [], history: [], persisted: { code: 'example', moduleName: 'profile', active: false }, approval: undefined,
        commits: 0, beforeDispatch: undefined, beforeMutation: undefined, connection: {} };
    global.NODICS = { getModules: () => modules, getModule: name => modules[name], isModuleActive: name => !!modules[name] };
    global.CONFIG = { get: name => name === 'defaultTenant' ? 'default' : undefined };
    global.CLASSES = { NodicsError: class extends Error {constructor(code,msg) {super(msg || code?.message || String(code)); this.code = typeof code === 'string' ? code : code?.code;}} };
    const source = { ...owner, async get(request) { state.reads.push(request); return { code:'SUC_FIND_00000', count:1, result:[state.persisted] }; } };
    const at = (stage, request) => new Promise((resolve,reject) => stage.call({LOG},request,{}, {nextSuccess:resolve,error:(_r,_s,e)=>reject(e)}));
    global.SERVICE = { DefaultDatabaseSchemaHandlerService: database,
        DefaultDatabaseConfigurationService: {getRawSchema:()=>registry.raw,setRawSchema:value=>{registry.raw=value;state.commits++;},
            getTenantDatabase:(_module,tenant)=>({master:tenant === 'default' || state.shared === true ? state.connection : {}})},
        DefaultFilesLoaderService:{...loader,loadSchemaFiles:()=>_.cloneDeep(authored)}, DefaultRuntimeConfigurationPreviewService:preview,
        DefaultRuntimeConfigurationActivationPolicyService:policy, DefaultRuntimeConfigurationActivationRequestService:requests,
        DefaultConfigurationActivationRequestService:{get:async()=>({code:'SUC_FIND_00000',result:state.approval ? [state.approval] : []})},
        DefaultRuntimeConfigurationAuditService:{...audit,recordActivation:async entry=>{state.history.push(entry);}},
        DefaultSchemaConfigurationService:source,
        DefaultPipelineService:{async start(name,request) { assert.equal(name,'schemaUpdatedPipeline');state.beforeDispatch?.();
            await at(update.retrieveSchema,request);state.beforeMutation?.();await at(request.runtimeSchema.active === false ? disable.deactivateRawSchema : enable.buildRawSchema,request); }}
    };
    // Build ordinary compiled schemas, then simulate a previously admitted runtime overlay.
    database.applyRuntimeSchema({moduleName:'profile',code:'example',active:true,definition:{overlay:{type:'number'}}});
    modules.profile.rawSchema.example.schemaOptions = {privateFixture:{driverMetadata:'privateFixture'}};
    const request = {tenant:'default', authData:{ loginId:'operator', userGroups:['governance'] }, correlationId:'schema-work',
        runtimeActivationSource:'approvedRequest', trustedRuntimeActivation:true, activationRequestCode:'review', activationRevision:3};
    const project = () => preview.createSchemaPreview({configurationType:'schemaConfiguration',configuration:state.persisted});
    const approve = () => { state.approval = {code:'review',configurationType:'schemaConfiguration',configurationCode:state.persisted.code,
        approvalStatus:'APPROVED',status:'ACTIVATING',revision:3,activatedBy:'operator',approvedBy:'reviewer',preview:_.cloneDeep(project())}; };
    return { registry, modules, state, source, request, project, approve, authored, at };
}

test('deactivation previews the cold source and cascades, then audits distinct snapshots of the actual write', async t => {
    const { registry, modules, state, source, request, project, approve }=fixture(t);
    const retained = modules.profile.rawSchema.example;
    const before = _.cloneDeep({registry:registry.raw, effective:modules.profile.rawSchema});
    const reviewed = project();
    assert.ok(reviewed.previousSnapshot.definition.overlay);
    assert.equal(reviewed.nextSnapshot.definition.overlay, undefined);
    assert.equal(reviewed.nextSnapshot.definition.native.type, 'string');
    assert.equal(reviewed.nextSnapshot.definition.code.type, 'string');
    assert.ok(reviewed.destructive);
    assert.ok(reviewed.affectedArtifacts.some(a=>a.moduleName==='profile' && a.code==='child'));
    assert.ok(reviewed.warnings.some(w=>w.includes('profile.child') && w.includes('overlay')));
    assert.equal(reviewed.previousSnapshot.schemaOptions, undefined);
    assert.deepEqual({registry:registry.raw, effective:modules.profile.rawSchema},before);
    approve();
    await source.handleSchemaUpdate(request,['example']);
    assert.equal(retained,modules.profile.rawSchema.example);
    assert.equal(retained.definition.overlay,undefined);
    const [history]=state.history;
    assert.equal(history.action,'deactivate');assert.equal(history.status,'SUCCESS');assert.equal(history.tenant,'default');
    assert.equal(history.requestedBy,'operator');assert.equal(history.approvedBy,'reviewer');assert.equal(history.correlationId,'schema-work');
    assert.ok(history.previousSnapshot.definition.overlay);assert.equal(history.nextSnapshot.definition.overlay,undefined);
    assert.equal(history.previousSnapshot.schemaOptions,undefined);assert.equal(history.nextSnapshot.schemaOptions,undefined);
    assert.ok(state.reads.every(read=>read.tenant==='default' && read.authData===request.authData));
    assert.equal(state.reads.length,2);
    retained.definition.native.type='changed-later';
    assert.equal(history.nextSnapshot.definition.native.type,'string');
});

test('runtime-only deactivation previews and records absence and destructive changes require the precise current approval', async t=>{
    const { modules,state,source,request,project,approve}=fixture(t);
    database.applyRuntimeSchema({moduleName:'profile',code:'temporary',active:true,definition:{code:{type:'string'}}});
    state.persisted={moduleName:'profile',code:'temporary',active:false};
    const p=project();assert.ok(p.previousSnapshot);assert.equal(p.nextSnapshot,undefined);assert.equal(p.destructive,true);
    await assert.rejects(source.handleSchemaUpdate(request,['temporary']),e=>e.approvalStatus==='REQUIRED');
    assert.ok(modules.profile.rawSchema.temporary);
    approve();state.approval.preview.previousSnapshot.definition.code.type='other';
    await assert.rejects(source.handleSchemaUpdate(request,['temporary']),e=>e.approvalStatus==='REQUIRED');
    assert.ok(modules.profile.rawSchema.temporary);
    approve();await source.handleSchemaUpdate(request,['temporary']);
    assert.equal(modules.profile.rawSchema.temporary,undefined);
    assert.equal(state.history.at(-1).nextSnapshot,undefined);
});

test('approved source and effective baseline races fail closed before the schema writer', async t=>{
    const {state,source,request,approve,modules}=fixture(t);
    approve();const count=state.commits;
    state.beforeDispatch=()=>{state.persisted={...state.persisted,active:true};};
    await assert.rejects(source.handleSchemaUpdate(request,['example']),/changed after activation policy evaluation/);
    assert.equal(state.commits,count);assert.ok(modules.profile.rawSchema.example.definition.overlay);
    state.beforeDispatch=undefined;state.persisted={...state.persisted,active:false};approve();
    state.beforeMutation=()=>{modules.profile.rawSchema.example.definition.unreviewed={type:'boolean'};};
    await assert.rejects(source.handleSchemaUpdate(request,['example']),/Effective schema changed/);
    assert.equal(state.commits,count);assert.ok(modules.profile.rawSchema.example.definition.overlay);
});

test('requested tenant cannot substitute a different storage authority, and admitted shared storage preserves the original actor',async t=>{
    const {state,source,request,modules}=fixture(t);const dedicated={...request,tenant:'dedicated'};
    await assert.rejects(source.handleSchemaUpdate(dedicated,['example']),/tenant does not own/);
    assert.equal(state.reads.length,0);assert.equal(state.history[0].tenant,'dedicated');assert.equal(state.history[0].requestedBy,'operator');
    modules.dynamo.rawSchema.schemaConfiguration.tenants.push('dedicated');
    await assert.rejects(source.readActivationSource(dedicated,'example'),/tenant does not own/);
    state.shared=true;
    assert.equal((await source.readActivationSource(dedicated,'example')).code,'example');
    assert.equal(state.reads.at(-1).tenant,'dedicated');assert.equal(state.reads.at(-1).authData,request.authData);
    const commits=state.commits;
    await assert.rejects(source.handleSchemaUpdate(dedicated,['example']),e=>e.approvalStatus==='REQUIRED');
    assert.equal(state.commits,commits);
});

test('shared default projections compute concrete descendant risk without mutating source or effective registries',t=>{
    const {state,project,modules,registry}=fixture(t);
    database.applyRuntimeSchema({moduleName:'default',code:'base',active:true,definition:{extra:{type:'string'}}});
    state.persisted={moduleName:'default',code:'base',active:false};const before=_.cloneDeep(registry.raw);
    const p=project();assert.ok(p.previousSnapshot.definition.extra);assert.equal(p.nextSnapshot.definition.extra,undefined);
    assert.ok(p.affectedArtifacts.some(a=>a.moduleName==='profile' && a.code==='example'));
    assert.ok(p.destructive);assert.deepEqual(registry.raw,before);assert.ok(modules.profile.rawSchema.example.definition.extra);
});

test('governed schema reads preserve the selected tenant and reject unconfirmed or split source evidence', async t => {
    fixture(t);
    const row = { code: 'example', moduleName: 'profile' };
    for (const result of [
        { code: 'SUC_FIND_00000', count: 1, failed: true, result: [row] },
        { code: 'SUC_FIND_00000', count: 1, result: [row], data: [row] },
        { code: 'SUC_FIND_00000', count: 1, totalCount: 2, result: [row] },
        { code: 'SUC_FIND_00000', count: 1, result: [{ ...row, tenant: 'other' }] }
    ]) {
        await assert.rejects(owner.readActivationSource.call({ get: async input => {
            assert.equal(input.tenant, 'default');
            assert.equal(input.options.skipItemCache, true);
            return result;
        } }, { tenant: 'default' }, 'example'), /ambiguous/);
    }
});

test('schema activation retains the selected server build and refuses a missing generated layer before its writer', async t => {
    const old = Object.fromEntries(['SERVICE', 'FACADE', 'CONTROLLER', 'CLASSES'].map(key => [key, global[key]]));
    t.after(() => Object.assign(global, old));
    let writes = 0;
    const authored = { overridden: true };
    global.SERVICE = { DefaultExampleService: authored, DefaultDatabaseSchemaHandlerService: {
        planRuntimeSchema: () => ({ changes: [{ owner: 'profile', name: 'example', model: { model: true, service: { enabled: true } } }] }),
        buildRuntimeSchema: async () => { writes++; }
    } };
    global.FACADE = { DefaultExampleFacade: authored };
    global.CONTROLLER = {};
    global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message); this.code = code; } } };
    require('../../nConfig/config/prescripts').addStringCamelCaseFunction();
    const input = { runtimeSchema: { code: 'example', moduleName: 'profile' } };
    const stage = { nextSuccess: () => true, error: (_r, _s, error) => { throw error; } };
    await assert.rejects(enable.buildRawSchema.call({ LOG }, input, {}, stage), /selected server build must supply DefaultExampleController/);
    assert.equal(writes, 0);
    CONTROLLER.DefaultExampleController = authored;
    await enable.buildRawSchema.call({ LOG }, input, {}, stage);
    for (const operation of ['buildServices', 'buildFacades', 'buildController']) enable[operation](input, {}, stage);
    assert.equal(writes, 1);
    assert.equal(SERVICE.DefaultExampleService, authored);
    assert.equal(FACADE.DefaultExampleFacade, authored);
    assert.equal(CONTROLLER.DefaultExampleController, authored);
});
