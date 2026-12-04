/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module inventory/test/inventoryOperationContract.test
 * @description Checks atomic stock receipt, exact decimal quantities and repeat submission of the original
 *   movement.
 * @layer test
 * @owner inventory
 * @override Extend the inventory test fixtures and expectations when this owner contract changes.
 */
'use strict';
const assert = require('node:assert/strict');
const service = require('../src/service/defaultInventoryOperationService');
const facade = require('../src/facade/defaultInventoryOperationFacade');
const controller = require('../src/controller/defaultInventoryOperationController');

const test = require('node:test');
const fixture = require('./helpers/managedInventoryFixture.cjs');
const routeSecurity = require('../../../../../../nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService');

function setup() {
    const f = fixture();
    global.FACADE = { DefaultInventoryOperationFacade: facade };
    global.SERVICE.DefaultSecuredRequestPipelineService = { ...routeSecurity, hasPlatformFullAccess: () => false,
        getRouteActionAuthorizationConfig: () => ({ enabled: true }), getGrantedPermissions: request => request.authData.permissions };
    const authData = { tenant: 't', enterpriseCode: 'e', principalId: 'operator', principalType: 'human', tokenType: 'access',
        userGroups: ['employeeUserGroup'], permissions: ['commerce.inventory.operate'] };
    const http = (key = 'receive-1', quantity = '0.10') => ({ tenant: 't', enterpriseCode: 'e', authData,
        httpRequest: { params: { balanceCode: 'balance', actionCode: 'RECEIVE' },
            headers: { 'idempotency-key': key }, body: { quantity, referenceCode: 'ASN-1' } } });
    return { ...f, http, authData };
}

test('manual receipt is atomic, keeps exact decimals and replays the original snapshots after other stock changes', async () => {
    const f = setup();
    const first = (await controller.balanceAction(f.http())).data;
    assert.equal(first.before.onHand, '3');
    assert.equal(first.balance.onHand, '3.1');
    assert.equal(first.balance.available, '3.1');
    assert.equal(first.movement.movementType, 'RECEIPT');
    assert.equal(first.movement.referenceCode, 'ASN-1');
    assert.equal(first.operator, 'operator');
    await controller.balanceAction(f.http('other', '0.2'));
    assert.deepEqual((await controller.balanceAction(f.http())).data, first);
    assert.equal(f.rows().inventoryBalance[0].onHand, '3.3');
    assert.equal(f.rows().inventoryMovement.length, 2);
    await assert.rejects(controller.balanceAction(f.http('receive-1', '1')), /Original Inventory movement/);
    assert.equal(f.rows().inventoryMovement.length, 2);
});

test('failed movement persistence and lost balance comparison roll back the original quantities', async () => {
    const f = setup();
    for (const field of ['failMovement', 'loseCas']) {
        f.state[field] = true;
        await assert.rejects(controller.balanceAction(f.http()));
        assert.equal(f.rows().inventoryBalance[0].onHand, '3');
        assert.equal(f.rows().inventoryMovement.length, 0);
        f.state[field] = false;
    }
});

test('an unknown commit only returns its persisted original movement and a legacy unbound receipt cannot be applied again', async () => {
    const f = setup();
    f.state.unknownCommit = true;
    const original = (await controller.balanceAction(f.http())).data;
    assert.equal(original.balance.onHand, '3.1');
    assert.equal(f.rows().inventoryMovement.length, 1);
    delete f.rows().inventoryMovement[0].evidence;
    await assert.rejects(controller.balanceAction(f.http()), /Original Inventory movement/);
    assert.equal(f.rows().inventoryBalance[0].onHand, '3.1');
    assert.equal(f.rows().inventoryMovement.length, 1);
});

test('original signed operator, Enterprise and route admission must agree before a balance action', async () => {
    const f = setup();
    await assert.rejects(controller.balanceAction({ ...f.http(), enterpriseCode: 'other' }), /Authenticated tenant/);
    await assert.rejects(controller.balanceAction({ ...f.http(), authData: {}, actorId: 'operator' }), /Authenticated tenant/);
    f.authData.permissions = [];
    await assert.rejects(controller.balanceAction(f.http()), /Authenticated tenant/);
    assert.equal(f.rows().inventoryMovement.length, 0);
    await assert.rejects(service.balanceAction({ actionCode: 'SHIP', payload: { quantity: '1' } }), /Unsupported/);
});

test('Native Inventory commits one exact manual movement, persists its original response and recovers after reconnect', {
    skip: !process.env.NODICS_COMMERCE_NATIVE_MONGO_URI,
}, async t => {
    const native = require('../../promotion/test/helpers/nativePersistenceFixture');
    const f = await native.create(t, 'inventory');
    const get = CONFIG.get;
    CONFIG.get = (key, tenant) => key === 'runtimeRole' ? { publication: 'OPERATIONAL' } :
        key === 'inventory' ? { publication: { runtimeRole: 'ONLINE' } } : get(key, tenant);
    SERVICE.DefaultModuleService = { isLocalModuleActive: name => name === 'inventory' };
    SERVICE.DefaultInventoryOperationService = service;
    SERVICE.DefaultInventoryReservationOperationService = require('../src/service/defaultInventoryReservationOperationService');
    SERVICE.DefaultSecuredRequestPipelineService = { ...routeSecurity, hasPlatformFullAccess: () => false,
        getRouteActionAuthorizationConfig: () => ({ enabled: true }), getGrantedPermissions: r => r.authData.permissions };
    const authData = { tenant: f.tenant, enterpriseCode: 'synthetic_enterprise', principalId: 'synthetic_stock_operator',
        principalType: 'human', tokenType: 'access', userGroups: ['employeeUserGroup'], permissions: ['commerce.inventory.operate'] };
    const request = { tenant: f.tenant, enterpriseCode: authData.enterpriseCode, authData,
        actionCode: 'RECEIVE', balanceCode: 'balance', idempotencyKey: 'original-command', payload: { quantity: '0.01' } };
    await SERVICE.DefaultInventoryBalanceService.save({ tenant: f.tenant, options: { insertOnly: true },
        model: { tenant: f.tenant, enterpriseCode: authData.enterpriseCode, code: 'balance', warehouseCode: 'warehouse', sku: 'sku',
            onHand: '9007199254740993.01', available: '9007199254740993.01', reserved: '0', allocated: '0',
            revision: 0, active: true, created: new Date(), updated: new Date() } });
    const outcomes = await Promise.allSettled([service.balanceAction(request), service.balanceAction(request)]);
    const first = outcomes.find(result => result.status === 'fulfilled')?.value;
    assert.ok(first);
    assert.equal(first.balance.onHand, '9007199254740993.02');
    assert.equal(first.balance.revision, 1);
    assert.equal(first.before.onHand, '9007199254740993.01');
    await f.reconnect();
    assert.deepEqual(await service.balanceAction(request), first);
    const balances = await SERVICE.DefaultInventoryBalanceService.get({ tenant: f.tenant, query: {code:'balance'} });
    const movements = await SERVICE.DefaultInventoryMovementService.get({ tenant: f.tenant, query: {code:first.movement.code} });
    assert.equal(balances.result[0].revision, 1);
    assert.equal(movements.result.length, 1);
    assert.equal(movements.result[0].evidence.balanceAction.actorId, authData.principalId);
    assert.ok(f.commands.some(cmd => cmd.name === 'commitTransaction' && cmd.transaction));
});
