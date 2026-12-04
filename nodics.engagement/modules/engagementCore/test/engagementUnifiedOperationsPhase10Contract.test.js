/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module engagementCore/test/engagementUnifiedOperationsPhase10Contract.test
 * @description Exercises operational projections, rebuilds and previews for Engagement batches and exports.
 * @layer test
 * @owner engagementCore
 * @override Extend the engagementCore test fixtures and expectations when this owner contract changes.
 */
const assert = require('assert');
const schemas = require('../src/schemas/schemas').engagementCore;
const policy = require('../config/properties').engagementCore.unifiedOperations;
const service = require('../src/service/defaultEngagementUnifiedOperationsService');
['engagementUnifiedQueueItem', 'engagementDashboardSnapshot', 'engagementRepairCase', 'engagementExportEvidence'].forEach(name => { assert(schemas[name]); assert.strictEqual(schemas[name].router.enabled, false); });
const source = { tenant: 't1', code: 'f1', revision: 2, status: 'IN_PROGRESS', queueCode: 'support', priority: 'HIGH', dueAt: new Date('2026-08-09T00:00:00Z'), correlationId: 'corr' };
const item = service.project('FEEDBACK', source, { summary: { type: 'COMPLAINT' }, now: new Date('2026-08-10T00:00:00Z') });
assert(item.sourceHash);
assert.strictEqual(item.summary.type, 'COMPLAINT');
assert.strictEqual(service.rebuild([source], [item], value => service.project('FEEDBACK', value, { summary: { type: 'COMPLAINT' }, now: item.projectedAt })).drift.length, 0);
assert.strictEqual(service.rebuild([Object.assign({}, source, { status: 'RESOLVED' })], [item], value => service.project('FEEDBACK', value)).drift.length, 1);
const batch = service.batchPreview([item], { action: 'ASSIGN', reason: 'SLA balancing' }, policy);
assert.strictEqual(batch.directMutation, false);
assert.strictEqual(batch.commands[0].domainType, 'FEEDBACK');
assert.throws(() => service.batchPreview([item], { action: 'ASSIGN' }, policy));
const dashboard = service.dashboard('t1', 'operations', [item], { now: new Date('2026-08-10T00:00:00Z') });
assert.strictEqual(dashboard.metrics.overdue, 1);
const exported = service.exportPreview('t1', [item], { purpose: 'SLA audit', actorId: 'auditor', fields: ['domainType', 'status', 'summary'] }, policy);
assert.deepStrictEqual(exported.fields, ['domainType', 'status']);
assert.strictEqual(exported.status, 'PREVIEWED');
const repair = service.repair(item, { repairType: 'REBUILD_PROJECTION', reason: 'hash drift', actorId: 'operator' });
assert.strictEqual(repair.status, 'PREVIEWED');
require('node:test')('queue selection applies the owner page limit and explicit operations denial', async () => {
    const operation = require('../src/service/defaultEngagementOperationService');
    const previous = { SERVICE: global.SERVICE, CONFIG: global.CONFIG };
    const configuration = { resilience: { maximumPageSize: 3 }, unifiedOperations: { enabled: true } };
    const request = { tenant: 'tenant-a', authData: { principalId: 'operator' }, query: { limit: 10 } };
    let calls = 0;
    try {
        global.CONFIG = { get: (name, tenant) => { assert.strictEqual(tenant, request.tenant); assert.strictEqual(name, 'engagementCore'); return configuration; } };
        global.SERVICE = {
            DefaultEngagementResilienceService: require('../src/service/defaultEngagementResilienceService'),
            DefaultEngagementUnifiedQueueItemService: { get: async input => {
                calls++;
                assert.strictEqual(input.authData, request.authData);
                assert.deepStrictEqual(input.query, { tenant: request.tenant });
                assert.deepStrictEqual(input.searchOptions, { pageSize: 3, pageNumber: 1 });
                return { result: [{ tenant: request.tenant, code: 'queue-item' }] };
            } }
        };
        assert.deepStrictEqual(await operation.listQueue(request), [{ tenant: request.tenant, code: 'queue-item' }]);
        await assert.rejects(operation.listQueue({ ...request, authData: { tenant: 'another' } }), /tenant/);
        configuration.unifiedOperations.enabled = false;
        await assert.rejects(operation.listQueue(request), /disabled/);
        assert.strictEqual(calls, 1);
    } finally {
        for (const [key, value] of Object.entries(previous)) {
            if (value === undefined) delete global[key]; else global[key] = value;
        }
    }
});

