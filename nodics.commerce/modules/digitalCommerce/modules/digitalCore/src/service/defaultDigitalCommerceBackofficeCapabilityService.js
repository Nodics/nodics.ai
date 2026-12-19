/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";
/** @module digitalCore/service/defaultDigitalCommerceBackofficeCapabilityService @description Publishes Digital Core-owned merchant fulfillment and native order-notification workspaces through the canonical BackOffice registry. @layer service @owner digitalCore @override Later layers may customize presentation; preserve fixed owner commands and independent qualification. */
module.exports = {
  /** Registers this owning capability through the framework lifecycle. */
  init: function () {
    SERVICE.DefaultModuleRegistrationAgentService.registerBackofficeCapabilityProvider(
      "digitalCore",
      this,
    );
    return Promise.resolve(true);
  },
  /** Supplies scoped merchant navigation and independently qualified native notification commands. @returns {Object} Canonical BackOffice capability projection. */
  getCapability: function () {
    const d = SERVICE.DefaultBackofficeCapabilityDefinitionService;
    const merchant = SERVICE.DefaultDigitalCommerceMerchantService;
    const capability = d.capability({
      capabilityId: "digital-merchant-fulfillment",
      displayName: "Merchant Fulfillment",
      category: "commerce",
      icon: "commerce",
      navigation: merchant?.ownsOperationalRuntime?.() && [null, true].includes(merchant.policy().enabled)
        ? [
            d.workbench({
              id: "merchant-coupon-fulfillment",
              label: "Merchant Coupon Fulfillment",
              route: "/commerce/coupons/fulfillment",
              moduleName: "digitalCore",
              schemaName: "digitalEntitlement",
              order: 1320,
              permission: "commerce.coupon.pos.redeem",
              summary:
                "Open merchant fulfillment to check your current Enterprise and Store scope.",
              group: {
                id: "promotions-discounts",
                label: "Promotions and Discounts",
                order: 1300,
              },
              presentation: {
                ownerSelector: { publicationRole: "OPERATIONAL" },
                defaultColumns: [
                  "code",
                  "productCode",
                  "status",
                  "claimStatus",
                ],
                hiddenFields: ["providerCode", "evidence"],
              },
            }),
          ]
        : [],
    });
    const p = CONFIG.get("digitalCore")?.notifications || {};
    const presentation =
      SERVICE.DefaultDigitalCommerceNotificationService.workspacePresentation();
    const qualified =
      p.enabled === true &&
      p.qualified === true &&
      p.workspaceQualified === true &&
      CONFIG.get("apiExposure")?.categories?.commerceNotificationManagement
        ?.enabled === true;
    capability.navigation.push(
      d.nativeWorkspace({
        id: "order-notifications",
        label: presentation.navigationLabel,
        route: "/commerce/orders/notifications",
        order: 1330,
        permission: "commerce.digital.notification.read",
        featureState: qualified ? "ACTIVE" : "DISABLED",
        summary: presentation.summary,
        group: {
          id: "orders-checkouts",
          label: "Orders and Checkouts",
          order: 800,
        },
        backendWorkspace: {
          contractVersion: 1,
          renderer: "axis.workspace.native",
          workspaceCode: "commerce.orderNotifications",
          viewCode: "orderNotifications.detail",
          title: presentation.title,
          description: presentation.summary,
        },
        lifecycleActions:
          SERVICE.DefaultDigitalCommerceNotificationService.workspaceCommands().map(
            (command) => ({
              id: command.id,
              label: command.label,
              intent: command.intent,
              permission: command.permission,
              ownerModule: command.ownerModule,
              handlerAction: command.handlerAction,
              operationRoute: command.operationRoute,
              httpMethod: command.httpMethod,
              featureState: qualified ? "ACTIVE" : "DISABLED",
            }),
          ),
      }),
    );
    capability.navigation.push(...(SERVICE.DefaultRuntimeDelegationService?.navigation?.('digitalCore') || []));
    const accessRole = CONFIG.get("runtimeRole");
    if (accessRole?.code && accessRole.publication === 'OPERATIONAL' &&
            CONFIG.get('apiExposure')?.categories?.commerceManagement?.enabled === true &&
            SERVICE.DefaultModuleService?.isLocalModuleActive?.('digitalCore') === true) capability.navigation.push(d.nativeWorkspace({
                id: 'redemption-enrollment', label: 'Merchant redemption access', route: '/commerce/redemption-enrollment', order: 1341,
                group: { id: 'commerce-access', label: 'Commerce settings', order: 1350 },
                moduleName: 'digitalCore', permission: 'commerce.digital.bundle.configure', summary: 'Choose whether this Enterprise accepts coupons and requires a Store.',
                backendWorkspace: { contractVersion: 1, renderer: 'axis.workspace.native',
                    workspaceCode: 'digitalCore.ownerAccess', viewCode: 'administration', title: 'Merchant redemption access',
                    ownerSelector: { runtimeRoleCode: accessRole.code, publicationRole: accessRole.publication } },
            }));
    const ownerRole = accessRole;
    if (ownerRole?.code !== "COMMERCE" || ownerRole.publication !== "OPERATIONAL" ||
        SERVICE.DefaultModuleService?.isLocalModuleActive?.("digitalCore") !== true) return capability;
    const participation = SERVICE.DefaultDigitalParticipationService.settings().presentation;
    capability.navigation.push(d.nativeWorkspace({
      id: "digital-enterprise-participation", label: participation.navigationLabel,
      route: "/commerce/enterprise-participation", order: 1340,
      permission: "commerce.digital.bundle.configure", summary: participation.summary,
      featureState: CONFIG.get("apiExposure")?.categories?.commerceManagement?.enabled === true ? "ACTIVE" : "DISABLED",
      backendWorkspace: { contractVersion: 1, renderer: "axis.workspace.native",
        workspaceCode: "digitalCore.enterpriseParticipation", viewCode: "settings", title: participation.title,
        description: participation.summary, ownerSelector: { runtimeRoleCode: ownerRole.code, publicationRole: ownerRole.publication } },
    }));
    return capability;
  },
};
