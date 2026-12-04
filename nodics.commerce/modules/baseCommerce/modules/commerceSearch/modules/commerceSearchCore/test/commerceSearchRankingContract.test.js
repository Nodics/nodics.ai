/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

/**
 * @module commerceSearchCore/test/commerceSearchRankingContract
 * @description Verifies Commerce Search boost, bury, and pin ranking without exposing rule internals.
 * @layer test
 * @owner commerceSearchCore
 * @override Extend the commerceSearchCore test fixtures and expectations when this owner contract changes.
 */

const properties = require('../config/properties');
const ranking = require('../src/service/defaultCommerceSearchRankingService');
const backoffice = require('../src/service/defaultCommerceSearchBackofficeCapabilityService');
const schemas = require('../src/schemas/schemas');

const products = [
    { productCode: 'agoraSilkScarf', name: 'Silk Scarf' },
    { productCode: 'agoraSatinMidiDress', name: 'Satin Midi Dress' },
    { productCode: 'agoraLinenWrapDress', name: 'Linen Wrap Dress' },
    { productCode: 'agoraLeatherTote', name: 'Leather Tote' }
];

const rules = [
    {
        code: 'agoraWomenRanking',
        tenant: 'default',
        storeCode: 'agoraApparelStore',
        locale: 'en',
        scopeType: 'CATEGORY',
        categoryCode: 'agoraWomen',
        status: 'CURRENT',
        priority: 100,
        actions: [
            { actionType: 'PIN', productCode: 'agoraLinenWrapDress', position: 1 },
            { actionType: 'BOOST', productCode: 'agoraSatinMidiDress' },
            { actionType: 'BURY', productCode: 'agoraSilkScarf' }
        ]
    }
];

let ruleRequests;

test.beforeEach(() => {
    ruleRequests = [];
    global.CONFIG = { get: key => key === 'commerceSearch' ? properties.commerceSearch : undefined };
    global.SERVICE = {
        DefaultCommerceSearchPolicyService: require('../src/service/defaultCommerceSearchPolicyService'),
        DefaultCommerceSearchRuleProjectionService: {
            get: async request => {
                ruleRequests.push(request);
                return { result: rules };
            }
        }
    };
});

test('Commerce Search schemas own rules versions and projections', () => {
    assert(schemas.commerceSearchCore.commerceSearchRule);
    assert(schemas.commerceSearchCore.commerceSearchRuleVersion);
    assert(schemas.commerceSearchCore.commerceSearchRuleProjection);
    assert.deepEqual(schemas.commerceSearchCore.commerceSearchRule.definition.scopeType.enum, ['GLOBAL', 'CATEGORY', 'SEARCH_TERM']);
    assert.deepEqual(schemas.commerceSearchCore.commerceSearchRule.definition.status.enum, ['DRAFT', 'READY', 'APPROVED', 'PUBLISHED', 'RETIRED']);
});

test('Commerce Search ranks pinned boosted and buried products for a category scope', async () => {
    let result = await ranking.rank({
        tenant: 'default',
        storeCode: 'agoraApparelStore',
        locale: 'en',
        query: { categoryCode: 'agoraWomen' },
        authData: { groups: ['customerUserGroup'] }
    }, products);

    assert.deepEqual(result.map(item => item.productCode), [
        'agoraLinenWrapDress',
        'agoraSatinMidiDress',
        'agoraLeatherTote',
        'agoraSilkScarf'
    ]);
    assert.deepEqual(ruleRequests[0].authData.groups, ['serviceAccountUserGroup']);
    assert.deepEqual(ruleRequests[0].query.storeCode, 'agoraApparelStore');
});

