/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module import/test/systemDataImportInitializerValidation.test
 * @description Checks preflight, caller context and validation failure propagation in the system import initializer.
 * @layer test
 * @owner import
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('assert');

global.UTILS = {
    isArray: Array.isArray
};
global.CLASSES = {
    DataImportError: function DataImportError(code, message) {
        this.code = code;
        this.message = message;
    }
};

const initializer = require('../src/service/system/defaultSystemDataImportInitializerService');

function createService() {
    return Object.assign({}, initializer, {
        LOG: {
            debug: function () {}
        }
    });
}

function validate(request) {
    let state = {};
    createService().validateRequest(request, {}, {
        error: function (_request, _response, error) {
            state.error = error;
        },
        nextSuccess: function () {
            state.success = true;
        }
    });
    return {
        request: request,
        state: state
    };
}

let missingModules = validate({});
assert.strictEqual(missingModules.state.error.code, 'ERR_IMP_00003');

let nonArrayModules = validate({
    modules: 'profile'
});
assert.strictEqual(nonArrayModules.state.error.code, 'ERR_IMP_00003');

let emptyModules = validate({
    modules: []
});
assert.strictEqual(emptyModules.state.error.code, 'ERR_IMP_00003');

let validModules = validate({
    modules: ['profile']
});
assert.strictEqual(validModules.state.success, true);
assert.deepStrictEqual(validModules.request.data, {});

global.NODICS = {
    isModuleActive: function (moduleName) {
        return moduleName === 'activeTarget';
    }
};
global.CONFIG = {
    get: function (key) {
        return key === 'runtimeIdentity' ? { remoteModules: [] } : undefined;
    }
};

let buildHeaderState = {};
let headerRequest = {
    data: {
        headerFiles: {
            mixedHeaders: [
                require.resolve('./fixtures/system-import/mixedTargetHeader.js')
            ]
        }
    },
    importRun: {
        summary: {
            enabledHeaders: 0,
            disabledHeaders: 0
        },
        headers: []
    }
};

createService().buildHeaderInstances(headerRequest, {}, {
    nextSuccess: function () {
        buildHeaderState.success = true;
    },
    error: function (_request, _response, error) {
        buildHeaderState.error = error;
    }
});

assert.strictEqual(buildHeaderState.success, true);
assert.deepStrictEqual(Object.keys(headerRequest.data.headers), ['activeTarget:activeData']);
assert.deepStrictEqual(headerRequest.data.headers['activeTarget:activeData'].options.userGroups, ['headerUserGroup']);
assert.strictEqual(headerRequest.importRun.summary.enabledHeaders, 1);
assert.strictEqual(headerRequest.importRun.summary.disabledHeaders, 1);
assert.strictEqual(headerRequest.importRun.headers[0].targetModule, 'activeTarget');

let remoteHeaderRequest = {
    data: { headerFiles: { mixedHeaders: [require.resolve('./fixtures/system-import/mixedTargetHeader.js')] } },
    importRun: { summary: { enabledHeaders: 0, disabledHeaders: 0 }, headers: [] }
};
global.CONFIG.get = key => key === 'runtimeIdentity' ? { remoteModules: ['inactiveTarget'] } : undefined;
createService().buildHeaderInstances(remoteHeaderRequest, {}, {
    nextSuccess: function () {},
    error: function (_request, _response, error) { throw error; }
});
assert.deepStrictEqual(Object.keys(remoteHeaderRequest.data.headers).sort(),
    ['activeTarget:activeData', 'inactiveTarget:inactiveData']);
assert.strictEqual(remoteHeaderRequest.importRun.summary.enabledHeaders, 2);
assert.strictEqual(remoteHeaderRequest.importRun.summary.disabledHeaders, 0);

for (const remoteModules of [['inactiveTarget', 'inactiveTarget'], ['bad/target'], Array(513).fill('inactiveTarget')]) {
    global.CONFIG.get = key => key === 'runtimeIdentity' ? { remoteModules: remoteModules } : undefined;
    assert.strictEqual(createService().isImportTargetAvailable('inactiveTarget'), false);
}
global.CONFIG.get = key => key === 'runtimeIdentity' ? { remoteModules: [] } : undefined;

let serviceTokenState = {};
let serviceTokenRequest = {
    authData: {
        userGroups: []
    },
    data: {
        headerFiles: {
            mixedHeaders: [
                require.resolve('./fixtures/system-import/mixedTargetHeader.js')
            ]
        }
    },
    importRun: {
        summary: {
            enabledHeaders: 0,
            disabledHeaders: 0
        },
        headers: []
    }
};

createService().buildHeaderInstances(serviceTokenRequest, {}, {
    nextSuccess: function () {
        serviceTokenState.success = true;
    },
    error: function (_request, _response, error) {
        serviceTokenState.error = error;
    }
});

assert.strictEqual(serviceTokenState.success, true);
assert.deepStrictEqual(serviceTokenRequest.data.headers['activeTarget:activeData'].options.userGroups, []);
assert.deepStrictEqual(serviceTokenRequest.authData.userGroups, []);

let overrideState = {};
let overrideRequest = {
    authData: {
        userGroups: ['requestUserGroup']
    },
    data: {
        headerFiles: {
            mixedHeaders: [
                require.resolve('./fixtures/system-import/mixedTargetHeader.js')
            ]
        }
    },
    importRun: {
        summary: {
            enabledHeaders: 0,
            disabledHeaders: 0
        },
        headers: []
    }
};

createService().buildHeaderInstances(overrideRequest, {}, {
    nextSuccess: function () {
        overrideState.success = true;
    },
    error: function (_request, _response, error) {
        overrideState.error = error;
    }
});

assert.strictEqual(overrideState.success, true);
assert.deepStrictEqual(overrideRequest.data.headers['activeTarget:activeData'].options.userGroups, ['requestUserGroup']);
