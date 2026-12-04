/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module import/test/dataReleaseControllerRouteTypeContract
 * @description Verifies that route-owned Init, Core, and Sample catalogue endpoints preserve their data type before delegating to the release facade.
 * @layer test
 * @owner import
 * @override Project modules may add route-specific release catalogue tests, but must not allow fixed routes to return mixed release types.
 */

const assert = require('assert');
const controller = require('../src/controller/release/defaultDataReleaseController');

const observed = [];
const preflight = [];
global.FACADE = {
    DefaultDataReleaseFacade: {
        getCatalogue: request => {
            observed.push(request.dataType);
            return Promise.resolve({ code: 'SUC_IMP_00000', data: [] });
        },
        preflight: request => {
            preflight.push(request.releaseRequest);
            return Promise.resolve({ code: 'SUC_IMP_00000', data: [] });
        }
    }
};

(async function () {
    await controller.getInitCatalogue({ httpRequest: { query: {} } });
    await controller.getCoreCatalogue({ httpRequest: { query: {} } });
    await controller.getSampleCatalogue({ httpRequest: { query: {} } });
    await controller.getCatalogue({ httpRequest: { query: { dataType: 'core' } } });
    await controller.preflightInit({ httpRequest: { body: { releaseCodes: ['module:init'] } } });
    await controller.preflightCore({ httpRequest: { body: { releaseCodes: ['module:core'] } } });
    await controller.preflightSample({ httpRequest: { body: { releaseCodes: ['module:sample'] } } });

    assert.deepStrictEqual(observed, ['init', 'core', 'sample', 'core']);
    assert.deepStrictEqual(preflight.map(request => request.dataType), ['init', 'core', 'sample']);
    assert.deepStrictEqual(preflight.map(request => request.releaseCodes[0]), ['module:init', 'module:core', 'module:sample']);
    await verifyGovernedDispatch();
    console.log('Data release controller route type contract validated');
})().catch(error => {
    console.error(error);
    process.exit(1);
});

