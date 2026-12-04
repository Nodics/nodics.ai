/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module localizationApi/test/localizationQualificationContract.test
 * @description Exercises release checksum verification and qualified retrieval of the version selected by
 *   the online pointer.
 * @layer test
 * @owner localizationApi
 * @override Extend the localizationApi test fixtures and expectations when this owner contract changes.
 */
'use strict';
const assert = require('node:assert/strict');
const zlib = require('node:zlib');
const bundleService = require('../src/service/defaultLocalizationBundleService');
const releaseService = require('../../localizationCore/src/service/defaultLocalizationReleaseManagementService');
const validation = require('../../localizationCore/src/service/defaultLocalizationMessageValidationService');
const apiConfig = require('../config/properties');
const coreConfig = require('../../localizationCore/config/properties');

const releases = new Map();
const pointers = new Map();
function release(tenant, version, message) {
    let value = { tenant, scopeCode: 'site-a', channel: 'web', locale: 'ar', namespaces: ['common'], version, entries: {
        'common:welcome': { message, parameters: ['name'], exposure: 'PUBLIC', ownerModule: 'common' },
        'common:operator': { message: 'Operator secret', parameters: [], exposure: 'OPERATOR', ownerModule: 'common' },
        'common:internal': { message: 'Internal secret', parameters: [], exposure: 'INTERNAL', ownerModule: 'common' }
    } };
    value.checksum = releaseService.checksum(value.entries);
    releases.set(tenant + ':' + version, value);
    return value;
}
release('tenant-a', 'release-1', 'مرحبا {name}');
release('tenant-a', 'release-2', 'أهلا {name}');
release('tenant-b', 'release-b', 'معزول {name}');
pointers.set('tenant-a:site-a', 'release-2');
pointers.set('tenant-b:site-a', 'release-b');

global.CONFIG = { get: key => key === 'localization' ? {
    authority: coreConfig.localization.authority,
    api: Object.assign({}, apiConfig.localization.api, { compressionThresholdBytes: 1, maximumBundleKeys: 2, maximumNamespaces: 2 })
} : undefined };
const repository = {
    getOnline: async (scope, request) => ({ version: pointers.get(request.tenant + ':' + scope) }),
    getRelease: async (version, request) => releases.get(request.tenant + ':' + version)
};
global.SERVICE = {
    DefaultLocalizationReleaseManagementService: Object.assign({}, releaseService, { repository: () => repository }),
    DefaultLocalizationMessageValidationService: validation
};

(async () => {
    const request = { tenant: 'tenant-a', scopeCode: 'site-a', channel: 'web', locale: 'ar', namespaces: ['common'] };
    const response = await bundleService.get(request);
    assert.equal(response.bundle.entries['common.welcome'], 'أهلا {name}');
    assert.equal(response.bundle.entries['common.operator'], undefined, 'operator content must not cross the public boundary');
    assert.equal(response.bundle.entries['common.internal'], undefined, 'internal content must not cross the public boundary');
    assert.equal((await bundleService.get(Object.assign({}, request, { tenant: 'tenant-b' }))).bundle.entries['common.welcome'], 'معزول {name}', 'tenant pointers must remain isolated');
    assert.equal((await bundleService.get(Object.assign({}, request, { ifNoneMatch: response.etag }))).statusCode, 304, 'ETag revalidation must suppress unchanged bodies');
    const compressed = await bundleService.get(Object.assign({}, request, { acceptsGzip: true }));
    const decoded = JSON.parse(zlib.gunzipSync(Buffer.from(compressed.encodedBody, 'base64')).toString('utf8'));
    assert.equal(decoded.releaseVersion, 'release-2', 'compressed response must preserve release identity');

    pointers.set('tenant-a:site-a', 'release-1');
    assert.equal((await bundleService.get(request)).bundle.releaseVersion, 'release-1', 'rollback must immediately resolve the restored immutable pointer');
    pointers.set('tenant-a:site-a', 'release-2');

    const corrupt = releases.get('tenant-a:release-2');
    corrupt.entries['common:welcome'].message = 'tampered';
    await assert.rejects(() => bundleService.get(request), error => error.code === 'ERR_LOC_00004', 'checksum tampering must fail closed');
    corrupt.entries['common:welcome'].message = 'أهلا {name}';

    assert.throws(() => bundleService.validateRequest(Object.assign({}, request, { namespaces: ['common', 'auth', 'docs'] })), error => error.code === 'ERR_LAPI_00000');
    assert.throws(() => bundleService.validateRequest(Object.assign({}, request, { namespaces: ['common', '../internal'] })), error => error.code === 'ERR_LAPI_00000');
    assert.throws(() => validation.validate('<img src=x onerror=alert(1)> {name}', []), error => error.code === 'ERR_LOC_00001', 'undeclared interpolation must fail');
    assert.deepEqual(validation.validate('<script>alert(1)</script>', []), [], 'messages remain inert strings and are never executed by the backend');
    const active = CONFIG.get('localization');
    global.CONFIG = { get: () => active };
    for (const field of ['version', 'tenant', 'scopeCode', 'channel', 'locale']) {
        const saved = corrupt[field];
        corrupt[field] = 'different';
        await assert.rejects(bundleService.get({ ...request, ifNoneMatch: response.etag }), { code: 'ERR_LAPI_00001' });
        corrupt[field] = saved;
    }
    corrupt.active = false;
    await assert.rejects(bundleService.get(request), { code: 'ERR_LAPI_00001' });
    delete corrupt.active;
    const initialExposures = active.authority.publicExposures;
    active.authority = { ...active.authority, publicExposures: ['PUBLIC', 'INTERNAL', 'OPERATOR'] };
    assert.deepEqual((await bundleService.get(request)).bundle.entries, response.bundle.entries);
    active.authority.publicExposures = [];
    const revoked = await bundleService.get({ ...request, ifNoneMatch: response.etag });
    assert.equal(revoked.statusCode, 200);
    assert.deepEqual(revoked.bundle.entries, {});
    assert.notEqual(revoked.etag, response.etag);
    active.authority.publicExposures = initialExposures;
    const variant = await bundleService.get({ ...request, namespaces: ['auth'], ifNoneMatch: response.etag });
    assert.equal(variant.statusCode, 200);
    assert.deepEqual(variant.bundle.entries, {});
    for (const field of ['maximumBundleKeys', 'maximumNamespaces', 'compressionThresholdBytes']) {
        const saved = active.api[field];
        for (const invalid of [undefined, null, ' ', Infinity, -1, 0.5]) {
            active.api[field] = invalid;
            await assert.rejects(bundleService.get(request), { code: 'ERR_LAPI_00002' });
        }
        active.api[field] = saved;
    }
    active.api.maximumBundleKeys = 0;
    await assert.rejects(bundleService.get(request), { code: 'ERR_LAPI_00002' });
    active.api.maximumBundleKeys = 1;
    active.api.compressionThresholdBytes = 0;
    assert.equal((await bundleService.get({ ...request, acceptsGzip: true })).contentEncoding, 'gzip');
    assert.throws(() => bundleService.validateRequest({ ...request, scopeCode: {} }), { code: 'ERR_LAPI_00000' });
    console.log('localizationQualificationContract.test.js passed');
})().catch(error => { console.error(error); process.exitCode = 1; });
