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
const { isDeepStrictEqual } = require('node:util');
const { confirmedModuleResponsePayload, confirmedModuleResult } = require('../../utils/utils');
const { serviceRoutePermission } = require('../../../../nAuth/src/utils/utils');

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
     * @param {Object} [humanRequest] Original authenticated employee context for an operation on the signed Enterprise.
     * @returns {Promise<string>} Canonical tenant code for comparison with the signed receiver scope.
     */
    resolveEnterpriseTenant: async function (enterpriseCode, humanRequest) {
        if (typeof enterpriseCode !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(enterpriseCode))
            throw new CLASSES.NodicsError('ERR_ENT_00000');
        if (humanRequest !== undefined) return this.employeeEnterpriseTenant(enterpriseCode, humanRequest);
        const enterprise = await this.loadEnterprise({ entCode: enterpriseCode });
        const tenant = enterprise?.tenant;
        if (enterprise?.code !== enterpriseCode || enterprise.active !== true || tenant?.active !== true ||
            typeof tenant.code !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(tenant.code))
            throw new CLASSES.NodicsError('ERR_ENT_00000');
        return tenant.code;
    },

    /**
     * Confirm only the signed employee's partition. Profile checks current membership and
     * placement. A denial cannot select the runtime credential or the startup inventory.
     * @param {string} enterpriseCode Exact Enterprise already selected by the business owner.
     * @param {Object} request Authenticated operation, never forwarded to Profile.
     * @returns {Promise<string>} The original signed tenant after owner confirmation.
     */
    employeeEnterpriseTenant: async function (enterpriseCode, request) {
        const deny = () => { throw new CLASSES.NodicsError('ERR_AUTH_00003'); };
        try {
            const actor = structuredClone(request.authData);
            const tenant = actor.tenant;
            const token = request.authToken ?? SERVICE.DefaultRequestHandlerPipelineService.getBearerToken(request.authorization);
            const header = request.authorization, originalToken = request.authToken;
            const sensitive = request.router?.requestPrivacy?.sensitive === true;
            const moduleName = CONFIG.get('profileModuleName') || 'profile';
            const modules = SERVICE.DefaultModuleService;
            const targetAuthority = { publication: 'OPERATIONAL' };
            const definition = require('../../../../../../nodics.platform/modules/profile/src/router/routers').profile.principalScopes.mine;
            const local = modules.isLocalModuleActive(moduleName) && modules.isCurrentRuntimeAuthority(targetAuthority);
            const route = local ? NODICS.getRouter('profile_principalscopes_mine', moduleName) : definition;
            const security = SERVICE.DefaultSecuredRequestPipelineService;
            const router = SERVICE.DefaultRequestHandlerPipelineService;
            if (typeof token !== 'string' || !/^[^\s\u0000-\u001f\u007f]+$/.test(token) ||
                typeof tenant !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(tenant) ||
                actor.principalType !== 'human' || actor.tokenType !== 'access' || actor.isSystem || actor.runtimeScope ||
                actor.apiKeyScopes !== undefined || actor.accessRestriction !== undefined ||
                typeof actor.loginId !== 'string' || !actor.loginId.trim() || actor.entCode !== enterpriseCode ||
                (actor.enterpriseCode !== undefined && actor.enterpriseCode !== enterpriseCode) ||
                (actor.tenantCode !== undefined && actor.tenantCode !== tenant)) deny();

            const verify = async () => {
                const verified = await SERVICE.DefaultAuthorizationProviderService.authorizeToken({ authToken: token });
                if (!isDeepStrictEqual(confirmedModuleResult(verified, 'SUC_SYS_00000'), actor) ||
                    !isDeepStrictEqual(request.authData, actor) || request.tenant !== tenant ||
                    request.authToken !== originalToken || request.authorization !== header ||
                    (request.tenantCode !== undefined && request.tenantCode !== tenant) ||
                    [request.entCode, request.enterpriseCode].some(code => code !== undefined && code !== enterpriseCode)) deny();
                if (sensitive) SERVICE.DefaultLoggerService.assertSensitiveRequest(request);
                for (const headers of [request.headers, request.httpRequest?.headers]) {
                    for (const [name, value] of Object.entries(headers || {})) {
                        const key = name.toLowerCase();
                        if ((['x-tenant-code', 'tenant'].includes(key) && value !== tenant) ||
                            (['x-enterprise-code', 'entcode'].includes(key) && value !== enterpriseCode) ||
                            (key === 'authtoken' && value !== token) ||
                            (key === 'authorization' && router.getBearerToken(value) !== token)) deny();
                    }
                }
                if (header !== undefined && router.getBearerToken(header) !== token) deny();
                const gate = { tenant, authData: actor, moduleName, router: route };
                const serviceGroup = CONFIG.get('identityGovernance')?.principalPolicy?.serviceGroup;
                if (security.getEffectiveUserGroupCodes(actor.userGroups).includes(serviceGroup) ||
                    !security.hasAcceptedTokenType(gate) || !security.hasAccessGroup(gate) ||
                    !security.hasRoutePermission(gate) ||
                    !security.isPermissionGranted(definition.permission, security.getGrantedPermissions(gate))) deny();
                if (local && (route !== NODICS.getRouter('profile_principalscopes_mine', moduleName) ||
                    route.active !== true || route.secured !== true || route.moduleName !== moduleName ||
                    route.key !== definition.key || route.method !== definition.method.toLowerCase() ||
                    route.operation !== definition.operation || route.controller !== definition.controller ||
                    !router.isApiExposureEnabled(router.getApiExposureCategory(route), {
                        route, requireAdmission: route.apiExposure?.requireAdmission === true,
                    }))) deny();
            };
            await verify();
            const response = local
                ? await modules.invokeLocalModule({
                    moduleName, targetAuthority, serviceName: 'DefaultPrincipalScopeGovernanceService',
                    operationName: 'getCurrentPrincipalScopes',
                    request: { tenant, authData: structuredClone(actor), authorization: 'Bearer ' + token },
                })
                : await modules.invokeModule({
                    local: false, moduleName, targetAuthority, apiName: definition.key, methodName: definition.method,
                    tenant, authToken: token, header: { 'x-enterprise-code': enterpriseCode }, request: { tenant },
                    secureTransport: { required: true }, followRedirects: false, maxAttempts: 1,
                });
            const proof = confirmedModuleResponsePayload(response, 6);
            if (proof?.principalType !== 'human' || proof.principalCode !== actor.loginId ||
                proof.enterprise?.code !== enterpriseCode || !Array.isArray(proof.scopes) ||
                !Array.isArray(proof.deniedScopes) || proof.scopeCount !== proof.scopes.length ||
                [proof.tenant, proof.tenantCode, proof.enterprise.tenant, proof.enterprise.tenantCode]
                    .some(code => code !== undefined && code !== tenant)) deny();
            await verify();
            return tenant;
        } catch {
            // Never disclose upstream Profile errors or bearer material.
            deny();
        }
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
        const own = code === auth.entCode;
        const routes = require('../../../../../../nodics.platform/modules/profile/src/router/routers').profile.loadDefaults;
        const route = own ? routes.getEnterprise : routes.resolveRuntimeEnterprise;
        if (auth.principalType !== 'service' || auth.isSystem || !auth.permissions?.includes(serviceRoutePermission(route)) ||
            auth.enterpriseCode !== undefined && auth.enterpriseCode !== auth.entCode) fail();
        const payload = own ? {} : { contractVersion: 1, enterpriseCode: code };
        const response = await SERVICE.DefaultModuleService.invokeModule({
            local: false, moduleName, targetAuthority: { publication: 'OPERATIONAL' },
            serviceName: 'DefaultEnterpriseService', operationName: own ? 'getRuntimeEnterprise' : 'resolveRuntimeEnterprise',
            apiName: route.key, methodName: route.method,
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
