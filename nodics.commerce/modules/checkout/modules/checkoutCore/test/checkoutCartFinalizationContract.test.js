/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module checkoutCore/test/checkoutCartFinalizationContract
 * @description Exercises deferred Cart closure, original replay, lost acknowledgements and scoped privacy through Checkout’s actual ports.
 * @layer test
 * @owner checkoutCore
 * @override Extend with original-scope recovery variants using the same guarded generated-owner contracts.
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { isDeepStrictEqual } = require("node:util");
const crypto = require("node:crypto");
const ports = require("../src/service/defaultCheckoutPlacementPortsService");
const recovery = require("../src/service/defaultCheckoutCompensationRecoveryService");
const clone = structuredClone;

function fixture(t) {
  const previous = global.SERVICE, state = { rows: [], finished: 0, cartClosed: false, updates: 0, compensationCleanup: 0 };
  t.after(() => { if (previous === undefined) delete global.SERVICE; else global.SERVICE = previous; });
  const profile = { module: "profile", schema: "customer", code: "buyer" };
  const request = { tenant: "tenant", enterpriseCode: "merchant", ownerId: "buyer", idempotencyKey: "original",
    ownerRef: profile, actorRef: profile, participantEnterpriseCode: "buyerEnterprise",
    merchantScope: { storeCode: "store", enterpriseCode: "merchant", revision: 1 },
    payload: { orderCode: "order", cartCode: "cart" }, authData: { tenant: "tenant" } };
  const handle = { cartCode: "cart", orderCode: "order", epoch: 1, cartRevision: 7, closed: false,
    commandDigest: crypto.createHash("sha256").update("original-command").digest("hex") };
  const completed = ["VALIDATED","CALCULATED","RESERVED","DIGITAL_RESERVED","AUTHORIZED","ORDERED","PAYMENT_CAPTURED","DIGITAL_SOLD","RELEASED","DIGITAL_DELIVERED"];
  const checkpoint = { ...request, completed, results: {}, cartWriteClaim: clone(handle) };
  const order = { code: "order", cartCode: "cart", status: "PLACED", ...Object.fromEntries(
    ["tenant","ownerId","enterpriseCode","idempotencyKey"].map(k => [k, request[k]])), evidence: { storeCode: "store", ownerRef: profile } };
  const matches = (row, query) => Object.entries(query).every(([k,v]) => isDeepStrictEqual(row[k],v));
  const get = rows => async r => {
    const found = rows().filter(row => matches(row, r.query));
    return { code: "SUC_FIND_00000", count: found.length, result: clone(found) };
  };
  const ledger = {
    get: get(() => state.rows),
    save: async r => {
      assert.equal(r.options.insertOnly,true);
      if (state.rejectInsert) throw Error("insert unavailable");
      if (state.rows.some(row => row.code === r.model.code)) throw Error("duplicate");
      state.rows.push(clone(r.model));
      if (state.lostInsertAck) throw Error("ack lost");
      return { code: "SUC_SAVE_00000",result: clone(r.model) };
    },
    update: async r => {
      assert.equal(r.options.upsert,false); assert.ok(r.query.evidence);
      if (state.rejectTransition) throw Error("transition not published");
      const row = state.rows.find(item => matches(item,r.query));
      if (row) Object.assign(row, clone(r.model.$set));
      state.updates += Number(Boolean(row));
      if (state.lostUpdateAck) throw Error("ack lost");
      return { code:"SUC_UPD_00000", result:{ acknowledged:true, matchedCount:Number(Boolean(row)), modifiedCount:Number(Boolean(row)) } };
    }
  };
  const carts = {
    retainedCheckoutClaim: async () => ({ ...handle, ...(state.overrideHandle || {}), closed:state.cartClosed }),
    finishCheckoutClaim: async () => {
      state.finished++;
      if (state.interrupt) throw Error("owner unavailable");
      state.cartClosed = true;
      return { cartCode:"cart", cartClosed:true, orderedEntryCount:1, privateOwnerField:"not public" };
    }
  };
  global.SERVICE = { DefaultCheckoutPlacementPortsService:ports, DefaultCheckoutCompensationRecoveryService:recovery,
    DefaultCheckoutOperationService:{ releaseCompensatedCart:async()=>{state.compensationCleanup++;} },
    DefaultCheckoutCheckpointService:ledger, DefaultCartOperationService:carts,
    DefaultCommerceOrderService:{get:get(()=>[order])}, DefaultPaymentTransactionEntryService:{get:get(()=>[])},
    DefaultCheckoutBundleRecoveryService:{completed:()=>false} };
  return { request, checkpoint, order, handle, state, publicPorts:ports.create() };
}

