/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module system/test/runtimeConfigurationPropagation
 * @description Verifies read-only acknowledgements, missed and reordered refreshes, revocation and restart.
 * @layer test
 * @owner system
 * @override Keep the generated tenant record authoritative and hold non-refreshable fields until startup.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const definition = require('../src/service/config/defaultRuntimeConfigurationSchemaService');

function fixture(t) {
    const saved = { SERVICE: global.SERVICE, NODICS: global.NODICS, CONFIG: global.CONFIG, CLASSES: global.CLASSES };
    t.after(() => Object.assign(global, saved));
    const tenant = 'one', schemaCode = 'feature', scope = { level: 'tenant', code: tenant };
    const schema = { ownerModule: 'owner', fields: [{ code: 'flag', path: ['feature', 'flag'], type: 'boolean' }] };
    const data = { tenant, code: 'one:tenant:one:feature', scope, ownerModule: 'owner', schemaCode,
        active: true, revision: 'r1', fields: { flag: { sensitive: false, value: true } } };
    const writes = [];
    global.NODICS = { getActiveTenants: () => [tenant] };
    global.CONFIG = { get: key => key === 'runtimeConfigurationSchemas' ? { feature: schema } : undefined,
        changeTenantProperties: (patch, target) => { assert.equal(target, tenant); writes.push(patch); } };
    global.CLASSES = { NodicsError: class extends Error {} };
    const store = { get: async request => {
        assert.equal(request.options.skipItemCache, true);
        assert.equal(request.tenant, tenant);
        return { code: 'SUC_FIND_00000', result: [structuredClone(data)] };
    } };
    global.SERVICE = { DefaultRuntimeConfigurationValueService: store };
    const node = { ...definition };
    const event = { tenant, event: { data: { code: data.code, revision: 'old', values: { flag: false } } } };
    const check = () => node.schemaAcknowledgements({ tenant });
    const reconcile = () => node.reconcileNode(async tenant => ({ tenant }));
    return { node, store, data, event, schema, check, writes, reconcile };
}

test('a read-only inspection never repairs, repeated notifications use the current stored revision once', async t => {
    const { node, data, event, check, writes, reconcile } = fixture(t);
    assert.equal((await check())[0].state, 'NOT_APPLIED');
    assert.equal(writes.length, 0);
    await Promise.all([node.reloadRuntimeConfigurationRecord(event), node.reloadRuntimeConfigurationRecord(event), reconcile()]);
    assert.equal(writes.length, 1);
    assert.equal(writes[0].runtimeConfiguration.feature.flag.value, true);
    const first = await reconcile();
    data.revision = 'r2';
    data.fields.flag.value = false;
    assert.equal((await check())[0].state, 'STALE');
    const second = await reconcile();
    assert.notEqual(second.expected, first.expected);
    assert.equal(second.expected, second.applied);
    assert.equal(writes.length, 2);
    data.active = false;
    assert.equal((await reconcile()).state, 'STALE');
    assert.equal(writes.length, 2);
});

test('a required restart withholds the acknowledgement until startup applies the exact row', async t => {
    const { node, data, event, schema, check, writes, reconcile } = fixture(t);
    schema.fields[0].restartRequired = true;
    await node.reloadRuntimeConfigurationRecord(event);
    const pending = await reconcile();
    assert.equal(pending.state, 'RESTART_REQUIRED');
    assert.notEqual(pending.expected, pending.applied);
    assert.equal(writes.length, 0);
    await node.restorePersistedConfiguration();
    assert.equal((await reconcile()).state, 'CURRENT');
    assert.equal((await check())[0].appliedRevision, data.revision);
    assert.equal(writes.length, 1);
});

test('failed reads, rejected admissions and interrupted application cannot advance the watermark', async t => {
    const { node, data, store, check, writes, reconcile } = fixture(t);
    assert.equal((await node.reconcileNode(async () => ({ tenant: 'other' }))).state, 'UNAVAILABLE');
    const get = store.get;
    store.get = async () => ({ code: 'SUC_FIND_00000', result: [data], total: 2 });
    assert.equal((await reconcile()).state, 'UNAVAILABLE');
    store.get = get;
    const change = CONFIG.changeTenantProperties;
    CONFIG.changeTenantProperties = () => { throw Error('private'); };
    assert.deepEqual(await reconcile(), { state: 'UNAVAILABLE' });
    assert.equal((await check())[0].appliedRevision, null);
    CONFIG.changeTenantProperties = change;
    assert.equal((await reconcile()).state, 'CURRENT');
    assert.equal(writes.length, 1);
});

test('a grant withdrawn during the read prevents application, and an overlapping successor needs a fresh receipt', async t => {
    const { node, store, writes, data, reconcile } = fixture(t);
    let checks = 0;
    const denied = await node.reconcileNode(async tenant => ++checks === 1 ? { tenant } : undefined);
    assert.equal(denied.state, 'UNAVAILABLE');
    assert.equal(writes.length, 0);
    const get = store.get;
    store.get = async request => {
        const response = await get(request);
        data.revision = 'r2';
        return response;
    };
    assert.deepEqual(await reconcile(), { state: 'UNAVAILABLE' });
    assert.equal((await reconcile()).state, 'CURRENT');
    assert.equal(writes.length, 2);
});
