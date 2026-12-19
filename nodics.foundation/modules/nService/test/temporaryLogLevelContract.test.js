/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nService/test/temporaryLogLevelContract
 * @description Exercises the signed log controller through registered logger restoration and activation evidence.
 * @layer test
 * @owner nService
 * @override Keep the clock, configuration journal and registered loggers local to the fixture.
 */
const assert = require('node:assert/strict');
const test = require('node:test');
const log = require('../src/service/log/defaultLogService');
const controller = require('../../nController/src/controller/log/defaultLogController');
const audit = require('../../nDynamo/src/service/audit/defaultRuntimeConfigurationAuditService');
const security = require('../../nRouter/src/service/request/defaultSecuredRequestPipelineService');

// @nodics-capability-behavior @nodics-area system
/** A process logger with protected formatting and a deterministic expiry clock. */
function fixture(t) {
    const runtimeIdentity = { projectCode: 'project', environmentCode: 'environment', serverCode: 'platform', instanceCode: 'one', nodeCode: 'worker' };
    const logger = { level: 'info', levels: { info: 2, debug: 3, error: 0 }, format: {}, transports: [{}] };
    const registered = { OrderService: logger };
    const entries = [];
    t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 10000 });
    const globals = {
        CONFIG: { get: key => ({ defaultTenant: 'main', runtimeIdentity })[key] },
        NODICS: { getLogger: name => registered[name], getLoggers: () => registered },
        CLASSES: { NodicsError: class extends Error { constructor(code) { super(code); } } },
        SERVICE: {
            DefaultLogService: log,
            DefaultSecuredRequestPipelineService: security,
            DefaultRuntimeConfigurationAuditService: audit,
            DefaultConfigurationActivationLogService: { save: async ({ model }) => {
                entries.push(model);
                return { code: 'SUC_SAVE_00000', result: structuredClone(model) };
            } }
        },
        FACADE: { DefaultLogFacade: require('../../nFacade/src/facade/log/defaultLogFacade') }
    };
    for (const [key, value] of Object.entries(globals)) {
        const prior = global[key];
        global[key] = value;
        t.after(() => { global[key] = prior; });
    }
    const change = (body = {}, auth = {}, route = {}) => controller.changeLogLevel({
        ...route,
        tenant: 'main', authData: { tenant: 'main', loginId: 'operator', tokenType: 'access', principalType: 'human',
            exp: 20, permissions: ['system.log.level.update'], ...auth },
        httpRequest: { body: { entityName: 'OrderService', logLevel: 'debug', requestReason: 'OPS-7', durationMs: 5000, ...body } }
    });
    return { entries, logger, change, runtimeIdentity };
}

test('one registered entity restores automatically without touching redaction, sinks or another change', async t => {
    const { logger, change, entries } = fixture(t);
    const { format, transports } = logger;
    const first = change();
    await assert.rejects(change());
    const { result } = await first;
    assert.equal(result.expiresAt, 15000);
    t.mock.timers.tick(4999);
    assert.equal(logger.level, 'debug');
    t.mock.timers.tick(1);
    assert.equal(logger.level, 'info');
    assert.equal(logger.format, format);
    assert.equal(logger.transports, transports);
    assert.deepEqual(entries.map(item => item.status), ['REQUESTED', 'APPLIED', 'RESTORED']);
    assert.ok(entries.every(item => !Object.hasOwn(item, 'auditCode') && item.correlationId === result.correlationId && item.requestedBy === 'operator' &&
        item.approvalReason === 'OPS-7' && item.previousSnapshot.instanceCode === 'one' && item.previousSnapshot.nodeCode === 'worker'));
    await change();
    logger.level = 'error';
    t.mock.timers.tick(5000);
    assert.equal(logger.level, 'error');
    assert.equal(entries.at(-1).status, 'SUPERSEDED');
});

test('invalid scope, expiry, references, levels and inherited logger names never change a logger', async t => {
    const { logger, change, entries } = fixture(t);
    for (const body of [{ durationMs: 10001 }, { durationMs: '1' }, { durationMs: -1 }, { entityName: 'constructor' },
        { requestReason: 'free text with credentials' }, { logLevel: 'constructor' }, { logLevel: 'info' }, { logLevel: 'error' }])
        await assert.rejects(change(body));
    for (const auth of [{ permissions: [] }, { tenant: 'other' }, { tokenType: 'service' }, { exp: 9 }, { runtimeScope: {} }])
        await assert.rejects(change({}, auth));
    assert.equal(logger.level, 'info');
    assert.deepEqual(entries, []);
});

test('unconfirmed intent holds the change and uncertain activation restores before returning', async t => {
    const { logger, change } = fixture(t);
    const store = SERVICE.DefaultConfigurationActivationLogService;
    const save = store.save;
    for (const stage of ['REQUESTED', 'APPLIED']) {
        store.save = async input => input.model.status === stage ? { code: 'SUC_SAVE_00000', result: {} } : save(input);
        await assert.rejects(change());
        assert.equal(logger.level, 'info');
    }
    store.save = save;
    await change();
    t.mock.timers.tick(5000);
    assert.equal(logger.level, 'info');
});

