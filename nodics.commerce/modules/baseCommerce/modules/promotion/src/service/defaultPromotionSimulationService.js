/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';

/**
 * @module promotion/src/service/defaultPromotionSimulationService
 * @description Simulates deterministic promotion priority, exclusion, stacking, coupon, and budget eligibility without mutating redemption state.
 * @layer service
 * @owner promotion
 * @override Customer modules may extend condition evaluators while retaining non-mutating simulation and reason evidence.
 */
const decimal = require('../../../../../../../nodics.foundation/modules/nCommon/src/utils/exactAmount');
const numericFormat = new Intl.NumberFormat('en-US', { useGrouping: false, maximumSignificantDigits: 21 });

module.exports = {
    /** Accepts historical finite numeric operands and canonical decimal strings without rounding stored amounts. */
    operand: function (value) {
        if (typeof value !== 'number') return value;
        if (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value))) {
            throw new Error('An exact decimal representation is required');
        }
        return numericFormat.format(value);
    },

    /** A missing or malformed amount cannot satisfy a monetary eligibility condition. */
    comparison: function (left, right) {
        try {
            const exact = global.SERVICE?.DefaultExactAmountService || decimal;
            return exact.compare(this.operand(left), this.operand(right));
        } catch {
            return undefined;
        }
    },

    /** Evaluates configured conditions against a bounded commerce context. */
    eligible: function (promotion, context, now) {
        const service = this || module.exports;
        let conditions = promotion.conditions || {};
        let time = (now || new Date()).getTime();
        if (promotion.status !== 'ACTIVE') return 'INACTIVE';
        if (promotion.validFrom && new Date(promotion.validFrom).getTime() > time) return 'NOT_STARTED';
        if (promotion.validTo && new Date(promotion.validTo).getTime() <= time) return 'EXPIRED';
        if (conditions.minimumSubtotal !== undefined && !(service.comparison(context.subtotal, conditions.minimumSubtotal) >= 0)) return 'MINIMUM_SUBTOTAL';
        if (conditions.customerGroups !== undefined && (!Array.isArray(conditions.customerGroups) ||
            typeof context.customerGroup !== 'string' || !context.customerGroup.trim() ||
            !conditions.customerGroups.includes(context.customerGroup))) return 'CUSTOMER_GROUP';
        if (Array.isArray(conditions.productCodes) && !(context.productCodes || []).some(code => conditions.productCodes.includes(code))) return 'PRODUCT';
        if (conditions.couponRequired === true && !context.couponCode) return 'COUPON_REQUIRED';
        if (promotion.budget && !(service.comparison(promotion.budget.spent === undefined ? '0' : promotion.budget.spent, promotion.budget.limit) < 0)) return 'BUDGET_EXHAUSTED';
        return 'ELIGIBLE';
    },

    /** Both rule owners must explicitly permit each other. A missing list is non-stackable. */
    compatible: function (left, right) {
        const allows = (a, b) => a.actions?.exclusive !== true && Array.isArray(a.actions?.compatiblePromotionCodes) &&
            a.actions.compatiblePromotionCodes.includes(b.code);
        return left.code !== right.code && allows(left, right) && allows(right, left);
    },

    /**
     * Allocate mutually compatible benefits in selection order against the remaining exact subtotal.
     * @param {Object} context Selected currency and subtotal.
     * @param {Array} selected Policies already evaluated by this simulation.
     * @returns {Object|undefined} Non-settling per-policy amounts. Missing/unsupported monetary terms never imply a quote.
     */
    allocations: function (context, selected) {
        if (selected.length < 2 || !/^[A-Z]{3}$/.test(context.currency || '') ||
            new Set(selected.map(row => row.code)).size !== selected.length) return;
        const operation = global.SERVICE?.DefaultPromotionOperationService;
        if (typeof operation?.discountAmount !== 'function') return;
        try {
            const subtotal = decimal.normalize(this.operand(context.subtotal));
            if (decimal.compare(subtotal, '0') < 0) return;
            let remaining = subtotal, total = '0';
            const lines = [];
            for (const promotion of selected) {
                const action = promotion.actions;
                if (!action || !['PERCENT','AMOUNT','FIXED'].includes(action.discountType) ||
                    [promotion.currency, action.currency, promotion.budget?.currency].some(value =>
                        value !== undefined && value !== context.currency)) return;
                const percent = action.discountType === 'PERCENT';
                const value = decimal.normalize(this.operand(percent ? action.discountValue ?? action.percent : action.discountAmount));
                if (decimal.compare(value, '0') <= 0 || percent && decimal.compare(value, '100') > 0) return;
                const requested = decimal.normalize(operation.discountAmount({ subtotal:remaining },
                    { ...action, ...(percent ? { discountValue:value } : { discountAmount:value }) }));
                const amount = decimal.compare(requested, remaining) > 0 ? remaining : requested;
                if (promotion.budget && decimal.compare(decimal.add(this.operand(promotion.budget.spent ?? '0'), amount),
                    this.operand(promotion.budget.limit)) > 0) return;
                lines.push({ promotionCode:promotion.code, revision:promotion.revision, basis:remaining, amount });
                total = decimal.add(total, amount);
                remaining = decimal.add(remaining, decimal.multiply(amount, '-1'));
            }
            return { mode:'SIMULATION', currency:context.currency, subtotal, total, remaining, lines };
        } catch { return; }
    },

    /** Returns selected promotions and full explainability without redemption side effects. */
    simulate: function (request, promotions) {
        if (!request || !request.tenant) throw new Error('Tenant-scoped promotion simulation is required');
        let candidates = (promotions || []).filter(item => item.tenant === request.tenant).sort((left, right) => Number(right.priority || 0) - Number(left.priority || 0) || String(left.code).localeCompare(String(right.code)));
        let selected = [];
        let excludedGroups = new Set();
        let explanation = candidates.map(promotion => {
            let reason = this.eligible(promotion, request.context || {}, request.now);
            let exclusionGroup = promotion.actions && promotion.actions.exclusionGroup;
            if (reason === 'ELIGIBLE' && exclusionGroup && excludedGroups.has(exclusionGroup)) reason = 'EXCLUDED_BY_HIGHER_PRIORITY';
            if (reason === 'ELIGIBLE' && promotion.actions?.exclusive !== true &&
                selected.some(prior => !this.compatible(prior, promotion))) reason = 'NOT_STACKABLE';
            if (reason === 'ELIGIBLE') {
                selected.push(promotion);
                if (exclusionGroup) excludedGroups.add(exclusionGroup);
                if (promotion.actions && promotion.actions.exclusive === true) excludedGroups.add('*');
            }
            return { promotionCode: promotion.code, eligible: reason === 'ELIGIBLE', reason: reason, priority: promotion.priority };
        });
        if (excludedGroups.has('*') && selected.length > 1) {
            let exclusive = selected.find(item => item.actions && item.actions.exclusive === true);
            selected = exclusive ? [exclusive] : selected;
            explanation.forEach(item => { if (exclusive && item.promotionCode !== exclusive.code && item.eligible) { item.eligible = false; item.reason = 'EXCLUDED_BY_EXCLUSIVE_PROMOTION'; } });
        }
        const allocation = this.allocations(request.context || {}, selected);
        return { mode: 'SIMULATION', mutationPerformed: false, selected, explanation, ...(allocation ? { allocation } : {}) };
    }
};
