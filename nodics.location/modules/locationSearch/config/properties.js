/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module locationSearch/config/properties
 * @description Defines generated configurable defaults for locationSearch.
 * @layer config
 * @owner locationSearch
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} dataResetProvider Lists locationSearch resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} schemaPolicies Supplies named locationSearch policy fragments that nDatabase merges before schema inheritance.
 */
module.exports = {
    // Inert inventory; an allowed local server must explicitly select this capability.
    dataResetProvider: {
        "contributions": {
            "locationSearch": {
                "serviceNames": {
                    "DefaultLocationSearchProjectionService": true
                }
            }
        }
    },

    schemaPolicies: { locationSearch: { operational: { accessGroups: { adminGroup: 10, serviceAccountUserGroup: 10, employeeUserGroup: 10 } } } }
};
