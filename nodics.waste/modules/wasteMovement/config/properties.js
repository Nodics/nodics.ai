/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module wasteMovement/config/properties @description Provides Waste Movement schema policy defaults. @layer config @owner wasteMovement @override Partner modules may tune movement policy or provider bridges.
 * @property {Object} dataResetProvider Lists wasteMovement resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} schemaPolicies Supplies named wasteMovement policy fragments that nDatabase merges before schema inheritance.
 */
module.exports = {
    // Inert inventory; an allowed local server must explicitly select this capability.
    dataResetProvider: {
        "contributions": {
            "wasteMovement": {
                "serviceNames": {
                    "DefaultWasteBatchService": true,
                    "DefaultWasteMovementService": true
                }
            }
        }
    },
 schemaPolicies: { wasteMovement: { operational: { accessGroups: { adminGroup: 10, serviceAccountUserGroup: 10, employeeUserGroup: 10 } } } } };
