/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module loyalty/test/loyaltySampleLifecycleImport
 * @description Verifies exact owner Sample import, replay, partial recovery and generated write refusal.
 * @layer test
 * @owner nodics.loyalty
 * @override Keep evidence tenant-bound and deterministic without external writes.
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const merge = require('lodash/merge');
const foundation = '../../nodics.foundation/modules/';
const modelImport = require(foundation + 'nData/nImport/import/src/service/process/model/defaultModelImportProcessService');
const imports = require(foundation + 'nData/nImport/import/src/pipelines/pipelines');
const saveInitializer = require(foundation + 'nDatabase/database/src/service/procs/save/defaultModelSaveInitializerService');
const modules = ['loyaltyLedger', 'loyaltyReservation', 'loyaltyRedemption', 'loyaltyWallet'];

function fixture() {
    const services = {}, pipeline = merge({}, imports);
    const owners = {}, stores = new Map(), state = { saves: 0, deny: false, unique: true };
    const read = module => require('../modules/' + module + '/src/service/defaultLoyaltyLifecycleImportService');
    for (const name of modules) {
        merge(services, read(name));
        merge(pipeline, require('../modules/' + name + '/src/pipelines/pipelines'));
        owners[name] = { name, rawSchema: require('../modules/' + name + '/src/schemas/schemas')[name] };
        assert.deepEqual(Object.keys(read(name).lifecycleSamples), [name]);
        assert.equal(typeof read(name).reconcile, 'function');
    }
    const graph = pipeline.processModelImportPipeline.nodes;
    assert.equal(graph.enforceImportAccessPolicies.success, 'populateSchemaDependancies');
    assert.equal(graph.populateSearchDependancies.success, 'reconcileLoyaltySample');
    assert.equal(graph.reconcileLoyaltySample.success, 'insertModel');
    assert.equal(Object.keys(graph).filter(k => graph[k].handler === 'DefaultLoyaltyLifecycleImportService.reconcile').length, 1);
    const groups = ['approvedGroup'];
    global._ = require('lodash');
    global.CONFIG = { get: key => key === 'accessPoints' ? { writeAccessPoint: 10 } : undefined };
    global.CLASSES = { DataImportError: class extends Error {}, NodicsError: class extends Error {} };
    global.UTILS = { ...require(foundation + 'nDatabase/database/src/utils/utils'), createModelName: s => s };
    global.NODICS = { getModule: name => owners[name], isModuleActive: name => !!owners[name] };
    const store = req => {
        const added = [];
        return {
            async get(r) {
                assert.equal(r.tenant, req.tenant);
                assert.deepEqual(r.authData.userGroups, groups);
                assert.deepEqual(r.searchOptions, { pageNumber: 1, pageSize: 2 });
                const row = stores.get([r.tenant, req.header.options.schemaName, r.query.code].join('/'));
                const result = row ? [structuredClone(row)] : [];
                return { code: 'SUC_FIND_00000', count: state.partial ? 2 : result.length, result, ...state.findResponse };
            },
            async saveAll(r) {
                assert.equal(r.tenant, req.tenant);
                assert.deepEqual(r.authData.userGroups, groups);
                assert.equal(r.options.insertOnly, true);
                assert.deepEqual(r.query, { code: '$code' });
                if (state.deny) throw new Error('write denied');
                for (const model of r.models) {
                    const key = [r.tenant, req.header.options.schemaName, model.code].join('/');
                    if (state.compete) { stores.set(key, { ...model, _id: key, amount: '500.00' }); state.compete = false; }
                    if (stores.has(key)) throw new Error('concurrent receipt');
                    stores.set(key, { ...structuredClone(model), _id: key, created: new Date() });
                    state.saves++;
                    added.push(model);
                    if (state.interrupt) { state.interrupt = false; throw new Error('interrupted'); }
                }
                return { code: 'SUC_SAVE_00000', success: true, result: added };
            },
        };
    };
    const importer = Object.assign(Object.create(modelImport), {
        ensureLocalSchemaService: async req => store(req),
        requireRuntimeSchemaModel: (_m, _s, req) => ({ rawSchema: req.header.rawSchema }),
    });
    global.SERVICE = {
        DefaultModelImportProcessService: importer, DefaultLoyaltyLifecycleImportService: services,
        DefaultDatabaseModelHandlerService: { inspectIndexes: async () =>
            ({ versioned: false, indexes: [{ key: { code: 1 }, unique: state.unique }] }) },
        DefaultModelSaveInitializerService: { ...saveInitializer, LOG: { debug() {} } },
        DefaultSchemaAccessHandlerService: { getAccessPoint: () => state.deny ? 0 : 10 },
        DefaultRecordOwnershipPolicyService: { enforce: async () => {} },
        DefaultSchemaWriteAccessPolicyService: { enforceCreatePolicies: async () => { if (state.fieldDeny) throw Error('field denied'); } },
    };
    function request(module, prefix, tenant = 'dedicated') {
        const { definition, rows } = services.lifecycleSamples[module][prefix]();
        const opts = { ...definition.options, userGroups: groups, moduleName: module, owningModule: module };
        return { tenant, header: { options: opts, localSchemaAvailable: true,
            query: { ...definition.query }, rawSchema: owners[module].rawSchema[opts.schemaName] }, dataModel: structuredClone(Object.values(rows)) };
    }
    const call = req => new Promise((resolve, reject) => services.reconcile(req, {}, {
        nextSuccess: () => resolve('delegate'), stop: (_q, _r, rows) => resolve(rows),
        error: (_q, _r, error) => reject(error),
    }));
    return { services, stores, state, request, call };
}

