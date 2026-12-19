/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";

/**
 * @module loyaltyWallet/interceptors
 * @description Restricts Sample credit approvals to Wallet's private owner operations.
 * @layer interceptor
 * @owner loyaltyWallet
 * @override A later active module can contribute interceptor declarations at src/interceptors/interceptors.js and retain their pipeline ordering.
 */
module.exports = Object.fromEntries([
  ["preGet", "guardRead"], ["preSave", "guardWrite"],
  ["preUpdate", "guardWrite"], ["preRemove", "guardRemove"],
].map(([trigger, method]) => ["loyaltySampleCreditApprovalRecord_" + trigger, {
  type: "schema", item: "loyaltySampleCreditApprovalRecord", trigger, active: "true", index: -40,
  handler: "DefaultLoyaltySampleCreditApprovalService." + method,
}]));

for (const [trigger, guard] of [
    ['preGet', 'guardRead'], ['preSave', 'guardSave'], ['preUpdate', 'guardUpdate'], ['preRemove', 'fail'],
]) {
    module.exports['loyaltyWalletRuntimeReceiverApproval' + trigger] = {
        type: 'schema', item: 'loyaltyWalletRuntimeReceiverApproval', trigger, active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.' + guard,
    };
}

for (const [trigger, guard] of [
    ['preGet', 'guardRead'], ['preSave', 'guardSave'], ['preUpdate', 'guardUpdate'], ['preRemove', 'fail'],
]) {
    module.exports['loyaltyWalletOperationControl' + trigger] = {
        type: 'schema', item: 'loyaltyWalletOperationControl', trigger, active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.' + guard,
    };
}

for (const [trigger, guard] of [
    ['preGet', 'guardRead'], ['preSave', 'guardSave'], ['preUpdate', 'guardUpdate'], ['preRemove', 'fail'],
]) {
    module.exports['loyaltyWalletDelegationControl' + trigger] = {
        type: 'schema', item: 'loyaltyWalletDelegationControl', trigger, active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.' + guard,
    };
}
