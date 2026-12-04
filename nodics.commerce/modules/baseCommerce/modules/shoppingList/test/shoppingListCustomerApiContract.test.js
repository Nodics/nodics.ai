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
 * @module shoppingList/test/shoppingListCustomerApiContract
 * @description Verifies customer-owned shopping-list API boundaries.
 * @layer test
 * @owner shoppingList
 * @override Extend the shoppingList test fixtures and expectations when this owner contract changes.
 */

const properties = require('../config/properties');
const routers = require('../src/router/routers');
const controller = require('../src/controller/defaultShoppingListCustomerController');
const facade = require('../src/facade/defaultShoppingListCustomerFacade');
const service = require('../src/service/defaultShoppingListOperationService');
const storeContext = require('../../store/src/service/defaultStoreContextService');

let lists;
let entries;

function installGlobals() {
    global.UTILS = { ...global.UTILS, readScopedGeneratedRows: require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils').readScopedGeneratedRows };
    delete global.CLASSES;
    lists = [];
    entries = [];
    global.CONFIG = { get: key => key === 'shoppingList' ? properties.shoppingList : undefined };
    global.SERVICE = {
        DefaultShoppingListOperationService: service,
        DefaultStoreContextService: storeContext,
        DefaultShoppingListService: {
            save: async request => {
                let existing = lists.find(item => item.code === request.model.code);
                assert.equal(request.options.insertOnly, true);
                if (existing) throw new Error('List already exists');
                lists.push(Object.assign({}, request.model));
                return { code: 'SUC_SAVE_00000', result: Object.assign({}, request.model) };
            },
            update: async request => {
                assert.equal(request.options.upsert, false);
                const existing = lists.find(item => Object.entries(request.query).every(([key, value]) => item[key] === value));
                if (existing) Object.assign(existing, structuredClone(request.model));
                return { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: Number(!!existing),
                    modifiedCount: Number(!!existing) } };
            },
            get: async request => ({
                result: structuredClone(lists.filter(item => item.tenant === request.query.tenant
                    && item.ownerId === request.query.ownerId
                    && (!request.query.code || item.code === request.query.code)
                    && (!request.query.status || item.status === request.query.status)))
            })
        },
        DefaultShoppingListEntryService: {
            save: async request => {
                let existing = entries.find(item => item.code === request.model.code);
                assert.equal(request.options.insertOnly, true);
                if (existing) throw new Error('Entry already exists');
                entries.push(Object.assign({}, request.model));
                return { code: 'SUC_SAVE_00000', result: Object.assign({}, request.model) };
            },
            update: async request => {
                assert.equal(request.options.upsert, false);
                const existing = entries.find(item => Object.entries(request.query).every(([key, value]) => item[key] === value));
                if (existing) Object.assign(existing, request.model);
                return { code: 'SUC_UPD_00000', result: {
                    acknowledged: true, matchedCount: Number(!!existing), modifiedCount: Number(!!existing)
                } };
            },
            get: async request => {
                const matches = entries.filter(item => Object.entries(request.query).every(([key, value]) => item[key] === value));
                const { pageSize, pageNumber } = request.searchOptions, offset = (pageNumber - 1) * pageSize;
                return { code: 'SUC_FIND_00000', count: matches.length, result: matches.slice(offset, offset + pageSize) };
            }
        }
    };
    global.FACADE = { DefaultShoppingListCustomerFacade: facade };
}

test.beforeEach(installGlobals);

test('Shopping list routes expose secured wishlist, compare, and save-for-later ownership APIs', () => {
    assert.equal(routers.shoppingList.customer.read.key, '/lists/:listType');
    assert.equal(routers.shoppingList.customer.addEntry.method, 'POST');
    assert.equal(routers.shoppingList.customer.removeEntry.method, 'DELETE');
    assert.equal(routers.shoppingList.customer.clear.key, '/lists/:listType/entries');
    assert.equal(routers.shoppingList.customer.addEntry.permission, 'commerce.shoppingList.own');
});

