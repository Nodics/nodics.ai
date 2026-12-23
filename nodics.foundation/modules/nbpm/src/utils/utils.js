/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');

/**
 * @module nodics.foundation/modules/nbpm/src/utils/utils
 * @description Projects the reported carrier state onto an existing workflow item.
 * @layer module
 * @owner bpm
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    /** Copies a carrier update while preserving item-owned workflow fields and omitted carrier values. */
    applyWorkflowCarrierState: function (model, carrier, includeActions = true) {
        const state = {
            carrierCode: carrier.code,
            activeHead: carrier.activeHead,
            activeAction: carrier.activeAction,
            state: carrier.state,
            heads: carrier.heads
        };
        if (includeActions) state.actions = carrier.actions;

        // The carrier sends complete lists. A positional merge would retain removed entries.
        return _.mergeWith(model, { workflow: state }, function (previous, value, key, target, source) {
            if (source === state && (key === 'heads' || key === 'actions') && Array.isArray(value)) {
                return _.cloneDeep(value);
            }
        });
    },

    /** Accepts a completed generated bulk save and preserves its item failures on a refusal. */
    requireWorkflowSaveSuccess: function (result) {
        const errors = result && result.errors;
        if (result && result.success === true && (!result.code || result.code === 'SUC_SAVE_00000') &&
            (errors === undefined || (Array.isArray(errors) && errors.length === 0))) {
            return result;
        }
        const error = new CLASSES.WorkflowError('Workflow items were not all saved');
        if (Array.isArray(errors)) errors.forEach(failure => error.add(failure));
        throw error;
    }
};
