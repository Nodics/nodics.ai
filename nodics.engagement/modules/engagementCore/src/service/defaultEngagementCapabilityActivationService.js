/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module engagementCore/service/defaultEngagementCapabilityActivationService
 * @description Reads an exact approved Engagement activation for the current public or signed request.
 * @layer service
 * @owner engagementCore
 * @override A later active module can extend DefaultEngagementCapabilityActivationService through the service loader using the same artifact name.
 */
module.exports = {
    /** Verifies a routed public operation or the original signed tenant. */
    matchesRequest: function (request, tenant, publicOperation) {
        if (!request || request.tenant !== tenant || typeof tenant !== "string" || !tenant) return false;
        if (request.authData && request.authData.tenant !== tenant) return false;
        if (publicOperation === undefined) return Boolean(request.authData?.tokenType);
        return request.router?.secured === false &&
            request.router.apiExposure === "engagementPublic" &&
            request.router.operation === publicOperation &&
            request.enterprise?.code === request.entCode &&
            request.enterprise?.tenant?.code === tenant;
    },

    /** Uses the existing private receiver store without supplying an actor or authorizing the operation. */
    enabled: async function (request, owner, publicOperation, legacySelection) {
        const tenant = request?.tenant;
        if (legacySelection === false || !this.matchesRequest(request, tenant, publicOperation)) return false;
        const approval = SERVICE.DefaultRuntimeReceiverApprovalService;
        const scopeCode = publicOperation === undefined ? "signedActivation" : "publicActivation";
        try {
            const scope = approval.scope(tenant, owner, scopeCode);
            const decision = await approval.read(scope);
            if (!this.matchesRequest(request, tenant, publicOperation) ||
                scope.code !== approval.scope(tenant, owner, scopeCode).code) return false;
            if (!decision) return legacySelection === true;
            return decision.status === "APPROVED" && decision.entries.length === 1 &&
                decision.entries[0] === "ENABLED";
        } catch (_) {
            return false;
        }
    },
};
