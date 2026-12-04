/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
/**
 * @module contactSubmission/src/service/defaultHelpdeskSandboxAdapterService
 * @description Creates and reconciles content-minimized sandbox helpdesk tickets without moving Contact lifecycle authority.
 * @layer service
 * @owner contactSubmission
 * @override A later active module can extend DefaultHelpdeskSandboxAdapterService through the service loader using the same artifact name.
 */
const ownerProvider = require('../../config/properties').contactSubmission.helpdeskProvider;
const policyValues = require('../../../engagementCore/src/utils/engagementPolicyValues');

module.exports = {
    /** Resolves the active sandbox policy before any provider or credential access. */
    policy: function (configuration, command, request) {
        const tenant = command?.tenant ?? request?.tenant;
        if (typeof tenant !== 'string' || !tenant.trim() ||
            (request?.tenant !== undefined && request.tenant !== tenant) ||
            (request?.authData?.tenant !== undefined && request.authData.tenant !== tenant))
            throw Object.assign(new Error('helpdesk tenant context is invalid'), { code: 'HELPDESK_REQUEST' });
        if (configuration === undefined)
            configuration = (typeof CONFIG === 'undefined' ? undefined : CONFIG.get('contactSubmission', tenant)?.helpdeskProvider) || ownerProvider;
        if (configuration?.enabled !== true)
            throw Object.assign(new Error('helpdesk provider is disabled'), { code: 'HELPDESK_DISABLED' });
        if (configuration.sandboxOnly !== true || (configuration.liveQualified !== undefined && configuration.liveQualified !== false))
            throw Object.assign(new Error('helpdesk provider policy is invalid'), { code: 'HELPDESK_POLICY' });
        if (!configuration.endpoint || !configuration.credentialReference || !configuration.workspaceReference)
            throw Object.assign(new Error('helpdesk provider references are incomplete'), { code: 'HELPDESK_CONFIGURATION' });
        return configuration;
    },
    /** Creates one content-minimized helpdesk ticket through injected sandbox ports. */
    send: async function (command, request, ports, configuration) {
        configuration = this.policy(configuration, command, request);
        if (!command || !command.tenant || !command.contactRequestCode || !command.correlationId)
            throw Object.assign(new Error('invalid helpdesk request'), { code: 'HELPDESK_REQUEST' });
        const timeoutMilliseconds = policyValues.integer(configuration.timeoutMilliseconds, ownerProvider.timeoutMilliseconds, 'timeoutMilliseconds');
        const credential = await ports.resolveCredential(configuration.credentialReference);
        if (!credential) throw Object.assign(new Error('helpdesk credential unavailable'), { code: 'HELPDESK_CREDENTIAL' });
        const result = await ports.send({ endpoint: configuration.endpoint, credential, workspaceReference: configuration.workspaceReference, businessReference: command.contactRequestCode, definitionCode: command.definitionCode, correlationId: command.correlationId, timeoutMilliseconds });
        if (!result || !result.reference) throw Object.assign(new Error('helpdesk reference missing'), { code: 'HELPDESK_RESPONSE' });
        return { provider: 'HELPDESK_SANDBOX', reference: result.reference, status: result.status || 'IN_PROGRESS', sandbox: true };
    },
    /** Reconciles a known external reference under the same sandbox admission as first use. */
    lookup: async function (command, request, ports, configuration) {
        configuration = this.policy(configuration, command, request);
        if (!command?.externalReference || !command.correlationId)
            throw Object.assign(new Error('invalid helpdesk lookup'), { code: 'HELPDESK_REQUEST' });
        const timeoutMilliseconds = policyValues.integer(configuration.timeoutMilliseconds, ownerProvider.timeoutMilliseconds, 'timeoutMilliseconds');
        const credential = await ports.resolveCredential(configuration.credentialReference);
        if (!credential) throw Object.assign(new Error('helpdesk credential unavailable'), { code: 'HELPDESK_CREDENTIAL' });
        const result = await ports.lookup({ endpoint: configuration.endpoint, credential, workspaceReference: configuration.workspaceReference, reference: command.externalReference, correlationId: command.correlationId, timeoutMilliseconds });
        if (typeof result?.status !== 'string' || !result.status.trim())
            throw Object.assign(new Error('helpdesk status missing'), { code: 'HELPDESK_RESPONSE' });
        return { provider: 'HELPDESK_SANDBOX', reference: command.externalReference, status: result.status, terminal: ['RESOLVED', 'CLOSED', 'FAILED'].includes(result.status), sandbox: true };
    },
};
