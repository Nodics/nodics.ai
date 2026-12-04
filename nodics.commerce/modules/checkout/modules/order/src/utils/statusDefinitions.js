/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module order/utils/statusDefinitions
 * @description Defines stable manual purchase review validation responses.
 * @layer config
 * @owner order
 * @override A later active module can add status definitions at src/utils/statusDefinitions.js. Preserve the meaning of existing status codes.
 */
module.exports = {
  ERR_ORDER_LIFECYCLE_INELIGIBLE: { code: "409", message: "Owned purchase policy does not permit this lifecycle request" },
  ERR_ORDER_REFUND_EXCEPTION: { code: "409", message: "Original unused coupon refund exception is unqualified or requires reconciliation" },
  ERR_ORDER_DISPUTE_INVALID: { code: "400", message: "Order review could not be processed" },
  ERR_ORDER_REFUND_REPLAY_AUTHORITY: { code: "409", message: "Original completed refund replay authority requires reconciliation" },
  ERR_ORDER_CHANNEL_IMMUTABLE: { code: "409", message: "Original Order channel is immutable" },
  ERR_ORDER_REFUND_REPLAY_STATE: { code: "409", message: "Original completed refund replay state requires reconciliation" },
  ERR_ORDER_REFUND_PROJECTION_BINDING: { code: "409", message: "Original refund case projection binding requires reconciliation" },
  ERR_ORDER_REFUND_PROJECTION_READ: { code: "409", message: "Original refund case projection read requires reconciliation" },
  ERR_ORDER_REFUND_PROJECTION_WRITE: { code: "409", message: "Original refund case projection write requires reconciliation" },
  ERR_ORDER_REFUND_PROJECTION_READBACK: { code: "409", message: "Original refund case projection readback requires reconciliation" },
};
