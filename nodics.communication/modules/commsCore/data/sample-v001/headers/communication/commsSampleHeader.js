/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";
/**
 * @module commsCore/data/sample-v001/headers/communication/commsSampleHeader
 * @description Imports governed resource selectors through the existing schema owner.
 * @owner commsCore
 * @layer data
 * @override Extend the Communication Sample Templates dataset through its owner’s Sample release and keep its ENGAGEMENT destination.
 */
module.exports = {
  commsSchema: {
    commsSampleTemplateData: {
      options: {
        enabled: true,
        schemaName: "commsTemplate",
        operation: "saveAll",
        dataFilePrefix: "commsSampleTemplateData",
        userGroups: ["adminGroup"],
      },
      query: {
        code: "$code",
        tenant: "$tenant",
      },
    },
    commsSampleTemplateVersionData: {
      options: {
        enabled: true,
        schemaName: "commsTemplateVersion",
        operation: "saveAll",
        dataFilePrefix: "commsSampleTemplateVersionData",
        userGroups: ["adminGroup"],
      },
      query: {
        code: "$code",
        tenant: "$tenant",
      },
    },
  },
};
