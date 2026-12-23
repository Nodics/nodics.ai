/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module shoppingList/config/properties
 * @description Defines customer-owned shopping-list policy for wishlist, compare, and save-for-later intent.
 * @layer config
 * @owner shoppingList
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The shoppingList defaults remain the base.
 * @property {Object} dataResetProvider Lists shoppingList resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} shoppingList Controls the customer operations exposed for saved items.
 * @property {Object} schemaPolicies Supplies named shoppingList policy fragments that nDatabase merges before schema inheritance.
 */
module.exports = {
  // Inert inventory; an allowed local server must explicitly select this capability.
  dataResetProvider: {
    contributions: {
      shoppingList: {
        serviceNames: {
          DefaultShoppingListEntryService: true,
          DefaultShoppingListService: true,
        },
      },
    },
  },

  shoppingList: {
    customerApi: {
      defaultLocale: "en",
      maximumWishlistItems: 100,
      maximumCompareItems: 4,
      maximumSaveForLaterItems: 100,
    },
  },
  schemaPolicies: {
    shoppingList: {
      customerOwned: {
        accessGroups: {
          adminGroup: 10,
          commerceOperatorUserGroup: 10,
          serviceAccountUserGroup: 10,
          customerUserGroup: 10,
        },
        ownership: {
          enabled: true,
          ownerProperty: "ownerId",
          bypassGroups: {
            adminGroup: true,
            commerceOperatorUserGroup: true,
            serviceAccountUserGroup: true,
          },
          subjectGroups: { customerUserGroup: true },
          principalTypes: { customer: true },
        },
      },
    },
  },
};
