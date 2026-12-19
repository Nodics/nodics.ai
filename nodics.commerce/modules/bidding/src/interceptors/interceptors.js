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
 * @module bidding/src/interceptors/interceptors
 * @description Protects the reviewed tenant Store policy from generic mutation.
 * @layer interceptor
 * @owner bidding
 * @override A later active module can contribute interceptor declarations at src/interceptors/interceptors.js and retain their pipeline ordering.
 */
module.exports = {
  auctionStorePolicySave: {
    type: "schema", item: "biddingAuctionStorePolicy", trigger: "preSave", active: "true", index: -70,
    handler: "DefaultBiddingStorePolicyService.guardSave",
  },
  auctionStorePolicyUpdate: {
    type: "schema", item: "biddingAuctionStorePolicy", trigger: "preUpdate", active: "true", index: -70,
    handler: "DefaultBiddingStorePolicyService.fail",
  },
  auctionStorePolicyRemove: {
    type: "schema", item: "biddingAuctionStorePolicy", trigger: "preRemove", active: "true", index: -70,
    handler: "DefaultBiddingStorePolicyService.fail",
  },
};

for (const [trigger, guard] of [
    ['preGet', 'selectionRead'], ['preSave', 'selectionSave'], ['preUpdate', 'selectionUpdate'], ['preRemove', 'fail'],
]) {
    module.exports['biddingStoreSelection' + trigger] = {
        type: 'schema', item: 'biddingStoreSelection', trigger, active: 'true', index: -80,
        handler: 'DefaultBiddingStorePolicyService.' + guard,
    };
}
