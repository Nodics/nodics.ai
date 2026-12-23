/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
/**
 * @module eWaste/test/helpers/receiverApproval
 * @description Installs the real nAuth approval reader against a fixture collection for the selected Waste receiver.
 * @layer test
 * @owner eWaste
 * @override Supply isolated caller, receiver and persistence doubles in a project-owned test.
 */
"use strict";

const authority = require("../../../../../../../nodics.foundation/modules/nAuth/src/service/identity/defaultRuntimeReceiverApprovalService");
const rawSchema = require("../../src/schemas/schemas").eWaste;

/** Wires the real nAuth admission reader to one isolated eWaste approval collection. */
module.exports = function receiverApproval() {
  const get = CONFIG.get.bind(CONFIG);
  CONFIG.get = (key, ...args) => key === "runtimeRole" ? { code: "WASTE", publication: "OPERATIONAL" } : get(key, ...args);
  NODICS.getEnvironmentName = () => "fixture";
  NODICS.getServerName = () => "waste";
  NODICS.getModule = name => name === "eWaste" ? { rawSchema } : undefined;
  SERVICE.DefaultModuleService = {
    ...SERVICE.DefaultModuleService,
    isLocalModuleActive: name => name === "eWaste",
  };
  SERVICE.DefaultIdentityGovernanceService ||= { getSystemAuthData: () => ({ isSystem: true }) };
  SERVICE.DefaultRuntimeReceiverApprovalService = authority;
  const store = {
    row: undefined,
    rows: new Map(),
    /** Supply one exact retained owner snapshot through the same private lookup used by nAuth. */
    approve: function (tenant, scopeCode, entries) {
      const { code, receiver } = authority.scope(tenant, "eWaste", scopeCode);
      const row = { code, receiver, tenant, scopeCode, entries, digest: authority.digest(entries),
        status: "APPROVED", active: true, adoptedBy: "operator",
        adoptionSource: { moduleName: "fixture", releaseCode: "fixture:approval", version: "0.0.0", checksum: "a".repeat(64) } };
      this.rows.set(code, row);
      return row;
    },
    /** Returns one cloned approval only after the real receiver read guard admits the original request. */
    get: async function (request) {
      authority.guardRead(request);
      const row = this.rows.get(request.query.code) ?? (this.row?.code === request.query.code ? this.row : undefined);
      const result = row ? [structuredClone(row)] : [];
      return { code: "SUC_FIND_00000", count: result.length, result };
    },
  };
  SERVICE.DefaultEWasteDelegationControlService = { get: async request => {
    authority.guardRead(request);
    return { code: "SUC_FIND_00000", count: 0, result: [] };
  } };
  SERVICE.DefaultEWasteRuntimeReceiverApprovalService = store;
  return store;
};
