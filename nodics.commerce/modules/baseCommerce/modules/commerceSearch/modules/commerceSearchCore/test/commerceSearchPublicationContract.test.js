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
 * @module commerceSearchCore/test/commerceSearchPublicationContract
 * @description Verifies Commerce Search approved rules publish to customer-runtime nSearch projections.
 * @layer test
 * @owner commerceSearchCore
 * @override Extend the commerceSearchCore test fixtures and expectations when this owner contract changes.
 */

const properties = require('../config/properties');
const routers = require('../src/router/routers');
const controller = require('../src/controller/defaultCommerceSearchPublicationController');
const facade = require('../src/facade/defaultCommerceSearchPublicationFacade');
const publication = require('../src/service/defaultCommerceSearchPublicationService');
const builder = require('../src/service/defaultCommerceSearchProjectionBuilderService');
const indexes = require('../src/search/indexes');

const rules = [
    {
        code: 'agoraWomenRanking',
        tenant: 'default',
        name: 'Agora Women Ranking',
        storeCode: 'agoraApparelStore',
        locale: 'en',
        scopeType: 'CATEGORY',
        categoryCode: 'agoraWomen',
        status: 'APPROVED',
        actions: [
            { actionType: 'PIN', productCode: 'agoraLinenWrapDress', position: 1 },
            { actionType: 'BOOST', productCode: 'agoraSatinMidiDress' },
            { actionType: 'BURY', productCode: 'agoraSilkScarf' }
        ],
        priority: 100,
        revision: 1
    },
    {
        code: 'draftRule',
        tenant: 'default',
        name: 'Draft Rule',
        storeCode: 'agoraApparelStore',
        locale: 'en',
        scopeType: 'CATEGORY',
        categoryCode: 'agoraWomen',
        status: 'DRAFT',
        actions: [],
        priority: 1,
        revision: 1
    }
];

let readRequests;
let saved;
let indexed;

test.beforeEach(() => {
    global.UTILS = { ...require('../../../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils'), ...require('../../../../../../../../nodics.foundation/modules/nSearch/search/src/utils/utils') };
    const history = new Map();
    readRequests = [];
    saved = [];
    indexed = [];
    global.CONFIG = { get: key => key === 'commerceSearch' ? properties.commerceSearch : undefined };
    global.SERVICE = {
        DefaultCommerceSearchPolicyService: require('../src/service/defaultCommerceSearchPolicyService'),
        DefaultCommerceSearchPublicationService: publication,
        DefaultCommerceSearchProjectionBuilderService: builder,
        DefaultCommerceSearchRuleVersionService: {
            get: async request => ({ code: 'SUC_FIND_00000', result: history.has(request.query.code) ? [history.get(request.query.code)] : [] }),
            save: async request => { publication.protectHistory(request); history.set(request.model.code, structuredClone(request.model)); return { result: request.model }; }
        },
        DefaultCommerceSearchRuleService: {
            get: async request => {
                readRequests.push(request);
                return { code: 'SUC_FIND_00000', result: rules.filter(rule => rule.status === 'APPROVED' || rule.status === 'PUBLISHED') };
            }
        },
        DefaultCommerceSearchRuleProjectionService: {
            save: async request => saved.push(request),
            get: async request => ({ code: 'SUC_FIND_00000', result: saved.filter(row => row.model.code === request.query.code).slice(-1).map(row => row.model) }),
            doSave: async request => { indexed.push(request); return { result: [{ _id: request.model.code, result: 'created', _shards: { failed: 0 } }] }; },
            doSearch: async () => ({ result: { hits: { total: { value: 1, relation: 'eq' }, hits: [{
                _id: indexed.at(-1).model.code, _source: JSON.parse(JSON.stringify(indexed.at(-1).model))
            }] } } })
        }
    };
    global.FACADE = { DefaultCommerceSearchPublicationFacade: facade };
});

