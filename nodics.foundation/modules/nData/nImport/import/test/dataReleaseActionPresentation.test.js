/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/** @module import/test/dataReleaseActionPresentation @description Verifies catalogue action presentation against actual command routes and profile requirements without installation. @owner import @layer test
 * @override Add project-specific cases in the contributing module’s test suite.
 */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const source=require('../src/service/release/defaultDataReleaseService');
const secured=require('../../../../nRouter/src/service/request/defaultSecuredRequestPipelineService');
function request(permissions){return {tenant:'default',authData:{principalType:'human',tokenType:'access',authenticationMethod:'PASSWORD',tenant:'default',entCode:'own',permissions,userGroups:['employeeUserGroup','userGroup']}};}
const admission = require('../../../../nRouter/src/service/request/defaultRequestHandlerPipelineService');
const routes = require('../src/router/routers').import.dataReleases;
const repair = require('../src/service/release/defaultDataReleaseReadinessRepairService');
const execution = require('../src/service/release/defaultDataReleaseExecutionService');

function fixture(exposure = { default: { enabled: true }, categories: { dataImport: {} } }) {
    global._ = require('lodash');
    global.CLASSES = { NodicsError: class extends Error {
        constructor(code, message) { super(message); this.code = code; }
    } };
    global.NODICS = {
        getModule: name => name === 'import' && {},
        getRouter(name, owner) {
            const route = Object.values(routes).find(item =>
                ('import_dataReleases_' + item.operation).toLowerCase() === name);
            return owner === 'import' && route && { ...route, moduleName: owner, method: 'post', active: true };
        },
    };
    global.CONFIG={get:key=>({apiExposure:exposure,routeActionAuthorization:{enabled:true,strict:true},defaultTenant:'default',defaultEnterprise:'default',identityGovernance:{principalPolicy:{serviceGroup:'serviceAccountUserGroup'}}})[key]};global.SERVICE = { DefaultSecuredRequestPipelineService: secured, DefaultRequestHandlerPipelineService: admission,
        DefaultDataReleaseService: source };
    return source;
}
test('catalogue visibility alone is read-only and source actor is not mutated',()=>{const s=fixture(),r=request(['import.release.view']),before=structuredClone(r);assert.deepEqual(s.clientActions(r,'core'),[]);assert.deepEqual(s.clientActions(r,'profile',['import.core.run']),[]);assert.deepEqual(r,before);});
test('release actions use actual type-specific routes and the native permission evaluator',()=>{const s=fixture();assert.deepEqual(s.clientActions(request(['import.release.validate']),'sample'),['validate']);assert.deepEqual(s.clientActions(request(['import.sample.run']),'sample'),['install']);assert.deepEqual(s.clientActions(request(['import.init.run']),'core'),[]);assert.deepEqual(s.clientActions(request(['import.core.run']),'core'),['validate','install']);});
test('profile installation retains all existing type requirements; validation is independent',()=>{const s=fixture();assert.deepEqual(s.clientActions(request(['import.core.run']),'profile',['import.core.run','import.init.run']),['validate']);assert.deepEqual(s.clientActions(request(['import.core.run','import.init.run']),'profile',['import.core.run','import.init.run']),['validate','install']);});
test('missing actor/evaluator and service claims are read-only',()=>{const s=fixture();assert.deepEqual(s.clientActions({body:{authData:request(['import.core.run']).authData}},'core'),[]);assert.deepEqual(s.clientActions({authData:{principalType:'service',tokenType:'service',permissions:['*']}},'core'),[]);SERVICE={};assert.deepEqual(s.clientActions(request(['import.core.run']),'core'),[]);});


test('receiver denial excludes every affected action before repair, replay or continuation', async () => {
    const service = fixture({ default: { enabled: true }, categories: { dataImport: { enabled: false } } });
    const actor = request(['import.release.validate', 'import.sample.run', 'import.init.run', 'import.core.run']);
    actor.authData.loginId = 'operator';
    const target = { context: { dataType: 'sample' }, targetIdentifiers: { releaseCode: 'owner:selected' },
        operation: 'dataRelease.install' };
    for (const kind of ['init', 'core', 'sample', 'profile'])
        assert.deepEqual(service.clientActions(actor, kind), []);
    for (const dryRun of [true, false])
        await assert.rejects(repair.executeRepair({ ...target, dryRun }, actor), { code: 'ERR_AUTH_00003' });
    await assert.rejects(repair.reconcileRepair(target, actor), { code: 'ERR_AUTH_00003' });
    assert.throws(() => execution.scope({ ...actor, dataType: 'sample' }, true), /cannot continue/i);
});

test('effective receiver route and category must admit the command, including explicit enablement', () => {
    const service = fixture({ default: { enabled: false }, categories: { dataImport: { enabled: true } } });
    const actor = request(['import.release.validate', 'import.sample.run']);
    assert.deepEqual(service.clientActions(actor, 'sample'), ['validate', 'install']);
    const registered = NODICS.getRouter;
    for (const change of [{ active: false }, { authTokenTypes: ['service'] }, { accessGroups: ['other'] }, { apiExposure: undefined }, { secured: false },
        { moduleName: 'other' }, { apiExposure: { category: 'other', requireAdmission: true } },
        { permission: 'fixture.other', permissions: [] }]) {
        NODICS.getRouter = (...args) => ({ ...registered(...args), ...change });
        assert.deepEqual(service.clientActions(actor, 'sample'), []);
    }
    NODICS.getRouter = () => undefined;
    assert.deepEqual(service.clientActions(actor, 'sample'), []);
    NODICS.getRouter = registered;
    delete SERVICE.DefaultRequestHandlerPipelineService;
    assert.deepEqual(service.clientActions(actor, 'sample'), []);
});
