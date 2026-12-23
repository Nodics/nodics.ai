/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */


/**
 * @module nRouter/utils/utils
 * @description Router utility helpers for permission matching and route/model cache eligibility.
 * @layer module
 * @owner router
 * @override Project modules may provide additional router utilities through later module layers; cache policy should remain configurable.
 */
module.exports = {
    /** Match one duty against already projected grants. Authentication owns the reserved full-access grant. */
    isPermissionGranted: function (requiredPermission, grantedPermissions) {
        return grantedPermissions.some(grantedPermission => {
            return grantedPermission === requiredPermission ||
                grantedPermission === '*' ||
                module.exports.matchesWildcardPermission(requiredPermission, grantedPermission);
        });
    },

    /**
     * Matches a wildcard permission such as runtime.config.*.
     *
     * @param {string} requiredPermission Required permission.
     * @param {string} grantedPermission Granted permission.
     * @returns {boolean} True when wildcard grant matches.
     */
    matchesWildcardPermission: function (requiredPermission, grantedPermission) {
        if (typeof grantedPermission !== 'string' || !/^[A-Za-z][A-Za-z0-9_.:-]*\.\*$/.test(grantedPermission)) {
            return false;
        }
        let prefix = grantedPermission.replace(/\*$/, '');
        return requiredPermission.indexOf(prefix) === 0;
    },

    /**
     * Determines whether an API route result is eligible for route-level caching.
     *
     * @param {Object|Array} result Controller or handler result.
     * @param {Object} router Effective router definition.
     * @param {Object} [router.cache] Route cache configuration.
     * @returns {boolean} True when the result is non-empty and route cache is enabled.
     */
    isApiCashable: function (result, router) {
        if (result &&
            result instanceof Array &&
            result.length > 0 &&
            router.cache &&
            router.cache.enabled) {
            return true;
        } else if (result &&
            result instanceof Object &&
            !UTILS.isBlank(result) &&
            router.cache &&
            router.cache.enabled) {
            return true;
        } else {
            return false;
        }
    },

    /**
     * Determines whether a model result is eligible for schema/model-level caching.
     *
     * @param {Object|Array} result Model query result.
     * @param {Object} model Effective schema model metadata.
     * @param {Object} [model.cache] Model cache configuration.
     * @returns {boolean} True when the result is non-empty and model cache is enabled.
     */
    isItemCashable: function (result, model) {
        if (result &&
            result instanceof Array &&
            result.length > 0 &&
            model.cache &&
            model.cache.enabled) {
            return true;
        } else if (result &&
            result instanceof Object &&
            !UTILS.isBlank(result) &&
            model.cache &&
            model.cache.enabled) {
            return true;
        } else {
            return false;
        }
    }
};