test('a concurrent change during the intent write cancels the pending change without a timer', async t => {
    const { logger, change, entries } = fixture(t);
    const store = SERVICE.DefaultConfigurationActivationLogService;
    const save = store.save;
    store.save = input => {
        if (input.model.status === 'REQUESTED') logger.level = 'error';
        return save(input);
    };
    await assert.rejects(change());
    t.mock.timers.tick(5000);
    assert.equal(logger.level, 'error');
    assert.deepEqual(entries.map(entry => entry.status), ['REQUESTED', 'CANCELLED']);
});

test('intent and activation must still describe the same operator, placement and duration', async t => {
    const { logger, entries, runtimeIdentity } = fixture(t);
    const storage = SERVICE.DefaultConfigurationActivationLogService;
    const save = storage.save;
    for (const stage of ['REQUESTED', 'APPLIED']) {
        for (const mutate of [
            input => { input.authData.loginId = 'substitute'; },
            input => { input.authData.entCode = 'other'; },
            input => { input.authData.permissions = []; },
            input => { input.authData.exp++; },
            input => { input.authorization = 'changed'; },
            input => { input.durationMs++; },
            input => { input.requestReason = 'INC-9'; },
            () => { runtimeIdentity.nodeCode = 'moved'; },
            () => { logger.levels.debug++; }
        ]) {
            runtimeIdentity.nodeCode = 'worker';
            logger.levels.debug = 3;
            const input = { tenant: 'main', authorization: 'private-test-value', authData: { tenant: 'main', tokenType: 'access', principalType: 'human',
                exp: 20, loginId: 'operator', permissions: ['system.log.level.update'] },
                entityName: 'OrderService', logLevel: 'debug', requestReason: 'OPS-7', durationMs: 5000 };
            storage.save = data => {
                if (data.model.status === stage) mutate(input);
                return save(data);
            };
            await assert.rejects(log.changeLogLevel(input));
            assert.equal(logger.level, 'info');
            assert.equal(entries.at(-1).status, stage === 'REQUESTED' ? 'CANCELLED' : 'RESTORED');
            assert.equal(entries.at(-1).nextSnapshot.durationMs, 5000);
            assert.equal(entries.at(-1).previousSnapshot.nodeCode, 'worker');
            assert.equal(entries.at(-1).requestedBy, 'operator');
            assert.equal(JSON.stringify(entries).includes('private-test-value'), false);
        }
    }
});

test('temporary diagnostics retain only the verified Enterprise and reject conflicting identity', async t => {
    const { change, entries } = fixture(t);
    await assert.rejects(change({}, { entCode: 'one', enterpriseCode: 'other' }));
    await assert.rejects(change({}, { tenantCode: 'other' }));
    for (const field of ['entCode', 'enterpriseCode', 'tenantCode'])
        await assert.rejects(change({}, { enterpriseCode: 'one' }, { [field]: 'other' }));
    assert.equal(entries.length, 0);
    await change({ enterpriseCode: 'forged' }, { enterpriseCode: 'one' });
    t.mock.timers.tick(5000);
    assert.deepEqual(entries.map(entry => entry.previousSnapshot.enterpriseCode), ['one', 'one', 'one']);
});

test('sensitive diagnostics bind a second signed operator, ticket, node and duration to one reference', async t => {
    const { change, logger, entries, runtimeIdentity } = fixture(t);
    logger.levels.trace = 4;
    const first = { principalId: 'first' }, second = {principalId: 'second', loginId: 'reviewer'};
    const body = { logLevel: 'trace' };
    const { result } = await change(body, first);
    const approval = { ...body, approvalReference: result.approvalReference };
    assert.equal(result.applied, false);
    assert.equal(logger.level, 'info');
    await assert.rejects(change(approval, first));
    await assert.rejects(change(approval, {...second, principalId: first.principalId}));
    await assert.rejects(change({...approval, durationMs: 4000}, second));
    await assert.rejects(change({...approval, requestReason: 'OPS-9'}, second));
    runtimeIdentity.nodeCode = 'other';
    await assert.rejects(change(approval, second));
    runtimeIdentity.nodeCode = 'worker';
    await change(approval, second);
    assert.equal(logger.level, 'trace');
    assert.equal(entries.at(-1).previousSnapshot.approvedBy, 'reviewer');
    assert.equal(entries.at(-1).requestedBy, 'operator');
    t.mock.timers.tick(5000);
    assert.equal(logger.level, 'info');
    await assert.rejects(change(approval, second));
});

test('an expired or unconfirmed review request never enables the level', async t => {
    const { change, logger } = fixture(t);
    logger.levels.trace = 4;
    const first = { principalId: 'first' };
    const { result } = await change({ logLevel: 'trace' }, first);
    t.mock.timers.tick(5000);
    await assert.rejects(change({logLevel: 'trace', approvalReference: result.approvalReference},
        {loginId: 'reviewer', principalId: 'second', exp: 30}));
    assert.equal(logger.level, 'info');
    SERVICE.DefaultConfigurationActivationLogService.save = async () => ({});
    await assert.rejects(change({ logLevel: 'trace' }, {...first, exp: 30}));
    assert.equal(logger.level, 'info');
});
