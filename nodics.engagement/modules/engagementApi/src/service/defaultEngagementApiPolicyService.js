/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
const apiStatuses = require('../utils/statusDefinitions');
const coreStatuses = require('../../../engagementCore/src/utils/statusDefinitions');
const ownerLimits = require('../../config/properties').engagementApi.limits;
const engagement = require('../../../engagementCore/src/utils/utils');
const policyValues = require('../../../engagementCore/src/utils/engagementPolicyValues');
/**
 * @module engagementApi/src/service/defaultEngagementApiPolicyService
 * @description Enforces anonymous allow-listing, tenant scope, customer ownership, service identity, limits, and correlation.
 * @layer service
 * @owner engagementApi
 * @override Later modules may narrow access but may not bypass tenant or ownership checks.
 */
module.exports = {
    /**
     * Delivers an owner-declared validation or admission status through nRouter.
     * @param {string} code Owner identifier.
     * @param {*} message Diagnostic for the caller.
     * @returns {never}
     */
    fail: function (code, message) {
        const status = apiStatuses[code] || coreStatuses[code];
        throw Object.assign(new Error(message), { code, responseCode: status.code });
    },

    /**
     * Check whether the route is explicitly available to anonymous callers.
     * @param {string} routeName Registered route name.
     * @param {Object} configuration Effective tenant settings.
     * @returns {boolean}
     */
    isAnonymousAllowed: function (routeName, configuration) {
        const allowed = configuration?.anonymousRouteAllowList;
        return typeof routeName === 'string' && Array.isArray(allowed) && allowed.includes(routeName);
    },

    /**
     * Reject a public call outside the configured route scope.
     * @param {string} routeName Registered route name.
     * @param {Object} request Caller context with authData.
     * @param {Object} configuration Effective tenant settings.
     * @returns {Object}
     * @throws {Error} The request fails the API admission check.
     */
    assertAnonymousAllowed: function (routeName, request, configuration) {
        if (!(request.authData && request.authData.tokenType) && !this.isAnonymousAllowed(routeName, configuration))
            this.fail('ERR_ENG_API_00001', 'anonymous route is not allowed');
        return request;
    },

    /**
     * Normalize and validate caller and payload context for domain dispatch.
     * @param {Object} request Caller context with authData, tenant, correlationId, httpRequest, query.
     * @param {Object} configuration Effective tenant settings.
     * @returns {Object}
     */
    prepare: function (request, configuration) {
        request = request || {};
        configuration = configuration || {};
        let auth = request.authData || {};
        let tenant = String(request.tenant || auth.tenant || '').trim();
        if (!tenant) this.fail('ERR_ENG_00001', 'tenant is required');
        if (request.tenant && auth.tenant && request.tenant !== auth.tenant)
            this.fail('ERR_ENG_API_00002', 'cross-tenant request denied');
        let correlationId = String(
            request.correlationId ||
                (request.httpRequest &&
                    request.httpRequest.headers &&
                    request.httpRequest.headers['x-correlation-id']) ||
                ''
        ).trim();
        if (!correlationId) this.fail('ERR_ENG_00002', 'correlationId is required');
        const limits = configuration.limits || {};
        const defaultLimit = policyValues.integer(
            limits.defaultQueryLimit,
            ownerLimits.defaultQueryLimit,
            'defaultQueryLimit'
        );
        const maximum = policyValues.integer(
            limits.maximumQueryLimit,
            ownerLimits.maximumQueryLimit,
            'maximumQueryLimit'
        );
        const input = request.query?.limit;
        const limit =
            input === undefined || input === null || input === '' || input === 0
                ? defaultLimit
                : typeof input === 'string' && input.trim()
                  ? Number(input)
                  : input;
        if (!Number.isSafeInteger(limit)) this.fail('ERR_ENG_API_00000', 'query limit must be an integer');
        request.tenant = tenant;
        request.correlationId = correlationId;
        request.query = Object.assign({}, request.query, { limit: Math.max(1, Math.min(limit, maximum)) });
        return request;
    },

    /**
     * Reject records outside the customer’s ownership.
     * @param {*} record Selected record.
     * @param {Object} request Caller context with tenant.
     * @returns {Object}
     * @throws {Error} The request fails the API admission check.
     */
    assertOwner: function (record, request) {
        const principalId = engagement.customerOwnerId(request);
        if (!record || record.tenant !== request.tenant || !principalId || record.ownerId !== principalId)
            this.fail('ERR_ENG_API_00003', 'submission ownership denied');
        return record;
    },

    /**
     * Reject a record from another tenant.
     * @param {*} record Selected record.
     * @param {Object} request Caller context with tenant.
     * @returns {Object}
     * @throws {Error} The request fails the API admission check.
     */
    assertTenant: function (record, request) {
        if (!record || record.tenant !== request.tenant) this.fail('ERR_ENG_API_00002', 'cross-tenant record denied');
        return record;
    },

    /**
     * Require the internal service identity for integration calls.
     * @param {Object} request Caller context with authData.
     * @returns {Object}
     * @throws {Error} The request fails the API admission check.
     */
    assertService: function (request) {
        let auth = request.authData || {};
        const serviceGroup = CONFIG.get('identityGovernance')?.principalPolicy?.serviceGroup;
        if (
            auth.tokenType !== 'service' ||
            typeof serviceGroup !== 'string' ||
            !serviceGroup.trim() ||
            !Array.isArray(auth.userGroups) ||
            !auth.userGroups.includes(serviceGroup)
        ) {
            this.fail('ERR_ENG_API_00004', 'service authentication required');
        }
        return request;
    },

    /**
     * Check the request payload against the configured input limits.
     * @param {*} payload Submitted data.
     * @param {Object} configuration Effective tenant settings.
     * @returns {Object}
     * @throws {Error} The request fails the API admission check.
     */
    assertPayload: function (payload, configuration) {
        let bytes = Buffer.byteLength(JSON.stringify(payload || {}), 'utf8');
        const maximum = policyValues.integer(
            configuration?.limits?.maximumPayloadBytes,
            ownerLimits.maximumPayloadBytes,
            'maximumPayloadBytes',
            0
        );
        if (bytes > maximum) this.fail('ERR_ENG_00006', 'payload exceeds configured maximum');
        return payload || {};
    },
};
