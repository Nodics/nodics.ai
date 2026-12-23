/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nAuth/src/utils/utils
 * @description Provides shared nAuth utility exports for utils.
 * @layer module
 * @owner auth
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
const principalDefaults = require("../../config/properties").identityGovernance.principalPolicy;

module.exports = {
    /**
     * Identify one owner operation for deployment lookup without copying its route into project settings.
     * @param {Object} route Named service API from the receiver.
     * @returns {Object} Method, API key and duty for matching admitted clients.
     */
    serviceOperation: function (route) {
        const permission = module.exports.serviceRoutePermission(route);
        if (typeof route.key !== 'string' || !route.key.startsWith('/') || !['GET', 'POST'].includes(route.method))
            throw new Error('Invalid service operation');
        return { key: route.key, method: route.method, permission };
    },

    /**
     * Resolve a named, secured service route to its single owner duty. Reject
     * ambiguous declarations and any deployment that redirects token admission.
     * @param {Object} route Owner route, never request input.
     * @param {string} [configured] Effective internal token permission for a bound route.
     * @returns {string} The exact permission required by the operation.
     */
    serviceRoutePermission: function (route, configured) {
        const binding = route?.permissionConfig;
        const token = require('../../config/properties').authSecurity.internalToken.routePermission;
        const permission = binding === undefined ? route?.permission : token;
        if (route?.secured !== true || route.active === false || !Array.isArray(route.authTokenTypes) ||
            !route.authTokenTypes.includes('service') || route.permissions !== undefined ||
            typeof permission !== 'string' || !/^[A-Za-z][A-Za-z0-9_.:-]{0,191}$/.test(permission) ||
            (binding !== undefined && (binding !== 'authSecurity.internalToken.routePermission' ||
                route.permission !== undefined || configured !== token))) throw new Error('Invalid service operation permission');
        return permission;
    },

    /**
     * Canonicalize a service scope after its owner has checked the vocabulary and limits.
     * Reject duplicate or malformed members instead of repairing a grant. Use the same
     * case-sensitive code unit order on every receiver, independent of the host locale.
     * @param {string[]} codes Exact module names or permission codes.
     * @returns {string[]} A sorted copy, leaving the source record available for conditional writes.
     */
    canonicalScopeCodes: function (codes) {
        if (!Array.isArray(codes) || new Set(codes).size !== codes.length)
            throw new CLASSES.NodicsError('ERR_AUTH_00003', 'Invalid service scope');
        for (const code of codes) {
            if (typeof code !== 'string' || !code)
                throw new CLASSES.NodicsError('ERR_AUTH_00003', 'Invalid service scope member');
        }
        return codes.slice().sort();
    },

    /**
     * Match deployment scope membership without changing the identity or optional restrictions.
     * @param {Object} scope Profile deployment scope with both validated member lists.
     * @returns {Object} Detached lists and the original coordinates, including any extra fields for exact comparison.
     */
    canonicalRuntimeScope: function (scope) {
        return { ...scope, modules: module.exports.canonicalScopeCodes(scope?.modules),
            permissions: module.exports.canonicalScopeCodes(scope?.permissions) };
    },

    /**
     * Tests direct, active membership on the original identity. Parents and aliases cannot confer a reserved designation.
     * @param {Object} auth Authenticated identity or current owner projection.
     * @param {string} code Required group.
     * @returns {boolean} Whether the issuer selected this group directly.
     */
    hasDirectUserGroup: function (auth, code) {
        return typeof code === 'string' && !!code.trim() && Array.isArray(auth?.userGroups) &&
            auth.userGroups.some(group => typeof group === 'string' ? group === code :
                group?.active !== false && group?.code === code);
    },

    /**
     * Verifies the direct service account class on an already authenticated token.
     * @param {Object} auth Original identity. Runtime principals carry their own separate scope.
     * @returns {boolean} Direct service membership only. Each consumer checks the requested operation.
     */
    isDirectServiceAccount: function (auth) {
        const policy = typeof CONFIG === 'undefined' ? undefined : CONFIG.get('identityGovernance')?.principalPolicy;
        const code = policy?.serviceGroup === undefined ? principalDefaults.serviceGroup : policy.serviceGroup;
        return auth?.principalType === 'service' && auth.tokenType === 'service' && !auth.runtimeScope &&
            !auth.isSystem && module.exports.hasDirectUserGroup(auth, code);
    },

    /**
     * Excludes current and retained service memberships from human and customer eligibility.
     * Input contains trusted group codes or hydrated groups. Signed or persisted grants remain independent.
     * @param {Array} groups Effective group references from the issuer or the owning record.
     * @returns {boolean} True when human/customer eligibility must be denied.
     */
    excludesHumanEligibilityByServiceGroup: function (groups) {
        const policy = typeof CONFIG === "undefined" ? undefined : CONFIG.get("identityGovernance")?.principalPolicy;
        const current = policy?.serviceGroup === undefined ? principalDefaults.serviceGroup : policy.serviceGroup;
        if (typeof current !== "string" || !current.trim() || !Array.isArray(groups)) return true;
        let codes = groups;
        if (groups.some(group => group && typeof group === "object")) {
            if (typeof UTILS === "undefined" || typeof UTILS.getUserGroupCodes !== "function") return true;
            codes = UTILS.getUserGroupCodes(groups);
        }
        // The original reserved service class remains in retained groups and sessions after a rename.
        return codes.includes("serviceAccountUserGroup") || codes.includes(current);
    },
};
