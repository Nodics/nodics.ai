/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
'use strict';

/**
 * @module digitalCore/test/runtimeReceiverApprovalFixture
 * @description Supplies owner decision snapshots to isolated operation fixtures.
 * @layer test
 * @owner digitalCore
 * @override Place a project-specific fixture in the project test tree and import it from the tests that require it.
 */
module.exports = {
    /** Simulate unchanged owner choices for isolated receivers without a database. */
    selectionDecision: async function (...args) {
        const proof = await this.open(...args);
        return { entries: proof.entries, current: {}, verify: async () => {
            if (!await this.assertCurrent(proof)) throw new CLASSES.NodicsError("ERR_DIGITAL_MERCHANT_INVALID");
        } };
    },
    /**
     * Supplies a detached owner snapshot for an isolated Digital owner test.
     * @param {Object} request Original fixture request.
     * @param {string} _owner Owner name supplied by the caller.
     * @param {string} scope Receiver scope to select from the owner decisions.
     * @returns {Promise<Object>} Detached owner entries for this fixture scope.
     */
    open: async function (request, _owner, scope) {
        return { entries: structuredClone(this.decisions?.[scope] ?? []) };
    },
    /**
     * Simulates acknowledged current approval for tests that isolate the receiver store.
     * @returns {Promise<boolean>} Fixed fixture acknowledgement.
     */
    assertCurrent: async function () { return true; },
};
