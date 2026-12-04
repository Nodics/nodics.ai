/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module search/test/searchSchemaLoaderBindingContract
 * @description Verifies receiver-bound schema loading and disabled-provider diagnostics without provider operations.
 * @layer test
 * @owner search
 * @override Exercise project-specific behavior in the contributing module’s tests and retain the search owner checks.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const implementation = require('../src/service/schema/defaultSearchSchemaHandlerService');
const getInitializer = require('../../../nDatabase/database/src/service/procs/get/defaultModelsGetInitializerService');

test('module schema loading keeps the receiver and disabled-engine branch logs safely', () => {
    const schema = { search: { enabled: true }, definition: {} };
    global.NODICS = {
        getModule: () => ({ rawSchema: { example: schema } }),
        getModules: () => ({ exampleModule: {} })
    };
    global.CLASSES = { SearchError: Error };
    global.SERVICE = {
        DefaultSearchConfigurationService: { getTenantSearchEngine: () => ({ getOptions: () => ({ enabled: false }) }) }
    };
    const calls = [], errors = [];
    const owner = { ...implementation, LOG: { debug() {}, error: (message) => errors.push(message) } };
    owner.prepareFromSchema = function (...args) {
        assert.equal(this, owner);
        calls.push(args);
        return implementation.prepareFromSchema.apply(this, args);
    };
    owner.loadSearchSchemaFromSchema(['default']);
    assert.deepEqual(calls, [['exampleModule', 'example', 'default']]);
    assert.deepEqual(errors, []);
    SERVICE.DefaultSearchConfigurationService.getTenantSearchEngine = () => ({ getOptions: () => ({ enabled: true }) });
    owner.loadSearchSchemaFromSchema(['default']);
    assert.equal(errors.length, 1);
    assert.match(errors[0], /Invalid connection handler/);
});

/** Compose the actual database get envelope with a disposable index model and provider. */
function persistedFixture(t, read) {
    const prior = { CLASSES: global.CLASSES, NODICS: global.NODICS, SERVICE: global.SERVICE, UTILS: global.UTILS };
    t.after(() => Object.assign(global, prior));
    const loaded = [];
    const LOG = { debug() {}, warn() {} };
    global.CLASSES = { SearchError: class extends Error {
        constructor(code, message) { super(message); this.code = code; }
    } };
    global.NODICS = { isModuleActive: name => name !== 'inactive' };
    global.UTILS = { isBlank: value => Object.keys(value).length === 0 };
    global.SERVICE = {
        DefaultIndexService: {
            get: request => new Promise((resolve, reject) => {
                const schemaModel = { getItems: () => read(request) };
                getInitializer.executeQuery.call({ ...getInitializer, LOG }, { ...request, schemaModel }, {}, {
                    nextSuccess: (_request, response) => resolve(response.success),
                    error: (_request, _response, error) => reject(error)
                });
            })
        },
        provider: { loadSearchSchemaFromDatabase: (moduleName, tenant, row, target, typeName) => ({
            ...target, ...row, moduleName, tenant, typeName
        }) },
        DefaultSearchConfigurationService: {
            getTenantSearchEngine: moduleName => ({
                getOptions: () => ({ enabled: moduleName !== 'disabled', schemaHandler: 'provider' })
            }),
            getTenantRawSearchSchema: (_module, _tenant, typeName) => ({ staticType: typeName }),
            addTenantRawSearchSchema: (_module, _tenant, definition) => loaded.push(definition)
        },
    };
    return { owner: { ...implementation, LOG }, loaded };
}

test('persisted preparation accepts actual get envelopes, all pages and all selected tenants', async t => {
    let startSecondTenant;
    let finishSecondTenant;
    const started = new Promise(resolve => { startSecondTenant = resolve; });
    const second = new Promise(resolve => { finishSecondTenant = resolve; });
    const pages = [];
    const { owner, loaded } = persistedFixture(t, request => {
        assert.equal(request.options.skipItemCache, true);
        pages.push([request.tenant, request.searchOptions.pageNumber]);
        if (request.tenant === 'tenant-b') {
            startSecondTenant();
            return second;
        }
        const result = request.searchOptions.pageNumber === 1
            ? [{ indexName: 'catalogue', typeName: 'product', moduleName: 'product' },
                { indexName: 'ignored', moduleName: 'inactive' }]
            : [{ indexName: 'disabled', moduleName: 'disabled' }];
        return { count: 3, result };
    });
    await assert.rejects(owner.readPersistedIndexDefinitions({ get: async () => ({
        code: 'SUC_FIND_00000', failed: true, result: [] }) }, 'tenant-a'), /Invalid persisted index response/);
    await assert.rejects(owner.readPersistedIndexDefinitions({ get: async () => ({
        code: 'SUC_FIND_00000', count: 0, total: 4, result: [] }) }, 'tenant-a'), /Conflicting persisted index counts/);
    for (const row of [{code:'same'}, {code:'wrong', tenant:'tenant-b'}]) {
        await assert.rejects(owner.readPersistedIndexDefinitions({ get: async () => ({
            code:'SUC_FIND_00000', result:[row]
        }) }, 'tenant-a'), /Repeated|different tenant/);
    }
    const withoutCount = await owner.readPersistedIndexDefinitions({
        get: async ({searchOptions}) => ({code: 'SUC_FIND_00000', result: searchOptions.pageNumber < 3 ? [{code: String(searchOptions.pageNumber)}] : []})
    }, 'tenant-a');
    assert.deepEqual(withoutCount.map(row => row.code), ['1', '2']);
    await owner.loadSearchSchemaFromDatabase([]);
    assert.deepEqual(pages, []);
    const pending = owner.loadSearchSchemaFromDatabase(['tenant-a', 'tenant-b']);
    await started;
    assert.deepEqual(loaded, []);
    finishSecondTenant({ count: 1, result: [{ indexName: 'retained', moduleNane: 'catalogue' }] });
    assert.equal(await pending, true);
    assert.deepEqual(pages, [['tenant-a', 1], ['tenant-a', 2], ['tenant-b', 1]]);
    assert.deepEqual(loaded.map(row => [row.tenant, row.moduleName, row.typeName, row.staticType]), [
        ['tenant-a', 'product', 'product', 'product'],
        ['tenant-b', 'catalogue', 'retained', 'retained']
    ]);
});

test('persisted preparation refuses conflicts, failed tenants and missing required provider hooks before registration', async t => {
    let issue;
    const { owner, loaded } = persistedFixture(t, request => {
        if (request.tenant === 'tenant-b' && issue === 'provider-failed') throw new Error('provider failed');
        const moduleNane = request.tenant === 'tenant-b' && issue === 'conflict' ? 'different' : undefined;
        return { count: 1, result: [{ moduleName: 'product', moduleNane, indexName: 'catalogue' }] };
    });
    issue = 'provider-failed';
    await assert.rejects(owner.loadSearchSchemaFromDatabase(['tenant-a', 'tenant-b']), /provider failed/);
    issue = 'conflict';
    await assert.rejects(owner.loadSearchSchemaFromDatabase(['tenant-a', 'tenant-b']), /Invalid persisted index module owner/);
    delete SERVICE.provider.loadSearchSchemaFromDatabase;
    await assert.rejects(owner.loadSearchSchemaFromDatabase(['tenant-a']), /cannot load persisted indexes/);
    assert.deepEqual(loaded, []);
});