async function verifyGovernedDispatch() {
    const release = require('../src/service/release/defaultDataReleaseService');
    const owner = require('../../../../nRouter/src/service/request/defaultRequestHandlerPipelineService');
    const secured = require('../../../../nRouter/src/service/request/defaultSecuredRequestPipelineService');
    const operation = require('../../../../nRouter/src/service/router/defaultRouterOperationService');
    const routes = require('../src/router/routers').import.dataReleases;
    const registered = Object.fromEntries(['preflightSample', 'executeSample'].map(name => {
        const routeName = ('import_dataReleases_' + name).toLowerCase();
        return [routeName, { ...routes[name], active: true, moduleName: 'import', method: 'post', routerName: routeName }];
    }));
    let exposed = true, local = true, allowToken = true, authorizeTenant = true, alterActor = false;
    const auth = { principalType: 'human', tokenType: 'access', tenant: 'tenant-a',
        entCode: 'enterprise-a', loginId: 'operator', authVersion: 7, userGroups: ['userGroup'],
        permissions: ['import.release.validate', 'import.sample.run'] };
    const calls = [];
    global.CLASSES = {
        NodicsError: class extends Error {
            constructor(code, message) { super(message || code); this.code = code; }
        }
    };
    global.CONFIG = { get: key => ({
        apiExposure: { categories: { dataImport: { enabled: exposed } } },
        routeActionAuthorization: { enabled: true, strict: true },
        profile: { tenantProvisioning: { enabled: true } },
    })[key] };
    global.UTILS = { isBlank: value => value == null || value === '' };
    global.NODICS = { getRouter: (name, module) => module === 'import' && registered[name] };
    global.CONTROLLER = { DefaultDataReleaseController: controller };
    global.SERVICE = {
        DefaultDataReleaseService: release,
        DefaultModuleService: { isLocalModuleActive: module => module === 'import' && local },
        DefaultRequestHandlerPipelineService: owner,
        DefaultSecuredRequestPipelineService: secured,
        DefaultRouterOperationService: operation,
        DefaultAuthorizationProviderService: {
            authorizeToken: async ({ authToken, moduleName, router, authData }) => {
                assert.equal(authToken, 'operator.jwt.proof');
                assert.equal(moduleName, 'import');
                assert.ok(Object.values(registered).includes(router));
                assert.equal(authData, undefined);
                if (!allowToken) throw new Error('expired or revoked');
                return { code: 'SUC_SYS_00000', result: structuredClone(auth) };
            },
        },
        DefaultLoggerService: { inheritRequestPrivacy() {}, hasPrivateCaptureProtection: () => false },
        DefaultEnterpriseHandlerService: {
            ensureAuthenticatedEnterprise: async request => {
                assert.equal(request.tenant, auth.tenant);
                assert.equal(request.authData.entCode, auth.entCode);
                if (alterActor) request.authData.entCode = "foreign";
                return authorizeTenant;
            }
        },
    };
    global.FACADE = {
        DefaultDataReleaseFacade: Object.fromEntries(['preflight', 'execute'].map(mode => [mode, async request => {
            calls.push({ mode, request });
            return { code: 'SUC_IMP_00000', data: { dataType: request.releaseRequest.dataType } };
        }])),
    };
    const originalRequest = () => ({
        tenant: auth.tenant, entCode: auth.entCode, authData: structuredClone(auth),
        httpRequest: { headers: { authorization: 'Bearer operator.jwt.proof', 'x-enterprise-code': auth.entCode } },
    });
    const invoke = (extra = {}) => release.dispatchGovernedRelease({
        originalRequest: originalRequest(), authorization: 'Bearer operator.jwt.proof', dataType: 'sample',
        mode: 'preflight', releaseRequest: { releaseCodes: ['owner:sample'], expectedReleases: { 'owner:sample': '0.0.1' } },
        ...extra,
    });
    const denied = async (extra = {}) => assert.rejects(invoke(extra), { code: 'ERR_AUTH_00003' });

    assert.deepStrictEqual((await invoke()).data, { dataType: 'sample' });
    assert.deepStrictEqual(calls[0].request.authData, auth);
    const executionCode = 'releaseExecution_' + 'a'.repeat(64);
    await invoke({ mode: 'execute', idempotencyKey: 'setup:group:exact',
        releaseRequest: { releaseCodes: ['owner:sample'], continuation: true, executionCode } });
    assert.strictEqual(calls[1].request.httpRequest.headers['idempotency-key'], 'setup:group:exact');
    assert.strictEqual(calls[1].request.idempotencyKey, 'setup:group:exact');
    assert.strictEqual(calls[1].request.releaseRequest.executionCode, executionCode);
    const canonicalWhitespace = originalRequest();
    canonicalWhitespace.httpRequest.headers.authorization = 'bEaReR \t   operator.jwt.proof';
    assert.ok(await invoke({ originalRequest: canonicalWhitespace,
        authorization: canonicalWhitespace.httpRequest.headers.authorization }));

    const foreignTenant = originalRequest(); foreignTenant.tenant = 'other';
    await denied({ originalRequest: foreignTenant });
    const foreignEnterprise = originalRequest(); foreignEnterprise.httpRequest.headers['x-enterprise-code'] = 'other';
    await denied({ originalRequest: foreignEnterprise });
    const fabricatedGrants = originalRequest(); fabricatedGrants.authData.permissions.push('import.init.run');
    await denied({ originalRequest: fabricatedGrants });
    const conflictingAuth = originalRequest(); conflictingAuth.httpRequest.headers.Authorization = 'Bearer another.jwt.proof';
    await denied({ originalRequest: conflictingAuth });
    await denied({ authorization: 'Bearer another.jwt.proof' });
    allowToken = false; await denied(); allowToken = true;
    auth.principalType = 'service'; await denied(); auth.principalType = 'human';
    auth.tokenType = 'refresh'; await denied(); auth.tokenType = 'access';
    auth.userGroups = []; await denied(); auth.userGroups = ['userGroup'];
    auth.permissions = ['import.release.validate']; await denied({ mode: 'execute' });
    auth.permissions = ['import.core.run']; assert.ok(await invoke(), 'preflight retains the effective alternate route permission');
    exposed = false; await denied(); exposed = true;
    local = false; await denied(); local = true;
    authorizeTenant = false; await denied(); authorizeTenant = true;
    alterActor = true; await denied(); alterActor = false;
    registered.import_datareleases_preflightsample.active = false;
    await denied(); registered.import_datareleases_preflightsample.active = true;
    registered.import_datareleases_preflightsample.requestPrivacy = { sensitive: true };
    await denied(); delete registered.import_datareleases_preflightsample.requestPrivacy;
    await assert.rejects(invoke({ releaseRequest: { releaseCodes: ['owner:sample'], forceCurrent: true } }),
        { code: 'ERR_IMP_00003' });
    await assert.rejects(invoke({ releaseRequest: { releaseCodes: [] } }), { code: 'ERR_IMP_00003' });
    assert.equal(calls.length, 4);
}
