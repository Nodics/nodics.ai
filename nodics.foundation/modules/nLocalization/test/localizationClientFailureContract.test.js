/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nLocalization/test/localizationClientFailureContract.test
 * @description Checks refusal and fallback when a selected localization owner or runtime bundle is unavailable.
 * @layer test
 * @owner nLocalization
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('assert');

global.CONFIG = { get: () => ({ client: {
    providerService: 'DefaultLocalizationAuthorityProviderService', allowLocalContextFallback: true
} }) };
global.SERVICE = {
    DefaultLocalizationContextService: { create: (request, policy) => ({ request, policy, local: true }) }
};

const client = require('../src/service/defaultLocalizationClientService');

(async () => {
    const local = await client.resolveContext({ tenant: 'a', policy: { defaultLocale: 'en' } });
    assert.strictEqual(local.local, true);
    await assert.rejects(() => client.getRuntimeBundle({}), error => error.code === 'ERR_L10N_00002');

    global.SERVICE.DefaultLocalizationAuthorityProviderService = {
        resolveContext: async request => ({ request, provider: true }),
        getRuntimeBundle: async request => ({ request, bundle: true })
    };
    assert.strictEqual((await client.resolveContext({ tenant: 'a' })).provider, true);
    assert.strictEqual((await client.getRuntimeBundle({ locale: 'en' })).bundle, true);
    const authority = SERVICE.DefaultLocalizationAuthorityProviderService;
    global.SERVICE.ScopedLocalization = { getRuntimeBundle: async request => ({ tenant: request.tenant }) };
    global.CONFIG.get = (name, tenant) => ({ client: tenant === 'restricted' ?
        { providerService: 'ScopedLocalization', allowLocalContextFallback: false } :
        { providerService: 'DefaultLocalizationAuthorityProviderService', allowLocalContextFallback: true } });
    assert.deepEqual(await client.getRuntimeBundle({ tenant: 'restricted' }), { tenant: 'restricted' });
    await assert.rejects(() => client.resolveContext({ tenant: 'restricted', policy: { defaultLocale: 'en' } }),
        { code: 'ERR_L10N_00002' });
    assert.equal(await client.provider('ordinary'), authority);
    console.log('localizationClientFailureContract.test.js passed');
})().catch(error => { console.error(error); process.exitCode = 1; });
