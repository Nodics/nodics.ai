/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics source-available software. See root LICENSE. */
/**
 * @module store/service/DefaultStoreBackofficeCapabilityService
 * @description Publishes the Store-owned BackOffice workspace.
 * @layer service
 * @owner store
 * @override A later active module can extend DefaultStoreBackofficeCapabilityService through the service loader using the same artifact name.
 */
module.exports = {
    /** Registers the Store BackOffice capability provider. */
    init: function () { SERVICE.DefaultModuleRegistrationAgentService.registerBackofficeCapabilityProvider('store', this); return Promise.resolve(true); },
    /** Completes provider lifecycle initialization. */
    postInit: function () { return Promise.resolve(true); },
    /** Returns the Store-owned BackOffice capability contract. */
    getCapability: function () { let d = SERVICE.DefaultBackofficeCapabilityDefinitionService; const accessRole = typeof CONFIG !== 'undefined' && CONFIG.get('runtimeRole');
        const access = accessRole?.code && accessRole.publication === 'OPERATIONAL' &&
            CONFIG.get('apiExposure')?.categories?.commerceManagement?.enabled === true &&
            SERVICE.DefaultModuleService?.isLocalModuleActive?.('store') === true &&
            CONFIG.get('apiExposure')?.categories?.storePlacementRead?.receiverSelected === true ? [d.nativeWorkspace({
                id: 'store-access', label: 'Store access', route: '/commerce/store-access', order: 537,
                group: { id: 'commerce-access', label: 'Commerce settings', order: 1350 },
                moduleName: 'store', permission: 'commerce.store.read', summary: 'Allow a shopping cart or listing service to read the placement of one Store.',
                backendWorkspace: { contractVersion: 1, renderer: 'axis.workspace.native',
                    workspaceCode: 'store.ownerAccess', viewCode: 'administration', title: 'Store access',
                    ownerSelector: { runtimeRoleCode: accessRole.code, publicationRole: accessRole.publication } },
            })] : [];
        return d.capability({ capabilityId: 'commerce-store', displayName: 'Stores & Channels', category: 'commerce', icon: 'commerce', navigation: [...access, d.workbench({ id: 'stores', parentId: 'catalogs-assortments', parentModuleName: 'product', label: 'Store Assignments', route: '/commerce/catalog/stores', documentationRoute: '/docs/framework/commerce-base-foundations', moduleName: 'store', schemaName: 'store', order: 535, permission: 'commerce.store.read', summary: 'Review tenant selling contexts, channels, locale, currency, and activation.', presentation: { defaultColumns: ['code', 'name', 'status', 'defaultCurrency', 'defaultLocale', 'timezone', 'revision'] } }),
        d.nativeWorkspace({ id: 'sales-channels', parentId: 'catalogs-assortments', parentModuleName: 'product', label: 'Sales Channels',
            route: '/commerce/catalog/sales-channels', moduleName: 'store', permission: 'commerce.store.read', order: 536,
            summary: 'Choose where customers can order from your stores.',
            backendWorkspace: { contractVersion: 1, renderer: 'axis.workspace.native', workspaceCode: 'store.salesChannels',
                viewCode: 'administration', title: 'Sales Channels', ownerSelector: { publicationRole: 'OPERATIONAL' } } })] }); }
};
