/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
const crypto = require('node:crypto');
/**
 * @module tax/src/service/defaultTaxDecisionEngineService
 * @description Produces exact tax decision evidence from an active policy.
 * @layer service
 * @owner tax
 * @override A later active module can extend DefaultTaxDecisionEngineService through the service loader using the same artifact name.
 */
module.exports = {
/** Calculates from retained policy when the Store has an approved rollout.
 * @returns {Object|Promise<Object>} Pure calculation evidence or governed Store delivery evidence.
 */
decide: function (request, policy, exact) {
    const services = typeof SERVICE === 'undefined' ? undefined : SERVICE;
    const owner = services?.DefaultTaxPublicationService;
    if (typeof owner?.deliveryEnabled !== 'function') {
        if (services?.DefaultModuleService?.isLocalModuleActive?.('publish') === true)
            throw new Error('Tax publication owner is unavailable');
        return this.calculate(request, policy, exact);
    }
    const context = { ...request, authData: structuredClone(request?.authData || {}) };
    const activated = owner.deliveryEnabled(context);
    if (activated === false) return this.calculate(context, policy, exact);
    return Promise.resolve(activated).then(async selected => {
        if (selected !== true) return this.calculate(context, policy, exact);
        const records = await owner.readConfigured(context);
        const policies = records.filter(item => item.schema === 'taxPolicy' && item.policy.status === 'ACTIVE' &&
            (!context.jurisdiction || item.policy.jurisdiction === context.jurisdiction) &&
            (!context.taxCode || item.policy.taxCode === context.taxCode));
        if (policies.length !== 1) throw new Error('Activated tax policy is missing or ambiguous');
        return this.calculate(context, policies[0].policy, exact);
    });
},
/** Pure calculation primitive reused after authorized activated policy resolution. */
calculate: function (request, policy, exact) {
    if (!request || !policy || request.tenant !== policy.tenant || policy.status !== 'ACTIVE') throw new Error('Active tenant tax policy is required');
    const evidence = { tenant: request.tenant, taxCode: policy.taxCode, jurisdiction: policy.jurisdiction, taxableAmount: exact.normalize(request.taxableAmount), taxAmount: exact.multiply(request.taxableAmount, policy.rate), currency: request.currency, rate: exact.normalize(policy.rate), inclusive: Boolean(request.inclusive), policyVersion: String(policy.versionId === undefined ? policy.revision : policy.versionId), correlationId: request.correlationId };
    return Object.freeze(Object.assign(evidence, { sourceHash: crypto.createHash('sha256').update(JSON.stringify(evidence)).digest('hex') }));
} };
