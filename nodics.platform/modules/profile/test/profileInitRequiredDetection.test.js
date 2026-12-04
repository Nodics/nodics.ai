/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module profile/test/profileInitRequiredDetection.test
 * @description Checks how Profile detects the need for initial data from the configured database.
 * @layer test
 * @owner profile
 * @override Extend the profile test fixtures and expectations when this owner contract changes.
 */

const assert = require('assert');

global.UTILS = {
    isArray: Array.isArray
};
global.CLASSES = {
    NodicsError: function NodicsError(code, message) {
        this.code = code;
        this.message = message;
    }
};

const profileService = require('../src/service/profile/defaultProfileService');

function createService() {
    return Object.assign({}, profileService, {
        LOG: {
            info: function () {}
        }
    });
}

function configureDatabase(collections, enterpriseResponse, employeeResponse) {
    global.SERVICE = {
        DefaultDatabaseConfigurationService: {
            getTenantDatabase: function () {
                return {
                    master: {
                        getCollectionList: function () {
                            return collections;
                        }
                    }
                };
            }
        }
    };
    global.NODICS = {
        getModels: function () {
            return {
                EnterpriseModel: {
                    getItems: function () {
                        return Promise.resolve(enterpriseResponse);
                    }
                },
                EmployeeModel: {
                    getItems: function () {
                        return Promise.resolve(employeeResponse);
                    }
                }
            };
        }
    };
    global.CONFIG = {
        get: function (key) {
            if (key === 'profileInitialization') return { requiredEmployeeLogins: ['admin', 'apiAdmin'] };
            if (key === 'defaultAuthDetail') return { loginId: 'separate-runtime-proof' };
            if (key === 'defaultTenant') return 'default';
            if (key === 'profileModuleName') return 'profile';
            return undefined;
        }
    };
}

async function isInitRequired(collections, enterpriseResponse, employeeResponse) {
    configureDatabase(collections, enterpriseResponse, employeeResponse);
    return createService().isInitRequired();
}

(async function () {
    assert.strictEqual(await isInitRequired([], undefined), true);
    assert.strictEqual(await isInitRequired(['EnterpriseModel'], { result: [{ code: 'default' }] }, { result: [{ loginId: 'admin' }] }), true);
    assert.strictEqual(await isInitRequired(['EnterpriseModel'], { result: [{ code: 'default' }] }, { result: [{ loginId: 'admin' }, { loginId: 'apiAdmin' }] }), false);
    assert.strictEqual(await isInitRequired(['EnterpriseModel'], { result: [] }), true);
    assert.strictEqual(await isInitRequired(['EnterpriseModel'], [{ code: 'default' }], [{ loginId: 'admin' }, { loginId: 'apiAdmin' }]), false);
    assert.strictEqual(await isInitRequired(['EnterpriseModel'], [{ code: 'default' }], []), true);
    for (const response of [{ failed: true, result: [] }, { result: [], count: 1 }, { result: [], data: [] }])
        await assert.rejects(isInitRequired(['EnterpriseModel'], response));
    for (const response of [{ result: [{ loginId: 'unselected' }] }, { result: [], count: 1 },
        { result: [{ loginId: 'admin' }, { loginId: 'admin' }] }, { code: 'SUC_UPD_00000', result: [] }])
        await assert.rejects(isInitRequired(['EnterpriseModel'], [{ code: 'default' }], response));
})().catch(error => {
    console.error(error);
    process.exit(1);
});
