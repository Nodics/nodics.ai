/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

/**
 * @module nodics.platform/config/properties
 * @description Contributes the Profile enterprise-role data release to BackOffice activation of the Platform module group.
 * @layer config
 * @owner nodics.platform
 * @override A customer module can extend the keyed activation release list. Profile retains ownership of the enterpriseRoles release.
 * @property {Object} backofficeFunctionalModuleActivationData Lists data prerequisites for activating a functional module through BackOffice.
 */
module.exports = {
  backofficeFunctionalModuleActivationData: {
    modules: {
      "nodics.platform": {
        dataPackages: {
          $config: "keyed",
          key: "code",
          entries: [
            { code: "profile:enterpriseRoles", required: true, trigger: "ACTIVATION", targetModule: "profile" },
          ],
        },
      },
    },
  },
};
