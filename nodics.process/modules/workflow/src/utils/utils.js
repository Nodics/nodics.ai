/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nodics.process/modules/workflow/src/utils/utils
 * @description Shares Workflow's secured request descriptors between active callers and startup discovery.
 * @layer module
 * @owner workflow
 * @override Later active modules may add schema utility functions without changing process schema contracts.
 */
module.exports = {
    /** Resolve the exact CMS decision endpoint used by the local Process bridge. */
    cmsDecisionRequest: function () {
        const route = require("../../../../../nodics.wcms/modules/cms/src/router/routers").cms.cmsPublicationProcess.applyDecision;
        if (route.method !== 'POST' || route.operation !== 'applyDecision' ||
            route.controller !== 'DefaultCmsPublicationProcessController') throw new Error('Invalid CMS decision route');
        return { moduleName: 'cms', apiName: route.key, methodName: route.method };
    },

    /** A claim consumes an existing execution and never starts a new instance. */
    workflowActionClaim: function () {
        const route = require('../router/routers').workflow.processOperations.claimRemoteAction;
        if (route.method !== 'POST' || route.operation !== 'claimRemoteAction') throw new Error('Invalid Workflow claim route');
        return { moduleName: 'workflow', apiName: route.key, methodName: route.method };
    },

    /** A separate review retirement is eligible only when both ends have selected it. */
    workflowReviewRetirement: function () {
        const route = require('../router/routers').workflow.ownedRuntime.retireOwnedReview;
        if (route.method !== 'POST' || route.operation !== 'retireOwnedReview') throw new Error('Invalid Workflow retirement route');
        return { moduleName: 'workflow', apiName: route.key, methodName: route.method };
    },

    /** A separate owner-authorized start requires the receiver's configured start permission. */
    workflowInstanceStart: function () {
        const route = require('../router/routers').workflow.ownedRuntime.startOwnedInstance;
        if (route.method !== 'POST' || route.operation !== 'startOwnedInstance') throw new Error('Invalid Workflow start route');
        return { moduleName: 'workflow', apiName: route.key, methodName: route.method };
    }
};
