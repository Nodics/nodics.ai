/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
const ownerDefaults = require('../config/properties').wcmsExperience;
const assert = require('node:assert/strict');
const test = require('node:test');
/**
 * @module wcmsExperience/test/wcmsExperienceEvidence
 * @description Proves truthful scoped evidence, no fixture fallback and remote clock guards.
 * @layer test
 * @owner wcmsExperience
 * @override Extend the wcmsExperience test fixtures and expectations when this owner contract changes.
 */

const status = require('../src/service/defaultWcmsExperienceIndexStatusService');
const resolver = require('../src/service/defaultWcmsExperienceResolverService');
const projection = require('../src/service/defaultWcmsExperienceProjectionService');
const request = {tenant: 'isolated', authData: {employee: 'author'}, httpRequest: {query: {site: 'site-a', pageType: 'PRODUCT_LISTING', targetType: 'DEFAULT', targetCode: '*', locale: 'en'}}};
test('scoped status distinguishes empty, observed and unavailable; never certifies an alias', async () => {
 global.CONFIG = {get: () => ({resolver: { ...ownerDefaults.resolver,maxComponents: 3}, indexing: {mode: 'OUTBOX_EVENTUAL'}})};
 let captured;
 global.SERVICE = {DefaultWcmsExperienceResolverService: resolver, DefaultWcmsExperienceProjectionService: {...projection, findPlacements: async context => {captured = context; return [];}}};
 let value = await status.getStatus(request);
 assert.equal(value.status, 'EMPTY'); assert.equal(value.documentCount, 0); assert.equal(value.observationLimit, 3);
 assert.equal(captured.tenant, 'isolated'); assert.equal(captured.previewMode, true); assert.equal(captured.site, 'site-a');
 SERVICE.DefaultWcmsExperienceProjectionService.findPlacements = async () => [{site: 'site-a', pageType: 'PRODUCT_LISTING', targetType: 'DEFAULT', targetCode: '*', publicationStatus: 'STAGED', deliveryStatus: 'ACTIVE', indexVersion: 'one'}];
 value = await status.getStatus(request); assert.equal(value.status, 'OBSERVED'); assert.equal(value.currentIndexVersion, 'one'); assert.equal(value.documentCount, 1); assert.equal(value.resolvedPlacementCount, 1); assert.equal(value.onlineAliasTemplate, undefined);
 SERVICE.DefaultWcmsExperienceProjectionService.findPlacements = async () => {throw new Error('private credentials');};
 value = await status.getStatus(request); assert.equal(value.status, 'UNAVAILABLE'); assert.equal(value.documentCount, undefined); assert(!JSON.stringify(value).includes('private credentials'));
 await assert.rejects(status.getStatus({query: {}}), error => error.code === 'ERR_WCMS_EXPERIENCE_INPUT_INVALID');
});
test('HTTP contexts cannot select the clock or assert private segment membership', async () => {
 const body = {site: 'site-a', pageType: 'PRODUCT_LISTING', now: '2000-01-01', customerSegments: ['staff'], tenant: 'foreign', previewMode: true};
 for(const name of ['Delivery', 'Authoring']) {
  const controller = require('../src/controller/defaultWcmsExperience'+name+'Controller');
  assert.deepEqual(controller.readContext({body}), {site: 'site-a', pageType: 'PRODUCT_LISTING'});
 }
 const context = resolver.normalizeContext({experience: {site: 'site-a', pageType: 'PRODUCT_LISTING'}});
 const row = {site: 'site-a', pageType: 'PRODUCT_LISTING', publicationStatus: 'ONLINE', deliveryStatus: 'ACTIVE'};
 assert.equal(resolver.isActivePlacement(context, row), true);
 for(const unsafe of [{publicationStatus: undefined}, {deliveryStatus: undefined}, {region: 'private-region'}, {validTo: 'bad-date'}, {customerSegments: ['staff']}]) assert.equal(resolver.isActivePlacement(context, {...row, ...unsafe}), false);
 assert.equal(resolver.validateContext({...context, targetType: 'INVALID'}).valid, false);
 assert.equal(resolver.validateContext({...context, site: 'x'.repeat(257)}).valid, false);
});

test('default Experience help uses the canonical CMS documentation route; explicit overrides remain supported', () => {
 const route = Object.values(require('../data/docs-v001/records/documentation/wcmsExperienceDocumentationRouteData'))[0].path;
 const config = require('../config/properties');
 const capability = require('../src/service/defaultWcmsExperienceBackofficeCapabilityService');
 assert.equal(config.wcmsExperience.backoffice.documentationRoute, route);
 assert(capability.navigation({}).every(entry => entry.help.documentationRoute === route));
 assert(capability.navigation({documentationRoute: '/docs/customer/custom-experience'}).every(entry => entry.help.documentationRoute === '/docs/customer/custom-experience'));
});

