/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const { randomUUID } = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');
const pending = new WeakMap();
const reviews = new WeakMap();

/**
 * @module nodics.foundation/modules/nService/src/service/log/defaultLogService
 * @description Applies one audited, expiring diagnostic level to a registered process logger.
 * @layer service
 * @owner nService
 * @override Preserve the signed administrative scope, restoration deadline and logger protection.
 */
module.exports = {
    /** Require the platform partition because a registered logger is shared across this runtime. */
    authorizeChange: function (request) {
        const auth = request.authData || {};
        const security = SERVICE.DefaultSecuredRequestPipelineService;
        const enterprise = auth.entCode ?? auth.enterpriseCode;
        const routed = typeof request.enterprise === 'string' ? request.enterprise : request.enterprise?.code;
        if ((enterprise !== undefined && (typeof enterprise !== 'string' || !enterprise.trim() || enterprise !== enterprise.trim())) ||
            (auth.enterpriseCode !== undefined && auth.enterpriseCode !== enterprise) ||
            (routed !== undefined && routed !== enterprise) ||
            (request.entCode !== undefined && request.entCode !== enterprise) ||
            (request.enterpriseCode !== undefined && request.enterpriseCode !== enterprise) ||
            (request.tenantCode !== undefined && request.tenantCode !== request.tenant) ||
            (auth.tenantCode !== undefined && auth.tenantCode !== request.tenant))
            throw new CLASSES.NodicsError('ERR_AUTH_00003', 'Diagnostic actor scope is inconsistent');
        if (!request.tenant || request.tenant !== CONFIG.get('defaultTenant') || auth.tenant !== request.tenant ||
            auth.tokenType !== 'access' || auth.principalType !== 'human' || auth.isSystem || auth.runtimeScope ||
            typeof auth.loginId !== 'string' || !auth.loginId.trim() || !Number.isSafeInteger(auth.exp) ||
            !security || !security.isPermissionGranted('system.log.level.update', security.getGrantedPermissions(request)))
            throw new CLASSES.NodicsError('ERR_AUTH_00003', 'Runtime diagnostic access is required');
    },

    /** Restore only our change. A newer logger or level must survive the old timer. */
    restoreLevel: async function (logger, claim) {
        if (pending.get(logger) !== claim) return;
        clearTimeout(claim.timer);
        pending.delete(logger);
        const changed = logger.level === claim.next;
        if (changed) logger.level = claim.previous;
        await this.recordLevel(claim, changed ? 'RESTORED' : 'SUPERSEDED', logger.level);
    },

    /** Keep only a change reference, node identity and levels in the existing activation journal. */
    recordLevel: async function (claim, status, level) {
        const { identity, previous, next, expiresAt } = claim;
        const code = identity.correlationId + '_' + status;
        const confirmed = await SERVICE.DefaultRuntimeConfigurationAuditService.recordRequiredActivation({
            ...identity, auditCode: code, status,
            previousSnapshot: { ...identity.previousSnapshot, level: previous },
            nextSnapshot: { level, requestedLevel: next, durationMs: claim.durationMs, expiresAt }
        });
        if (confirmed !== code) throw new CLASSES.NodicsError('ERR_SYS_00002', 'Diagnostic audit was not confirmed');
    },

    /**
     * Capture the placement and registered levels before waiting for the journal.
     * @param {Object} request Authorized request for this logger.
     * @param {Object} logger Registered process logger.
     * @returns {Object} Stable request facts for comparison only. Never persist the bearer.
     */
    changeScope: function (request, logger) {
        const runtime = CONFIG.get('runtimeIdentity') || {};
        const auth = request.authData;
        const { projectCode, environmentCode, serverCode, instanceCode, nodeCode } = runtime;
        const placement = { projectCode, environmentCode, serverCode, instanceCode };
        if (nodeCode !== undefined) placement.nodeCode = nodeCode;
        if (!Object.values(placement).every(value => typeof value === 'string' && value.trim() && value === value.trim()))
            throw new CLASSES.NodicsError('ERR_SYS_00001', 'Diagnostic placement is unavailable');
        return { placement, tenant: request.tenant, actor: auth.loginId, enterprise: auth.entCode ?? auth.enterpriseCode, expiry: auth.exp,
            name: request.entityName, level: request.logLevel, principal: auth.principalId,
            approval: request.approvalReference,
            duration: request.durationMs, reason: request.requestReason, priority: logger.levels?.[request.logLevel] };
    },

    /** Reserve synchronously before writing evidence. Audit failure cannot leave a more verbose logger running. */
    changeLogLevel: async function (request) {
        this.authorizeChange(request);
        const { entityName, logLevel, durationMs, requestReason, authData } = request;
        const invalid = () => new CLASSES.NodicsError('ERR_SYS_00001', 'Invalid or unavailable temporary log change');
        if (!Number.isSafeInteger(durationMs) || durationMs <= 0 || durationMs > 2147483647) throw invalid();
        const expiresAt = Date.now() + durationMs;
        if (typeof entityName !== 'string' || !/^[A-Za-z][A-Za-z0-9_.:-]{0,127}$/.test(entityName) ||
            !Object.hasOwn(NODICS.getLoggers(), entityName) || typeof logLevel !== 'string' ||
            expiresAt > authData.exp * 1000 || typeof requestReason !== 'string' ||
            !/^[A-Z][A-Z0-9]{1,15}-[0-9]{1,18}$/.test(requestReason)) throw invalid();
        const logger = NODICS.getLogger(entityName);
        if (!logger?.levels || !Object.hasOwn(logger.levels, logLevel) || !Object.hasOwn(logger.levels, logger.level) ||
            !Number.isFinite(logger.levels[logLevel]) || !Number.isFinite(logger.levels[logger.level]) ||
            logger.levels[logLevel] <= logger.levels[logger.level] || pending.has(logger)) throw invalid();
        const authorization = request.authorization;
        const original = this.changeScope(request, logger);
        const previousPriority = logger.levels[logger.level];
        const assertCurrent = () => {
            this.authorizeChange(request);
            if (request.authorization !== authorization || !isDeepStrictEqual(original, this.changeScope(request, logger)) ||
                !Object.hasOwn(NODICS.getLoggers(), entityName) || NODICS.getLogger(entityName) !== logger ||
                !Object.hasOwn(logger.levels || {}, logLevel) || !Object.hasOwn(logger.levels || {}, claim.previous) ||
                logger.levels[claim.previous] !== previousPriority) throw invalid();
        };
        const claim = {
            previous: logger.level, next: logLevel, expiresAt,
            identity: {
                configurationType: 'logLevel', configurationCode: entityName, moduleName: 'system',
                action: 'temporaryLevel', tenant: request.tenant, requestedBy: authData.loginId,
                approvalReason: requestReason, correlationId: randomUUID()
            }
        };
        claim.identity.previousSnapshot = { ...original.placement };
        if (original.enterprise !== undefined) claim.identity.previousSnapshot.enterpriseCode = original.enterprise;
        claim.durationMs = durationMs;
        // Sensitive verbosity needs an independent, signed decision on this exact live node.
        const sensitive = !['error', 'warn', 'info', 'debug'].includes(logLevel) ||
            (Number.isFinite(logger.levels.debug) && logger.levels[logLevel] > logger.levels.debug);
        if (!sensitive && original.approval !== undefined) throw invalid();
        if (sensitive) {
            const { actor, expiry, principal, approval, ...binding } = original;
            if (typeof principal !== 'string' || !principal.trim() || principal.trim() !== principal ||
                !binding.placement.nodeCode || expiry * 1000 <= Date.now()) throw invalid();
            const scope = { ...binding, previous: claim.previous, previousPriority };
            const review = reviews.get(logger);
            if (approval === undefined) {
                if (review && review.deadline > Date.now()) throw invalid();
                const proposal = { scope, actor, principal, reference: claim.identity.correlationId,
                    deadline: expiry * 1000 - durationMs, ready: false };
                if (proposal.deadline <= Date.now()) throw invalid();
                reviews.set(logger, proposal);
                try {
                    await this.recordLevel(claim, 'REVIEW_REQUESTED', logger.level);
                    assertCurrent();
                    if (reviews.get(logger) !== proposal || proposal.deadline <= Date.now() ||
                        logger.level !== claim.previous || pending.has(logger)) throw invalid();
                    proposal.ready = true;
                    return { code: 'SUC_SYS_00000', message: 'Independent review required', result: {
                        applied: false, approvalReference: proposal.reference, reviewBefore: proposal.deadline
                    } };
                } catch (error) {
                    if (reviews.get(logger) === proposal) reviews.delete(logger);
                    throw error;
                }
            }
            if (!review?.ready || review.reference !== approval || review.deadline <= Date.now() ||
                review.principal === principal || review.actor === actor || !isDeepStrictEqual(review.scope, scope)) throw invalid();
            reviews.delete(logger);
            claim.identity.correlationId = review.reference;
            claim.identity.requestedBy = review.actor;
            claim.identity.previousSnapshot.approvedBy = actor;
        } else {
            reviews.delete(logger);
        }
        pending.set(logger, claim);
        try {
            await this.recordLevel(claim, 'REQUESTED', claim.previous);
            claim.recorded = true;
            assertCurrent();
            const remaining = expiresAt - Date.now();
            if (remaining <= 0 || NODICS.getLogger(entityName) !== logger || logger.level !== claim.previous)
                throw invalid();
            claim.timer = setTimeout(() => {
                this.restoreLevel(logger, claim).catch(() => this.LOG.error('Diagnostic restoration audit was not confirmed'));
            }, remaining);
            claim.timer.unref?.();
            logger.level = logLevel;
            await this.recordLevel(claim, 'APPLIED', logger.level);
            assertCurrent();
            if (pending.get(logger) !== claim || logger.level !== logLevel || Date.now() >= expiresAt) throw invalid();
            return { code: 'SUC_SYS_00000', message: 'Temporary log level applied', result: {
                entityName, previousLevel: claim.previous, logLevel, expiresAt, correlationId: claim.identity.correlationId
            } };
        } catch (error) {
            if (claim.timer) await this.restoreLevel(logger, claim);
            else {
                pending.delete(logger);
                if (claim.recorded) await this.recordLevel(claim, 'CANCELLED', logger.level);
            }
            throw new CLASSES.NodicsError('ERR_SYS_00002', 'Temporary log change could not be confirmed');
        }
    }
};
