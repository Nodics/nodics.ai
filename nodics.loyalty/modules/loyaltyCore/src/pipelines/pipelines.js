/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module loyaltyCore/pipelines/pipelines
 * @description Checks registered Loyalty lifecycle inputs after imported record policies and before effects.
 * @layer pipeline
 * @owner loyaltyCore
 * @override Preserve owner source identity, exact replay and all receiver authorization gates.
 */
module.exports = {
    processModelImportPipeline: { nodes: {
        populateSearchDependancies: { success: 'reconcileLoyaltySample' },
        reconcileLoyaltySample: {
            type: 'function', handler: 'DefaultLoyaltyLifecycleImportService.reconcile', success: 'insertModel',
        },
    } },
};
