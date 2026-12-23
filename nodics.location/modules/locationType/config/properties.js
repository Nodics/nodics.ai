/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module locationType/config/properties
 * @description Defines generated configurable defaults for locationType.
 * @layer config
 * @owner locationType
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} dataResetProvider Lists locationType resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} schemaPolicies Supplies named locationType policy fragments that nDatabase merges before schema inheritance.
 * @property {Object} backofficeApplicationInitialization Identifies locationType releases used by guided preparation before application activation.
 */
module.exports = {
    // Inert inventory; an allowed local server must explicitly select this capability.
    dataResetProvider: {
        "contributions": {
            "locationType": {
                "serviceNames": {
                    "DefaultLocationCapabilityService": true,
                    "DefaultLocationCategoryService": true,
                    "DefaultLocationTypeService": true
                }
            }
        }
    },

    schemaPolicies: { locationType: { operational: { accessGroups: { adminGroup: 10, serviceAccountUserGroup: 10, employeeUserGroup: 10 } } } },
    backofficeApplicationInitialization: {
      preparationReleases: {
        locationType: {
          "locationType:collection-categories": {
            "kind": "Collection location categories",
            "required": true,
            "trigger": "USER"
          }
        },
      },
    },
};
