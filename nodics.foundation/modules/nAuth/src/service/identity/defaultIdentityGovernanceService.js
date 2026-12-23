/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module service/identity/DefaultIdentityGovernanceService
 * @description Supplies layered identity governance decisions for trusted
 * framework operations and administrative access checks.
 * @layer service
 * @owner auth
 * @override A later active module can extend DefaultIdentityGovernanceService through the service loader using the same artifact name.
 */
module.exports = {
    /** Validates the owner-supplied list of exact group codes and returns an independent copy. */
    configuredGroups: function (value) {
        if (!Array.isArray(value) || !value.every(group =>
            typeof group === 'string' && group.length > 0 && group === group.trim())) return [];
        return value.slice();
    },

    /**
     * Retrieves configuration information.
     *
     * @returns {*} Method result.
     */
    getConfiguration: function () {
        return CONFIG.get('identityGovernance') || {};
    },

    /**

     * Retrieves system auth data information.

     *

     * @returns {*} Method result.

     */

    getSystemAuthData: function () {
        let configuration = this.getConfiguration();
        return {
            isSystem: true,
            userGroups: this.configuredGroups(configuration.systemAccessGroups),
            permissions: []
        };
    },

    /**

     * Validates administrative access rules.

     *

     * @param {*} authData Method input.

     * @returns {*} Method result.

     */

    hasAdministrativeAccess: function (authData) {
        let groups = authData && Array.isArray(authData.userGroups) ? authData.userGroups : [];
        const administrativeGroups = this.configuredGroups(this.getConfiguration().administrativeGroups);
        if (groups.some(group => typeof group === 'object')) groups = UTILS.getUserGroupCodes(groups);
        return groups.some(group => administrativeGroups.includes(group));
    }
};
