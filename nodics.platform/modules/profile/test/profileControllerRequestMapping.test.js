/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module profile/test/profileControllerRequestMapping.test
 * @description Checks controller mapping of original customer requests and employee authentication inputs.
 * @layer test
 * @owner profile
 * @override Extend the profile test fixtures and expectations when this owner contract changes.
 */

const assert = require('assert');
const path = require('path');
const repositoryRoot = path.resolve(__dirname, '../../../..');

// @nodics-capability-behavior @nodics-area profile
global.CONFIG = {
    get: function (key) {
        if (key === 'defaultTenant') {
            return 'defaultTenant';
        }
        if (key === 'defaultErrorCodes') {
            return {
                NodicsError: 'ERR_SYS_00000'
            };
        }
        return undefined;
    }
};

global.SERVICE = {
    DefaultStatusService: {
        get: function (code) {
            return {
                code: 500,
                message: 'Status message for ' + code
            };
        }
    },
    DefaultAuthenticationProviderService: {
        rotateRefreshToken: function (request) {
            calls.push({ operation: 'rotateRefreshToken', request });
            return Promise.resolve({ authToken: 'rotated-access-token', refreshToken: 'rotated-refresh-token' });
        },
        revokeSession: function (request) {
            calls.push({ operation: 'revokeSession', request });
            return Promise.resolve(true);
        }
    },
    DefaultBrowserSessionService: {
        start: function (request, tokens) {
            calls.push({ operation: 'startBrowserSession', request, tokens });
            return Promise.resolve({
                authToken: tokens.authToken,
                loginId: request.loginId
            });
        }
    },
    DefaultAuthorizationProviderService: {
        authorizeToken: function (request) {
            calls.push({ operation: 'authorizeToken', request });
            return Promise.resolve({ code: 'SUC_AUTH_TOKEN' });
        }
    }
};

global.UTILS = {
    isBlank: function (value) {
        return value === undefined || value === null || value === '' ||
            (Array.isArray(value) && value.length === 0) ||
            (value !== null && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === 0);
    },
    isObject: function (value) {
        return value !== null && typeof value === 'object' && !Array.isArray(value);
    },
    extractFromError: function (error, message, defaultCode) {
        return {
            code: defaultCode,
            name: error.name,
            responseCode: global.SERVICE.DefaultStatusService.get(defaultCode).code,
            message: message ? error.message + ' : ' + message : error.message,
            stack: error.stack
        };
    },
    extractFromMessage: function (message, defaultCode) {
        return {
            code: defaultCode,
            responseCode: global.SERVICE.DefaultStatusService.get(defaultCode).code,
            message: message
        };
    }
};

global.CLASSES = {
    NodicsError: require(path.join(repositoryRoot, 'nodics.foundation/modules/nCommon/src/lib/nodicsError'))
};

const calls = [];
global.FACADE = {
    DefaultAuthenticationProviderFacade: {
        authenticateEmployee: function (request) {
            calls.push({ operation: 'authenticateEmployee', request });
            return Promise.resolve({
                code: 'SUC_AUTH_EMPLOYEE',
                result: {
                    authToken: 'employee-access-token',
                    refreshToken: 'employee-refresh-token'
                }
            });
        },
        authenticateCustomer: function (request) {
            calls.push({ operation: 'authenticateCustomer', request });
            return Promise.resolve({ code: 'SUC_AUTH_CUSTOMER' });
        }
    },
    DefaultInternalAuthenticationProviderFacade: {
        getInternalAuthToken: function (request) {
            calls.push({ operation: 'getInternalAuthToken', request });
            return Promise.resolve({ code: 'SUC_INTERNAL_TOKEN' });
        }
    },
    DefaultEnterpriseFacade: {
        getRuntimeEnterprise: async function (request) {
            if (!request.authData?.runtimeScope) throw new CLASSES.NodicsError('ERR_AUTH_00003');
            calls.push({ operation: 'getEnterprise', request });
            return Promise.resolve({ code: 'SUC_ENTERPRISE_GET' });
        }
    },
    DefaultTenantFacade: {
        get: function (request) {
            calls.push({ operation: 'getTenants', request });
            return Promise.resolve({ code: 'SUC_TENANT_GET' });
        }
    },
    DefaultCustomerFacade: {
        isCustomerExist: function (request) {
            calls.push({ operation: 'isCustomerExist', request });
            return Promise.resolve({ code: 'SUC_CUSTOMER_EXISTS' });
        },
        signUp: function (request) {
            calls.push({ operation: 'signUp', request });
            return Promise.resolve({ code: 'SUC_CUSTOMER_SIGNUP' });
        }
    }
};

