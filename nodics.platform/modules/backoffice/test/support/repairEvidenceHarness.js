/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics - Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
const evidenceDefinition = require("../../src/service/operations/defaultBackofficeRepairEvidenceService");
const clone = value => structuredClone(value);
/**
 * @module backoffice/test/support/repairEvidenceHarness
 * @description Supplies isolated generated-service and transaction doubles that retain receipts across owner recreation.
 * @layer test
 * @owner backoffice
 * @override Place a project-specific fixture in the project test tree and import it from the tests that require it.
 */
module.exports = function repairEvidenceHarness() {
  const state = { receipt: new Map(), lock: new Map(), commits: 0, failAcknowledgement: false };
  let queue = Promise.resolve();
  const matches = (row, query) => Object.entries(query).every(([key, value]) => row[key] === value);
  const store = kind => ({
    async get(request) {
      const map = request.transactionContext?.[kind] || state[kind];
      const result = [...map.values()].filter(row => matches(row, request.query)).map(clone);
      return { code: "SUC_FIND_00000", count: result.length, result };
    },
    async save(request) {
      const map = request.transactionContext?.[kind] || state[kind];
      if (map.has(request.model.code)) throw new Error("duplicate");
      const value = clone({ ...request.model, revision: 1 });
      request.model._id = "generated-metadata";
      map.set(value.code, value);
      return { code: "SUC_SAVE_00000", result: clone(value) };
    },
    async update(request) {
      const map = request.transactionContext?.[kind] || state[kind];
      const row = map.get(request.query.code);
      if (!row || !matches(row, request.query)) return { code: "SUC_UPD_00000", result: { acknowledged: true, matchedCount: 0, modifiedCount: 0 } };
      map.set(row.code, clone({ ...row, ...request.model, revision: row.revision + 1 }));
      return { code: "SUC_UPD_00000", result: { matchedCount: 1, modifiedCount: 1 } };
    }
  });
  const services = {
    DefaultBackofficeRepairReceiptService: store("receipt"),
    DefaultBackofficeRepairTargetService: store("lock"),
    DefaultInfraService: { getValidatedBuildIdentity: () => ({ project: "project", environment: "local", server: "platform", inputDigest: "a".repeat(64) }) },
    DefaultIdentityGovernanceService: { getSystemAuthData: () => ({ isSystem: true }) },
    DefaultDatabaseTransactionService: {
      capabilities: () => ({ multiRecordAtomic: true, contextPropagation: true }),
      execute(binding, work) {
        const current = queue.then(async () => {
          const tx = { receipt: clone(state.receipt), lock: clone(state.lock) };
          const result = await work(tx);
          state.receipt = tx.receipt; state.lock = tx.lock; state.commits++;
          if (state.failAcknowledgement) { state.failAcknowledgement = false; throw new Error("lost acknowledgement"); }
          return result;
        });
        queue = current.catch(() => {});
        return current;
      }
    },
    DefaultBackofficeRepairEvidenceService: Object.assign({}, evidenceDefinition)
  };
  return { state, services, restart: () => { services.DefaultBackofficeRepairEvidenceService = Object.assign({}, evidenceDefinition); return services.DefaultBackofficeRepairEvidenceService; } };
};
