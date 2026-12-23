/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module profile/service/defaultProfileReferenceService @description Provides bounded Profile reference display fields to authorized runtime consumers. @layer service @owner profile @override Later layers may narrow reference policy and projection without exposing generic identity CRUD. */
const { isDeepStrictEqual } = require('node:util');

module.exports = {
    /** Resolves Profile-owned reference types and field policy. */
    settings: function (tenant) { return CONFIG.get('profileReferenceRead', tenant) || {}; },

    /** Applies a tenant's narrower projection within the deployed reference service and permission. */
    referencePolicy: function (tenant, name) {
        const deployed = this.settings();
        const selected = this.settings(tenant);
        const baseline = Object.hasOwn(deployed.types || {}, name) && deployed.types[name];
        const type = Object.hasOwn(selected.types || {}, name) && selected.types[name];
        if (!baseline || !type || typeof baseline.permission !== 'string' || !baseline.permission ||
            type.serviceName !== baseline.serviceName || type.permission !== baseline.permission ||
            !Array.isArray(type.fields) || !Array.isArray(baseline.fields) ||
            !type.fields.every(field => typeof field === 'string' && baseline.fields.includes(field))) {
            throw new CLASSES.NodicsError('ERR_AUTH_00003', 'Reference policy requires its deployed owner and permission');
        }
        if (![deployed.maximumCodes, selected.maximumCodes].every(limit => Number.isSafeInteger(limit) && limit >= 1 && limit <= 100) ||
            selected.maximumCodes > deployed.maximumCodes) {
            throw new CLASSES.NodicsError('ERR_PRFL_00003', 'Provide a bounded list of reference codes');
        }
        return { serviceName: baseline.serviceName, permission: baseline.permission, fields: [...type.fields], maximumCodes: selected.maximumCodes };
    },

    /** Checks runtime authority before a bounded owner-controlled persistence read. */
    read: async function (request) {
        const auth = request.authData || {}, payload = request.payload || {}, tenant = request.tenant;
        const principal = SERVICE.DefaultServiceTokenService.requireRuntimePrincipal(request, 'profile');
        if (principal !== auth || auth.isSystem || (auth.enterpriseCode !== undefined && auth.enterpriseCode !== auth.entCode) ||
            auth.tokenType !== 'service' || auth.principalType !== 'service' || !auth.runtimeScope?.instanceCode ||
            !request.tenant || request.tenant !== auth.tenant ||
            !Array.isArray(auth.permissions)) {
            throw new CLASSES.NodicsError('ERR_AUTH_00003', 'Profile reference read requires its approved runtime scope and permission');
        }
        const name = payload.type;
        const type = this.referencePolicy(tenant, name);
        if (!auth.permissions.includes(type.permission)) {
            throw new CLASSES.NodicsError('ERR_AUTH_00003', 'Profile reference read requires its approved runtime permission');
        }
        if (!Array.isArray(payload.codes) || !payload.codes.length || payload.codes.length > type.maximumCodes ||
            payload.codes.some(code => typeof code !== 'string' || !code.trim() || code.length > 191)) {
            throw new CLASSES.NodicsError('ERR_PRFL_00003', 'Provide a bounded list of reference codes');
        }
        const codes = [...new Set(payload.codes)], owner = SERVICE[type.serviceName];
        const result = await owner.get({ tenant,
            authData: SERVICE.DefaultIdentityGovernanceService.getSystemAuthData(),
            query: { code: { $in: codes }, active: true }, options: { recursive: false },
            searchOptions: { pageSize: codes.length + 1, pageNumber: 1 } });
        if (!result || !/^SUC_/.test(result.code || '') || result.success === false || result.errors?.length || !Array.isArray(result.result)) {
            throw new CLASSES.NodicsError('ERR_PRFL_00003', 'Profile reference records are unavailable');
        }
        const rows = result.result.filter(record => record && codes.includes(record.code));
        if (result.result.length > codes.length || new Set(rows.map(row => row.code)).size !== rows.length ||
            result.count !== undefined && result.count !== result.result.length)
            throw new CLASSES.NodicsError('ERR_PRFL_00003', 'Profile reference records are ambiguous or incomplete');
        if (rows.some(record => {
            const placement = typeof record.tenant === 'string' ? record.tenant : record.tenant?.code;
            return record.active !== true || (placement !== undefined && placement !== tenant) ||
                (name === 'address' && record.enterpriseCode && record.enterpriseCode !== auth.entCode);
        })) throw new CLASSES.NodicsError('ERR_AUTH_00003', 'Reference is outside the active scope');
        if (!isDeepStrictEqual(type, this.referencePolicy(tenant, name))) {
            throw new CLASSES.NodicsError('ERR_AUTH_00003', 'Profile reference policy changed during read');
        }
        return { code: result.code, result: rows.map(record => this.project(record, type.fields)) };
    },

    /** Returns only configured display fields, never recursive identity or credential metadata. */
    project: function (record, fields) {
        return Object.fromEntries(fields.filter(field => record[field] !== undefined).map(field => [field, record[field]]));
    }
};
