/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nAuth/utils/reviewedCommand
 * @owner nAuth
 * @description Bind a displayed command to its signed actor and current owner evidence. The caller authorizes both requests.
 * @layer module
 * @override Preserve the signed context and reject mismatched previews. This utility grants no permissions.
 */
module.exports = {
    /** Check operational administration in the signed partition on both preview and commit. */
    administrator: function (request, permission) {
        const { NativeHumanAdministratorGroup } = require('./enums');
        const auth = request.authData;
        const security = SERVICE.DefaultSecuredRequestPipelineService;
        const { permissions, platform } = security.getAuthorizationView(request);
        const groups = auth.tenant !== (CONFIG.get('defaultTenant') || 'default')
            ? security.getEffectiveUserGroupCodes(auth.userGroups || []) : [];
        const dedicated = auth.authenticationMethod === 'PASSWORD' && !auth.sessionContext && !auth.externalIdentityLinkCode &&
            !groups.includes(CONFIG.get('identityGovernance')?.principalPolicy?.serviceGroup) &&
            groups.some(group => NativeHumanAdministratorGroup.definition.includes(group));
        if (CONFIG.get('runtimeRole')?.publication !== 'OPERATIONAL' || !auth.entCode ||
            auth.apiKeyScopes !== undefined || auth.accessRestriction !== undefined ||
            auth.principalType !== 'human' || auth.tokenType !== 'access' || auth.isSystem || auth.runtimeScope ||
            request.tenant !== auth.tenant || [request.tenantCode, auth.tenantCode].some(value => value !== undefined && value !== auth.tenant) ||
            [auth.enterpriseCode, request.enterpriseCode, request.entCode].some(value => value !== undefined && value !== auth.entCode) ||
            (!platform && !dedicated) ||
            !security.isPermissionGranted(permission, permissions, {})) SERVICE.DefaultRuntimeReceiverApprovalService.fail();
    },

    /** Validate the exact command fields before any owner query. */
    input: function (request, fields) {
        const body = request.httpRequest?.body;
        const auth = request.authData;
        if (!body || typeof body !== 'object' || Array.isArray(body) ||
            !auth?.loginId || auth.principalType !== 'human' || auth.tokenType !== 'access' || auth.isSystem ||
            auth.runtimeScope || !request.tenant || request.tenant !== auth.tenant ||
            !['inspect', 'enable', 'disable'].includes(body.action) ||
            Object.keys(body).some(key => !['action', 'preview', ...fields].includes(key)) ||
            Object.hasOwn(body, 'preview') && (body.action === 'inspect' || typeof body.preview !== 'string' ||
                !/^[a-f0-9]{64}$/.test(body.preview))) SERVICE.DefaultRuntimeReceiverApprovalService.fail();
        return structuredClone(body);
    },

    /** Return the inert view, or match a second request before an owner-conditional write. */
    check: function (request, operation, input, evidence, details, allowed) {
        const { preview, ...choice } = input;
        const auth = request.authData;
        const owner = SERVICE.DefaultRuntimeReceiverApprovalService;
        const digest = owner.digest({ operation, choice, evidence, tenant: request.tenant, login: auth.loginId,
            enterprise: auth.enterpriseCode || auth.entCode, role: CONFIG.get('runtimeRole') });
        if (preview === undefined) return { details, ...(allowed && choice.action !== 'inspect' ? { preview: digest } : {}) };
        if (!allowed || digest !== preview) owner.fail();
    },
};
