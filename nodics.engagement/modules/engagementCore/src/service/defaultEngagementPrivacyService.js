/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
const crypto = require('crypto');
const lifecycle = require('../utils/utils');
/**
 * @module engagementCore/src/service/defaultEngagementPrivacyService
 * @description Builds purpose-bound exports and legal-hold-aware anonymized records while leaving persistence to domain owners.
 * @layer service
 * @owner engagementCore
 * @override A later active module can extend DefaultEngagementPrivacyService through the service loader using the same artifact name.
 */
module.exports = {
    /** Builds one purpose-bound allow-listed record export. */
    exportRecord: function (record, command, allowedFields) { if (!command.purpose || !command.actorId) throw new Error('privacy purpose and actor are required'); let fields = (command.fields || []).filter(field => (allowedFields || []).includes(field)); if (!fields.length) throw new Error('at least one allowed privacy export field is required'); let data = Object.fromEntries(fields.map(field => [field, record[field]])); return { data: data, fields: fields, checksum: crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex') }; },
    /** Applies legal-hold-aware owner-side anonymization policy. */
    anonymize: function (record, command, policy) { policy = policy || {}; if (!command.purpose || !command.actorId) throw new Error('privacy purpose and actor are required'); if (record.legalHold === true) return { record: record, status: 'DENIED_LEGAL_HOLD', changed: false }; let value = Object.assign({}, record); (policy.removeFields || []).forEach(field => { delete value[field]; }); (policy.redactFields || []).forEach(field => { if (value[field] !== undefined) value[field] = typeof value[field] === 'string' ? '[ANONYMIZED]' : undefined; }); (policy.clearArrayFields || []).forEach(field => { if (value[field] !== undefined) value[field] = []; }); (policy.clearObjectFields || []).forEach(field => { value[field] = {}; }); value.ownerId = policy.anonymousOwner || 'ANONYMIZED'; value.anonymizedAt = command.now || new Date(); value.revision = Number(value.revision || 0) + 1; return { record: value, status: 'COMPLETED', changed: true }; },
    /** Applies a purpose-bound operation to the originally read tenant record through its model owner. */
    applyToOwner: async function (request, record, policy, write, conflictCode) {
        const conflict = () => Object.assign(new Error('privacy record changed or could not be confirmed'), { code: conflictCode });
        if (!request.tenant || record.tenant !== request.tenant || record.code !== request.domainCode ||
            (request.authData?.tenant !== undefined && request.authData.tenant !== request.tenant)) throw conflict();
        const command = { ...request.payload, actorId: request.authData?.principalId || request.authData?.code,
            correlationId: request.correlationId || request.requestId };
        if (command.operation === 'EXPORT') return { record, result: this.exportRecord(record, command, policy.exportFields) };
        if (command.operation !== 'ANONYMIZE') throw Object.assign(new Error('unsupported privacy operation'), { code: 'ERR_ENG_00000' });
        const result = this.anonymize(record, command, policy);
        if (!result.changed) return { record, result };

        const patch = { ownerId: result.record.ownerId, anonymizedAt: result.record.anonymizedAt, revision: result.record.revision };
        const unset = {};
        for (const field of [...policy.redactFields, ...policy.clearArrayFields, ...(policy.clearObjectFields || [])]) {
            if (result.record[field] !== undefined) patch[field] = result.record[field];
            else if (Object.hasOwn(record, field)) unset[field] = '';
        }
        for (const field of policy.removeFields || []) unset[field] = '';
        const alreadyRedacted = record.anonymizedAt && record.ownerId === patch.ownerId &&
            Object.keys(unset).every(field => !Object.hasOwn(record, field)) &&
            policy.redactFields.every(field => record[field] === undefined || record[field] === patch[field]) &&
            policy.clearArrayFields.every(field => record[field] === undefined || (Array.isArray(record[field]) && !record[field].length)) &&
            (policy.clearObjectFields || []).every(field => this.emptyObject(record[field]));
        if (alreadyRedacted) return { record, result: { ...result, record, changed: false } };

        const response = await write({ tenant: request.tenant, authData: request.authData,
            query: { tenant: request.tenant, code: record.code,
                ...(record.enterpriseCode !== undefined && { enterpriseCode: record.enterpriseCode }), legalHold: { $ne: true },
                revision: record.revision === undefined ? { $exists: false } : record.revision },
            model: { $set: patch, ...(Object.keys(unset).length ? { $unset: unset } : {}) },
            options: { upsert: false, returnModified: true } });
        if (!response || [response, response.result].filter(Boolean).some(layer => layer.success === false ||
            layer.acknowledged === false || layer.error || (layer.code && layer.code !== 'SUC_UPD_00000'))) throw conflict();
        const saved = lifecycle.updatedRecord(response, conflictCode);
        if (saved?.tenant !== request.tenant || saved?.enterpriseCode !== record.enterpriseCode || saved?.code !== record.code || saved.revision !== patch.revision ||
            saved.legalHold === true || saved.ownerId !== patch.ownerId || !saved.anonymizedAt ||
            (policy.clearObjectFields || []).some(field => !this.emptyObject(saved[field])) ||
            Object.keys(unset).some(field => Object.hasOwn(saved, field)) ||
            policy.redactFields.some(field => saved[field] !== patch[field]) ||
            policy.clearArrayFields.some(field => patch[field] !== undefined && (!Array.isArray(saved[field]) || saved[field].length))) throw conflict();
        return { record, result: { ...result, record: saved } };
    },
    /** Recognizes the required object field after removal of every source provenance attribute. */
    emptyObject: function (value) {
        return value !== null && typeof value === 'object' && !Array.isArray(value) && !Object.keys(value).length;
    },
    /** Creates bounded audit evidence for one privacy operation. */
    evidence: function (record, operation, command, result) { return { tenant: record.tenant, domainType: command.domainType, domainCode: record.code, operation: operation, purpose: command.purpose, requestedBy: command.actorId, status: result.status || 'COMPLETED', fields: result.fields, checksum: result.checksum, result: { changed: result.changed, revision: result.record && result.record.revision }, correlationId: command.correlationId, executedAt: command.now || new Date() }; }
};
