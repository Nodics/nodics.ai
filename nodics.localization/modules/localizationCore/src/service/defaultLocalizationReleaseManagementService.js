/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
const authorityPolicy = require('../utils/localizationAuthorityPolicy');
const crypto = require('crypto');
/** @module localizationCore/service/DefaultLocalizationReleaseManagementService @description Builds deterministic immutable translation releases from approved values through a replaceable repository port. @layer service @owner localizationCore @override Repository implementations may vary while preserving tenant isolation and immutable checksums. */
module.exports = {
    /** Resolves the configured repository port. */ repository: function (tenant) { let name = CONFIG.get('localization', tenant)?.authority?.repositoryService; let repository = name && SERVICE[name]; if (!repository) throw this.error('ERR_LOC_00003', 'Localization repository is unavailable'); return repository; },
    /** Produces a stable checksum independent of object insertion order. */ checksum: function (value) { let stable = input => Array.isArray(input) ? input.map(stable) : input && typeof input === 'object' ? Object.fromEntries(Object.keys(input).sort().map(key => [key, stable(input[key])])) : input; return crypto.createHash('sha256').update(JSON.stringify(stable(value))).digest('hex'); },
    /** Resolves an optional exact work scope without changing the authority of a published release. */
    workingScope: function (request) {
        if (typeof request?.tenant !== 'string' || !request.tenant) throw this.error('ERR_LOC_00002', 'Translation work requires a tenant');
        const { tenant, scopeType, scopeCode } = request;
        let projectCode = request.projectCode;
        if (scopeType !== undefined) {
            if (!['STANDARD', 'PROJECT', 'TENANT'].includes(scopeType) ||
                (scopeCode !== undefined && typeof scopeCode !== 'string') ||
                (scopeType === 'TENANT' && scopeCode !== undefined && scopeCode !== tenant) ||
                (scopeType === 'PROJECT' && (!scopeCode || (projectCode && projectCode !== scopeCode)))) {
                throw this.error('ERR_LOC_00002', 'Invalid translation work scope');
            }
            if (scopeType === 'PROJECT') projectCode = scopeCode;
        }
        return { tenant, projectCode, scopeType, scopeCode };
    },

    /** Admits the declared Standard, matching Project and matching Tenant values for this scope. */
    isValueInScope: function (value, scope) {
        if (!value || (value.tenant !== undefined && value.tenant !== scope.tenant)) return false;
        if (scope.scopeType !== undefined && scope.scopeType !== value.scopeType) return false;
        if (value.scopeType === 'STANDARD') return scope.scopeType !== 'STANDARD' || !scope.scopeCode || value.scopeCode === scope.scopeCode;
        if (value.scopeType === 'PROJECT') return !!scope.projectCode && value.scopeCode === scope.projectCode;
        return value.scopeType === 'TENANT' && value.scopeCode === scope.tenant;
    },

    /** Selects the effective value of each key using the release's STANDARD, PROJECT and TENANT precedence. */
    effectiveValues: function (values, scope) {
        const ranks = { STANDARD: 1, PROJECT: 2, TENANT: 3 };
        const selected = new Map();
        for (const value of values) {
            if (!this.isValueInScope(value, scope)) continue;
            const identity = value.namespace + ':' + value.key;
            const previous = selected.get(identity);
            if (!previous || ranks[value.scopeType] >= ranks[previous.scopeType]) selected.set(identity, value);
        }
        return selected;
    },
    /** Builds and stores one immutable release using STANDARD then PROJECT then TENANT override precedence. */ build: async function (request) { this.requireScope(request); let repository = this.repository(request.tenant); let keys = await repository.listKeys(request); let values = await repository.listApprovedValues(request); let byIdentity = this.effectiveValues(values, { tenant: request.tenant, projectCode: request.projectCode }); let entries = {}; keys.forEach(key => { let value = byIdentity.get(key.namespace + ':' + key.key); if (!value && request.locale === request.defaultLocale && CONFIG.get('localization', request.tenant)?.authority?.requireCompleteDefaultLocale !== false) throw this.error('ERR_LOC_00000', 'Default locale is incomplete'); if (value) entries[key.namespace + ':' + key.key] = { message: value.message, parameters: key.parameters, exposure: key.exposure, ownerModule: key.ownerModule, resolvedScope: value.scopeType }; }); let release = { tenant: request.tenant, scopeCode: request.scopeCode, channel: request.channel, locale: request.locale, namespaces: [...new Set(request.namespaces)].sort(), entries: entries, createdBy: this.actor(request), createdAt: new Date().toISOString() }; release.checksum = this.checksum(release.entries); release.version = request.version || this.checksum([release.tenant, release.scopeCode, release.channel, release.locale, release.checksum]).slice(0, 16); return repository.createRelease(Object.freeze(release), request); },
    /** Validates an immutable release before nPublish activation. */ validate: function (release, tenant) { if (!release || !release.checksum || release.checksum !== this.checksum(release.entries || {})) throw this.error('ERR_LOC_00004', 'Localization release checksum is invalid'); let maximum = authorityPolicy.integer(CONFIG.get('localization', tenant)?.authority, 'maximumKeysPerRelease', 1); if (Object.keys(release.entries || {}).length > maximum) throw this.error('ERR_LOC_00005', 'Localization release contains too many entries'); Object.values(release.entries || {}).forEach(entry => SERVICE.DefaultLocalizationMessageValidationService.validate(entry.message, entry.parameters || [], tenant)); return { valid: true, checksum: release.checksum, entryCount: Object.keys(release.entries || {}).length }; },
    /** Requires trusted tenant and bundle scope. */ requireScope: function (request) { ['tenant', 'scopeCode', 'channel', 'locale'].forEach(key => { if (!request || typeof request[key] !== 'string' || !request[key]) throw this.error('ERR_LOC_00002', 'Trusted localization scope is required'); }); if (!Array.isArray(request.namespaces) || !request.namespaces.length) throw this.error('ERR_LOC_00000', 'Namespaces are required'); },
    /** Resolves the signed principal through the existing record owner, preserving historical local actor aliases. */
    actor: function (request) {
        const auth = request?.authData || {};
        const actor = auth.principalId || SERVICE.DefaultRecordOwnershipPolicyService?.getActor?.(auth) || auth.code;
        if (!actor && (auth.loginId || auth.serviceId || auth.sub)) throw this.error('ERR_LOC_00002', 'Authenticated localization actor could not be resolved');
        return String(actor || 'system');
    },
    /** Creates a stable release error. */ error: function (code, message) { let error = typeof CLASSES !== 'undefined' && CLASSES.NodicsError ? new CLASSES.NodicsError(code, message) : new Error(message); error.code = error.code || code; return error; }
};
