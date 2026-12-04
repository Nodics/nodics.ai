/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/**
 * @module checkoutCore/test/emptyOriginalOrderRecovery
 * @description Exercises original-command empty Order compensation with real Payment, Order and Checkout services.
 * @layer test
 * @owner checkoutCore
 * @override Extend alongside changes to original offline payment evidence, fencing or actor scope.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const { isDeepStrictEqual } = require("node:util");
const recovery = require("../src/service/defaultCheckoutCompensationRecoveryService");
const ports = require("../src/service/defaultCheckoutPlacementPortsService");
const orderOwner = require("../../order/src/service/defaultOrderOperationService");
const payment = require("../../../../payment/modules/paymentCore/src/service/defaultPaymentExecutionService");
const stripe = require("../../../../payment/modules/paymentProviders/modules/stripeProvider/src/service/defaultStripeSandboxAdapterService");
const clone = structuredClone;
const matches = (row, query) => Object.entries(query).every(([k,v]) => isDeepStrictEqual(row[k],v));

/** Creates generated owner-shaped storage with one real simulator authorization, a signed customer and a fenced empty Order. */
function fixture() {
  const ownerRef = { module:"profile",schema:"customer",code:"buyer" };
  const actorRef = {principalType:"customer",code:"buyer",loginId:"buyer",enterpriseCode:"shop"};
  const typed = {ownerRef,actorRef,participantEnterpriseCode:"shop"};
  const origin = {applicationCode:"app",channelCode:"WEB",salesChannelCode:"appWeb"};
  const scope = {tenant:"t",enterpriseCode:"shop",ownerId:"buyer",...typed,merchantScope:{storeCode:"shopStore",enterpriseCode:"shop"},
    commandCode:"original",correlationId:"trace",authData:{principalType:"customer",enterpriseCode:"shop"},payload:{}};
  const req = {...scope,cartCode:"cart",orderCode:"order",currency:"USD",methodCode:"CARD",paymentMode:stripe.paymentMode,operation:"AUTHORIZE",
    idempotencyKey:"original:payment",amount:"0"};
  const auth = {...payment.transactionModel(req,stripe,{status:"AUTHORIZED",reference:stripe.operationReference("t","AUTHORIZE",req.idempotencyKey),sandbox:true}),
    code:"order:authorization",revision:0,active:true};
  const base = {tenant:"t",enterpriseCode:"shop",ownerId:"buyer",cartCode:"cart",orderCode:"order",idempotencyKey:"original",revision:0,active:true};
  const order = {...base,code:"order",...origin,currency:"USD",status:"PLACED",subtotalAmount:"0",promotionDiscountAmount:"0",taxAmount:"0",totalAmount:"0",
    evidence:{...clone(typed),merchantScope:clone(scope.merchantScope),storeCode:"shopStore",calculationCode:"original-calc",reservationCodes:[],digitalReservationCodes:[],
      paymentReference:auth.providerReference,paymentMethod:"CARD",paymentProvider:stripe.code}};
  const ck = {...base,code:"original",status:"COMPENSATION_REQUIRED",correlationId:"trace",evidence:{...clone(typed),merchantScope:clone(scope.merchantScope),
    placementOrigin:clone(origin),orderCode:"order",completed:["VALIDATED","CALCULATED","RESERVED","DIGITAL_RESERVED","AUTHORIZED","ORDERED"],compensation:[],
    errorCode:"ERR_CHECKOUT_PAYMENT_CAPTURE_UNCONFIRMED",paymentCaptureIntent:{authorizationCode:auth.code,providerReference:auth.providerReference,
      providerCode:stripe.code,methodCode:"CARD",amount:"0",currency:"USD",paymentMode:stripe.paymentMode,idempotencyKey:"original:payment:capture"}}};
  const rows = {payments:[auth],orders:[order],entries:[],consignments:[],lifecycle:[],checkpoints:[ck]};
  const state = {writes:[],failOnce:undefined,truncate:undefined,environment:"LOCAL"};
  const service = name => ({
    get: async r => {
      const page = rows[name].filter(x=>matches(x,r.query));
      return {code:"SUC_FIND_00000",cache:"item mis",query:clone(r.query),options:clone(r.options),count:page.length+(state.truncate===name?1:0),result:clone(page)};
    },
    update: async r => {
      const found=rows[name].find(x=>matches(x,r.query));
      if(state.failOnce===name) {state.failOnce=undefined;throw Error("simulated interruption");}
      if(found) {Object.assign(found,clone(r.model));state.writes.push(name);}
      return {code:"SUC_UPD_00000",result:{acknowledged:true,matchedCount:found?1:0,modifiedCount:found?1:0}};
    },
    save: async r => {
      assert.equal(name,"payments");assert.equal(r.options.insertOnly,true);
      if(state.failOnce===name) {state.failOnce=undefined;throw Error("simulated interruption");}
      if(rows[name].some(x=>x.code===r.model.code))throw Error("duplicate code");
      rows[name].push(clone(r.model));state.writes.push(name);
      return {code:"SUC_SAVE_00000",result:clone(r.model)};
    }
  });
  global.SERVICE = {DefaultCheckoutCompensationRecoveryService:recovery,DefaultCheckoutPlacementPortsService:ports,
    DefaultPaymentProviderSelectionService:{resolveOriginal:(method,provider,op)=>{assert.deepEqual([method,provider,op],["CARD",stripe.code,"VOID"]);return stripe;}},
    DefaultOrderOperationService:orderOwner,DefaultPaymentExecutionService:payment,DefaultCheckoutCheckpointService:service("checkpoints"),
    DefaultCommerceOrderService:service("orders"),DefaultCommerceOrderEntryService:service("entries"),DefaultConsignmentService:service("consignments"),
    DefaultOrderLifecycleRequestService:service("lifecycle"),DefaultPaymentTransactionEntryService:service("payments")};
  global.CONFIG = {get:key=>key==="environment"?{class:state.environment}:key==="runtimeRole"?{publication:"OPERATIONAL"}:undefined};
  return {rows,state,scope,ck,order,auth};
}
test.afterEach(()=>{delete global.SERVICE;delete global.CONFIG;});

