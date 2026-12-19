/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
const { isAcknowledgedModuleResponse } = require('../../../../../nodics.foundation/modules/nService/src/utils/utils');
const ownerTimeout = require('../../config/properties').contactSubmission.handoffRecovery.requestTimeoutMs;
const policyValues = require('../../../engagementCore/src/utils/engagementPolicyValues');

/** @module contactSubmission/src/service/defaultProcessHandoffAdapterService @description Delegates Contact handoffs to the governed Workflow instance operations with the original tenant and actor. @layer service @owner contactSubmission @override Preserve Workflow route admission, signed identity and the handoff reference. */
module.exports = {
    /** Invokes one Workflow command on its owning receiver, preserving the original request authority. */
    call: async function (operation, request, command, body) {
        const auth = request.authData;
        const tenant = request.tenant;
        const enterprise = auth?.enterpriseCode || auth?.entCode;
        if (!auth || auth.tokenType !== 'access' || auth.isSystem || auth.runtimeScope ||
            !tenant || auth.tenant !== tenant || !enterprise ||
            (command.tenant !== undefined && command.tenant !== tenant) ||
            (command.enterpriseCode != null && command.enterpriseCode !== enterprise) ||
            [request.entCode, request.enterprise?.code, typeof request.enterprise === 'string' ? request.enterprise : undefined,
                auth.entCode, request.httpRequest?.headers?.['x-enterprise-code']].some(value => value !== undefined && value !== enterprise) ||
            [request.httpRequest?.headers?.tenant, request.httpRequest?.headers?.['x-nodics-tenant']].some(value => value !== undefined && value !== tenant))
            throw Object.assign(new Error('Process handoff requires the original signed scope'), { code: 'PROCESS_AUTH_UNAVAILABLE', deliveryNotAttempted: true });
        const moduleService = SERVICE.DefaultModuleService;
        const authority = { publication: 'OPERATIONAL' };
        const starting = operation === 'startInstance';
        const parameters = starting ? {} : { instanceCode: command.externalReference };
        if (!starting && (typeof command.externalReference !== 'string' || !command.externalReference.trim()))
            throw Object.assign(new Error('Process instance reference missing'), { code: 'PROCESS_REFERENCE_MISSING' });
        let response;
        if (moduleService.isLocalModuleActive('workflow') && moduleService.isCurrentRuntimeAuthority(authority)) {
            const admission = await SERVICE.DefaultProcessCommandCapabilityService?.routeAuthorization(request, operation);
            if (admission !== 'AUTHORIZED')
                throw Object.assign(new Error('Process route unavailable'), { code: 'PROCESS_ROUTE_DENIED', deliveryNotAttempted: true });
            // The Contact request's idempotency key belongs to Contact. Workflow owns its independent command history.
            response = await FACADE.DefaultProcessOperationsFacade[operation]({
                ...request, ...parameters, moduleName: 'workflow', idempotencyKey: undefined, runtimeOperation: body,
                httpRequest: { headers: {}, params: parameters, body, query: {} },
            });
        } else {
            const token = request.httpRequest?.headers?.authorization || request.authorization;
            if (typeof token !== 'string' || !token.trim())
                throw Object.assign(new Error('Process authorization unavailable'), { code: 'PROCESS_AUTH_UNAVAILABLE', deliveryNotAttempted: true });
            const policy = CONFIG.get('contactSubmission', tenant)?.handoffRecovery;
            response = await moduleService.invokeModule({
                moduleName: 'workflow', targetAuthority: authority, local: false, tenant,
                secureTransport: { required: true }, followRedirects: false, maxAttempts: 1,
                methodName: starting ? 'POST' : 'GET', apiName: starting ? '/instances' : '/instances/' + encodeURIComponent(command.externalReference),
                header: { Authorization: token, tenant, 'x-enterprise-code': enterprise, 'x-correlation-id': request.correlationId },
                requestBody: body, timeoutMs: policyValues.integer(policy?.requestTimeoutMs, ownerTimeout, 'requestTimeoutMs'),
            });
        }
        // Inspect only the transport envelope. The Workflow instance may carry its own business result.
        const result = response && Object.hasOwn(response, 'result') ? response.result :
            response && Object.hasOwn(response, 'data') ? response.data : response;
        const instance = result && Object.hasOwn(result, 'instance') ? result.instance : result;
        const reference = instance?.code ?? instance?.instanceCode;
        if (!isAcknowledgedModuleResponse(response) || !isAcknowledgedModuleResponse(result) ||
            !isAcknowledgedModuleResponse(instance) || typeof reference !== 'string' || !reference.trim() || reference.trim() !== reference ||
            (reference === response.code && /^SUC_/.test(reference)) ||
            (instance.instanceCode !== undefined && instance.instanceCode !== reference) ||
            (instance.tenant !== undefined && instance.tenant !== tenant) ||
            (instance.enterpriseCode !== undefined && instance.enterpriseCode !== enterprise) ||
            (instance.definitionCode !== undefined && command.definitionCode && instance.definitionCode !== command.definitionCode) ||
            (starting ? command.instanceCode && reference !== command.instanceCode :
                reference !== command.externalReference || typeof instance.status !== 'string' || !instance.status.trim()))
            throw Object.assign(new Error('Process instance reference mismatch'), { code: 'PROCESS_REFERENCE_MISSING' });
        return { reference, status: instance.status };
    },

    /** Starts a published Process definition for the selected contact. */
    send: async function (command, request) {
        const { reference, status } = await this.call('startInstance', request, command, {
            definitionCode: command.definitionCode,
            ...(command.instanceCode ? { instanceCode: command.instanceCode } : {}),
            context: { businessKey: command.contactRequestCode, ownerModule: 'contactSubmission', ownerType: 'CONTACT_REQUEST',
                ownerCode: command.contactRequestCode, correlationId: command.correlationId },
        });
        return { provider: 'PROCESS', reference, status: status || 'IN_PROGRESS' };
    },

    /** Reconciles only the stored Workflow instance under the current read permission. */
    lookup: async function (command, request) {
        const { reference, status } = await this.call('getInstance', request, command);
        return { provider: 'PROCESS', reference, status,
            terminal: ['COMPLETED', 'CANCELLED', 'FAILED'].includes(status) };
    },
};
