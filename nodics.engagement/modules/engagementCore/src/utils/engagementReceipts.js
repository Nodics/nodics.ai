/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
const crypto = require('node:crypto');
const conflict = require('./statusDefinitions').ERR_ENG_00003;

/**
 * @module engagementCore/src/utils/engagementReceipts
 * @description Generates stable intake identities and verifies insert-only owner records through primary-majority readback.
 * @layer module
 * @owner engagementCore
 * @override Storage adapters must retain the unique owner key and fail closed on ambiguous evidence.
 */
module.exports = {
    /** Generates an unambiguous identity from normalized owner coordinates. */
    receiptCode: function (kind, values) {
        return kind + '-' + crypto.createHash('sha256').update(JSON.stringify(values)).digest('hex');
    },
    /** Finds an original receipt through a bounded primary-majority provider read. */
    readReceipt: async function (service, authData, query) {
        const response = await service.get({
            tenant: query.tenant, authData, query, internalPersistence: 'DURABLE_JOURNAL',
            options: { recursive: false, skipItemCache: true }, searchOptions: { pageNumber: 1, pageSize: 2 },
        });
        return this.replayRecord(response, query);
    },
    /** Creates a unique owner record and verifies it through independent durable readback. */
    insertReceipt: async function (service, authData, model) {
        const response = await service.save({ tenant: model.tenant, authData, model, internalPersistence: 'DURABLE_JOURNAL',
            options: { insertOnly: true, recursive: false } });
        if (!this.acknowledged(response) || response.code !== 'SUC_SAVE_00000' ||
            response.result?.tenant !== model.tenant || response.result?.code !== model.code) throw this.unverified();
        const record = await this.readReceipt(service, authData, { tenant: model.tenant, code: model.code });
        if (!record) throw this.unverified();
        return record;
    },
    /** A stable fail-closed outcome for ambiguous or unavailable original evidence. */
    unverified: function () {
        return Object.assign(new Error(conflict.message), { code: 'ERR_ENG_00003', responseCode: conflict.code });
    },
    /** Rejects contradictory provider or generated-service outcomes. */
    acknowledged: function (response) {
        return !!response && response.success !== false && response.acknowledged !== false && !response.error &&
            (response.errors === undefined || (Array.isArray(response.errors) && !response.errors.length));
    },
    /** Distinguishes a confirmed empty lookup from an ambiguous or unavailable intake receipt. */
    replayRecord: function (response, query) {
        const rows = response?.result;
        if (this.acknowledged(response) &&
            (!response?.code || response.code === 'SUC_FIND_00000') && Array.isArray(rows) && rows.length <= 1 &&
            (response.count === undefined || response.count === rows.length) &&
            (!rows.length || Object.entries(query).every(([key, value]) => rows[0]?.[key] === value))) return rows[0];
        throw this.unverified();
    }
};
