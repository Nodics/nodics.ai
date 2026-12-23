/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const { createHash } = require("node:crypto");
const { isDeepStrictEqual } = require("node:util");
const { serviceOperation, serviceRoutePermission } = require('../../../../../../nodics.foundation/modules/nAuth/src/utils/utils');
const routes = require('../../router/routers').profile;
const contracts = {
    RUNTIME_ENTERPRISE_RESOLUTION: {
        callerModule: "order",
        permission: serviceRoutePermission(routes.loadDefaults.resolveRuntimeEnterprise),
        installer: "RUNTIME_ENTERPRISE_LOOKUP",
        payload: "runtimeEnterpriseLookup.json",
        codePrefix: "enterprise-lookup-",
        sameTenant: false,
    },
    RUNTIME_CUSTOMER_EVIDENCE: {
        callerOperation: serviceOperation(routes.references.customerEvidence),
        permission: serviceRoutePermission(routes.references.customerEvidence),
        installer: "RUNTIME_CUSTOMER_EVIDENCE",
        payload: "runtimeCustomerEvidence.json",
        codePrefix: "customer-evidence-",
        sameTenant: true,
    },
};
const coordinates = ["projectCode", "environmentCode", "serverCode", "instanceCode"];

/**
 * @module profile/service/identity/defaultRuntimeCallerApprovalService
 * @description Owns exact persisted caller approvals for Profile's runtime Enterprise placement and private Customer evidence.
 * @layer service
 * @owner profile
 * @override Preserve the fixed operation scope and permission pairs, exact caller binding and protected lifecycle.
 */
const { NativeRuntimePrincipal } = require('../../../../../../nodics.foundation/modules/nAuth/src/utils/enums');
const { confirmedGeneratedInsertRow, isConfirmedGeneratedRevisionUpdate } = require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');

const review = require('../../../../../../nodics.foundation/modules/nAuth/src/utils/reviewedCommand');

