/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module checkoutCore/data/core-v001/records/workspace/checkoutEnterpriseSpendCmsRendererData
 * @description CMS copy for the employee purchase-limit control; never policy selections or access authority.
 * @owner checkoutCore
 * @layer data
 * @override Extend the Employee purchase-limit presentation dataset through its owner’s Core release and keep its WCMS_STAGED destination.
 */
module.exports = {
  "record0": {
    "functionalModule": "nodics.commerce",
    "active": true,
    "code": "checkoutEnterpriseSpendCopyType",
    "renderer": "axis.component.message",
    "contractVersion": 1,
    "channels": [
      "web",
      "mobile-webview"
    ],
    "deprecated": false
  }
};
