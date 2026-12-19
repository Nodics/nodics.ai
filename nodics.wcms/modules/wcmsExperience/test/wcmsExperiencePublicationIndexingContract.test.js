/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module wcmsExperience/test/wcmsExperiencePublicationIndexingContract.test
 * @description Checks publication-event dispatch to the governed online generation and indexing owners.
 * @layer test
 * @owner wcmsExperience
 * @override Extend the wcmsExperience test fixtures and expectations when this owner contract changes.
 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const indexing=require('../src/service/defaultWcmsExperiencePublicationIndexingService');
test('committed events delegate guarded Online generation publication and never read mutable placements',async()=>{
 global.CONFIG={get:key=>key==='wcmsExperience'?{enabled:true,projection:{provider:'DISCOVERY'}}:{}};
 const calls=[];global.SERVICE={DefaultCmsPublicationManifestOrchestrationService:{getManifest:async code=>({code,snapshot:{site:'site'}})},
  DefaultCmsExperiencePlacementService:{get:()=>{throw new Error('mutable read');}},DefaultWcmsExperienceOnlinePublicationService:{publish:async(site,request)=>{calls.push([site,request.tenant]);return{state:'CURRENT',generation:'exact',documentCount:2};}}};
 for(const operation of ['DEPLOY','ROLLBACK','WITHDRAW']){const result=await indexing.handlePublicationEvent({code:'event',eventType:'CMS_ONLINE_CHANGED',manifestCode:'manifest',operation},{tenant:'tenant'});assert.equal(result.generation,'exact');assert.equal(result.operation,operation);}
 assert.deepEqual(calls,[['site','tenant'],['site','tenant'],['site','tenant']]);
 assert.deepEqual(await indexing.loadPlacements({manifest:{}} ,{cmsExperiencePlacements:[{code:'forged'}]}),[]);
 SERVICE.DefaultWcmsExperienceOnlinePublicationService.publish=async()=>{throw new Error('unacknowledged');};
 await assert.rejects(indexing.handlePublicationEvent({eventType:'CMS_ONLINE_CHANGED',manifestCode:'manifest',operation:'DEPLOY'},{tenant:'tenant'}),/unacknowledged/);
 assert.equal((await indexing.handlePublicationEvent({eventType:'OTHER'},{})).skipped,true);
});

test('outbox retry keeps the CMS persistence identity local to frozen source reads', async () => {
    const online = require('../src/service/defaultWcmsExperienceOnlinePublicationService');
    const actor = { principalType: 'service', tenant: 'tenant', userGroups: [] };
    const cms = { tenant: 'tenant', authData: { ...actor, isSystem: true } };
    const projections = [];
    const context = {
        ...online,
        scope(site, request) { assert.equal(request.authData, actor); return { site, tenant: request.tenant }; },
        async source(site, request) { assert.equal(request, cms); return { digest: 'current', values: [] }; }
    };
    global.SERVICE = {
        DefaultDiscoveryGenerationPublicationService: { async unchanged(scope, descriptor, options) {
            projections.push(scope); await options.assertCurrent(); return { currentGeneration: { token: 'current', count: 0 } };
        }, read: async () => ({ currentGeneration: { token: 'current', count: 0 } }),
        acknowledged: reply => reply.code === 'SUC_SEARCH', query: (_scope, token) => ({ token }) },
        DefaultDiscoveryRuntimeService: require('../../../../nodics.discovery/modules/discoveryRuntime/src/service/defaultDiscoveryRuntimeService'),
        DefaultDiscoveryDocumentProjectionService: { async doSearch(request) {
            assert.equal(request.authData, actor);
            assert.equal(request.query.token, 'current');
            return { code: 'SUC_SEARCH', result: { timed_out: false, _shards: { failed: 0, successful: 1 },
                hits: { total: { relation: 'eq', value: 0 }, hits: [] } } };
        } },
        DefaultCmsPublicationManifestOrchestrationService: { async getManifest(_code, request) {
            assert.equal(request, cms); return { snapshot: { site: 'site' } };
        } },
        DefaultWcmsExperienceOnlinePublicationService: context
    };
    global.CONFIG = { get: key => key === 'wcmsExperience' ? { ...require('../config/properties').wcmsExperience, enabled: true, projection: { provider: 'DISCOVERY' } } : {} };
    const result = await indexing.handlePublicationEvent({ code: 'event', eventType: 'CMS_ONLINE_CHANGED',
        manifestCode: 'manifest', operation: 'DEPLOY', attempts: 3 }, cms, actor);
    assert.equal(result.unchanged, true);
    assert.deepEqual(projections, [{ site: 'site', tenant: 'tenant' }]);
});
