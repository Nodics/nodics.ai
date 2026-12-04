/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nAuth/service/identity/DefaultServiceTokenService
 * @description Issues tenant-scoped internal service tokens and registers their
 * current security stamp before the token becomes available to other modules.
 * This makes service identity changes enforceable across modular nodes when the
 * auth cache is distributed.
 * @layer service
 * @owner auth
 * @override Project modules may replace service-token issuance with external
 * workload identity while preserving tenant scope, bounded lifetime, and
 * revocation/version validation.
 */
module.exports = {
    /**
     * Formats the stable scope identifier signed by native Profile runtime tokens.
     * @param {string} environmentCode Canonical deployment environment code.
     * @param {string} serverCode Canonical deployment server code.
     * @returns {string} Existing native placement identifier.
     */
    runtimeDeploymentGrantCode: function (environmentCode, serverCode) {
        return String(environmentCode || "")
            .replace(/[A-Z]/gu, match => "-" + match.toLowerCase())
            .replace(/^-/, "") + "-" + String(serverCode || "")
            .replace(/Server$/u, "")
            .replace(/[A-Z]/gu, match => "-" + match.toLowerCase()) +
            "-runtime-deployment";
    },

    /** Requires a router-verified runtime principal for an exact tenant and capability; this does not validate a raw JWT. */
    requireRuntimePrincipal: function (request, moduleName) {
        const auth = (request && request.authData) || {};
        const scope = auth.runtimeScope || {};
        if (
            auth.tokenType !== 'service' ||
            !auth.serviceId ||
            typeof auth.entCode !== 'string' ||
            !auth.entCode ||
            !request.tenant ||
            auth.tenant !== request.tenant ||
            !auth.runtimeInstanceId ||
            scope.instanceCode !== auth.runtimeInstanceId ||
            !['projectCode', 'environmentCode', 'serverCode', 'assignmentCode'].every(
                (key) => typeof scope[key] === 'string' && scope[key].length > 0,
            ) ||
            !Array.isArray(auth.modules) ||
            !auth.modules.includes(moduleName)
        ) {
            throw new CLASSES.NodicsError(
                'ERR_AUTH_00003',
                'A scoped runtime principal for the capability and tenant is required',
            );
        }
        return auth;
    },

    /** Issues a bounded service JWT after persisting its current security stamp. */
    issue: function (options) {
        let tokenOptions = Object.assign({}, options || {}, {
            tokenType: 'service',
            principalType: 'service',
            authVersion: options && options.authVersion !== undefined ? options.authVersion : 1,
        });
        if (!tokenOptions.tenant || !tokenOptions.serviceId) {
            return Promise.reject(
                new CLASSES.NodicsError('ERR_AUTH_00003', 'Service token requires tenant and serviceId'),
            );
        }
        return SERVICE.DefaultPrincipalSecurityStampService.register(
            tokenOptions.tenant,
            tokenOptions.serviceId,
            tokenOptions.authVersion,
        ).then(() => SERVICE.DefaultAuthenticationProviderService.generateAuthToken(tokenOptions));
    },

    /** Invalidates every existing service token carrying the previous stamp. */
    revoke: function (tenant, serviceId) {
        if (!tenant || !serviceId)
            return Promise.reject(
                new CLASSES.NodicsError(
                    'ERR_AUTH_00003',
                    'Service token revocation requires tenant and serviceId',
                ),
            );
        return SERVICE.DefaultPrincipalSecurityStampService.revoke(tenant, serviceId);
    },
};
