/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nFacade/test/maintenanceExtensionContract.test
 * @description Covers the case “maintenance facades require the matching active service extension”.
 * @layer test
 * @owner nFacade
 * @override Add project-specific cases in the contributing module’s test suite.
 */
// @nodics-capability-behavior @nodics-area system
const assert = require('node:assert/strict');
const test = require('node:test');

const hooks = [
    ['DefaultAPIKeyService', 'updateAPIKey', require('../src/facade/apikey/defaultAPIKeyFacade')],
    ['DefaultInterceptorService', 'refreshInterceptors', require('../src/facade/interceptor/defaultInterceptorFacade')],
    ['DefaultValidatorService', 'refreshValidators', require('../src/facade/validator/defaultValidatorFacade')]
];

test('maintenance facades require the matching active service extension', async () => {
    const originalServices = global.SERVICE;
    const originalClasses = global.CLASSES;
    class NodicsError extends Error {
        constructor(code, message) { super(message); this.code = code; }
    }
    global.CLASSES = { NodicsError };
    try {
        for (const [owner, operation, facade] of hooks) {
            const request = { tenant: 'dedicated', authData: { principalId: 'operator' } };
            global.SERVICE = {};
            await assert.rejects(facade[operation](request), { code: 'ERR_SYS_00002' });
            const selected = { rotateServiceKey: assert.fail, loadValidators: assert.fail, loadRawInterceptors: assert.fail };
            global.SERVICE[owner] = selected;
            await assert.rejects(facade[operation](request), { code: 'ERR_SYS_00002' });
            selected[operation] = true;
            await assert.rejects(facade[operation](request), { code: 'ERR_SYS_00002' });
            selected[operation] = async function (value) {
                assert.equal(this, selected);
                assert.equal(value, request);
                return value;
            };
            assert.equal(await facade[operation](request), request);
            const denial = new Error('denied by owner');
            selected[operation] = async () => { throw denial; };
            await assert.rejects(facade[operation](request), error => error === denial);
        }
    } finally {
        if (originalServices === undefined) delete global.SERVICE;
        else global.SERVICE = originalServices;
        if (originalClasses === undefined) delete global.CLASSES;
        else global.CLASSES = originalClasses;
    }
});