test('Shopping list API creates customer-owned wishlist entries idempotently', async () => {
    const authData = { tenant: 'default', tokenType: 'access', principalType: 'customer', principalId: 'customer-1' };
    let added = await controller.addEntry({ authData, httpRequest: { params: { listType: 'wishlist' }, body: { storeCode: 'storeOne', productCode: 'agoraLinenWrapDress', variantCode: 'agoraLinenWrapDressNaturalS' } } });
    assert.equal(added.data.list.ownerId, 'customer-1');
    assert.equal(added.data.list.listType, 'WISHLIST');
    assert.equal(added.data.entries.length, 1);
    assert.equal(added.data.entries[0].productCode, 'agoraLinenWrapDress');

    await controller.addEntry({ authData, httpRequest: { params: { listType: 'wishlist' }, body: { storeCode: 'storeOne', productCode: 'agoraLinenWrapDress', variantCode: 'agoraLinenWrapDressNaturalS' } } });
    let read = await controller.read({ authData, httpRequest: { params: { listType: 'wishlist' }, query: { storeCode: 'storeOne' } } });
    assert.equal(read.data.entries.length, 1);
});

test('Customer compare API enforces configured item bound', async () => {
    const authData = { tenant: 'default', tokenType: 'access', principalType: 'customer', principalId: 'customer-1' };
    for (const productCode of ['p1', 'p2', 'p3', 'p4']) {
        await controller.addEntry({ authData, httpRequest: { params: { listType: 'compare' }, body: { storeCode: 'storeOne', productCode } } });
    }
    await assert.rejects(
        () => controller.addEntry({ authData, httpRequest: { params: { listType: 'compare' }, body: { storeCode: 'storeOne', productCode: 'p5' } } }),
        /Shopping list item limit exceeded/
    );
});

test('Shopping list API creates save-for-later entries under the same commerce capability', async () => {
    const authData = { tenant: 'default', tokenType: 'access', principalType: 'customer', principalId: 'customer-1' };
    const added = await controller.addEntry({ authData, httpRequest: { params: { listType: 'save_for_later' }, body: { storeCode: 'storeOne', productCode: 'agoraLeatherTote' } } });
    assert.equal(added.data.list.listType, 'SAVE_FOR_LATER');
    assert.equal(added.data.entries.length, 1);
});

test('Shopping list API scopes read and remove to authenticated owner', async () => {
    const customerOne = { tenant: 'default', tokenType: 'access', principalType: 'customer', principalId: 'customer-1' };
    const customerTwo = { tenant: 'default', tokenType: 'access', principalType: 'customer', principalId: 'customer-2' };
    let added = await controller.addEntry({ authData: customerOne, httpRequest: { params: { listType: 'wishlist' }, body: { storeCode: 'storeOne', productCode: 'agoraLeatherTote' } } });
    let entryCode = added.data.entries[0].code;

    let otherRead = await controller.read({ authData: customerTwo, httpRequest: { params: { listType: 'wishlist' }, query: { storeCode: 'storeOne' } } });
    assert.equal(otherRead.data.entries.length, 0);

    let removed = await controller.removeEntry({ authData: customerOne, httpRequest: { params: { listType: 'wishlist', entryCode }, query: { storeCode: 'storeOne' } } });
    assert.equal(removed.data.entries.length, 0);
});

test('Shopping list API rejects unauthenticated ownership context and unsupported list type', async () => {
    await assert.rejects(() => controller.read({ httpRequest: { params: { listType: 'wishlist' }, query: { storeCode: 'storeOne' } } }), /Authenticated tenant and customer are required/);
    await assert.rejects(() => controller.read({ authData: { tenant: 'default', tokenType: 'access', principalType: 'customer', principalId: 'customer-1' }, httpRequest: { params: { listType: 'recentlyViewed' }, query: { storeCode: 'storeOne' } } }), /Unsupported shopping list type/);
});

test('Shopping List keeps payload, query and request store contexts on the same existing ID format', async () => {
    const authData = { tenant: 'default', tokenType: 'access', principalType: 'customer', principalId: 'customer-1' };
    for (const storeCode of ['duStore', 'independentStore']) {
        const added = await controller.addEntry({ authData, httpRequest: { params: { listType: 'wishlist' }, body: { storeCode, productCode: 'productOne' } } });
        assert.equal(added.data.list.code, ['shoppingList', 'default', 'customer-1', 'WISHLIST', storeCode].join(':'));
        const fromContext = await controller.read({ authData, storeCode, httpRequest: { params: { listType: 'wishlist' } } });
        const fromQuery = await controller.read({ authData, httpRequest: { params: { listType: 'wishlist' }, query: { storeCode } } });
        assert.equal(fromContext.data.list.code, added.data.list.code);
        assert.equal(fromQuery.data.list.code, added.data.list.code);
        assert.equal(fromQuery.data.entries.length, 1);
    }
    assert.equal(lists.length, 2);
    assert.notEqual(lists[0].code, lists[1].code);
});

