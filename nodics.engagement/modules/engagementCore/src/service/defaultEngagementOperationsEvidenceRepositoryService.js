/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
/**
 * @module engagementCore/src/service/defaultEngagementOperationsEvidenceRepositoryService
 * @description Persists tenant-scoped batch, export, and repair execution evidence through generated internal model services.
 * @layer service
 * @owner engagementCore
 * @override A later active module can extend DefaultEngagementOperationsEvidenceRepositoryService through the service loader using the same artifact name.
 */
module.exports = {
    /** Validates the generated owner acknowledgment before using its result. */
    evidenceResult: function (response) {
        if (!response || !/^SUC_/.test(response.code || '') || response.error ||
            response.success === false || response.acknowledged === false ||
            (response.errors !== undefined && (!Array.isArray(response.errors) || response.errors.length))) {
            throw new CLASSES.NodicsError('ERR_ENG_00007', 'Engagement persistence evidence is unavailable');
        }
        return response.result;
    },
    /** Preserves the admitted caller and the exact tenant on every generated model call. */
    context: function (request, tenant) {
        const auth = request?.authData;
        if (typeof tenant !== 'string' || !tenant || request?.tenant !== tenant ||
            auth?.tenant !== tenant || !Array.isArray(auth.userGroups) || !auth.userGroups.length) {
            throw new CLASSES.NodicsError('ERR_ENG_00007', 'Engagement evidence requires the authenticated tenant');
        }
        return { tenant, authData: auth };
    },

    /** Finds one tenant-scoped batch receipt by idempotency key. */
    findBatch: async function (tenant, idempotencyKey, request) {
        if (typeof idempotencyKey !== 'string' || !idempotencyKey.trim()) {
            throw new CLASSES.NodicsError('ERR_ENG_00007', 'Engagement batch replay requires its original key');
        }
        const response = await SERVICE.DefaultEngagementBatchRunService.get({
            ...this.context(request, tenant), query: { tenant, idempotencyKey }, searchOptions: { pageSize: 2, pageNumber: 1 }
        });
        const rows = this.evidenceResult(response);
        if (!Array.isArray(rows) || rows.length > 1 ||
            (response.count !== undefined && response.count !== rows.length) ||
            rows.some(row => row?.tenant !== tenant || row?.idempotencyKey !== idempotencyKey)) {
            throw new CLASSES.NodicsError('ERR_ENG_00007', 'Engagement batch replay evidence is ambiguous');
        }
        return rows[0];
    },

    /** Saves through the generated owner and checks the original receipt coordinates before treating it as recorded. */
    saveEvidence: async function (service, model, request) {
        const expected = Object.fromEntries(['tenant','code','idempotencyKey','domainType','domainCode','operation',
            'status','checksum','correlationId','requestedBy','approvedBy','recordCount','succeeded','failed','total','cursor']
            .filter(key => model[key] !== undefined).map(key => [key, model[key]]));
        const response = await service.save({ ...this.context(request, model.tenant), model });
        const row = this.evidenceResult(response);
        if (!row || typeof row !== 'object' || Array.isArray(row) ||
            Object.entries(expected).some(([key, value]) => row[key] !== value)) {
            throw new CLASSES.NodicsError('ERR_ENG_00007', 'Engagement receipt identity is unconfirmed');
        }
        return row;
    },

    /** Persists one resumable batch receipt. */
    saveBatch: function (value, request) {
        return this.saveEvidence(SERVICE.DefaultEngagementBatchRunService, value, request);
    },

    /** Persists masked export evidence while returning approved rows only to the caller. */
    saveExport: async function (value, request) {
        const { rows, ...model } = value;
        const evidence = await this.saveEvidence(SERVICE.DefaultEngagementExportEvidenceService, model, request);
        return { ...value, evidence };
    },

    /** Persists one governed repair outcome. */
    saveRepair: async function (value, request) {
        const { repairedAt, ...model } = value;
        return this.saveEvidence(SERVICE.DefaultEngagementRepairCaseService, model, request);
    },

    /** Persists one privacy execution outcome. */
    savePrivacy: async function (value, request) {
        return this.saveEvidence(SERVICE.DefaultEngagementPrivacyCaseService, value, request);
    }
};
