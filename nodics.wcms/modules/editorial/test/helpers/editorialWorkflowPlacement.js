/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module editorial/test/helpers/editorialWorkflowPlacement
 * @description Selects the native receipt facades or the HTTP peer for Editorial owner unit fixtures.
 * @layer test @owner editorial
 * @override Place a project-specific fixture in the project test tree and import it from the tests that require it.
 */
const facade = require('../../../../../nodics.process/modules/workflow/src/facade/defaultProcessOperationsFacade');
const instanceReceipts = require('../../../../../nodics.process/modules/workflow/src/service/operation/defaultProcessInstanceCommandReceiptService');
const taskReceipts = require('../../../../../nodics.process/modules/workflow/src/service/operation/defaultProcessTaskCommandReceiptService');

module.exports = function selectWorkflow(local) {
    global.NODICS = { ...global.NODICS, isModuleActive: name => name === 'workflow' && local };
    if (local) {
        // These domain tests isolate the admitted path. editorialScheduleRouteContract runs the native guards.
        global.FACADE = { ...global.FACADE, DefaultProcessOperationsFacade: facade };
        Object.assign(global.SERVICE, {
            DefaultProcessCommandCapabilityService: { routeAuthorization: async () => 'AUTHORIZED' },
            DefaultProcessInstanceCommandReceiptService: instanceReceipts,
            DefaultProcessTaskCommandReceiptService: taskReceipts
        });
    }
};
