/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/service/policy/DefaultAxisExperiencePolicyService
 * @description Resolves and revision-updates the tenant-scoped persistent policy consumed by authenticated Nodics Axis clients.
 * @layer service
 * @owner backoffice
 * @override Projects may replace persistence while preserving validation, tenant isolation, optimistic concurrency, audit, and client-safe projection.
 */
const { isCompleteGeneratedFind, confirmedGeneratedInsertRow, isConfirmedGeneratedRevisionUpdate } = require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
const bounds = require('../../utils/operationBounds');

module.exports = {
    /** Initializes the Axis policy service. */
    init: function () { return Promise.resolve(true); },
    /** Completes Axis policy service initialization. */
    postInit: function () { return Promise.resolve(true); },
    /** Returns the layered defaults and validation bounds for Axis policy. */
    getConfiguration: function (tenant) { return CONFIG.get('backofficeAxisPolicy', tenant) || {}; },
    /** Resolves the tenant without accepting a client-supplied cross-tenant override. */
    getTenant: function (request) { return request && request.tenant || CONFIG.get('defaultTenant') || 'default'; },
    /** Returns a governed internal identity for private generated-schema persistence calls. */
    getPersistenceAuthData: function (request) {
        let identity = SERVICE.DefaultIdentityGovernanceService;
        return identity && typeof identity.getSystemAuthData === 'function' ? identity.getSystemAuthData() : request && request.authData;
    },
    /** Returns the private generated schema service. */
    getStore: function () {
        if (!SERVICE.DefaultBackofficeAxisPolicyService) throw new Error('BackOffice Axis policy persistence service is unavailable');
        return SERVICE.DefaultBackofficeAxisPolicyService;
    },
    /** Returns and validates the fixed policy code. */
    getCode: function (tenant) {
        let code = this.getConfiguration(tenant).code;
        if (typeof code !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]{0,127}$/.test(code)) throw new Error('BackOffice Axis policy code is invalid');
        return code;
    },
    /** Validates and normalizes one supported policy value set. */
    normalize: function (policy, tenant) {
        let configuration = this.getConfiguration(tenant);
        const presentation = configuration.sessionRecoveryPresentation;
        if (!presentation || !['lockedMessage', 'expiredMessage'].every(key =>
            typeof presentation[key] === 'string' && presentation[key].trim() && presentation[key].length <= 1024)) {
            throw new CLASSES.NodicsError('ERR_BOF_00000', 'Axis session recovery presentation is incomplete');
        }
        const minimum = configuration.minimumIdleTimeoutSeconds;
        const maximum = configuration.maximumIdleTimeoutSeconds;
        if (!bounds.valid(minimum) || !bounds.valid(maximum, minimum))
            throw new CLASSES.NodicsError('ERR_BOF_00000', 'Invalid Axis screen-lock bounds');
        let timeout = Number(policy.idleTimeoutSeconds);
        if (typeof policy.screenLockEnabled !== 'boolean' || !Number.isInteger(timeout) || timeout < minimum || timeout > maximum) {
            throw new CLASSES.NodicsError('ERR_BOF_00000', 'Invalid Axis employee screen-lock policy');
        }
        const minimumRecent = configuration.minimumRecentNavigationLimit;
        const maximumRecent = configuration.maximumRecentNavigationLimit;
        if (!bounds.valid(minimumRecent, 0) || !bounds.valid(maximumRecent, minimumRecent) ||
            !bounds.valid(configuration.contractVersion, 0))
            throw new CLASSES.NodicsError('ERR_BOF_00000', 'Invalid Axis navigation policy bounds');
        let recentLimit = Number(policy.recentNavigationLimit !== undefined ?
            policy.recentNavigationLimit : configuration.recentNavigationLimit);
        if (!Number.isInteger(recentLimit) || recentLimit < minimumRecent || recentLimit > maximumRecent) {
            throw new CLASSES.NodicsError('ERR_BOF_00000', 'Invalid Axis recent navigation policy');
        }
        return {
            contractVersion: configuration.contractVersion,
            screenLockEnabled: policy.screenLockEnabled,
            idleTimeoutSeconds: timeout,
            recentNavigationLimit: recentLimit,
            sessionRecoveryPresentation: {
                lockedMessage: presentation.lockedMessage,
                expiredMessage: presentation.expiredMessage
            }
        };
    },
    /** Returns the configured fail-safe policy when no persistent override exists. */
    getDefaultPolicy: function (tenant) {
        let configuration = this.getConfiguration(tenant);
        return Object.assign(this.normalize({
            screenLockEnabled: configuration.screenLockEnabled,
            idleTimeoutSeconds: configuration.idleTimeoutSeconds,
            recentNavigationLimit: configuration.recentNavigationLimit
        }, tenant), { revision: 0, source: 'DEFAULT' });
    },
    /** Loads the tenant-scoped persistent policy or the safe layered default. */
    getEffective: async function (request, requirePersistence = false) {
        const tenant = this.getTenant(request);
        const code = this.getCode(tenant);
        let row;
        try {
            const response = await this.getStore().get({
                tenant, authData: this.getPersistenceAuthData(request), query: { code },
                options: { recursive: false, skipItemCache: true }, searchOptions: { pageSize: 2, pageNumber: 1 }
            });
            if (!isCompleteGeneratedFind(response, 1)) throw new Error('Unconfirmed Axis policy read');
            [row] = response.result;
            if (row && (row.code !== code || !Number.isSafeInteger(row.revision) || row.revision < 1))
                throw new Error('Invalid Axis policy identity');
        } catch {
            this.LOG?.error?.('BackOffice Axis policy persistence read failed');
            if (requirePersistence) throw new CLASSES.NodicsError('ERR_BOF_00000', 'Axis policy persistence is unavailable');
            return this.getDefaultPolicy(tenant);
        }
        if (!row) return this.getDefaultPolicy(tenant);
        return Object.assign(this.normalize(row, tenant), { revision: row.revision, source: 'PERSISTED' });
    },
    /** Returns the effective client-safe policy envelope for an authenticated employee. */
    get: async function (request) {
        return { code: 'SUC_BOF_00015', data: await this.getEffective(request) };
    },
    /** Creates or compare-and-set updates the tenant-scoped persistent policy. */
    update: async function (request) {
        let requested = request && request.body || {};
        const tenant = this.getTenant(request);
        let next = this.normalize(requested, tenant);
        let expectedRevision = Number(requested.expectedRevision);
        if (!Number.isInteger(expectedRevision) || expectedRevision < 0) {
            throw new CLASSES.NodicsError('ERR_BOF_00000', 'Axis policy expectedRevision must be a non-negative integer');
        }
        let current = await this.getEffective(request, true);
        if (expectedRevision !== Number(current.revision)) {
            throw new CLASSES.NodicsError('ERR_BOF_00000', 'Axis policy revision conflict');
        }
        let authData = request && request.authData || {};
        let actor = String(authData.principalId || authData.loginId || authData.code || '');
        if (!actor || authData.tokenType === 'service') throw new CLASSES.NodicsError('ERR_AUTH_00003', 'A human employee principal is required');
        let model = Object.assign({}, next, {
            revision: expectedRevision + 1,
            updatedAt: new Date(),
            updatedBy: actor
        });
        // Presentation is source-owned configuration, never a copied persistent policy default.
        delete model.sessionRecoveryPresentation;
        let store = this.getStore();
        let persistenceRequest = {
            tenant: this.getTenant(request),
            authData: this.getPersistenceAuthData(request)
        };
        if (expectedRevision === 0) {
            const inserted = confirmedGeneratedInsertRow(await store.save(Object.assign({}, persistenceRequest, {
                options: { insertOnly: true }, model: Object.assign({ code: this.getCode(tenant), active: true }, model)
            })));
            if (!inserted || inserted.code !== this.getCode(tenant) || inserted.revision !== model.revision ||
                inserted.active !== true || inserted.updatedBy !== actor || inserted.screenLockEnabled !== next.screenLockEnabled ||
                inserted.idleTimeoutSeconds !== next.idleTimeoutSeconds || inserted.recentNavigationLimit !== next.recentNavigationLimit)
                throw new CLASSES.NodicsError('ERR_BOF_00000', 'Axis policy creation was not confirmed');
        } else {
            let response = await store.update(Object.assign({}, persistenceRequest, {
                query: { code: this.getCode(tenant), revision: expectedRevision },
                model: model
            }));
            if (!isConfirmedGeneratedRevisionUpdate(response)) throw new CLASSES.NodicsError('ERR_BOF_00000', 'Axis policy revision conflict');
        }
        if (SERVICE.DefaultBackofficeAuditService) {
            await SERVICE.DefaultBackofficeAuditService.record({
                eventType: 'backoffice.axis.policy.updated',
                outcome: 'completed',
                principalId: actor,
                revision: model.revision
            });
        }
        return { code: 'SUC_BOF_00016', data: Object.assign({}, next, { revision: model.revision, source: 'PERSISTED' }) };
    }
};