test('projection and authoring use the same effective identities and independently bounded aliases', t => {
    const previous = global.CONFIG, services = global.SERVICE;
    t.after(() => { global.CONFIG = previous; global.SERVICE = services; });
    const policy = structuredClone(ownerDefaults);
    Object.assign(policy.projection, {ownerType: 'PARTNER', indexConfigurationCode: 'partnerPlacement', indexName: 'partnerIndex', status: 'READY'});
    policy.indexing.stagedAliasTemplate = 'preview-${site}';
    policy.indexing.onlineAliasTemplate = 'live-${site}';
    policy.resolver.fallbackTargetCode = 'site-wide';
    policy.projection.publicationPolicy = { aliasSwitch: false };
    global.CONFIG = {get: key => key === 'wcmsExperience' ? policy : undefined};
    global.SERVICE = {};
    const indexing = require('../src/service/defaultWcmsExperiencePublicationIndexingService');
    const online = require('../src/service/defaultWcmsExperienceOnlinePublicationService');
    const site = {site:'shop', targetCode:'item', targetType:'CATEGORY', tenant:'exact'};
    assert.deepEqual(projection.discoveryQuery(site).targetCode, ['item','site-wide']);
    assert.equal(projection.discoveryQuery(site).status, 'READY');
    const plan = indexing.planPublication({...site, publicationStatus:'STAGED'}, [], {});
    assert.deepEqual([plan.tenant,plan.ownerType,plan.indexConfigurationCode,plan.indexName,plan.aliasName,plan.aliasSwitch], ['exact','PARTNER','partnerPlacement','partnerIndex','preview-shop',false]);
    assert.equal(indexing.aliasName({...site, publicationStatus:'ONLINE'}), 'live-shop');
    delete policy.indexing.stagedAliasTemplate;
    assert.throws(() => indexing.aliasName({...site, publicationStatus:'STAGED'}), {code:'ERR_WCMS_EXPERIENCE_INDEX_SERVICE_UNAVAILABLE'});
    policy.resolver.maxComponents = 3;
    policy.resolver.maxDepth = 2;
    const root = {code:'top', components:[{code:'child'}]};
    assert.equal(online.componentIndex([root,{code:'child'}]).get('child'), root.components[0]);
    global.SERVICE.DefaultWcmsExperienceResolverService = resolver;
    assert.throws(() => online.componentIndex([root,root]), {code:'ERR_WCMS_EXPERIENCE_INDEX_SERVICE_UNAVAILABLE'});
    assert.throws(() => resolver.groupSlots([{slot:'one', components:[{code:'a'}]},{slot:'two',components:[{code:'b'}]}]), {code:'ERR_WCMS_EXPERIENCE_INPUT_INVALID'});
    assert.doesNotThrow(() => resolver.groupSlots([{slot:'one', components:[{code:'a'}]}, {slot:'two'}]));
    for (const invalid of [undefined, 0, -1, '8', NaN]) {
        policy.resolver.maxComponents = invalid;
        assert.throws(() => projection.discoverySearchOptions(), {code:'ERR_WCMS_EXPERIENCE_INPUT_INVALID'});
    }
});

test('WCMS alias switching and rollback follow Discovery for the exact tenant in both planning paths', t => {
    const previousConfig = global.CONFIG, previousServices = global.SERVICE;
    t.after(() => { global.CONFIG = previousConfig; global.SERVICE = previousServices; });
    const wcms = structuredClone(ownerDefaults);
    const indexing = require('../src/service/defaultWcmsExperiencePublicationIndexingService');
    const discovery = require('../../../../nodics.discovery/modules/discoveryPublication/src/service/defaultDiscoveryPublicationPlannerService');
    const settingsByTenant = {
        north: { aliasSwitchEnabled: false, rollbackEnabled: true },
        south: { aliasSwitchEnabled: true, rollbackEnabled: false }
    };
    global.CONFIG = { get: (name, tenant) => {
        if (name === 'discovery') return { publication: settingsByTenant[tenant] };
        if (name === 'wcmsExperience') {
            return { ...wcms, indexing: { ...wcms.indexing, onlineAliasTemplate: tenant + '-${site}' } };
        }
    } };
    for (const services of [{ DefaultDiscoveryPublicationPlannerService: discovery }, {}]) {
        global.SERVICE = services;
        const flags = tenant => {
            const plan = indexing.planPublication({ site: 'shop', publicationStatus: 'ONLINE' }, [], { tenant });
            assert.equal(plan.tenant, tenant);
            assert.equal(plan.aliasName, tenant + '-shop');
            return [plan.aliasSwitch, plan.rollbackEnabled];
        };
        assert.deepEqual(flags('north'), [false, true]);
        assert.deepEqual(flags('south'), [true, false]);
        assert.deepEqual(flags('unconfigured'), [true, true]);
        wcms.projection.publicationPolicy = { aliasSwitch: true };
        assert.deepEqual(flags('north'), [true, true]);
        wcms.projection.publicationPolicy = { rollbackEnabled: true };
        assert.deepEqual(flags('south'), [true, true]);
        delete wcms.projection.publicationPolicy;
    }
});

