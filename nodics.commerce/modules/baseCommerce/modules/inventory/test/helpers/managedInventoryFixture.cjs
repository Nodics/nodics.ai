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
 * @module inventory/test/helpers/managedInventoryFixture
 * @description Test-only owner repositories and rollback-capable transactions shared by stock and Checkout
 *   contracts.
 * @layer test
 * @owner inventory
 * @override Extend the inventory test fixtures and expectations when this owner contract changes.
 */
const assert = require('node:assert/strict');
const owner=require('../../src/service/defaultInventoryReservationOperationService');
const operations=require('../../src/service/defaultInventoryOperationService');
const policy=require('../../src/service/defaultInventoryReservationPolicyService');
const ports=require('../../../../../checkout/modules/checkoutCore/src/service/defaultCheckoutPlacementPortsService');
const exact=require('../../../pricing/src/service/defaultExactAmountService');

/** Installs a rollback-capable owner store, never a live database or authority claim. */
function fixture(){
    let rows={inventoryBalance:[{code:'balance',tenant:'t',enterpriseCode:'e',warehouseCode:'w',sku:'sku',onHand:'3',available:'3',reserved:'0',allocated:'0',revision:1}],inventoryReservation:[],inventoryMovement:[]};
    const state={failInsert:false,loseCas:false,unknownCommit:false,atomic:true};
    const request={tenant:'t',enterpriseCode:'e',ownerId:'buyer',idempotencyKey:'checkout',correlationId:'trace',payload:{orderCode:'order'},
        authData:{tenant:'t',enterpriseCode:'e',principalId:'buyer',principalType:'customer',tokenType:'access'}};
    global.CONFIG={get:key=>key==='runtimeRole'?{code:'REGROUPED',publication:'OPERATIONAL'}:key==='inventory'?{publication:{runtimeRole:'ONLINE'}}:key==='database'?{transactions:{enabled:true,failClosed:true,maximumCommitTimeMs:5000}}:{}};
    global.CLASSES={NodicsError:class extends Error{constructor(code){super(code);this.code=code;}}};
    global.UTILS={createModelName:x=>x};
    const schema={transaction:{enabled:true,sideEffects:'none'},cache:{enabled:false},event:{enabled:false}};
    global.NODICS={getModels:()=>Object.fromEntries(Object.keys(rows).map(name=>[name,{name,versioned:false,compareAndSetItem(){},rawSchema:schema}]))};
    const matches=(row,query)=>Object.entries(query).every(([k,v])=>row[k]===v);
    global.SERVICE={DefaultModuleService:{isLocalModuleActive:name=>name==='inventory'},DefaultInventoryReservationOperationService:owner,DefaultInventoryOperationService:operations,
        DefaultInventoryReservationPolicyService:policy,DefaultExactAmountService:exact,
        DefaultSecuredRequestPipelineService:{getGrantedPermissions:()=>['commerce.checkout.place'],isPermissionGranted:()=>true},
        DefaultDatabaseModelHandlerService:{inspectIndexes:async model=>({versioned:false,indexes:[{key:{code:1},unique:true},
            ...(model.name==='inventoryBalance'?[{key:{tenant:1,enterpriseCode:1,warehouseCode:1,sku:1},unique:true}]:[])]})},
        DefaultDatabaseTransactionService:{capabilities:()=>({multiRecordAtomic:state.atomic}),assertSchemaEligible:()=>true,
            execute:async (_scope,work)=>{const before=structuredClone(rows);let result;
                try{result=await work({opaque:true});}catch(error){rows=before;throw error;}
                if(state.unknownCommit)throw new Error('Unknown commit acknowledgement');return result;}}
    };
    for(const [name,key] of [['DefaultInventoryBalanceService','inventoryBalance'],['DefaultInventoryReservationService','inventoryReservation'],['DefaultInventoryMovementService','inventoryMovement']]){
        SERVICE[name]={get:async r=>{const result=structuredClone(rows[key].filter(row=>matches(row,r.query)));return {code:'SUC_FIND_00000',count:result.length,result};},
            save:async r=>{assert(r.transactionContext);assert.equal(r.options.insertOnly,true);
                if(state.failInsert&&key==='inventoryReservation'||state.failMovement&&key==='inventoryMovement')throw new Error('Insert failed');
                assert(!rows[key].some(row=>row.code===r.model.code));rows[key].push(structuredClone(r.model));return{code:'SUC_SAVE_00000',result:r.model};},
            update:async r=>{assert(r.transactionContext);const row=rows[key].find(row=>matches(row,r.query));
                if(!row||state.loseCas)return{code:'SUC_UPD_00000',result:{acknowledged:true,matchedCount:0,modifiedCount:0}};
                Object.assign(row,structuredClone(r.model.$set),{updated:new Date(Date.now()+1000)});return{code:'SUC_UPD_00000',result:{acknowledged:true,matchedCount:1,modifiedCount:1}};}};
    }
    const calculation={entries:[{code:'cart|product|sku',sku:'sku',quantity:'2',availability:{inventoryStrategy:'PHYSICAL_STOCK',candidates:[{warehouseCode:'w',revision:1}]}}]};
    return{request,state,calculation,rows:()=>rows,ports:ports.create()};
}

module.exports = fixture;