test('Commerce Search ignores unpublished non-matching or expired rules and preserves original order', async () => {
    global.SERVICE.DefaultCommerceSearchRuleProjectionService.get = async () => ({ result: [
        Object.assign({}, rules[0], { code: 'otherScope', categoryCode: 'otherCategory' }),
        Object.assign({}, rules[0], { code: 'withdrawn', status: 'WITHDRAWN' }),
        Object.assign({}, rules[0], { code: 'expired', validTo: '2026-01-01T00:00:00.000Z' })
    ] });

    let result = await ranking.rank({
        tenant: 'default',
        storeCode: 'agoraApparelStore',
        locale: 'en',
        now: '2026-08-15T00:00:00.000Z',
        query: { categoryCode: 'agoraWomen' }
    }, products);

    assert.deepEqual(result.map(item => item.productCode), products.map(item => item.productCode));
});

test('Commerce Search publishes Axis BackOffice capability metadata from concrete module', () => {
    let registered;
    global.SERVICE = {
        DefaultModuleRegistrationAgentService: { registerBackofficeCapabilityProvider: (name, provider) => { registered = { name, provider }; } },
        DefaultBackofficeCapabilityDefinitionService: {
            capability: value => value,
            workbench: value => value
        }
    };

    return backoffice.init().then(() => {
        let capability = registered.provider.getCapability();
        assert.equal(registered.name, 'commerceSearchCore');
        assert.equal(capability.capabilityId, 'commerce-search');
        assert.equal(capability.displayName, 'Commerce Search');
        assert.equal(capability.navigation[0].moduleName, 'commerceSearchCore');
        assert.equal(capability.navigation[0].schemaName, 'commerceSearchRule');
        assert.equal(capability.navigation[0].permission, 'commerce.search.read');
    });
});


test('indexed ranking composes locale scope through the real Elastic adapter', async () => {
    const elastic = require('../../../../../../../../nodics.foundation/modules/nSearch/elastic/src/schemas/elasticSearchModel').default;
    const queries = [];
    const base = { ...rules[0], scopeType: 'GLOBAL' };
    const indexed = [
        { ...base, code: 'exact' },
        { ...base, code: 'missing', locale: undefined },
        { ...base, code: 'null', locale: null },
        { ...base, code: 'foreignLocale', locale: 'fr' },
        { ...base, code: 'foreignTenant', tenant: 'other' },
        { ...base, code: 'foreignStore', storeCode: 'other' },
        { ...base, code: 'retired', status: 'RETIRED' }
    ];
    // Transport seam only: execute the supported DSL against index documents.
    const matches = (row, query) => {
        if (query.term) return Object.entries(query.term).every(([key, value]) => row[key] === value);
        if (query.exists) return row[query.exists.field] !== undefined && row[query.exists.field] !== null;
        assert.ok(query.bool, 'unsupported provider query');
        const bool = query.bool;
        return (bool.filter || []).every(part => matches(row, part)) &&
            (bool.must_not || []).every(part => !matches(row, part)) &&
            (!bool.should || bool.should.filter(part => matches(row, part)).length >= bool.minimum_should_match);
    };
    const model = {
        indexDef: { indexName: 'commerceSearchRuleProjection' },
        LOG: { debug() {} },
        searchEngine: {
            getOptions: () => ({}),
            getConnection: () => ({ search: async parameters => {
                queries.push(parameters.body.query);
                assert.equal(JSON.stringify(parameters.body.query).includes('$'), false);
                return { hits: { hits: indexed.filter(row => matches(row, parameters.body.query)).map(row => ({ _source: row })) } };
            } })
        }
    };
    elastic.defineDefaultDoSearch(model);
    SERVICE.DefaultCommerceSearchRuleProjectionService = { doSearch: request => model.doSearch(request) };
    const request = { tenant: 'default', storeCode: 'agoraApparelStore', locale: 'en', query: {} };
    assert.deepEqual((await ranking.loadRules(request)).map(row => row.code), ['exact', 'missing', 'null']);
    assert.deepEqual(queries[0], { bool: { filter: [
        { term: { tenant: 'default' } }, { term: { storeCode: 'agoraApparelStore' } },
        { term: { status: 'CURRENT' } }, { bool: { should: [
            { term: { locale: 'en' } }, { bool: { must_not: [{ exists: { field: 'locale' } }] } }
        ], minimum_should_match: 1 } }
    ] } });
    const ranked = await ranking.rank(request, products);
    assert.equal(ranked[0].productCode, 'agoraLinenWrapDress');
    assert.deepEqual(await ranking.rank({ ...request, query: { sort: 'name-asc' } }, products), products);
    assert.equal(queries.length, 2);
});

