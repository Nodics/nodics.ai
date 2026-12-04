/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/service/publication/DefaultCmsPublicationOutboxService
 * @description Persists target publication side effects in the deployment transaction and delivers them only after commit.
 * @layer service
 * @owner cms
 * @override Projects may extend consumers while preserving deterministic identity, at-least-once delivery, and reconciliation.
 */
const crypto = require('crypto');

const runtimeSettings = require('../../utils/cmsRuntimeSettings');
const { confirmedModuleResult } = require('../../../../../../nodics.foundation/modules/nService/src/utils/utils');

const outboxStartupAccess = Symbol('outboxStartupAccess');


module.exports = {
    /** Consumes only the receiver's own registered bearer for an initialized tenant. Local schema access follows CMS target admission. */
    reconcileStartupTenant: async function (access, outbox, tenant) {
        if (access !== outboxStartupAccess) throw new CLASSES.NodicsError('ERR_AUTH_00003');
        const token = NODICS.getInternalAuthToken(tenant);
        if (typeof token !== 'string' || !token) throw new CLASSES.NodicsError('ERR_AUTH_00003');
        const verified = await SERVICE.DefaultAuthorizationProviderService.authorizeToken({ authToken: token });
        const credential = confirmedModuleResult(verified, 'SUC_SYS_00000');
        const tokens = SERVICE.DefaultServiceTokenService;
        const actor = tokens.requireRuntimePrincipal({ tenant, authData: credential }, 'cms');
        const identity = CONFIG.get('runtimeIdentity', tenant);
        if (actor.principalType !== 'service' || actor.isSystem || !identity ||
            !['projectCode', 'environmentCode', 'serverCode', 'instanceCode'].every(key => actor.runtimeScope[key] === identity[key]) ||
            actor.runtimeScope.assignmentCode !== tokens.runtimeDeploymentGrantCode(identity.environmentCode, identity.serverCode))
            throw new CLASSES.NodicsError('ERR_AUTH_00003');
        const localRequest = { tenant, authData: { ...actor, ...SERVICE.DefaultIdentityGovernanceService.getSystemAuthData() } };
        return outbox.reconcile(localRequest, actor);
    },

    /** Defers startup recovery until generated models and runtime services are ready. */
    init: function () { return Promise.resolve(true); },
    /** Registers bounded Online recovery after tenant models, runtime credentials and listeners are ready. */
    postInit: function () {
        const publication = CONFIG.get('cms')?.publication;
        if (publication?.runtimeRole === 'ONLINE' && publication.outbox?.startupReconciliation !== false) {
            SERVICE.DefaultRuntimeLifecycleService.registerContributor('cmsPublicationOutbox', {
                ready: async () => {
                    for (const tenant of NODICS.getActiveTenants()) {
                        try {
                            const result = await this.reconcileStartupTenant(outboxStartupAccess, this, tenant);
                            if (result.failed) this.LOG?.error('CMS publication outbox has unresolved events', tenant, result.failed);
                        } catch (error) {
                            this.LOG?.error('CMS publication outbox startup reconciliation held', tenant, error?.code || 'UNCONFIRMED');
                        }
                    }
                }
            });
        }
        return Promise.resolve(true);
    },
    /** Returns normalized generated-service items. */
    items: function (response) { return response && Array.isArray(response.result) ? response.result : []; },
    /** Returns a provider-neutral affected-record count. */
    affected: function (response) {
        let result = response && response.result !== undefined ? response.result : response;
        return Number(result && (result.modifiedCount !== undefined ? result.modifiedCount : result.nModified !== undefined
            ? result.nModified : result.n) || 0);
    },
    /** Resolves the governed publication revision embedded in an operation key. */
    sequence: function (request) {
        let match = String(request.publicationOperationKey || '').match(/:(\d+)$/);
        return match ? Number(match[1]) : 0;
    },
    /** Creates one deterministic pending outbox event inside the caller transaction. */
    enqueue: async function (operation, manifest, request) {
        let identity = request.publicationOperationKey || request.correlationId || manifest.code;
        let code = [operation, manifest.publicationCode, manifest.code,
            crypto.createHash('sha256').update(String(identity)).digest('hex').slice(0, 16)].join('_');
        let existing = this.items(await SERVICE.DefaultCmsPublicationEventOutboxService.get({ tenant: request.tenant,
            authData: request.authData, transactionContext: request.transactionContext,
            query: { code: code }, searchOptions: { pageNumber: 1, pageSize: 1 } }))[0];
        if (existing) return existing;
        let model = { code: code, active: true, publicationCode: manifest.publicationCode,
            manifestCode: manifest.code, operation: operation, eventType: 'CMS_ONLINE_CHANGED',
            operationKey: request.publicationOperationKey, sequence: this.sequence(request),
            status: 'PENDING', attempts: 0, correlationId: request.correlationId || request.requestId };
        let response = await SERVICE.DefaultCmsPublicationEventOutboxService.save({ tenant: request.tenant,
            authData: request.authData, transactionContext: request.transactionContext, model: model });
        return this.items(response)[0] || response.result || model;
    },
    /** Delivers one committed event idempotently and records its projection status. */
    deliver: async function (event, request, projectionActor) {
        if (!event || event.status === 'DELIVERED') return event;
        let policy = (((CONFIG.get('cms') || {}).publication || {}).outbox || {});
        let now = Date.now();
        if (event.status === 'PROCESSING' && Date.parse(event.leaseUntil || '') > now) {
            return Object.assign({}, event, { duplicateSuppressed: true });
        }
        if (event.status === 'PROCESSING') {
            await SERVICE.DefaultCmsPublicationEventOutboxService.update({ tenant: request.tenant, authData: request.authData,
                query: { code: event.code, status: 'PROCESSING', leaseToken: event.leaseToken },
                model: { status: 'PENDING' } });
        }
        let leaseToken = crypto.randomBytes(16).toString('hex');
        let claimed = await SERVICE.DefaultCmsPublicationEventOutboxService.update({ tenant: request.tenant, authData: request.authData,
            query: { code: event.code, status: 'PENDING' }, model: { status: 'PROCESSING', leaseToken: leaseToken,
                leaseUntil: new Date(now + runtimeSettings.integer(policy, runtimeSettings.defaults.publication.outbox, 'leaseMs')).toISOString() } });
        if (this.affected(claimed) !== 1) {
            let winner = this.items(await SERVICE.DefaultCmsPublicationEventOutboxService.get({ tenant: request.tenant,
                authData: request.authData, query: { code: event.code }, searchOptions: { pageNumber: 1, pageSize: 1 } }))[0];
            return Object.assign({}, winner || event, { duplicateSuppressed: true });
        }
        let attempts = Number(event.attempts || 0) + 1;
        try {
            await SERVICE.DefaultCmsDeliveryCacheInvalidationService.invalidate(Object.assign({}, request, {
                publicationEvent: event
            }));
            if (SERVICE.DefaultWcmsExperiencePublicationIndexingService &&
                typeof SERVICE.DefaultWcmsExperiencePublicationIndexingService.handlePublicationEvent === 'function') {
                await SERVICE.DefaultWcmsExperiencePublicationIndexingService.handlePublicationEvent(event, request, projectionActor);
            }
            const completion = await SERVICE.DefaultCmsPublicationEventOutboxService.update({ tenant: request.tenant, authData: request.authData,
                query: { code: event.code, status: 'PROCESSING', leaseToken: leaseToken }, model: {
                    status: 'DELIVERED', attempts: attempts, lastAttemptAt: new Date().toISOString(),
                    deliveredAt: new Date().toISOString()
                } });
            if (this.affected(completion) !== 1) throw new CLASSES.NodicsError('ERR_PUB_00001', 'CMS outbox delivery acknowledgement is missing');
            return Object.assign({}, event, { status: 'DELIVERED', attempts: attempts });
        } catch (error) {
            await SERVICE.DefaultCmsPublicationEventOutboxService.update({ tenant: request.tenant, authData: request.authData,
                query: { code: event.code, status: 'PROCESSING', leaseToken: leaseToken }, model: {
                    status: 'PENDING', attempts: attempts, lastAttemptAt: new Date().toISOString(),
                    failureCode: String(error.code || error.name || 'DELIVERY_FAILED').slice(0, 128)
                } }).catch(() => false);
            throw error;
        }
    },
    /** Replays a bounded tenant batch, restricted to the exact publication when supplied. */
    reconcile: async function (request, projectionActor) {
        let policy = (((CONFIG.get('cms') || {}).publication || {}).outbox || {});
        let query = { status: { $in: ['PENDING', 'PROCESSING'] } };
        if (request.publicationCode !== undefined) {
            if (typeof request.publicationCode !== 'string' || !request.publicationCode.trim()) {
                throw new CLASSES.NodicsError('ERR_PUB_00001', 'A nonempty publication code is required for scoped reconciliation');
            }
            query.publicationCode = request.publicationCode;
        }
        let response = await SERVICE.DefaultCmsPublicationEventOutboxService.get({ tenant: request.tenant,
            authData: request.authData, query: query,
            searchOptions: { pageNumber: 1, pageSize: runtimeSettings.integer(policy, runtimeSettings.defaults.publication.outbox, 'batchSize'), sort: { sequence: 1, createdAt: 1, code: 1 } } });
        let events = this.items(response).sort((left, right) => Number(left.sequence || 0) - Number(right.sequence || 0) ||
            String(left.code).localeCompare(String(right.code)));
        let result = { selected: events.length, delivered: 0, failed: 0 };
        for (let event of events) {
            if (Number(event.attempts || 0) >= runtimeSettings.integer(policy, runtimeSettings.defaults.publication.outbox, 'maximumAttempts')) {
                result.failed++;
                continue;
            }
            try {
                const observed = await this.deliver(event, request, projectionActor);
                if (observed?.status === 'DELIVERED') result.delivered++;
                else if (!observed?.duplicateSuppressed) result.failed++;
            } catch (error) { result.failed++; }
        }
        return result;
    }
};
