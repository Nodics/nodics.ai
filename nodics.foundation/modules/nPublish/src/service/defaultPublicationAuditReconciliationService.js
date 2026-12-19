/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nPublish/service/DefaultPublicationAuditReconciliationService
 * @description Rebuilds missing audit projections from the tenant-scoped authoritative publication journals.
 * @layer service
 * @owner publish
 * @override Projects may replace batch selection or observability while preserving journal authority, idempotency, and tenant isolation.
 */
const defaults = require('../../config/properties').publish.reconciliation;

module.exports = {
    /** Initializes publication audit reconciliation. */
    init: function () { return Promise.resolve(true); },
    /** Completes publication audit reconciliation initialization. */
    postInit: function () { return Promise.resolve(true); },
    /** Returns effective bounded reconciliation configuration. */
    getConfiguration: function (tenant) { return (CONFIG.get('publish', tenant) || {}).reconciliation || {}; },
    /** Validates a positive bounded owner value before scanning publication journals. */
    bound: function (value, policy, key) {
        const configured = value !== undefined ? value : policy[key] === undefined ? defaults[key] : policy[key];
        const number = typeof configured === 'string' && configured.trim() ? Number(configured) : configured;
        if (!Number.isSafeInteger(number) || number < 1) throw new CLASSES.NodicsError('ERR_PUB_00001', 'Invalid publication reconciliation ' + key);
        return number;
    },
    /** Resolves the configured publication repository provider. */
    getRepository: function () {
        let reference = ((CONFIG.get('publish') || {}).providers || {}).repositoryProvider;
        let repository = reference && typeof reference === 'object' ? reference : SERVICE[reference];
        if (!repository) throw new CLASSES.NodicsError('ERR_PUB_00001', 'Publication repository provider is unavailable');
        return repository;
    },
    /** Builds the deterministic projection identity for one authoritative journal entry. */
    getAuditCode: function (entry) {
        return entry.publicationCode + '_' + entry.revision + '_' + entry.toState;
    },
    /** Reconciles one bounded tenant-scoped batch without mutating publication state or journals. */
    reconcile: async function (request) {
        request = request || {};
        const config = this.getConfiguration(request.tenant);
        const batchSize = Math.min(this.bound(request.batchSize, config, 'batchSize'), 1000);
        const maxDurationMs = this.bound(request.maxDurationMs, config, 'maxDurationMs');
        let startedAt = Date.now();
        let repository = this.getRepository();
        const { tenant, publicationCode } = request;
        const actor = structuredClone(request.authData);
        const verify = () => {
            if (request.tenant !== tenant || request.publicationCode !== publicationCode ||
                !require('node:util').isDeepStrictEqual(actor, request.authData) || this.getRepository() !== repository)
                throw new CLASSES.NodicsError('ERR_PUB_00001', 'Publication reconciliation scope changed');
        };
        const publications = await repository.list(request, publicationCode ? 1 : batchSize);
        verify();
        let summary = { scanned: 0, journalEntries: 0, missing: 0, restored: 0, failed: 0, timedOut: false, failures: [] };
        for (let publication of publications) {
            if (Date.now() - startedAt >= maxDurationMs) { summary.timedOut = true; break; }
            summary.scanned++;
            const entries = Array.isArray(publication.auditTrail) ? structuredClone(publication.auditTrail) : [];
            summary.journalEntries += entries.length;
            let existing = await repository.getAuditCodes(publication.code, request, entries, batchSize);
            verify();
            for (let entry of entries) {
                if (Date.now() - startedAt >= maxDurationMs) { summary.timedOut = true; break; }
                verify();
                if (existing.has(this.getAuditCode(entry))) continue;
                summary.missing++;
                try {
                    await repository.appendAudit(entry, request);
                    existing.add(this.getAuditCode(entry));
                    summary.restored++;
                } catch (error) {
                    summary.failed++;
                    summary.failures.push({ publicationCode: publication.code, revision: entry.revision,
                        errorCode: error && (error.code || error.name) || 'RECONCILIATION_FAILED' });
                }
            }
            verify();
            if (summary.timedOut) break;
        }
        summary.durationMs = Date.now() - startedAt;
        return summary;
    }
};
