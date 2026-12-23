/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
const crypto = require('crypto');
/**
 * @module contactSubmission/src/service/defaultContactHandoffRecoveryService
 * @description Claims, retries, dead-letters, repairs, and reconciles persisted provider handoffs with bounded concurrency.
 * @layer service
 * @owner contactSubmission
 * @override Customer layers may replace scheduling or adapters while retaining leases, revisions, and provider authority.
 */
const workflowAdapter = require('./defaultProcessHandoffAdapterService');
const ownerDefaults = require('../../config/properties').contactSubmission;
const policyValues = require('../../../engagementCore/src/utils/engagementPolicyValues');

module.exports = {
    /**
     * Read the recovery clock, allowing the caller to supply a consistent instant.
     * @param {Object} request Caller context with clock.
     * @returns {Date}
     */
    now: function (request) {
        return request && request.clock && request.clock.now ? request.clock.now() : new Date();
    },

    /**
     * Read the tenant handoff limits and retry timing.
     * @param {string} tenant Resolved tenant code.
     * @returns {Object}
     */
    configuration: function (tenant) {
        return (CONFIG.get('contactSubmission', tenant) || {}).handoffRecovery || {};
    },

    /**
     * Select the delivery adapter for this handoff and recovery context.
     * @param {*} record Selected record.
     * @param {Object} context Owner dependencies and caller scope.
     * @returns {Object}
     */
    adapter: function (record, context) {
        if (context && context.adapter) return context.adapter;
        if (record.targetType === 'PROCESS') return SERVICE.DefaultProcessHandoffAdapterService;
        let error = new Error('handoff adapter unavailable');
        error.code = 'HANDOFF_ADAPTER_UNAVAILABLE';
        throw error;
    },

    /**
     * Determine whether retry timing or an expired lease permits processing.
     * @param {*} record Selected record.
     * @param {*} now Evaluation instant.
     * @returns {boolean}
     */
    ready: function (record, now) {
        if (record.status === 'PENDING') return true;
        if (record.status === 'RETRY_PENDING') return !record.nextRetryAt || new Date(record.nextRetryAt) <= now;
        return record.status === 'IN_PROGRESS' && record.leaseExpiresAt && new Date(record.leaseExpiresAt) <= now;
    },

    /**
     * Calculate the next retry state from the failure and attempt budget.
     * @param {*} record Selected record.
     * @param {*} error Failure being handled.
     * @param {*} now Evaluation instant.
     * @param {Object} configuration Effective tenant settings.
     * @returns {Object}
     */
    failure: function (record, error, now, configuration) {
        let attempts = Number(record.attempts || 0) + 1;
        let maximum = policyValues.integer(
            configuration.maximumAttempts,
            ownerDefaults.handoffRecovery.maximumAttempts,
            'maximumAttempts'
        );
        if (attempts >= maximum)
            return {
                status: 'DEAD_LETTER',
                attempts: attempts,
                nextRetryAt: now,
                errorCode: error.code || 'HANDOFF_FAILED',
            };
        let delay = Math.min(
            policyValues.integer(
                configuration.maximumBackoffMs,
                ownerDefaults.handoffRecovery.maximumBackoffMs,
                'maximumBackoffMs',
                0
            ),
            policyValues.integer(
                configuration.baseBackoffMs,
                ownerDefaults.handoffRecovery.baseBackoffMs,
                'baseBackoffMs',
                0
            ) * Math.pow(2, Math.max(0, attempts - 1))
        );
        return {
            status: 'RETRY_PENDING',
            attempts: attempts,
            nextRetryAt: new Date(now.getTime() + delay),
            errorCode: error.code || 'HANDOFF_FAILED',
        };
    },
    /**
     * Requires independent original Enterprise evidence whenever an Enterprise-scoped operator requests work.
     * @param {Object} record Selected record.
     * @param {Object} request Contact request with the caller’s scope.
     * @param {*} repository Handoff record reader.
     * @returns {Promise<boolean>}
     */
    scopeMatches: async function (record, request, repository) {
        if (!record || !request.tenant || record.tenant !== request.tenant) return false;
        const auth = request.authData;
        const enterprise = auth?.enterpriseCode ?? auth?.entCode;
        if (
            (auth?.tenant != null && auth.tenant !== record.tenant) ||
            (auth?.entCode != null && auth.entCode !== enterprise)
        )
            return false;
        if (enterprise == null) return record.enterpriseCode == null;
        if (auth.tenant !== record.tenant) return false;
        const original = record.enterpriseCode ?? (await repository.originalEnterprise?.(record));
        return typeof original === 'string' && original.length > 0 && original === enterprise;
    },

    /**
     * Claim and deliver a handoff and record its completion or retry outcome.
     * @param {*} record Selected record.
     * @param {Object} request Contact request in the caller’s scope.
     * @param {Object} context Owner dependencies and caller scope.
     * @returns {Promise}
     * @throws {Error} Missing handoff acknowledgement.
     */
    process: async function (record, request, context) {
        const { repository, configuration, workerId } = context;
        const now = this.now(request);
        if (!this.ready(record, now) || !(await this.scopeMatches(record, request, repository)))
            return { code: record.code, outcome: 'SKIPPED' };
        const lease = policyValues.integer(configuration.leaseMs, ownerDefaults.handoffRecovery.leaseMs, 'leaseMs');
        let adapter, unavailable;
        try {
            adapter = this.adapter(record, context);
        } catch (error) {
            unavailable = error;
        }
        const uncertain = record.lastErrorCode === 'CONTACT_HANDOFF_UNCERTAIN';
        const priorAttempt =
            record.status === 'IN_PROGRESS' ||
            (record.attempts > 0 && !record.lastErrorCode?.startsWith('CONTACT_NOT_SENT:'));
        const definitionCode =
            record.processDefinitionCode ??
            (record.targetType === 'PROCESS'
                ? (await repository.originalIntake?.(record))?.processDefinitionCode
                : undefined);
        const keyedWorkflow =
            !!definitionCode && adapter?.send === workflowAdapter.send && adapter?.call === workflowAdapter.call;
        const repeatable =
            keyedWorkflow &&
            (record.workflowInstanceCode === record.code || (!priorAttempt && !record.workflowInstanceCode));
        if (!(await repository.claim(record, workerId, now, lease, repeatable ? record.code : undefined)))
            return { code: record.code, outcome: 'SKIPPED' };
        let sent = false;
        let result;
        try {
            if (uncertain || (priorAttempt && !repeatable)) {
                throw Object.assign(new Error('Uncertain prior handoff requires owner reconciliation'), {
                    code: 'CONTACT_HANDOFF_UNCERTAIN',
                });
            }
            if (unavailable) throw unavailable;
            if (record.targetType === 'PROCESS' && (typeof definitionCode !== 'string' || !definitionCode.trim())) {
                throw Object.assign(new Error('Original Process definition is unavailable'), {
                    code: 'PROCESS_DEFINITION_UNAVAILABLE',
                });
            }
            sent = true;
            result = await adapter.send(
                {
                    tenant: record.tenant,
                    enterpriseCode: record.enterpriseCode,
                    contactRequestCode: record.contactRequestCode,
                    definitionCode,
                    ...(repeatable ? { instanceCode: record.code } : {}),
                    correlationId: record.correlationId,
                },
                request
            );
            if (!result || typeof result.reference !== 'string' || !result.reference)
                throw new Error('Missing handoff acknowledgement');
        } catch (error) {
            const unchanged = !sent || error.deliveryNotAttempted === true;
            const uncertain = error.code === 'CONTACT_HANDOFF_UNCERTAIN' || (!repeatable && !unchanged);
            const failure = this.failure(record, error, now, configuration);
            if (uncertain) {
                failure.status = 'DEAD_LETTER';
                failure.errorCode = 'CONTACT_HANDOFF_UNCERTAIN';
            } else if (unchanged)
                failure.errorCode = 'CONTACT_NOT_SENT:' + String(error.code || 'UNAVAILABLE').slice(0, 96);
            const persisted = await repository.fail(record, workerId, failure, this.now(request));
            return {
                code: record.code,
                outcome: persisted ? failure.status : 'LOST_LEASE',
                errorCode: failure.errorCode,
            };
        }
        // An uncertain acknowledgement leaves the original claim intact. It never becomes a second send.
        const completed = await repository.complete(record, workerId, result, this.now(request));
        return {
            code: record.code,
            outcome: completed ? 'SUCCEEDED' : 'LOST_LEASE',
            externalReference: result.reference,
        };
    },

    /**
     * Process eligible handoffs and summarize outcomes for this run.
     * @param {Object} request Caller context with tenant, authData, workerId.
     * @param {Object} context Owner dependencies and caller scope.
     * @returns {Promise} Counts and individual handoff outcomes.
     */
    run: async function (request, context) {
        let configuration = (context && context.configuration) || this.configuration(request.tenant);
        let repository = (context && context.repository) || SERVICE.DefaultContactHandoffRepositoryService;
        let now = this.now(request);
        let batchSize = policyValues.integer(
            configuration.batchSize,
            ownerDefaults.handoffRecovery.batchSize,
            'batchSize'
        );
        let records = (
            await repository.listRecoverable(
                request.tenant,
                now,
                batchSize,
                request.authData?.enterpriseCode ?? request.authData?.entCode
            )
        )
            .filter(record => record.tenant === request.tenant && this.ready(record, now))
            .slice(0, batchSize);
        let workerId = request.workerId || 'engagement:' + crypto.randomUUID();
        let runtime = {
            repository: repository,
            configuration: configuration,
            workerId: workerId,
            adapter: context && context.adapter,
        };
        let results = [];
        for (let record of records) results.push(await this.process(record, request, runtime));
        return {
            workerId: workerId,
            examined: records.length,
            succeeded: results.filter(item => item.outcome === 'SUCCEEDED').length,
            retryPending: results.filter(item => item.outcome === 'RETRY_PENDING').length,
            deadLetter: results.filter(item => item.outcome === 'DEAD_LETTER').length,
            skipped: results.filter(item => ['SKIPPED', 'LOST_LEASE'].includes(item.outcome)).length,
            results: results,
        };
    },

    /**
     * Request another attempt for the selected failed handoff.
     * @param {Object} request Caller context with tenant, handoffCode.
     * @param {Object} context Owner dependencies and caller scope.
     * @returns {Promise}
     */
    retry: async function (request, context) {
        let repository = (context && context.repository) || SERVICE.DefaultContactHandoffRepositoryService;
        let record = await repository.get(request.tenant, request.handoffCode);
        if (
            !(await this.scopeMatches(record, request, repository)) ||
            record.lastErrorCode === 'CONTACT_HANDOFF_UNCERTAIN' ||
            !['FAILED', 'DEAD_LETTER', 'RETRY_PENDING'].includes(record.status)
        ) {
            let error = new Error('handoff cannot be retried');
            error.code = 'ERR_CONTACT_00007';
            throw error;
        }
        let changed = await repository.reset(record, this.now(request));
        return { code: record.code, status: changed ? 'RETRY_PENDING' : 'CONFLICT' };
    },

    /**
     * Compare the selected handoff with owner evidence and record the reconciliation result.
     * @param {Object} request Caller context with tenant, handoffCode.
     * @param {Object} context Owner dependencies and caller scope.
     * @returns {Promise}
     */
    reconcile: async function (request, context) {
        let repository = (context && context.repository) || SERVICE.DefaultContactHandoffRepositoryService;
        let record = await repository.get(request.tenant, request.handoffCode);
        if (!(await this.scopeMatches(record, request, repository)) || !record.externalReference) {
            let error = new Error('handoff cannot be reconciled');
            error.code = 'ERR_CONTACT_00008';
            throw error;
        }
        let adapter = this.adapter(record, context);
        let result = await adapter.lookup(record, request);
        if (!result.terminal) return { code: record.code, status: result.status || record.status, reconciled: false };
        let changed = await repository.reconciled(record, result, this.now(request));
        return { code: record.code, status: changed ? 'RECONCILED' : 'CONFLICT', reconciled: changed };
    },
};
