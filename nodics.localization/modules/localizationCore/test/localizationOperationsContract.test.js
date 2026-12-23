/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module localizationCore/test/localizationOperationsContract.test
 * @description Checks scoped Localization coverage, maintenance operations and the existing route access
 *   gates.
 * @layer test
 * @owner localizationCore
 * @override Extend the localizationCore test fixtures and expectations when this owner contract changes.
 */
'use strict';
const assert = require('node:assert/strict');
const config = require('../config/properties').localization;
const operations = require('../src/service/defaultLocalizationOperationsService');
const overrides = require('../src/service/defaultLocalizationOverridePolicyService');
const machine = require('../src/service/defaultLocalizationMachineTranslationService');

global.CONFIG = { get: key => key === 'localization' ? config : undefined };
const keys = [
    { namespace: 'common', key: 'welcome', defaultMessage: 'Welcome', parameters: [], exposure: 'PUBLIC', ownerModule: 'common', protected: false },
    { namespace: 'auth', key: 'failure', defaultMessage: 'Sign-in failed', parameters: [], exposure: 'PUBLIC', ownerModule: 'profile', protected: true, overrideScopes: ['STANDARD'] }
];
const values = [
    { namespace: 'common', key: 'welcome', locale: 'en', message: 'Welcome', state: 'APPROVED', revision: 3, scopeType: 'STANDARD', auditTrail: [{ toState: 'APPROVED', actor: 'reviewer' }] },
    { namespace: 'common', key: 'welcome', locale: 'ar', message: 'مرحبا', state: 'REVIEW', revision: 2, scopeType: 'TENANT', scopeCode: 'tenant-a', auditTrail: [{ toState: 'DRAFT', actor: 'translator' }, { toState: 'REVIEW', actor: 'translator' }] }
];
const repository = {
    listKeys: async request => keys.filter(key => request.namespaces.includes(key.namespace)),
    listValues: async request => values.filter(value => value.locale === request.locale && request.namespaces.includes(value.namespace))
};
global.SERVICE = {
    DefaultLocalizationReleaseManagementService: { ...require('../src/service/defaultLocalizationReleaseManagementService'), repository: () => repository },
    DefaultLocalizationTranslationMemoryPortService: { find: async () => ({ targetMessage: 'Memory translation' }) },
    DefaultLocalizationMessageValidationService: { validate: () => [] }
};

