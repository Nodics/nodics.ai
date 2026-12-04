/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module order/data/init-v001/records/identity/orderRefundExceptionApprovalPermissionData
 * @description Declares independent Order exception approval and revocation permission.
 * @owner order
 * @layer data
 * @override Extend the Order refund exception approval permission dataset through its owner’s Init release and keep its PLATFORM destination.
 */
module.exports = {
  record0: {
    code: "commerce.refund.exception.approve",
    name: "commerce.refund.exception.approve",
    ownerModule: "order",
    active: true,
  },
};
