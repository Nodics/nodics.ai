/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module product/test/helpers/searchPublication
 * @description Offline publication ports with real Product, Pricing and Inventory services.
 * @layer test
 * @owner product
 * @override Place a project-specific fixture in the project test tree and import it from the tests that require it.
 */
const searchIndexReceipt = require('./searchIndexReceipt');
const product = require('../../config/properties');
const pricing = require('../../../pricing/config/properties');
const inventory = require('../../../inventory/config/properties');

/** Installs the existing publication test machinery around caller-owned records; no persistence or indexing occurs outside memory. */
module.exports = function searchPublication({ priceBooks = [], priceRows = [], inventoryBalances = [],
    generatedSearch = false } = {}) {
    const persisted = [], indexed = [], updated = [], removed = [];
    searchIndexReceipt.install();
    global.UTILS = { ...global.UTILS, ...require('../../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils') };
    global.CONFIG = { get: key => ({ product: product.product, pricing: pricing.pricing, inventory: inventory.inventory })[key] };
    // Reproduce the owner query before applying its page bound, including competing tiers for one Product.
    const reader = rows => ({ get: async ({tenant, query, searchOptions}) => {
        const matches = rows.filter(row => row.tenant === tenant &&
            Object.entries(query).every(([key, value]) => Array.isArray(value?.$in)
                ? value.$in.includes(row[key]) : row[key] === value));
        const {pageNumber, pageSize} = searchOptions;
        const result = matches.slice((pageNumber - 1) * pageSize, pageNumber * pageSize);
        return { code: 'SUC_FIND_00000', count: matches.length, result: structuredClone(result) };
    } });
    const search = {
        doSave: async request => searchIndexReceipt.save(indexed, request),
        doRefresh: async () => searchIndexReceipt.refresh(),
        doRemoveByQuery: async request => { removed.push(request); return searchIndexReceipt.remove(); }
    };
    global.SERVICE = {
        DefaultProductLocalizationPolicyService: require('../../src/service/defaultProductLocalizationPolicyService'),
        DefaultProductLocalizedProjectionBuilderService: require('../../src/service/defaultProductLocalizedProjectionBuilderService'),
        DefaultProductSearchEnrichmentService: require('../../src/service/defaultProductSearchEnrichmentService'),
        DefaultProductPublicationPolicyService: require('../../src/service/defaultProductPublicationPolicyService'),
        DefaultCustomerPriceSummaryService: require('../../../pricing/src/service/defaultCustomerPriceSummaryService'),
        DefaultPriceSelectionService: require('../../../pricing/src/service/defaultPriceSelectionService'),
        DefaultExactAmountService: require('../../../pricing/src/service/defaultExactAmountService'),
        DefaultPriceBookService: reader(priceBooks),
        DefaultPriceRowService: reader(priceRows),
        DefaultCustomerAvailabilitySummaryService: require('../../../inventory/src/service/defaultCustomerAvailabilitySummaryService'),
        DefaultInventorySourcingService: require('../../../inventory/src/service/defaultInventorySourcingService'),
        DefaultInventoryBalanceService: reader(inventoryBalances),
        DefaultProductSearchProjectionService: {
            get: async request => searchIndexReceipt.read(persisted, request),
            save: async request => persisted.push(request),
            update: async request => { updated.push(request); return searchIndexReceipt.withdraw(); },
            ...(generatedSearch ? search : {})
        },
        ...(generatedSearch ? {} : { DefaultSearchService: search })
    };
    return { persisted, indexed, updated, removed };
};
