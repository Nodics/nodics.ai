/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/** @module digitalCore/data/backoffice/digitalWorkspacePresentationData
 * @description Supplies Digital's participation, outlet and order-notification workspace copy to its capability provider.
 * @owner digitalCore
 * @layer data
 * @override Override only the relevant Digital participation, merchant or notification presentation fields. The three services merge those values with their owner defaults.
 */
module.exports = {
  "enterpriseParticipation": {
    "title": "Enterprise participation",
    "navigationLabel": "Enterprise participation",
    "summary": "Manage new gifts and coupon purchases for the selected Enterprise.",
    "giftingEnabled": "Send gifts",
    "receivingEnabled": "Receive gifts",
    "couponPurchasingEnabled": "Buy coupons",
    "reason": "Reason for change",
    "review": "Review changes",
    "confirm": "Confirm",
    "cancel": "Cancel",
    "refresh": "Refresh",
    "inspect": "Check original change",
    "retry": "Retry original change",
    "saved": "Settings saved.",
    "unavailable": "Enterprise participation settings are unavailable.",
    "uncertain": "The change is unconfirmed. Check its original result before making another change.",
    "conflict": "Settings changed. Review the current values before submitting again.",
    "owner": "Enterprise",
    "revision": "Revision",
    "inherited": "Framework defaults",
    "enabled": "Enabled",
    "disabled": "Disabled"
  },
  "merchantRedemption": {
    "storeLabel": "Fulfillment outlet",
    "pricedSourceLabel": "Native basket reference",
    "itemSourceLabel": "Item fulfillment reference",
    "simulatedItemSourceLabel": "ITEM simulation reference",
    "mixedItemSourceLabel": "Basket or item fulfillment reference",
    "mixedSimulatedItemSourceLabel": "Basket or simulated fulfillment reference"
  },
  "orderNotifications": {
    "title": "Order Notifications",
    "navigationLabel": "Order Notifications",
    "summary": "Inspect original notification delivery evidence independently of order financial state.",
    "fields": {
      "kind": "Event",
      "expectedRevision": "Order revision",
      "confirmed": "Confirm retry"
    },
    "commands": {
      "inspect": "Inspect Notification",
      "retry": "Retry Original Notification"
    }
  }
};
