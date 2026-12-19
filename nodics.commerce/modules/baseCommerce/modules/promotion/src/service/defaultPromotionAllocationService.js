/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module defaultPromotionAllocationService
 * @description Allocate compatible unfunded offers to priced Cart lines and recheck the retained full-refund evidence.
 * @owner promotion
 * @layer service
 * @override Preserve the signed actor, existing permissions, owner checks and exact replay.
 */
const same = require("node:util").isDeepStrictEqual;
const exact = require("../../../../../../../nodics.foundation/modules/nCommon/src/utils/exactAmount");
module.exports = {
  /** Use ISO currency minor units. Do not round a seller's source prices. */
  money: function (currency) {
    if (!Intl.supportedValuesOf("currency").includes(currency)) throw Error("Unknown pricing currency");
    const digits = new Intl.NumberFormat("en",{style:"currency",currency}).resolvedOptions().maximumFractionDigits;
    const scale = 10n ** BigInt(digits);
    return {
      units(value) {
        const decimal = exact.normalize(String(value));
        const [whole,part=""] = decimal.split(".");
        if (decimal.startsWith("-") || /[1-9]/.test(part.slice(digits))) throw Error("Invalid line amount");
        return BigInt(whole)*scale + BigInt(part.slice(0,digits).padEnd(digits,"0"));
      },
      format(value) {
        return exact.normalize(String(value/scale)+(digits ? "."+String(value%scale).padStart(digits,"0") : ""));
      }
    };
  },
  /** Only fresh, mutually stackable monetary rules without a second debit owner can settle as one receipt. */
  issue: function (request,policies,selection) {
    const data=request.payload || request, entries=request.pricedEntries;
    if (!Array.isArray(entries) || !Array.isArray(policies) || policies.length<2 || selection.coupon ||
        data.couponCode || request.couponCode || selection.promotion!==policies[0]) return;
    const currency=data.currency || request.currency;
    const simulation=SERVICE.DefaultPromotionSimulationService;
    if (policies.some((p,i)=>p.status!=="ACTIVE" || p.tenant!==request.tenant ||
        !p.code || !Number.isSafeInteger(p.revision) || p.revision<0 ||
        p.budget || p.budgetAdmission || p.conditions?.couponRequired || p.actions?.couponRequired ||
        p.conditions?.customerGroups!==undefined || !request.enterpriseCode || !request.storeCode || !request.ownerId ||
        p.enterpriseCode && p.enterpriseCode!==request.enterpriseCode ||
        SERVICE.DefaultPromotionOperationService.couponRequired(p) ||
        !["PERCENT","AMOUNT","FIXED"].includes(p.actions?.discountType) ||
        [p.currency,p.actions.currency].some(c=>c!==undefined && c!==currency) ||
        policies.slice(0,i).some(other=>!simulation.compatible(other,p) ||
          (p.actions.exclusionGroup && p.actions.exclusionGroup===other.actions.exclusionGroup)))) return;
    const {units,format}=this.money(currency);
    const lines=entries.map(({code,productCode,quantity,priceDecision})=>{
      if (!code || typeof code!=="string" || !productCode || !Number.isSafeInteger(Number(quantity)) ||
          Number(quantity)<=0 || (priceDecision?.currency && priceDecision.currency!==currency)) throw Error("Invalid priced entry");
      const gross=units(priceDecision.totalAmount);
      return {code,productCode,quantity,gross,remaining:gross,benefits:[]};
    }).sort((a,b)=>a.code===b.code?0:a.code<b.code?-1:1);
    const subtotal=units(data.subtotal ?? request.subtotal);
    if (!lines.length || new Set(lines.map(l=>l.code)).size!==lines.length ||
        lines.reduce((sum,l)=>sum+l.gross,0n)!==subtotal) throw Error("Priced entries changed");
    const benefits=[];
    for (const p of policies) {
      const productCodes=p.conditions?.productCodes;
      const eligible=lines.filter(l=>l.remaining>0n && (productCodes===undefined ||
        Array.isArray(productCodes) && productCodes.includes(l.productCode)));
      const basis=eligible.reduce((sum,l)=>sum+l.remaining,0n);
      if (!basis) return;
      const action=p.actions;
      let amount;
      if (action.discountType==="PERCENT") {
        const rate=exact.normalize(String(action.discountValue ?? action.percent));
        if (exact.compare(rate,"100")>0 || exact.compare(rate,"0")<=0) return;
        const denominator=100n*10n**BigInt(rate.split(".")[1]?.length || 0);
        amount=(basis*BigInt(rate.replace(".",""))+denominator/2n)/denominator;
      } else amount=units(action.discountAmount);
      if (amount>basis) amount=basis;
      if (!amount) return;
      const split=eligible.map(line=>({line,share:line.remaining*amount/basis,rest:line.remaining*amount%basis}));
      let extra=amount-split.reduce((sum,v)=>sum+v.share,0n);
      // Stable sort retains the entry code tie-breaker. The remainder is less than the number of lines.
      for (const part of split.sort((a,b)=>a.rest===b.rest?0:a.rest>b.rest?-1:1)) {
        const share=part.share+(extra>0n?1n:0n);
        if (extra>0n) extra--;
        part.line.remaining-=share;
        part.line.benefits.push({promotionCode:p.code,amount:format(share)});
      }
      benefits.push({promotionCode:p.code,revision:p.revision,basis:format(basis),amount:format(amount)});
    }
    const net=lines.reduce((sum,l)=>sum+l.remaining,0n);
    return {mode:"PRICED",currency,enterpriseCode:request.enterpriseCode,storeCode:request.storeCode,
      cartCode:data.cartCode || request.cartCode,ownerId:request.ownerId,subtotal:format(subtotal),
      total:format(subtotal-net),remaining:format(net),benefits,
      lines:lines.map(({gross,remaining,...rest})=>({...rest,gross:format(gross),net:format(remaining)}))};
  },
  /** Full refunds restore the original line shares in reverse priority. Never reprice against today's rules. */
  refund: function (order,entries) {
    const a=order.evidence.promotionAllocation;
    const {units}=this.money(order.currency);
    if (a.mode!=="PRICED" || a.currency!==order.currency || a.cartCode!==order.cartCode ||
        a.ownerId!==order.ownerId || a.enterpriseCode!==order.enterpriseCode ||
        units(a.total)!==units(order.promotionDiscountAmount) || units(a.subtotal)!==units(order.subtotalAmount) ||
        units(a.remaining)+units(a.total)!==units(a.subtotal) ||
        units(a.remaining)+units(order.taxAmount)!==units(order.totalAmount) ||
        a.lines.length!==entries.length || new Set(a.lines.map(l=>l.code)).size!==entries.length ||
        a.benefits.length<2 || new Set(a.benefits.map(b=>b.promotionCode)).size!==a.benefits.length ||
        a.benefits.reduce((sum,b)=>sum+units(b.amount),0n)!==units(a.total) ||
        a.lines.reduce((sum,line)=>sum+units(line.gross),0n)!==units(a.subtotal))
      throw Error("Original promotion total unavailable");
    for (const line of a.lines) {
      const entry=entries.find(e=>e.code===order.code+":"+line.code);
      if (entry?.orderCode!==order.code || entry.productCode!==line.productCode ||
          String(entry.quantity)!==String(line.quantity) || !same(entry.evidence.promotionAllocation,line) ||
          units(entry.evidence.lineAmount)!==units(line.gross) ||
          line.benefits.reduce((sum,b)=>sum+units(b.amount),units(line.net))!==units(line.gross))
        throw Error("Original promotion line unavailable");
    }
    return a.benefits.slice().reverse().map(b=>{
      const lines=a.lines.flatMap(line=>line.benefits.filter(item=>item.promotionCode===b.promotionCode)
        .map(item=>({code:line.code,amount:item.amount})));
      if (lines.reduce((sum,l)=>sum+units(l.amount),0n)!==units(b.amount)) throw Error("Benefit mismatch");
      return {...b,lines};
    });
  }
};
