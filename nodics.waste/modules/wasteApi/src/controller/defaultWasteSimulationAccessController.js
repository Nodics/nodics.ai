/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
/**
 * @module wasteApi/controller/DefaultWasteSimulationAccessController
 * @description Reads and changes one signed administrator decision with verified owner readback.
 * @layer controller
 * @owner wasteApi
 * @override Preserve the original actor, owner service and both HTTP completion paths.
 */
module.exports = {
    /** Inspect the exact owner decision before allowing a change. */
    inspect: function (request, callback) { return this.respond(request, false, callback); },
    /** Change the observed revision under the same administrator. */
    change: function (request, callback) { return this.respond(request, true, callback); },
    /** Complete once for callback dispatch or direct promise callers. */
    respond: function (request, change, callback) {
        const result = Promise.resolve().then(() => {
            const { kind } = request.httpRequest.params;
            if (kind === 'carbon') return SERVICE.DefaultWasteCarbonHoldingService.manageSimulation(request, change);
            if (kind === 'material') return SERVICE.DefaultWasteMaterialValueAssessmentService.manageSimulation(request, change);
            SERVICE.DefaultRuntimeReceiverApprovalService.fail();
        }).then(data => ({ data }));
        return callback ? result.then(value => callback(null, value), callback) : result;
    },
};
