/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module profile/test/principalRecursiveInterceptorContract.test
 * @description Verifies options and callback behavior through Customer and Employee recursive read and
 *   update interceptors.
 * @layer test
 * @owner profile
 * @override Extend the profile test fixtures and expectations when this owner contract changes.
 */

const assert = require('assert');

const employeeInterceptor = require('../src/service/interceptors/defaultEmployeeGetInterceptorService');
const enterpriseInterceptor = require('../src/service/interceptors/defaultEnterpriseUpdateInterceptorService');
const customerInterceptor = require('../src/service/interceptors/defaultCustomerGetInterceptorService');
global.SERVICE = {};

async function run(service, method, options) {
    const request = options === undefined ? {} : { options };
    await service[method](request, {});
    return request.options;
}

(async function () {
    assert.deepStrictEqual(await run(enterpriseInterceptor, 'enterprisePreSave'), { returnModified: true, recursive: true });
    assert.deepStrictEqual(await run(enterpriseInterceptor, 'enterprisePreSave', { insertOnly: true }),
        { insertOnly: true, returnModified: true, recursive: false });
    assert.deepStrictEqual(await run(enterpriseInterceptor, 'enterprisePreSave', { insertOnly: true, recursive: true }),
        { insertOnly: true, returnModified: true, recursive: true }, 'the database rejects an explicitly conflicting request');
    assert.deepStrictEqual(
        await run(employeeInterceptor, 'getEmployeeRecursive', undefined),
        { recursive: true },
        'employee reads should default to recursive when callers do not specify a preference',
    );
    assert.deepStrictEqual(
        await run(customerInterceptor, 'getCustomerRecursive', undefined),
        { recursive: true },
        'customer reads should default to recursive when callers do not specify a preference',
    );
    assert.deepStrictEqual(
        await run(employeeInterceptor, 'getEmployeeRecursive', { recursive: false }),
        { recursive: false },
        'employee reads must preserve explicit flat-read requests from Schema Workbench',
    );
    assert.deepStrictEqual(
        await run(customerInterceptor, 'getCustomerRecursive', { recursive: false }),
        { recursive: false },
        'customer reads must preserve explicit flat-read requests from Schema Workbench',
    );

    for (const [service, methods] of [
        [require('../src/service/interceptors/defaultCustomerUpdateInterceptorService'), ['customerPreUpdate', 'customerPreRemove']],
        [require('../src/service/interceptors/defaultEmployeeUpdateInterceptorService'), ['employeePreUpdate', 'employeePreRemove']],
    ]) {
        for (const method of methods) {
            assert.deepStrictEqual(await run(service, method), { returnModified: true }, method);
            assert.deepStrictEqual(await run(service, method, { recursive: false, returnModified: false }),
                { recursive: false, returnModified: false }, method);
        }
    }

    console.log('Profile principal recursive interceptor contract validated');
})().catch(error => {
    console.error(error);
    process.exit(1);
});
