/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/test/cmsLocalizedContentContract.test
 * @description Checks exact and fallback locale resolution of a single CMS component.
 * @layer test
 * @owner cms
 * @override Extend the cms test fixtures and expectations when this owner contract changes.
 */

const assert = require('node:assert/strict');
const test = require('node:test');

const serviceContract = require('../src/service/localization/defaultCmsContentLocalizationService');
const sampleSites = require('../data/sample-v001/records/sites/sampleCmsSiteData');
const samplePages = require('../data/sample-v001/records/pages/sampleCmsPageData');
const sampleComponents = require('../data/sample-v001/records/components/sampleCmsComponentData');
const sampleLocalizations = require('../data/sample-v001/records/components/sampleCmsComponentLocalizationData');
const sampleRoutes = require('../data/sample-v001/records/pages/sampleCmsPageRouteData');
const statusDefinitions = require('../src/utils/statusDefinitions');

[
    ['ERR_CMS_00107', '400'],
    ['ERR_CMS_00108', '422'],
    ['ERR_CMS_00109', '422'],
    ['ERR_CMS_00110', '422']
].forEach(([code, httpStatus]) => {
    assert.equal(statusDefinitions[code].code, httpStatus, code + ' must be registered with the expected HTTP status');
});

function service() {
    return Object.assign({}, serviceContract, {
        policy: () => ({ supportedLocales: ['en', 'ar'], defaultLocale: 'en', fallbackLocales: ['en'],
            legacyRouteLocale: 'default', allowLegacySharedProperties: true, maximumLocalizedProperties: 10 }),
        error: (code, message) => Object.assign(new Error(message), { code })
    });
}

const bannerType = {
    propertySchema: {
        trackingId: { type: 'string', localized: false },
        title: { type: 'string', localized: true, requiredLocales: ['en', 'ar'] },
        body: { type: 'string', localized: true }
    }
};

test('one component identity resolves exact and fallback localized properties', () => {
    const localization = service();
    const component = { code: 'homeBanner', properties: { trackingId: 'hero-1' } };
    const variants = [
        { componentCode: 'homeBanner', locale: 'en', properties: { title: 'Welcome', body: 'Hello' } },
        { componentCode: 'homeBanner', locale: 'ar', properties: { title: 'مرحبا', body: 'أهلا' } }
    ];
    assert.deepEqual(localization.resolve(component, variants, 'ar'), {
        properties: { trackingId: 'hero-1', title: 'مرحبا', body: 'أهلا' },
        localization: { requestedLocale: 'ar', resolvedLocale: 'ar', fallbackUsed: false, missing: false }
    });
    const fallback = localization.resolve(component, variants.slice(0, 1), 'ar');
    assert.equal(fallback.properties.title, 'Welcome');
    assert.equal(fallback.localization.fallbackUsed, true);
});

test('localized declarations reject shared fields and missing mandatory values', () => {
    const localization = service();
    const component = { code: 'homeBanner' };
    localization.validateTypeContract(bannerType);
    assert.throws(() => localization.validateVariant({ componentCode: 'homeBanner', locale: 'en',
        properties: { trackingId: 'wrong place', title: 'Welcome' } }, bannerType, component), { code: 'ERR_CMS_00109' });
    assert.throws(() => localization.validateVariant({ componentCode: 'homeBanner', locale: 'ar',
        properties: {} }, bannerType, component), { code: 'ERR_CMS_00110' });
});

test('legacy string declarations remain valid only while the compatibility policy is enabled', () => {
    const localization = service();
    assert.equal(localization.validateTypeContract({ propertySchema: { title: 'string' } }), true);
    localization.policy = () => ({ allowLegacySharedProperties: false });
    assert.throws(() => localization.validateTypeContract({ propertySchema: { title: 'string' } }), {
        code: 'ERR_CMS_00108'
    });
});

test('localized media selects exact locale, then fallback, then unscoped placement', () => {
    const localization = service();
    const references = [
        { componentMediaCode: 'hero-en', role: 'primary', slot: 'hero', position: 0, localeCode: 'en' },
        { componentMediaCode: 'hero-ar', role: 'primary', slot: 'hero', position: 0, localeCode: 'ar' },
        { componentMediaCode: 'icon', role: 'icon', slot: 'hero', position: 1 }
    ];
    assert.deepEqual(localization.selectMedia(references, 'ar').map(item => item.componentMediaCode), ['hero-ar', 'icon']);
});

