/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module loyaltyWallet/data/core-v001/records/workspace/loyaltyParticipationCmsRendererData
 * @description Governed presentation only, never wallet, policy or authority data.
 * @owner loyaltyWallet
 * @layer data
 * @override Extend the Loyalty participation workspace presentation dataset through its owner’s Core release and keep its WCMS_STAGED destination.
 */
module.exports = {
  "record0": {
    "functionalModule": "nodics.loyalty",
    "active": true,
    "code": "loyaltyParticipationCopyType",
    "renderer": "axis.component.message",
    "contractVersion": 1,
    "channels": [
      "web",
      "mobile-webview"
    ],
    "deprecated": false
  }
};