test("only the original zero offline authorization is voided, the original Order cancels, replay reads retained facts",async()=>{
  const f=fixture(), authority=clone(f.auth), original=clone(f.ck.evidence);
  assert.equal((await recovery.recover(f.scope)).status,"COMPENSATED");
  assert.equal(f.order.status,"CANCELLED");assert.equal(f.order.revision,1);
  assert.deepEqual(f.auth,authority);assert.deepEqual(f.ck.evidence.completed,original.completed);
  assert.deepEqual(f.ck.evidence.paymentCaptureIntent,original.paymentCaptureIntent);
  const before=clone(f.rows), writes=clonedWrites(f);
  assert.equal((await recovery.recover(f.scope)).revision,2);
  assert.deepEqual(f.rows,before);assert.deepEqual(f.state.writes,writes);
  assert.deepEqual(f.rows.payments.map(p=>[p.operation,p.amount]),[["AUTHORIZE","0"],["VOID","0"]]);
});
/** Copies the actual generated effects to distinguish terminal replay from repeated owner writes. */
function clonedWrites(f) {return [...f.state.writes];}
for(const boundary of ["payments","orders"])test("original-key recovery resumes after interruption before "+boundary,async()=>{
  const f=fixture();f.state.failOnce=boundary;await assert.rejects(recovery.recover(f.scope));assert.equal(f.ck.revision,1);
  const results=await Promise.allSettled([recovery.recover(f.scope),recovery.recover(f.scope)]);
  assert.ok(results.some(x=>x.status==="fulfilled"));
  assert.equal((await recovery.recover(f.scope)).status,"COMPENSATED");assert.equal(f.rows.payments.length,2);
  assert.equal(f.state.writes.filter(x=>x==="payments").length,1);assert.equal(f.state.writes.filter(x=>x==="orders").length,1);
});
test("scope, order, temporal and financial mismatches refuse before any claim or insert",async t=>{
  const variants = {
    tenant:f=>f.scope.tenant="other",enterprise:f=>f.scope.enterpriseCode="other",owner:f=>f.scope.ownerId="other",
    actor:f=>f.scope.actorRef={...f.scope.actorRef,code:"other"},store:f=>f.scope.merchantScope={storeCode:"other"},
    key:f=>f.scope.commandCode="other",currency:f=>f.order.currency="EUR",channel:f=>f.order.channelCode="MOBILE",
    totals:f=>f.order.taxAmount="1",positive:f=>f.auth.amount="1",unknown:f=>f.auth.status="PENDING",
    wrongReference:f=>f.auth.providerReference="other",providerMode:f=>f.auth.evidence.paymentIntent.mode="OTHER",
    untrustedProvider:f=>f.auth.evidence.sandbox=false,qualified:f=>f.state.environment="PRODUCTION",
    wrongPhase:f=>f.ck.evidence.completed.push("PAYMENT_CAPTURED"),unrecognized:f=>f.order.evidence.newObligation=true,
    missing:f=>f.rows.payments.length=0,ambiguous:f=>f.rows.payments.push(clone(f.auth)),
    capture:f=>f.rows.payments.push({...f.auth,operation:"CAPTURE",idempotencyKey:"original:payment:capture"}),
    refund:f=>f.rows.payments.push({...f.auth,operation:"REFUND",idempotencyKey:"original:payment:refund"}),
    entry:f=>f.rows.entries.push({tenant:"t",orderCode:"order"}),consignment:f=>f.rows.consignments.push({tenant:"t",orderCode:"order"}),
    downstream:f=>f.rows.lifecycle.push({tenant:"t",orderCode:"order"}),truncated:f=>f.state.truncate="entries",
    partialReceipt:f=>f.auth.reconciliationRequired=true,signedPayload:f=>f.scope.payload={amount:"0"}
  };
  for(const [name,change] of Object.entries(variants))await t.test(name,async()=>{
    const f=fixture();change(f);await assert.rejects(recovery.recover(f.scope));assert.deepEqual(f.state.writes,[]);
  });
});
test("a bare owner-shaped proof cannot authorize Payment or Order",async()=>{
  const f=fixture();await assert.rejects(payment.emptyCheckoutVoid(f.scope,{},{},"settle"));await assert.rejects(orderOwner.cancelEmptyCheckout(f.scope,f.ck,{}));
  assert.deepEqual(f.state.writes,[]);
});
