/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.platform/modules/profile/src/service/interceptors/defaultEnterpriseUpdateInterceptorService
 * @description Implements profile default enterprise update interceptor service business behavior and extension logic.
 * @layer service
 * @owner profile
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
const { isAcknowledgedGeneratedFind } = require("../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils");

// Serialize post-commit notifications on this Profile process. This is not a distributed lease.
const pendingChanges = new Map();

module.exports = {
    /** Retains Enterprise history; public physical removal cannot bypass session retirement and the governed lifecycle. */
    guardPublicRemoval: function (request) {
        const auth = request.authData || {};
        if (request.httpRequest?.method === "DELETE" && auth.tokenType === "access" && auth.principalType === "human" && !auth.isSystem)
            throw new CLASSES.NodicsError("ERR_AUTH_00003", "Enterprise history is retained. Use the governed status lifecycle instead of physical removal");
        return true;
    },
    /** Reuses Profile lifecycle authority before ordinary public enterprise patches reach resource/event hooks. */
    guardPublicUpdate: function (request) { return SERVICE.DefaultEnterpriseManagementService.prepareLifecycleUpdate(request, "enterprise"); },

    // Enterprise Save Events
    /**
     * Executes enterprise pre save behavior.
     *
     * @param {*} request Method input.
     * @param {*} response Method input.
     * @returns {*} Method result.
     */
    enterprisePreSave: function (request) {
        const options = request.options ||= {};
        if (options.returnModified === undefined) options.returnModified = true;
        if (options.recursive === undefined) options.recursive = options.insertOnly !== true;
        return Promise.resolve(true);
    },

    /**

     * Executes enterprise pre update behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @returns {*} Method result.

     */

    enterprisePreUpdate: function (request, response) {
        return new Promise((resolve, reject) => {
            if (request.options.returnModified === undefined)
                request.options.returnModified = true;
            if (request.options.recursive === undefined)
                request.options.recursive = true;
            resolve(true);
        });
    },
    /**
     * Executes enterprise pre remove behavior.
     *
     * @param {*} request Method input.
     * @param {*} response Method input.
     * @returns {*} Method result.
     */
    enterprisePreRemove: function (request, response) {
        return new Promise((resolve, reject) => {
            if (request.options.returnModified === undefined)
                request.options.returnModified = true;
            if (request.options.recursive === undefined)
                request.options.recursive = true;
            resolve(true);
        });
    },

    /**

     * Executes enterprise save event behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @returns {*} Method result.

     */

    enterpriseSaveEvent: function (request, response) {
        const defaultTenant = CONFIG.get('defaultTenant') || 'default';
        const tenantCode = typeof request.model?.tenant === 'object' ? request.model.tenant.code : request.model?.tenant;
        if (request.tenant === defaultTenant && tenantCode === defaultTenant &&
            SERVICE.DefaultDataReleaseService?.isStartupReleaseExecution(defaultTenant) === true) {
            // Startup installs the default seed before identity grants/tokens, then
            // discovers enterprises. Do not recursively prepare or notify here.
            return Promise.resolve(true);
        }
        return this.triggerEnterpriseUpdateEvent(request.model).then(() => true);
    },

    /**

     * Executes enterprise update event behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @returns {*} Method result.

     */

    enterpriseUpdateEvent: function (request, response) {
        const models = request.result?.models || response?.success?.result?.models || [];
        return Promise.all(models.map(model => this.triggerEnterpriseUpdateEvent(model))).then(() => true);
    },

    /**

     * Executes enterprise remove event behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @returns {*} Method result.

     */

    enterpriseRemoveEvent: async function (request, response) {
        const models = request.result?.models || response?.success?.result?.models || [];
        await Promise.all(models.map(model => this.triggerEnterpriseUpdateEvent(model, true)));
        return true;
    },

    /** Queue changes for a single placement, retaining no actor, credential or mutable model in the queue. */
    triggerEnterpriseUpdateEvent: async function (enterprise, isRemoved) {
        const tenant = typeof enterprise?.tenant === 'object' ? enterprise.tenant?.code : enterprise?.tenant;
        const code = enterprise?.code;
        if (typeof code !== 'string' || !code.trim() || typeof tenant !== 'string' || !tenant.trim() ||
            (!isRemoved && typeof enterprise.active !== 'boolean'))
            throw new CLASSES.NodicsError('ERR_PROFILE_TENANT_PROVISIONING_HELD');
        const active = !isRemoved && enterprise.active === true;
        const prior = pendingChanges.get(tenant) || Promise.resolve();
        const pending = prior.catch(() => undefined).then(() => this.applyEnterpriseChange(code, tenant, active));
        pendingChanges.set(tenant, pending);
        try { return await pending; }
        finally { if (pendingChanges.get(tenant) === pending) pendingChanges.delete(tenant); }
    },

    /** Read the current active assignment without using the requesting employee's visibility or cached records. */
    activeAssignment: async function (query, defaultTenant) {
        const response = await SERVICE.DefaultEnterpriseService.get({
            tenant: defaultTenant,
            authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
            options: { recursive: false, skipItemCache: true },
            searchOptions: { pageNumber: 1, pageSize: 1 },
            query: { ...query, active: true }
        });
        if (response?.code !== 'SUC_FIND_00000' || !isAcknowledgedGeneratedFind(response) ||
            !Array.isArray(response.result) || response.result.length > 1 ||
            [response.count, response.total, response.totalCount].some(total => total !== undefined &&
                (!Number.isSafeInteger(total) || total < 0 || Math.min(total, 1) !== response.result.length ||
                    (query.code && total > 1))))
            throw new CLASSES.NodicsError('ERR_PROFILE_TENANT_PROVISIONING_HELD');
        const [row] = response.result;
        if (!response.result.length) return undefined;
        const tenant = typeof row?.tenant === 'object' ? row.tenant?.code : row?.tenant;
        if (row?.active !== true || typeof row.code !== 'string' || !row.code.trim() ||
            typeof tenant !== 'string' || !tenant.trim() || (query.code && row.code !== query.code) ||
            (query.tenant && tenant !== query.tenant))
            throw new CLASSES.NodicsError('ERR_PROFILE_TENANT_PROVISIONING_HELD');
        return { code: row.code, tenant };
    },

    /** Apply only the current local placement. The event carries no retirement entitlement. */
    applyEnterpriseChange: async function (code, tenant, active) {
        const profile = CONFIG.get('profileModuleName') || 'profile';
        const authority = CONFIG.get('defaultTenant') || 'default';
        if (active) {
            const tenants = await SERVICE.DefaultEnterpriseTenantProvisioningService.rows('DefaultTenantService', { code: tenant });
            if (tenants.length !== 1 || tenants[0].active !== true || tenants[0].code !== tenant)
                throw new CLASSES.NodicsError('ERR_PROFILE_TENANT_PROVISIONING_HELD');
        }
        const enterprise = { code, active, tenant: { code: tenant, active } };
        if (active) {
            await SERVICE.DefaultEnterpriseHandlerService.buildEnterprise([enterprise], async () => {
                const current = await this.activeAssignment({ code }, authority);
                if (current?.tenant !== tenant) throw new CLASSES.NodicsError('ERR_PROFILE_TENANT_PROVISIONING_HELD');
            });
        } else {
            if (!NODICS.getActiveTenants().includes(tenant)) return true;
            const other = await this.activeAssignment({ tenant }, authority);
            if (other?.code === code) return true;
            if (other || tenant === authority) {
                // Another Enterprise needs this partition. Only retire the old exact binding.
                if (NODICS.getTenantForEnterprise(code) === tenant &&
                    !(await this.activeAssignment({ code }, authority)) &&
                    NODICS.getTenantForEnterprise(code) === tenant) NODICS.removeActiveEnterprise(code);
                return true;
            }
            if (NODICS.getTenantForEnterprise(code) !== tenant)
                throw new CLASSES.NodicsError('ERR_PROFILE_TENANT_PROVISIONING_HELD');
            await SERVICE.DefaultTenantHandlerService.removeTenants([tenant]);
            if (NODICS.getActiveTenants().includes(tenant) || NODICS.getTenantForEnterprise(code) !== tenant)
                throw new CLASSES.NodicsError('ERR_PROFILE_TENANT_PROVISIONING_HELD');
            NODICS.removeInternalAuthToken(tenant);
            NODICS.removeActiveEnterprise(code);
        }
        return SERVICE.DefaultEventService.publish({
            tenant: authority, sourceName: profile, sourceId: CONFIG.get('nodeId'), target: profile,
            state: 'NEW', type: 'SYNC', active: true, targetType: ENUMS.TargetType.MODULE_NODES.key,
            event: active ? 'addEnterprise' : 'removeEnterprise', data: { enterprise }
        });
    }
};
