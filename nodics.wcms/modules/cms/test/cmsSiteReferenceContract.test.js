/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module cms/test/cmsSiteReferenceContract @description Validates the service-only bounded CMS Site reference contract used by Store. @layer test @owner cms @override Extend when the CMS-owned safe Site projection changes. */
const assert = require('assert');
const properties = require('../config/properties').cms;
const routers = require('../src/router/routers').cms;
class NodicsError extends Error { constructor(code, message) { super(message || code); this.code = code; } }
global.CLASSES = { NodicsError };
global.CONFIG = { get: key => key === 'cms' ? properties : undefined };
const row = { code: 'electronicsSite', name: 'Electronics', catalog: 'electronicsContent', active: true, secret: 'hidden' };
let read, returned;
global.SERVICE = { DefaultCmsSiteService: { get: async request => {
    read = request;
    return returned || { code: 'SUC_FIND_00000', result: request.query.code === row.code ? [row] : [] };
} } };
const reference = require('../src/service/defaultCmsSiteReferenceService');

(async () => {
    assert.deepStrictEqual(routers.cmsReference.resolveSite.authTokenTypes, ['service']);
    assert.strictEqual(routers.cmsReference.resolveSite.apiExposure, 'moduleInternal');
    await assert.rejects(reference.resolve({ authData: { tokenType: 'access' }, body: { cmsSiteCode: 'electronicsSite' } }),
        error => error.code === 'ERR_CMS_00080');
    await assert.rejects(reference.resolve({ authData: { tokenType: 'service' }, body: { cmsSiteCode: 'bad code' } }),
        error => error.code === 'ERR_CMS_00081');
    let found = await reference.resolve({ tenant: 'tenantA', authData: { tokenType: 'service' }, body: { cmsSiteCode: 'electronicsSite' } });
    assert.deepStrictEqual(found, { found: true, site: { cmsSiteCode: 'electronicsSite', name: 'Electronics', catalogCode: 'electronicsContent' } });
    let missing = await reference.resolve({ tenant: 'tenantA', authData: { tokenType: 'service' }, body: { cmsSiteCode: 'missing' } });
    assert.deepStrictEqual(missing, { found: false, cmsSiteCode: 'missing' });
    const request = { tenant: 'tenantA', authData: { tenant: 'tenantA', tokenType: 'service' }, body: { cmsSiteCode: row.code } };
    const initializer = require('../../../../nodics.foundation/modules/nDatabase/database/src/service/procs/get/defaultModelsGetInitializerService');
    await reference.resolve(request);
    assert.equal(read.authData, request.authData);
    assert.deepEqual(read.query, { code: row.code, active: true });
    initializer.buildOptions.call({ LOG: { debug() {} } }, read, {}, { nextSuccess() {} });
    assert.equal(read.searchOptions.limit, 2);
    assert.equal(read.searchOptions.skip, 0);
    for (const invalid of [
        { result: [row] }, { code: 'ERR_FIND_00001', result: [] },
        { code: 'SUC_FIND_00000', acknowledged: false, result: [] },
        { code: 'SUC_FIND_00000', count: 2, result: [row] },
        { code: 'SUC_FIND_00000', result: [row, row] },
        ...[{ code: 'foreign' }, { tenant: 'other' }, { active: false }, { catalog: {} }].map(delta =>
            ({ code: 'SUC_FIND_00000', result: [{ ...row, ...delta }] }))
    ]) {
        returned = invalid;
        await assert.rejects(reference.resolve(request), { code: 'ERR_CMS_00119' });
    }
    read = undefined;
    global.CONFIG.get = () => ({ referenceLookup: { requireServiceToken: false, maximumResultCount: 999 } });
    for (const delta of [{ tenant: undefined }, { authData: { tokenType: 'service', tenant: 'other' } },
        { authData: { tokenType: 'access', tenant: 'tenantA' } }]) {
        await assert.rejects(reference.resolve({ ...request, ...delta }), { code: 'ERR_CMS_00080' });
    }
    assert.equal(read, undefined);
    console.log('CMS Site reference contract validated');
})().catch(error => { console.error(error); process.exit(1); });