function httpRequest(headers, body, params) {
    return {
        body: body || {},
        params: params || {},
        get: function (key) {
            return headers[key];
        }
    };
}

const authController = require('../src/controller/authentication/defaultAuthenticationProviderController');
const internalAuthController = require('../src/controller/authentication/defaultInternalAuthenticationProviderController');
const enterpriseController = require('../src/controller/enterprise/defaultEnterpriseController');
const tenantController = require('../src/controller/tenant/defaultTenantController');
const customerController = require('../src/controller/customer/DefaultCustomerController');
const authorizationController = require('../src/controller/authorization/defaultAuthorizationProviderController');

(async function () {
    let employeeRequest = {
        httpRequest: httpRequest({}, {
            loginId: 'employee@example.com',
            password: 'secret',
            source: 'admin'
        })
    };
    await authController.authenticateEmployee(employeeRequest);
    assert.strictEqual(employeeRequest.loginId, 'employee@example.com');
    assert.strictEqual(employeeRequest.password, 'secret');
    assert.strictEqual(employeeRequest.source, 'admin');

    let browserRequest = {
        httpRequest: httpRequest({}, {
            loginId: 'browser@example.com',
            password: 'secret'
        })
    };
    let browserResponse = await authController.authenticateEmployeeBrowser(browserRequest);
    let browserStart = calls.find(call => call.operation === 'startBrowserSession');
    assert.deepStrictEqual(browserStart.tokens, {
        authToken: 'employee-access-token',
        refreshToken: 'employee-refresh-token'
    });
    assert.strictEqual(browserResponse.result.authToken, 'employee-access-token');
    assert.strictEqual(browserResponse.result.loginId, 'browser@example.com');

    let customerAuthRequest = {
        httpRequest: httpRequest({}, {
            loginId: 'customer@example.com',
            password: 'secret',
            source: 'web'
        })
    };
    await authController.authenticateCustomer(customerAuthRequest);
    assert.strictEqual(customerAuthRequest.loginId, 'customer@example.com');
    assert.strictEqual(customerAuthRequest.password, 'secret');
    assert.strictEqual(customerAuthRequest.source, 'web');

    let refreshTokenRequest = {
        httpRequest: httpRequest({}, {
            refreshToken: 'refresh-token'
        })
    };
    let refreshTokenResponse = await authController.refreshToken(refreshTokenRequest);
    assert.strictEqual(refreshTokenRequest.refreshToken, 'refresh-token');
    assert.strictEqual(refreshTokenResponse.code, 'SUC_AUTH_00000');
    assert.strictEqual(refreshTokenResponse.result.authToken, 'rotated-access-token');

    let logoutRequest = {
        authData: {
            jti: 'access-token-id'
        },
        httpRequest: httpRequest({}, {
            refreshToken: 'refresh-token'
        })
    };
    let logoutResponse = await authController.logout(logoutRequest);
    assert.strictEqual(logoutRequest.refreshToken, 'refresh-token');
    assert.strictEqual(logoutResponse.code, 'SUC_AUTH_00000');
    assert.strictEqual(logoutResponse.result, true);

    let internalTokenRequest = {
        httpRequest: httpRequest({}, {}, {
            tntCode: 'electronicsTenant'
        })
    };
    await internalAuthController.getInternalAuthToken(internalTokenRequest);
    assert.strictEqual(internalTokenRequest.tenant, 'electronicsTenant');

    const enterpriseRequest = {
        entCode: 'electronics',
        tenant: 'electronicsTenant',
        authData: { tokenType: 'service', runtimeScope: { instanceCode: 'unit' } },
        httpRequest: httpRequest({})
    };
    await enterpriseController.getEnterprise(enterpriseRequest);
    assert.strictEqual(calls.at(-1).request, enterpriseRequest);
    assert.equal(enterpriseRequest.query, undefined);
    assert.equal(enterpriseRequest.options, undefined);
    await assert.rejects(enterpriseController.getEnterprise({ ...enterpriseRequest, authData: { tokenType: 'service' } }),
        error => error.code === 'ERR_AUTH_00003');
    const deliveryError = new Error('response delivery failed');
    const enterpriseRefusals = [];
    const callback = error => { enterpriseRefusals.push(error); return Promise.reject(deliveryError); };
    FACADE.DefaultEnterpriseFacade.resolveRuntimeEnterprise = async () => ({ result: 'verified' });
    await assert.rejects(enterpriseController.resolveRuntimeEnterprise(enterpriseRequest, callback), error => error === deliveryError);
    await assert.rejects(enterpriseController.getEnterprise({}, callback), error => error === deliveryError);
    assert.strictEqual(enterpriseRefusals.length, 2);
    assert.strictEqual(enterpriseRefusals[0], null);
    assert.strictEqual(enterpriseRefusals[1].code, 'ERR_AUTH_00003');

    let tenantRequest = {
        tenant: 'defaultTenant',
        httpRequest: httpRequest({})
    };
    await tenantController.getTenants(tenantRequest);

    let customerExistRequest = {
        tenant: 'electronicsTenant',
        enterpriseCode: 'electronics',
        authData: { tenant: 'electronicsTenant' },
        httpRequest: httpRequest({}, {
            loginId: 'customer@example.com',
            enterpriseCode: 'other',
            tenant: 'other',
            authData: { isSystem: true }
        })
    };
    await customerController.isCustomerExist(customerExistRequest);
    assert.deepStrictEqual(customerExistRequest.authData, { tenant: 'electronicsTenant' });
    await assert.rejects(customerController.isCustomerExist({ httpRequest: httpRequest({}, { loginId: {} }) }),
        error => error.code === 'ERR_PRFL_00003');
    assert.strictEqual(customerExistRequest.loginId, 'customer@example.com');
    assert.strictEqual(customerExistRequest.enterpriseCode, 'electronics');
    assert.strictEqual(customerExistRequest.tenant, 'electronicsTenant');

    let customerSignUpRequest = {
        tenant: 'electronicsTenant',
        httpRequest: httpRequest({}, {
            loginId: 'new.customer@example.com',
            profile: {
                firstName: 'New'
            }
        })
    };
    await customerController.signUp(customerSignUpRequest);
    assert.deepStrictEqual(customerSignUpRequest.model, {
        loginId: 'new.customer@example.com',
        profile: {
            firstName: 'New'
        }
    });

    let authorizeTokenRequest = {
        httpRequest: httpRequest({}, {
            authToken: 'jwt-token'
        })
    };
    await authorizationController.authorizeToken(authorizeTokenRequest);
    assert.strictEqual(authorizeTokenRequest.authToken, 'jwt-token');

    assert.deepStrictEqual(calls.map(call => call.operation), [
        'authenticateEmployee',
        'authenticateEmployee',
        'startBrowserSession',
        'authenticateCustomer',
        'rotateRefreshToken',
        'revokeSession',
        'getInternalAuthToken',
        'getEnterprise',
        'getTenants',
        'isCustomerExist',
        'signUp',
        'authorizeToken'
    ]);

    console.log('Profile controller request mapping validated');
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
