/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/test/helpers/signedBaselineOperator
 * @description Supplies an independently verified employee fixture for CMS baseline owner tests.
 * @owner cms
 * @layer test
 * @override Preserve the distinct runtime and employee proof in baseline scenarios.
 */
const operator = require('../../src/utils/publicationBaselineOperator');

/** Passes a signed fixture through the production employee binder for the given owner request. */
module.exports = async function signedBaselineOperator(request, operation = 'initiate', code = 'axis') {
    const loginId = 'admin';
    const actor = { tokenType: 'access', principalType: 'human', loginId, principalId: 'employee-id',
        entCode: 'default', tenant: request.tenant, userGroups: ['nativeAuthorGroup'],
        permissions: ['backoffice.application.initialization.' + (operation === 'installContentPack' ? 'initiate' : operation),
            'publish.lifecycle.create', 'publish.lifecycle.requestApproval'] };
    SERVICE.DefaultAuthorizationProviderService = { authorizeToken: async ({authToken}) => {
        if (authToken !== 'employee-proof') throw new Error('Invalid fixture credential');
        return {code: 'SUC_SYS_00000', result: actor};
    } };
    const source = { tenant: request.tenant, authData: { tenant: request.tenant, entCode: 'default' },
        httpRequest: { body: Object.assign(request.baseline, { authToken: 'employee-proof' }) } };
    request.baselineCode = code;
    SERVICE.DefaultSecuredRequestPipelineService = { hasRoutePermission: ({authData, router}) => authData.permissions.includes(router.permission) };
    await operator.verify(source, request, operation);
    return request;
};
