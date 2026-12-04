/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module wasteImpact/data/init-v001/records/identity/wasteImpactCarbonEvidencePermissionData
 * @description Explicit forward permission contribution for persisted impact provenance reads.
 * @owner wasteImpact
 * @layer data
 * @override Extend the wasteImpact capability permissions dataset through its owner’s Init release and keep its PLATFORM destination.
 */
module.exports = {
    record0: { code: 'waste.impact.evidence.read', name: 'waste.impact.evidence.read', active: true, ownerModule: 'wasteImpact' }
};
