/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module pricedAllocation.test
 * @description Exercise issued Cart allocations, owner rechecks, refund attribution and retry safety.
 * @owner promotion
 * @layer test
 * @override Preserve the owner scope and the negative cases.
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const owner=require('../src/service/defaultPromotionOperationService');
const allocator=require('../src/service/defaultPromotionAllocationService');
const decision=require('../src/service/defaultPromotionDecisionService');
const simulator=require('../src/service/defaultPromotionSimulationService');
global.SERVICE={DefaultPromotionSimulationService:simulator,DefaultPromotionDecisionService:decision,
 DefaultPromotionOperationService:owner,DefaultPromotionAllocationService:allocator};
function fixture(){
 const selected=['first','second'].map((code,i)=>({code,tenant:'t',status:'ACTIVE',revision:1,
   actions:{compatiblePromotionCodes:[i?'first':'second'],...(i ? {discountType:'PERCENT',discountValue:'10'} :
    {discountType:'FIXED',discountAmount:'0.01'})}}));
 const request={tenant:'t',enterpriseCode:'e',storeCode:'s',cartCode:'c',ownerId:'o',currency:'USD',
   subtotal:'2',correlationId:'quote',pricedEntries:['b','a'].map(code=>({code,productCode:code,quantity:'1',priceDecision:{totalAmount:'1'}}))};
 const issue=()=>allocator.issue(request,selected,{promotion:selected[0]});
 return {selected,request,issue};
}
test('issued quote binds line split, payment total, policy revisions and full refund to original evidence',async()=>{
 const {selected,request}=fixture();
 const service={...owner,preview:async()=>({selected})};
 const quote=await service.quote(request), a=quote.allocation;
 assert.equal(a.mode,'PRICED');
 assert.equal(Number(quote.discountAmount),0.21);
 assert.equal(Number(a.lines[0].net),0.89);
 const apply={...request,payload:request,checkoutDecision:quote};
 service.verifyCheckoutDecision(apply,quote,undefined,selected[0]);
 const edited=structuredClone(quote);
 edited.allocation.lines.reverse();
 assert.throws(()=>service.verifyCheckoutDecision(apply,edited,undefined,selected[0]));
 const order={...request,code:'order',subtotalAmount:'2',promotionDiscountAmount:quote.discountAmount,
   totalAmount:'1.81',taxAmount:'0.02',evidence:{promotionAllocation:a}};
 const entries=a.lines.map(line=>({...line,code:'order:'+line.code,orderCode:'order',
   evidence:{lineAmount:'1',promotionAllocation:structuredClone(line)}}));
 assert.deepEqual(allocator.refund(order,entries).map(b=>b.promotionCode),['second','first']);
 entries[1].evidence.promotionAllocation.net='1';
 assert.throws(()=>allocator.refund(order,entries));
});
test('no extra debit, coupon stacking or unverified subtotal, product restriction and half-up tie',()=>{
 const {selected,request,issue}=fixture();
 selected[1].budget={limit:'3'};
 assert.equal(issue(),undefined);
 delete selected[1].budget;
 request.couponCode='coupon';
 assert.equal(issue(),undefined);
 delete request.couponCode;
 selected[1].conditions={productCodes:['b']};
 selected[1].actions.discountValue='0.5';
 assert.equal(Number(issue().benefits[1].amount),0.01);
 request.subtotal='1';
 assert.throws(issue);
});

test('Cart, Tax and Promotion share one priced decision and recover a lost insert before exact reversal',async()=>{
 const {selected,request}=fixture();
 const engine=require('../../../../checkout/modules/cart/src/service/defaultCartCalculationEngineService');
 const service={...owner,preview:async()=>({selected}),requireOperationalRuntime(){},serviceAuthData:()=>({}),
   enterpriseQuery:(_,q)=>q,withSchemaBase:value=>({...value,enterpriseCode:'e',active:true})};
 const result=await engine.calculate({...request,code:'c',entries:request.pricedEntries},{
   exact:owner.exact(),pricing:async()=>({totalAmount:'1'}),inventory:async()=>({available:true}),
   promotion:input=>service.quote({...request,...input}),
   tax:async input=>{assert.equal(Number(input.taxableAmount),1.79);return {taxAmount:'0.02'};}
 });
 assert.equal(Number(result.totalAmount),1.81);
 const command={...request,payload:{...request,orderCode:'order'},checkoutDecision:result.decisions.discount,idempotencyKey:'k'};
 const storage=()=>{
   let row;
   return {save:async input=>{
     if (!row) row=structuredClone(input.model);
     throw Error('lost response');
   },get:async()=>({code:'SUC_FIND_00000',result:[structuredClone(row)],count:1}),
   update:async({model,query})=>{
     assert.equal(query.revision,row.revision);assert.equal(row.status,'APPLIED');
     row=structuredClone(model);
     return {code:'SUC_UPD_00000',result:{matchedCount:1,modifiedCount:1,acknowledged:true}};
   }};
 };
 SERVICE.DefaultPromotionRedemptionService=storage();
 SERVICE.DefaultDiscountDecisionService=storage();
 selected[1].revision++;
 await assert.rejects(service.apply(command),/changed/);
 selected[1].revision--;
 const {redemption}=await service.apply(command);
 assert.deepEqual((await service.apply(command)).redemption,redemption);
 const reverse={...command,redemptionCode:redemption.code,originalRedemption:redemption};
 const altered=structuredClone(reverse);
 altered.originalRedemption.allocation.lines[0].net='1';
 await assert.rejects(service.reverse(altered),/original redemption/);
 assert.deepEqual((await service.reverse(reverse)).compensation.benefits.map(b=>b.promotionCode),['second','first']);
 assert.equal((await service.reverse(reverse)).idempotent,true);
 await assert.rejects(service.apply(command));
});
