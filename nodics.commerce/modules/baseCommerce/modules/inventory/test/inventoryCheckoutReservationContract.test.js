/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
'use strict';
/**
 * @module inventory/test/inventoryCheckoutReservationContract
 * @description Exercises actual Checkout and Inventory reservation owners with rollback-capable persistence
 *   doubles; native database qualification is separate.
 * @layer test
 * @owner inventory
 * @override Extend the inventory test fixtures and expectations when this owner contract changes.
 */
const test=require('node:test'), assert=require('node:assert/strict');
const owner=require('../src/service/defaultInventoryReservationOperationService');
const ports=require('../../../../checkout/modules/checkoutCore/src/service/defaultCheckoutPlacementPortsService');
const fixture = require('./helpers/managedInventoryFixture.cjs');

test('Checkout atomically reduces available stock and records a hold/movement; replay and release apply once',async()=>{
    const f=fixture(), first=await f.ports.reserveInventory(f.request,f.calculation);
    assert.equal(f.rows().inventoryBalance[0].available,'1');assert.equal(f.rows().inventoryBalance[0].reserved,'2');
    assert.equal(f.rows().inventoryMovement.length,1);
    assert.deepEqual(await f.ports.reserveInventory({...f.request,correlationId:'retry-trace'},f.calculation),first);
    assert.equal(f.rows().inventoryBalance[0].available,'1');
    SERVICE.DefaultCheckoutCheckpointService={save:async r=>({code:'SUC_SAVE_00000',result:r.model})};
    const checkpoint={...f.request,results:{reservation:first},completed:['RESERVED']};
    const compensated=await f.ports.compensate(checkpoint,new Error('Payment declined'),f.request);
    assert.equal(compensated.status,'COMPENSATED');
    await owner.release(f.request,first[0].code);
    assert.equal(f.rows().inventoryBalance[0].available,'3');assert.equal(f.rows().inventoryBalance[0].reserved,'0');
    assert.equal(f.rows().inventoryMovement.length,2);assert.equal(f.rows().inventoryReservation[0].status,'RELEASED');
});

test('failed insert, lost revision or insufficient stock rolls back every stock effect',async()=>{
    for(const kind of ['failInsert','loseCas','insufficient']){
        const f=fixture();if(kind==='insufficient')f.calculation.entries[0].quantity='4';else f.state[kind]=true;
        await assert.rejects(f.ports.reserveInventory(f.request,f.calculation));
        assert.equal(f.rows().inventoryBalance[0].available,'3');assert.equal(f.rows().inventoryReservation.length,0);assert.equal(f.rows().inventoryMovement.length,0);
    }
});

test('unqualified atomic persistence and foreign buyer scope cannot acquire or release stock',async()=>{
    const f=fixture();f.state.atomic=false;await assert.rejects(f.ports.reserveInventory(f.request,f.calculation));
    f.state.atomic=true;await assert.rejects(f.ports.reserveInventory({...f.request,ownerId:'foreign'},f.calculation));
    const [row]=await f.ports.reserveInventory(f.request,f.calculation);
    await assert.rejects(owner.release({...f.request,ownerId:'foreign',authData:{...f.request.authData,principalId:'foreign'}},row.code));
    assert.equal(f.rows().inventoryBalance[0].available,'1');
});

test('unknown commit acknowledgements require original complete evidence rather than another decrement',async()=>{
    const f=fixture();f.state.unknownCommit=true;
    assert.equal((await f.ports.reserveInventory(f.request,f.calculation)).length,1);
    assert.equal(f.rows().inventoryBalance[0].available,'1');assert.equal(f.rows().inventoryMovement.length,1);
});

test('multi-entry failure leaves no partial physical acquisition and digital units never use warehouse holds',async()=>{
    const f=fixture();f.calculation.entries.push({...f.calculation.entries[0],code:'other',sku:'missing'});
    await assert.rejects(f.ports.reserveInventory(f.request,f.calculation));
    assert.equal(f.rows().inventoryBalance[0].available,'3');assert.equal(f.rows().inventoryReservation.length,0);
    assert.deepEqual(await f.ports.reserveInventory(f.request,{entries:[{availability:{inventoryStrategy:'COUPON_CODE_POOL'}}]}),[]);
});

test('malformed scope, foreign command, changed replay and failed owner reads never decrement stock',async()=>{
    for(const kind of ['tenant','enterprise','permission','replay','failedRead']){
        const f=fixture();
        if(kind==='tenant'){delete f.request.tenant;delete f.request.authData.tenant;}
        if(kind==='enterprise')f.request.enterpriseCode='foreign';
        if(kind==='permission')SERVICE.DefaultSecuredRequestPipelineService.isPermissionGranted=()=>false;
        if(kind==='failedRead')SERVICE.DefaultInventoryBalanceService.get=async()=>({code:'ERR_READ',result:f.rows().inventoryBalance});
        if(kind==='replay'){await f.ports.reserveInventory(f.request,f.calculation);f.calculation.entries[0].quantity='1';}
        await assert.rejects(f.ports.reserveInventory(f.request,f.calculation));
        assert.equal(f.rows().inventoryBalance[0].available,kind==='replay'?'1':'3');
    }
});


test('Inventory reservations require local OPERATIONAL ownership plus ONLINE policy without relaxing buyer permission',()=>{
 const f=fixture(), get=CONFIG.get;
 for(const local of [false,true]) for(const publication of [undefined,'STAGED','ONLINE','OPERATIONAL'])
  for(const serving of [undefined,'STAGED','ONLINE']) {
   SERVICE.DefaultModuleService.isLocalModuleActive=name=>name==='inventory'&&local;
   CONFIG.get=key=>key==='runtimeRole'?{code:'REGROUPED',publication}:key==='inventory'?{publication:{runtimeRole:serving}}:get(key);
   if(local&&publication==='OPERATIONAL'&&serving==='ONLINE') assert.equal(owner.context(f.request).ownerId,'buyer');
   else assert.throws(()=>owner.context(f.request),{code:'ERR_INVENTORY_RESERVATION_UNCONFIRMED'});
  }
 SERVICE.DefaultSecuredRequestPipelineService.isPermissionGranted=()=>false;
 assert.throws(()=>owner.context(f.request),{code:'ERR_INVENTORY_RESERVATION_UNCONFIRMED'});
 assert.equal(f.rows().inventoryReservation.length,0);
});

test('a routed tenant database veto, truncated balance or contradictory change receipt cannot acquire stock', async () => {
    for (const kind of ['tenant veto', 'wrong find operation', 'failed change']) {
        const f = fixture(), balance = SERVICE.DefaultInventoryBalanceService;
        if (kind === 'tenant veto') {
            const get = CONFIG.get;
            CONFIG.get = (key, tenant) => key === 'database' && tenant === f.request.tenant
                ? { transactions: { ...get(key, tenant).transactions, enabled: false } } : get(key, tenant);
        } else if (kind === 'wrong find operation') {
            const get = balance.get;
            balance.get = async r => ({ ...await get(r), code: 'SUC_SAVE_00000' });
        } else {
            const update = balance.update;
            balance.update = async r => ({ ...await update(r), failed: true });
        }
        await assert.rejects(f.ports.reserveInventory(f.request, f.calculation));
        assert.equal(f.rows().inventoryBalance[0].available, '3');
        assert.equal(f.rows().inventoryMovement.length, 0);
    }
});
