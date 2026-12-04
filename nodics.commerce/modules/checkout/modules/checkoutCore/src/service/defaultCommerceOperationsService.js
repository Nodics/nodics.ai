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
 * @module checkoutCore/src/service/defaultCommerceOperationsService
 * @description Creates bounded capacity, retry, recovery, compatibility, and migration evidence.
 * @layer service
 * @owner checkoutCore
 * @override A later active module can extend DefaultCommerceOperationsService through the service loader using the same artifact name.
 */
module.exports = {
    /** Admits exact, safe integers including numeric text from operational inputs. */
    integer: function (value, minimum) {
        const number = typeof value === 'string' && /^-?\d+$/u.test(value) ? Number(value) : value;
        if (!Number.isSafeInteger(number) || number < minimum) throw new Error('Invalid Commerce operations bound');
        return number;
    },
    /** Clamps the requested page size to the configured operation limit. */
    pageSize: function (requested, maximum) {
        const cap = this.integer(maximum ?? 100, 1);
        const size = this.integer(requested === 0 || requested === '' ? 50 : (requested ?? 50), Number.MIN_SAFE_INTEGER);
        return Math.max(1, Math.min(size, cap));
    },
    /** Calculates a bounded exponential retry decision. @param {number} attempt Attempt number. @param {Object} policy Retry policy. @returns {Object} Retry evidence. */
    retry: function (attempt, policy = {}) {
        const current = this.integer(attempt, 1), maximum = this.integer(policy.maximumAttempts ?? 5, 1);
        const base = this.integer(policy.baseDelayMs ?? 250, 0), limit = this.integer(policy.maximumDelayMs ?? 30000, 0);
        const retryable = current < maximum;
        return { attempt, retryable, delayMs: retryable ? (base === 0 ? 0 : Math.min(base * 2 ** (current - 1), limit)) : undefined };
    },
    /** Creates a hashed recovery checkpoint. @param {Object} request Workload position. @returns {Object} Immutable checkpoint. */
    checkpoint: function (request) {
        if (![request?.tenant, request?.workload, request?.partitionKey].every(value => typeof value === 'string' && value.trim())) {
            throw new Error('Tenant workload checkpoint is required');
        }
        const revision = this.integer(request.revision ?? 0, 0);
        if (!Number.isSafeInteger(revision + 1)) throw new Error('Commerce checkpoint revision is exhausted');
        const source = { tenant: request.tenant, workload: request.workload, partitionKey: request.partitionKey, cursor: request.cursor,
            processedCount: this.integer(request.processedCount ?? 0, 0), failedCount: this.integer(request.failedCount ?? 0, 0) };
        return Object.freeze(Object.assign(source, { status: source.failedCount > 0 ? 'PARTIAL' : 'CURRENT', revision: revision + 1, sourceHash: crypto.createHash('sha256').update(JSON.stringify(source)).digest('hex'), correlationId: request.correlationId, checkpointedAt: request.now || new Date() }));
    },
    /** Classifies a proposed contract change. @param {Object} current Current contract. @param {Object} proposed Proposed contract. @returns {Object} Compatibility record. */
    compatibility: function (current, proposed) {
        if (![current?.contractType, current?.contractCode, current?.version, proposed?.contractCode, proposed?.version]
            .every(value => typeof value === 'string' && value.trim())) throw new Error('Commerce contract identity and version are required');
        const currentMajor = this.integer(current.major, 0), proposedMajor = this.integer(proposed.major, 0);
        const breaking = current.contractCode !== proposed.contractCode || proposedMajor > currentMajor ||
            (proposed.contractType !== undefined && proposed.contractType !== current.contractType);
        return Object.freeze({ contractType: current.contractType, contractCode: current.contractCode, version: proposed.version, compatibility: breaking ? 'BREAKING' : proposed.deprecated ? 'DEPRECATED' : 'COMPATIBLE', successorVersion: proposed.successorVersion, evidence: { currentVersion: current.version, proposedVersion: proposed.version } });
    },
    /** Creates dry-run, cutover, or quarantine migration evidence. @param {Object} request Migration request. @param {Object} source Source record. @returns {Object} Migration record. */
    migration: function (request, source) {
        if (![request?.tenant, request?.sourceModule, request?.sourceSchema, request?.targetModule,
            request?.targetSchema, request?.mappingVersion, source?.code].every(value => typeof value === 'string' && value.trim()) ||
            (source.tenant !== undefined && source.tenant !== request.tenant) ||
            (request.authData?.tenant !== undefined && request.authData.tenant !== request.tenant)) {
            throw new Error('Matching tenant and Commerce migration source and target are required');
        }
        const strategy = request.strategy ?? 'DRY_RUN';
        if (!['DRY_RUN', 'CUTOVER', 'ROLLBACK'].includes(strategy) || (request.errors !== undefined && !Array.isArray(request.errors))) {
            throw new Error('Invalid Commerce migration evidence');
        }
        const canonical = JSON.stringify(source);
        return Object.freeze({ tenant: request.tenant, sourceModule: request.sourceModule, sourceSchema: request.sourceSchema, sourceCode: source.code, targetModule: request.targetModule, targetSchema: request.targetSchema, targetCode: request.targetCode, sourceHash: crypto.createHash('sha256').update(canonical).digest('hex'), mappingVersion: request.mappingVersion, strategy, status: request.errors && request.errors.length ? 'QUARANTINED' : request.strategy === 'CUTOVER' ? 'MIGRATED' : 'VALIDATED', errors: structuredClone(request.errors || []), correlationId: request.correlationId });
    },
    /** Compares source and restored manifests. @param {Object} source Source manifest. @param {Object} restored Restored manifest. @returns {Object} Restore verification. */
    restore: function (source, restored) {
        if (typeof source?.tenant !== 'string' || !source.tenant.trim() || source.tenant !== restored?.tenant)
            throw new Error('Tenant-scoped restore manifests are required');
        const keys = ['orders', 'payments', 'shipments', 'lifecycleRequests', 'history'];
        const count = (counts, key) => {
            if (!counts || !Object.hasOwn(counts, key)) return undefined;
            const value = counts[key];
            const number = typeof value === 'string' && /^\d+$/u.test(value) ? Number(value) : value;
            return Number.isSafeInteger(number) && number >= 0 ? number : undefined;
        };
        const mismatches = keys.filter(key => {
            const expected = count(source.counts, key);
            return expected === undefined || expected !== count(restored.counts, key);
        });
        if (typeof source.checksum !== 'string' || !source.checksum.trim() || source.checksum !== restored.checksum)
            mismatches.push('checksum');
        return Object.freeze({ status: mismatches.length ? 'DRIFTED' : 'VERIFIED', mismatches, sourceCheckpoint: source.checkpoint, restoredCheckpoint: restored.checkpoint });
    }
};