test('Shopping List rejects missing malformed or contradictory store context instead of reading policy defaults', async () => {
    assert.equal(properties.shoppingList.customerApi.defaultStoreCode, undefined);
    global.CONFIG = { get: key => key === 'shoppingList' ? { customerApi: { defaultStoreCode: 'legacyStore' } } : undefined };
    const authData = { tenant: 'default', tokenType: 'access', principalType: 'customer', principalId: 'customer-1' };
    for (const storeCode of [undefined, null, '', ' ', 'storeOne ', 1, {}, []]) {
        await assert.rejects(() => controller.read({ authData, httpRequest: { params: { listType: 'wishlist' }, query: { storeCode } } }), /Store code/);
    }
    await assert.rejects(() => controller.addEntry({ authData, storeCode: 'duStore', httpRequest: { params: { listType: 'wishlist' }, body: { productCode: 'p1', storeCode: 'otherStore' } } }), /Store context does not match/);
    await assert.rejects(() => controller.addEntry({ authData, httpRequest: { params: { listType: 'wishlist' }, query: { storeCode: 'duStore' }, body: { productCode: 'p1', storeCode: 'otherStore' } } }), /Store context does not match/);
    assert.equal(lists.length, 0);
    assert.equal(entries.length, 0);
});

test('Shopping List preserves persisted records and rejects a legacy ID whose store context disagrees', async () => {
    const authData = { tenant: 'default', tokenType: 'access', principalType: 'customer', principalId: 'customer-1' };
    const request = { authData, httpRequest: { params: { listType: 'wishlist' }, query: { storeCode: 'duStore' } } };
    const original = (await controller.read(request)).data.list;
    original.revision = 6;
    Object.assign(lists[0], original);
    const snapshot = JSON.stringify(lists);
    assert.equal((await controller.read(request)).data.list.revision, 6);
    assert.equal(JSON.stringify(lists), snapshot);
    const fromOtherTenant = await controller.read({ authData: { tenant: 'otherTenant', tokenType: 'access', principalType: 'customer', principalId: 'customer-1' }, httpRequest: { params: { listType: 'wishlist' }, query: { storeCode: 'duStore' } } });
    assert.notEqual(fromOtherTenant.data.list.code, original.code);
    lists[0].storeCode = 'otherStore';
    await assert.rejects(() => controller.read(request), /Store context does not match/);
    delete lists[0].storeCode;
    await assert.rejects(() => controller.read(request), /Store code is required/);
});

test('Shopping List uses the effective Store context owner instead of an imported fallback', async () => {
    const request = { authData: { tenant: 'default', tokenType: 'access', principalType: 'customer', principalId: 'customer-1' }, httpRequest: { params: { listType: 'wishlist' }, query: { storeCode: 'duStore' } } };
    global.SERVICE.DefaultStoreContextService = { ...storeContext, resolveStoreCode: () => { throw new Error('Project store policy rejected'); } };
    await assert.rejects(() => controller.read(request), /Project store policy rejected/);
    delete global.SERVICE.DefaultStoreContextService;
    await assert.rejects(() => controller.read(request), /Store context service is unavailable/);
    assert.equal(lists.length, 0);
});

test('each selected list type keeps its own owner limit and explicit empty admission', () => {
    const policy = { maximumCompareItems: 2, maximumSaveForLaterItems: 7, maximumWishlistItems: 11, supportedListTypes: [] };
    const owner = { ...service, policy: () => policy };
    assert.equal(owner.limit('COMPARE'), 2);
    assert.equal(owner.limit('SAVE_FOR_LATER'), 7);
    assert.equal(owner.limit('WISHLIST'), 11);
    assert.deepEqual([...owner.supportedTypes()], []);
    policy.maximumSaveForLaterItems = null;
    assert.throws(() => owner.limit('SAVE_FOR_LATER'), /item limit/);
});