test('representative sample persists one site, page, and banner identity for English and Arabic', () => {
    const site = Object.values(sampleSites).find(item => item.code === 'sampleLocalizedCmsSite');
    const page = Object.values(samplePages).find(item => item.code === 'sampleLocalizedHomePage');
    const component = Object.values(sampleComponents).find(item => item.code === 'sampleLocalizedHomeBanner');
    const variants = Object.values(sampleLocalizations).filter(item => item.componentCode === component.code);
    const routes = Object.values(sampleRoutes).filter(item => item.page === page.code);
    assert.equal(site.catalog, 'defaultContentCatalog');
    assert.deepEqual(page.cmsSite, [site.code]);
    assert.equal(page.cmsComponents.length, 1);
    assert.equal(page.cmsComponents[0].target, component.code);
    assert.deepEqual(variants.map(item => item.locale).sort(), ['ar', 'en']);
    assert(variants.every(item => item.status === 'READY'));
    assert.deepEqual(routes.map(item => item.locale).sort(), ['ar', 'en']);
    assert(routes.every(item => item.site === site.code && item.accessMode === 'PUBLIC' && item.deliveryState === 'ONLINE'));
});

test('retained version history validates variants against the newest persisted type contract', async () => {
 const contract = require('../src/service/validation/defaultCmsContractValidationService');
 const previous = global.SERVICE;
 const component = {code:'homeBanner',typeCode:'banner',versionId:4};
 const types = [0,1,2,3].map(versionId => ({code:'banner',versionId,propertySchema:versionId===3?{caption:{localized:true}}:{title:{localized:true}}}));
 const calls=[];
 const get = rows => async request => {calls.push(request);const ordered=request.searchOptions.sort?.versionId===-1?[...rows].sort((a,b)=>b.versionId-a.versionId):rows;return {result:ordered.slice(0,request.searchOptions.pageSize)};};
 global.SERVICE={DefaultCmsComponentService:{get:get([{...component,versionId:0},component])},DefaultCmsTypeCodeService:{get:get(types)},DefaultCmsContentLocalizationService:service()};
 try { assert.equal(await contract.validateComponentLocalization({tenant:'tenantA',authData:{user:'reviewed'},model:{componentCode:'homeBanner',locale:'ar',properties:{caption:'عنوان'}}}),true);assert(calls.every(r=>r.tenant==='tenantA'&&r.authData.user==='reviewed')); }
 finally {global.SERVICE=previous;}
});

test('one owner policy drives Axis and publication while exact historical route locales remain unchanged', t => {
    const previous = global.CONFIG, services = global.SERVICE;
    t.after(() => { global.CONFIG = previous; global.SERVICE = services; });
    const owner = require('../config/properties').cms;
    const policy = {...owner.localization, legacyRouteLocale:'shared', defaultLocale:'fr', supportedLocales:['fr','de'], fallbackLocales:['fr']};
    const config = {localization:policy, publication:{...owner.publication, maxBundleRoutes:2}, delivery:{...owner.delivery}};
    global.CONFIG = {get:key => key === 'cms' ? config : undefined};
    global.SERVICE = {DefaultCmsContentLocalizationService:serviceContract};
    const designer = require('../src/service/designer/defaultCmsDesignerCompositionService');
    const delivery = require('../src/service/delivery/defaultCmsDeliveryService');
    const manifests = require('../src/service/publication/defaultCmsPublicationManifestOrchestrationService');
    assert.deepEqual(designer.clientLocalizationPolicy(), {supportedLocales:['fr','de'], defaultLocale:'fr', routeLocale:'shared', fallbackLocales:['fr']});
    assert.equal(delivery.localizationPolicy(), policy);
    assert.deepEqual(manifests.routePublicationLocales({locale:'shared'}), ['fr','de']);
    assert.deepEqual(manifests.routePublicationLocales({locale:'historical'}), ['historical']);
    const component={code:'a'}, variant={componentCode:'a',locale:'fr',properties:{title:'A'}};
    assert.equal(serviceContract.resolve(component,[variant],'de').properties.title,'A');
    assert.throws(() => serviceContract.resolve(component,[variant,{...variant,locale:'FR'}],'fr'), {code:'ERR_CMS_00109'});
    for (const value of [undefined, -1, NaN, '100']) {
        policy.maximumLocalizedProperties=value;
        assert.throws(() => serviceContract.validateVariant(variant,bannerType,component), {code:'ERR_CMS_00109'});
    }
    config.delivery.maxComponents = 0;
    assert.throws(() => delivery.settings(), {code:'ERR_CMS_00083'});
});

