/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module digitalCore/data/bundleRuntimePermissions @description Owns the service permission used by Product Staged to read retained Digital bundle publication proof. @owner digitalCore @layer data
 * @override Select a separately reviewed digitalCore release to change the authored values while preserving previous installation receipts.
 */
module.exports = { digitalBundlePublishPermission: {
  code: "commerce.digital.bundle.publish",
  name: "commerce.digital.bundle.publish",
  active: true,
  ownerModule: "digitalCore",
} };
