/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const path = require('node:path');
const { realpathSync } = require('node:fs');
const { confirmedModuleResponsePayload } = require('../../../../nService/src/utils/utils');
const { NativeHumanAdministratorGroup, NativeEmployeeGroup, NativeCustomerGroup,
    NativePlatformAdministratorGroup } = require('../../../../nAuth/src/utils/enums');
const { excludesHumanEligibilityByServiceGroup } = require('../../../../nAuth/src/utils/utils');

/**
 * @module router/service/request/DefaultSecuredRequestPipelineService
 * @description Secured API request pipeline that validates credentials, authorizes API
 * keys or bearer tokens, resolves active tenant context, checks route access groups,
 * and optionally checks action-level route permissions before controller execution.
 * @layer pipeline
 * @owner router
 * @override Project modules may override this service or secured request pipeline
 * definition to introduce custom IAM, CIAM, OAuth2, SSO, or tenant authorization logic.
 *
 * @property {Object} CLASSES.NodicsError Standard Nodics error class used for authorization failures.
 * @property {Object} SERVICE.DefaultAuthorizationProviderService Authorization provider used for API keys and tokens.
 * @property {Object} request.auth Normalized credential contract produced by `DefaultRequestHandlerPipelineService`.
 * @property {Object} request.authData Authenticated principal, enterprise, tenant, and user group context.
 * @property {string} request.tenant Active tenant resolved from the authorized credential.
 * @property {string[]} request.router.accessGroups Groups allowed to access the selected router.
 * @property {string|string[]} request.router.permission Action permission required by the selected router.
 * @property {string|string[]} request.router.permissionConfig Layered configuration path for route permissions.
 * @property {string|string[]} request.router.authTokenTypes Authenticated token types allowed to invoke the route.
 */