require('node:test')('batch preview resolves exact selected codes across pages before any domain dispatch', async t => {
    const operation = require('../src/service/defaultEngagementOperationService');
    const prior = { SERVICE: global.SERVICE, CONFIG: global.CONFIG };
    t.after(() => { for (const [key, value] of Object.entries(prior)) {
        if (value === undefined) delete global[key]; else global[key] = value;
    } });
    const configuration = { resilience: { maximumPageSize: 2 }, unifiedOperations: { ...policy, maximumBatchSize: 3 } };
    const request = { tenant: 't', authData: { tenant: 't', principalId: 'operator' },
        payload: { itemCodes: ['c', 'a', 'd'], action: 'ASSIGN', reason: 'assigned queue' } };
    const rows = ['a','b','c','d'].map((code, i) => ({ tenant: 't', code, domainType: 'FEEDBACK', domainCode: code, sourceRevision: i }));
    let response = value => value;
    const queries = [];
    global.CONFIG = { get(name, tenant) { assert.strictEqual(name,'engagementCore'); assert.strictEqual(tenant,'t'); return configuration; } };
    global.SERVICE = { DefaultEngagementResilienceService: require('../src/service/defaultEngagementResilienceService'),
        DefaultEngagementUnifiedOperationsService: service,
        DefaultEngagementUnifiedQueueItemService: { async get(input) {
            queries.push(input); assert.strictEqual(input.tenant, 't'); assert.strictEqual(input.authData, request.authData);
            const selected = rows.filter(row => input.query.code.$in.includes(row.code));
            return response({ code: 'SUC_FIND_00000', count: selected.length, result: selected });
        } } };
    const preview = await operation.batchPreview(request);
    assert.strictEqual(preview.tenant, request.tenant);
    const api = '../../engagementApi/';
    const projection = require(api + 'src/service/defaultEngagementApiProjectionService');
    const facade = require(api + 'src/facade/defaultEngagementApiFacade');
    const apiPolicy = require(api + 'src/service/defaultEngagementApiPolicyService');
    const contract = require(api + 'config/properties').engagementApi;
    const gateway = require(api + 'src/service/defaultEngagementDomainGatewayService');
    global.SERVICE.DefaultEngagementOperationService = operation;
    const guarded = { ...facade, context: () => ({ configuration: contract, gateway, policy: apiPolicy, projection }) };
    const fromFacade = await guarded.previewEngagementBatch({ ...request, correlationId: 'operator-preview' });
    assert.deepStrictEqual(fromFacade.commands, preview.commands);
    assert.strictEqual(Object.hasOwn(fromFacade, 'tenant'), false);
    await assert.rejects(guarded.previewEngagementBatch({ ...request, tenant: 'other', correlationId: 'operator-preview' }));
    assert.deepStrictEqual(preview.commands.map(command => [command.domainCode, command.expectedRevision]), [['c',2],['a',0],['d',3]]);
    assert.deepStrictEqual(queries.slice(0, 2).map(input => [input.query.code.$in, input.searchOptions.pageSize]), [[['c','a'],2],[['d'],1]]);
    await assert.rejects(operation.batchPreview({ ...request, payload: { ...request.payload, itemCodes: ['a','missing'] } }), /incomplete/);
    for (const alter of [
        value => ({ ...value, result: [value.result[0],value.result[0]] }),
        value => ({ ...value, result: value.result.map(row => ({ ...row, tenant: 'other' })) }),
        value => ({ ...value, count: value.count + 1 }),
        value => ({ ...value, acknowledged: false }),
        value => ({ ...value, code: 'ERR_FIND_00003' })
    ]) {
        response = alter;
        await assert.rejects(operation.executeBatch(request), /selection is incomplete|read was not confirmed/);
    }
    const count = queries.length;
    await assert.rejects(operation.batchPreview({ ...request, payload: { ...request.payload, itemCodes: ['a','b','c','d'] } }), /exceeds policy/);
    assert.strictEqual(queries.length, count);
});
require('node:test')('export evidence and output use the same authorized projection rows', async t => {
    const operation = require('../src/service/defaultEngagementOperationService');
    const prior = global.SERVICE;
    t.after(() => { if (prior === undefined) delete global.SERVICE; else global.SERVICE = prior; });
    global.SERVICE = { DefaultEngagementUnifiedOperationsService: service,
        DefaultEngagementOperationsExecutionService: require('../src/service/defaultEngagementOperationsExecutionService') };
    let reads = 0;
    const selected = { ...operation, policy: () => policy, executionPorts: () => ({}),
        async listQueue() { reads++; return reads === 1 ? [{ domainCode: 'first' }, { domainCode: 'second' }] : [{ domainCode: 'changed' }]; } };
    const result = await selected.executeExport({ tenant: 't', authData: { tenant: 't', loginId: 'operator' }, idempotencyKey: 'export-1',
        payload: { purpose: 'supervisor review', fields: ['domainCode'], approved: true, approvedBy: 'untrusted', approvalReason: 'reviewed' } });
    assert.strictEqual(reads, 1);
    assert.strictEqual(result.approvedBy, 'operator');
    assert.strictEqual(result.requestedBy, 'operator');
    assert.strictEqual(result.recordCount, 2);
    assert.deepStrictEqual(result.rows, [{ domainCode: 'first' }, { domainCode: 'second' }]);
    assert.strictEqual(result.checksum, require('node:crypto').createHash('sha256').update(JSON.stringify(result.rows)).digest('hex'));
});

