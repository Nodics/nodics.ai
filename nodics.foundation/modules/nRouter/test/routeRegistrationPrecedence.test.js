/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const assert = require('node:assert/strict');
const test = require('node:test');
const routerService = require('../src/service/router/defaultRouterService');

/**
 * @module nRouter/test/routeRegistrationPrecedence
 * @description Proves explicit owner routes bind before generated and generic fallback routes.
 * @layer test
 * @owner router
 * @override Later modules may contribute routes, but their explicit routes retain precedence over shared fallbacks.
 */

test('explicit module routes bind before schema and common parameter fallbacks', () => {
    const previous = {
        NODICS: global.NODICS,
        UTILS: global.UTILS,
        prepareDefaultRouter: routerService.prepareDefaultRouter,
        prepareRouter: routerService.prepareRouter
    };
    const calls = [];
    const moduleObject = {
        metaData: { prefix: 'profile' },
        rawSchema: {
            participant: {
                service: { enabled: true },
                router: { enabled: true }
            }
        }
    };

    global.NODICS = {
        isModuleActive: () => true,
        getModules: () => ({ profile: moduleObject })
    };
    global.UTILS = {
        isBlank: value => !value || Object.keys(value).length === 0
    };
    routerService.prepareDefaultRouter = options => calls.push(`schema:${options.alias}`);
    routerService.prepareRouter = options => calls.push(options.routerDef.key);

    try {
        routerService.activateRouters({}, moduleObject, 'profile', {
            default: {
                schemaOperations: {
                    inspect: { accessGroups: ['userGroup'] }
                }
            },
            common: {
                searchFallback: {
                    search: {
                        accessGroups: ['userGroup'],
                        key: '/:indexName/search'
                    }
                }
            },
            profile: {
                participantDirectory: {
                    search: {
                        accessGroups: ['customerUserGroup'],
                        key: '/participants/search'
                    }
                }
            }
        });

        assert.deepEqual(calls, [
            '/participants/search',
            'schema:participant',
            '/:indexName/search'
        ]);
    } finally {
        routerService.prepareDefaultRouter = previous.prepareDefaultRouter;
        routerService.prepareRouter = previous.prepareRouter;
        global.NODICS = previous.NODICS;
        global.UTILS = previous.UTILS;
    }
});

test('configured routes with the same leaf name keep group-qualified runtime identities', () => {
    const previous = {
        NODICS: global.NODICS,
        CONFIG: global.CONFIG,
        SERVICE: global.SERVICE,
        _: global._
    };
    const registered = new Map();
    const bound = [];

    global._ = require('lodash');
    global.CONFIG = {
        get: key => key === 'servers' ? { options: { contextRoot: 'nodics' } } : {}
    };
    global.NODICS = {
        addRouter: (name, definition) => registered.set(name, definition)
    };
    global.SERVICE = {
        DefaultRouterOperationService: {
            get: (moduleRouter, definition) => bound.push(definition)
        }
    };

    try {
        routerService.prepareRouter({
            groupName: 'participation',
            routerName: 'wallet',
            routerDef: {
                key: '/participant/wallet', method: 'GET',
                accessGroups: ['customerUserGroup'], controller: 'ParticipantController'
            },
            urlPrefix: 'loyaltyApi', moduleName: 'loyaltyApi', moduleRouter: {}
        });
        routerService.prepareRouter({
            groupName: 'internal',
            routerName: 'wallet',
            routerDef: {
                key: '/wallets/:walletCode', method: 'GET',
                accessGroups: ['serviceAccountUserGroup'], controller: 'InternalController'
            },
            urlPrefix: 'loyaltyApi', moduleName: 'loyaltyApi', moduleRouter: {}
        });

        assert.deepEqual([...registered.keys()], [
            'loyaltyapi_participation_wallet',
            'loyaltyapi_internal_wallet'
        ]);
        assert.equal(bound[0].controller, 'ParticipantController');
        assert.equal(bound[1].controller, 'InternalController');
        assert.notEqual(bound[0].routerName, bound[1].routerName);
    } finally {
        global.NODICS = previous.NODICS;
        global.CONFIG = previous.CONFIG;
        global.SERVICE = previous.SERVICE;
        global._ = previous._;
    }
});