module.exports = {
    /** Compare signed aliases only. An owner may authorize a different target Enterprise. */
    consistentPrincipal: function (auth) {
        return (auth?.entCode === undefined || auth.enterpriseCode === undefined || auth.entCode === auth.enterpriseCode) &&
            (auth?.tenantCode === undefined || auth.tenant === undefined || auth.tenant === auth.tenantCode);
    },

    /**
     * Resolve a request's grants at most once for one synchronous decision.
     * No decision is accepted from the request or retained by the pipeline.
     * @param {Object} request Original authenticated request.
     * @returns {Object} The registered checks with one local grant reader.
     */
    decisionPipeline: function (request) {
        let grants;
        return Object.create(this, {
            getGrantedPermissions: {
                value: subject => subject === request
                    ? (grants ??= this.getGrantedPermissions(request))
                    : this.getGrantedPermissions(subject),
            },
        });
    },

    /** Keep group denial first and retain lazy evaluation for routes without permissions. */
    routeDenial: function (request) {
        const local = this.decisionPipeline(request);
        if (!local.hasAccessGroup(request)) return 'group';
        if (!local.hasRoutePermission(request)) return 'permission';
    },

    /**
     * Awaits selected live tenant preparation only after secured route admission.
     * nService retains inventory, namespace, resource and credential ownership.
     * @param {Object} request Authenticated and authorized request.
     * @param {Object} response Existing response.
     * @param {Object} process Pipeline continuation.
     * @returns {Promise<void>} Advance only after preparation acknowledgement.
     */
    prepareEnterpriseRuntime: async function (request, response, process) {
        try {
            if (CONFIG.get('profile')?.tenantProvisioning?.enabled === true) {
                if (typeof SERVICE.DefaultEnterpriseHandlerService?.ensureAuthenticatedEnterprise !== 'function') {
                    throw new CLASSES.NodicsError('ERR_TNT_PROVISIONING_HELD');
                }
                if (await SERVICE.DefaultEnterpriseHandlerService.ensureAuthenticatedEnterprise(request) !== true) {
                    throw new CLASSES.NodicsError('ERR_TNT_PROVISIONING_HELD');
                }
            }
        } catch (error) {
            return process.error(request, response, error);
        }
        return process.nextSuccess(request, response);
    },
    /**
     * Initializes the secured request pipeline service during service loading.
     *
     * @param {Object} options Nodics initialization options for the active module hierarchy.
     * @returns {Promise<boolean>} Resolves when initialization is complete.
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Finalizes the secured request pipeline service after service loading.
     *
     * @param {Object} options Nodics initialization options for the active module hierarchy.
     * @returns {Promise<boolean>} Resolves when post-initialization is complete.
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Validates that a secured request contains exactly one supported credential.
     *
     * @param {Object} request Nodics request context.
     * @param {Object} request.auth Normalized authentication metadata.
     * @param {Object} response Nodics response context.
     * @param {Object} process Pipeline process controller.
     * @returns {void}
     * @throws Emits `ERR_AUTH_00002` when credentials are missing or ambiguous.
     */
    validateSecuredRequest: function (request, response, process) {
        let credentials = request.auth && request.auth.credentials ? request.auth.credentials : [];
        if (credentials.length === 0) {
            process.error(request, response, new CLASSES.NodicsError('ERR_AUTH_00002'));
        } else if (credentials.length > 1) {
            process.error(request, response, new CLASSES.NodicsError('ERR_AUTH_00002'));
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**
     * Authorizes API-key credentials and resolves enterprise, tenant, person, and user groups.
     *
     * @param {Object} request Nodics request context.
     * @param {string} request.apiKey API key extracted from normalized headers.
     * @param {Object} response Nodics response context.
     * @param {Object} process Pipeline process controller.
     * @returns {void}
     * @sideEffects Writes `request.authData` and active `request.tenant`.
     * @throws Propagates authorization provider errors through the pipeline.
     */
    authorizeAPIKey: async function (request, response, process) {
        if (request.apiKey) {
            try {
                this.LOG.debug('Authorizing API key credential');
                const success = await SERVICE.DefaultAuthorizationProviderService.authorizeAPIKey(request);
                if (!success?.person || confirmedModuleResponsePayload(success, 0) !== success ||
                    typeof success.enterprise?.tenant?.code !== 'string' || !success.enterprise.tenant.code ||
                    typeof success.enterprise.code !== 'string' || !success.enterprise.code ||
                    (success.tenant !== undefined && success.tenant !== success.enterprise.tenant.code) ||
                    (request.tenant !== undefined && request.tenant !== success.enterprise.tenant.code) ||
                    (request.entCode !== undefined && request.entCode !== success.enterprise.code))
                    throw new CLASSES.NodicsError('ERR_AUTH_00001');
                const apiKeyScopes = success.person.apiKeyScopes ?? [];
                if (!Array.isArray(apiKeyScopes) || apiKeyScopes.some(code =>
                    typeof code !== 'string' || !/^[A-Za-z][A-Za-z0-9_.:-]{0,191}$/.test(code)))
                    throw new CLASSES.NodicsError('ERR_AUTH_00001');
                request.authData = {
                    enterprise: success.enterprise,
                    tenant: success.enterprise.tenant.code,
                    entCode: success.enterprise.code,
                    person: success.person,
                    userGroups: success.person.userGroupCodes || UTILS.getUserGroupCodes(success.person.userGroups),
                    permissions: [...new Set(apiKeyScopes)],
                    apiKeyScopes: apiKeyScopes
                };
                request.tenant = success.enterprise.tenant.code;
            } catch (error) {
                return process.error(request, response, error);
            }
        }
        return process.nextSuccess(request, response);
    },

    /**
     * Authorizes bearer token credentials and resolves active principal context.
     *
     * @param {Object} request Nodics request context.
     * @param {string} request.authToken Bearer token extracted from normalized headers.
     * @param {Object} response Nodics response context.
     * @param {Object} process Pipeline process controller.
     * @returns {void}
     * @sideEffects Writes `request.authData` and active `request.tenant`.
     * @throws Emits `ERR_AUTH_00001` for invalid token payloads or provider failures.
     */
    authorizeAuthToken: async function (request, response, process) {
        if (request.authToken) {
            try {
                this.LOG.debug('Authorizing bearer token credential');
                const verified = await SERVICE.DefaultAuthorizationProviderService.authorizeToken(request);
                const auth = confirmedModuleResponsePayload(verified, 1);
                if (!/^SUC_/.test(verified?.code || '') || !auth || auth !== verified.result || !this.consistentPrincipal(auth) ||
                    typeof auth.tenant !== 'string' || !auth.tenant ||
                    (request.tenant !== undefined && request.tenant !== auth.tenant) ||
                    (request.entCode !== undefined && request.entCode !== auth.entCode))
                    throw new CLASSES.NodicsError('ERR_AUTH_00001');
                request.authData = auth;
                request.tenant = auth.tenant;
            } catch (error) {
                return process.error(request, response, error);
            }
        }
        return process.nextSuccess(request, response);
    },

    /**
     * Ensures secured authorization produced both enterprise and tenant context.
     *
     * @param {Object} request Nodics request context.
     * @param {Object} request.authData Authenticated principal context.
     * @param {string} request.tenant Active tenant resolved from credential.
     * @param {Object} response Nodics response context.
     * @param {Object} process Pipeline process controller.
     * @returns {void}
     * @throws Emits `ERR_AUTH_00002` when secured request context is incomplete.
     */
    validateRequestData: function (request, response, process) {
        if (!request.authData || !request.authData.entCode) {
            process.error(request, response, new CLASSES.NodicsError('ERR_AUTH_00002', 'Invalid secured request'));
        } else if (!request.tenant) {
            process.error(request, response, new CLASSES.NodicsError('ERR_AUTH_00002', 'Invalid secured request'));
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**
     * Verifies that the authenticated principal belongs to at least one router access group
     * and, when configured, has the route action permission.
     *
     * @param {Object} request Nodics request context.
     * @param {Object} request.authData Authenticated principal context.
     * @param {string[]} request.authData.userGroups Principal user group codes.
     * @param {Object} request.router Effective router definition.
     * @param {string[]} request.router.accessGroups Allowed access groups for this route.
     * @param {Object} response Nodics response context.
     * @param {Object} process Pipeline process controller.
     * @returns {void}
     * @throws Emits `ERR_AUTH_00003` when the principal cannot access the route.
     */
    checkAccess: function (request, response, process) {
        const auth = request.authData || {};
        // A signed purpose can only narrow existing authorization. It never substitutes for route, group or action checks.
        if (auth.accessRestriction!==undefined && (auth.tokenType!=='access' || !auth.accessRestriction?.purpose ||
            request.router?.restrictedPurpose!==auth.accessRestriction.purpose ||
            !/^[a-f0-9]{32}$/.test(auth.accessRestriction.scope || ''))) {
            return process.error(request,response,new CLASSES.NodicsError('ERR_AUTH_00003','Restricted session'));
        }
        if (auth.runtimeScope && (auth.tokenType !== 'service' || !Array.isArray(auth.modules) ||
            (!auth.modules.includes(request.moduleName) && !this.hasOwnerRuntimeCaller(request)))) {
            process.error(request, response, new CLASSES.NodicsError('ERR_AUTH_00003', 'Runtime credential does not authorize the requested module'));
            return;
        }
        if (!this.hasAcceptedTokenType(request)) {
            process.error(request, response, new CLASSES.NodicsError('ERR_AUTH_00003', 'authenticated token type cannot execute this action'));
            return;
        }
        const denial = this.routeDenial(request);
        if (denial) {
            process.error(request, response, new CLASSES.NodicsError('ERR_AUTH_00003', denial === 'group'
                ? 'current user do not have access to this resource'
                : 'current user does not have permission to execute this action'));
            return;
        }
        process.nextSuccess(request, response);
    },

    /** Checks a signed human against one owner route without executing it or accepting a delegated bearer. */
    allowsHumanRoute: function (request, router) {
        const auth = request?.authData;
        const enterprise = auth?.enterpriseCode || auth?.entCode;
        if (!auth || auth.principalType !== 'human' || auth.tokenType !== 'access' || auth.isSystem ||
            auth.accessRestriction !== undefined || auth.runtimeScope || auth.apiKeyScopes !== undefined ||
            !auth.tenant || request.tenant !== auth.tenant || !enterprise ||
            [auth.entCode, auth.enterpriseCode, request.entCode, request.enterpriseCode].some(code =>
                code !== undefined && code !== enterprise) ||
            router?.secured !== true || router.active === false) return false;
        const subject = { tenant: request.tenant, authData: auth, router };
        return this.hasAcceptedTokenType(subject) && !this.routeDenial(subject);
    },

    /** Require both the owner's minimum and the active receiver's effective command and exposure. */
    allowsHumanCommand: function (request, definition, route, configuration = CONFIG) {
        const admission = SERVICE.DefaultRequestHandlerPipelineService;
        const category = admission?.getApiExposureCategory?.(route);
        return Boolean(category && definition && route && route.key === definition.key &&
            route.controller === definition.controller && route.operation === definition.operation &&
            route.method?.toLowerCase() === definition.method?.toLowerCase() &&
            admission.isApiExposureEnabled?.(category, { route, requireAdmission: route.apiExposure?.requireAdmission === true },
                configuration) === true && this.allowsHumanRoute(request, definition) && this.allowsHumanRoute(request, route));
    },

    /** Evaluate a peer hint against the same user on every configured node. The receiver reauthorizes execution. */
    allowsReceiverCommand: function (request, name, group, operation, server, action) {
        if (!server) return false;
        const nodes = SERVICE.DefaultDeploymentModuleOwnershipService?.receiverRoutes?.(name, group, operation, server);
        return Boolean(nodes?.length && nodes.every(node => node &&
            (!action || (action.ownerModule === name && action.operationRoute === node.definition?.key &&
                action.httpMethod === node.definition?.method && action.permission === node.definition?.permission)) &&
            this.allowsHumanCommand(request, node.definition, node.route,
                { get: key => key === 'apiExposure' ? node.exposure : undefined })));
    },

    /** Admits a signed caller capability declared on the exact protected Framework owner route. */
    hasOwnerRuntimeCaller: function (request) {
        const route = request.router;
        const caller = route?.runtimeCallerModule;
        const qualifies = definition => definition?.secured === true &&
            definition.apiExposure === 'moduleInternal' && definition.requestPrivacy?.sensitive === true &&
            definition.cache?.enabled === false && definition.permissionConfig === 'authSecurity.internalToken.routePermission' &&
            Array.isArray(definition.authTokenTypes) && definition.authTokenTypes.length === 1 &&
            definition.authTokenTypes[0] === 'service' && typeof definition.method === 'string' &&
            definition.method.toLowerCase() === 'post' &&
            typeof definition.controller === 'string' && typeof definition.operation === 'string' && !definition.handler;
        if (!caller || !request.authData.modules.includes(caller) || !qualifies(route) ||
            route.moduleName !== request.moduleName) return false;
        try {
            const root = path.dirname(realpathSync(NODICS.getNodicsHome()));
            const moduleRoot = realpathSync(NODICS.getRawModule(request.moduleName)?.path);
            if (!moduleRoot.startsWith(root + path.sep)) return false;
            const ownerRoutes = require(path.join(moduleRoot, 'src', 'router', 'routers.js'))[request.moduleName];
            return Object.values(ownerRoutes || {}).some(group => Object.values(group || {}).some(definition =>
                qualifies(definition) && definition.runtimeCallerModule === caller &&
                ['key', 'controller', 'operation'].every(name => definition[name] === route[name])));
        } catch {
            return false;
        }
    },

    /**
     * Enforces an optional route-level token-type boundary after token authorization.
     * Routes without `authTokenTypes` preserve the existing authentication contract.
     *
     * @param {Object} request Nodics request context.
     * @returns {boolean} True when the authenticated token type is accepted by the route.
     */
    hasAcceptedTokenType: function (request) {
        let accepted = this.normalizePermissions(request.router && request.router.authTokenTypes);
        if (accepted.length === 0) return request.router?.authTokenTypes === undefined;
        let tokenType = request.authData && request.authData.tokenType;
        return typeof tokenType === 'string' && accepted.includes(tokenType);
    },

    /**
     * Checks route access-group compatibility.
     *
     * @param {Object} request Nodics request context.
     * @returns {boolean} True when user has one allowed access group.
     */
    hasAccessGroup: function (request) {
        if (this.hasPlatformFullAccess(request)) return true;
        if (!Array.isArray(request.router?.accessGroups)) return false;
        if (request.authData && request.authData.runtimeScope) {
            const policy = (CONFIG.get('authSecurity') || {}).internalToken || {};
            const allowed = Array.isArray(policy.runtimeAccessGroups) ? policy.runtimeAccessGroups : [];
            return (request.router && request.router.accessGroups || []).some(group => allowed.includes(group));
        }
        let userGroups = request.authData && request.authData.userGroups ? request.authData.userGroups : [];
        let accessGroups = request.router && request.router.accessGroups ? request.router.accessGroups : [];
        let effectiveUserGroupCodes = this.getEffectiveUserGroupCodes(userGroups);
        const principal = request.authData?.principalType;
        return Array.isArray(accessGroups) && effectiveUserGroupCodes.some(group => {
            if ((principal === 'human' || principal === 'customer') && excludesHumanEligibilityByServiceGroup([group])) return false;
            if (principal === 'customer' && [NativeEmployeeGroup, NativeHumanAdministratorGroup,
                NativePlatformAdministratorGroup].some(identity => identity.definition.includes(group))) return false;
            if (principal === 'human' && NativeCustomerGroup.definition.includes(group)) return false;
            return accessGroups.includes(group);
        });
    },

    /**
     * Checks action-level route permission when route metadata asks for it.
     * Routes may define literal `permission`/`permissions` values or
     * `permissionConfig` paths that resolve through the effective layered
     * configuration.
     *
     * @param {Object} request Nodics request context.
     * @returns {boolean} True when route permission check passes.
     */
    hasRoutePermission: function (request) {
        const router = request.router || {};
        if (!this.consistentPrincipal(request.authData)) return false;
        const signedTenant = request.authData?.tenant;
        if (signedTenant !== undefined && request.tenant !== undefined && signedTenant !== request.tenant) return false;
        if ([router.permission, router.permissions, router.permissionConfig].every(value => value === undefined)) return true;
        const runtimeBound = Boolean(request.authData?.runtimeScope);
        const tenant = signedTenant || request.tenant;
        const hosted = tenant && (typeof CONFIG.getProperties !== 'function' || CONFIG.getProperties(tenant));
        const required = [this.getRoutePermissions(router, hosted ? tenant : undefined)];
        if (runtimeBound && hosted && router.permissionConfig !== undefined) required.push(this.getRoutePermissions(router));
        if (required.some(permissions => !permissions.length)) return false;
        const grantedPermissions = this.getGrantedPermissions(request);
        return required.every(permissions =>
            permissions.some(permission => this.isPermissionGranted(permission, grantedPermissions)));
    },

    /**
     * Returns route permission metadata as a normalized list.
     *
     * @param {Object} router Effective router definition.
     * @returns {string[]} Required route permissions.
     */
    getRoutePermissions: function (router, tenant) {
        const permissions = [];
        for (const literal of [router.permissions, router.permission]) {
            if (literal === undefined) continue;
            const values = this.normalizePermissions(literal);
            if (!values.length || values.some(value => typeof value !== 'string' || !value.trim())) return [];
            permissions.push(...values);
        }
        if (router.permissionConfig !== undefined) {
            const resolved = this.resolveConfiguredRoutePermissions(router.permissionConfig, tenant);
            if (!resolved.length) return [];
            permissions.push(...resolved);
        }
        return Array.from(new Set(permissions));
    },

    /** Normalizes route permission metadata to an array. */
    normalizePermissions: function (permissions) {
        if (typeof permissions === 'string') {
            return [permissions];
        }
        return Array.isArray(permissions) ? permissions : [];
    },

    /** Resolves one or more route permission configuration paths. */
    resolveConfiguredRoutePermissions: function (permissionConfig, tenant) {
        const permissions = [];
        for (const path of this.normalizePermissions(permissionConfig)) {
            if (typeof path !== 'string' || !path.trim()) return [];
            const values = this.normalizePermissions(this.getConfigurationValue(path, tenant));
            if (!values.length || values.some(value => typeof value !== 'string' || !value.trim())) return [];
            permissions.push(...values);
        }
        return permissions;
    },

    /** Reads a layered configuration value by direct key or dotted path. */
    getConfigurationValue: function (configPath, tenant) {
        if (!configPath || typeof CONFIG === 'undefined' || typeof CONFIG.get !== 'function') return undefined;
        let directValue = CONFIG.get(configPath, tenant);
        if (directValue !== undefined) return directValue;
        let pathParts = configPath.split('.');
        let value = CONFIG.get(pathParts.shift(), tenant);
        while (value !== undefined && value !== null && pathParts.length > 0) {
            value = value[pathParts.shift()];
        }
        return value;
    },

    /**
     * Returns principal and group-derived permissions.
     *
     * @param {Object} request Nodics request context.
     * @returns {string[]} Granted permission list.
     */
    getGrantedPermissions: function (request) {
        let authData = request.authData || {};
        if (!this.consistentPrincipal(authData)) return [];
        // Explicit empty grants are authoritative, including after revocation.
        if (authData.accessRestriction || authData.runtimeScope || authData.apiKeyScopes !== undefined)
            return this.normalizePermissions(authData.permissions).filter(code =>
                typeof code === 'string' && !code.includes('*') && (authData.apiKeyScopes === undefined ||
                    Array.isArray(authData.apiKeyScopes) && authData.apiKeyScopes.includes(code)));
        const permissions = Object.hasOwn(authData, 'permissions') ? authData.permissions :
            authData.userGroupPermissions ?? this.getHydratedGroupPermissions(authData.userGroups || []);
        return this.normalizePermissions(permissions).filter(permission =>
            permission !== '*' || this.hasPlatformFullAccessContext(authData, request.tenant));
    },

    /**
     * Admits the reserved persisted full-access grant only for a native human Platform session.
     * Authentication and current security stamps are verified by the existing credential owner.
     * @param {Object} auth Authenticated claims, never request headers or a platform-admin flag.
     * @param {string} [tenant] Target request tenant; full access never grants a cross-tenant shortcut.
     * @returns {boolean} Eligibility only; the caller must still possess the explicit permission.
     */
    hasPlatformFullAccessContext: function (auth, tenant) {
        const groups = auth?.userGroups || [];
        if (auth?.principalType !== 'human' || auth.tokenType !== 'access' ||
            auth.authenticationMethod !== 'PASSWORD' || typeof CONFIG === 'undefined') return false;
        const retained = auth.allUserGroupCodes;
        if (!this.consistentPrincipal(auth) || !Array.isArray(groups) ||
            (retained !== undefined && !Array.isArray(retained)) ||
            !CONFIG.get('identityGovernance')?.principalPolicy?.serviceGroup) return false;
        return !auth.isSystem && !auth.runtimeScope &&
            !auth.sessionContext && !auth.externalIdentityLinkCode &&
            auth.tenant === (CONFIG.get('defaultTenant') || 'default') &&
            (tenant === undefined || tenant === auth.tenant) &&
            auth.entCode === (CONFIG.get('defaultEnterprise') || 'default') &&
            groups.some(group => NativePlatformAdministratorGroup.definition.includes(this.resolveUserGroupCode(group)) && group?.active !== false) &&
            !excludesHumanEligibilityByServiceGroup(this.getEffectiveUserGroupCodes(groups).concat(retained || []));
    },

    /**
     * Project the current owner's grants and Platform classification together.
     * getGrantedPermissions retains the reserved grant only for a qualified
     * Platform session. Consumers must resolve again across trust boundaries.
     * @param {Object} request Original authenticated request.
     * @returns {{permissions: string[], platform: boolean}} Current decision inputs.
     */
    getAuthorizationView: function (request) {
        const local = this.decisionPipeline(request);
        return { permissions: local.getGrantedPermissions(request), platform: local.hasPlatformFullAccess(request) };
    },

    /** Returns explicit human Platform full access; other owners retain their tenant and lifecycle checks. */
    hasPlatformFullAccess: function (request) {
        return this.hasPlatformFullAccessContext(request.authData, request.tenant) && this.getGrantedPermissions(request).includes('*');
    },

    /**
     * Returns permissions embedded in hydrated group objects carried by an
     * authenticated principal. Token claims normally carry group codes, but API
     * key authorization and some custom providers may carry full group objects.
     *
     * @param {Array<string|Object>} userGroups Authenticated group codes or objects.
     * @returns {string[]} Permissions attached to hydrated group objects.
     */
    getHydratedGroupPermissions: function (userGroups) {
        if (typeof UTILS === 'undefined' || typeof UTILS.getUserGroupPermissions !== 'function') {
            return [];
        }
        return UTILS.getUserGroupPermissions((userGroups || []).filter(userGroup => {
            return userGroup && typeof userGroup === 'object';
        })) || [];
    },

    /**
     * Returns group codes only from authenticated claims or persisted hydrated ancestry.
     * Configuration defines route requirements, never additional principal authority.
     * @param {Array<string|Object>} userGroups Authenticated group codes or objects.
     * @returns {string[]} Effective persisted group codes.
     */
    getEffectiveUserGroupCodes: function (userGroups) {
        const groupCodes = [], visited = new Set();
        const visit = group => {
            const code = this.resolveUserGroupCode(group);
            if (!code || visited.has(code) || group?.active === false) return;
            visited.add(code);
            groupCodes.push(code);
            if (group && typeof group === 'object' && Array.isArray(group.parentGroups)) {
                group.parentGroups.forEach(visit);
            }
        };
        if (Array.isArray(userGroups)) userGroups.forEach(visit);
        return groupCodes;
    },

    /**
     * Resolves a user group code from token claims or hydrated group objects.
     *
     * @param {string|Object} userGroup User group code or object.
     * @returns {string|undefined} User group code.
     */
    resolveUserGroupCode: function (userGroup) {
        if (typeof userGroup === 'string') return userGroup;
        if (userGroup && typeof userGroup.code === 'string') return userGroup.code;
        return undefined;
    },

    /**
     * Determines if a required permission is granted.
     *
     * @param {string} requiredPermission Required permission.
     * @param {string[]} grantedPermissions Granted permissions.
     * @returns {boolean} True when permission is granted.
     */
    isPermissionGranted: function (requiredPermission, grantedPermissions) {
        return require('../../utils/utils').isPermissionGranted(requiredPermission, grantedPermissions);
    },

    /** Match only a namespace wildcard with its separator. */
    matchesWildcardPermission: function (requiredPermission, grantedPermission) {
        return require('../../utils/utils').matchesWildcardPermission(requiredPermission, grantedPermission);
    }
};
