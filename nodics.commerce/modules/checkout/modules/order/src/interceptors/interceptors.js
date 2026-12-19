/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/**
 * @module order/interceptors
 * @description Protects private reviewed Order evidence from generic access.
 * @layer interceptor
 * @owner order
 * @override A later active module can contribute interceptor declarations at src/interceptors/interceptors.js and retain their pipeline ordering.
 */
module.exports = Object.fromEntries([
  ["preGet", "guardRead"], ["preSave", "guardWrite"], ["preUpdate", "guardWrite"], ["preRemove", "guardRemove"],
].map(([trigger, method]) => ["refundExceptionApproval_" + trigger, {
  type: "schema",
  item: "orderRefundExceptionApproval",
  trigger,
  active: "true",
  index: -40,
  handler: "DefaultOrderRefundExceptionApprovalGovernanceService." + method,
}]));

Object.assign(module.exports, Object.fromEntries([
  ["preGet", "guardRead"], ["preSave", "guardWrite"], ["preUpdate", "guardWrite"], ["preRemove", "fail"],
].map(([trigger, method]) => ["orderReviewAdmission_" + trigger, {
  type: "schema",
  item: "orderReviewAdmissionRecord",
  trigger,
  active: "true",
  index: -40,
  handler: "DefaultOrderReviewAdmissionService." + method,
}])));

Object.assign(module.exports, Object.fromEntries([
  ["preGet", "guardRead"], ["preSave", "guardSave"], ["preUpdate", "guardUpdate"], ["preRemove", "fail"],
].map(([trigger, method]) => ["orderReviewPolicy_" + trigger, {
  type: "schema",
  item: "orderReviewPolicyRecord",
  trigger,
  active: "true",
  index: -40,
  handler: "DefaultOrderReviewPolicyService." + method,
}])));

Object.assign(module.exports, Object.fromEntries([
  ["preSave", "guardInsert"], ["preUpdate", "guardUpdate"],
].map(([trigger, method]) => ["commerceOrderChannel_" + trigger, {
  type: "schema",
  item: "commerceOrder",
  trigger,
  active: "true",
  index: -40,
  handler: "DefaultOrderChannelEvidenceService." + method,
}])));

for (const [trigger, guard] of [
    ['preGet', 'selectionRead'], ['preSave', 'selectionSave'], ['preUpdate', 'selectionUpdate'], ['preRemove', 'fail'],
]) {
    module.exports['orderReviewSelection' + trigger] = {
        type: 'schema', item: 'orderReviewSelection', trigger, active: 'true', index: -80,
        handler: 'DefaultOrderReviewPolicyService.' + guard,
    };
}