test('standalone WCMS planning inherits the tenant Discovery batch size and honors a WCMS override', t => {
    const previousConfig = global.CONFIG, previousServices = global.SERVICE;
    t.after(() => { global.CONFIG = previousConfig; global.SERVICE = previousServices; });
    const policy = structuredClone(ownerDefaults);
    const indexing = require('../src/service/defaultWcmsExperiencePublicationIndexingService');
    const planner = require('../../../../nodics.discovery/modules/discoveryPublication/src/service/defaultDiscoveryPublicationPlannerService');
    const reads = [];
    global.CONFIG = { get: (key, tenant) => {
        if (key === 'wcmsExperience') return policy;
        if (key === 'discovery') {
            reads.push(tenant);
            return { publication: { defaultBatchSize: 37 } };
        }
    } };
    global.SERVICE = { DefaultDiscoveryPublicationPlannerService: planner };
    const context = { tenant: 'tenant-a', site: 'shop', publicationStatus: 'STAGED' };
    const plan = () => indexing.planPublication(context, [], {});
    assert.equal(plan().batchSize, 37);
    policy.projection.publicationPolicy = { batchSize: 12 };
    assert.equal(plan().batchSize, 12);
    policy.projection.publicationPolicy.batchSize = 0;
    assert.throws(plan, /Invalid Discovery publication plan policy/);
    assert.deepEqual(reads, ['tenant-a', 'tenant-a', 'tenant-a']);
});

test('unknown or disabled projection providers cannot fall through to the existing generation', async t => {
    const previous = global.CONFIG, services = global.SERVICE;
    t.after(() => { global.CONFIG = previous; global.SERVICE = services; });
    let calls = 0;
    global.SERVICE = {DefaultWcmsExperienceResolverService:resolver, DefaultWcmsExperienceOnlinePublicationService:{read:async()=>{calls++; return [];}}};
    for (const provider of ['FIXTURE','UNKNOWN',undefined]) {
        global.CONFIG = {get:()=>({...ownerDefaults, projection:{...ownerDefaults.projection, provider}})};
        await assert.rejects(projection.findPlacements({site:'shop'}), {code:'ERR_WCMS_EXPERIENCE_INDEX_SERVICE_UNAVAILABLE'});
    }
    assert.equal(calls,0);
});

test('tenant-specific resolver, publication and private preparation decisions precede provider reads', async t => {
    const saved = { config: global.CONFIG, service: global.SERVICE };
    t.after(() => { global.CONFIG = saved.config; global.SERVICE = saved.service; });
    const base = require('../config/properties').wcmsExperience;
    const lookup = [];
    const policy = structuredClone(base);
    policy.resolver.maxComponents = 3;
    global.CONFIG = { get: (key, tenant) => {
        if (key !== 'wcmsExperience') return undefined;
        lookup.push(tenant);
        return tenant === 'tenant-b' ? policy : base;
    } };
    let reads = 0;
    global.SERVICE = { DefaultDiscoveryRuntimeService: { search: async () => { ++reads; return []; } } };
    const subject = require('../src/service/defaultWcmsExperiencePublicationIndexingService');
    const target = { tenant: 'tenant-b', site: 'shop', pageType: 'PRODUCT_LISTING', previewMode: true };
    assert.equal(projection.discoverySearchOptions(target).pageSize, 3);
    assert.equal(projection.discoverySearchOptions({ tenant: 'tenant-a' }).pageSize, base.resolver.maxComponents);
    policy.enabled = 'false';
    await assert.rejects(resolver.resolve({ tenant: 'tenant-b' }), { code: 'ERR_WCMS_EXPERIENCE_RESOLVER_DISABLED' });
    assert.deepEqual(await subject.handlePublicationEvent({}, { tenant: 'tenant-b' }), { skipped: true, reason: 'DISABLED' });
    delete policy.stagedPreview;
    await assert.rejects(projection.findPlacements({ ...target, previewMode: false }), { code: 'ERR_WCMS_EXPERIENCE_INDEX_SERVICE_UNAVAILABLE' });
    await assert.rejects(projection.findPlacements(target), { code: 'ERR_WCMS_EXPERIENCE_INDEX_SERVICE_UNAVAILABLE' });
    assert.equal(reads, 0);
    assert.ok(lookup.every(tenant => tenant === 'tenant-a' || tenant === 'tenant-b'));
});