(async () => {
    let request = { tenant: 'tenant-a', namespaces: ['common', 'auth'], locales: ['en', 'ar'], fallbackLocales: ['en'] };
    let coverage = await operations.coverage(request);
    assert.deepEqual(coverage.locales.map(item => [item.locale, item.approved, item.review, item.fallback, item.missing]), [
        ['en', 1, 0, 0, 1], ['ar', 0, 1, 1, 1]
    ]);
    assert.equal(coverage.telemetry.fallback, 1);
    let queue = await operations.queue(request);
    assert(queue.some(item => item.key === 'failure' && item.state === 'MISSING'));
    assert.equal((await operations.sideBySide(request))[0].values.ar.state, 'REVIEW');
    assert.deepEqual((await operations.analytics(request)).transitionCounts, { APPROVED: 1, DRAFT: 1, REVIEW: 1 });

    assert.deepEqual(await operations.memory(request), { enabled: true, entries: [
        { namespace: 'common', key: 'welcome', source: 'Welcome', locale: 'en', translation: 'Welcome', scope: 'STANDARD' }
    ] });
    await assert.rejects(operations.memory({ ...request, locales: [{ $ne: null }] }), { code: 'ERR_LOC_00002' });
    repository.listReleases = async input => {
        assert.deepEqual([input.tenant, input.scopeCode, input.channel], ['tenant-a', 'sample', 'web']);
        return [{ version: 'a1', locale: 'en', createdAt: '2026-01-01T00:00:00Z', entries: { internal: true } }];
    };
    repository.getOnline = async (scope, input) => scope === 'sample' && input.locale === 'en' ? { version: 'a1' } : undefined;
    assert.deepEqual(await operations.releases({ ...request, scopeCode: 'sample', channel: 'web' }), [
        { version: 'a1', locale: 'en', createdAt: '2026-01-01T00:00:00Z', active: true }
    ]);
    await assert.rejects(operations.releases({ ...request, scopeCode: 'sample', channel: { $ne: null } }), { code: 'ERR_LOC_00002' });

    assert.throws(() => overrides.validate({ tenant: 'tenant-a', scopeType: 'TENANT' }, keys[1]), error => error.code === 'ERR_LOC_00002' || error.code === 'ERR_LOC_00006');
    const protectedRequest = { tenant: 'tenant-a', scopeType: 'TENANT', authData: { userGroups: ['localizationProtectedAdminUserGroup'] } };
    const protectedKey = { ...keys[1], overrideScopes: ['STANDARD', 'TENANT'] };
    assert.throws(() => overrides.validate(protectedRequest, protectedKey), { code: 'ERR_LOC_00006' });

    let suggestion = await machine.suggest({ tenant: 'tenant-a', sourceLocale: 'en', targetLocale: 'ar', sourceMessage: 'Welcome' });
    assert.equal(suggestion.source, 'MEMORY');
    assert.equal(suggestion.publishable, false);
    global.CONFIG = { get: () => ({ authority: { ...config.authority, maximumQueueItems: 2 } }) };
    await assert.rejects(operations.queue(request), { code: 'ERR_LOC_00005' });
    global.CONFIG = { get: () => ({ authority: { ...config.authority, maximumAnalyticsAuditEntries: 2 } }) };
    await assert.rejects(operations.analytics(request), { code: 'ERR_LOC_00005' });
    for (const invalid of [undefined, NaN, ' ', Infinity, -1, 1.5]) {
        global.CONFIG = { get: () => ({ authority: { ...config.authority, maximumQueueItems: invalid } }) };
        await assert.rejects(operations.queue(request), { code: 'ERR_LOC_00005' });
    }
    global.CONFIG = { get: () => config };
    await assert.rejects(operations.coverage({ ...request, locales: new Array(51).fill('en') }), { code: 'ERR_LOC_00002' });
    const scopeRequest = { tenant: 'tenant-a', projectCode: 'selected', namespaces: ['scoped'], locales: ['fr'], fallbackLocales: ['en'] };
    keys.push({ namespace: 'scoped', key: 'translation', defaultMessage: 'Translation', exposure: 'PUBLIC' });
    const addWork = (locale, scopeType, scopeCode, state, actor) => {
        values.push({ namespace: 'scoped', key: 'translation', tenant: 'tenant-a', locale, scopeType, scopeCode,
            state, message: actor, revision: 1, auditTrail: [{ toState: state, actor }] });
    };
    addWork('fr', 'PROJECT', 'other', 'APPROVED', 'foreign project');
    addWork('fr', 'TENANT', 'tenant-b', 'APPROVED', 'foreign tenant');
    addWork('fr', 'PROJECT', 'selected', 'REVIEW', 'current project');
    addWork('fr', 'TENANT', 'tenant-a', 'DRAFT', 'current tenant');
    addWork('en', 'STANDARD', undefined, 'APPROVED', 'source fallback');
    let scopedCoverage = await operations.coverage(scopeRequest);
    assert.deepEqual(scopedCoverage.locales.map(item => [item.approved,item.draft,item.review,item.fallback,item.missing]), [[0,1,0,1,0]]);
    assert.deepEqual(scopedCoverage.telemetry, { exact: 0, fallback: 1, missing: 0 });
    assert.equal((await operations.queue(scopeRequest))[0].state, 'DRAFT');
    assert.equal((await operations.sideBySide(scopeRequest))[0].values.fr.message, 'current tenant');
    assert.deepEqual(await operations.analytics(scopeRequest), { tenant: 'tenant-a', valueCount: 2,
        transitionCounts: { REVIEW: 1, DRAFT: 1 }, distinctActorCount: 2 });
    const projectOnly = { ...scopeRequest, scopeType: 'PROJECT', scopeCode: 'selected' };
    assert.equal((await operations.queue(projectOnly))[0].state, 'REVIEW');
    assert.equal((await operations.sideBySide(projectOnly))[0].values.fr.message, 'current project');
    assert.deepEqual((await operations.coverage(projectOnly)).telemetry, { exact: 0, fallback: 0, missing: 1 });
    assert.equal((await operations.analytics(projectOnly)).valueCount, 1);
    addWork('fr', 'STANDARD', undefined, 'APPROVED', 'current Standard');
    assert.equal((await operations.coverage(scopeRequest)).telemetry.exact, 1);
    assert.equal((await operations.sideBySide(scopeRequest))[0].values.fr.message, 'current tenant');
    assert.equal((await operations.analytics(scopeRequest)).valueCount, 3);
    for (const entry of ['coverage', 'queue', 'sideBySide', 'analytics']) {
        await assert.rejects(operations[entry]({ ...projectOnly, scopeCode: 'other' }), { code: 'ERR_LOC_00002' });
    }
    await assert.rejects(operations.coverage({ ...scopeRequest, fallbackLocales: 'en' }), { code: 'ERR_LOC_00002' });
    const gate = { ...keys[1], overrideScopes: ['TENANT'] };
    const signed = { ...request, scopeType: 'TENANT' };
    SERVICE.DefaultSecuredRequestPipelineService = require('../../../../nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService');
    assert.deepEqual(overrides.validate(protectedRequest, protectedKey), { scopeType: 'TENANT', scopeCode: 'tenant-a' });
    assert.equal(overrides.validate({ ...signed, authData: { userGroups: [{ code: 'translator', parentGroups: ['localizationProtectedAdminUserGroup'] }] } }, gate).scopeCode, request.tenant);
    for (const authData of [{ userGroups: [], groups: ['localizationProtectedAdminUserGroup'] }, { userGroups: [{ code: 'localizationProtectedAdminUserGroup', active: false }] },
        { groups: 'localizationProtectedAdminUserGroup' }]) {
        assert.throws(() => overrides.validate({ ...signed, authData }, gate), { code: 'ERR_LOC_00006' });
    }
    assert.throws(() => overrides.validate({ ...signed, authData: { groups: ['localizationProtectedAdminUserGroup'] } }, gate),
        { code: 'ERR_LOC_00006' });
    for (const method of ['coverage', 'queue', 'sideBySide', 'analytics', 'memory']) {
        await assert.rejects(operations[method]({ namespaces: ['common'], locales: ['en'] }), { code: 'ERR_LOC_00002' });
    }
    console.log('localizationOperationsContract.test.js passed');
})().catch(error => { console.error(error); process.exitCode = 1; });
