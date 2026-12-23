/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module copilotProvider/config/properties @description Defines provider-neutral activation, adapter selection, profiles, request bounds and accounting policy. @layer config @owner copilotProvider @override Later layers may activate and switch adapters without changing source.
 * @property {Object} data Maps release types to their owner installation handlers.
 * @property {Object} copilot Controls provider availability, health reporting and the provider contract.
 */
module.exports = {
    data: {
        dataReleases: {
            installers: { COPILOT_BUDGET_BOOTSTRAP: 'DefaultCopilotRecurringBudgetService' },
        },
    },
    copilot: {
        providers: {
            // Direct consumers opt in explicitly. Employee inference can inherit
            // its own API admission when no separate provider policy is declared.
            enabled: null,
            healthPresentation: require('../data/backoffice/providerPresentation.json').healthPresentation,
            contractVersion: 1,
            default: {
                profile: 'conversation',
                maximumRequestBytes: 262144,
                maximumMessages: 64,
            },
            profiles: {
                conversation: {
                    temperature: 0.2,
                    topP: 0.9,
                    maximumOutputTokens: 2048,
                    structuredOutput: false,
                },
                structuredTool: {
                    temperature: 0,
                    topP: 0.9,
                    maximumOutputTokens: 2048,
                    structuredOutput: true,
                },
                evaluation: {
                    temperature: 0,
                    topP: 1,
                    maximumOutputTokens: 1024,
                    structuredOutput: true,
                },
            },
            adapters: {},
            accounting: {
                historyPeriods: 12,
                period: 'MONTH',
                timezone: 'UTC',
                warningPercentages: [80, 95],
                maximumEntries: 5000,
                maximumAttempts: 8,
                reconciliation: { enabled: false },
                budgetPresentation: require('../data/backoffice/providerPresentation.json').budgetPresentation,
                presentation: require('../data/backoffice/providerPresentation.json').presentation,
            },
        },
    },
};
