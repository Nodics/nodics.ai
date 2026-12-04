/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/**
 * @module digitalCore/data/init-v001/records/identity/digitalCoreParticipantReadRoleData
 * @description Defines an Enterprise-scoped reader role; installation assigns nobody.
 * @owner digitalCore
 * @layer data
 * @override A separately reviewed owner release can supply replacement records for this selection and its original destination.
 */
module.exports = {
  COMMERCE_OWN_ENTITLEMENT_READER: {
    code: "COMMERCE_OWN_ENTITLEMENT_READER",
    name: "Enterprise own entitlement reader",
    label: "Enterprise own entitlement reader",
    description:
      "Reads only the currently authorized Enterprise owner's evidence; no mutation or provisioning authority.",
    active: true,
    groupCodes: ["commerceOwnEntitlementReaderUserGroup"],
    scopeType: "ENTERPRISE",
    delegable: true,
    assignmentPermissions: [],
    ownerModule: "digitalCore",
  },
};
