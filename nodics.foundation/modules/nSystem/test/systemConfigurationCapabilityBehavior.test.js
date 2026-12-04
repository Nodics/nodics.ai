/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module system/test/systemConfigurationCapabilityBehavior.test
 * @description Checks configuration read and patch operations across controller, facade, service and interceptors.
 * @layer test
 * @owner system
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('assert');

// @nodics-capability-behavior @nodics-area system
const changedConfigs = [];
const activationRequests = [];

global.CONFIG = {
    get: function (key) {
        if (key === 'defaultErrorCodes') {
            return {
                NodicsError: 'ERR_SYS_00000'
            };
        }
        if (key === 'returnErrorStack') {
            return false;
        }
        return undefined;
    },
    changeTenantProperties: function (config, tenant) {
        changedConfigs.push({ config, tenant });
    }
};

global.SERVICE = {
    DefaultRuntimeConfigurationActivationRequestService: {
        createActivationRequest: function (request) {
            activationRequests.push(request.activationRequest);
            return Promise.resolve({
                code: 'SUC_SYS_00000',
                message: 'Runtime configuration activation request created successfully',
                data: { approvalStatus: 'PENDING' }
            });
        }
    },
    DefaultStatusService: {
        get: function (code) {
            return {
                code: 500,
                message: 'Status message for ' + code
            };
        }
    }
};

global.UTILS = {
    isObject: function (value) {
        return value !== null && typeof value === 'object' && !Array.isArray(value);
    },
    isBlank: function (value) {
        return value === undefined || value === null || value === '' ||
            (Array.isArray(value) && value.length === 0) ||
            (this.isObject(value) && Object.keys(value).length === 0);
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
    NodicsError: require('../../nCommon/src/lib/nodicsError')
};

global.FACADE = {
    DefaultConfigurationFacade: require('../src/facade/config/defaultConfigurationFacade')
};

global.SERVICE.DefaultConfigurationService = require('../src/service/config/defaultConfigurationService');

const controller = require('../src/controller/config/defaultConfigurationController');

(async function () {
    let request = {
        tenant: 'electronicsTenant',
        httpRequest: {
            body: {
                featureFlags: {
                    searchEnabled: true
                }
            }
        }
    };

    let response = await controller.changeConfig(request);
    assert.strictEqual(response.code, 'SUC_SYS_00000');
    assert.strictEqual(response.data.approvalStatus, 'PENDING');
    assert.deepStrictEqual(request.config, {
        featureFlags: {
            searchEnabled: true
        }
    });
    assert.deepStrictEqual(changedConfigs, [], 'Direct configuration endpoint must not mutate tenant properties');
    assert.deepStrictEqual(activationRequests, [{
        configurationType: 'propertyConfiguration',
        configurationCode: 'tenantProperties',
        moduleName: 'system',
        configuration: {
            featureFlags: {
                searchEnabled: true
            }
        },
        requestReason: undefined
    }]);

    let emptyConfigError;
    try {
        await controller.changeConfig({
            tenant: 'electronicsTenant',
            httpRequest: {
                body: {}
            }
        });
    } catch (error) {
        emptyConfigError = error;
    }
    assert(emptyConfigError instanceof global.CLASSES.NodicsError);
    assert.strictEqual(emptyConfigError.code, 'ERR_SYS_00001');

    const declaration = require('../src/interceptors/interceptors').preSaveConfiguration;
    const hooks = require('../src/service/interceptors/defaultConfigurationSaveInterceptorService');
    const registry = require('../../nCommon/src/service/config/defaultInterceptorConfigurationService');
    const arranged = registry.arrangeByTigger({ preSaveConfiguration: { ...declaration } });
    assert.equal(arranged.preSave[0].handler, 'DefaultConfigurationSaveInterceptorService.mergeExisting');
    const record = Object.freeze({ code: 'customerRecord', config: 'stored as authored' });
    const ordinarySave = Object.freeze({ tenant: request.tenant, model: record });
    let singletonReads = 0;
    global.SERVICE.DefaultConfigurationService.get = () => {
        singletonReads++;
        throw new Error('Ordinary configuration models have no runtime activation lookup');
    };
    try {
        assert.equal(await hooks.mergeExisting(ordinarySave, {}), true);
        assert.equal(singletonReads, 0);
        assert.equal(ordinarySave.model, record);
        assert.equal(activationRequests.length, 1);
        assert.deepEqual(changedConfigs, []);
    } finally {
        delete global.SERVICE.DefaultConfigurationService.get;
    }
    const listeners = require('../src/event/listeners').common;
    assert.deepEqual(Object.values(listeners).map(entry => entry.event), ['runtimeConfigurationChanged']);
    assert.equal(global.SERVICE.DefaultConfigurationService.handleConfigurationChangeEvent, undefined);
    console.log('System configuration capability behavior validated');
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