test('all five owner selections create once, replay read-only and preserve tenant and generated authorization', async () => {
    const f = fixture();
    for (const [name, selections] of Object.entries(f.services.lifecycleSamples)) {
        for (const prefix of Object.keys(selections)) {
            const req = f.request(name, prefix), previous = f.state.saves;
            const created = await f.call(req);
            assert.equal(created.length, req.dataModel.length);
            assert.equal(f.state.saves, previous + created.length);
            assert.equal(req.header.options.insertOnly, undefined);
            assert.deepEqual(await f.call(req), created);
            assert.equal(f.state.saves, previous + created.length);
            f.state.deny = true;
            await assert.rejects(f.call(req));
            f.state.deny = false;
            f.state.fieldDeny = true;
            await assert.rejects(f.call(req), /field denied/);
            f.state.fieldDeny = false;
        }
    }
    const other = f.request('loyaltyLedger', 'loyaltyLedgerLifecycleData', 'second');
    assert.equal((await f.call(other)).length, 3);
    other.header.localSchemaAvailable = false;
    assert.equal(await f.call(other), 'delegate'); // nImport forwards to the actual owning receiver.
    other.header.localSchemaAvailable = true;
    other.header.options.dataFilePrefix = 'anotherDataSource';
    assert.equal(await f.call(other), 'delegate');
});

test('partial first use resumes only missing rows and preserves changed records and competing winners', async () => {
    const f = fixture(), req = f.request('loyaltyLedger', 'loyaltyLedgerLifecycleData');
    f.state.interrupt = true;
    await assert.rejects(f.call(req));
    assert.equal(f.state.saves, 1);
    assert.equal((await f.call(req)).length, 3);
    assert.equal(f.state.saves, 3);
    const row = [...f.stores.values()][0];
    row.active = false;
    await assert.rejects(f.call(req));
    assert.equal(row.active, false);
    assert.equal(f.state.saves, 3);
    const collision = f.request('loyaltyLedger', 'loyaltyLedgerLifecycleData', 'other');
    f.state.compete = true;
    await assert.rejects(f.call(collision));
    await assert.rejects(f.call(collision));
    assert.equal(f.state.saves, 3);
    assert.equal([...f.stores.values()].at(-1).amount, '500.00');
});

test('unproved source, partial query, unsupported uniqueness and malformed placement refuse without effects', async () => {
    const f = fixture(), input = () => f.request('loyaltyLedger', 'loyaltyLedgerLifecycleData');
    for (const alter of [r => { r.dataModel[0].amount = '999.00'; }, r => { r.dataModel.push(r.dataModel[0]); },
        r => { r.header.query = {}; }, r => { r.header.options.owningModule = 'loyaltyWallet'; },
        r => { r.header.options.enterpriseCode = 'other'; }, r => { r.header.options.operation = 'update'; },
        r => { r.header.rawSchema = {}; }]) {
        const req = input(); alter(req); await assert.rejects(f.call(req));
    }
    f.state.unique = false; await assert.rejects(f.call(input())); f.state.unique = true;
    f.state.partial = true; await assert.rejects(f.call(input()));
    assert.equal(f.state.saves, 0);
});

test('a failed, foreign or wrong-operation lookup cannot create or replay a posted Sample', async () => {
    const f = fixture(), req = f.request('loyaltyLedger', 'loyaltyLedgerLifecycleData', 'dedicated');
    for (const fields of [{ failed: true }, { acknowledged: false }, { code: 'SUC_SAVE_00000' }]) {
        f.state.findResponse = fields;
        await assert.rejects(f.call(req));
    }
    assert.equal(f.state.saves, 0);
    f.state.findResponse = undefined;
    const posted = await f.call(req), writes = f.state.saves;
    f.state.findResponse = { count: 1, result: [{ ...posted[0], tenant: 'another' }] };
    await assert.rejects(f.call(req));
    f.state.findResponse = { failed: true };
    await assert.rejects(f.call(req));
    assert.equal(f.state.saves, writes);
});

test('a downstream completion exception remains the original single delivery', async () => {
    const f = fixture();
    const marker = Error('downstream callback');
    const callbacks = [];
    const downstream = { nextSuccess() { callbacks.push('next'); throw marker; },
        stop() { callbacks.push('stop'); throw marker; }, error() { callbacks.push('error'); } };
    const req = f.request('loyaltyLedger', 'loyaltyLedgerLifecycleData');
    await assert.rejects(f.services.reconcile(req, {}, downstream), error => error === marker);
    req.header.localSchemaAvailable = false;
    await assert.rejects(f.services.reconcile(req, {}, downstream), error => error === marker);
    assert.deepEqual(callbacks, ['stop', 'next']);
});
