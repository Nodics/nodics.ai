/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module wasteCompliance/config/properties @description Provides Waste Compliance schema policy defaults. @layer config @owner wasteCompliance @override Partner modules may add jurisdiction-specific profiles.
 * @property {Object} dataResetProvider Lists wasteCompliance resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} schemaPolicies Supplies named wasteCompliance policy fragments that nDatabase merges before schema inheritance.
 */
module.exports = {
    // Inert inventory; an allowed local server must explicitly select this capability.
    dataResetProvider: {
        "contributions": {
            "wasteCompliance": {
                "serviceNames": {
                    "DefaultWasteComplianceEvidenceService": true,
                    "DefaultWasteComplianceProfileService": true
                }
            }
        }
    },
 schemaPolicies: { wasteCompliance: { operational: { accessGroups: { adminGroup: 10, serviceAccountUserGroup: 10, employeeUserGroup: 10 } } } } };
