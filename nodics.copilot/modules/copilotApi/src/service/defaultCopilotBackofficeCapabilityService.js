/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';

/** @module copilotApi/service/DefaultCopilotBackofficeCapabilityService @description Publishes the module-owned Axis assistant capability without relying on project configuration as a parallel registry authority. @layer service @owner copilotApi @override Projects may override this service to customize presentation while preserving the assistant route contract. */
module.exports = {
    /** Registers the synchronous capability provider during service initialization. */
    init: function () {
        SERVICE.DefaultModuleRegistrationAgentService.registerBackofficeCapabilityProvider('copilotApi', this);
        return Promise.resolve(true);
    },
    /** Completes the standard Nodics service lifecycle. */
    postInit: function () { return Promise.resolve(true); },
    /** Returns the bounded BackOffice capability contributed by copilotApi. */
    getCapability: function () {
        return {
            enabled: CONFIG.get('copilot')?.api?.enabled === true, capabilityId: 'nodics-copilot', displayName: 'Nodics Copilot',
            category: 'platform', icon: 'assistant', contractVersion: 1, minimumClientContractVersion: 1,
            roles: ['ASSISTANT_PROVIDER'], requiredPermissions: [],
            navigation: [{
                id: 'copilot-workspace', label: 'Copilot overview', help: { summary: 'See what needs your attention and choose what to do next.', documentationRoute: '/docs/nodics-axis/assistant' }, route: '/copilot', icon: 'assistant', order: 40,
                group: { id: 'ai-copilot', label: 'AI & Copilot', order: 550 }, perspectives: ['operations'],
                contexts: ['environment', 'tenant', 'enterprise'], featureState: 'ACTIVE',
                requiredPermissions: ['copilot.assistant.read'],
                backendWorkspace: { renderer: 'axis.workspace.native', contractVersion: 1, workspaceCode: 'copilot.workspace', viewCode: 'overview', title: 'Copilot overview' }
            }, {
                id: 'assistant', label: 'Ask Copilot', help: { summary: 'Ask a question, check the sources in your answer, or continue a conversation.' }, route: '/assistant', icon: 'assistant', order: 50,
                group: { id: 'ai-copilot', label: 'AI & Copilot', order: 550 }, perspectives: ['operations'],
                contexts: ['environment', 'tenant', 'enterprise'], featureState: 'ACTIVE',
                requiredPermissions: ['copilot.assistant.use']
            }, {
                id: 'copilot-knowledge', label: 'Knowledge bases', help: { summary: 'Choose the business information Copilot can use and manage which knowledge bases are active.' }, route: '/copilot/knowledge', icon: 'assistant', order: 60,
                group: { id: 'ai-copilot', label: 'AI & Copilot', order: 550 }, perspectives: ['operations'],
                contexts: ['environment', 'tenant', 'enterprise'], featureState: 'ACTIVE',
                requiredPermissions: ['copilot.knowledge.internal.read'],
                backendWorkspace: { renderer: 'axis.workspace.native', contractVersion: 1, workspaceCode: 'copilot.knowledge', viewCode: 'sources', title: 'Knowledge bases' }
            }, {
                id: 'copilot-knowledge-support', label: 'Knowledge sources', route: '/copilot/knowledge/sources',
                icon: 'assistant', order: 61, parentId: 'copilot-knowledge',
                group: { id: 'ai-copilot', label: 'AI & Copilot', order: 550 }, perspectives: ['operations'],
                contexts: ['environment', 'tenant', 'enterprise'], featureState: 'ACTIVE',
                requiredPermissions: ['copilot.knowledge.internal.read'],
                help: { summary: 'Review and maintain information that was already connected to Copilot.' },
                backendWorkspace: { renderer: 'axis.workspace.native', contractVersion: 1, workspaceCode: 'copilot.knowledge', viewCode: 'support', title: 'Knowledge sources' }
            }, {
                id: 'copilot-activity', label: 'Conversation activity', help: { summary: 'Find previous conversations and review what Copilot did.' }, route: '/copilot/activity', icon: 'assistant', order: 70,
                group: { id: 'ai-copilot', label: 'AI & Copilot', order: 550 }, perspectives: ['operations'],
                contexts: ['environment', 'tenant', 'enterprise'], featureState: 'ACTIVE',
                requiredPermissions: ['copilot.activity.read'],
                backendWorkspace: { renderer: 'axis.workspace.native', contractVersion: 1, workspaceCode: 'copilot.activity', viewCode: 'conversations', title: 'Conversation activity' }
            }, {
                id: 'copilot-usage', label: 'Usage & budgets', help: { summary: 'See how much Copilot you have used and manage budgets you are responsible for.' }, route: '/copilot/usage', icon: 'assistant', order: 65,
                group: { id: 'ai-copilot', label: 'AI & Copilot', order: 550 }, perspectives: ['operations'],
                contexts: ['environment', 'tenant', 'enterprise'], featureState: 'ACTIVE',
                requiredPermissions: ['copilot.assistant.read'],
                backendWorkspace: { renderer: 'axis.workspace.native', contractVersion: 1, workspaceCode: 'copilot.usage', viewCode: 'overview', title: 'Usage & budgets' }
            }, JSON.parse(JSON.stringify(require('../../data/backoffice/administration.json')))]
        };
    }
};
