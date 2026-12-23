/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
const { isDeepStrictEqual: equal } = require('node:util');

/**
 * @module wasteCore/service/defaultWasteSimulationAccessService
 * @description Manages receiver-local simulation and synthetic evidence use independently with owner qualification checks.
 * @owner wasteCore
 * @layer service
 * @override Preserve historical denials, receiver placement, owner qualification and revision checks.
 */
module.exports = {
    /** Resolve a unique eligible root on first use. Retain exact selections and allow withdrawal after retirement. */
    manage: async function (request, change, moduleName, owner, providerName) {
        const auth = SERVICE.DefaultRuntimeReceiverApprovalService;
        const operation = request.httpRequest.params.operation;
        const scope = operation === 'simulate' ? 'mockEvidenceProvider' : operation === 'consume' ? 'syntheticEvidence' : null;
        if (!scope) auth.fail();
        const view = await auth.manageSelection(request, change, moduleName, scope, 'wasteInternal', 'waste.review.approve',
            async actor => {
                const decision = await auth.selectionDecision(request, moduleName, scope, {});
                const { current, entries } = decision;
                const previous = entries[0]?.qualificationRef?.code;
                if (entries.length && (entries.length !== 1 || !previous ||
                    !equal(entries[0], owner.simulationIdentity(previous)))) auth.fail();
                const provider = SERVICE[providerName];
                const check = () => {
                    if (CONFIG.get('environment')?.class !== 'LOCAL' ||
                        CONFIG.get('runtimeRole')?.publication !== 'OPERATIONAL' ||
                        !SERVICE.DefaultModuleService.isLocalModuleActive(moduleName) ||
                        SERVICE[providerName] !== provider) auth.fail();
                };
                check();
                const enabled = current.revision ? current.enabled : Boolean(previous);
                // An inactive choice can be replaced only by reviewing the newly discovered unique root.
                // Withdrawal remains possible even if the retired provider or its data is gone.
                const withdrawing = change && request.httpRequest.body?.enabled === false;
                const resolve = async () => (await provider.activeQualification(request)).code;
                const selection = enabled || withdrawing ? current.selection ?? previous : await resolve();
                if (!auth.validSelection(moduleName, scope, selection)) auth.fail();
                return { current, selection, enabled, enterpriseCode: actor.entCode, accepts: value => value === selection,
                    verify: async () => {
                        check();
                        if (!enabled && !withdrawing && selection !== await resolve()) auth.fail();
                        await decision.verify();
                        check();
                    } };
            });
        if (view.canChange) return view;
        const { enterpriseCode, enabled, selection } = view;
        return { enterpriseCode, enabled, selection, canChange: false };
    },
};
