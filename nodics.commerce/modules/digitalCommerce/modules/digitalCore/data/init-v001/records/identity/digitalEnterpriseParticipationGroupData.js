/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/**
 * @module digitalCore/data/init-v001/records/identity/digitalEnterpriseParticipationGroupData
 * @description Owner-defined enterprise participation responsibility; installation assigns nobody.
 * @owner digitalCore
 * @layer data
 * @override A separately reviewed owner release can supply replacement records for this selection and its original destination.
 */
module.exports = {
  "settings": {
    "code": "digitalEnterpriseSettingsUserGroup",
    "name": "digitalCore enterprise participation settings",
    "active": true,
    "parentGroups": [],
    "permissions": [
      "commerce.digital.bundle.configure"
    ]
  }
};
