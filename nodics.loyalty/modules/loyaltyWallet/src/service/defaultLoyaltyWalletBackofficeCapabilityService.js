/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module loyaltyWallet/service/backoffice
 * @description Registers implemented participant and isolated test-credit views without grants or activation.
 * @layer service
 * @owner loyaltyWallet
 * @override A later active module can extend DefaultLoyaltyWalletBackofficeCapabilityService through the service loader using the same artifact name.
 */
module.exports = {
    /**
     * Uses the canonical module registration lifecycle.
     * @returns {Promise<boolean>} Successful module hook completion; registration effects are described above.
     * @override Dispatch through the effective owner; preserve the stated scope, evidence and side-effect contract.
     */
    init: function () { SERVICE.DefaultModuleRegistrationAgentService.registerBackofficeCapabilityProvider('loyaltyWallet', this); return Promise.resolve(true); },
    /**
     * Describes implemented source contracts; every request remains independently authorized by LoyaltyAPI and Wallet.
     * @returns {Object} Inert source capability description; never grants authority.
     * @override Dispatch through the effective owner; preserve the stated scope, evidence and side-effect contract.
     */
    getCapability: function () {
        const definition = SERVICE.DefaultBackofficeCapabilityDefinitionService;
        const views = [
            { id: 'wallet', label: 'Participant Wallet', route: '/loyalty/wallet', permission: 'loyalty.wallet.read',
                method: 'GET', operation: '/participant/wallet' },
            { id: 'transferSettings', label: 'Transfer Settings', route: '/loyalty/transfer-settings', permission: 'loyalty.transfers.manage',
                method: 'PUT', operation: '/participant/transfer-policy' },
            { id: 'enterpriseTestCredit', label: 'Enterprise Test Credits', route: '/loyalty/enterprise-test-credits', permission: 'loyalty.wallet.testCredit',
                method: 'POST', operation: '/admin/enterprise-test-credits' }
        ];
        const capability = definition.capability({ capabilityId: 'loyalty-participation', displayName: 'Loyalty Participation', category: 'loyalty',
            navigation: views.map((view, index) => definition.nativeWorkspace({
                id: 'loyalty-' + view.id, label: view.label, route: view.route, order: 1700 + index,
                permission: view.permission, featureState: 'ACTIVE',
                summary: 'Original participant authority and owner-governed Loyalty commands.',
                backendWorkspace: { contractVersion: 1, renderer: 'axis.workspace.native', workspaceCode: 'loyalty.participation',
                    viewCode: 'loyalty.' + view.id, title: view.label },
                lifecycleActions: [{ id: view.id, label: view.label, ownerModule: 'loyaltyApi',
                    intent: view.method === 'GET' ? 'READ' : 'WRITE', httpMethod: view.method,
                    operationRoute: view.operation, permission: view.permission, featureState: 'ACTIVE' }]
            })) });
        const role = typeof CONFIG !== 'undefined' && CONFIG.get('runtimeRole');
        if (role?.code && role.publication === 'OPERATIONAL' && CONFIG.get('environment')?.class === 'LOCAL' &&
            CONFIG.get('apiExposure')?.categories?.loyaltyParticipation?.enabled === true &&
            SERVICE.DefaultModuleService?.isLocalModuleActive?.('loyaltyApi')) {
            if (SERVICE.DefaultModuleService.isLocalModuleActive('loyaltyWallet'))
                capability.navigation.push(SERVICE.DefaultBackofficeCapabilityDefinitionService.nativeWorkspace({
                    id: 'wallet-local-access', label: 'Enterprise test credit access', route: '/loyalty/wallet-access', order: 1704,
                    moduleName: 'loyaltyApi', permission: 'loyalty.wallet.testCredit', summary: 'Review and change local demonstration access.',
                    backendWorkspace: { contractVersion: 1, renderer: 'axis.workspace.native',
                        workspaceCode: 'loyaltyWallet.localAccess', viewCode: 'wallet', title: 'Enterprise test credit access',
                        ownerSelector: { runtimeRoleCode: role.code, publicationRole: role.publication } },
                }));
        }
        capability.navigation.push(...(SERVICE.DefaultRuntimeDelegationService?.navigation?.('loyaltyWallet') || []));
        capability.navigation.push(...this.reviewSettings());
        return capability;
    }
};

/** Show only the choices owned on this active receiver. */
module.exports.reviewSettings = function () {
    if (typeof SERVICE === 'undefined' || !SERVICE.DefaultBackofficeCapabilityDefinitionService?.reviewWorkspaces) return [];
    if (typeof CONFIG === 'undefined' || CONFIG.get('environment')?.class !== 'LOCAL' ||
        SERVICE.DefaultModuleService?.isLocalModuleActive?.('loyaltyApi') !== true) return [];
    const routes = require('../../../loyaltyApi/src/router/routers').loyaltyApi.reviewSettings;
    return SERVICE.DefaultBackofficeCapabilityDefinitionService.reviewWorkspaces('loyaltyWallet', routes, [
        ['credit', 'Sample wallet credits', ['OPERATIONAL']],
    ], 1880);
};
