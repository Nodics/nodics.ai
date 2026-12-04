/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/controller/DefaultCmsPublicationBaselineController
 * @description Maps authenticated BackOffice application-baseline requests to CMS-local authority.
 * @layer controller
 * @owner cms
 * @override Projects may narrow request mapping while retaining exact BackOffice runtime verification and CMS-local authority.
 */
const baselineOperator = require('../utils/publicationBaselineOperator');

module.exports = {
    /** Normalizes a bounded route code and optional initiation payload. */
    /** Executes the documented bounded module operation. */
    prepare: function (request) {
        let params = request.httpRequest && request.httpRequest.params || request.params || {};
        request.baselineCode = params.baselineCode;
        request.baseline = request.httpRequest && request.httpRequest.body || request.baseline || {};
        request.correlationId = request.baseline.correlationId || request.correlationId || request.requestId;
        return request;
    },
    /** Bridges one baseline operation to the optional callback contract. */
    /** Executes the documented bounded module operation. */
    invoke: function (operation, request, callback) {
        SERVICE.DefaultServiceTokenService.requireRuntimePrincipal(request, 'backoffice');
        let cmsRequest = Object.assign({}, request, {
            authData: Object.assign({}, request.authData,
                SERVICE.DefaultIdentityGovernanceService.getSystemAuthData())
        });
        this.prepare(cmsRequest);
        const invokeOwner = () => SERVICE.DefaultCmsPublicationBaselineService[operation](cmsRequest.baselineCode, cmsRequest);
        const result = ['initiate', 'reconcileApproval'].includes(operation)
            ? baselineOperator.verify(request, cmsRequest).then(invokeOwner) : invokeOwner();
        let promise = result.then(data => ({ code: 'SUC_CMS_00000', data: data }));
        if (!callback) return promise;
        return promise.then(result => callback(null, result), callback);
    },
    /** Executes the documented bounded module operation. */
    status: function (request, callback) { return this.invoke('status', request, callback); },
    /** Executes the documented bounded module operation. */
    initiate: function (request, callback) { return this.invoke('initiate', request, callback); },
    /** Installs the configured pack without creating a publication or an approval task. */
    installContentPack: function (request, callback) { return this.invoke('installContentPack', request, callback); },
    /** Reconciles approval for an existing publication without baseline installation. */
    reconcileApproval: function (request, callback) { return this.invoke('reconcileApproval', request, callback); },
    /** Executes the documented bounded module operation. */
    rollback: function (request, callback) { return this.invoke('rollback', request, callback); },
    /** Executes the documented bounded module operation. */
    retire: function (request, callback) { return this.invoke('retire', request, callback); }
};
