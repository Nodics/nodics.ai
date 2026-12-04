/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
"use strict";
const { isDeepStrictEqual } = require("node:util");
const { NativeHumanAdministratorGroup } = require("../../../../../../../nodics.foundation/modules/nAuth/src/utils/enums");
const installer = "PROMOTION_REPORT_CHANNEL_CATALOGUE";
const code = "reportChannels";
const writes = new WeakMap();

/**
 * @module promotion/service/defaultPromotionReportChannelContributionService
 * @description Adopts the initial tenant reporting catalogue through an explicit reviewed Sample.
 * @layer service
 * @owner promotion
 * @override Preserve exact tenant, signed operator and immutable release identity.
 */
module.exports = {
    /** Refuses incomplete authority, source or persistence evidence. */
    fail: function () {
        throw new CLASSES.NodicsError("ERR_PROMOTION_SETUP_INVALID");
    },
    /** Validates private catalogue storage bounds independently of eligible Stores. */
    validateChannels: function (channels, tenant) {
        const offer = SERVICE.DefaultCouponOfferService;
        return offer.validateReportChannels(channels, 100, offer.settings(tenant).maximumTermLength);
    },
    /** Pins the verified tenant, actor and Operational receiver for the existing Sample workflow. */
    scope: function (request) {
        const auth = request.authData || {};
        const role = CONFIG.get("runtimeRole");
        const security = SERVICE.DefaultSecuredRequestPipelineService;
        const actor = auth.principalId || auth.userId || auth.loginId || auth.code;
        if (role?.publication !== "OPERATIONAL" || !role.code ||
            SERVICE.DefaultModuleService?.isLocalModuleActive?.("promotion") !== true ||
            auth.principalType !== "human" || auth.tokenType !== "access" || auth.isSystem || auth.runtimeScope ||
            [request.tenant, auth.entCode, actor].some(value => typeof value !== "string" || !value) ||
            auth.tenant !== request.tenant ||
            [auth.tenantCode, request.tenantCode].some(value => value !== undefined && value !== auth.tenant) ||
            [auth.enterpriseCode, request.entCode, request.enterpriseCode].some(value => value !== undefined && value !== auth.entCode) ||
            !security) this.fail();
        const adminGroup = security.getEffectiveUserGroupCodes(auth.userGroups || []).some(group => NativeHumanAdministratorGroup.definition.includes(group));
        const granted = security.getGrantedPermissions(request);
        if ((!adminGroup && !security.hasPlatformFullAccess(request)) ||
            !["import.sample.run", "commerce.promotion.manage"].every(permission =>
                security.isPermissionGranted(permission, granted, {}))) this.fail();
        return { tenant: request.tenant, role: role.code, auth: structuredClone(auth) };
    },
    /** Projects only the stored tenant catalogue fields used for exact source replay. */
    catalogue: function (row) {
        if (!row || typeof row !== "object" || Array.isArray(row)) this.fail();
        const { tenant, active, channels, source } = row;
        return { code: row.code, tenant, active, channels, source };
    },
    /** Reads exact immutable source bytes and their retained catalogue through the existing owners. */
    prepare: async function (request) {
        const scope = this.scope(request);
        const contribution = structuredClone(request.contribution);
        if (contribution?.installer !== installer || contribution.owningDomain !== "promotion" ||
            contribution.dataType !== "sample" || contribution.selectionPolicy !== "EXPLICIT" ||
            contribution.lifecycle !== "REFERENCE" || contribution.destinationRole !== scope.role) this.fail();
        const source = SERVICE.DefaultPromotionSetupContributionService.contributionIdentity(contribution);
        const data = await SERVICE.DefaultDataReleaseService.readContributionPayload(contribution, installer, "promotionReportChannels.json");
        if (!data || Object.keys(data).sort().join(",") !== "active,channels,contractVersion,tenant" ||
            data.contractVersion !== 1 || data.tenant !== scope.tenant || typeof data.active !== "boolean") this.fail();
        const model = { code, tenant: data.tenant, active: data.active, channels: this.validateChannels(data.channels, scope.tenant), source };
        if (!isDeepStrictEqual(this.scope(request), scope) || !isDeepStrictEqual(request.contribution, contribution)) this.fail();
        const read = await SERVICE.DefaultPromotionReportChannelCatalogueService.get({
            tenant: scope.tenant, authData: SERVICE.DefaultPromotionBusinessWorkbenchService.persistenceAuth(),
            query: { code, tenant: scope.tenant }, options: { recursive: false, skipItemCache: true },
            searchOptions: { pageSize: 2, pageNumber: 1 },
        });
        SERVICE.DefaultPromotionOperationService.assertLifecycleEnvelope(read);
        if (!isDeepStrictEqual(this.scope(request), scope) || !isDeepStrictEqual(request.contribution, contribution) ||
            !UTILS.isCompleteGeneratedFind(read, 1) || read.count !== read.result.length ||
            (read.result.length && !isDeepStrictEqual(this.catalogue(read.result[0]), model))) this.fail();
        return { model, current: read.result.length === 1 };
    },
    /** Requires the exact private insert-only request minted by the installer. */
    guardSave: function (request) {
        const model = writes.get(request);
        if (!model || request.tenant !== model.tenant || request.options?.insertOnly !== true ||
            !request.model || !isDeepStrictEqual(this.catalogue(request.model), model)) this.fail();
        return true;
    },
    /** Checks adoption readiness without writes. */
    preflightContribution: async function (request) {
        const { current } = await this.prepare(request);
        return { ready: true, data: { status: current ? "CURRENT" : "READY" } };
    },
    /** Adopts one catalogue and verifies the exact result through the owner read. */
    installContribution: async function (request) {
        const { model, current } = await this.prepare(request);
        if (current) return { data: { status: "CURRENT" } };
        const write = { tenant: model.tenant, authData: SERVICE.DefaultPromotionBusinessWorkbenchService.persistenceAuth(),
            model: structuredClone(model), options: { recursive: false, insertOnly: true } };
        writes.set(write, model);
        try {
            const response = await SERVICE.DefaultPromotionReportChannelCatalogueService.save(write);
            if (!isDeepStrictEqual(this.catalogue(UTILS.confirmedGeneratedInsertRow(response)), model)) this.fail();
        } finally {
            writes.delete(write);
        }
        const retained = await this.prepare(request);
        if (!retained.current || !isDeepStrictEqual(retained.model, model)) this.fail();
        return { data: { status: "INSTALLED" } };
    },
};
