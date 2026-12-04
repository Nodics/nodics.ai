/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
const authorityPolicy = require('../utils/localizationAuthorityPolicy');
/** @module localizationCore/service/DefaultLocalizationOperationsService @description Projects coverage, queues, side-by-side values, fallback, and audit analytics for authorized operators. @layer service @owner localizationCore @override Reporting stores may replace projection reads without changing value authority. */

module.exports = {
    /** Validates a bounded nonempty list of namespace or locale selectors. */
    validSelectorList: function (values) {
        return Array.isArray(values) && values.length > 0 && values.length <= 50 &&
            values.every(value => typeof value === 'string' && /^[A-Za-z0-9_.-]{1,64}$/.test(value));
    },

    /** Resolves bounded keys and values for an operations request. */
    load: async function (request, additionalLocales = []) {
        if (!request?.tenant || !this.validSelectorList(request.namespaces) || !this.validSelectorList(request.locales)) {
            throw this.error('ERR_LOC_00002', 'Localization operations scope is invalid');
        }
        const locales = [...new Set([...request.locales, ...additionalLocales])];
        if (!this.validSelectorList(locales)) throw this.error('ERR_LOC_00002', 'Localization locale scope is invalid');
        const policy = CONFIG.get('localization', request.tenant)?.authority;
        const maximumKeys = authorityPolicy.integer(policy, 'maximumQueueItems');
        const maximumValues = authorityPolicy.integer(policy, 'maximumAnalyticsAuditEntries');
        const repository = SERVICE.DefaultLocalizationReleaseManagementService.repository(request.tenant);
        const keys = await repository.listKeys(request);
        if (!Array.isArray(keys)) throw this.error('ERR_LOC_00003', 'Localization key rows could not be verified');
        if (keys.length > maximumKeys) throw this.error('ERR_LOC_00005', 'Localization operations boundary exceeded');
        const values = [];
        let inspected = 0;
        for (const locale of locales) {
            const page = await repository.listValues({ ...request, locale });
            if (!Array.isArray(page)) throw this.error('ERR_LOC_00003', 'Localization value rows could not be verified');
            inspected += page.length;
            if (inspected > maximumValues) {
                throw this.error('ERR_LOC_00005', 'Localization operations boundary exceeded');
            }
            for (const value of page) {
                if (value?.locale === locale && request.namespaces.includes(value.namespace) &&
                    (value.tenant === undefined || value.tenant === request.tenant)) values.push(value);
            }
        }
        const admittedKeys = keys.filter(key => key && request.namespaces.includes(key.namespace) &&
            (key.tenant === undefined || key.tenant === request.tenant));
        return { keys: admittedKeys, values };
    },
    /** Retains all eligible work revisions so analytics can count each admitted record independently. */
    workingData: async function (request, additionalLocales) {
        const releases = SERVICE.DefaultLocalizationReleaseManagementService;
        const scope = releases.workingScope(request);
        const { keys, values } = await this.load(request, additionalLocales);
        return { keys, values: values.filter(value => releases.isValueInScope(value, scope)), scope };
    },

    /** Resolves effective work independently for each locale using the immutable release's precedence. */
    effectiveByLocale: function (values, scope) {
        const groups = new Map();
        for (const value of values) {
            if (!groups.has(value.locale)) groups.set(value.locale, []);
            groups.get(value.locale).push(value);
        }
        for (const [locale, rows] of groups) {
            groups.set(locale, SERVICE.DefaultLocalizationReleaseManagementService.effectiveValues(rows, scope));
        }
        return groups;
    },

    /** Counts releasable approved values, outstanding work and explicitly allowed fallback locales. */
    coverage: async function (request) {
        if (typeof request?.tenant !== 'string' || !request.tenant) throw this.error('ERR_LOC_00002', 'Localization operations require a tenant');
        const authority = CONFIG.get('localization', request.tenant)?.authority;
        const fallbacks = request.fallbackLocales ?? authority?.defaultFallbackLocales ?? [];
        if (!Array.isArray(fallbacks) || (fallbacks.length && !this.validSelectorList(fallbacks))) {
            throw this.error('ERR_LOC_00002', 'Localization fallback locale scope is invalid');
        }
        const data = await this.workingData(request, fallbacks);
        const approved = this.effectiveByLocale(data.values.filter(value => value.state === 'APPROVED'), data.scope);
        const work = this.effectiveByLocale(data.values, data.scope);
        const locales = request.locales.map(locale => {
            const result = { locale, total: data.keys.length, approved: 0, review: 0, draft: 0, fallback: 0, missing: 0 };
            for (const key of data.keys) {
                const identity = key.namespace + ':' + key.key;
                if (approved.get(locale)?.has(identity)) { result.approved++; continue; }
                const value = work.get(locale)?.get(identity);
                if (value?.state === 'REVIEW') result.review++;
                else if (value) result.draft++;
                if (fallbacks.some(other => approved.get(other)?.has(identity))) result.fallback++;
                else result.missing++;
            }
            result.coveragePercent = result.total ? Math.round(result.approved / result.total * 10000) / 100 : 100;
            return result;
        });
        return Object.freeze({ tenant: request.tenant, namespaces: request.namespaces, locales: Object.freeze(locales),
            telemetry: { exact: locales.reduce((sum, item) => sum + item.approved, 0),
                fallback: locales.reduce((sum, item) => sum + item.fallback, 0), missing: locales.reduce((sum, item) => sum + item.missing, 0) } });
    },
    /** Returns missing, draft, and review work ordered without exposing internal messages. */
    queue: async function (request) {
        const data = await this.workingData(request);
        const work = this.effectiveByLocale(data.values, data.scope);
        const maximum = authorityPolicy.integer(CONFIG.get('localization', request.tenant)?.authority, 'maximumQueueItems');
        const items = [];
        for (const key of data.keys) {
            for (const locale of request.locales) {
                const value = work.get(locale)?.get(key.namespace + ':' + key.key);
                if (value?.state === 'APPROVED') continue;
                if (items.length >= maximum) throw this.error('ERR_LOC_00005', 'Localization operations boundary exceeded');
                items.push({ namespace: key.namespace, key: key.key, locale, ownerModule: key.ownerModule,
                    exposure: key.exposure, protected: key.protected === true, state: value?.state || 'MISSING', revision: value?.revision || 0 });
            }
        }
        return Object.freeze(items);
    },
    /** Returns values grouped by key for safe side-by-side editing. */
    sideBySide: async function (request) {
        const data = await this.workingData(request);
        const work = this.effectiveByLocale(data.values, data.scope);
        return Object.freeze(data.keys.map(key => {
            const identity = key.namespace + ':' + key.key;
            const values = Object.fromEntries(request.locales.map(locale => {
                const value = work.get(locale)?.get(identity);
                return [locale, value && { message: value.message, state: value.state, revision: value.revision,
                    scopeType: value.scopeType, scopeCode: value.scopeCode }];
            }));
            return Object.freeze({ namespace: key.namespace, key: key.key, defaultMessage: key.defaultMessage,
                parameters: key.parameters, exposure: key.exposure, protected: key.protected === true, values: Object.freeze(values) });
        }));
    },
    /** Projects scoped release history and current pointers without exposing bundle contents. */
    releases: async function (request) {
        const { scopeCode, channel, locales } = request;
        if (!request.tenant || typeof scopeCode !== 'string' || !scopeCode || scopeCode.length > 128 ||
            typeof channel !== 'string' || !channel || channel.length > 64 || !this.validSelectorList(locales)) {
            throw this.error('ERR_LOC_00002', 'Localization release history scope is invalid');
        }
        const repository = SERVICE.DefaultLocalizationReleaseManagementService.repository(request.tenant);
        const records = await repository.listReleases(request);
        const active = new Map();
        for (const locale of new Set(locales)) {
            const pointer = await repository.getOnline(scopeCode, { ...request, locale });
            active.set(locale, pointer?.version);
        }
        return records.map(({ version, locale, createdAt }) => ({
            version, locale, createdAt, active: active.get(locale) === version
        })).sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime());
    },
    /** Projects reusable approved translations in the caller's tenant and standard scope. */
    memory: async function (request) {
        if (typeof request?.tenant !== 'string' || !request.tenant) throw this.error('ERR_LOC_00002', 'Localization operations require a tenant');
        const authority = CONFIG.get('localization', request.tenant)?.authority;
        if (authority?.translationMemoryEnabled !== true) {
            return { enabled: false, entries: [] };
        }
        if (!request.tenant || !this.validSelectorList(request.namespaces) || !this.validSelectorList(request.locales)) {
            throw this.error('ERR_LOC_00002', 'Localization memory scope is invalid');
        }
        const exposures = authorityPolicy.memoryExposures(authority);
        if (!exposures.length) return { enabled: true, entries: [] };
        const { keys, values } = await this.load(request);
        const definitions = new Map(keys.filter(key => exposures.includes(key.exposure))
            .map(key => [JSON.stringify([key.namespace, key.key]), key]));
        const entries = values.flatMap(value => {
            const key = definitions.get(JSON.stringify([value.namespace, value.key]));
            const visibleScope = value.scopeType === 'STANDARD' ||
                (value.scopeType === 'TENANT' && value.scopeCode === request.tenant);
            if (!key || !visibleScope || value.state !== 'APPROVED') return [];
            return [{
                namespace: key.namespace, key: key.key, source: key.defaultMessage,
                locale: value.locale, translation: value.message, scope: value.scopeType
            }];
        });
        return { enabled: true, entries };
    },
    /** Aggregates content-free lifecycle audit counts for operational analytics. */
    analytics: async function (request) {
        const data = await this.workingData(request);
        const maximum = authorityPolicy.integer(CONFIG.get('localization', request.tenant)?.authority, 'maximumAnalyticsAuditEntries');
        const transitions = {};
        const actors = new Set();
        let count = 0;
        for (const value of data.values) {
            for (const audit of value.auditTrail || []) {
                if (++count > maximum) throw this.error('ERR_LOC_00005', 'Localization operations boundary exceeded');
                transitions[audit.toState] = (transitions[audit.toState] || 0) + 1;
                if (audit.actor) actors.add(audit.actor);
            }
        }
        return Object.freeze({ tenant: request.tenant, valueCount: data.values.length,
            transitionCounts: Object.freeze(transitions), distinctActorCount: actors.size });
    },
    /** Creates a stable operations error. */ error: function (code, message) { let error = typeof CLASSES !== 'undefined' && CLASSES.NodicsError ? new CLASSES.NodicsError(code, message) : new Error(message); error.code = error.code || code; return error; }
};
