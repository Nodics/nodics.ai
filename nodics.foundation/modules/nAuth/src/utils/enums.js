/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nAuth/src/utils/enums.js
 * @description Declares the native human administrator claim used in reviewed owner operations.
 * @layer config
 * @owner auth
 * @override Additional enum contributions cannot change the wire identity accepted by an existing signed approval.
 */
module.exports = {
    /** The native runtime login verified by Profile for an internal service token. */
    NativeRuntimePrincipal: Object.freeze({ definition: Object.freeze(['apiAdmin']) }),
    /** Receiver changes require this specific appointment in addition to the administrator claim. */
    NativeRuntimeConfigurationAdministratorGroup: Object.freeze({ definition: Object.freeze(['runtimeConfigAdminUserGroup']) }),
    /** These native identity classes cannot cross the customer and employee boundary. */
    NativeEmployeeGroup: Object.freeze({ definition: Object.freeze(['employeeUserGroup']) }),
    NativeCustomerGroup: Object.freeze({ definition: Object.freeze(['customerUserGroup']) }),
    NativePlatformAdministratorGroup: Object.freeze({ definition: Object.freeze(['platformAdministratorUserGroup']) }),
    /** Exact native group claim, including its verified active parent membership where that operation allows inheritance. */
    NativeHumanAdministratorGroup: Object.freeze({ definition: Object.freeze(['adminGroup']) }),
};
