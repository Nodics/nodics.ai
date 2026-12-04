/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
"use strict";
/**
 * @module commsApi/utils/statusDefinitions
 * @description Defines source-private integration authority refusal without
 * revealing whether an intent, source, recipient or rendered message exists.
 * @layer config
 * @owner commsApi
 * @override A later active module can add status definitions at src/utils/statusDefinitions.js. Preserve the meaning of existing status codes.
 */
module.exports = {
  ERR_COMMS_TELEGRAM_CONTEXT: {
    code: "403", message: "Telegram receiver is not available in this context.",
  },
  ERR_COMMS_TELEGRAM_INPUT: {
    code: "400", message: "Invalid Telegram update.",
  },
  ERR_COMMS_TELEGRAM_CONFLICT: {
    code: "409", message: "Telegram update binding conflicts with stored evidence.",
  },
  ERR_COMMS_TELEGRAM_STORAGE: {
    code: "503", message: "Telegram receipt could not be confirmed.",
  },
  ERR_COMMS_INTEGRATION_INPUT: {
    code: "400",
    message: "Communication inspection requires an empty object body.",
  },
  ERR_COMMS_INTEGRATION_STORAGE: {
    code: "503",
    message: "Communication evidence could not be confirmed.",
  },
  ERR_COMMS_INTEGRATION_CONTEXT: {
    code: "403",
    message: "Communication is not available in this context.",
  },
};
