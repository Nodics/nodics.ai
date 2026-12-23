/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics source-available software. See root LICENSE. */
/**
 * @module cart/service/DefaultCartBackofficeCapabilityService
 * @description Publishes the Cart-owned BackOffice workspace.
 * @layer service
 * @owner cart
 * @override A later active module can extend DefaultCartBackofficeCapabilityService through the service loader using the same artifact name.
 */
module.exports = {
    /**
     * Register the Cart workspace with the BackOffice agent.
     * @returns {Promise<boolean>} Resolves to true when the hook completes.
     */
    init: function () {
        SERVICE.DefaultModuleRegistrationAgentService.registerBackofficeCapabilityProvider('cart', this);
        return Promise.resolve(true);
    },
    /**
     * Complete Cart registration without a second registration request.
     * @returns {Promise<boolean>} Resolves to true when the hook completes.
     */
    postInit: function () {
        return Promise.resolve(true);
    },
    /**
     * Resolve the Cart workspace definition through the active capability service.
     * @returns {Object}
     */
    getCapability: function () {
        let d = SERVICE.DefaultBackofficeCapabilityDefinitionService;
        return d.capability({
            capabilityId: 'commerce-cart',
            displayName: 'Carts & Calculation',
            category: 'commerce',
            icon: 'commerce',
            navigation: [
                d.workbench({
                    id: 'carts',
                    label: 'Carts',
                    route: '/commerce/checkout/carts',
                    moduleName: 'cart',
                    schemaName: 'cart',
                    order: 810,
                    permission: 'commerce.cart.read',
                    summary:
                        'Inspect active, calculated, expired, and abandoned carts, items, quantities, calculation evidence, and diagnostics.',
                    group: { id: 'orders-checkouts', label: 'Orders and Checkouts', order: 800 },
                    presentation: {
                        defaultColumns: [
                            'code',
                            'storeCode',
                            'channelCode',
                            'status',
                            'currency',
                            'totalAmount',
                            'revision',
                        ],
                        hiddenFields: ['ownerId', 'correlationId'],
                    },
                }),
            ],
        });
    },
};
