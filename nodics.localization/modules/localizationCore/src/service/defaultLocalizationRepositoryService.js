/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
const { isDeepStrictEqual } = require('node:util');
const { confirmedGeneratedFindRows, generatedRevisionUpdateCount } = require('../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
const { isAcknowledgedModuleResponse } = require('../../../../../nodics.foundation/modules/nService/src/utils/utils');
const authorityPolicy = require('../utils/localizationAuthorityPolicy');
/** @module localizationCore/service/DefaultLocalizationRepositoryService @description Implements the localization repository port over generated schema services with tenant filters, immutable releases, collision checks, and CAS pointers. @layer service @owner localizationCore @override Database variants may replace this provider while preserving its isolation and concurrency contracts. */
module.exports = {
    /** Installs localized reference data in its verified tenant and leaves later operator changes in place. */
    ensureBootstrapAll: async function (service, schema, request) {
        if (typeof request?.tenant !== 'string' || !request.tenant || !Array.isArray(request.models)) {
            throw this.error('ERR_LOC_00002', 'Localization bootstrap requires a tenant and source rows');
        }
        const maximum = authorityPolicy.integer(CONFIG.get('localization', request.tenant)?.authority, 'maximumKeysPerRelease', 1);
        if (request.models.length > maximum) throw this.error('ERR_LOC_00005', 'Localization bootstrap exceeds the release limit');
        const result = [];
        for (const model of request.models) {
            if (typeof model?.code !== 'string' || !model.code || (model.tenant !== undefined && model.tenant !== request.tenant)) {
                throw this.error('ERR_LOC_00002', 'Localization bootstrap identity is invalid');
            }
            if (schema === 'localizationRelease') {
                if (![model.scopeCode, model.channel, model.locale, model.version].every(value => typeof value === 'string' && value)) {
                    throw this.error('ERR_LOC_00002', 'Localization seed release scope is invalid');
                }
                SERVICE.DefaultLocalizationReleaseManagementService.validate(model, request.tenant);
            }
            const scope = { tenant: request.tenant, authData: request.authData, options: { skipItemCache: true } };
            const read = async () => {
                const response = this.readPage(await service.get({ ...scope, query: { code: model.code },
                    searchOptions: { pageSize: 2, pageNumber: 1 } }), { code: model.code }, 2, 'ERR_LOC_00002');
                if (response.length > 1 || response.some(row =>
                    row.tenant !== undefined && row.tenant !== request.tenant)) {
                    throw this.error('ERR_LOC_00002', 'Localization bootstrap tenant ownership is ambiguous');
                }
                return response[0];
            };
            let current = await read();
            if (!current) {
                if (schema === 'localizationOnlinePointer') await this.assertBootstrapPointerTarget(model, scope);
                let failure;
                try {
                    await service.save({ ...scope, model: { ...model, tenant: request.tenant }, options: { insertOnly: true } });
                } catch (error) { failure = error; }
                current = await read();
                if (!current) throw failure || this.error('ERR_LOC_00004', 'Localization seed insert could not be verified');
            }
            const update = await this.bootstrapRepair(schema, model, current, scope);
            if (Object.keys(update).length) {
                const query = { code: current.code, tenant: current.tenant ?? { $exists: false } };
                if (schema === 'localizationOnlinePointer') {
                    Object.assign(query, { revision: current.revision, releaseVersion: current.releaseVersion, active: current.active,
                        scopeCode: current.scopeCode, channel: current.channel, locale: current.locale,
                        previousReleaseVersion: current.previousReleaseVersion ?? { $exists: false } });
                }
                if (schema === 'localizationRelease') {
                    Object.assign(query, { version: current.version, checksum: current.checksum, locale: current.locale,
                        scopeCode: current.scopeCode ?? { $exists: false }, channel: current.channel ?? { $exists: false } });
                }
                if (schema === 'localizationKey' || schema === 'localizationValue') {
                    query.namespace = current.namespace;
                    query.key = current.key;
                    if (schema === 'localizationKey') query.ownerModule = current.ownerModule;
                    else Object.assign(query, { locale: current.locale, scopeType: current.scopeType, scopeCode: current.scopeCode });
                }
                const changed = generatedRevisionUpdateCount(await service.update({
                    ...scope, options: { ...scope.options, upsert: false }, query, model: { $set: update }
                }));
                if (changed === undefined) throw this.error('ERR_LOC_00004', 'Localization correction was not confirmed');
                if (changed === 0) {
                    const concurrent = await read();
                    if (!concurrent || Object.entries(update).some(([field, value]) => concurrent[field] !== value)) {
                        throw this.error('ERR_LOC_00004', 'Localization seed changed during correction');
                    }
                }
                const stored = await read();
                if (!stored || Object.entries(update).some(([field, value]) => stored[field] !== value)) {
                    throw this.error('ERR_LOC_00004', 'Localization seed correction could not be verified');
                }
            }
            result.push({ code: model.code });
        }
        return { result };
    },

    /** Repairs only a verified historical placement or the original unresolvable bootstrap pointer. */
    bootstrapRepair: async function (schema, model, current, scope) {
        const update = {};
        const missingTenant = current.tenant === undefined;
        if (missingTenant) {
            // The database owner rejects shared active-tenant namespaces and moved handles.
            const database = SERVICE.DefaultDatabaseConfigurationService;
            const tenants = global.NODICS?.getActiveTenants?.();
            if (!Array.isArray(tenants) || !tenants.includes(scope.tenant) || !database?.getDatabaseConfiguration) {
                throw this.error('ERR_LOC_00002', 'Localization seed requires verified database placement');
            }
            for (const tenant of tenants) {
                if (!database.getDatabaseConfiguration('localizationCore', tenant)?.master?.databaseName) {
                    throw this.error('ERR_LOC_00002', 'Localization seed requires verified database placement');
                }
            }
            const identityFields = {
                localizationKey: ['namespace', 'key', 'ownerModule'],
                localizationValue: ['namespace', 'key', 'locale', 'scopeType', 'scopeCode'],
                localizationRelease: ['version', 'locale', 'checksum'],
                localizationOnlinePointer: ['scopeCode', 'channel', 'locale']
            }[schema];
            if (!identityFields || identityFields.some(field => current[field] !== model[field])) {
                throw this.error('ERR_LOC_00002', 'Localization seed identity differs from the unscoped record');
            }
            update.tenant = scope.tenant;
        }
        if (schema === 'localizationRelease') {
            if (current.version !== model.version || current.checksum !== model.checksum ||
                SERVICE.DefaultLocalizationReleaseManagementService.checksum(current.entries) !== model.checksum ||
                !isDeepStrictEqual(current.entries, model.entries) ||
                current.locale !== model.locale) {
                throw this.error('ERR_LOC_00004', 'Localization seed version is already used by different content');
            }
            for (const field of ['scopeCode', 'channel']) {
                if (current[field] === undefined) update[field] = model[field];
                else if (current[field] !== model[field]) throw this.error('ERR_LOC_00004', 'Localization seed scope differs');
            }
        }
        if (schema === 'localizationOnlinePointer' && current.releaseVersion === '0' && current.revision === 0 &&
            current.active === true && current.scopeCode === model.scopeCode && current.locale === model.locale &&
            current.channel === model.channel && !current.previousReleaseVersion) {
            const prior = this.readPage(await SERVICE.DefaultLocalizationReleaseService.get({
                ...scope, query: { version: current.releaseVersion }, searchOptions: { pageNumber: 1, pageSize: 1 }
            }), { version: current.releaseVersion }, 1);
            if (!prior.length) {
                await this.assertBootstrapPointerTarget(model, scope);
                update.releaseVersion = model.releaseVersion;
            }
        }
        return update;
    },
    /** Verifies an actual immutable release in the target tenant before exposing a new or repaired pointer. */
    assertBootstrapPointerTarget: async function (pointer, scope) {
        const release = await this.getRelease(pointer.releaseVersion, scope);
        this.assertReleasePlacement(release, pointer.scopeCode, { ...scope, channel: pointer.channel, locale: pointer.locale });
        SERVICE.DefaultLocalizationReleaseManagementService.validate(release, scope.tenant);
    },

    /** Rejects a failed service reply before interpreting its business result. */
    unwrap: function (response) {
        if (!isAcknowledgedModuleResponse(response)) {
            throw this.error('ERR_LOC_00004', 'Localization operation was not acknowledged');
        }
        return response.result !== undefined ? response.result : response;
    },
    /** Checks generated find evidence and the exact owner filters before admitting a page. */
    readPage: function (response, filters, pageSize, conflict = 'ERR_LOC_00003') {
        let rows;
        try {
            rows = confirmedGeneratedFindRows(response);
        } catch {
            throw this.error('ERR_LOC_00003', 'Localization record query was not confirmed');
        }
        const page = response.data ?? response;
        const counts = [page.count, page.total, page.totalCount].filter(value => value !== undefined);
        if (rows.length > pageSize || counts.some(value => !Number.isSafeInteger(value) ||
            value < 0 || Math.min(value, pageSize) !== rows.length) ||
            rows.some(row => !row || Object.entries(filters).some(([field, expected]) =>
                Array.isArray(expected?.$in) ? !expected.$in.includes(row[field]) : row[field] !== expected))) {
            throw this.error(conflict, 'Localization record page differs from its request');
        }
        return rows;
    },
    /** Reads a unique current match, distinguishing confirmed absence from an ambiguous identity. */
    first: async function (service, request, query) {
        const scope = { ...query, tenant: request.tenant };
        const rows = this.readPage(await service.get({
            tenant: request.tenant, authData: request.authData, query: scope,
            options: { skipItemCache: true }, searchOptions: { pageSize: 2, pageNumber: 1 }
        }), scope, 2, 'ERR_LOC_00004');
        if (rows.length > 1) throw this.error('ERR_LOC_00004', 'Localization record identity is ambiguous');
        return rows[0];
    },
    /** Reads complete bounded pages in stable tenant-local code order. */
    list: async function (service, request, query) {
        const maximum = authorityPolicy.integer(CONFIG.get('localization', request.tenant)?.authority, 'maximumKeysPerRelease', 1);
        const records = [];
        const pageSize = Math.min(maximum + 1, 1000);
        let after;
        while (true) {
            const scope = { ...query, tenant: request.tenant };
            if (after !== undefined) scope.code = { $gt: after };
            const page = this.readPage(await service.get({
                tenant: request.tenant,
                authData: request.authData,
                query: scope,
                options: { skipItemCache: true },
                searchOptions: { pageSize, pageNumber: 1, sort: { code: 1 } }
            }), { ...query, tenant: request.tenant }, pageSize);
            for (const record of page) {
                if (typeof record?.code !== 'string' || !record.code ||
                    (after !== undefined && record.code <= after)) {
                    throw this.error('ERR_LOC_00003', 'Localization record order is invalid');
                }
                after = record.code;
                records.push(record);
                if (records.length > maximum) {
                    throw this.error('ERR_LOC_00005', 'Localization query exceeds the release record limit');
                }
            }
            if (page.length < pageSize) return records;
        }
    },
    /** Creates stable schema identities without accepting user-selected database keys. */ code: function (...parts) { return parts.map(value => String(value).replace(/[^A-Za-z0-9._-]/g, '_')).join('.'); },
    /** Creates a contributed key once and updates its message only under its observed owner contract. */
    upsertKeys: async function (entries, request) {
        const scope = { tenant: request.tenant, authData: request.authData };
        const service = SERVICE.DefaultLocalizationKeyService;
        const result = [];
        for (const entry of entries) {
            const current = await this.getKey(entry.namespace, entry.key, request);
            const model = { ...entry, tenant: scope.tenant, code: current?.code || this.code(entry.namespace, entry.key) };
            if (!current) {
                await service.save({ ...scope, options: { insertOnly: true }, model });
            } else {
                const contract = ['ownerModule', 'parameters', 'exposure', 'protected', 'overrideScopes'];
                const query = { tenant: scope.tenant, code: current.code, namespace: entry.namespace, key: entry.key };
                for (const field of contract) {
                    const value = current[field];
                    const optionalList = field === 'parameters' || field === 'overrideScopes';
                    if (!isDeepStrictEqual(optionalList ? value ?? [] : value, optionalList ? entry[field] ?? [] : entry[field])) {
                        throw this.error('ERR_LOC_00004', 'Localization key ownership or contract collision');
                    }
                    query[field] = value === undefined ? { $exists: false } : value;
                }
                if (current.defaultMessage !== entry.defaultMessage) {
                    query.defaultMessage = current.defaultMessage;
                    const response = await service.update({ ...scope, options: { upsert: false }, query, model: { $set: { defaultMessage: entry.defaultMessage } } });
                    this.assertAffected(response);
                }
            }
            result.push(model);
        }
        return result;
    },
    /** Reads the exact tenant and key identity from current repository state. */
    getKey: async function (namespace, key, request) {
        const row = await this.first(SERVICE.DefaultLocalizationKeyService, request, { namespace, key });
        if (row && !row.code) throw this.error('ERR_LOC_00004', 'Localization key identity is ambiguous');
        return row;
    },
    /** Lists key definitions for requested namespaces. */ listKeys: function (request) { return this.list(SERVICE.DefaultLocalizationKeyService, request, { namespace: { $in: request.namespaces } }); },
    /** Gets one localized value in its exact override scope. */
    getValue: function (namespace, key, locale, request) {
        const scopeType = request.scopeType || 'TENANT';
        const scopeCode = request.scopeCode || (scopeType === 'TENANT' ? request.tenant : undefined);
        if ((scopeType === 'TENANT' && (!request.tenant || scopeCode !== request.tenant)) ||
            (scopeType === 'PROJECT' && !scopeCode)) throw this.error('ERR_LOC_00002', 'Invalid localization value scope');
        const query = { namespace, key, locale, scopeType };
        if (scopeCode) query.scopeCode = scopeCode;
        return this.first(SERVICE.DefaultLocalizationValueService, request, query);
    },
    /** Lists values for locale and namespace scope. */ listValues: function (request) { return this.list(SERVICE.DefaultLocalizationValueService, request, { locale: request.locale, namespace: { $in: request.namespaces || [] } }); },
    /** Lists only approved release candidates. */ listApprovedValues: function (request) { return this.list(SERVICE.DefaultLocalizationValueService, request, { locale: request.locale, namespace: { $in: request.namespaces }, state: 'APPROVED' }); },
    /** Creates a new draft or updates the exact stored translation observed by the lifecycle. */
    saveValue: async function (value, audit, request, observed) {
        const scope = { tenant: request.tenant, authData: request.authData };
        const service = SERVICE.DefaultLocalizationValueService;
        const current = observed === undefined ? await this.getValue(value.namespace, value.key, value.locale, request) : observed;
        if (!current) {
            if (value.revision !== 1) throw this.error('ERR_LOC_00004', 'Localization draft changed before insertion');
            const code = this.code(value.scopeType || 'TENANT', value.scopeCode || 'default', value.locale, value.namespace, value.key);
            return this.unwrap(await service.save({ ...scope, options: { insertOnly: true }, model: { ...value, code, auditTrail: [audit] } }));
        }
        if (!current.code || Number(current.revision) !== value.revision - 1) {
            throw this.error('ERR_LOC_00004', 'Localization draft changed before update');
        }
        const query = { tenant: request.tenant, code: current.code, namespace: value.namespace, key: value.key,
            locale: value.locale, scopeType: current.scopeType, scopeCode: current.scopeCode ?? { $exists: false }, revision: current.revision };
        const response = await service.update({ ...scope, options: { upsert: false }, query,
            model: { $set: value, $push: { auditTrail: audit } } });
        this.assertAffected(response);
        return value;
    },
    /** Transitions the exact current revision and appends content-free audit evidence. */
    transitionValue: async function (current, state, revision, audit, request) {
        const response = await SERVICE.DefaultLocalizationValueService.update({
            tenant: request.tenant, authData: request.authData, options: { upsert: false },
            query: { tenant: request.tenant, code: current.code || this.code(current.locale, current.namespace, current.key),
                revision: current.revision, state: current.state },
            model: { $set: { state, revision }, $push: { auditTrail: audit } }
        });
        this.assertAffected(response);
        return { ...current, state, revision, auditTrail: (current.auditTrail || []).concat(audit) };
    },
    /** Stores an immutable release idempotently. */ createRelease: async function (release, request) { let current = await this.getRelease(release.version, request); if (current) { if (current.checksum !== release.checksum || ['tenant', 'scopeCode', 'channel', 'locale'].some(field => current[field] !== release[field])) throw this.error('ERR_LOC_00004', 'Release version checksum collision'); return current; } let model = Object.assign({}, release, { code: release.version }); return this.unwrap(await SERVICE.DefaultLocalizationReleaseService.save({ tenant: request.tenant, authData: request.authData, model: model, options: { insertOnly: true } })); },
    /** Gets one tenant-owned immutable release. */ getRelease: function (version, request) { return this.first(SERVICE.DefaultLocalizationReleaseService, request, { version: version }); },
    /** Lists immutable release records within the requested site, channel and locale scope. */
    listReleases: function (request) {
        return this.list(SERVICE.DefaultLocalizationReleaseService, request, {
            scopeCode: request.scopeCode,
            channel: request.channel,
            locale: { $in: request.locales }
        });
    },
    /** Gets a tenant/scope/channel/locale Online pointer. */ getOnline: async function (scope, request) { let value = await this.first(SERVICE.DefaultLocalizationOnlinePointerService, request, { scopeCode: scope, channel: request.channel, locale: request.locale }); return value && Object.assign({}, value, { version: value.releaseVersion }); },
    /** Requires the same historical or current release placement for pointer publication and restoration. */
    assertReleasePlacement: function (release, scopeCode, request) {
        if (!release || typeof release.version !== 'string' || !release.version || release.active === false || release.tenant !== request.tenant || release.scopeCode !== scopeCode ||
            release.channel !== request.channel || release.locale !== request.locale || !release.channel || !release.locale) {
            throw this.error('ERR_LOC_00002', 'Localization release does not belong to the requested scope');
        }
    },
    /** Activates one immutable release or returns its existing activation on retry. */
    activateRelease: async function (release, publication, request) {
        this.assertReleasePlacement(release, publication.rootCode, request);
        const current = await this.getOnline(publication.rootCode, request);
        if (!current) {
            const model = {
                tenant: request.tenant, code: this.code(publication.rootCode, release.channel, release.locale),
                scopeCode: publication.rootCode, channel: release.channel, locale: release.locale,
                releaseVersion: release.version, revision: 0
            };
            this.unwrap(await SERVICE.DefaultLocalizationOnlinePointerService.save({
                tenant: request.tenant, authData: request.authData, model, options: { insertOnly: true }
            }));
            const created = await this.getOnline(publication.rootCode, request);
            if (created?.code !== model.code || created.active === false || created.releaseVersion !== release.version) {
                throw this.error('ERR_LOC_00004', 'Online pointer creation could not be confirmed');
            }
            return { version: release.version };
        }
        if (current.active === false) throw this.error('ERR_LOC_00004', 'Online pointer is inactive');
        if (current.releaseVersion === release.version) {
            return { version: release.version, previousVersion: current.previousReleaseVersion };
        }
        await this.updateOnlinePointer(current, release.version, request);
        return { version: release.version, previousVersion: current.releaseVersion };
    },
    /** Restores a prior immutable release while preserving the previous pointer on repeated recovery. */
    rollbackRelease: async function (scope, target, publication, request) {
        const release = await this.getRelease(target, request);
        if (!release) throw this.error('ERR_LOC_00003', 'Rollback release is unavailable');
        this.assertReleasePlacement(release, scope, request);
        if (release.version !== target) throw this.error('ERR_LOC_00004', 'Rollback release version differs');
        const current = await this.getOnline(scope, request);
        if (!current || current.active === false) throw this.error('ERR_LOC_00004', 'Online pointer is unavailable');
        if (current.releaseVersion !== target) await this.updateOnlinePointer(current, target, request);
        return { version: target };
    },
    /** Advances the active pointer only at the exact tenant, revision and immutable version observed. */
    updateOnlinePointer: async function (current, target, request) {
        const response = await SERVICE.DefaultLocalizationOnlinePointerService.update({
            tenant: request.tenant, authData: request.authData, options: { upsert: false },
            query: { tenant: request.tenant, code: current.code, revision: current.revision,
                releaseVersion: current.releaseVersion, active: { $ne: false } },
            model: { $set: { previousReleaseVersion: current.releaseVersion, releaseVersion: target,
                revision: Number(current.revision) + 1 } }
        });
        this.assertAffected(response);
    },
    /** Requires proof that the original state and revision matched exactly one updated record. */
    assertAffected: function (response) {
        if (generatedRevisionUpdateCount(response) !== 1) {
            throw this.error('ERR_LOC_00004', 'Localization optimistic update conflict');
        }
    },
    /** Creates a stable repository error. */ error: function (code, message) { let error = typeof CLASSES !== 'undefined' && CLASSES.NodicsError ? new CLASSES.NodicsError(code, message) : new Error(message); error.code = error.code || code; return error; }
};