function useRouteTestGlobals(t) {
    const globals = Object.fromEntries(['NODICS', 'CONFIG', 'SERVICE', 'CLASSES', '_', 'UTILS'].map(key => [key, Object.getOwnPropertyDescriptor(global, key)]));
    const strings = Object.getOwnPropertyDescriptors(String.prototype);
    t.after(() => {
        for (const [key, descriptor] of Object.entries(globals)) {
            if (descriptor) Object.defineProperty(global, key, descriptor);
            else delete global[key];
        }
        for (const key of ['toUpperCaseEachWord', 'toUpperCaseFirstChar', 'toLowerCaseFirstChar', 'toLowerCaseEachWord']) {
            if (strings[key]) Object.defineProperty(String.prototype, key, strings[key]);
            else delete String.prototype[key];
        }
    });
    require('../../nConfig/config/prescripts').addStringCamelCaseFunction();
}

test('route help follows the registered receiver, method and public examples', t => {
    const pipeline = require('../src/service/request/defaultRequestHandlerPipelineService');
    const routes = [];
    useRouteTestGlobals(t);
    global.NODICS = { addRouter: (name, definition) => routes.push(definition) };
    global.CONFIG = { get: key => key === 'servers' ? { options: { contextRoot: 'partner' } } : {} };
    global.CLASSES = { NodicsError: Error };
    global._ = require('lodash');
    global.SERVICE = { DefaultRouterOperationService: { get() {}, delete() {} } };
    const register = route => {
        routerService.prepareRouter({ groupName: 'owner', routerName: 'example', moduleName: 'selected', urlPrefix: 'shop',
            routerDef: { ...route, apiVersion: 'v7' }, moduleRouter: {} });
        return routes.at(-1);
    };
    const help = (router, expected = 'stop') => {
        const request = { router, originalUrl: '/irrelevant?help', httpRequest: { get: () => assert.fail('request Host must not be used') } };
        const response = {};
        let branch;
        pipeline.helpRequest(request, response, { stop: () => { branch = 'stop'; }, nextSuccess: () => { branch = 'next'; },
            error: (req, res, err) => { branch = 'error'; assert.equal(err.message, 'ERR_HLP_00000'); } });
        assert.equal(branch, expected);
        return response.success?.result;
    };

    const schema = require('../src/router/routers').default.schemaOperations.remove;
    routerService.prepareDefaultRouter({ routers: { default: { schemaOperations: { remove: { ...schema, apiVersion: 'v2' } } } },
        schemaObject: {}, schemaName: 'item', alias: 'StoreItems', moduleName: 'selected', urlPrefix: 'shop', moduleRouter: {} });
    assert.equal(help(routes.at(-1)).url, '/partner/shop/v2/storeitems');
    assert.equal(help(routes.at(-1)).method, 'DELETE');
    assert.deepEqual(help(routes.at(-1)).body, schema.help.body);

    const cms = require('../../../../nodics.wcms/modules/cms/src/router/routers').cms.cmsDelivery;
    for (const [route, path] of [[cms.resolvePublicPage, '/home'], [cms.resolveAuthenticatedPage, '/account']]) {
        const result = help(register(route));
        const url = new URL(result.url, 'https://example.invalid');
        assert.equal(url.pathname, '/partner/shop/v7' + route.key);
        assert.deepEqual(Object.fromEntries(url.searchParams), { site: 'siteCode', path, locale: 'en', channel: 'web' });
    }
    const asset = require('../../nSystem/src/router/routers').system.apiContracts.getSwaggerAsset;
    assert.equal(help(register(asset)).url, '/partner/shop/v7/contract/swagger/asset/swagger-ui.css');
    const custom = { ...asset, help: { ...asset.help, url: '/customer-example?x=1', method: 'EXAMPLE' } };
    assert.deepEqual(help(register(custom)), custom.help);
    const named = { ...asset, help: { parameters: {
        assetName: { in: 'path', example: 'sample asset.svg' }, filter: { example: 'A&B' }, testHeader: { in: 'header', example: 'unused' }
    } } };
    assert.equal(help(register(named)).url, '/partner/shop/v7/contract/swagger/asset/sample%20asset.svg?filter=A%26B');
    assert.equal(help(register({ ...asset, help: undefined }), 'error'), undefined);
    assert.equal(Object.hasOwn(asset.help, 'url'), false);
});

