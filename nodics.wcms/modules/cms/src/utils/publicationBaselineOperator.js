/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/utils/publicationBaselineOperator
 * @description Verifies and retains a request-local employee proof for each CMS baseline change.
 * @owner cms
 * @layer module
 * @override Preserve independent runtime and employee checks and exact authenticated Enterprise and tenant.
 */
'use strict';

const verifiedOperators = new WeakMap();

module.exports = {
    /** Rejects unverified baseline operator evidence. */
    denyOperator: function () {
        throw new CLASSES.NodicsError('ERR_AUTH_00003', 'CMS baseline employee proof is unavailable');
    },

    /** Binds the credential to the exact request after nRouter and the BackOffice runtime check. */
    verify: async function (source, target, operation) {
        const runtime = source.authData;
        const body = source.httpRequest?.body;
        if (!body || typeof body !== 'object' || Array.isArray(body) || !Object.hasOwn(body, 'authToken')) this.denyOperator();
        const token = body.authToken;
        delete body.authToken;
        if (source.body && source.body !== body || target.baseline !== body ||
            Object.keys(source.httpRequest.headers || {}).some(key => key.toLowerCase() === 'accesstoken') ||
            typeof token !== 'string' || token.length > 32768 || !/^[A-Za-z0-9._-]+$/.test(token) ||
            !runtime?.tenant || runtime.tenant !== source.tenant || !runtime.entCode || !source.tenant) this.denyOperator();
        let proof;
        try {
            proof = await SERVICE.DefaultAuthorizationProviderService.authorizeToken({ authToken: token });
        } catch { this.denyOperator(); }
        const actor = proof?.result;
        if (proof?.code !== 'SUC_SYS_00000' || !actor || actor.tokenType !== 'access' ||
            actor.principalType !== 'human' || actor.isSystem || actor.runtimeScope ||
            actor.tenant !== source.tenant || actor.entCode !== runtime.entCode ||
            typeof actor.loginId !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9@._:-]{0,255}$/.test(actor.loginId) ||
            actor.loginId !== target.baseline?.requestedBy || !target.baselineCode ||
            (actor.enterpriseCode !== undefined && actor.enterpriseCode !== actor.entCode) ||
            !['initiate', 'reconcileApproval', 'installContentPack', 'rollback', 'retire'].includes(operation)) this.denyOperator();
        const permission = 'backoffice.application.initialization.' + (operation === 'installContentPack' ? 'initiate' : operation);
        const allows = permission => SERVICE.DefaultSecuredRequestPipelineService.hasRoutePermission({
            tenant: source.tenant, authData: actor, router: { permission }
        });
        if (!allows(permission) && !(operation === 'initiate' &&
            CONFIG.get('axis', source.tenant)?.initialization?.baselineCode === target.baselineCode &&
            allows('backoffice.axis.initialization.initiate'))) this.denyOperator();
        verifiedOperators.set(target, { actor, operation, baselineCode: target.baselineCode, enterprise: actor.entCode, authorization: 'Bearer ' + token });
    },
    /** Creates a publication request using only the verified employee and its existing grants. */
    request: function (source, operation, code, reason) {
        const proof = verifiedOperators.get(source);
        if (!proof || proof.operation !== operation || proof.baselineCode !== code || code !== source.baselineCode ||
            proof.actor.entCode !== proof.enterprise || proof.actor.tenant !== source.tenant || source.baseline?.requestedBy !== proof.actor.loginId) this.denyOperator();
        return { ...source, authData: proof.actor, reason: source.baseline?.reason || reason,
            correlationId: source.baseline?.correlationId || source.correlationId || source.requestId,
            httpRequest: { ...source.httpRequest, headers: { authorization: proof.authorization,
                'x-enterprise-code': proof.actor.entCode } } };
    }
};