test('schema additions are discovered only for both records and admission stays tenant-specific', async t => {
    const previous = { NODICS: global.NODICS, CONFIG: global.CONFIG };
    t.after(() => Object.assign(global, previous));
    const schemas = structuredClone(require('../src/schemas/schemas').shoppingList);
    schemas.shoppingList.definition.listType.enum.push('GIFT_IDEAS');
    global.NODICS = { getModule: () => ({ rawSchema: schemas }) };
    assert.equal(service.supportedTypes('general').has('GIFT_IDEAS'), false);
    schemas.shoppingListEntry.definition.listType.enum.push('GIFT_IDEAS');
    assert.equal(service.supportedTypes('general').has('GIFT_IDEAS'), true);
    global.CONFIG = { get: (key, tenant) => key === 'shoppingList' && tenant === 'dedicated' ?
        { customerApi: { supportedListTypes: ['COMPARE'], defaultLocale: 'fr', maximumCompareItems: 1 } } : previous.CONFIG.get(key) };
    assert.throws(() => service.normalizeType('wishlist', 'dedicated'), /Unsupported/);
    const request = { authData: { tenant: 'dedicated', tokenType: 'access', principalType: 'customer', principalId: 'one' }, httpRequest: { params: { listType: 'compare' },
        body: { storeCode: 'storeOne', productCode: 'first' } } };
    assert.equal((await controller.addEntry(request)).data.list.locale, 'fr');
    await assert.rejects(controller.addEntry({ ...request, httpRequest: { ...request.httpRequest, body: { ...request.httpRequest.body, productCode: 'second' } } }), /item limit/);
});


test('scoped entry removal and reactivation retain the original record, and replay leaves its revision intact', async () => {
    const request = { authData: { tenant: 'tenant', tokenType: 'access', principalType: 'customer', principalId: 'customer' }, listType: 'wishlist',
        storeCode: 'store', payload: { productCode: 'item' } };
    const created = await facade.addEntry(request);
    const pinned = facade.applyContext(request);
    assert.notEqual(pinned.authData, request.authData);
    assert.notEqual(pinned.payload, request.payload);
    const code = created.entries[0].code;
    assert.equal((await facade.addEntry(request)).entries[0].revision, 0);
    await facade.removeEntry({ ...request, entryCode: code });
    await facade.removeEntry({ ...request, entryCode: code });
    assert.equal(entries[0].revision, 1);
    assert.equal((await facade.addEntry(request)).entries[0].revision, 2);
    const foreign = { ...request, ownerId: 'other', authData: { ...request.authData, principalId: 'other' } };
    await facade.removeEntry({ ...foreign, entryCode: code });
    assert.equal(entries[0].status, 'ACTIVE');
    assert.equal(entries[0].revision, 2);
    for (const invalid of [{ tenant: undefined }, { tokenType: 'service' }, { principalType: 'service' }])
        await assert.rejects(facade.removeEntry({ ...request, tenant: 'tenant', authData: { ...request.authData, ...invalid }, entryCode: code }), /Authenticated/);
    await assert.rejects(facade.removeEntry({ ...request, authData: {}, entryCode: code }), /Authenticated/);
    await assert.rejects(facade.removeEntry({ ...request, tenant: 'elsewhere', entryCode: code }), /Authenticated/);
});

test('owner write refusal or mismatching returned data cannot be reported as a successful list change', async () => {
    const request = { authData: { tenant: 'tenant', tokenType: 'access', principalType: 'customer', principalId: 'customer' }, listType: 'wishlist',
        storeCode: 'store', payload: { productCode: 'item' } };
    const { entries: [entry] } = await facade.addEntry(request);
    const store = SERVICE.DefaultShoppingListEntryService;
    store.update = async () => ({ code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: 1, modifiedCount: 1 } });
    await assert.rejects(facade.removeEntry({ ...request, entryCode: entry.code }), /unconfirmed/);
    store.save = async ({ model }) => ({ failed: true, code: 'SUC_SAVE_00000', result: model });
    await assert.rejects(facade.addEntry({ ...request, payload: { productCode: 'another' } }), /unconfirmed/);
});

