/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module profile/service/identity/defaultDeploymentAccessService
 * @description Prepare owner-derived first-use bindings for the Profile Init service identity.
 * @layer service
 * @owner profile
 * @override Only signed Profile commands can change an installed deployment assignment.
 */
const { createHash } = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');
const { isConfirmedGeneratedRevisionUpdate } = require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
const { canonicalRuntimeScope } = require('../../../../../../nodics.foundation/modules/nAuth/src/utils/utils');
const { NativeRuntimePrincipal } = require('../../../../../../nodics.foundation/modules/nAuth/src/utils/enums');

module.exports = {
    /** List deployment-bound choices in the existing Axis service access workspace. */
    choices: async function (tenant) {
        const membership = SERVICE.DefaultEnterpriseMembershipService;
        const principal = await membership.read('DefaultEmployeeService', tenant, { loginId: NativeRuntimePrincipal.definition[0] });
        if (!principal || principal.principalType !== 'service' || principal.loginId !== NativeRuntimePrincipal.definition[0] ||
            principal.code !== principal.loginId || principal.active !== true || principal.disabled === true ||
            principal.apiKeyStatus !== 'active' || !Array.isArray(principal.apiKeyScopes)) SERVICE.DefaultRuntimeAuthorizationService.deny();
        const groups = await membership.groups(tenant, (principal.userGroups || []).map(group =>
            typeof group === 'string' ? group : group.code));
        const permissions = [...new Set([...principal.apiKeyScopes, ...UTILS.getUserGroupPermissions(groups)])]
            .filter(code => typeof code === 'string' && /^[A-Za-z][A-Za-z0-9_.:-]{0,191}$/.test(code)).sort();
        const installed = await SERVICE.DefaultPrincipalSecurityStampGovernanceService.inventory(
            SERVICE.DefaultPrincipalScopeAssignmentService, tenant, {
                tenantCode: tenant, enterpriseCode: CONFIG.get('defaultAuthDetail', tenant)?.entCode,
                principalType: 'service', principalCode: principal.code, scopeType: 'RUNTIME_DEPLOYMENT'
            });
        if (!Array.isArray(installed)) SERVICE.DefaultRuntimeAuthorizationService.deny();
        // Only the minimum startup scope is protected from withdrawal. Standard integrations remain revocable.
        const initial = new Map(this.startupModels(tenant).map(model => [model.code, model]));
        return this.startupModels(tenant, { minimum: true }).flatMap(model => {
            const { serverCode, instanceCode } = model.runtimeScope;
            const prior = installed.find(row => ['projectCode', 'environmentCode', 'serverCode', 'instanceCode']
                .every(key => row.runtimeScope?.[key] === model.runtimeScope[key]));
            if (prior) model.code = model.scopeCode = prior.code;
            if (!prior && !installed.some(row => row.code === model.code)) return [{
                model: initial.get(model.code), minimum: model.runtimeScope, field: 'modules', enroll: true,
                action: { id: model.code + '.startup', label: serverCode + ' / ' + instanceCode + ' — enroll for startup', field: null } }];
            const deployment = SERVICE.DefaultRuntimeAuthorizationService.deployment(model.runtimeScope, []);
            return ['modules', 'permissions'].map(field => ({
                model, field, action: { id: model.code + '.' + field, label: serverCode + ' / ' + instanceCode +
                    (field === 'modules' ? ' — integrations' : ' — permissions'),
                field: field === 'modules' ? 'Module' : 'Permission',
                options: field === 'modules' ? deployment.modules : permissions }
            }));
        });
    },

    /** Re-read current authorization and compare the signed operator's preview before applying one change. */
    review: async function (request) {
        const operator = SERVICE.DefaultRuntimeCallerApprovalService;
        const auth = SERVICE.DefaultRuntimeAuthorizationService;
        const tenant = request.tenant;
        const actor = structuredClone(request.authData);
        const input = structuredClone(request.httpRequest?.body);
        const authorize = async () => {
            await operator.authorizeOperator(request);
            if (request.tenant !== tenant || !isDeepStrictEqual(actor, request.authData) ||
                !isDeepStrictEqual(input, request.httpRequest?.body)) auth.deny();
        };
        await authorize();
        if (!input || Object.getPrototypeOf(input) !== Object.prototype) auth.deny();
        const choices = await this.choices(tenant);
        if (input.list === true && Object.keys(input).length === 1) {
            await authorize();
            return { actions: choices.map(({ action: { id, label, field } }) => ({ id, label, field })) };
        }
        const choice = choices.find(item => item.action.id === input.action);
        if (!choice) auth.deny();
        const { model, field, action, enroll } = choice;
        const service = SERVICE.DefaultPrincipalScopeAssignmentService;
        const read = () => auth.approvedDeploymentRecord({ tenant, entCode: model.enterpriseCode, serviceId: model.principalCode },
            model.runtimeScope, [], CONFIG.get('authSecurity').internalToken.routePermission);
        const original = await read();
        if (Boolean(enroll) !== !original) auth.deny();
        // Compare the reviewed membership independently of storage order. Keep the raw row for CAS.
        const reviewed = original && { ...original, runtimeScope: canonicalRuntimeScope(original.runtimeScope) };
        const values = reviewed?.runtimeScope[field] || [];
        // The owner supplies editable choices only after verifying the current actor and assignment.
        const result = async row => {
            await authorize();
            const granted = (row?.runtimeScope[field] || []).slice().sort();
            const minimum = choice.minimum || model.runtimeScope;
            return {
                revision: Math.max(1, new Date(row?.updated || 1).getTime() || 1),
                canChange: true,
                ...(enroll && row ? { refreshActions: true } : {}),
                ...(enroll ? {} : { options: action.options.filter(id => !granted.includes(id)) }),
                grants: granted.map(id => ({ id, entry: id, canWithdraw: !minimum[field].includes(id) })),
            };
        };
        if (Object.keys(input).length === 1) return result(original);
        const adding = input.add === true;
        const fields = ['action', ...(enroll ? ['add'] : adding ? ['add', 'target'] : ['withdraw']),
            ...(Object.hasOwn(input, 'preview') ? ['preview', 'reason'] : [])];
        if (Object.keys(input).length !== fields.length || fields.some(key => !Object.hasOwn(input, key))) auth.deny();
        if (enroll ? !adding : adding ? !action.options.includes(input.target) || values.includes(input.target) :
            !values.includes(input.withdraw) || model.runtimeScope[field].includes(input.withdraw)) auth.deny();
        const selected = !original ? model.runtimeScope[field] : adding ? [...values, input.target].sort() :
            values.filter(value => value !== input.withdraw);
        if (adding && field === 'permissions') await SERVICE.DefaultIdentityCatalogueService.requirePermissions([input.target]);
        const expected = original ? { ...reviewed.runtimeScope, [field]: selected } : model.runtimeScope;
        if (original && field === 'permissions') {
            // Store only affirmative Axis decisions outside the current operation set. Never
            // classify unmatched rights on an old assignment as independent approvals.
            const explicit = new Set(expected.independentPermissions || []);
            if (adding) {
                const current = this.startupModels(tenant).find(row => row.runtimeScope.instanceCode === expected.instanceCode &&
                    row.runtimeScope.serverCode === expected.serverCode);
                if (!current) auth.deny();
                if (!current.runtimeScope.permissions.includes(input.target)) explicit.add(input.target);
            } else explicit.delete(input.withdraw);
            if (explicit.size) expected.independentPermissions = [...explicit].sort();
            else delete expected.independentPermissions;
        }
        // Bind the review to the operation classification too. A disappearing client cannot
        // convert a reviewed standard permission into an independent right on confirmation.
        const changes = enroll ? ['modules', 'permissions'].flatMap(key => model.runtimeScope[key].map(code => ({
            [key === 'modules' ? 'moduleName' : 'permission']: code,
            requirement: choice.minimum[key].includes(code) ? 'startup' : 'standard',
        }))) : [adding ? input.target : input.withdraw];
        const preview = createHash('sha256').update(JSON.stringify([tenant, actor.entCode,
            actor.loginId, model, reviewed || null, field, expected, changes])).digest('hex');
        if (!Object.hasOwn(input, 'preview')) {
            await authorize();
            return { preview, selected: changes };
        }
        if (input.preview !== preview || typeof input.reason !== 'string' || !input.reason.trim() || input.reason.length > 1000) auth.deny();
        const reasonCode = input.reason.trim();
        await authorize();
        if (!original) {
            await service.ensureDeploymentAll({ tenant, authData: request.authData, models: [{ ...model, reasonCode }] });
        } else {
            if (!original._id || !original.updated) auth.deny();
            const query = { _id: original._id, updated: original.updated, code: model.code, scopeCode: model.scopeCode,
                tenantCode: tenant, enterpriseCode: model.enterpriseCode, principalCode: model.principalCode,
                principalType: model.principalType, scopeType: model.scopeType, inheritanceMode: 'DIRECT',
                status: 'ACTIVE', active: true, effect: 'ALLOW', runtimeScope: original.runtimeScope,
                effectiveFrom: original.effectiveFrom ?? null, effectiveTo: original.effectiveTo ?? null };
            const response = await service.update({ tenant, authData: request.authData, query, model: { $set: { runtimeScope: structuredClone(expected), reasonCode } } });
            if (!isConfirmedGeneratedRevisionUpdate(response)) auth.deny();
        }
        const saved = await read();
        if (!saved || saved.reasonCode !== reasonCode || !isDeepStrictEqual(canonicalRuntimeScope(saved.runtimeScope), expected)) auth.deny();
        return result(saved);
    },

    /**
     * Build first-use assignments from the actual service operations of active owners.
     * The private Init path validates each permission against the owner's installed catalogue.
     * Only token acquisition, Enterprise lookup and registration form the non-withdrawable floor.
     */
    startupModels: function (tenant, { minimum = false } = {}) {
        const enterpriseCode = CONFIG.get('defaultAuthDetail', tenant)?.entCode;
        const auth = SERVICE.DefaultRuntimeAuthorizationService;
        const startupDuties = auth.startupDuties();
        if (tenant !== (CONFIG.get('defaultTenant') || 'default') ||
            enterpriseCode !== (CONFIG.get('defaultEnterprise') || 'default')) auth.deny();
        const codes = new Set();
        return SERVICE.DefaultDeploymentModuleOwnershipService.runtimeTopology().filter(row => row.instanceCode).map(row => {
            const { projectCode, environmentCode, serverCode, instanceCode } = row;
            const code = auth.deploymentRecordCode(row);
            if (codes.has(code)) auth.deny();
            codes.add(code);
            const local = row.modules.filter(name => !row.remoteModules.includes(name));
            const startup = row.startupTargets;
            if (!Array.isArray(startup) || startup.some(name => !row.remoteModuleGrants.includes(name))) auth.deny();
            const standard = new Map();
            if (!minimum) {
                for (const { name, permissions } of row.standardIntegrations || []) {
                    if (!row.remoteModuleGrants.includes(name) || local.includes(name) || standard.has(name) ||
                        !Array.isArray(permissions)) auth.deny();
                    standard.set(name, permissions);
                }
            }
            const remote = row.remoteModuleGrants.filter(name => startup.includes(name) || standard.has(name));
            const modules = [...new Set([...local, ...remote])];
            const observation = !minimum && SERVICE.DefaultPublicationSetupObservationService?.coordinatorDuty?.(row, tenant);
            const runtimeScope = canonicalRuntimeScope({ projectCode, environmentCode, serverCode, instanceCode, modules,
                permissions: [...new Set([...startupDuties, ...remote.flatMap(name => standard.get(name) || []), ...(observation ? [observation] : [])])] });
            auth.deployment(runtimeScope, modules);
            return auth.validateAssignment({ code, scopeCode: code, scopeType: 'RUNTIME_DEPLOYMENT',
                tenantCode: tenant, enterpriseCode, principalType: 'service', principalCode: NativeRuntimePrincipal.definition[0],
                active: true, status: 'ACTIVE', effect: 'ALLOW', inheritanceMode: 'DIRECT', runtimeScope });
        });
    },
};