test('generated model lookup retains model locale operators', async () => {
    await ranking.loadRules({ tenant: 'default', storeCode: 'agoraApparelStore', locale: 'en', query: {} });
    assert.deepEqual(ruleRequests[0].query.$or, [{ locale: 'en' }, { locale: { $exists: false } }, { locale: null }]);
});

test('Commerce ranking admits the tenant policy and retains independent engine participation', async (t) => {
    const previous = { CONFIG: global.CONFIG, SERVICE: global.SERVICE };
    t.after(() => Object.assign(global, previous));
    const properties = require('../config/properties');
    const ranking = require('../src/service/defaultCommerceSearchRankingService');
    const policy = require('../src/service/defaultCommerceSearchPolicyService');
    const allowed = properties.commerceSearch.ranking;
    assert.equal(Object.hasOwn(properties.commerceSearch, 'enabled'), false);
    assert.equal(properties.search.commerceSearchCore.options.enabled, true);
    global.CONFIG = { get: (key, tenant) => key === 'commerceSearch' && { ranking:
        tenant === 'dedicated' ? { ...allowed, enabled: false, defaultRulePriority: 3 } : allowed } };
    global.SERVICE = { DefaultCommerceSearchPolicyService: policy,
        DefaultCommerceSearchRuleProjectionService: { get() { throw new Error('disabled tenant must not search'); } } };
    assert.deepEqual(await ranking.loadRules({ tenant: 'dedicated', storeCode: 'store' }), []);
    assert.equal(policy.priority({}, 'dedicated'), 3);
    assert.equal(policy.priority({}, 'default'), allowed.defaultRulePriority);
});

test('ranking accepts only complete original Store and tenant receipts for generated and indexed reads', async () => {
    const request = { tenant: 'default', storeCode: 'agoraApparelStore', locale: 'en', query: {} };
    const projection = SERVICE.DefaultCommerceSearchRuleProjectionService;
    for (const method of ['get', 'doSearch']) {
        for (const negative of [{ failed: true }, { acknowledged: false }, { errors: ['partial'] }]) {
            const page = method === 'get' ? { code:'SUC_FIND_00000', result:rules } :
                { hits:{ hits:rules.map(row=>({_source:row})), total:{value:1,relation:'eq'} } };
            projection[method] = async () => ({ data: { ...page, ...negative } });
            await assert.rejects(ranking.loadRules(request));
        }
    }
    projection.doSearch = async () => ({hits:{hits:[],total:{value:3,relation:'gte'}}});
    await assert.rejects(ranking.loadRules(request), /paging is incomplete/);
    for (const bad of [{timed_out:true}, {_shards:{failed:1}}]) {
        projection.doSearch = async () => ({...bad,hits:{hits:[]}});
        await assert.rejects(ranking.loadRules(request), /response is invalid/);
    }
    projection.doSearch = async () => ({ result:{hits:{hits:[]}}, body:{hits:{hits:[]}} });
    await assert.rejects(ranking.loadRules(request), /response is invalid/);
    delete projection.doSearch;
    projection.get = async () => ({code:'SUC_FIND_00000',count:2,result:[]});
    await assert.rejects(ranking.loadRules(request), /paging is incomplete/);
    projection.get = async () => { throw new Error('unexpected generated read'); };
    await assert.rejects(ranking.loadRules({...request,authData:{tenant:'other'}}), /tenant is invalid/);
});
