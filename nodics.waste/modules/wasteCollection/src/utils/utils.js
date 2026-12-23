/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module wasteCollection/src/utils/utils
 * @description Build the Profile requests used by collection centre cards.
 * @layer module
 * @owner wasteCollection
 * @override A later active module can contribute utility functions at the same registry path.
 */
const { serviceClient } = require("../../../../../nodics.foundation/modules/nService/src/utils/utils");

module.exports = {
    /** Centre cards read an address and the owning Enterprise through different projections. */
    centreAddress: serviceClient(() => require("../../../../../nodics.platform/modules/profile/src/utils/utils").profileReferenceOperation('address')),
    /** Select only the Enterprise projection for centre ownership. */
    centreEnterprise: serviceClient(() => require("../../../../../nodics.platform/modules/profile/src/utils/utils").profileReferenceOperation('enterprise')),
};
