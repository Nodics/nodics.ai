/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module digitalCore/data/init-v001/records/identity/digitalBundleParticipantPermissionData
 * @description Owns the customer permission used to compose, gift and publish self-owned Digital bundles.
 * @owner digitalCore
 * @layer data
 * @override A separately reviewed owner release can supply replacement records for this selection and its original destination.
 */
module.exports = {
  digitalBundleManagePermission: {
    code: "commerce.digital.bundle.manage",
    name: "commerce.digital.bundle.manage",
    active: true,
    ownerModule: "digitalCore",
  },
};