test('live schema registration follows its receiver and revokes stale generated bindings', t => {
    useRouteTestGlobals(t);
    const router = require('../src/service/router/defaultRouterService');
    const operation = require('../src/service/router/defaultRouterOperationService');
    const schema = { service: { enabled: true }, router: { enabled: true, target: 'receiver', alias: 'entries',
        groups: { schemaOperations: true, commonGetterOperation: false } } };
    const modules = { origin: { metaData: {}, rawSchema: { item: schema } },
        receiver: { metaData: { prefix: 'consumer' }, moduleRouter: {}, routers: {} } };
    const template = { secured: true, accessGroups: ['userGroup'], method: 'GET', key: '/schemaName', controller: 'DefaultctrlName', operation: 'get' };
    const raw = { default: { schemaOperations: { governed: template }, commonGetterOperation: { historical: template } } };
    const attached = [];
    let dispatched = 0, denied = 0;
    global.NODICS = { getModules: () => modules, getModule: name => modules[name],
        isModuleActive: name => Boolean(modules[name]), getRouter: (id, m) => modules[m].routers?.[id],
        addRouter: (id, value, m) => { modules[m].routers[id] = value; } };
    global.CONFIG = { get: key => key === 'servers' ? { options: { contextRoot: 'native' } } : {} };
    global.UTILS = { isRouterEnabled: name => Boolean(modules[name]) };
    global.SERVICE = { DefaultRouterService: router, DefaultRouterConfigurationService: { getRawRouters: () => raw },
        DefaultRouterOperationService: { get: (mount, route) => { assert.equal(mount, modules.receiver.moduleRouter); attached.push(route); } },
        DefaultLoggerService: { isSensitiveRequest: () => false }, DefaultRequestHandlerService: { startRequestHandler: () => { dispatched++; } } };
    const boundOperation = { ...operation, sendRouterError: () => { denied++; } };
    router.registerRuntimeSchemaRoutes('origin', 'item');
    router.registerRuntimeSchemaRoutes('origin', 'item');
    assert.equal(attached.length, 1);
    const first = attached[0];
    assert.equal(first.url, '/native/consumer/v0/entries');
    assert.equal(first.moduleName, 'receiver');
    assert.equal(first.schemaGoverned, true);
    assert.equal(Object.hasOwn(JSON.parse(JSON.stringify(first)), 'schemaBinding'), false);
    boundOperation.bindOperation({}, {}, first);
    assert.equal(dispatched, 1);
    schema.router.groups.schemaOperations = false;
    router.registerRuntimeSchemaRoutes('origin', 'item');
    boundOperation.bindOperation({}, {}, first);
    schema.router.groups.schemaOperations = true;
    schema.router.alias = 'updated';
    router.registerRuntimeSchemaRoutes('origin', 'item');
    boundOperation.bindOperation({}, {}, first);
    assert.equal(attached.length, 2);
    const latest = attached[1];
    boundOperation.bindOperation({}, {}, latest);
    schema.router.target = 'absent';
    router.registerRuntimeSchemaRoutes('origin', 'item');
    boundOperation.bindOperation({}, {}, latest);
    schema.router.target = 'receiver';
    schema.service.enabled = false;
    boundOperation.bindOperation({}, {}, latest);
    delete modules.origin.rawSchema.item;
    boundOperation.bindOperation({}, {}, latest);
    assert.equal(denied, 5);
    assert.equal(dispatched, 2);
    assert.equal(attached.length, 2);
    // Changing a parser on the same URL hands off only after the original privacy gate.
    modules.origin.rawSchema.item = schema;
    schema.service.enabled = true;
    raw.default.schemaOperations.governed = { ...template, bodyParserHandler: 'updatedParser' };
    router.registerRuntimeSchemaRoutes('origin', 'item');
    const replacement = attached[2];
    assert.equal(replacement.url, latest.url);
    const progress = [];
    global.SERVICE.DefaultLoggerService.resolveRequestPrivacy = () => true;
    boundOperation.privacyMiddleware(latest)({}, {}, step => progress.push(step));
    boundOperation.privacyMiddleware(replacement)({}, {}, step => progress.push(step));
    assert.deepEqual(progress, ['route', undefined]);
    boundOperation.bindOperation({}, {}, replacement);
    assert.equal(dispatched, 3);

});
