/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module profile/service/identity/DefaultRuntimeAuthorizationService
 * @description Validates authenticated service credentials, signed runtime placement and module scope before issuance or renewal. Every tenant requires its exact active Profile assignment. Dedicated namespaces also require the original tenant binding.
 * @layer service
 * @owner profile
 * @override Identity providers may supply authenticated service principals; deployment grants remain governed Profile assignments and cannot be inferred from caller declarations.
 */
const { canonicalRuntimeScope, serviceRoutePermission } = require('../../../../../../nodics.foundation/modules/nAuth/src/utils/utils');
const { NativeRuntimePrincipal } = require('../../../../../../nodics.foundation/modules/nAuth/src/utils/enums');
const { isDeepStrictEqual } = require('node:util');
const { confirmedGeneratedInsertRow } = require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');

const profileRoutes = require('../../router/routers').profile.loadDefaults;

module.exports = {
    /** Keep lookup and renewal bound to the original protected service operations. */
    startupDuties: function () {
        const token = require('../../../../../../nodics.foundation/modules/nAuth/config/properties').authSecurity.internalToken.routePermission;
        const lookup = serviceRoutePermission(profileRoutes.getEnterprise);
        if (CONFIG.get('authSecurity')?.internalToken?.routePermission !== token ||
            serviceRoutePermission(profileRoutes.resolveRuntimeEnterprise) !== lookup) this.deny();
        return [token, lookup];
    },

    /** Imports explicitly bound deployment assignments without restoring revoked or narrowed authority. */
    ensureDeploymentAll: async function (service, request) {
        const fail = () => { throw new CLASSES.NodicsError('ERR_AUTH_00003', 'Explicit deployment assignment import is invalid'); };
        if (service !== SERVICE.DefaultPrincipalScopeAssignmentService || !request?.authData ||
            !Array.isArray(request.models) || !request.models.length || request.models.length > 1000) fail();
        const { tenant, authData } = request;
        const models = structuredClone(request.models), codes = new Set(), placements = new Set();
        await SERVICE.DefaultIdentityCatalogueGovernanceService.authorizeSeed(request, service);
        const read = async model => {
            const inspect = async query => {
                const rows = await SERVICE.DefaultPrincipalSecurityStampGovernanceService.inventory(
                    service, tenant, query,
                );
                if (!Array.isArray(rows) || rows.length > 1) fail();
                return rows[0];
            };
            const original = await inspect({ code: model.code }) || await inspect({
                    principalType: 'service', principalCode: model.principalCode,
                    scopeType: 'RUNTIME_DEPLOYMENT', tenantCode: model.tenantCode, enterpriseCode: model.enterpriseCode,
                    ...Object.fromEntries(['projectCode', 'environmentCode', 'serverCode', 'instanceCode'].map(key =>
                        ['runtimeScope.' + key, model.runtimeScope[key]])),
            });
            if (original && (!original._id || ['code', 'principalType', 'principalCode', 'scopeType', 'scopeCode',
                'tenantCode', 'enterpriseCode', 'inheritanceMode'].some(key => original[key] !== model[key]) ||
                ['projectCode', 'environmentCode', 'serverCode', 'instanceCode'].some(key => original.runtimeScope?.[key] !== model.runtimeScope[key]))) fail();
            return original;
        };
        for (const model of models) {
            if (!model || Object.getPrototypeOf(model) !== Object.prototype || model._id ||
                Object.keys(model).some(key => key.startsWith('$') || key.includes('.')) ||
                model.scopeType !== 'RUNTIME_DEPLOYMENT' || model.scopeCode !== model.code ||
                model.tenantCode !== tenant || model.status !== 'ACTIVE' || model.active !== true ||
                model.effect !== 'ALLOW' || codes.has(model.code)) fail();
            this.assertCode(model.code, 'assignment code');
            this.validateAssignment(model);
            if (model.runtimeScope.independentPermissions) fail(); // Only the reviewed access change can record this provenance.
            model.runtimeScope = canonicalRuntimeScope(model.runtimeScope);
            const placement = JSON.stringify([model.tenantCode, model.enterpriseCode, model.principalCode,
                ...['projectCode', 'environmentCode', 'serverCode', 'instanceCode'].map(key => model.runtimeScope[key])]);
            if (placements.has(placement)) fail();
            placements.add(placement); codes.add(model.code);
        }
        const dedicated = tenant !== (CONFIG.get("defaultTenant") || "default");
        const qualify = async model => {
            if (!dedicated) return;
            const scope = model.runtimeScope;
            const bootstrap = SERVICE.DefaultMandatoryIdentityBootstrapService;
            const code = bootstrap.runtimeDeploymentGrantCode(scope.environmentCode, scope.serverCode);
            if (model.principalCode !== NativeRuntimePrincipal.definition[0] || model.code !== code ||
                model.enterpriseCode !== await SERVICE.DefaultEnterpriseTenantProvisioningService.authorizeRuntimeBootstrapScope(tenant, scope)) fail();
            const authorityTenant = CONFIG.get("defaultTenant") || "default";
            const principal = { tenant: authorityTenant, entCode: CONFIG.get("defaultAuthDetail", authorityTenant)?.entCode,
                serviceId: model.principalCode };
            const parent = await this.approvedDeployment(principal, scope, scope.modules, CONFIG.get("profile")?.tenantProvisioning?.permission);
            if (!parent || scope.permissions.some(permission => !parent.permissions.includes(permission)) ||
                (parent.effectiveTo != null && (model.effectiveTo == null ||
                    new Date(model.effectiveTo).getTime() > new Date(parent.effectiveTo).getTime()))) fail();
        };
        // Compare member sets on readback while retaining every other field exactly as admitted.
        const matches = (row, model) => row && Object.keys(model).every(field =>
            isDeepStrictEqual(field === 'runtimeScope' ? canonicalRuntimeScope(row[field]) : row[field], model[field]));
        const originals = [];
        for (const model of models) originals.push(await read(model));
        for (let index = 0; index < models.length; index++) {
            if (!originals[index]) {
                await qualify(models[index]);
                await SERVICE.DefaultIdentityCatalogueService.requirePermissions(models[index].runtimeScope.permissions);
            }
        }
        for (let index = 0; index < models.length; index++) {
            if (originals[index]) continue;
            await qualify(models[index]);
            await SERVICE.DefaultIdentityCatalogueGovernanceService.authorizeSeed(request, service);
            if (request.tenant !== tenant || request.authData !== authData) fail();
            const saved = await service.save({ tenant, authData,
                model: structuredClone(models[index]), options: { insertOnly: true } });
            const row = confirmedGeneratedInsertRow(saved);
            if (!row || [saved.success, saved.acknowledged, row.acknowledged].some(value => value !== undefined && value !== true) ||
                !matches(row, models[index])) fail();
            const confirmed = await read(models[index]);
            if (!matches(confirmed, models[index])) fail();
        }
        return { result: models.map(model => ({ code: model.code })) };
    },
    /** Rejects malformed or unbounded identifiers without reflecting credential values. */
    assertCode: function (value, label) {
        if (typeof value !== 'string' || !/^[A-Za-z][A-Za-z0-9_.:-]{0,191}$/.test(value)) {
            throw new CLASSES.NodicsError('ERR_AUTH_00003', 'Invalid runtime authorization ' + label);
        }
        return value;
    },

    /** Validates a direct deployment assignment at the existing Profile governance boundary. */
    validateAssignment: function (assignment) {
        if (assignment.scopeType !== 'RUNTIME_DEPLOYMENT') return assignment;
        if (assignment.principalType !== 'service' || assignment.inheritanceMode !== 'DIRECT' || assignment.groupCode ||
            !assignment.principalCode || !assignment.tenantCode || !assignment.enterpriseCode) {
            throw new CLASSES.NodicsError('ERR_AUTH_00003', 'Runtime authorization requires a direct service principal, tenant and enterprise');
        }
        const scope = assignment.runtimeScope;
        if (!scope || typeof scope !== 'object' || Array.isArray(scope) ||
            Object.keys(scope).some(key => !['projectCode', 'environmentCode', 'serverCode', 'instanceCode', 'modules', 'permissions', 'independentPermissions'].includes(key))) {
            throw new CLASSES.NodicsError('ERR_AUTH_00003', 'Runtime deployment scope is required');
        }
        for (const key of ['projectCode', 'environmentCode', 'serverCode', 'instanceCode']) this.assertCode(scope[key], key);
        for (const key of ['modules', 'permissions']) {
            const values = scope[key];
            if (!Array.isArray(values) || !values.length || values.length > 512 || new Set(values).size !== values.length) {
                throw new CLASSES.NodicsError('ERR_AUTH_00003', 'Runtime authorization requires bounded unique ' + key);
            }
            for (const value of values) this.assertCode(value, key);
        }
        if (Object.hasOwn(scope, 'independentPermissions')) {
            const explicit = scope.independentPermissions;
            if (!Array.isArray(explicit) || !explicit.length || explicit.length > scope.permissions.length ||
                new Set(explicit).size !== explicit.length || explicit.some(code => !scope.permissions.includes(code))) this.deny();
        }
        for (const key of ['effectiveFrom', 'effectiveTo']) {
            if (assignment[key] !== undefined && assignment[key] !== null && !Number.isFinite(new Date(assignment[key]).getTime())) {
                throw new CLASSES.NodicsError('ERR_AUTH_00003', 'Runtime authorization effective date is invalid');
            }
        }
        return assignment;
    },

    /** Resolves one installation-owned topology entry. Runtime declarations can only request a subset. */
    deployment: function (claims, modules) {
        const placements = SERVICE.DefaultDeploymentModuleOwnershipService.runtimePlacements();
        if (!Array.isArray(placements) || !placements.length || placements.length > 512) this.deny();
        const matches = placements.filter(item => ['projectCode', 'environmentCode', 'serverCode', 'instanceCode'].every(key => claims[key] && item[key] === claims[key]));
        if (matches.length !== 1 || !Array.isArray(matches[0].modules) ||
            modules.some(name => !matches[0].modules.includes(name))) this.deny();
        return matches[0];
    },

    /** Keep the signed server code stable. Separate the stored rows of explicitly identified nodes. */
    deploymentRecordCode: function (claims) {
        const server = SERVICE.DefaultMandatoryIdentityBootstrapService.runtimeDeploymentGrantCode(
            claims.environmentCode, claims.serverCode);
        if (!claims.nodeCode) return server;
        return this.assertCode(server + ':' + this.assertCode(claims.instanceCode, 'instance'), 'node assignment');
    },

    /** Reads the one current direct deployment approval for a Profile-owned provisioning operation. */
    approvedDeployment: async function (auth, claims, modules, permission) {
        const row = await this.approvedDeploymentRecord(auth, claims, modules, permission);
        return row && { ...row.runtimeScope, effectiveTo: row.effectiveTo };
    },

    /** Returns the exact freshly admitted assignment for protected owner decisions bound to grant identity and revision. */
    approvedDeploymentRecord: async function (auth, claims, modules, permission) {
        const coordinates = ['projectCode', 'environmentCode', 'serverCode', 'instanceCode'];
        this.assertCode(permission, 'deployment permission');
        if (!Array.isArray(modules)) this.deny();
        const code = this.assertCode(SERVICE.DefaultMandatoryIdentityBootstrapService.runtimeDeploymentGrantCode(
            claims.environmentCode, claims.serverCode), 'deployment approval code');
        if (claims.assignmentCode !== undefined && claims.assignmentCode !== code) this.deny();
        const identity = {
            scopeType: 'RUNTIME_DEPLOYMENT', principalType: 'service', principalCode: auth.serviceId,
            tenantCode: auth.tenant, enterpriseCode: auth.entCode
        };
        const query = { ...identity, ...Object.fromEntries(coordinates.map(key =>
            ['runtimeScope.' + key, this.assertCode(claims[key], key)])) };
        [identity.principalCode, identity.tenantCode, identity.enterpriseCode].forEach(code =>
            this.assertCode(code, 'deployment approval subject'));
        const governance = SERVICE.DefaultPrincipalScopeGovernanceService;
        const rows = await SERVICE.DefaultPrincipalSecurityStampGovernanceService.inventory(
            SERVICE.DefaultPrincipalScopeAssignmentService, auth.tenant, query);
        if (!Array.isArray(rows)) this.deny();
        for (const row of rows) {
            const node = row.code !== code && auth.tenant === (CONFIG.get('defaultTenant') || 'default') &&
                SERVICE.DefaultDeploymentModuleOwnershipService.runtimeTopology?.().find(item =>
                    item.nodeCode && coordinates.every(key => claims[key] === item[key]));
            const recordCode = node ? this.deploymentRecordCode(node) : code;
            if (Object.entries(identity).some(([key, value]) => row[key] !== value) ||
                coordinates.some(key => row.runtimeScope?.[key] !== claims[key]) ||
                row.scopeCode !== recordCode || row.code !== recordCode || !['ALLOW', 'DENY'].includes(row.effect)) this.deny();
            this.validateAssignment(row);
            governance.assertDateOrder(row);
        }
        if (!rows.length) return undefined;
        if (rows.length !== 1) this.deny();
        const [row] = rows;
        if (row.active !== true || row.effect !== 'ALLOW' || !governance.isEffective(row) ||
            !row.runtimeScope.permissions.includes(permission) ||
            modules.some(module => !row.runtimeScope.modules.includes(module))) this.deny();
        return row;
    },

    /** Refuses invalid installation proof or deployment identity without reflecting credentials. */
    deny: function () { throw new CLASSES.NodicsError('ERR_AUTH_00003', 'Shared runtime identity or deployment scope is invalid'); },

    /** Remove duties belonging solely to omitted targets. Profile's current grant
     * remains the ceiling, including when more owners become active.
     * @param {Object} claims Verified deployment coordinates.
     * @param {string[]} modules Exact selected targets.
     * @param {string[]} permissions Current Profile-approved duties.
     * @param {Object} approval Current Profile decision, including independently reviewed additions.
     * @param {string} tenant Current tenant for coordinator admission.
     * @returns {string[]} Selected duties in their original order.
     */
    selectedDuties: function (claims, modules, permissions, approval = {}, tenant) {
        const topology = SERVICE.DefaultDeploymentModuleOwnershipService.runtimeTopology();
        const matches = topology.filter(row => ['projectCode', 'environmentCode', 'serverCode', 'instanceCode']
            .every(key => claims[key] && claims[key] === row[key]));
        if (matches.length !== 1 || !Array.isArray(matches[0].standardIntegrations)) this.deny();
        const selected = new Set(this.startupDuties());
        const independent = new Set(approval.independentPermissions || []);
        const observation = SERVICE.DefaultPublicationSetupObservationService?.coordinatorDuty?.(matches[0], tenant);
        if (observation) selected.add(observation);
        const provision = CONFIG.get('profile')?.tenantProvisioning;
        if (provision?.permission) {
            independent.delete(provision.permission);
            if (provision.enabled === true && modules.includes('profile')) selected.add(provision.permission);
        }
        for (const integration of matches[0].standardIntegrations) {
            if (!Array.isArray(integration.permissions) || !integration.name) this.deny();
            for (const code of integration.permissions) {
                // An active owner duty always requires the selected target, even after a manual edit.
                independent.delete(code);
                if (modules.includes(integration.name)) selected.add(code);
            }
        }
        return permissions.filter(code => selected.has(code) || independent.has(code));
    },

    /** Issues only for an authenticated native service Employee in its own tenant and enterprise. */
    authorize: async function (request) {
        const auth = request.authData || {}, principal = auth.person || {};
        const detail = CONFIG.get('defaultAuthDetail', request.tenant) || {};
        const policy = CONFIG.get('authSecurity')?.internalToken;
        if (!policy?.routePermission || !policy.moduleNamePattern) this.deny();
        if (auth.tokenType || auth.isSystem || auth.sessionContext || auth.runtimeScope ||
            principal.principalType !== 'service' || principal.loginId !== NativeRuntimePrincipal.definition[0] || principal.code !== principal.loginId ||
            principal.active !== true || principal.disabled === true || principal.apiKeyStatus !== 'active' ||
            (principal.enterpriseCode && principal.enterpriseCode !== auth.entCode) ||
            !request.tenant || auth.tenant !== request.tenant || !detail.entCode || auth.entCode !== detail.entCode ||
            !Array.isArray(principal.apiKeyScopes) || !principal.apiKeyScopes.includes(policy.routePermission)) this.deny();
        const headers = request.headers || request.httpRequest?.headers || {};
        const claims = { projectCode: headers['x-nodics-project'], environmentCode: headers['x-nodics-environment'],
            serverCode: headers['x-nodics-server'], instanceCode: headers['x-nodics-runtime-instance'] };
        for (const [key, value] of Object.entries(claims)) this.assertCode(value, key);
        const limit = policy.maxDeclaredModules;
        const moduleNamePattern = new RegExp(policy.moduleNamePattern);
        const defaultTenant = CONFIG.get('defaultTenant') || 'default';
        const dedicated = request.tenant !== defaultTenant && CONFIG.get('profile')?.tenantProvisioning?.enabled === true &&
            !!CONFIG.get('database', request.tenant)?.tenantNamespace;
        const subject = { tenant: request.tenant, entCode: auth.entCode, serviceId: principal.loginId };
        if (request.tenant !== defaultTenant && !dedicated) this.deny();
        let modules, retained;
        if (Object.hasOwn(headers, 'x-nodics-module-selection')) {
            if (headers['x-nodics-module-selection'] !== 'approved' || Object.hasOwn(headers, 'x-nodics-modules')) this.deny();
            const placement = this.deployment(claims, []);
            retained = await this.approvedDeployment(subject, claims, [], policy.routePermission);
            if (!retained) this.deny();
            modules = retained.modules.filter(name => placement.modules.includes(name));
        } else {
            modules = typeof headers['x-nodics-modules'] === 'string' ? headers['x-nodics-modules'].split(',').map(name => name.trim()) : [];
        }
        if (!Number.isSafeInteger(limit) || limit < 1 || limit > 512 || !modules.length || modules.length > limit ||
            new Set(modules).size !== modules.length || modules.some(name => !moduleNamePattern.test(name))) this.deny();
        this.deployment(claims, modules);
        let permissions = auth.permissions;
        if (!Array.isArray(permissions) || !permissions.includes(policy.routePermission) ||
            permissions.some(value => typeof value !== 'string' || !/^[A-Za-z][A-Za-z0-9_.:-]{0,191}$/.test(value))) this.deny();
        // Re-read on every issuance. Explicit requests must fit in full, never fall back to the credential alone.
        const approval = dedicated
            ? await SERVICE.DefaultEnterpriseTenantProvisioningService.requireBoundRuntimeApproval(subject, claims, modules, policy.routePermission)
            : retained || await this.approvedDeployment(subject, claims, modules, policy.routePermission);
        if (!approval || modules.some(name => !approval.modules.includes(name))) this.deny();
        // Only the enrolled service principal can exercise its current duties through
        // this deployment. Direct API-key requests remain limited to the key itself.
        const duties = principal.userGroupPermissions ?? (principal.userGroups?.length ?
            UTILS.getUserGroupPermissions(principal.userGroups) : []);
        if (!Array.isArray(duties)) this.deny();
        permissions = [...new Set([...permissions.filter(code => principal.apiKeyScopes.includes(code)), ...duties])];
        permissions = permissions.filter(permission => typeof permission === 'string' &&
            /^[A-Za-z][A-Za-z0-9_.:-]{0,191}$/.test(permission) && approval.permissions.includes(permission) &&
            (!dedicated || principal.apiKeyScopes.includes(permission)));
        permissions = this.selectedDuties(claims, modules, permissions, approval, request.tenant);
        if (!permissions.includes(policy.routePermission)) this.deny();
        const lifetime = policy.maximumLifetimeSeconds;
        if (!Number.isSafeInteger(lifetime) || lifetime < 30 || lifetime > 900) this.deny();
        const now = Date.now();
        const expiresIn = Math.min(lifetime,
            principal.apiKeyExpiresAt == null ? lifetime : Math.floor((new Date(principal.apiKeyExpiresAt).getTime() - now) / 1000),
            approval?.effectiveTo == null ? lifetime : Math.floor((new Date(approval.effectiveTo).getTime() - now) / 1000));
        if (!Number.isSafeInteger(expiresIn) || expiresIn < 1) this.deny();
        return { tenant: request.tenant, entCode: auth.entCode, serviceId: principal.loginId,
            principalType: 'service', runtimeInstanceId: claims.instanceCode, runtimeScope: { ...claims, assignmentCode: this.assertCode(
                SERVICE.DefaultMandatoryIdentityBootstrapService.runtimeDeploymentGrantCode(claims.environmentCode, claims.serverCode), 'placement code') },
            ...canonicalRuntimeScope({ modules, permissions }), userGroups: [],
            authVersion: principal.authVersion, tokenLife: Math.min(expiresIn, lifetime) };
    },
};
