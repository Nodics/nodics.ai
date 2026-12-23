/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
const crypto = require('crypto');
const utils = require('../utils/utils');
/**
 * @module contactSubmission/src/service/defaultContactHandoffRepositoryService
 * @description Persists content-free provider handoff state for retry and reconciliation recovery.
 * @layer service
 * @owner contactSubmission
 * @override Provider integrations may replace storage while preserving tenant and correlation boundaries.
 */
module.exports = {
    /**
     * Build the service account context used for internal persistence.
     * @returns {Object}
     */
    internalAccess: function () {
        return { userGroups: ['serviceAccountUserGroup'] };
    },
    /**
     * Applies one revision transition through the same exact durable protocol used to claim it.
     * @param {Object} record Selected record.
     * @param {*} query Scoped selection.
     * @param {Object} model Fields supplied for persistence.
     * @returns {Promise<boolean>}
     */
    transition: async function (record, query, model) {
        const response = await SERVICE.DefaultContactHandoffService.update({
            tenant: record.tenant,
            authData: this.internalAccess(),
            internalPersistence: 'DURABLE_JOURNAL',
            options: { upsert: false, recursive: false },
            query: { tenant: record.tenant, code: record.code, ...query },
            model,
        });
        const value = response?.result;
        if (
            !utils.acknowledged(response) ||
            response.code !== 'SUC_UPD_00000' ||
            !utils.acknowledged(value) ||
            value.acknowledged !== true ||
            ![0, 1].includes(value.matchedCount) ||
            value.modifiedCount !== value.matchedCount
        )
            throw utils.unverified();
        return value.modifiedCount === 1;
    },

    /**
     * Convert supplied timestamps to dates while preserving empty values.
     * @param {*} value Input value.
     * @returns {Date|null|undefined}
     */
    dateValue: function (value) {
        return value && !(value instanceof Date) ? new Date(value) : value;
    },

    /**
     * Initialize handoff timestamps and persist the pending delivery record.
     * @param {Object} model Fields supplied for persistence.
     * @returns {Promise}
     */
    create: function (model) {
        let now = new Date();
        let value = Object.assign({ active: true, code: crypto.randomUUID(), created: now, updated: now }, model);
        ['updatedAt', 'nextRetryAt', 'lastAttemptAt', 'completedAt', 'leaseExpiresAt'].forEach(key => {
            value[key] = this.dateValue(value[key]);
        });
        return utils.insertReceipt(SERVICE.DefaultContactHandoffService, this.internalAccess(), value);
    },
    /**
     * Reads one deterministic handoff without treating an unavailable owner as an empty outbox.
     * @param {string} tenant Resolved tenant code.
     * @param {string} code Owner identifier.
     * @returns {Promise}
     */
    findReceipt: function (tenant, code) {
        return utils.readReceipt(SERVICE.DefaultContactHandoffService, this.internalAccess(), { tenant, code });
    },
    /**
     * Recovers a historical Enterprise only from the independently linked original owner records.
     * @param {Object} record Selected record.
     * @returns {Promise<Object|undefined>}
     */
    originalIntake: async function (record) {
        if (!record.contactRequestCode) return undefined;
        const auth = this.internalAccess();
        const tenant = record.tenant;
        const contact = await utils.readReceipt(SERVICE.DefaultContactRequestService, auth, {
            tenant,
            code: record.contactRequestCode,
        });
        if (!contact?.engagementSubmissionCode || !contact.ownerId) return undefined;
        const submission = await utils.readReceipt(SERVICE.DefaultEngagementSubmissionService, auth, {
            tenant,
            code: contact.engagementSubmissionCode,
        });
        if (
            submission?.domainType === 'CONTACT' &&
            submission.domainCode === contact.code &&
            submission.ownerId === contact.ownerId
        )
            return submission;
    },
    /**
     * Returns only an independently verified original Enterprise for a historical handoff.
     * @param {Object} record Selected record.
     * @returns {Promise<string|undefined>}
     */
    originalEnterprise: async function (record) {
        return (await this.originalIntake(record))?.enterprise;
    },
    /**
     * Retrieves a bounded, due-only tenant page under the private generated read contract.
     * @param {string} tenant Resolved tenant code.
     * @param {*} now Evaluation instant.
     * @param {number} limit Maximum number of examples.
     * @param {*} filter Additional eligibility criteria.
     * @param {*} sort Record ordering.
     * @returns {Promise<Array>}
     */
    duePage: async function (tenant, now, limit, filter, sort) {
        const response = await SERVICE.DefaultContactHandoffService.get({
            tenant,
            authData: this.internalAccess(),
            internalPersistence: 'DURABLE_JOURNAL',
            options: { recursive: false, skipItemCache: true },
            query: {
                tenant,
                ...filter,
                $or: [
                    { status: 'PENDING' },
                    { status: 'RETRY_PENDING', nextRetryAt: null },
                    { status: 'RETRY_PENDING', nextRetryAt: { $lte: now } },
                    { status: 'IN_PROGRESS', leaseExpiresAt: { $lte: now } },
                ],
            },
            searchOptions: { pageNumber: 1, pageSize: limit, sort },
        });
        if (
            !utils.acknowledged(response) ||
            (response.code && response.code !== 'SUC_FIND_00000') ||
            !Array.isArray(response.result) ||
            response.result.length > limit ||
            response.result.some(row => row?.tenant !== tenant)
        )
            throw new Error('Contact handoff batch is unavailable');
        return response.result;
    },
    /**
     * Applies signed Enterprise selection before paging; older unbound handoffs need independent original linkage.
     * @param {string} tenant Resolved tenant code.
     * @param {*} now Evaluation instant.
     * @param {number} batchSize Maximum records per recovery run.
     * @param {string} enterpriseCode Selected Enterprise.
     * @returns {Promise<Array>}
     */
    listRecoverable: async function (tenant, now, batchSize, enterpriseCode) {
        if (
            !tenant ||
            !(now instanceof Date) ||
            !Number.isFinite(now.getTime()) ||
            !Number.isSafeInteger(batchSize) ||
            batchSize < 1
        )
            throw new TypeError('Contact handoff batch scope is invalid');
        const sort = { created: 1, code: 1 };
        if (enterpriseCode == null) return this.duePage(tenant, now, batchSize, {}, sort);
        if (typeof enterpriseCode !== 'string' || !enterpriseCode.trim()) throw utils.unverified();
        const rows = await this.duePage(tenant, now, batchSize, { enterpriseCode }, sort);
        if (rows.some(row => row.enterpriseCode !== enterpriseCode)) throw utils.unverified();
        let after;
        while (rows.length < batchSize) {
            const legacy = await this.duePage(
                tenant,
                now,
                batchSize,
                {
                    enterpriseCode: null,
                    created: { $lte: now },
                    ...(after ? { code: { $gt: after } } : {}),
                },
                { code: 1 }
            );
            for (const row of legacy) {
                if (
                    row.enterpriseCode != null ||
                    typeof row.code !== 'string' ||
                    !row.code ||
                    (after && row.code <= after)
                )
                    throw utils.unverified();
                after = row.code;
                if ((await this.originalEnterprise(row)) === enterpriseCode) rows.push(row);
                if (rows.length === batchSize) break;
            }
            if (legacy.length < batchSize) break;
        }
        return rows;
    },
    /**
     * Loads the exact persisted handoff before an authorized operator control.
     * @param {string} tenant Resolved tenant code.
     * @param {string} code Owner identifier.
     * @returns {Promise}
     */
    get: function (tenant, code) {
        return this.findReceipt(tenant, code);
    },
    /**
     * Claims only the original state and revision.
     * @param {Object} record Selected record.
     * @param {string} workerId Lease owner.
     * @param {*} now Evaluation instant.
     * @param {number} leaseMs Claim duration in milliseconds.
     * @param {string} workflowInstanceCode Associated workflow instance.
     * @returns {Promise}
     */
    claim: function (record, workerId, now, leaseMs, workflowInstanceCode) {
        return this.transition(
            record,
            { status: record.status, revision: record.revision },
            {
                status: 'IN_PROGRESS',
                ...(workflowInstanceCode ? { workflowInstanceCode } : {}),
                leaseOwner: workerId,
                leaseExpiresAt: new Date(now.getTime() + leaseMs),
                lastAttemptAt: now,
                updatedAt: now,
                revision: record.revision + 1,
            }
        );
    },
    /**
     * Completes an acknowledged send under its original lease.
     * @param {Object} record Selected record.
     * @param {string} workerId Lease owner.
     * @param {*} result Observed outcome.
     * @param {*} now Evaluation instant.
     * @returns {Promise}
     */
    complete: function (record, workerId, result, now) {
        return this.transition(
            record,
            { status: 'IN_PROGRESS', leaseOwner: workerId, revision: record.revision + 1 },
            {
                status: 'SUCCEEDED',
                ...(result.provider ? { provider: result.provider } : {}),
                externalReference: result.reference,
                attempts: record.attempts + 1,
                revision: record.revision + 2,
                completedAt: now,
                updatedAt: now,
            }
        );
    },
    /**
     * Keeps any uncertain send quarantined under the same lease and revision.
     * @param {Object} record Selected record.
     * @param {string} workerId Lease owner.
     * @param {*} failure Failed attempt state.
     * @param {*} now Evaluation instant.
     * @returns {Promise}
     */
    fail: function (record, workerId, failure, now) {
        return this.transition(
            record,
            { status: 'IN_PROGRESS', leaseOwner: workerId, revision: record.revision + 1 },
            {
                status: failure.status,
                attempts: failure.attempts,
                revision: record.revision + 2,
                nextRetryAt: failure.nextRetryAt,
                lastErrorCode: failure.errorCode,
                updatedAt: now,
            }
        );
    },
    /**
     * Preserves prior send evidence when the operator schedules a new attempt.
     * @param {Object} record Selected record.
     * @param {*} now Evaluation instant.
     * @returns {Promise}
     */
    reset: function (record, now) {
        return this.transition(
            record,
            { status: record.status, revision: record.revision },
            { status: 'RETRY_PENDING', nextRetryAt: now, revision: record.revision + 1, updatedAt: now }
        );
    },
    /**
     * Reconciles a confirmed terminal Workflow result without a new send.
     * @param {Object} record Selected record.
     * @param {*} result Observed outcome.
     * @param {*} now Evaluation instant.
     * @returns {Promise}
     */
    reconciled: function (record, result, now) {
        return this.transition(
            record,
            { status: record.status, revision: record.revision },
            {
                status: 'RECONCILED',
                ...(result.provider ? { provider: result.provider } : {}),
                externalReference: result.reference || record.externalReference,
                completedAt: now,
                revision: record.revision + 1,
                updatedAt: now,
            }
        );
    },
};
