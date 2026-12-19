/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
/**
 * @module wasteCore/service/defaultWasteOpeningAssetContributionService
 * @description Binds the reviewed opening asset release to the owning generated schema.
 * @layer service
 * @owner wasteCore
 * @override Keep the installer identity and fixed scope when extending the release operation.
 */
const opening = Object.freeze({
  owner: "wasteCore",
  installer: "WASTE_OPENING_ASSETS",
  schemas: Object.freeze(["wasteAssetOwnershipEvent", "wasteAsset"]),
  dependencies: Object.freeze(["wasteSubmission", "wasteVerification", "wasteImpact"]),
});

module.exports = {
  /** Checks selection before nImport allocates a durable run. Execution still verifies the private claim. */
  confirmSelection: async function (request, confirmed) {
    const owner = this.getOpeningSampleService();
    if (!confirmed) owner.rejectSample("Confirm the exact opening sample contents through import");
    await owner.plan(request, opening);
  },
  /**
   * Runs the read-only preflight for this installer's selected release.
   * @param {Object} request Original scoped nImport request and exact release descriptor.
   * @returns {Promise<Object>} The qualified opening-sample preflight plan.
   */
  preflightContribution: async function (request) {
    return this.getOpeningSampleService().preflight(request, opening);
  },

  /**
   * Installs the admitted release through the effective shared owner.
   * @param {Object} request Original scoped nImport request and exact release descriptor.
   * @returns {Promise<Object>} Count of exact installed or already-current rows.
   */
  installContribution: async function (request) {
    return this.getOpeningSampleService().install(request, opening);
  },

  /**
   * Resolves the loaded shared Waste owner for this installer.
   * @returns {Object} The mergeable opening-sample service.
   * @throws {CLASSES.NodicsError} When the required Waste Core owner is unavailable.
   */
  getOpeningSampleService: function () {
    const service = SERVICE.DefaultWasteOpeningSampleContributionService;
    if (!service) {
      throw new CLASSES.NodicsError("ERR_WASTE_00006", "Waste Core opening-sample service is unavailable");
    }
    return service;
  },
};
