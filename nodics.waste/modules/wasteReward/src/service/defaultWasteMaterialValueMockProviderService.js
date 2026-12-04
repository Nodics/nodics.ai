/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module wasteReward/service/defaultWasteMaterialValueMockProviderService
 * @description Reads explicitly governed simulation evidence through existing Waste persistence.
 * Never calls a registry or executes payment. Owner commands retain authorization and settlement.
 * @owner wasteReward @layer service
 * @override Preserve synthetic provenance, tenant/qualification isolation and owner admission.
 */
module.exports = {
    /** Returns the effective evidence owner without changing state. */
    owner: function () { return SERVICE.DefaultWasteMaterialValueAssessmentService; },
    /** Builds an unambiguous simulation reference; code is a governed record identity. */
    reference: function (code) { return { module: 'wasteReward', schema: 'wasteMaterialValueMockEvidence', code }; },

    /** Reads the approved valuation root, or the only active root for the legacy tenant-local selection. */
    activeQualification: async function (request, selected) {
        const owner = this.owner();
        if (selected) owner.reference(selected);
        const query = { active: true, synthetic: true, 'evidence.kind': 'valuation',
            ...(selected ? { code: selected.code } : {}) };
        const page = await owner.store().page('wasteMaterialValueMockEvidence', request, query, 1, 2);
        const record = page.items[0];
        if (page.total !== 1 || page.items.length !== 1 || record?.active !== true || record.synthetic !== true ||
            record.evidence?.kind !== 'valuation' || record.evidence.synthetic !== true ||
            (record.tenant !== undefined && record.tenant !== request.tenant) ||
            !owner.same(record.qualificationRef, this.reference(record.code)) ||
            (selected && !owner.same(record.qualificationRef, selected)))
            owner.fail('UNAVAILABLE', 'One active tenant-local valuation qualification is required');
        return owner.reference(record.qualificationRef);
    },
    /**
     * Reads one governed simulation record; rejects disabled, aborted or foreign evidence.
     * @param {object} reference Exact owner-local mock evidence reference.
     * @param {object} context Trusted provider context from the owner, including tenant and qualification.
     * @returns {Promise<object>} Detached synthetic evidence; never writes or falls back.
     * @override Retain all gates when customizing record retrieval.
     */
    read: async function (reference, context) {
        const owner = this.owner();
        const { request, derived, approvedQualification, assertCurrent } = owner.mockContext(context);
        const selected = derived ? await this.activeQualification(request, approvedQualification) : context.qualificationRef;
        if (!owner.same(context.qualificationRef, selected))
            owner.fail('UNAVAILABLE', 'Simulation provider qualification changed');
        owner.reference(reference);
        if (reference.module !== 'wasteReward' || reference.schema !== 'wasteMaterialValueMockEvidence')
            owner.fail('EVIDENCE', 'Only owner-local mock evidence is admitted');
        const record = await owner.store().one('wasteMaterialValueMockEvidence', request, reference.code);
        if (context.signal.aborted || !record || record.synthetic !== true || (derived && record.active !== true) ||
            (record.tenant !== undefined && record.tenant !== request.tenant) ||
            !owner.same(record.qualificationRef, context.qualificationRef) ||
            !record.evidence || Object.getPrototypeOf(record.evidence) !== Object.prototype ||
            record.evidence.synthetic !== true)
            owner.fail('EVIDENCE', 'Qualified synthetic evidence is required');
        if (derived && !owner.same(record.evidence.kind === 'valuation' ? reference : record.evidence.valuationRef, selected))
            owner.fail('EVIDENCE', 'Mock evidence does not bind the selected valuation');
        await assertCurrent();
        return owner.copy(record.evidence);
    },
    /**
     * Returns recorded simulated valuation; policy, accepted receipts and beneficiaries remain owner-validated.
     * @returns {Promise<object>} Existing readValuation contract, explicitly synthetic.
     */
    readValuation: async function (input, context) {
        const evidence = await this.read(input.evidenceRef, context);
        if (evidence.kind !== 'valuation') this.owner().fail('EVIDENCE', 'Mock valuation evidence is required');
        const reference = this.reference(input.evidenceRef.code);
        return { ...evidence, synthetic: true, valuationRef: reference, confirmationRef: reference };
    },
    /**
     * Returns only recorded payment coverage; never infers payment from a valuation or release request.
     * @returns {Promise<object>} Existing readPayment contract; settlement still checks all exact bindings.
     */
    readPayment: async function (input, context) {
        const evidence = await this.read(input.evidenceRef, context);
        if (evidence.kind !== 'payment') this.owner().fail('EVIDENCE', 'Mock payment evidence is required');
        const reference = this.reference(input.evidenceRef.code);
        if (!this.owner().same(evidence.batchRef, input.batchRef) ||
            !this.owner().same(evidence.valuationRef, input.valuationRef) ||
            evidence.valuationRef?.module !== 'wasteReward' ||
            evidence.valuationRef?.schema !== 'wasteMaterialValueMockEvidence')
            this.owner().fail('EVIDENCE', 'Mock payment does not match simulated valuation');
        return { ...evidence, synthetic: true, paymentRef: reference, confirmationRef: reference };
    }
};
