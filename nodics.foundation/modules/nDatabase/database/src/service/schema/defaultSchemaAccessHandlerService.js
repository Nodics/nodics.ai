/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */


/**
 * @module database/service/schema/DefaultSchemaAccessHandlerService
 * @description Resolves the highest schema access point allowed for an
 * authenticated user based on schema access groups. Generated services use this
 * contract to enforce schema-level authorization without hardcoding project
 * roles.
 * @layer service
 * @owner database
 * @override Project modules may override access calculation to integrate
 * enterprise IAM, custom role hierarchies, or tenant-specific authorization
 * while preserving schema-driven access point semantics.
 *
 * @property {Object} CONFIG.accessPoints.fullAccessPoint Default access point used when schema has no access groups.
 * @property {Object} authData.userGroups Authenticated user groups from the request token.
 */
module.exports = {
    /**
     * Initializes the schema access handler.
     *
     * @param {Object} options Startup options supplied by the module initializer.
     * @returns {Promise<boolean>} Resolves when initialization is complete.
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Finalizes the schema access handler.
     *
     * @param {Object} options Startup options supplied by the module initializer.
     * @returns {Promise<boolean>} Resolves when post-initialization is complete.
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Calculates schema group access, including nRouter's explicit native human Platform authority.
     *
     * @param {Object} authData Authentication context from the request.
     * @param {string[]} authData.userGroups User groups resolved from token or session.
     * @param {Object} modelAccessGroups Schema access group map where values are access points.
     * @param {Object} [request] Original generated request, including its target tenant.
     * @returns {number} Highest access point granted to the user.
     * @throws {CLASSES.NodicsError} When access groups are configured but user groups are missing.
     */
    getAccessPoint: function (authData, modelAccessGroups, request) {
        try {
            if (SERVICE.DefaultSecuredRequestPipelineService?.hasPlatformFullAccess?.({
                authData, tenant: request?.tenant,
            }) === true) return CONFIG.get('accessPoints').fullAccessPoint;
            if (!modelAccessGroups || UTILS.isBlank(modelAccessGroups)) {
                // The route owner must supply an action when no record-level map exists.
                if (request?.router && (!authData || ![request.router.permission, request.router.permissions,
                    request.router.permissionConfig].some(value => value !== undefined) ||
                    SERVICE.DefaultSecuredRequestPipelineService?.hasRoutePermission?.({ ...request, authData }) !== true)) return 0;
                return CONFIG.get('accessPoints').fullAccessPoint;
            } else if (!authData || !authData.userGroups) {
                if (request && !request.httpRequest && !request.router && !authData &&
                    typeof NODICS !== 'undefined' && NODICS?.getServerState?.() === 'starting') {
                    return CONFIG.get('accessPoints').fullAccessPoint;
                }
                throw new CLASSES.NodicsError('Invalid request, could not found user groups');
            } else {
                let accessPoint = 0;
                const groups = authData.userGroups.some(group => typeof group === 'object')
                    ? UTILS.getUserGroupCodes(authData.userGroups) : authData.userGroups;
                const filterGroups = groups.filter(group => Object.hasOwn(modelAccessGroups, group));
                filterGroups.forEach(group => {
                    if (accessPoint < modelAccessGroups[group]) {
                        accessPoint = modelAccessGroups[group];
                    }
                });
                return accessPoint;
            }
        } catch (error) {
            throw new CLASSES.NodicsError(error, null, 'ERR_DBS_00000');
        }
    }
};
