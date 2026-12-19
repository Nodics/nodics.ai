/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module checkoutDecisionBinding.test
 * @description Check the priced Cart decision before Promotion writes.
 * @owner promotion
 * @layer test
 * @override Preserve the owner scope and the negative cases.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const owner=require('../src/service/defaultPromotionOperationService');
const decisions=require('../src/service/defaultPromotionDecisionService');
global.SERVICE={DefaultPromotionDecisionService:decisions};
test('different correlation is allowed, replacement policies, altered amounts and stale coupons are refused',()=>{
 const evidence={tenant:'t',targetCode:'c',targetType:'CART',currency:'USD',discountAmount:'5',reasonCode:'APPLIED',correlationId:'cart'};
 const policy={code:'sale',tenant:'t',revision:7,status:'ACTIVE'};
 const quote=decisions.decide(evidence,policy,owner.exact());
 const issued={...quote,mode:'QUOTE',mutationPerformed:false,couponCode:'coupon'};
 const request={tenant:'t',payload:{cartCode:'c',currency:'USD',subtotal:'10'},checkoutDecision:issued};
 const verify=(value,code='coupon')=>owner.verifyCheckoutDecision(request,value,{code},policy);
 verify({...quote,correlationId:'checkout'});
 for (const patch of [{discountAmount:'7'},{promotionCode:'other'},{currency:'AED'},{ruleVersion:'8'},{targetCode:'other'}])
   assert.throws(()=>verify({...quote,...patch}));
 assert.throws(()=>verify(quote,'other'));
 assert.throws(()=>verify(undefined));
 issued.sourceHash='0'.repeat(64);
 assert.throws(()=>verify(quote));
});

test('only affirmative generated owner receipts confirm the exact decision or redemption',async()=>{
 const service={...owner,serviceAuthData:()=>({})};
 const expected={tenant:'tenant',code:'redeem',orderCode:'order',ownerId:'customer',promotionCode:'offer',
   discountAmount:'3',currency:'USD',cartCode:'cart',active:true};
 const persist=save=>service.checkoutInsert({tenant:'tenant'},{save},{...expected});
 const result=await persist(async({model})=>({code:'SUC_SAVE_00000',result:model}));
 assert.deepEqual(result,expected);
 await assert.rejects(persist(async({model})=>({code:'SUC_SAVE_00000',acknowledged:false,result:model})));
 await assert.rejects(persist(async({model})=>{
   model.orderCode='another';
   return {code:'SUC_SAVE_00000',result:model};
 }));
});
