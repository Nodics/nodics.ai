/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module copilotKnowledge/service/defaultCopilotKnowledgeAccessBackofficeCapabilityService
 * @description Register the active owner's signed administration workspace.
 * @owner copilotKnowledge
 * @layer service
 * @override Retain the deployment selector and the owner's permission.
 */
module.exports = {
    /** Register with the existing BackOffice discovery service. */
    init: function () {
        SERVICE.DefaultModuleRegistrationAgentService.registerBackofficeCapabilityProvider('copilotKnowledge', this);
        return Promise.resolve(true);
    },
    /** Publish only active, explicitly exposed owner controls. */
    getCapability: function () {
        const navigation = SERVICE.DefaultRuntimeDelegationService.navigation('copilotKnowledge');
        return SERVICE.DefaultBackofficeCapabilityDefinitionService.capability({
            enabled: navigation.length > 0, capabilityId: 'copilotKnowledge-access', displayName: 'Knowledge access',
            category: 'operations', icon: 'settings', navigation,
        });
    },
};
