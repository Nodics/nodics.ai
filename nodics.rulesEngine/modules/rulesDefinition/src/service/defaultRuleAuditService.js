/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const { confirmedRuleWrite } = require('../utils/utils');

/**
 * @module rulesDefinition/src/service/defaultRuleAuditService
 * @description Persists bounded append-only Rules lifecycle/governance evidence through the generated audit service.
 * @layer service
 * @owner rulesDefinition
 * @override A later active module can extend DefaultRuleAuditService through the service loader using the same artifact name.
 */
module.exports = {
    /** Implements actor as an overrideable service operation. */
    actor: function (request) {
        let auth = request && request.authData || {};
        return auth.loginId || auth.code || auth.userId || auth.serviceId;
    },

    /** Implements serviceRequest as an overrideable service operation. */
    serviceRequest: function (request, additions) {
        return Object.assign({
            tenant: request && request.tenant,
            authData: request && request.authData,
            options: { recursive: false }
        }, additions || {});
    },

    /** Implements record as an overrideable service operation. */
    record: async function (request, event) {
        event = event || {};
        let model = {
            ruleSetCode: event.ruleSetCode,
            bandSetCode: event.bandSetCode,
            version: event.version,
            draftRevision: event.draftRevision,
            eventType: event.eventType,
            outcome: event.outcome || 'SUCCESS',
            actor: event.actor || this.actor(request),
            correlationId: event.correlationId || request && (request.correlationId || request.requestId),
            reason: event.reason,
            metadata: event.metadata || {},
            createdAt: new Date()
        };
        Object.keys(model).forEach(key => model[key] === undefined && delete model[key]);
        if (!model.eventType) throw new Error('Rules audit event type is required');
        const response = await SERVICE.DefaultRuleAuditEventService?.save?.(
            this.serviceRequest(request, { model })
        );
        const saved = confirmedRuleWrite(response, 'SUC_SAVE_00000');
        if (!saved || (saved.tenant !== undefined && saved.tenant !== request?.tenant) ||
            ['ruleSetCode', 'bandSetCode', 'version', 'draftRevision', 'eventType', 'outcome', 'actor',
                'correlationId'].some(key => saved[key] !== model[key]))
            throw new Error('Rules audit persistence could not be confirmed');
        return saved;
    }
};