test('two independent additions cannot both consume the last place, including retries after an interrupted entry save', async () => {
    const request = { authData: { tenant: 'tenant', principalId: 'customer', tokenType: 'access', principalType: 'customer' },
        listType: 'compare', storeCode: 'store', payload: {} };
    const add = productCode => facade.addEntry({ ...request, payload: { productCode } });
    const firstReads = await Promise.all([facade.read({ ...request }), facade.read({ ...request })]);
    assert.equal(firstReads[0].list.code, firstReads[1].list.code);
    assert.equal(lists.length, 1);
    for (const code of ['one','two','three']) await add(code);
    const entryOwner = SERVICE.DefaultShoppingListEntryService, save = entryOwner.save;
    entryOwner.save = async () => { throw new Error('interrupted'); };
    await assert.rejects(add('four'), /interrupted/);
    assert.equal(entries.length, 3);
    assert.equal(Object.hasOwn((await facade.read({ ...request })).list, 'pendingAddition'), false);
    entryOwner.save = save;
    const results = await Promise.allSettled([add('five'), add('four')]);
    assert.equal(results[0].status, 'rejected');
    assert.equal(results[1].status, 'fulfilled');
    assert.deepEqual(entries.map(entry => entry.productCode).sort(), ['four','one','three','two']);
    await facade.removeEntry({ ...request, entryCode: entries[0].code });
    const concurrent = await Promise.allSettled([add('five'), add('six')]);
    assert.equal(concurrent.filter(result => result.status === 'fulfilled').length, 1);
    assert.equal((await facade.read({ ...request })).entries.length, 4);
});

test('real owner persistence retains scoped shopping entries and revisions across reconnect and repeated removal', {
    skip: !process.env.NODICS_COMMERCE_NATIVE_MONGO_URI,
}, async t => {
    const native = require('../../promotion/test/helpers/nativePersistenceFixture');
    const f = await native.create(t, 'shoppingList');
    UTILS.readScopedGeneratedRows = require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils').readScopedGeneratedRows;
    SERVICE.DefaultShoppingListOperationService = service;
    SERVICE.DefaultStoreContextService = storeContext;
    const input = { authData: { tenant: f.tenant, tokenType: 'access', principalType: 'customer', principalId: 'fixture_customer' }, listType: 'wishlist',
        storeCode: 'fixtureStore', payload: { productCode: 'fixtureItem' } };
    const first = await facade.addEntry(input), code = first.entries[0].code;
    await f.reconnect();
    const other = { ...input, ownerId: 'other', authData: { tenant: f.tenant, tokenType: 'access', principalType: 'customer', principalId: 'other' } };
    await facade.removeEntry({ ...other, entryCode: code });
    assert.equal((await facade.addEntry(input)).entries[0].revision, 0);
    await facade.removeEntry({ ...input, entryCode: code });
    await facade.removeEntry({ ...input, entryCode: code });
    assert.equal((await facade.addEntry(input)).entries[0].revision, 2);
    assert.equal((await facade.read(other)).entries.length, 0);
    assert.equal(await f.models.shoppingListEntry.countDocuments({ code }), 1);
    const compare = productCode => facade.addEntry({ ...input, listType: 'compare', payload: { productCode } });
    for (const sku of ['a','b','c']) await compare(sku);
    const contenders = await Promise.allSettled([compare('d'), compare('e')]);
    assert.equal(contenders.filter(result => result.status === 'fulfilled').length, 1);
    await f.reconnect();
    assert.equal((await facade.read({ ...input, listType: 'compare' })).entries.length, 4);
    const retained = await facade.read({ ...input, listType: 'compare' });
    await facade.removeEntry({ ...input, listType: 'compare', entryCode: retained.entries[0].code });
    const realSave = t.mock.method(SERVICE.DefaultShoppingListEntryService, 'save', async () => { throw new Error('fixture interruption'); });
    await assert.rejects(compare('resume'), /fixture interruption/);
    realSave.mock.restore();
    await f.reconnect();
    const replay = await compare('resume');
    assert.equal(replay.entries.filter(entry => entry.productCode === 'resume').length, 1);
    assert.equal(replay.entries.length, 4);
    assert.equal(Object.hasOwn(replay.list, 'pendingAddition'), false);
});
