/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nLocalization/test/localizationContextContract.test
 * @description Checks the resolved locale, reading direction, channel and bundle key in the localization context.
 * @layer test
 * @owner nLocalization
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('assert');

const properties = require('../config/properties');
global.CONFIG = { get: name => properties[name] };
global.ENUMS = { LOCALIZATION_CONTEXT_SOURCES: ['SITE_POLICY', 'PLATFORM_DEFAULT'] };
global.SERVICE = {
    DefaultLocaleCanonicalizationService: require('../src/service/defaultLocaleCanonicalizationService')
};

const contextService = require('../src/service/defaultLocalizationContextService');
const scopeService = require('../src/service/defaultLocalizationScopeService');
const context = contextService.create({
    tenant: 'tenant-a', site: 'store-a', requestedLocale: 'ar_AE', source: 'SITE_POLICY'
}, {
    supportedLocales: ['en', 'ar'], defaultLocale: 'en', fallbackLocales: ['en'], version: '0'
});

assert.strictEqual(context.contractVersion, 1);
assert.strictEqual(context.resolvedLocale, 'ar');
assert.strictEqual(context.direction, 'rtl');
assert.strictEqual(context.channel, 'web');
assert(Object.isFrozen(context));
assert(Object.isFrozen(context.fallbackLocales));
assert.throws(() => contextService.create({}, { supportedLocales: ['en'], defaultLocale: 'en' }),
    error => error.code === 'ERR_L10N_00003');
assert.throws(() => contextService.create({ tenant: 'a', source: 'REQUEST_PARAMETER' }, {
    supportedLocales: ['en'], defaultLocale: 'en'
}), error => error.code === 'ERR_L10N_00003');

assert.strictEqual(scopeService.bundleKey({
    tenant: 'tenant-a', scopeCode: 'store-a', channel: 'web', locale: 'en',
    namespaces: ['validation', 'common'], releaseVersion: '0.0.0'
}), 'tenant-a|store-a|web|en|common,validation|0.0.0');
assert.strictEqual(scopeService.bundleKey({
    tenant: 'tenant-a', scopeCode: 'store-a', channel: 'web', locale: 'en',
    namespaces: ['common', 'validation'], releaseVersion: '12'
}), 'tenant-a|store-a|web|en|common,validation|12');
assert.throws(() => scopeService.bundleKey({
    tenant: 'tenant|a', channel: 'web', locale: 'en', namespaces: ['common'], releaseVersion: '0.0.0'
}), error => error.code === 'ERR_L10N_00004');

delete global.CONFIG;
assert.equal(scopeService.assertPart('s'.repeat(properties.localization.limits.maximumScopePartLength)), true);
assert.throws(() => scopeService.assertPart('s'.repeat(properties.localization.limits.maximumScopePartLength + 1)),
    error => error.code === 'ERR_L10N_00004');
for (const invalid of [undefined, NaN, Infinity, -1, 1.5]) {
    global.CONFIG = { get: () => ({ ...properties.localization, limits: { ...properties.localization.limits,
        maximumScopePartLength: invalid } }) };
    assert.throws(() => scopeService.assertPart('a'), error => error.code === 'ERR_L10N_00004');
}
global.CONFIG = { get: () => ({ ...properties.localization, limits: { ...properties.localization.limits, maximumScopePartLength: 2 } }) };
assert.throws(() => scopeService.assertPart('123'), error => error.code === 'ERR_L10N_00004');
assert.equal(scopeService.assertPart('12'), true);

const localized = properties.localization;
global.CONFIG = { get: (_key, tenant) => tenant === 'b' ? { ...localized,
    context: { ...localized.context, defaultChannel: 'app', rtlScripts: [], contractVersion: 3, defaultLocale: 'fr' },
    limits: { maximumLocaleLength: 5, maximumScopePartLength: 3, maximumFallbackLocales: 0 }
} : localized };
const selected = contextService.create({ tenant: 'b', requestedLocale: 'ar-AE' }, {
    supportedLocales: ['ar'], defaultLocale: 'ar', fallbackLocales: []
});
assert.equal(selected.contractVersion, 1);
assert.equal(selected.direction, 'ltr');
assert.equal(selected.channel, 'app');
assert.deepEqual(selected.fallbackLocales, []);
assert.throws(() => contextService.create({ tenant: 'b' }, { supportedLocales: ['fr'] }), { code: 'ERR_L10N_00000' });
assert.throws(() => contextService.create({ tenant: 'b' }, { supportedLocales: ['ar'], defaultLocale: 'ar', fallbackLocales: ['ar'] }),
    { code: 'ERR_L10N_00000' });
assert.throws(() => contextService.create({ tenant: 'b' }, { supportedLocales: ['ar'], defaultLocale: 'ar', channel: 'long' }),
    { code: 'ERR_L10N_00004' });
const bundle = { tenant: 'b', scopeCode: 's', channel: 'app', locale: 'ar', namespaces: ['a', 'b'], releaseVersion: '1' };
assert.equal(scopeService.bundleKey({ ...bundle, namespaces: ['b', 'b', 'a'] }), scopeService.bundleKey(bundle));
assert.throws(() => scopeService.bundleKey({ ...bundle, namespaces: ['a,b'] }), { code: 'ERR_L10N_00004' });
assert.throws(() => scopeService.bundleKey({ ...bundle, scopeCode: 'long' }), { code: 'ERR_L10N_00004' });
assert.throws(() => SERVICE.DefaultLocaleCanonicalizationService.canonicalize('zh-Hant', 'b'), { code: 'ERR_L10N_00000' });
assert.equal(SERVICE.DefaultLocaleCanonicalizationService.canonicalize('zh-Hant'), 'zh-Hant');

console.log('localizationContextContract.test.js passed');