test('mutable delivery localizes only the latest active READY translation and rejects incomplete evidence', async t => {
    const before = global.SERVICE;
    t.after(() => { global.SERVICE = before; });
    global.SERVICE = {DefaultCmsComponentLocalizationService:{}};
    const delivery = require('../src/service/delivery/defaultCmsDeliveryService');
    const approved = {code:'a-fr', componentCode:'a', active:true, status:'READY', versionId:0, locale:'fr', properties:{title:'Approved'}};
    const draft = {...approved, versionId:1, status:'DRAFT', properties:{title:'Draft'}};
    const de = {...approved, code:'a-de', locale:'de'};
    let rows = [draft, de, approved];
    const request = {tenant:'one', authData:{tenant:'one'}};
    const reader = {...delivery, getMany:async (service, original, query, size) => {
        assert.equal(service, SERVICE.DefaultCmsComponentLocalizationService);
        assert.equal(original,request);
        assert.deepEqual(query,{componentCode:{$in:['a']},active:true});
        assert.equal(size,4);
        return rows;
    }};
    assert.deepEqual(await reader.readyDeliveryVariants(request,['a'],3),[de]);
    rows = [de,de];
    await assert.rejects(reader.readyDeliveryVariants(request,['a'],3), {code:'ERR_CMS_00109'});
    rows = [approved, draft, de, de];
    await assert.rejects(reader.readyDeliveryVariants(request,['a'],3), {code:'ERR_CMS_00093'});
});

test('delivery, authoring and publication use the trusted tenant locale policy', () => {
    const originals = { config: global.CONFIG, services: global.SERVICE };
    const foundation = require('../../../../nodics.foundation/modules/nLocalization/src/service/defaultLocaleCanonicalizationService');
    const standard = require('../../../../nodics.foundation/modules/nLocalization/config/properties').localization;
    const delivery = require('../src/service/delivery/defaultCmsDeliveryService');
    const designer = require('../src/service/designer/defaultCmsDesignerCompositionService');
    const manifests = require('../src/service/publication/defaultCmsPublicationManifestOrchestrationService');
    const cms = require('../config/properties').cms;
    global.CONFIG = { get: (name, tenant) => name === 'cms' ? { ...cms, localization: {
        ...cms.localization, supportedLocales: [tenant === 'selected' ? 'ar' : 'en'],
        defaultLocale: tenant === 'selected' ? 'ar' : 'en', fallbackLocales: []
    } } : { ...standard, limits: { ...standard.limits, maximumLocaleLength: tenant === 'selected' ? 2 : 64 } } };
    global.SERVICE = { DefaultLocaleCanonicalizationService: foundation, DefaultCmsContentLocalizationService: serviceContract };
    try {
        assert.equal(delivery.normalizeContext({ tenant: 'selected', delivery: { site: 'site', path: '/' } }).locale, 'ar');
        assert.equal(designer.clientLocalizationPolicy('selected').defaultLocale, 'ar');
        assert.deepEqual(manifests.routePublicationLocales({ locale: cms.localization.legacyRouteLocale }, 'selected'), ['ar']);
        assert.deepEqual(serviceContract.localeChain('en'), ['en']);
        assert.throws(() => serviceContract.localeChain('ar-AE', 'selected'), { code: 'ERR_L10N_00000' });
    } finally { global.CONFIG = originals.config; global.SERVICE = originals.services; }
});
