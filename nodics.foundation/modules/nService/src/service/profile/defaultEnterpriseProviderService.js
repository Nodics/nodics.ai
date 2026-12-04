/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module service/profile/DefaultEnterpriseProviderService
 * @description Resolves Enterprise placement for incoming requests through the
 * local Operational Profile service or the signed HTTPS peer contract.
 * @layer service
 * @owner nService
 * @override Project modules may override this provider to integrate external
 * enterprise registries, CIAM systems, or tenant resolution policies while
 * preserving enterprise-code based lookup.
 *
 * @property {string} request.entCode Enterprise code resolved from request token/header.
 * @property {string} CONFIG.defaultTenant Startup/default tenant used for profile lookup.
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
     * Resolves the storage partition from the current active Profile Enterprise.
     * @param {string} enterpriseCode Business owner of the item or operation.
     * @param {Object} [humanRequest] Original private request for a human operation on its own Enterprise.
     * @returns {Promise<string>} Canonical tenant code for comparison with the signed receiver scope.
     */
    resolveEnterpriseTenant: async function (enterpriseCode, humanRequest) {
        if (typeof enterpriseCode !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(enterpriseCode))
            throw new CLASSES.NodicsError('ERR_ENT_00000');
        let enterprise;
        if (humanRequest !== undefined) {
            SERVICE.DefaultLoggerService.assertSensitiveRequest(humanRequest);
            if (typeof humanRequest?.authToken !== 'string' || !humanRequest.authToken)
                throw new CLASSES.NodicsError('ERR_AUTH_00003');
            const verified = await SERVICE.DefaultAuthorizationProviderService.authorizeToken({ authToken: humanRequest.authToken });
            const actor = verified?.result;
            if (verified?.code !== 'SUC_SYS_00000' || verified.success === false || verified.error ||
                (verified.errors && (!Array.isArray(verified.errors) || verified.errors.length)) ||
                actor?.principalType !== 'human' || actor.tokenType !== 'access' || actor.isSystem || actor.runtimeScope ||
                !actor.loginId || actor.entCode !== enterpriseCode || (actor.enterpriseCode !== undefined && actor.enterpriseCode !== enterpriseCode))
                throw new CLASSES.NodicsError('ERR_AUTH_00003');
            const inventory = await SERVICE.DefaultEnterpriseHandlerService.fetchEnterprise();
            const matches = inventory.filter(row => row.code === enterpriseCode);
            if (matches.length !== 1 || matches[0].tenant?.code !== actor.tenant)
                throw new CLASSES.NodicsError('ERR_ENT_00000');
            enterprise = matches[0];
        } else {
            enterprise = await this.loadEnterprise({ entCode: enterpriseCode });
        }
        const tenant = enterprise?.tenant;
        if (enterprise?.code !== enterpriseCode || enterprise.active !== true || tenant?.active !== true ||
            typeof tenant.code !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(tenant.code))
            throw new CLASSES.NodicsError('ERR_ENT_00000');
        return tenant.code;
    },

    /**
     * Loads Enterprise placement from the authoritative Profile owner.
     *
     * @param {Object} request Enterprise lookup request.
     * @param {string} request.entCode Enterprise code.
     * @returns {Promise<Object>} Enterprise model.
     * @throws {CLASSES.NodicsError} When enterprise cannot be found.
     */
    loadEnterprise: async function (request) {
        const moduleName = CONFIG.get('profileModuleName') || 'profile';
        const transport = SERVICE.DefaultModuleService;
        if (!transport.isLocalModuleActive(moduleName) ||
            !transport.isCurrentRuntimeAuthority({ publication: 'OPERATIONAL' })) {
            return this.loadRuntimeEnterprise(request);
        }
        const code = request.entCode;
        if (typeof code !== 'string' || !code.trim()) throw new CLASSES.NodicsError('ERR_ENT_00000');
        try {
            const enterprise = await transport.invokeLocalModule({
                moduleName,
                serviceName: 'DefaultEnterpriseService',
                operationName: 'retrieveEnterprise',
                request: code,
            });
            if (enterprise?.code !== code || enterprise.active !== true || enterprise.tenant?.active !== true ||
                typeof enterprise.tenant.code !== 'string' || !enterprise.tenant.code.trim())
                throw new CLASSES.NodicsError('ERR_ENT_00000');
            return enterprise;
        } catch (error) {
            throw new CLASSES.NodicsError(error?.code === 'ERR_AUTH_00003' ? 'ERR_AUTH_00003' : error);
        }
    },

    /**
     * Resolves Enterprise placement through the Operational Profile peer using the original signed runtime context.
     * @param {Object} request Lookup request containing the target Business Enterprise code.
     * @returns {Promise<Object>} Exact Enterprise and Tenant placement.
     */
    loadRuntimeEnterprise: async function (request) {
        const fail = () => { throw new CLASSES.NodicsError('ERR_ENT_00000'); };
        const code = request.entCode, tenant = CONFIG.get('defaultTenant') || 'default';
        if (typeof code !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(code)) fail();
        const token = NODICS.getInternalAuthToken(tenant);
        if (typeof token !== 'string' || !token) fail();
        const verified = await SERVICE.DefaultAuthorizationProviderService.authorizeToken({ authToken: token });
        if (!/^SUC_/.test(verified?.code || '') || verified.success === false || verified.error ||
            verified.errors && (!Array.isArray(verified.errors) || verified.errors.length) || !verified.result) fail();
        const auth = structuredClone(verified.result), moduleName = CONFIG.get('profileModuleName') || 'profile';
        SERVICE.DefaultServiceTokenService.requireRuntimePrincipal({ tenant, authData: auth }, moduleName);
        if (auth.principalType !== 'service' || auth.isSystem || !auth.permissions?.includes('profile.enterprise.search') ||
            auth.enterpriseCode !== undefined && auth.enterpriseCode !== auth.entCode) fail();
        const own = code === auth.entCode;
        const payload = own ? {} : { contractVersion: 1, enterpriseCode: code };
        const response = await SERVICE.DefaultModuleService.invokeModule({
            local: false, moduleName, targetAuthority: { publication: 'OPERATIONAL' },
            serviceName: 'DefaultEnterpriseService', operationName: own ? 'getRuntimeEnterprise' : 'resolveRuntimeEnterprise',
            apiName: own ? '/enterprise/get' : '/internal/enterprise/resolve', methodName: own ? 'GET' : 'POST',
            tenant, authToken: token, header: { 'x-enterprise-code': auth.entCode },
            request: { tenant, entCode: auth.entCode, authData: auth, payload }, requestBody: payload,
            responseType: true, maxAttempts: 1, secureTransport: { required: true }, followRedirects: false,
        }).catch(error => {
            if (error?.code === 'ERR_AUTH_00003') {
                throw new CLASSES.NodicsError('ERR_AUTH_00003');
            }
            throw error;
        });
        const rows = response?.result, enterprise = Array.isArray(rows) && rows.length === 1 ? rows[0] : undefined;
        if (!/^SUC_/.test(response?.code || '') || response.success === false || response.error ||
            response.errors && (!Array.isArray(response.errors) || response.errors.length) ||
            !enterprise || enterprise.code !== code || enterprise.active !== true || enterprise.tenant?.active !== true) fail();
        if (own) {
            if (enterprise.tenant.code !== auth.tenant) fail();
        } else if (Object.keys(enterprise).sort().join(',') !== 'active,code,tenant' ||
            Object.keys(enterprise.tenant).sort().join(',') !== 'active,code' ||
            typeof enterprise.tenant.code !== 'string' ||
            !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(enterprise.tenant.code)) fail();
        return structuredClone(enterprise);
    }
};
