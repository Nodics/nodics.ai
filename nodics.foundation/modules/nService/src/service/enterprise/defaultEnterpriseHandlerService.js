/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');
const { confirmedModuleResponsePayload } = require('../../utils/utils');

/**
 * @module service/enterprise/DefaultEnterpriseHandlerService
 * @description Loads active enterprises and tenants during startup, then builds
 * tenant-scoped runtime state: active enterprise mapping, tenant properties,
 * database connections, generated models, search engines, cron jobs, initial
 * data, and internal auth tokens.
 * @layer service
 * @owner nService
 * @override Project modules may override enterprise bootstrap behavior to
 * integrate external tenant registries, approval workflows, or custom startup
 * orchestration while preserving active enterprise and tenant registry
 * semantics.
 *
 * @property {string} CONFIG.defaultTenant Startup tenant used before active tenant discovery.
 * @property {string} CONFIG.profileModuleName Module that owns enterprise and tenant records.
 * @property {Object} NODICS.activeTenants Runtime active tenant registry.
 * @property {Object} NODICS.internalAuthTokens Tenant-scoped internal auth token registry.
 */
module.exports = {
    /**
     * This function is used to initiate entity loader process. If there is any functionalities, required to be executed on entity loading. 
     * defined it that with Promise way
     * @param {*} options 
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * This function is used to finalize entity loader process. If there is any functionalities, required to be executed after entity loading. 
     * defined it that with Promise way
     * @param {*} options 
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Fetches active enterprise records from the local profile module or remote profile service.
     *
     * @returns {Promise<Object[]>} Enterprise records with tenant details.
     * @throws {CLASSES.NodicsError} When enterprise records cannot be loaded.
     */
    fetchEnterprise: async function () {
        return (await this.readRuntimeAssignments()).filter(row => row.active);
    },

    /** Read the existing authenticated Profile response. Only active entries may reach preparation. */
    readRuntimeAssignments: async function () {
        let stage = 'ISSUE_RUNTIME_CREDENTIAL';
        try {
            const defaultTenant = CONFIG.get('defaultTenant') || 'default';
            const issued = await SERVICE.DefaultInternalAuthenticationProviderService.fetchInternalAuthToken(defaultTenant);
            if (typeof issued?.authToken !== 'string' || !issued.authToken) throw new Error();
            const selected = CONFIG.get('profile')?.tenantProvisioning?.enabled === true;
            let legacyRequest;
            if (!selected) {
                stage = 'VERIFY_RUNTIME_CREDENTIAL';
                const verified = await SERVICE.DefaultAuthorizationProviderService.authorizeToken({ authToken: issued.authToken });
                const auth = confirmedModuleResponsePayload(verified, 1);
                if (!/^SUC_/.test(verified?.code || '') || !auth || auth !== verified.result || auth.tenant !== defaultTenant ||
                    typeof auth.entCode !== 'string' || !auth.entCode) throw new Error();
                legacyRequest = { tenant: defaultTenant, entCode: auth.entCode, authData: auth };
            }
            const invocation = {
                moduleName: CONFIG.get('profileModuleName') || 'profile',
                serviceName: selected ? 'DefaultEnterpriseTenantProvisioningService' : 'DefaultEnterpriseService',
                operationName: selected ? 'inventoryWithProof' : 'getRuntimeEnterprise',
                apiName: selected ? '/internal/tenants/bootstrap' : '/enterprise/get', methodName: 'GET', tenant: defaultTenant,
                authToken: issued.authToken, requestBody: {}, responseType: true, maxAttempts: 1,
                header: selected ? undefined : { 'x-enterprise-code': legacyRequest.entCode },
                request: selected ? { tenant: defaultTenant, headers: { Authorization: 'Bearer ' + issued.authToken }, body: {} } : legacyRequest,
                secureTransport: { required: true },
                followRedirects: false,
            };
            stage = 'ENTER_PRIVATE_CONTEXT';
            const logger = SERVICE.DefaultLoggerService;
            if (typeof logger?.runSensitiveOperation !== 'function') throw new Error();
            const response = await logger.runSensitiveOperation(invocation, () => {
                stage = 'INVOKE_ENTERPRISE_INVENTORY';
                return SERVICE.DefaultModuleService.invokeModule(invocation);
            });
            stage = 'VALIDATE_ENTERPRISE_INVENTORY';
            const rows = confirmedModuleResponsePayload(response, 1);
            if (response?.code !== (selected ? 'SUC_PRFL_00000' : 'SUC_FIND_00000') || rows !== response.result ||
                !Array.isArray(rows) || !rows.length || rows.length > 256) throw new Error();
            const enterprises = new Set();
            for (const row of rows) {
                if (typeof row?.code !== 'string' || !row.code || enterprises.has(row.code) || typeof row.active !== 'boolean' ||
                    typeof row.tenant?.code !== 'string' || !row.tenant.code || row.tenant.active !== true) throw new Error();
                if (!row.active && (!selected || row.tenant.code === defaultTenant ||
                    Object.keys(row).some(key => !['code', 'active', 'tenant'].includes(key)) ||
                    Object.keys(row.tenant).some(key => !['code', 'active'].includes(key)) ||
                    rows.some(peer => peer !== row && peer.tenant?.code === row.tenant.code))) throw new Error();
                enterprises.add(row.code);
            }
            if (!selected && (rows.length !== 1 || rows[0].code !== legacyRequest.entCode ||
                rows[0].tenant.code !== defaultTenant)) throw new Error();
            if (!rows.some(row => row.active) || (rows.some(row => !row.active) &&
                !rows.some(row => row.active && row.tenant.code === defaultTenant))) throw new Error();
            return rows;
        } catch {
            // Static stage names only: upstream errors can contain credentials or private data.
            try { this.LOG?.error?.('Tenant startup held at ' + stage); } catch {}
            throw new CLASSES.NodicsError('ERR_TNT_PROVISIONING_HELD');
        }
    },

    /**
     * Retire only local routing and renewal for an exact inactive original assignment.
     * The process lifecycle reclaims providers. No remote worker may drop resources
     * or remove a shared token based on an empty inventory or an event.
     */
    reconcileRetirements: async function (tenants) {
        const initial = new Map(tenants.map(tenant => [tenant, NODICS.getInternalAuthTokens()[tenant]]));
        const first = (await this.readRuntimeAssignments()).filter(row => !row.active && initial.has(row.tenant.code));
        const retired = new Set();
        if (!first.length) return retired;
        const current = await this.readRuntimeAssignments();
        for (const row of first) {
            const tenant = row.tenant.code;
            if (!current.some(item => item.active === false && item.code === row.code && item.tenant.code === tenant) ||
                this._tenantPreparations?.has(tenant) || initial.get(tenant) !== NODICS.getInternalAuthTokens()[tenant] ||
                NODICS.getTenantForEnterprise(row.code) !== tenant ||
                NODICS.getActiveEnterprises().some(code => code !== row.code && NODICS.getTenantForEnterprise(code) === tenant)) continue;
            // Synchronous compare and removal. No yield between the last local check and invalidation.
            NODICS.removeActiveEnterprise(row.code);
            NODICS.removeInternalAuthToken(tenant);
            retired.add(tenant);
        }
        return retired;
    },

    /**
     * Loads required enterprise state before readiness; failure remains a startup failure.
     * @returns {Promise<Object>} Completed enterprise preparation.
     */
    buildEnterprises: async function () {
        await this.buildEnterprise(await this.fetchEnterprise());
        return { code: 'SUC_SYS_00000' };
    },

    /**
     * Completes selected subject preparation after route authentication and
     * authorization, before business dispatch. The signed context selects only
     * an exact fresh inventory entry; headers never supply tenant properties.
     * Reuses startup preparation and its in-flight tenant lock, without polling,
     * creation replay, event transport or granting caller authority.
     * @param {Object} request Admitted secured request with verified authData.
     * @returns {Promise<boolean>} True only after canonical runtime readiness.
     */
    ensureAuthenticatedEnterprise: async function (request) {
        if (CONFIG.get('profile')?.tenantProvisioning?.enabled !== true) return true;
        try {
            const auth = request.authData;
            if (typeof auth?.tenant !== 'string' || !auth.tenant ||
                typeof auth.entCode !== 'string' || !auth.entCode || request.tenant !== auth.tenant) throw new Error();
            if (auth.tenant === (CONFIG.get('defaultTenant') || 'default')) return true;
            const identity = { code: auth.entCode, active: true, tenant: { code: auth.tenant, active: true } };
            if (this.isEnterpriseRuntimeReady(identity)) return true;
            const inventory = await this.fetchEnterprise();
            const matches = inventory.filter(item => item.code === auth.entCode && item.active === true &&
                item.tenant?.code === auth.tenant && item.tenant.active === true);
            if (matches.length !== 1) throw new Error();
            await this.buildEnterprise(matches);
            if (!this.isEnterpriseRuntimeReady(matches[0])) throw new Error();
            return true;
        } catch {
            // Provider/inventory errors may contain private configuration or proof.
            throw new CLASSES.NodicsError('ERR_TNT_PROVISIONING_HELD');
        }
    },

    /**
     * Builds selected tenants sequentially and awaits their owning resource services.
     * Cron owns scheduling; tenant initialization requests job creation once.
     * Provisional tenant addressability is not readiness. Failed preparation is
     * retryable through the same owners without deleting persisted tenant data.
     * @param {Object[]} enterprises Enterprise records to prepare.
     * @param {Function} [confirmPlacement] Owner readback before an asynchronous event may register its placement.
     * @returns {Promise<boolean>} Completed preparation.
     */
    buildEnterprise: async function (enterprises, confirmPlacement) {
        if (!this._tenantPreparations) this._tenantPreparations = new Map();
        for (const enterprise of enterprises || []) {
            if (!enterprise.active) NODICS.removeActiveEnterprise(enterprise.code);
            if (!enterprise.active || !enterprise.tenant || !enterprise.tenant.active) continue;
            const tenant = enterprise.tenant.code;
            if (this._tenantPreparations.has(tenant)) {
                await this._tenantPreparations.get(tenant);
            } else if (!NODICS.getActiveTenants().includes(tenant)) {
                const preparation = this.prepareEnterpriseTenant(enterprise);
                this._tenantPreparations.set(tenant, preparation);
                try { await preparation; }
                finally { this._tenantPreparations.delete(tenant); }
            }
            if (confirmPlacement) await confirmPlacement();
            if (tenant !== (CONFIG.get('defaultTenant') || 'default') && CONFIG.get('profile')?.tenantProvisioning?.enabled === true &&
                !NODICS.getInternalAuthTokens()?.[tenant]) {
                // Recheck placement on both sides of credential issuance. Retained providers alone grant no access.
                const admitted = (await this.fetchEnterprise()).find(row => row.code === enterprise.code);
                if (admitted?.tenant.code !== tenant || !NODICS.getActiveTenants().includes(tenant))
                    throw new CLASSES.NodicsError('ERR_TNT_PROVISIONING_HELD');
                SERVICE.DefaultDatabaseConfigurationService.assertTenantNamespaceBinding(tenant);
                const issued = await SERVICE.DefaultInternalAuthenticationProviderService.fetchInternalAuthToken(tenant);
                const current = (await this.fetchEnterprise()).find(row => row.code === enterprise.code);
                if (!NODICS.getActiveTenants().includes(tenant) || current?.tenant.code !== tenant ||
                    typeof issued?.authToken !== 'string' || !issued.authToken.trim())
                    throw new CLASSES.NodicsError('ERR_TNT_PROVISIONING_HELD');
                SERVICE.DefaultDatabaseConfigurationService.assertTenantNamespaceBinding(tenant);
                if (!NODICS.getInternalAuthTokens()?.[tenant]) NODICS.addInternalAuthToken(tenant, issued.authToken);
            }
            NODICS.addActiveEnterprise(enterprise.code, tenant);
        }
        return true;
    },

    /**
     * Prepares one tenant through canonical owners; rolls back only provisional
     * runtime activation on failure, retaining persisted data for owner recovery.
     * @param {Object} enterprise Active enterprise with its resolved tenant.
     * @returns {Promise<boolean>} Resolves after identity and internal token preparation.
     */
    prepareEnterpriseTenant: async function (enterprise) {
        const tenant = enterprise.tenant.code;
        const defaultTenant = CONFIG.get('defaultTenant') || 'default';
        const subjectProvisioning = tenant !== defaultTenant && CONFIG.get('profile')?.tenantProvisioning?.enabled === true;
        try {
            let tenantRecord = enterprise.tenant;
            if (tenant !== (CONFIG.get('defaultTenant') || 'default') &&
                NODICS.isModuleActive(CONFIG.get('profileModuleName') || 'profile')) {
                if (typeof SERVICE.DefaultEnterpriseTenantProvisioningService?.prepare !== 'function') {
                    throw new CLASSES.NodicsError('ERR_TNT_PROVISIONING_HELD');
                }
                tenantRecord = await SERVICE.DefaultEnterpriseTenantProvisioningService.prepare(enterprise);
            }
            // Generated models/search require tenant addressability during preparation.
            NODICS.addActiveTenant(tenant);
            CONFIG.setProperties(_.merge({}, CONFIG.getProperties(), tenantRecord.properties), tenant);
            if (subjectProvisioning && CONFIG.get('database', tenant)?.tenantNamespace === undefined) {
                throw new CLASSES.NodicsError('ERR_TNT_PROVISIONING_HELD');
            }
            if (CONFIG.get('database', tenant)?.tenantNamespace !== undefined) {
                tenantRecord = await this.pinTenantNamespace(tenant);
                CONFIG.setProperties(_.merge({}, CONFIG.getProperties(), tenantRecord.properties), tenant);
                SERVICE.DefaultDatabaseConfigurationService.assertTenantNamespaceBinding(tenant);
            }
            if (tenant !== (CONFIG.get('defaultTenant') || 'default')) {
                const owner = SERVICE.DefaultDatabaseConfigurationService;
                // Resolve every effective namespace before opening the first provider.
                for (const module of new Set(['default', ...owner.getDatabaseActiveModules()])) {
                    owner.getDatabaseConfiguration(module, tenant);
                }
            }
            await SERVICE.DefaultDatabaseConnectionHandlerService.createDatabaseConnection(tenant);
            await SERVICE.DefaultDatabaseModelHandlerService.buildModelsForTenant(tenant);
            if (SERVICE.DefaultSearchEngineConnectionHandlerService) {
                await SERVICE.DefaultSearchEngineConnectionHandlerService.createTenantsSearchEngines([tenant]);
                await SERVICE.DefaultSearchSchemaHandlerService.prepareSearchSchema([tenant]);
                await SERVICE.DefaultSearchModelHandlerService.prepareSearchModels(Object.keys(NODICS.getModules()), [tenant]);
                await SERVICE.DefaultSearchModelHandlerService.updateIndexesSchema();
            }
            if (SERVICE.DefaultCronJobService && CONFIG.get('cronjob')?.runOnStartup === true) {
                await SERVICE.DefaultCronJobService.createAllJobs([tenant]);
            }
            if (NODICS.isModuleActive(CONFIG.get('profileModuleName') || 'profile')) {
                await SERVICE.DefaultMandatoryIdentityBootstrapService.prepareTenant({
                    tenant, modules: NODICS.getActiveModules(), source: 'tenant-startup'
                });
            }
            // Namespace admission used default proof; operational issuance must
            // now authenticate the real target principal and target grant.
            const issued = await SERVICE.DefaultInternalAuthenticationProviderService.fetchInternalAuthToken(tenant);
            if (typeof issued?.authToken !== 'string' || !issued.authToken) {
                throw new CLASSES.NodicsError('ERR_TNT_PROVISIONING_HELD');
            }
            NODICS.addInternalAuthToken(tenant, issued.authToken);
        } catch (error) {
            NODICS.removeActiveTenant(tenant);
            throw error;
        }
        return true;
    },

    /** Reports completed canonical runtime preparation without exposing or relabelling credentials. @param {Object} enterprise Current authorized Enterprise record. @returns {boolean} False for provisional, mismatched or unbound subjects. */
    isEnterpriseRuntimeReady: function (enterprise) {
        const tenant = typeof enterprise?.tenant === 'object' ? enterprise.tenant.code : enterprise?.tenant;
        if (!enterprise?.code || !tenant || enterprise.active === false || enterprise.tenant?.active === false ||
            !NODICS.getActiveTenants().includes(tenant) || this._tenantPreparations?.has(tenant) ||
            NODICS.getTenantForEnterprise?.(enterprise.code) !== tenant) return false;
        const defaultTenant = CONFIG.get('defaultTenant') || 'default';
        const subjectProvisioning = tenant !== defaultTenant && CONFIG.get('profile')?.tenantProvisioning?.enabled === true;
        if (!NODICS.getInternalAuthTokens?.()[tenant]) return false;
        if (subjectProvisioning) {
            try {
                if (CONFIG.get('database', tenant)?.tenantNamespace === undefined ||
                    typeof SERVICE.DefaultDatabaseConfigurationService?.assertTenantNamespaceBinding !== 'function') return false;
                SERVICE.DefaultDatabaseConfigurationService.assertTenantNamespaceBinding(tenant);
            } catch { return false; }
        }
        return true;
    },

    /** Exchanges a pure database-owner candidate using the existing default-tenant runtime proof before any target provider opens. */
    pinTenantNamespace: async function (tenant) {
        try {
            const defaultTenant = CONFIG.get('defaultTenant') || 'default';
            const issued = await SERVICE.DefaultInternalAuthenticationProviderService.fetchInternalAuthToken(defaultTenant);
            if (typeof issued?.authToken !== 'string' || !issued.authToken) throw new Error();
            const candidate = SERVICE.DefaultDatabaseConfigurationService.buildTenantNamespaceBinding(tenant);
            const invocation = {
                moduleName: CONFIG.get('profileModuleName') || 'profile',
                serviceName: 'DefaultEnterpriseTenantProvisioningService', operationName: 'bindWithProof',
                apiName: '/internal/tenants/' + encodeURIComponent(tenant) + '/namespace-bindings', methodName: 'POST',
                tenant: defaultTenant, authToken: issued.authToken,
                request: { tenant: defaultTenant, headers: { Authorization: 'Bearer ' + issued.authToken },
                    params: { tenantCode: tenant }, body: candidate },
                requestBody: candidate, responseType: true, maxAttempts: 1,
                secureTransport: { required: true },
                followRedirects: false,
            };
            const logger = SERVICE.DefaultLoggerService;
            if (typeof logger?.runSensitiveOperation !== 'function') throw new Error();
            const response = await logger.runSensitiveOperation(invocation, () => SERVICE.DefaultModuleService.invokeModule(invocation));
            const record = confirmedModuleResponsePayload(response, 1);
            if (record !== response && (response?.code !== 'SUC_PRFL_00000' || record !== response.result)) throw new Error();
            if (!record || record.code !== tenant || record.active !== true ||
                !_.isEqual(record.properties?.database?.tenantNamespaceBindings?.[candidate.scopeKey], candidate.binding)) throw new Error();
            return record;
        } catch { throw new CLASSES.NodicsError('ERR_TNT_PROVISIONING_HELD'); }
    }
};