module.exports = {

    /** Review one Enterprise and one purpose. An inactive or denied assignment is never recreated. */
    reviewCaller: async function (request, purpose) {
        await this.authorizeOperator(request);
        const input = review.input(request, ['enterpriseCode']);
        if (!this.isIdentifier(input.enterpriseCode) || !['lookup', 'evidence'].includes(purpose) ||
            NativeRuntimePrincipal.definition.length !== 1) this.deny();
        const scopeType = purpose === 'lookup' ? 'RUNTIME_ENTERPRISE_RESOLUTION' : 'RUNTIME_CUSTOMER_EVIDENCE';
        const selection = { enterprises: [input.enterpriseCode], principalCode: NativeRuntimePrincipal.definition[0] };
        const prior = this.contract(scopeType).callerOperation &&
            await this.reviewedCaller(scopeType, input.enterpriseCode, selection.principalCode);
        const { model, retained, callerModule } = prior || (await this.resolveSelection(scopeType, selection))[0];
        const governance = SERVICE.DefaultPrincipalScopeGovernanceService;
        const enabled = retained?.effect === 'ALLOW' && retained.active === true && governance.isEffective(retained);
        const details = { Enterprise: input.enterpriseCode, Service: callerModule,
            Access: enabled ? 'Active' : retained ? 'Restricted' : 'No assignment' };
        const view = review.check(request, scopeType, input, { model, retained }, details,
            input.action === 'enable' ? !retained : enabled);
        if (view) return view;
        await this.authorizeOperator(request);
        const service = SERVICE.DefaultPrincipalScopeAssignmentService;
        const context = { tenant: request.tenant, authData: request.authData };
        if (!retained) {
            const row = confirmedGeneratedInsertRow(await service.save({ ...context, model: structuredClone(model),
                options: { insertOnly: true } }));
            if (!row || Object.keys(model).some(key => !isDeepStrictEqual(row[key], model[key]))) this.deny();
        } else {
            const response = await service.update({ ...context, query: { ...this.selector(retained), code: retained.code, active: true,
                status: 'ACTIVE', effect: 'ALLOW' }, model: { $set: { active: false, status: 'INACTIVE' } } });
            if (!isConfirmedGeneratedRevisionUpdate(response)) this.deny();
        }
        const [saved] = await this.approvalRows(model);
        if (!saved || saved.code !== (retained || model).code || saved.active !== !retained ||
            saved.status !== (retained ? 'INACTIVE' : 'ACTIVE')) this.deny();
        return { saved: true };
    },

    /** Keep a previous decision inspectable and withdrawable after a client disappears.
     * An existing record can never supply placement for a new approval.
     */
    reviewedCaller: async function (scopeType, scopeCode, principalCode) {
        const tenantCode = SERVICE.DefaultIdentityCatalogueService.tenant();
        const enterpriseCode = CONFIG.get("defaultAuthDetail", tenantCode)?.entCode;
        const projectCode = NODICS.getEnvironmentName(), environmentCode = NODICS.getSelectedEnvironmentName();
        if (![tenantCode, enterpriseCode, projectCode, environmentCode].every(code => this.isIdentifier(code))) this.deny();
        const query = { scopeType, scopeCode, principalType: "service", principalCode, tenantCode, enterpriseCode,
            permissionCode: this.contract(scopeType).permission, "runtimeScope.projectCode": projectCode,
            "runtimeScope.environmentCode": environmentCode };
        const rows = await SERVICE.DefaultEnterpriseTenantProvisioningService.rows("DefaultPrincipalScopeAssignmentService", query, 2, true);
        if (!rows.length) return;
        if (rows.length !== 1) this.deny();
        const [retained] = rows;
        this.validateAssignment(retained);
        const selector = this.selector(retained);
        if (Object.keys(query).some(key => selector[key] !== query[key])) this.deny();
        await this.requireAssignmentPlacement(retained);
        return { model: retained, retained, callerModule: retained.runtimeScope.serverCode };
    },

    /** Denies a missing or inconsistent approval without returning record contents. */
    deny: function () {
        throw new CLASSES.NodicsError("ERR_AUTH_00003", "Profile runtime caller approval is unavailable or invalid");
    },

    /** Names the Profile approval scopes that have their own administration and read path. */
    scopeTypes: function () {
        return Object.keys(contracts);
    },

    /** Resolves an operation's fixed proof and data release contract. */
    contract: function (scopeType) {
        if (!Object.hasOwn(contracts, scopeType)) this.deny();
        return contracts[scopeType];
    },

    /** Validates the bounded identifiers used in the lookup wire contract and records. */
    isIdentifier: function (value) {
        return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(value);
    },

    /** Requires the authoritative Profile deployment for both approval changes and reads. */
    requireLocalAuthority: function () {
        if (SERVICE.DefaultModuleService?.isLocalModuleActive?.("profile") !== true ||
            CONFIG.get("runtimeRole")?.publication !== "OPERATIONAL") this.deny();
    },

    /** Limits the record to the exact operation, principal, runtime and business target. */
    validateAssignment: function (record) {
        const scope = record.runtimeScope;
        const { permission } = this.contract(record.scopeType);
        if (record.principalType !== "service" || record.permissionCode !== permission ||
            record.inheritanceMode !== "DIRECT" ||
            record.groupCode || record.capabilityCode ||
            ![record.code, record.tenantCode, record.enterpriseCode, record.principalCode, record.scopeCode]
                .every(value => this.isIdentifier(value)) ||
            !scope || typeof scope !== "object" || Array.isArray(scope) ||
            Object.keys(scope).length !== coordinates.length ||
            !coordinates.every(key => Object.hasOwn(scope, key) && this.isIdentifier(scope[key]))) this.deny();
    },

    /** Uses the same exact dimensions for insert-only adoption and live approval reads. */
    selector: function (record) {
        return {
            scopeType: record.scopeType, permissionCode: this.contract(record.scopeType).permission, scopeCode: record.scopeCode,
            principalType: "service", principalCode: record.principalCode,
            tenantCode: record.tenantCode, enterpriseCode: record.enterpriseCode,
            ...Object.fromEntries(coordinates.map(key => ["runtimeScope." + key, record.runtimeScope[key]])),
        };
    },

    /** Reads at most two exact records through the existing no-cache generated-owner path. */
    approvalRows: async function (expected) {
        const query = this.selector(expected);
        const rows = await SERVICE.DefaultEnterpriseTenantProvisioningService.rows("DefaultPrincipalScopeAssignmentService", query, 2, true);
        if (rows.length > 1) this.deny();
        for (const row of rows) {
            this.validateAssignment(row);
            if (!isDeepStrictEqual(query, this.selector(row))) this.deny();
        }
        return rows;
    },

    /** Checks an exact existing permission without deriving authority from bootstrap identity or topology. */
    requireApproval: async function (scopeType, auth, enterpriseCode) {
        const scope = auth.runtimeScope;
        if (!scope || !auth.permissions?.includes(this.contract(scopeType).permission) ||
            ![auth.tenant, auth.entCode, auth.serviceId, enterpriseCode, ...coordinates.map(key => scope[key])]
            .every(value => this.isIdentifier(value)) ||
            scope.assignmentCode !== SERVICE.DefaultServiceTokenService.runtimeDeploymentGrantCode(scope.environmentCode, scope.serverCode))
            this.deny();
        const [row] = await this.approvalRows({
            scopeType, scopeCode: enterpriseCode, principalCode: auth.serviceId, tenantCode: auth.tenant,
            enterpriseCode: auth.entCode, runtimeScope: scope,
        });
        const governance = SERVICE.DefaultPrincipalScopeGovernanceService;
        if (!row || row.effect !== "ALLOW" || row.active !== true) this.deny();
        governance.assertDateOrder(row);
        if (!governance.isEffective(row)) this.deny();
        return row;
    },

    /** Reads the target's one active tenant from the canonical Profile records. */
    placement: async function (code, check = () => {}) {
        const rows = SERVICE.DefaultEnterpriseTenantProvisioningService;
        check();
        const enterprises = await rows.rows("DefaultEnterpriseService", { code, active: true });
        check();
        const enterprise = enterprises[0];
        const tenantCode = typeof enterprise?.tenant === "string" ? enterprise.tenant : enterprise?.tenant?.code;
        if (enterprises.length !== 1 || enterprise.code !== code || enterprise.active !== true || !this.isIdentifier(tenantCode))
            this.deny();
        const tenants = await rows.rows("DefaultTenantService", { code: tenantCode, active: true });
        check();
        const tenant = tenants[0];
        if (tenants.length !== 1 || tenant.code !== tenantCode || tenant.active !== true) this.deny();
        return { code, id: enterprise._id, revision: enterprise.revision,
            tenant: { code: tenantCode, id: tenant._id, revision: tenant.revision } };
    },

    /** Checks the canonical placement before minting an approval for an existing business. */
    requireAssignmentPlacement: async function (model) {
        const placement = await this.placement(model.scopeCode);
        if (this.contract(model.scopeType).sameTenant && placement.tenant.code !== model.tenantCode) this.deny();
    },

    /** Require fresh Profile authority and the existing tenant-bound Platform grant. */
    authorizeOperator: async function (request) {
        this.requireLocalAuthority();
        await SERVICE.DefaultIdentityCatalogueGovernanceService.authorize(request, { fullAccess: true });
    },

    /** Admits only a single new approval via the existing generated assignment save. */
    authorizeSave: async function (request, existing, models) {
        if (existing.length || models.length !== 1 || !Object.hasOwn(contracts, models[0].scopeType) ||
            request.query && Object.keys(request.query).length &&
            (Object.keys(request.query).length !== 1 || request.query.code !== models[0].code)) this.deny();
        await this.authorizeOperator(request);
        const model = models[0];
        await this.requireAssignmentPlacement(model);
        SERVICE.DefaultRuntimeAuthorizationService.deployment(model.runtimeScope, ["profile"]);
        if ((await this.approvalRows(model)).length) this.deny();
        await this.authorizeOperator(request);
        request.options = { ...request.options, insertOnly: true };
    },

    /** Permits an operator to change lifecycle without replacing an approval's identity. */
    authorizeUpdate: async function (request, existing, models) {
        const [before] = existing, [after] = models;
        if (existing.length !== 1 || !Object.hasOwn(contracts, before.scopeType) || after.scopeType !== before.scopeType ||
            before.code !== after.code || request.upsert === true ||
            request.options?.upsert === true || request.options?.overwrite === true ||
            !isDeepStrictEqual(this.selector(before), this.selector(after))) this.deny();
        await this.authorizeOperator(request);
        request.query = { $and: [request.query, { code: before.code, scopeType: before.scopeType }] };
    },

    /** Resolves checked Sample selection through the existing installer and deployment owners. */
    contributionModels: async function (request) {
        await this.authorizeOperator(request);
        const contribution = request.contribution;
        if (contribution?.dataType !== "sample" || contribution.selectionPolicy !== "EXPLICIT") this.deny();
        const scopeType = this.scopeTypes().find(type => contracts[type].installer === contribution.installer);
        const { installer, payload } = this.contract(scopeType);
        const selection = await SERVICE.DefaultDataReleaseService.readContributionPayload(contribution, installer, payload);
        if (!selection || Object.keys(selection).sort().join(",") !== "callerModule,enterprises,principalCode" ||
            !this.isIdentifier(selection.callerModule) || !this.isIdentifier(selection.principalCode) ||
            !Array.isArray(selection.enterprises) || !selection.enterprises.length || selection.enterprises.length > 100 ||
            !selection.enterprises.every(code => this.isIdentifier(code)) ||
            new Set(selection.enterprises).size !== selection.enterprises.length) this.deny();

        return this.resolveSelection(scopeType, selection);
    },

    /** Resolve the exact same deployment and placement for owner commands and retained releases. */
    resolveSelection: async function (scopeType, selection) {
        const contract = this.contract(scopeType);
        const { permission, codePrefix, callerOperation } = contract;
        const topology = SERVICE.DefaultDeploymentModuleOwnershipService;
        const client = callerOperation && topology.operationCaller("profile", callerOperation, "OPERATIONAL");
        // A retained release can name its exact caller for readback, never for a new grant.
        const callerModule = contract.callerModule || client?.caller || selection.callerModule;
        if (!callerModule || (selection.callerModule !== undefined && selection.callerModule !== callerModule)) this.deny();
        const caller = topology.functionalModuleReceiver(callerModule, "OPERATIONAL");
        const placements = caller && topology.runtimePlacements().filter(runtime => runtime.projectCode === caller.projectCode &&
            runtime.environmentCode === caller.environment && runtime.serverCode === caller.server && runtime.modules.includes("profile"));
        if (placements?.length !== 1) this.deny();
        const runtimeScope = Object.fromEntries(coordinates.map(key => [key, placements[0][key]]));
        const tenantCode = SERVICE.DefaultIdentityCatalogueService.tenant();
        const enterpriseCode = CONFIG.get("defaultAuthDetail", tenantCode)?.entCode;
        await SERVICE.DefaultIdentityCatalogueService.requirePermissions([permission]);

        const models = [];
        for (const scopeCode of selection.enterprises) {
            const model = { scopeType, permissionCode: permission, scopeCode, principalType: "service",
                principalCode: selection.principalCode, tenantCode, enterpriseCode, runtimeScope,
                inheritanceMode: "DIRECT", effect: "ALLOW", active: true, status: "ACTIVE" };
            model.code = codePrefix + createHash("sha256").update(JSON.stringify(this.selector(model))).digest("hex");
            this.validateAssignment(model);
            await this.requireAssignmentPlacement(model);
            const [retained] = await this.approvalRows(model);
            if (callerOperation && !retained && (!client ||
                coordinates.some(key => client.placement[key] !== runtimeScope[key]))) this.deny();
            models.push({ model, retained, callerModule });
        }
        return models;
    },

    /** Preflights an explicitly reviewed release without creating or reactivating approvals. */
    preflightContribution: async function (request) {
        const models = await this.contributionModels(request);
        return { ready: true, approvals: models.length, retained: models.filter(row => row.retained).length };
    },

    /** Inserts missing approvals only. Existing inactive, expired or denied records keep their lifecycle. */
    installContribution: async function (request) {
        const models = await this.contributionModels(request);
        const service = SERVICE.DefaultPrincipalScopeAssignmentService;
        let added = 0;
        for (const { model, retained } of models) {
            if (retained || (await this.approvalRows(model)).length) continue;
            const saved = await service.save({ tenant: request.tenant, authData: request.authData,
                model: structuredClone(model), options: { insertOnly: true } });
            const row = confirmedGeneratedInsertRow(saved);
            if (!row || Object.keys(model).some(field => !isDeepStrictEqual(row[field], model[field])) ||
                !(await this.approvalRows(model)).length) this.deny();
            added++;
        }
        return { data: { added, retained: models.length - added } };
    },
};
