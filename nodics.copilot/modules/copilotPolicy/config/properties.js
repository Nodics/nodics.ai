/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module copilotPolicy/config/properties
 * @description Defines generated configurable defaults for copilotPolicy.
 * @layer config
 * @owner copilotPolicy
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} copilot Defines which assistant operations may run in the current context.
 */
module.exports = {
    copilot: { policy: {
        administration: { delegations: [], presentation: require('../data/backoffice/administrationPresentation.json').presentation },
        confirmationTtlMs: 300000,
        channels: ['PUBLIC', 'CUSTOMER', 'EMPLOYEE', 'SYSTEM'],
        permissions: {
            internalKnowledge: 'copilot.knowledge.internal.read',
            restrictedKnowledge: 'copilot.knowledge.restricted.read',
            customerKnowledge: 'copilot.knowledge.customer.read'
        }
    } }
};
