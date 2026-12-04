/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module database/test/databaseLifecycleTenant @description Checks the database startup owner and effective tenant. @layer test @owner database
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('node:assert/strict');
const test = require('node:test');
const database = require('..');

function fixture(t) {
    const originals = { CONFIG: global.CONFIG, SERVICE: global.SERVICE, NODICS: global.NODICS };
    t.after(() => Object.assign(global, originals));
    const calls = [];
    const settings = { defaultTenant: 'example-tenant', defaultEnterprise: 'example-enterprise' };
    global.CONFIG = { get: key => settings[key] };
    let schema;
    global.NODICS = { addActiveEnterprise: (enterprise, tenant) => calls.push(['enterprise', enterprise, tenant]),
        addActiveTenant: tenant => calls.push(['tenant', tenant]) };
    global.SERVICE = {
        DefaultDatabaseConnectionHandlerService: { createDatabaseConnection: async () => calls.push('connect'),
            getRuntimeSchema: async () => { calls.push('runtime-schema'); return ['runtime']; },
            isInitRequired: async () => calls.push('install-required') },
        DefaultDatabaseConfigurationService: { setRawSchema: raw => { schema = raw; }, getRawSchema: () => schema },
        DefaultFilesLoaderService: { loadSchemaFiles: () => { calls.push('source-schema'); return ['source']; },
            mergeRuntimeSchemaFiles: (source, runtime) => source.concat(runtime) },
        DefaultDatabaseSchemaHandlerService: { buildDatabaseSchema: async merged => calls.push(['compile', ...merged]) },
        DefaultDatabaseModelHandlerService: { buildModelsForTenant: async tenant => calls.push(['models', tenant]),
            ensureGeneratedSchemaServices: async () => calls.push('generated-services') }
    };
    return { calls, settings, runtime: { ...database, LOG: { info() {} } } };
}

test('startup compiles and opens models for the configured tenant before installation checks', async t => {
    const f = fixture(t);
    assert.equal(await f.runtime.postInit(), true);
    assert.deepEqual(f.calls, ['connect', 'source-schema', 'runtime-schema', ['compile', 'source', 'runtime'],
        ['enterprise', 'example-enterprise', 'example-tenant'], ['tenant', 'example-tenant'],
        ['models', 'example-tenant'], 'generated-services', 'install-required']);
});

test('missing tenant or enterprise refuses before acquiring a database connection', async t => {
    for (const key of ['defaultTenant', 'defaultEnterprise']) {
        const f = fixture(t);
        f.settings[key] = '   ';
        await assert.rejects(f.runtime.postInit(), /configured default tenant and enterprise/);
        assert.deepEqual(f.calls, []);
    }
});

test('model refusal propagates and prevents startup-release execution', async t => {
    const f = fixture(t);
    const original = new Error('model denied');
    SERVICE.DefaultDatabaseModelHandlerService.buildModelsForTenant = async () => { throw original; };
    await assert.rejects(f.runtime.postInit(), error => error === original);
    assert.equal(f.calls.includes('install-required'), false);
    assert.equal(f.calls.includes('generated-services'), false);
});

test('model creation resolves the owner default only when the caller supplies no explicit tenant', async t => {
    const f = fixture(t);
    global.NODICS.getActiveModules = () => ['database'];
    const handler = require('../src/service/model/defaultDatabaseModelHandlerService');
    const selected = { ...handler, buildModelsForModules: async (tenant, modules) => [tenant, modules] };
    assert.deepEqual(await selected.buildModelsForTenant(), ['example-tenant', ['database']]);
    assert.deepEqual(await selected.buildModelsForTenant('dedicated'), ['dedicated', ['database']]);
    delete f.settings.defaultTenant;
    await assert.rejects(selected.buildModelsForTenant(), /tenant is required/);
});

test('an empty module has no models to prepare and a refused sibling channel publishes no partial model', async t => {
    const f = fixture(t);
    const previousUtils = global.UTILS;
    t.after(() => { global.UTILS = previousUtils; });
    const handler = { ...require('../src/service/model/defaultDatabaseModelHandlerService'), registerModelMiddleWare() {} };
    global.UTILS = { createModelName: () => 'ExampleModel' };
    const moduleObject = { rawSchema: { item: {model:true} }, models: { tenant: {} } };
    const dataBase = { master: {getOptions: () => ({modelHandler:'ExampleProvider'})}, test:{} };
    const options = {tntCode:'tenant',schemaName:'item',moduleObject,dataBase};
    SERVICE.ExampleProvider = {prepareDatabaseOptions: async () => {}, retrieveModel: async input => {
        if (input.channel === 'test') throw new Error('test channel declined');
        return {channel:input.channel};
    }};
    assert.equal(await handler.buildModels({...options,schemas:[]}),true);
    await assert.rejects(handler.buildModel(options), /test channel declined/);
    assert.deepEqual(moduleObject.models.tenant,{});
    SERVICE.ExampleProvider.retrieveModel = async input => ({channel:input.channel});
    await handler.buildModel(options);
    for (const channel of ['master','test']) assert.equal(moduleObject.models.tenant[channel].ExampleModel.channel, channel);
});
