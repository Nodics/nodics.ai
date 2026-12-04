/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module loyaltyProgram/data/administrationPermission @description Capability vocabulary only; no role assignment or eligibility activation. @owner loyaltyProgram @layer data
 * @override Select a separately reviewed loyaltyProgram release to change the authored values while preserving previous installation receipts.
 */
module.exports = {
  partnerEligibility: { code: "loyalty.program.partnerEligibility.manage", name: "Administer Program partner conversion eligibility",
    ownerModule: "loyaltyProgram", active: true },
};
