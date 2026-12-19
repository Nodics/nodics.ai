/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module engagementCore/service/defaultEngagementCapabilityActivationService
 * @description Reads an exact approved Engagement activation for the current public or signed request.
 * @layer service
 * @owner engagementCore
 * @override A later active module can extend DefaultEngagementCapabilityActivationService through the service loader using the same artifact name.
 */

const settingReads = new WeakSet();
const { isDeepStrictEqual } = require('node:util');
const { isCompleteGeneratedFind } = require('../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');

module.exports = {
    /** Read this domain's participation flag after the consumer has verified its original route or delivery context. */
    ownerSetting: async function (scope, owner) {
        const authority = SERVICE.DefaultRuntimeReceiverApprovalService;
        const { tenant, receiver, scopeCode } = scope;
        const model = owner === 'customerReview' ? SERVICE.DefaultCustomerReviewOperationControlService :
            owner === 'customerFeedback' ? SERVICE.DefaultCustomerFeedbackOperationControlService : undefined;
        if (!model || receiver.moduleName !== owner) authority.fail();
        const target = scopeCode;
        const code = 'operation-' + authority.digest([scope.code, target]);
        const input = { tenant, authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
            query: { code }, options: { recursive: false, skipItemCache: true }, searchOptions: { pageNumber: 1, pageSize: 2 } };
        let response;
        settingReads.add(input);
        try { response = await model.get(input); } finally { settingReads.delete(input); }
        if (!isCompleteGeneratedFind(response, 1) || response.count !== response.result.length || Object.hasOwn(response, 'data') ||
            authority.scope(tenant, owner, scopeCode).code !== scope.code) authority.fail();
        const [record] = response.result;
        if (!record) return;
        if (record.code !== code || record.active !== true || !Number.isSafeInteger(record.revision) || record.revision < 1 ||
            typeof record.enabled !== 'boolean' || (record.tenant !== undefined && record.tenant !== tenant) ||
            !isDeepStrictEqual(record.subject, { receiver, scopeCode, target }) ||
            typeof record.reason !== 'string' || !record.reason.trim() || typeof record.changedBy !== 'string' || !record.changedBy)
            authority.fail();
        return { enabled: record.enabled };
    },

    /** The only readers are this private projection and the signed administrator's existing guarded service. */
    guardSettingRead: function (input) {
        return settingReads.has(input) || SERVICE.DefaultRuntimeReceiverApprovalService.guardRead(input);
    },
    /** Read or change just one signed or public audience with the domain manager's permission. */
    manageParticipation: async function (request, owner, change) {
        const approval = SERVICE.DefaultRuntimeReceiverApprovalService;
        const permission = owner === 'customerReview' ? 'engagement.review.moderate' :
            owner === 'customerFeedback' ? 'engagement.feedback.act' : undefined;
        const operation = request.httpRequest?.params?.operation;
        if (!permission || !['public', 'signed'].includes(operation) || CONFIG.get('runtimeRole')?.publication !== 'OPERATIONAL')
            approval.fail();
        const scope = operation + 'Activation';
        return approval.manageSelection(request, change, owner, scope, 'engagementManagement', permission, async actor => {
            const prior = await approval.selectionDecision(request, owner, scope, scope);
            const allowed = () => CONFIG.get('engagement')?.capabilities?.[owner] !== false &&
                CONFIG.get('engagement', request.tenant)?.capabilities?.[owner] !== false;
            if (prior.adopted && !isDeepStrictEqual(prior.entries, ['ENABLED'])) approval.fail();
            const enabled = prior.current.enabled ?? (prior.adopted || CONFIG.get('engagement')?.capabilities?.[owner] === true);
            return { current: prior.current, enterpriseCode: actor.entCode, enabled, eligible: allowed(),
                verify: async () => {
                    await prior.verify();
                    if (change && request.httpRequest.body?.enabled && !allowed()) approval.fail();
                } };
        });
    },

    /** Verifies a routed public operation or the original signed tenant. */
    matchesRequest: function (request, tenant, publicOperation) {
        if (!request || request.tenant !== tenant || typeof tenant !== "string" || !tenant) return false;
        if (request.authData && request.authData.tenant !== tenant) return false;
        if (publicOperation === undefined) return Boolean(request.authData?.tokenType);
        return request.router?.secured === false &&
            request.router.apiExposure === "engagementPublic" &&
            request.router.operation === publicOperation &&
            request.enterprise?.code === request.entCode &&
            request.enterprise?.tenant?.code === tenant;
    },

    /** Uses the existing private receiver store without supplying an actor or authorizing the operation. */
    enabled: async function (request, owner, publicOperation, legacySelection) {
        const tenant = request?.tenant;
        if (legacySelection === false || !this.matchesRequest(request, tenant, publicOperation)) return false;
        const approval = SERVICE.DefaultRuntimeReceiverApprovalService;
        const scopeCode = publicOperation === undefined ? "signedActivation" : "publicActivation";
        try {
            const scope = approval.scope(tenant, owner, scopeCode);
            const decision = await approval.read(scope);
            if (!this.matchesRequest(request, tenant, publicOperation) ||
                scope.code !== approval.scope(tenant, owner, scopeCode).code) return false;
            if (decision && (decision.status !== "APPROVED" || !isDeepStrictEqual(decision.entries, ["ENABLED"]))) return false;
            const setting = await this.ownerSetting(scope, owner);
            if (!this.matchesRequest(request, tenant, publicOperation) ||
                !isDeepStrictEqual(decision, await approval.read(scope)) || !this.matchesRequest(request, tenant, publicOperation)) return false;
            return setting?.enabled ?? (Boolean(decision) || legacySelection === true);
        } catch (_) {
            return false;
        }
    },
};
