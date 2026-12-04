/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
const authorityPolicy = require('../utils/localizationAuthorityPolicy');
/** @module localizationCore/service/DefaultLocalizationTranslationMemoryPortService @description Stores and retrieves tenant-scoped approved translation memory without becoming publication authority. @layer service @owner localizationCore @override Persistence providers may vary while retaining tenant and owner scope. */
module.exports = {
    /** Confirms that a bounded generated query actually inspected the selected partition. */
    rows: function (response) {
        if (!UTILS.isCompleteGeneratedFind(response, 2)) {
            const error = new Error('Approved translation memory could not be confirmed');
            error.code = 'ERR_LOC_00007';
            throw error;
        }
        return response.result;
    },
    /** Finds one exact approved translation by resolving its immutable source key and target-locale value. */
    find: async function (request) {
        const tenant = request?.tenant;
        if (!tenant || (request.authData?.tenant !== undefined && request.authData.tenant !== tenant)) return;
        const authority = CONFIG.get('localization', tenant)?.authority;
        if (authority?.translationMemoryEnabled !== true) return;
        const exposures = authorityPolicy.memoryExposures(authority);
        if (!exposures.length) return;
        if (typeof request.sourceMessage !== 'string' || !request.sourceMessage ||
            typeof request.targetLocale !== 'string' || !/^[A-Za-z0-9_.-]{1,64}$/.test(request.targetLocale)) return;
        const scope = { tenant, authData: request.authData, searchOptions: { pageSize: 2, pageNumber: 1 }, options: { recursive: false, skipItemCache: true } };
        const identity = {};
        for (const field of ['namespace', 'key']) {
            if (request[field] === undefined) continue;
            if (typeof request[field] !== 'string' || !/^[a-z][a-z0-9._-]*$/.test(request[field])) return;
            identity[field] = request[field];
        }
        const keyResult = await SERVICE.DefaultLocalizationKeyService.get({ ...scope,
            query: { ...identity, tenant, defaultMessage: request.sourceMessage, exposure: { $in: exposures } } });
        const keys = this.rows(keyResult);
        if (keys.length !== 1) return;
        const key = keys[0];
        if (key?.tenant !== tenant || !key.namespace || !key.key || !exposures.includes(key.exposure) ||
            key.defaultMessage !== request.sourceMessage || Object.keys(identity).some(field => key[field] !== identity[field])) return;
        const query = { tenant, namespace: key.namespace, key: key.key, locale: request.targetLocale, state: 'APPROVED' };
        // Apply the release owner's precedence to the two scopes available in translation memory.
        for (const placement of [{ scopeType: 'TENANT', scopeCode: tenant }, { scopeType: 'STANDARD' }]) {
            const exact = { ...query, ...placement };
            const result = await SERVICE.DefaultLocalizationValueService.get({ ...scope, query: exact });
            const values = this.rows(result);
            if (values.length > 1) return;
            if (!values.length) continue;
            const value = values[0];
            if (!value || Object.keys(exact).some(field => value[field] !== exact[field]) ||
                typeof value.message !== 'string' || !value.message) return;
            const current = CONFIG.get('localization', tenant)?.authority;
            if (current?.translationMemoryEnabled !== true || !authorityPolicy.memoryExposures(current).includes(key.exposure)) return;
            return { targetMessage: value.message, ownerModule: key.ownerModule, revision: value.revision };
        }
    },
    /** Confirms that the approved localization value itself is the durable memory record. */
    record: async function (request) {
        if (!request?.tenant || CONFIG.get('localization', request.tenant)?.authority?.translationMemoryEnabled !== true) return false;
        return Object.freeze({ recorded: true, ownerModule: request.ownerModule, targetLocale: request.targetLocale });
    }
};