test("interrupted Cart closure replays only the original owner closure and preserves money, command, scopes and privacy",async t=>{
  const {request,checkpoint,order,handle,state,publicPorts} = fixture(t);
  state.interrupt=true;
  await assert.rejects(publicPorts.complete(checkpoint,{order}),/owner unavailable/);
  assert.equal(checkpoint.cartFinalizationStarted,true);
  assert.equal(state.rows.length,1); assert.equal(state.rows[0].status,"FINALIZING_CART");
  assert.equal(JSON.stringify(state.rows).includes(handle.commandDigest),false);
  const bound = await recovery.commandStatus({...request,commandCode:request.idempotencyKey});
  assert.equal(bound.status,"FINALIZING_CART"); assert.deepEqual(bound.compensationOutcomes,[]);
  assert.equal(JSON.stringify(bound).includes("claimDigest"),false);
  const before=clone(state.rows);
  for(const changed of [{payload:{cartCode:"cart",orderCode:"other"}},{payload:{cartCode:"other",orderCode:"order"}},
    {actorRef:{...request.actorRef,code:"other"}},{ownerRef:{...request.ownerRef,code:"other"}},
    {merchantScope:{...request.merchantScope,storeCode:"other"}}]){
    await assert.rejects(publicPorts.findPlacement({...request,...changed}));
    assert.deepEqual(state.rows,before);
  }
  state.interrupt=false; state.overrideHandle={epoch:2};
  await assert.rejects(publicPorts.findPlacement(request),/claim changed/);
  assert.equal(state.finished,1); delete state.overrideHandle;
  const result=await publicPorts.findPlacement(request);
  assert.equal(result.status,"COMPLETED");assert.equal(result.code,"order");assert.equal(result.revision,1);
  assert.deepEqual(result.evidence.cartClosure,{cartCode:"cart",cartClosed:true,orderedEntryCount:1});
  assert.equal(JSON.stringify(result).includes("claimDigest"),false);
  assert.equal((await publicPorts.findPlacement(request)).revision,1);assert.equal(state.finished,2);
  await assert.rejects(publicPorts.findPlacement({...request,payload:{cartCode:"other",orderCode:"order"}}));
});

test("exact readback accepts lost durable insert or terminal acknowledgements",async t=>{
  const {checkpoint,order,state,publicPorts}=fixture(t);
  state.lostInsertAck=true;state.lostUpdateAck=true;
  assert.equal((await publicPorts.complete(checkpoint,{order})).status,"COMPLETED");
  assert.equal(state.rows.length,1);assert.equal(state.updates,1);assert.equal(state.finished,1);
});

test("failure after closure resumes the original terminal transition while an unconfirmed intent never closes",async t=>{
  const {request,checkpoint,order,state,publicPorts}=fixture(t);
  state.rejectInsert=true;
  await assert.rejects(publicPorts.complete(checkpoint,{order}),/insert unavailable/);
  assert.equal(checkpoint.cartFinalizationStarted,true);assert.equal(state.finished,0);
  delete state.rejectInsert;state.rejectTransition=true;
  await assert.rejects(publicPorts.complete(checkpoint,{order}),/transition not published/);
  assert.equal(state.cartClosed,true);assert.equal(state.rows[0].status,"FINALIZING_CART");
  delete state.rejectTransition;assert.equal((await publicPorts.findPlacement(request)).status,"COMPLETED");
  assert.equal(state.rows.length,1);assert.equal(state.updates,1);
});

test("only the exact terminally compensated original may recover a released Cart and fresh placement still refuses",async t=>{
  const {request,state,publicPorts}=fixture(t);
  state.rows.push({...request,code:"original",cartCode:"cart",orderCode:"order",revision:3,status:"COMPENSATED",
    evidence:{ownerRef:request.ownerRef,actorRef:request.actorRef,merchantScope:request.merchantScope,participantEnterpriseCode:request.participantEnterpriseCode}});
  await assert.rejects(publicPorts.findPlacement({...request,payload:{orderCode:"unrelated",cartCode:"cart"}}));assert.equal(state.compensationCleanup,0);
  await assert.rejects(publicPorts.findPlacement(request));assert.equal(state.compensationCleanup,1);
});

