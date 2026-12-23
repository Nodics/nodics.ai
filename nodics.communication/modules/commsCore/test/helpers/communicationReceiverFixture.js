/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";
/**
 * @module commsCore/test/helpers/communicationReceiverFixture
 * @description Supplies isolated owner decisions for Communication unit tests without configuration grants.
 * @owner commsCore
 * @layer test
 * @override Supply only the selected intent or verification senders for the scenario.
 */
const assert = require("node:assert/strict");

module.exports = {
  /** Pin each proof to the original request, receiver, operation and tenant. */
  receiver: function (decisions) {
    const proofs = new WeakMap();
    return {
      /** Supply a detached snapshot, including the empty state for an unselected operation. */
      open: async function (request, moduleName, scope) {
        assert.equal(moduleName, "commsSchema");
        assert.ok(["intentSources", "verificationSources"].includes(scope));
        const proof = { entries: structuredClone(decisions[scope] ?? []) };
        proofs.set(proof, { request, scope, tenant: request.tenant });
        return proof;
      },
      /** A changed decision cannot authorize the rest of an in-flight operation. */
      assertCurrent: async function (proof, request, moduleName, scope) {
        const saved = proofs.get(proof);
        assert.equal(request, saved.request);
        assert.equal(request.tenant, saved.tenant);
        assert.equal(moduleName, "commsSchema");
        assert.equal(scope, saved.scope);
        assert.deepEqual(proof.entries, decisions[scope] ?? []);
        return true;
      },
    };
  },
};