require('node:test')('operator approvals come from signed identity and every source queue row must match the original tenant', async t => {
    const operation = require('../src/service/defaultEngagementOperationService');
    const previous = { SERVICE: global.SERVICE, CONFIG: global.CONFIG };
    t.after(() => { for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete global[key]; else global[key] = value;
    } });
    const request = { tenant: 'a', authData: { tenant: 'a' }, payload: { approvedBy: 'payload', approved: true } };
    for (const name of ['executeBatch','executeExport','executeRepair']) {
        await assert.rejects(operation[name](request), /authenticated operator/);
        await assert.rejects(operation[name]({ ...request, authData: { tenant: 'other', loginId: 'operator' } }), /authenticated operator/);
    }
    global.CONFIG = { get: () => ({ unifiedOperations: policy, resilience: {} }) };
    global.SERVICE = { DefaultEngagementResilienceService: require('../src/service/defaultEngagementResilienceService'),
        DefaultEngagementUnifiedQueueItemService: { get: async () => ({ code: 'SUC_FIND_00000', result: [{ tenant: 'other', code: 'item' }] }) } };
    for (const name of ['listQueue','dashboard','exportPreview','executeExport']) {
        await assert.rejects(operation[name]({ ...request, authData: { tenant: 'a', loginId: 'operator' } }), /queue read was not confirmed/);
    }
});

require('node:test')('the selected repair item and direct requester match the routed item and signed operator', async t => {
    const operation = require('../src/service/defaultEngagementOperationService');
    const previous = global.SERVICE;
    t.after(() => { if (previous === undefined) delete global.SERVICE; else global.SERVICE = previous; });
    global.SERVICE = { DefaultEngagementUnifiedOperationsService: service };
    const request = { tenant: 'a', authData: { tenant: 'a', loginId: 'reviewer' }, itemCode: 'q1',
        payload: { requestedBy: 'body-requester', actorId: 'body-actor', approvedBy: 'body-approver' } };
    const command = operation.approvedCommand(request);
    assert.deepStrictEqual([command.requestedBy, command.actorId, command.approvedBy], ['reviewer','reviewer','reviewer']);
    let returned = { code: 'q1', tenant: 'a', domainType: 'FEEDBACK', domainCode: 'f1', sourceHash: 'reviewed' };
    const selected = { ...operation, async listQueue(input) {
        assert.deepStrictEqual(input.query, { code: request.itemCode, limit: 1 });
        return [returned];
    } };
    assert.strictEqual((await selected.repairPreview(request)).requestedBy, 'reviewer');
    returned = { ...returned, code: 'q2' };
    await assert.rejects(selected.repairPreview(request), /item not found/);
    await assert.rejects(selected.repairPreview({ ...request, itemCode: undefined }), /item not found/);
});
