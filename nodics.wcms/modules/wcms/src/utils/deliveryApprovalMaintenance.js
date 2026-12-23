/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module wcms/utils/deliveryApprovalMaintenance
 * @description Qualifies the exact immutable CMS and retained Media decisions for one private, signed Online maintenance invocation.
 * @layer module
 * @owner wcms
 * @override Extend CLI composition through the maintenance command. Preserve this exact owner scope, signed Enterprise and normal nImport receipts.
 */
const { isDeepStrictEqual } = require('node:util');
const installer = 'RUNTIME_RECEIVER_APPROVALS';
const payloadName = 'runtimeReceiverApprovals.json';
const policies = [
    { moduleName: 'cms', scopeCode: 'immutableDelivery', entries: ['IMMUTABLE'] },
    { moduleName: 'media', scopeCode: 'retainedPublication', entries: ['RETAINED'] },
];

const receiverMaintenanceAccess = Symbol('receiverMaintenanceAccess');

module.exports = {
    /** Resolve only a declared receiver snapshot in the nImport catalogue without private input. */
    sourceSelection: function (releaseCode) {
        const [moduleName, sectionCode] = releaseCode.split(':');
        return { moduleName, sectionCode, dataType: 'sample', installer, payloadName };
    },
    /** Refuses an ambiguous source, receiver, decision or receipt with a credential-free diagnostic. */
    requireEvidence: function (condition, stage) {
        if (!condition) throw new CLASSES.NodicsError('ERR_IMP_00003', 'WCMS delivery maintenance held at ' + stage);
    },
    /** Admits a closed Online import receiver and the selected CLI coordinates only. */
    verifyReceiver: function (selection) {
        const role = CONFIG.get('runtimeRole');
        this.requireEvidence(CONFIG.get('environment')?.class === 'LOCAL' && role?.publication === 'ONLINE' &&
            NODICS.getEnvironmentName() === selection.projectCode &&
            NODICS.getSelectedEnvironmentName() === selection.environmentCode &&
            NODICS.getServerName() === selection.serverCode &&
            ['cms', 'media', 'import'].every(name => SERVICE.DefaultModuleService.isLocalModuleActive(name) === true) &&
            CONFIG.get('apiExposure')?.categories?.dataImport?.enabled === false &&
            SERVICE.DefaultRequestHandlerPipelineService.isApiExposureEnabled('dataImport') === false, 'receiver');
        return { project: selection.projectCode, environment: selection.environmentCode, server: selection.serverCode };
    },
    /** Revalidates the bearer, active Enterprise's Profile tenancy and nAuth operator permissions. */
    authenticateOperator: async function (access, entry, selection) {
        if (access !== receiverMaintenanceAccess) throw new Error('Operation requires its verified owner call');
        this.verifyReceiver(selection);
        SERVICE.DefaultLoggerService.assertSensitiveRequest(entry);
        const response = await SERVICE.DefaultAuthorizationProviderService.authorizeToken(entry);
        const actor = response?.result;
        if (response?.code !== 'SUC_SYS_00000' || actor?.principalType !== 'human' || actor.tokenType !== 'access' ||
            actor.isSystem || actor.runtimeScope || actor.entCode !== selection.enterpriseCode || !actor.loginId) {
            throw new CLASSES.NodicsError('ERR_AUTH_00003');
        }
        if (typeof actor.tenant !== 'string' || !actor.tenant ||
            (entry.authData && !isDeepStrictEqual(entry.authData, actor))) throw new CLASSES.NodicsError('ERR_AUTH_00003');
        entry.authData = structuredClone(actor);
        entry.tenant = actor.tenant;
        entry.entCode = selection.enterpriseCode;
        SERVICE.DefaultRuntimeReceiverApprovalService.operator(entry);
        const tenant = await SERVICE.DefaultEnterpriseProviderService.resolveEnterpriseTenant(selection.enterpriseCode, entry);
        SERVICE.DefaultLoggerService.assertSensitiveRequest(entry);
        if (actor.tenant !== tenant || entry.tenant !== tenant || entry.entCode !== selection.enterpriseCode ||
            !isDeepStrictEqual(entry.authData, actor)) throw new CLASSES.NodicsError('ERR_AUTH_00003');
    },
    /** Pins one inert owner Sample and its two exact ADOPT decisions before running any installer. */
    reviewedPlan: async function (access, request, selection) {
        if (access !== receiverMaintenanceAccess) throw new Error('Operation requires its verified owner call');
        const releases = SERVICE.DefaultDataReleaseService;
        const approvals = SERVICE.DefaultRuntimeReceiverApprovalService;
        this.requireEvidence(releases.configuration().installers?.[installer] === 'DefaultRuntimeReceiverApprovalService', 'installer');
        const plan = await releases.preparePlan(request);
        const release = plan?.releases?.[0];
        this.requireEvidence(plan?.dataType === 'sample' && plan.tenant === request.tenant && plan.releases?.length === 1 &&
            plan.prerequisiteReferences?.length === 0 && plan.referenceReleases?.length === 0 &&
            release?.releaseCode === selection.releaseCode && release.version === selection.version &&
            release.checksum === selection.checksum && release.dataType === 'sample' && release.owningDomain === 'wcms' &&
            release.installer === installer && release.lifecycle === 'REFERENCE' && release.selectionPolicy === 'EXPLICIT' &&
            release.destinationRole === CONFIG.get('runtimeRole').code &&
            release.declaredFiles?.length === 1 && release.prerequisites?.length === 0, 'release');
        const payload = await releases.readContributionPayload(release, installer, payloadName);
        const selected = approvals.sourcePolicies(payload, request.tenant, this.verifyReceiver(selection), releases, release.destinationRole);
        this.requireEvidence(Array.isArray(selected) && selected.length === policies.length, 'selection');
        for (const policy of policies) {
            const matches = selected.filter(item => item.moduleName === policy.moduleName && item.scopeCode === policy.scopeCode);
            this.requireEvidence(matches.length === 1 && matches[0].action === 'ADOPT' &&
                isDeepStrictEqual(matches[0].entries, policy.entries) && matches[0].digest === approvals.digest(policy.entries), 'selection');
        }
        return plan;
    },
    /** Confirms protected nAuth preflight and the exact persisted nImport receipt before reporting any outcome. */
    inspectAdoption: async function (access, request, plan) {
        if (access !== receiverMaintenanceAccess) throw new Error('Operation requires its verified owner call');
        const releases = SERVICE.DefaultDataReleaseService;
        const approval = SERVICE.DefaultRuntimeReceiverApprovalService;
        const [release] = plan.releases;
        const preflight = await releases.preflight(request, plan);
        const result = preflight?.data;
        const contribution = result?.contributionPlans?.[0];
        this.requireEvidence(preflight?.code === 'SUC_IMP_00000' && result.tenant === request.tenant &&
            result.validation?.validationOnly === true && result.validation.importExecuted === false &&
            result.contributionPlans?.length === 1 && contribution.releaseCode === release.releaseCode &&
            contribution.policies === policies.length && contribution.approvalStates?.length === policies.length, 'preflight');
        const states = policies.map(policy => {
            const rows = contribution.approvalStates.filter(row => row.moduleName === policy.moduleName && row.scopeCode === policy.scopeCode);
            const expectedDigest = approval.digest(policy.entries);
            this.requireEvidence(rows.length === 1 && (rows[0].status === 'ABSENT' ? rows[0].digest === null :
                ['APPROVED', 'REVOKED'].includes(rows[0].status) && rows[0].digest === expectedDigest), 'decision');
            return { moduleName: policy.moduleName, scopeCode: policy.scopeCode, status: rows[0].status,
                digest: rows[0].digest, expectedDigest };
        });
        const code = releases.installationCode(request.tenant, release);
        const receipts = (await releases.getInstallations(request.tenant)).filter(row => row.code === code);
        this.requireEvidence(receipts.length <= 1, 'receipt');
        const receipt = receipts[0];
        if (receipt) {
            this.requireEvidence(receipt.active === true && receipt.tenant === request.tenant &&
                receipt.environment === NODICS.getSelectedEnvironmentName() && receipt.moduleName === release.moduleName &&
                receipt.releaseCode === release.releaseCode && receipt.sectionCode === release.sectionCode &&
                receipt.dataType === 'sample' && receipt.destinationRole === release.destinationRole &&
                ['CURRENT', 'RUNNING', 'FAILED'].includes(receipt.status) &&
                receipt.availableChecksum === release.checksum && receipt.availableVersion === release.version &&
                (receipt.status !== 'CURRENT' || (receipt.version === release.version && receipt.checksum === release.checksum)), 'receipt');
        }
        const status = receipt?.status || 'ABSENT';
        return { enterpriseCode: request.entCode, tenant: request.tenant, releaseCode: release.releaseCode,
            version: release.version, checksum: release.checksum, policies: states, receipt: { code, status },
            ready: result.validation.ready === true && contribution.ready === true && status !== 'RUNNING' &&
                states.every(row => row.status !== 'REVOKED' && (status !== 'CURRENT' || row.status === 'APPROVED')) };
    },

    /**
     * Runs private operator preflight, execution or same-receipt replay without registering a server operation.
     * @param {Object} options CLI-selected Enterprise, receiver, exact release/version/checksum, mode and original private bearer.
     * @returns {Promise<Object>} Exact tenant, release, receipt state and decision digests without bearer, principal details or source contents.
     */
    run: async function (options) {
        const fields = ['mode', 'token', 'enterpriseCode', 'projectCode', 'environmentCode', 'serverCode', 'releaseCode', 'version', 'checksum'];
        this.requireEvidence(options && Object.getPrototypeOf(options) === Object.prototype &&
            isDeepStrictEqual(Object.keys(options).sort(), [...fields].sort()) &&
            ['preflight', 'execute'].includes(options.mode) && fields.every(key => typeof options[key] === 'string') &&
            ['enterpriseCode', 'projectCode', 'environmentCode', 'serverCode'].every(key => /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(options[key])) &&
            /^[A-Za-z][A-Za-z0-9._-]{0,127}:[A-Za-z][A-Za-z0-9_-]{0,127}$/.test(options.releaseCode) &&
            /^\d+\.\d+\.\d+$/.test(options.version) && /^[a-f0-9]{64}$/.test(options.checksum) &&
            /^[A-Za-z0-9._~-]{1,65536}$/.test(options.token), 'input');
        const { token, ...selection } = options;
        const request = { authToken: token, releaseRequest: { dataType: 'sample', releaseCodes: [selection.releaseCode],
            expectedReleases: { [selection.releaseCode]: selection.version } } };
        return SERVICE.DefaultLoggerService.runSensitiveOperation(request, async () => {
            await this.authenticateOperator(receiverMaintenanceAccess, request, selection);
            const plan = await this.reviewedPlan(receiverMaintenanceAccess, request, selection);
            const before = await this.inspectAdoption(receiverMaintenanceAccess, request, plan);
            if (selection.mode === 'preflight') return { ...before, status: 'PREFLIGHT' };
            this.requireEvidence(before.ready, 'approval');
            await this.authenticateOperator(receiverMaintenanceAccess, request, selection);
            if (before.receipt.status === 'CURRENT') {
                const replay = await this.inspectAdoption(receiverMaintenanceAccess, request, await this.reviewedPlan(receiverMaintenanceAccess, request, selection));
                this.requireEvidence(replay.ready && replay.receipt.status === 'CURRENT', 'replay');
                return { ...replay, status: 'CURRENT' };
            }
            const execution = await SERVICE.DefaultDataReleaseService.execute(request, plan);
            this.requireEvidence(execution?.code === 'SUC_IMP_00000', 'execution');
            await this.authenticateOperator(receiverMaintenanceAccess, request, selection);
            const after = await this.inspectAdoption(receiverMaintenanceAccess, request, await this.reviewedPlan(receiverMaintenanceAccess, request, selection));
            this.requireEvidence(after.ready && after.receipt.status === 'CURRENT', 'readback');
            return { ...after, status: 'ADOPTED' };
        });
    },
};