test("original Loyalty journal advances in place through Cart finalization and retains its dispatch identity",async t=>{
  const {request,checkpoint,order,state,publicPorts}=fixture(t);
  const original={code:request.idempotencyKey,idempotencyKey:request.idempotencyKey,tenant:request.tenant,
    ownerId:request.ownerId,enterpriseCode:request.enterpriseCode, cartCode:"cart", orderCode:"order",
    status:"COMPENSATION_REQUIRED",revision:0,evidence:{ ownerRef:request.ownerRef, actorRef:request.actorRef,
      merchantScope:request.merchantScope, participantEnterpriseCode:request.participantEnterpriseCode,
      originalAuthorization:{providerCode:"original-provider",amount:"5.00"},
      originalPaymentDispatch:{contractVersion:1,claimId:"original-payment-dispatch",orderCode:"order",cartCode:"cart",paymentKey:"original:payment"}}};
  state.rows.push(clone(original));checkpoint.results.paymentJournalAttempted=true;
  checkpoint.results.paymentJournal=clone(original);state.interrupt=true;
  await assert.rejects(publicPorts.complete(checkpoint,{order}),/owner unavailable/);
  assert.equal(state.rows.length,1);assert.equal(state.rows[0].code,"original");assert.equal(state.rows[0].revision,1);
  assert.deepEqual(state.rows[0].evidence.originalPaymentDispatch,original.evidence.originalPaymentDispatch);
  state.interrupt=false;const terminal=await publicPorts.findPlacement(request);
  assert.equal(terminal.code,"original");assert.equal(terminal.revision,2);
  assert.deepEqual(terminal.evidence.originalPaymentDispatch,original.evidence.originalPaymentDispatch);
  assert.deepEqual(terminal.evidence.originalAuthorization,original.evidence.originalAuthorization);
  assert.equal((await recovery.commandStatus({...request,commandCode:"original"})).status,"COMPLETED");
});

test("historical closure reads original Order entries including partial retirement, rejects raced changes and retains the original count",async t=>{
  const {request,order}=fixture(t);
  const scope={tenant:request.tenant,ownerId:request.ownerId,enterpriseCode:request.enterpriseCode,cartCode:"cart"};
  const cart={...scope,code:"cart",merchantScope:request.merchantScope,status:"ACTIVE",active:true};
  const entries=["first","second"].map((code,i)=>({...scope,code,productCode:"product"+i,sku:"sku"+i,quantity:"1",revision:i,
    status:i?"ACTIVE":"REMOVED",active:Boolean(i)}));
  const orderLines=entries.map(e=>({...scope,code:"order:"+e.code,orderCode:order.code,productCode:e.productCode,sku:e.sku,
    quantity:e.quantity,idempotencyKey:"original:order-entry:"+e.code,status:"PLACED"}));
  const read=rows=>({get:async r=>{const found=rows.filter(row=>Object.entries(r.query).every(([k,v])=>row[k]===v));
    return {code:"SUC_FIND_00000",count:found.length,result:clone(found)};}});
  SERVICE.DefaultCartService=read([cart]);SERVICE.DefaultCartEntryService=read(entries);SERVICE.DefaultCommerceOrderEntryService=read(orderLines);
  let adopted=0,finished=0,race=false;
  SERVICE.DefaultCartOperationService={retainedCheckoutClaim:async()=>undefined,
    adoptPlacedCheckoutClaim:async(r,code,originals)=>{assert.equal(code,"order");assert.deepEqual(originals,["first","second"]);
      adopted++;if(race) entries[1].quantity="99";return {cartCode:"cart",orderCode:code};},
    finishCheckoutClaim:async()=>{finished++;cart.status="PLACED";cart.active=false;
      for(const e of entries){e.status="REMOVED";e.active=false;}return {cartCode:"cart",cartClosed:true,orderedEntryCount:2};}};
  entries.push({...entries[1],code:"unrelated"});
  await assert.rejects(ports.closeCart(request),/unordered/);assert.equal(adopted,0);entries.pop();
  race=true;await assert.rejects(ports.closeCart(request),/differs/);assert.equal(finished,0);
  race=false;entries[1].quantity="1";
  const closed=await ports.closeCart(request);assert.equal(closed.orderedEntryCount,2);assert.equal(finished,1);
  const again=await ports.closeCart(request);assert.deepEqual(again,closed);assert.equal(finished,1);
});

test("creating unrelated read ports needs no Cart owner while writing through the standard port requires the real one",t=>{
  const {publicPorts}=fixture(t);
  const original=publicPorts.cartWrites;
  assert.equal(original,SERVICE.DefaultCartOperationService);
  delete SERVICE.DefaultCartOperationService;
  const independent=ports.create();
  assert.equal(typeof independent.findPlacement,"function");
  assert.equal(typeof independent.resolvePlacementOrigin,"function");
  assert.throws(()=>independent.cartWrites,/Cart placement authority is unavailable/);
});
