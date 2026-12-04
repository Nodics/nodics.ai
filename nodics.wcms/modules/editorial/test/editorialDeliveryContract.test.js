/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module editorial/test/editorialDeliveryContract.test
 * @description Checks Editorial list and detail delivery, request context and structured-data projection.
 * @layer test
 * @owner editorial
 * @override Extend the editorial test fixtures and expectations when this owner contract changes.
 */

const assert = require('assert');
class NodicsError extends Error {}
global.CLASSES = { NodicsError };
global.CONFIG = { get: () => ({ delivery: { defaultLimit: 20, maximumLimit: 100, supportedLocales: ['en'], supportedChannels: ['web'] } }) };
global.SERVICE = {
        ...require('./helpers/editorialOwnerServices.js'), DefaultEditorialOnlineArticleService: { get: request => Promise.resolve({ code: 'SUC_FIND_00000', result: [{ code: 'public-safe', siteCode: request.query.siteCode, localeCode: request.query.localeCode, active: true, status: 'CURRENT', slug: 'safe', payload: { title: 'Safe', slug: '/safe' } }].filter(item => !request.query.slug || item.slug === request.query.slug) }) } };
const delivery = require('../src/service/defaultEditorialDeliveryService');
(async () => {
    let request = { tenant: 'default', delivery: { siteCode: 'main', localeCode: 'en', channel: 'web', limit: 1000 } };
    assert.equal((await delivery.list(request)).limit, 100);
    assert.equal((await delivery.detail(Object.assign({}, request, { delivery: Object.assign({}, request.delivery, { slug: 'safe' }) }))).title, 'Safe');
    assert.throws(() => delivery.context({ tenant: 'default', delivery: { siteCode: 'main', localeCode: 'fr', channel: 'web' } }));
    const policy = { delivery: { defaultLimit: 3, maximumLimit: 4, supportedLocales: ['fr'], supportedChannels: ['app'] },
        syndication: { maximumItems: 2 } };
    const other = { tenant: 'other', delivery: { siteCode: 'privateSite', localeCode: 'fr', channel: 'app' } };
    const fallback = CONFIG.get;
    CONFIG.get = (key, tenant) => tenant === 'other' ? policy : fallback(key);
    assert.equal((await delivery.list(other)).limit, 3);
    assert.throws(() => delivery.context({ ...other, authData: { tenant: 'foreign' } }));
    policy.delivery.supportedLocales = 'fr';
    assert.throws(() => delivery.context(other));
    policy.delivery.supportedLocales = ['fr'];
    const feed = require('../src/service/defaultEditorialSyndicationService');
    const facade = require('../src/facade/defaultEditorialDeliveryFacade');
    const controller = require('../src/controller/defaultEditorialDeliveryController');
    const items = ['a','b','c','d'].map(slug => ({ slug, title: slug }));
    global.SERVICE.DefaultEditorialStructuredDataService = require('../src/service/defaultEditorialStructuredDataService');
    const published = { title: 'Title', summary: 'Summary', publishFrom: '2026-01-01T00:00:00.000Z', authorCodes: ['author'] };
    const types = ['NEWS', 'BLOG', 'CUSTOM', 'constructor'];
    global.SERVICE.DefaultEditorialDeliveryService = {
        list: async () => ({ items: types.map(contentTypeCode => ({ ...published, contentTypeCode })), limit: types.length })
    };
    const structured = await facade.listStructured(other);
    assert.strictEqual(structured.limit, types.length);
    assert.deepStrictEqual(structured.items.map(row => row.structuredData['@type']), ['NewsArticle', 'BlogPosting', 'Article', 'Article']);
    assert.deepStrictEqual(structured.items[3].structuredData, {
        '@context': 'https://schema.org', '@type': 'Article', headline: published.title,
        description: published.summary, datePublished: published.publishFrom, author: [{ '@type': 'Person', identifier: 'author' }]
    });
    global.SERVICE.DefaultEditorialDeliveryService = { list: async request => ({ items }) };
    global.SERVICE.DefaultEditorialSyndicationService = feed;
    for (const operation of ['rss','sitemap']) {
        assert.equal((await facade[operation](other)).length, 2);
        policy.syndication.maximumItems = 0;
        await assert.rejects(facade[operation](other));
        policy.syndication.maximumItems = 2;
    }
    global.FACADE = { DefaultEditorialDeliveryFacade: {} };
    for (const [op,key] of Object.entries({ byType:'contentTypeCode', byTaxonomy:'taxonomyCode', byAuthor:'authorCode', bySeries:'seriesCode' })) {
        FACADE.DefaultEditorialDeliveryFacade[op] = async r => r.delivery;
        const result = await controller[op]({ ...other, delivery: { ...other.delivery }, httpRequest: {
            params: { [key]: 'approved' }, query: { [key]: 'queryAlias', siteCode: 'querySite' } } });
        assert.equal(result.siteCode, 'privateSite');
        assert.equal(result[key], 'approved');
    }
    assert.throws(() => delivery.context({ delivery: { siteCode: 'main', localeCode: 'en', channel: 'web' } }));
})().catch(error => { console.error(error); process.exitCode = 1; });
