/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module profile/data/runtimeEvidencePermission @description Defines bounded Profile runtime permissions without assigning them to a principal or group. @owner profile @layer data
 * @override Select a separately reviewed profile release to change the authored values while preserving previous installation receipts.
 */
module.exports = {
  record0: { code: "profile.customer.reference.read", name: "profile.customer.reference.read", active: true, ownerModule: "profile" },
  record1: { code: "profile.tenant.namespace.bind", name: "profile.tenant.namespace.bind", active: true, ownerModule: "profile" },
};
