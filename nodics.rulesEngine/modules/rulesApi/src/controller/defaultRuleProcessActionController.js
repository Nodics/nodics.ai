/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/** Fixed request identifiers shared by dispatch and service discovery. */
const { rulesApiActionClaim } = require("../utils/utils");

/**
 * @module rulesApi/src/controller/defaultRuleProcessActionController
 * @description Claims one Process-owned remote action before applying its authoritative maker-checker decision to a Rules draft.
 * @layer controller
 * @owner rulesApi
 * @override A later active module can extend DefaultRuleProcessActionController through the controller loader using the same artifact name.
 */
module.exports = {
    /**
     * Claim the exact Workflow execution through its Process owner.
     * @param {Object} request Caller context with httpRequest, tenant.
     * @returns {Promise}
     * @throws {Error} Rules Process execution handle is invalid.
     */
    claimExecution: async function (request) {
        let auth = SERVICE.DefaultServiceTokenService.requireRuntimePrincipal(request, 'workflow');
        let input = (request.httpRequest && request.httpRequest.body) || {};
        if (
            Object.keys(input).length !== 2 ||
            !Object.keys(input).every(key => ['instanceCode', 'executionCode'].includes(key)) ||
            typeof input.instanceCode !== 'string' ||
            !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,191}$/.test(input.instanceCode) ||
            typeof input.executionCode !== 'string' ||
            !/^[0-9a-f-]{36}$/.test(input.executionCode)
        ) {
            throw new Error('Rules Process execution handle is invalid');
        }
        const target = SERVICE.DefaultRuleApprovalService.processTarget('actionAuthority');
        return SERVICE.DefaultModuleService.invokeModule({
            requireInternalAuth: true,
            moduleName: 'workflow',
            connectionName: target.connectionName,
            connectionType: target.connectionType,
            targetAuthority: { ...target.targetAuthority },
            local: false,
            secureTransport: { required: true },
            followRedirects: false,
            tenant: request.tenant,
            methodName: 'POST',
            apiName: rulesApiActionClaim().apiName.replace(':instanceCode', encodeURIComponent(input.instanceCode)),
            requestBody: {
                executionCode: input.executionCode,
                actionKey: 'rulesApi.applyDecision',
                sourceRuntimeInstanceId: auth.runtimeInstanceId,
            },
            timeoutMs: target.timeoutMs || 10000,
            maxAttempts: 1,
            responseSelector: response => (response && (response.data || response.result)) || response,
        });
    },

    /**
     * Bind the received decision to the claimed execution before applying the review outcome.
     * @param {Object} request Caller context with authData.
     * @param {Function} [callback] Optional error-first completion handler.
     * @returns {Promise} Operation result or completion of the error-first callback.
     */
    applyDecision: async function (request, callback) {
        let result;
        try {
            let execution = await this.claimExecution(request);
            let systemRequest = Object.assign({}, request, {
                authData: Object.assign(
                    {},
                    request.authData,
                    SERVICE.DefaultIdentityGovernanceService.getSystemAuthData()
                ),
            });
            result = await SERVICE.DefaultRuleApprovalService.applyProcessDecision(systemRequest, execution);
        } catch (error) {
            if (callback) return callback(error);
            throw error;
        }
        return callback ? callback(null, { code: 'SUC_SYS_00000', result }) : result;
    },
};
