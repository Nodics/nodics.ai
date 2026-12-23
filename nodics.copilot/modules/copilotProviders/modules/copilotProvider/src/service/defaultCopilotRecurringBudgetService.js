/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const { isAcknowledgedGeneratedFind, confirmedGeneratedInsertRow, isConfirmedGeneratedRevisionUpdate } = require('../../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
const { isDeepStrictEqual } = require('node:util');
const { createHash } = require('node:crypto');

const maximumChanges = 500;

/**
 * @module copilotProvider/service/DefaultCopilotRecurringBudgetService
 * @description Owns persisted Enterprise budgets and Employee allocations through one generated model.
 * @layer service
 * @owner copilotProvider
 * @override Preserve Profile's tenant and employee bindings, exact reviewed writes and the enterprise pool ceiling.
 */
module.exports = {
    /** Resolves usage validation and its stable error contract. */
    usage: function () { return SERVICE.DefaultCopilotUsageService; },

    /**
     * Hashes the exact serialized budget identity or review snapshot.
     * @param {Object|Array} value Budget identity components or the review snapshot.
     * @returns {string} SHA-256 digest in lowercase hexadecimal.
     * @override Preserve JSON serialization and digest format for retained codes and reviews.
     */
    snapshotDigest: function (value) {
        return createHash('sha256').update(JSON.stringify(value)).digest('hex');
    },

    /** Selects one canonical record per Enterprise or Employee in the authoritative tenant. */
    code: function (scope, principalCode = null) {
        return 'copilot-budget-' + this.snapshotDigest([scope.tenantCode, scope.enterpriseCode, principalCode]);
    },

    /** Requires the existing generated owner for every read and write. */
    storage: function () {
        const owner = SERVICE.DefaultCopilotBudgetService;
        if (!owner || !['get', 'save', 'update'].every(key => typeof owner[key] === 'function'))
            this.usage().reject('ERR_CPP_00001');
        return owner;
    },

    /** Checks the exact requested scope, links and bounded data in a persisted row. */
    validateRecord: function (row, scope) {
        const usage = this.usage();
        const principal = row?.principalCode ?? null;
        const enterprise = principal === null;
        if (!row || row.tenantCode !== scope.tenantCode || row.enterpriseCode !== scope.enterpriseCode ||
            row.code !== this.code(scope, principal) || row.ownerType !== (enterprise ? 'ENTERPRISE' : 'EMPLOYEE') ||
            (!enterprise && (!usage.identifier(principal) || row.parentBudgetCode !== this.code(scope))) ||
            typeof row.active !== 'boolean' || !usage.count(row.limit) || !usage.count(row.revision) ||
            (row.defaultLimit !== undefined && (!usage.count(row.defaultLimit) || row.defaultLimit > row.limit)) ||
            (enterprise && ![row.adapters, row.profiles].every(values => Array.isArray(values) && values.length <= 100 &&
                new Set(values).size === values.length && values.every(value => usage.identifier(value)))) ||
            !Array.isArray(row.changes) || row.changes.length > maximumChanges ||
            row.changes.some(change => !change || typeof change.changeId !== 'string'))
            usage.reject('ERR_CPP_00001');
        return row;
    },

    /** Reads fresh generated rows and pins the storage partition. */
    read: async function (request, scope, query, pageNumber, pageSize, transactionContext) {
        const readRequest = {
            tenant: scope.tenantCode, authData: request.authData,
            query: { ...query, tenantCode: scope.tenantCode, enterpriseCode: scope.enterpriseCode },
            options: { recursive: false, skipItemCache: true },
            searchOptions: { pageNumber, pageSize, sort: { code: 1 } }, transactionContext,
        };
        const selection = { ...readRequest.query };
        const result = await this.storage().get(readRequest);
        const rows = result?.result;
        if (readRequest.tenant !== scope.tenantCode || !isDeepStrictEqual(readRequest.query, selection) ||
            result?.code !== 'SUC_FIND_00000' || !isAcknowledgedGeneratedFind(result) ||
            !Array.isArray(rows) || rows.length > pageSize ||
            rows.some(row => !row || (row.tenant !== undefined && row.tenant !== scope.tenantCode) ||
                Object.entries(selection).some(([key, value]) => row[key] !== value)) ||
            [result.total, result.totalCount].some(value => value !== undefined && value !== result.count) ||
            (result.count !== undefined && (!Number.isSafeInteger(result.count) || result.count < rows.length)))
            this.usage().reject('ERR_CPP_00001');
        return { rows: rows.map(row => this.validateRecord(row, scope)), count: result.count };
    },

    /** Reads an exact current budget without interpreting storage errors as absence. */
    find: async function (request, scope, principalCode = null, transactionContext) {
        const code = this.code(scope, principalCode);
        const { rows, count } = await this.read(request, scope, { code }, 1, 2, transactionContext);
        if (rows.length > 1 || (count !== undefined && count !== rows.length) ||
            rows.some(row => row.code !== code))
            this.usage().reject('ERR_CPP_00001');
        return rows[0] || null;
    },

    /** Reads only the enterprise and the current Employee allocation before inference. */
    assignment: async function (request, scope) {
        const [enterprise, user] = await Promise.all([
            this.find(request, scope),
            this.find(request, scope, scope.principalCode),
        ]);
        return { enterprise: enterprise?.active === true ? enterprise : null,
            user: enterprise?.active === true && user?.active === true ? user : null };
    },

    /** Pages all stored Employee records in scope, including revocations when checking for existing allocations. */
    employeeBudgets: async function (request, scope, filter = {}) {
        const users = [], seen = new Set(), pageSize = 100;
        let total;
        for (let page = 1; ; page++) {
            const { rows, count } = await this.read(request, scope, { ownerType: 'EMPLOYEE', ...filter }, page, pageSize);
            if (page === 1) total = count;
            if (!Number.isSafeInteger(total) || total < 0 || count !== total ||
                rows.length !== Math.min(pageSize, total - users.length))
                this.usage().reject('ERR_CPP_00001');
            for (const row of rows) {
                if (row.ownerType !== 'EMPLOYEE' || seen.has(row.code) || (filter.active === true && !row.active))
                    this.usage().reject('ERR_CPP_00001');
                seen.add(row.code);
                users.push(row);
            }
            if (users.length === total) return users;
        }
    },

    /** Reads the managed Enterprise and its exact current allocations for period adjustment. */
    configured: async function (request, scope) {
        const enterprise = await this.find(request, scope);
        if (!enterprise?.active) return null;
        return { ...enterprise, users: await this.employeeBudgets(request, scope, { active: true }) };
    },

    /** Derives the initial provider selection from the active provider configuration. */
    providerAccess: function (configuration, current, command) {
        const { default: selection, adapters = {}, profiles = {} } = configuration || {};
        const adapter = SERVICE.DefaultCopilotProviderService.selectDefaultAdapter(configuration || {});
        const fallback = typeof adapter === 'string' && Object.hasOwn(adapters, adapter) ? [adapter] : [];
        const allowedAdapters = command.adapters ?? current?.adapters ?? fallback;
        const selectedProfiles = selection?.profile && Object.hasOwn(profiles, selection.profile) ? [selection.profile] : [];
        const allowedProfiles = command.profiles ?? current?.profiles ?? selectedProfiles;
        const valid = (list, values, supplied) => Array.isArray(list) && list.length <= 100 &&
            new Set(list).size === list.length &&
            list.every(name => this.usage().identifier(name) && (!supplied || Object.hasOwn(values, name)));
        if (!valid(allowedAdapters, adapters, command.adapters !== undefined) ||
            !valid(allowedProfiles, profiles, command.profiles !== undefined))
            this.usage().reject('ERR_CPP_00005');
        return { adapters: allowedAdapters, profiles: allowedProfiles };
    },

    /** Parses one inert management command. The Profile owner determines the tenant. */
    command: function (request, confirmed) {
        const body = request.body, usage = this.usage();
        if (!body || Object.getPrototypeOf(body) !== Object.prototype ||
            Object.keys(request.query || {}).length ||
            Object.keys(body).some(key => !['target', 'enterpriseCode', 'principalCode', 'limit', 'defaultLimit',
                'active', 'adapters', 'profiles', 'changeId', 'reason', ...(confirmed ? ['confirmed', 'previewDigest'] : [])].includes(key)) ||
            !['ENTERPRISE', 'EMPLOYEE', 'ALL_EMPLOYEES'].includes(body.target) ||
            (body.enterpriseCode !== undefined && !usage.identifier(body.enterpriseCode)) ||
            (body.target === 'EMPLOYEE' ? !usage.identifier(body.principalCode) : body.principalCode !== undefined) ||
            (body.target !== 'ENTERPRISE' && (body.adapters !== undefined || body.profiles !== undefined)) ||
            !usage.count(body.limit) ||
            (body.defaultLimit !== undefined && (!usage.count(body.defaultLimit) || body.defaultLimit > body.limit)) ||
            (body.active !== undefined && typeof body.active !== 'boolean') ||
            (body.target === 'ALL_EMPLOYEES' && body.active === false) ||
            !/^[A-Za-z0-9_-]{16,128}$/.test(body.changeId || '') ||
            typeof body.reason !== 'string' || !body.reason.trim() || body.reason.length > 500 ||
            (confirmed && (body.confirmed !== true || !/^[a-f0-9]{64}$/.test(body.previewDigest || ''))))
            usage.reject('ERR_CPP_00005');
        const { confirmed: _confirmed, previewDigest: _previewDigest, ...command } = structuredClone(body);
        return command;
    },

    /** Reuses Profile's fresh administrator, Enterprise placement and Employee inventory owners. */
    context: async function (request, command) {
        const usage = this.usage(), original = usage.scope(request), auth = request.authData;
        const enterpriseCode = command.enterpriseCode ?? original.enterpriseCode;
        const membership = SERVICE.DefaultEnterpriseMembershipService;
        const foreign = enterpriseCode !== original.enterpriseCode;
        if (auth.tokenType !== 'access' || auth.principalType !== 'human' || auth.isSystem || auth.runtimeScope ||
            auth.tenant !== original.tenantCode || auth.entCode !== original.enterpriseCode ||
            SERVICE.DefaultModuleService?.isLocalModuleActive?.('profile') !== true)
            usage.reject('ERR_CPP_00002');
        const permission = command.target === 'ENTERPRISE' ?
            'copilot.budget.enterprise.manage' : 'copilot.budget.user.manage';
        const security = SERVICE.DefaultSecuredRequestPipelineService;
        if (!security?.isPermissionGranted(permission, security.getGrantedPermissions(request)))
            usage.reject('ERR_CPP_00002');
        await membership.verifyEnterpriseOperator(request, enterpriseCode, permission);
        if (foreign) await SERVICE.DefaultIdentityCatalogueGovernanceService.authorize(request);
        const target = await SERVICE.DefaultEnterpriseTeamAdministrationService.enterpriseForAccess(enterpriseCode);
        if (target?.enterprise?.code !== enterpriseCode || target.enterprise.active !== true ||
            !usage.identifier(target.tenantCode) || (!foreign && target.tenantCode !== original.tenantCode))
            usage.reject('ERR_CPP_00002');
        const scope = { tenantCode: target.tenantCode, enterpriseCode, principalCode: original.principalCode };
        // The already-admitted platform operator may select one cross-tenant target.
        const persistence = foreign ? { authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData() } : request;
        let people = [];
        if (command.target === 'EMPLOYEE') {
            const employee = await membership.read('DefaultEmployeeService', target.tenantCode, { loginId: command.principalCode });
            if (employee?.loginId !== command.principalCode) usage.reject('ERR_CPP_00002');
            people = [employee];
        } else if (command.target === 'ALL_EMPLOYEES') {
            const rows = await SERVICE.DefaultEnterpriseBusinessAccessService.inventory(persistence, target, { completeRoster: true });
            people = rows.map(row => row.person);
        }
        const principalCodes = [];
        for (const person of people) {
            if (!usage.identifier(person.loginId) || person.active !== true || person.principalType !== 'human' ||
                person.disabled === true || person.registrationSuspended === true)
                usage.reject('ERR_CPP_00002');
            const authentication = SERVICE.DefaultAuthenticationProviderService;
            if (person.authenticationIdentity) {
                const member = await authentication.resolveMembershipContext({ person, enterprise: target.enterprise, type: 'Employee' });
                if (!member) usage.reject('ERR_CPP_00002');
            } else await authentication.assertEmployeeRegistrationSession(person, target.enterprise);
            principalCodes.push(person.loginId);
        }
        if (new Set(principalCodes).size !== principalCodes.length) usage.reject('ERR_CPP_00002');
        return { scope, persistence, principalCodes: principalCodes.sort() };
    },

    /** Binds review to the exact parent, employee roster and observed record revisions. */
    plan: async function (request, command, configuration) {
        const context = await this.context(request, command);
        const { scope, persistence, principalCodes } = context;
        const enterprise = await this.find(persistence, scope);
        const employee = command.target !== 'ENTERPRISE';
        if (employee && (!enterprise?.active || command.limit > enterprise.limit))
            this.usage().reject('ERR_CPP_00002');
        const bulk = command.target === 'ALL_EMPLOYEES';
        const subjects = bulk ? principalCodes : [employee ? command.principalCode : null];
        const existing = bulk
            ? new Set((await this.employeeBudgets(persistence, scope)).map(row => row.principalCode))
            : null;
        const records = [];
        for (const principal of subjects) {
            if (existing?.has(principal)) continue;
            const before = bulk ? null : employee ? await this.find(persistence, scope, principal) : enterprise;
            const next = {
                code: this.code(scope, principal), tenantCode: scope.tenantCode, enterpriseCode: scope.enterpriseCode,
                ownerType: principal === null ? 'ENTERPRISE' : 'EMPLOYEE',
                ...((principal !== null) ? { principalCode: principal, parentBudgetCode: enterprise.code } :
                    this.providerAccess(configuration, before, command)),
                active: command.active ?? before?.active ?? true, limit: command.limit, defaultLimit: command.defaultLimit ?? command.limit,
            };
            records.push({ before, next });
        }
        const digest = this.snapshotDigest({ actor: scope.principalCode, command, tenant: scope.tenantCode,
            enterprise: enterprise?.revision ?? null, subjects,
            records: records.map(({ before, next }) => [before?.revision ?? null, next]) });
        return { ...context, enterprise, records, digest };
    },

    /** Reports the exact reviewed scope and amounts without changing records. */
    projection: function (plan) {
        return { contractVersion: 1, enterpriseCode: plan.scope.enterpriseCode, previewDigest: plan.digest,
            budgets: plan.records.map(({ before, next }) => ({
                ownerType: next.ownerType, principalCode: next.principalCode ?? null,
                previousLimit: before?.limit ?? null, limit: next.limit, defaultLimit: next.defaultLimit,
                active: next.active, ...(next.ownerType === 'ENTERPRISE' ? { adapters: next.adapters, profiles: next.profiles } : {}),
            })) };
    },

    /** Runs a complete governed review before any storage mutation. */
    preview: async function (request, configuration) {
        this.usage().validate(configuration.accounting);
        return this.projection(await this.plan(request, this.command(request, false), configuration));
    },

    /** Writes a unique insert or updates the reviewed revision through the generated owner. */
    save: async function (request, scope, before, next, transactionContext) {
        const owner = this.storage(), tenant = scope.tenantCode, authData = request.authData;
        if (before) {
            const response = await owner.update({ tenant, authData, transactionContext,
                query: { code: before.code, tenantCode: tenant, enterpriseCode: scope.enterpriseCode, revision: before.revision },
                model: { ...next, revision: before.revision + 1 } });
            if (!isConfirmedGeneratedRevisionUpdate(response)) this.usage().reject('ERR_CPP_00006');
            return;
        }
        const expected = { ...next, revision: 0 };
        const response = await owner.save({ tenant, authData, transactionContext, options: { insertOnly: true },
            model: structuredClone(expected) });
        const row = confirmedGeneratedInsertRow(response);
        if (!row || Object.entries(expected).some(([key, value]) => !isDeepStrictEqual(row[key], value)))
            this.usage().reject('ERR_CPP_00006');
    },

    /** Applies an explicitly confirmed review and retains the audit in each affected budget. */
    change: async function (request, configuration) {
        const owner = this.usage();
        owner.validate(configuration.accounting);
        const command = this.command(request, true);
        const plan = await this.plan(request, command, configuration);
        if (request.body.previewDigest !== plan.digest) owner.reject('ERR_CPP_00006');
        if (plan.records.length === 0) return this.projection(plan);
        const { scope, persistence, enterprise } = plan;
        const apply = async transactionContext => {
            if (command.target !== 'ENTERPRISE') {
                if (!transactionContext) owner.reject('ERR_CPP_00006');
                // Every child change fences the observed parent revision before writing the child records.
                await this.save(persistence, scope, enterprise, {}, transactionContext);
            }
            for (const { before, next } of plan.records) {
                const changes = before?.changes || [];
                if (changes.some(item => item.changeId === command.changeId))
                    owner.reject('ERR_CPP_00006');
                await this.save(persistence, scope, before, { ...next, changes: changes.concat({
                    changeId: command.changeId, actor: scope.principalCode, reason: command.reason,
                    previousLimit: before?.limit ?? null, limit: next.limit, defaultLimit: next.defaultLimit,
                    active: next.active, createdAt: new Date().toISOString(),
                }).slice(-maximumChanges) }, transactionContext);
            }
        };
        if (command.target === 'ENTERPRISE') await apply();
        else await SERVICE.DefaultDatabaseTransactionService.execute({ moduleName: 'copilotProvider', tenant: scope.tenantCode }, apply);
        return this.projection(plan);
    },
    /** Resolves the exact local Profile bootstrap owner. Explicit remote ownership excludes this seed. */
    profileSeedOwner: function () {
        const local = SERVICE.DefaultModuleService?.isLocalModuleActive?.('profile');
        if (local === false) return null;
        const owner = SERVICE.DefaultMandatoryIdentityBootstrapService;
        if (local !== true || typeof owner?.defaultEnterpriseSeedTenant !== 'function')
            this.usage().reject('ERR_CPP_00002');
        return owner;
    },

    /**
     * Supplies the Platform administrator budget seed's Profile-owned default Enterprise tenant.
     * @returns {Promise<string|null>} Canonical tenant or explicit non-applicability.
     */
    startupTenant: async function () {
        const owner = this.profileSeedOwner();
        return owner === null ? null : owner.defaultEnterpriseSeedTenant();
    },

    /** Reads exactly one governed Init payload and selects the existing import authority. */
    bootstrapInput: async function (request) {
        const importer = SERVICE.DefaultDataReleaseService;
        const current = request.contribution, catalogue = SERVICE.DefaultIdentityCatalogueService;
        if (this.profileSeedOwner() === null || typeof catalogue?.tenant !== 'function')
            this.usage().reject('ERR_CPP_00002');
        const tenantCode = catalogue.tenant();
        if (current?.dataType !== 'init' || current.moduleName !== 'copilotProvider' ||
            current.installer !== 'COPILOT_BUDGET_BOOTSTRAP') this.usage().reject('ERR_CPP_00002');
        if (request.tenant !== tenantCode) this.usage().reject('ERR_CPP_00002');
        const startup = importer.isStartupReleaseExecution(tenantCode) === true;
        if (!startup) await SERVICE.DefaultIdentityCatalogueGovernanceService.authorize(request);
        const data = await importer.readContributionPayload(current, 'COPILOT_BUDGET_BOOTSTRAP', 'copilotBootstrapBudget.json');
        const usage = this.usage();
        if (!data || Object.keys(data).sort().join(',') !== 'employeeLimit,enterpriseLimit,principalCode,profiles' ||
            !usage.count(data.enterpriseLimit) || !usage.count(data.employeeLimit) ||
            data.employeeLimit > data.enterpriseLimit || !usage.identifier(data.principalCode) ||
            !Array.isArray(data.profiles) || data.profiles.length > 100 || !data.profiles.every(profile => usage.identifier(profile)))
            usage.reject('ERR_CPP_00005');
        const persistence = startup
            ? { authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData() } : request;
        return { tenantCode, data, persistence };
    },

    /** Resolves the default Enterprise and the existing Platform administrator after identity Init. */
    bootstrap: async function ({ tenantCode, data, persistence }) {
        const usage = this.usage();
        const enterpriseCode = CONFIG.get('defaultEnterprise');
        if (!usage.identifier(enterpriseCode)) usage.reject('ERR_CPP_00002');
        const target = await SERVICE.DefaultEnterpriseTeamAdministrationService.enterpriseForAccess(enterpriseCode);
        if (target?.enterprise?.active !== true || target.enterprise.code !== enterpriseCode || target.tenantCode !== tenantCode)
            usage.reject('ERR_CPP_00002');
        const scope = { tenantCode, enterpriseCode };
        const enterprise = await this.find(persistence, scope);
        // An installed budget governs access. A retry of an untouched initial insert can finish the original pair.
        if (enterprise && (!enterprise.active || enterprise.revision !== 0 ||
            enterprise.changes.length !== 1 || enterprise.changes[0].changeId !== 'module-init')) return [];
        if (await this.find(persistence, scope, data.principalCode)) return [];
        const employees = await SERVICE.DefaultEnterpriseTenantProvisioningService.rows(
            'DefaultEmployeeService', { loginId: data.principalCode, principalType: 'human', active: true }, 2, true,
        );
        const admin = employees[0];
        if (employees.length !== 1 || admin.loginId !== data.principalCode || admin.principalType !== 'human' ||
            admin.active !== true || admin.disabled === true || admin.registrationSuspended === true ||
            !admin.userGroups?.includes('platformAdministratorUserGroup')) usage.reject('ERR_CPP_00002');

        const configuration = CONFIG.get('copilot', tenantCode)?.providers;
        const providerProfiles = configuration?.profiles || {};
        const profiles = [...new Set([configuration?.default?.profile, ...data.profiles])]
            .filter(profile => usage.identifier(profile) && Object.hasOwn(providerProfiles, profile));
        const parentCode = this.code(scope), records = [];
        const model = (principalCode, limit) => ({
            ...scope, code: this.code(scope, principalCode), ownerType: principalCode ? 'EMPLOYEE' : 'ENTERPRISE',
            active: true, limit, defaultLimit: limit,
            changes: [{ changeId: 'module-init', actor: data.principalCode, reason: 'Initial Platform Copilot budget',
                previousLimit: null, limit, defaultLimit: limit, active: true, createdAt: new Date().toISOString() }],
            ...(principalCode ? { principalCode, parentBudgetCode: parentCode } : this.providerAccess(configuration, null, { profiles })),
        });
        if (!enterprise) records.push(model(null, data.enterpriseLimit));
        records.push(model(data.principalCode, Math.min(data.employeeLimit, enterprise?.limit ?? data.enterpriseLimit)));
        return records;
    },

    /** Validates the sealed payload before any prerequisites or records are installed. */
    preflightContribution: async function (request) {
        await this.bootstrapInput(request);
        return { ready: true };
    },

    /** Installs only missing initial budget records through the generated owner. */
    installContribution: async function (request) {
        const input = await this.bootstrapInput(request);
        const records = await this.bootstrap(input);
        for (const record of records)
            await this.save(input.persistence, record, null, record);
        return { data: { added: records.length } };
    },
};