test('Commerce Search exposes only secured operator publication route', () => {
    const route = routers.commerceSearchCore.operatorPublication.publish;

    assert.equal(route.secured, true);
    assert.deepEqual(route.authTokenTypes, ['access']);
    assert.equal(route.accessGroups[0], 'employeeUserGroup');
    assert.equal(route.permission, 'commerce.search.publish');
    assert.equal(route.apiExposure, 'commerceManagement');
    assert.equal(route.key, '/commerce-search/publication/rules');
});

test('Commerce Search publishes approved rules to persisted and indexed projections', async () => {
    let response = await controller.publish({
        authData: { tenant: 'default', groups: ['adminGroup'] },
        now: '2026-08-15T00:00:00.000Z',
        httpRequest: { body: { storeCode: 'agoraApparelStore', locale: 'en' } }
    });

    assert.equal(response.data.requested, 1);
    assert.equal(response.data.published, 1);
    assert.equal(response.data.projectionCount, 1);
    assert.deepEqual(readRequests[0].query, {
        tenant: 'default',
        status: { $in: ['APPROVED', 'PUBLISHED'] },
        storeCode: 'agoraApparelStore',
        locale: 'en'
    });
    assert.equal(saved.length, 1);
    assert.equal(indexed.length, 1);
    assert.equal(indexed[0].moduleName, 'commerceSearchCore');
    assert.equal(indexed[0].indexName, 'commerceSearchRuleProjection');
    assert.equal(indexed[0].model.status, 'CURRENT');
    assert.equal(indexed[0].model.categoryCode, 'agoraWomen');
    assert.equal(indexed[0].model.actions.length, 3);
});

test('Commerce Search contributes provider-neutral rule projection index', () => {
    const definition = indexes.commerceSearchCore.commerceSearchRuleProjection;

    assert.equal(definition.schemaName, 'commerceSearchRuleProjection');
    assert.equal(definition.tenantPropertyName, 'tenant');
    assert.deepEqual(definition.partitionProperties, ['tenant', 'storeCode', 'locale']);
    assert.equal(definition.properties.actions.type, 'object');
});

test('snapshot replay and lost insert acknowledgement use effective validation without exporting write authority', async () => {
    const request = { tenant: 'tenant-a', authData: { tenant: 'tenant-a' } };
    const rule = { code: 'rule-a', revision: 1 };
    const projection = { sourceHash: 'original-source' };
    const row = { code: projection.sourceHash, version: projection.sourceHash, tenant: request.tenant, ruleCode: rule.code,
        sourceHash: projection.sourceHash, status: 'APPROVED', revision: rule.revision, snapshot: projection };
    let checks = 0;
    const effective = { ...publication, assertSnapshotSource: function (...args) {
        checks++;
        return publication.assertSnapshotSource.apply(this, args);
    } };
    for (const recovered of [false, true]) {
        let reads = 0, inserted;
        SERVICE.DefaultCommerceSearchRuleVersionService = {
            get: async () => ({ code: 'SUC_FIND_00000', result: recovered && reads++ === 0 ? [] : [row] }),
            save: async command => {
                inserted = command;
                publication.protectHistory(command);
                throw new Error('Insert acknowledgement lost');
            }
        };
        await effective.snapshot(request, rule, projection);
        if (recovered) assert.throws(() => publication.protectHistory(inserted), /publication owner/);
    }
    assert.equal(checks, 2);
    assert.throws(() => publication.protectHistory({ ...request, model: row }), /publication owner/);
    for (const patch of [{ tenant: 'foreign' }, { ruleCode: 'foreign' }, { sourceHash: 'foreign' }]) {
        SERVICE.DefaultCommerceSearchRuleVersionService.get = async () => ({ code: 'SUC_FIND_00000', result: [{ ...row, ...patch }] });
        await assert.rejects(effective.snapshot(request, rule, projection), /conflicts/);
    }
    const stricter = { ...effective, assertSnapshotSource: () => { throw new Error('Later-layer evidence rejected'); } };
    await assert.rejects(stricter.snapshot(request, rule, projection), /Later-layer evidence rejected/);
    assert.equal(saved.length, 0);
    assert.equal(indexed.length, 0);
});
