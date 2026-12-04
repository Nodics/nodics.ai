/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nRouter/test/HttpHardeningContract
 * @description Verifies that nRouter applies topology-aware HTTP hardening
 * through layered configuration for proxy trust, security headers, CORS, rate
 * limits, and body parser limit policy.
 * @layer test
 * @owner router
 * @override Project modules may add equivalent tests for project-specific HTTP
 * policies while preserving the same property-driven extension contract.
 */

const assert = require('assert');
const defaultPolicy = require('../config/properties').httpHardening;
assert(defaultPolicy.securityHeaders.headers['Content-Security-Policy'].includes("frame-ancestors 'none'"));
assert.strictEqual(defaultPolicy.securityHeaders.headers['X-Content-Type-Options'], 'nosniff');
assert.strictEqual(defaultPolicy.securityHeaders.headers['X-Frame-Options'], 'DENY');
assert.strictEqual(defaultPolicy.body.json.strict, true);
assert.strictEqual(defaultPolicy.body.json.limit, '1mb');

assert(defaultPolicy.cors.allowedHeaders.includes('X-Enterprise-Code'),
    'CORS must allow the canonical enterprise header consumed by the request pipeline');
assert.strictEqual(defaultPolicy.securityHeaders.headers['Cache-Control'], 'no-store',
    'API responses must default to no-store until an owning response contract explicitly replaces caching');

// @nodics-capability-behavior @nodics-area router
const policy = {
    enabled: true,
    trustProxy: 'loopback',
    body: {
        urlencoded: {
            extended: true,
            limit: '2kb',
            parameterLimit: 12
        },
        json: {
            limit: '3kb',
            strict: true
        },
        text: {
            limit: '4kb',
            type: 'text/plain'
        }
    },
    securityHeaders: {
        enabled: true,
        headers: {
            'X-Content-Type-Options': 'nosniff',
            'X-Frame-Options': 'DENY'
        }
    },
    cors: {
        enabled: true,
        allowedOrigins: ['http://localhost:5173'],
        deniedOrigins: ['http://denied.example'],
        allowedMethods: ['GET', 'POST', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Enterprise-Code'],
        exposedHeaders: ['X-Nodics-Trace'],
        allowCredentials: true,
        maxAge: 120
    },
    rateLimit: {
        enabled: true,
        windowMs: 60000,
        max: 1,
        skipOptions: true,
        keyHeaders: ['x-forwarded-for']
    }
};

global.CONFIG = {
    get: function (key) {
        if (key === 'httpHardening') {
            return policy;
        }
        return undefined;
    }
};

const service = Object.assign({}, require('../src/service/defaultHttpHardeningService'), {
    requestCounters: new Map()
});

global.SERVICE = {
    DefaultHttpHardeningService: service
};

const appConfig = require('../src/router/appConfig').default;

function createApp() {
    return {
        settings: {},
        middleware: [],
        set: function (key, value) {
            this.settings[key] = value;
        },
        use: function (handler) {
            this.middleware.push(handler);
        }
    };
}

function createResponse() {
    return {
        statusCode: 200,
        headers: {},
        ended: false,
        jsonBody: undefined,
        setHeader: function (key, value) {
            this.headers[key] = value;
        },
        end: function () {
            this.ended = true;
        },
        json: function (body) {
            this.jsonBody = body;
            this.ended = true;
        }
    };
}

function runMiddleware(req, res) {
    let continued = false;
    service.applyHttpMiddleware({
        use: function (handler) {
            handler(req, res, function () {
                continued = true;
            });
        }
    });
    return continued;
}

const app = createApp();
appConfig.initProperties(app);
assert.strictEqual(app.settings['trust proxy'], 'loopback', 'Proxy trust should come from httpHardening.trustProxy');
assert.strictEqual(app.middleware.length, 1, 'HTTP hardening middleware should be registered early');

const firstResponse = createResponse();
let firstContinued = runMiddleware({
    method: 'GET',
    ip: '10.0.0.10',
    headers: {
        origin: 'http://localhost:5173',
        'x-forwarded-for': '10.0.0.10'
    }
}, firstResponse);
assert.strictEqual(firstContinued, true, 'Allowed request should continue');
assert.strictEqual(firstResponse.headers['X-Content-Type-Options'], 'nosniff', 'Security header should be applied');
assert.strictEqual(firstResponse.headers['Access-Control-Allow-Origin'], 'http://localhost:5173', 'Allowed CORS origin should be echoed');
assert.strictEqual(firstResponse.headers['Access-Control-Allow-Credentials'], 'true', 'Credentials policy should be applied');
assert.strictEqual(firstResponse.headers.Vary, 'Origin', 'Credentialed CORS responses must vary by origin');
assert.strictEqual(firstResponse.headers['X-RateLimit-Remaining'], '0', 'Rate limit remaining header should be emitted');
assert(firstResponse.headers['Access-Control-Allow-Headers'].includes('X-Enterprise-Code'),
    'CORS response must advertise the canonical enterprise header');

const limitedResponse = createResponse();
let limitedContinued = runMiddleware({
    method: 'GET',
    ip: '10.0.0.10',
    headers: {
        origin: 'http://localhost:5173',
        'x-forwarded-for': '10.0.0.10'
    }
}, limitedResponse);
assert.strictEqual(limitedContinued, false, 'Second request over the limit should stop');
assert.strictEqual(limitedResponse.statusCode, 429, 'Rate limited request should use HTTP 429');
assert.strictEqual(limitedResponse.jsonBody.code, 'ERR_RTR_00004', 'Rate limit response should use router status code');
assert(Number(limitedResponse.headers['Retry-After']) >= 1, 'Rate limited request should tell clients when to retry');

const preflightResponse = createResponse();
let preflightContinued = runMiddleware({
    method: 'OPTIONS',
    headers: {
        origin: 'http://unknown.example'
    }
}, preflightResponse);
assert.strictEqual(preflightContinued, false, 'Preflight request should be completed by CORS middleware');
assert.strictEqual(preflightResponse.statusCode, 403, 'Disallowed preflight origin should fail closed');
assert.strictEqual(preflightResponse.ended, true, 'Preflight response should end');

const deniedActualResponse = createResponse();
let deniedActualContinued = runMiddleware({
    method: 'POST',
    headers: {
        origin: 'http://unknown.example',
        'x-forwarded-for': '10.0.0.11'
    }
}, deniedActualResponse);
assert.strictEqual(deniedActualContinued, false, 'Disallowed actual cross-origin requests must fail closed');
assert.strictEqual(deniedActualResponse.statusCode, 403);
assert.strictEqual(deniedActualResponse.jsonBody.code, 'ERR_RTR_00003');

const explicitlyDeniedResponse = createResponse();
let explicitlyDeniedContinued = runMiddleware({
    method: 'GET', headers: { origin: 'http://denied.example', 'x-forwarded-for': '10.0.0.13' }
}, explicitlyDeniedResponse);
assert.strictEqual(explicitlyDeniedContinued, false);
assert.strictEqual(explicitlyDeniedResponse.statusCode, 403);

const correlationResponse = createResponse();
let correlationContinued = runMiddleware({
    method: 'GET',
    ip: '10.0.0.12',
    headers: {
        origin: 'http://localhost:5173',
        'x-forwarded-for': '10.0.0.12',
        'x-request-id': 'axis-request-1',
        'x-correlation-id': 'axis-flow-1'
    }
}, correlationResponse);
assert.strictEqual(correlationContinued, true);
assert.strictEqual(correlationResponse.headers['X-Request-Id'], 'axis-request-1');
assert.strictEqual(correlationResponse.headers['X-Correlation-Id'], 'axis-flow-1');

assert.deepStrictEqual(service.getUrlencodedParserOptions(), policy.body.urlencoded, 'URL-encoded parser options should come from httpHardening');
assert.deepStrictEqual(service.getJsonParserOptions(), policy.body.json, 'JSON parser options should come from httpHardening');
assert.deepStrictEqual(service.getTextParserOptions(), policy.body.text, 'Text parser options should come from httpHardening');

console.log('HTTP hardening contract validated');

// The owner supplies the baseline; unrelated deployments select only header differences.
assert.deepStrictEqual(defaultPolicy.cors.allowedHeaderOverrides, {});
assert.deepStrictEqual(defaultPolicy.cors.exposedHeaderOverrides, {});
for (const [origin, additions, exposed] of [
    ['https://warehouse.example', { 'X-Warehouse-Id': true }, { ETag: true }],
    ['https://studio.example', { 'X-Studio-Id': true, authorization: false }, { 'X-Preview-Version': true }]
]) {
    const cors = Object.assign({}, defaultPolicy.cors, {
        enabled: true, allowedOrigins: [origin], allowedHeaderOverrides: additions,
        exposedHeaderOverrides: exposed
    });
    const res = createResponse();
    assert.strictEqual(service.applyCors({ method: 'OPTIONS', headers: { origin } }, res, cors), true);
    assert.strictEqual(res.statusCode, 204);
    assert(res.headers['Access-Control-Allow-Headers'].includes('If-None-Match'), 'Allowed browser origins must revalidate published resources using ETag');
    assert(res.headers['Access-Control-Allow-Headers'].includes(Object.keys(additions)[0]));
    assert.strictEqual(res.headers['Access-Control-Allow-Credentials'], 'true');
    assert(res.headers['Access-Control-Expose-Headers'].includes(Object.keys(exposed)[0]));
    if (additions.authorization === false) assert(!res.headers['Access-Control-Allow-Headers'].includes('Authorization'));
    const denied = createResponse();
    service.applyCors({ method: 'OPTIONS', headers: { origin: 'https://unapproved.example' } }, denied, cors);
    assert.strictEqual(denied.statusCode, 403);
    assert.strictEqual(denied.headers['Access-Control-Allow-Headers'], undefined);
}
const originalHeaders = defaultPolicy.cors.allowedHeaders.slice();
assert.deepStrictEqual(service.resolveCorsHeaderList(['Authorization'], { authorization: true }), ['Authorization']);
assert.deepStrictEqual(service.resolveCorsHeaderList(['Authorization'], { authorization: false }), []);
assert.deepStrictEqual(service.resolveCorsHeaderList([], { 'X-Trace': true }), ['X-Trace']);
assert.deepStrictEqual(service.resolveCorsHeaderList([], {}), []);
for (const invalid of [[], null, { 'X-Trace': 'true' }, { 'X-Bad\r\nInjected': true }, { 'X-Trace': true, 'x-trace': false }]) {
    assert.throws(() => service.resolveCorsHeaderList(originalHeaders, invalid), /CORS header overrides/);
}
assert.deepStrictEqual(defaultPolicy.cors.allowedHeaders, originalHeaders);
const closed = createResponse();
service.applyCors({ method: 'OPTIONS', headers: { origin: 'https://warehouse.example' } }, closed,
    Object.assign({}, defaultPolicy.cors, { enabled: false, allowedHeaderOverrides: { 'X-Warehouse-Id': true } }));
assert.deepStrictEqual(closed.headers, {}, 'Header configuration must not enable CORS');


// Structured endpoints are deployment inputs; host/protocol defaults remain framework-owned.
const dynamicCors = {
    ...structuredClone(defaultPolicy.cors), enabled: true, allowCredentials: true,
    originEndpoints: [{ code: 'editor', port: 4400 }, { code: 'store', port: 4500 }],
    originEndpointOverrides: { store: false }
};
const originalDynamic = structuredClone(dynamicCors);
const bindings = require('../../nConfig/src/service/defaultConfigurationBindingService');
const configuredBrowserCors = bindings.merge(defaultPolicy.cors, {
    originEndpointDefaults: { axis: { port: 3100, useLaunchTls: true }, nexus: { port: 3200 } },
    originEndpointOverrides: { axis: true, nexus: true }
});
// Deployment restrictions are ordinary layered overrides, independent of host roles.
assert.strictEqual(Object.hasOwn(defaultPolicy, 'runtimeRoleProfiles'), false);
const restrictedCors = bindings.merge(configuredBrowserCors, bindings.resolve({
    originEndpointOverrides: { nexus: false }
}, configuredBrowserCors));
assert.strictEqual(service.resolveAllowedOrigin('http://localhost:3100', restrictedCors), 'http://localhost:3100');
assert.strictEqual(service.resolveAllowedOrigin('http://localhost:3200', restrictedCors), undefined);
const restrictedResponse = createResponse();
service.applyCors({ method: 'OPTIONS', headers: { origin: 'http://localhost:3200' } }, restrictedResponse, restrictedCors);
assert.strictEqual(restrictedResponse.statusCode, 403);
const relocatedRestrictedCors = bindings.merge(restrictedCors, bindings.resolve({
    originEndpoints: { nexus: { protocol: 'https', host: 'editor.customer.example', port: 443 } },
    allowedOrigins: ['https://editor.customer.example']
}, restrictedCors));
assert.strictEqual(service.resolveAllowedOrigin('https://editor.customer.example', relocatedRestrictedCors), undefined,
    'Deployment denial must follow the application endpoint and defeat an additive allow');
assert.deepStrictEqual(defaultPolicy.cors.originEndpointOverrides, {}, 'Layering must not mutate framework defaults');

assert.deepStrictEqual(defaultPolicy.cors.originEndpointDefaults, {}, 'Core CORS loads without storefront definitions');
const storefrontDefaults = bindings.merge(configuredBrowserCors, {
    originEndpointDefaults: {
        agora: { port: 3300 },
        circa: { port: 3690, useLaunchTls: true }
    }
});
const circaOrigin = 'http://localhost:3690';
assert.strictEqual(service.resolveAllowedOrigin(circaOrigin, storefrontDefaults), undefined);
assert.strictEqual(service.resolveAllowedOrigin(circaOrigin, {
    ...storefrontDefaults, allowedOrigins: [circaOrigin]
}), circaOrigin, 'An unselected definition cannot introduce a denial');
const storefrontCors = bindings.merge(storefrontDefaults, {
    originEndpointOverrides: { agora: true, circa: true }
});
assert.deepStrictEqual(service.resolveCorsOrigins(storefrontCors).allowedOrigins, [
    'http://localhost:3100', 'http://localhost:3200', 'http://localhost:3300',
    circaOrigin
]);
assert.strictEqual(service.resolveAllowedOrigin('http://localhost:3600', storefrontCors), undefined);
{
    const previousConfig = global.CONFIG;
    try {
        global.CONFIG = { get: key => key === 'servers' ? {
            options: { tls: { keyFile: '/test/local.key', certificateFile: '/test/local.crt' } }
        } : undefined };
        const secure = service.resolveCorsOrigins(storefrontCors).allowedOrigins;
        assert(secure.includes('https://localhost:3100'));
        assert(secure.includes('https://localhost:3690'));
        assert(secure.includes('http://localhost:3300'), 'Unrelated storefront protocols stay unchanged');
        assert(!secure.includes('http://localhost:3100'));
        assert(!secure.includes(circaOrigin));
        const explicitHttp = bindings.merge(storefrontCors, {
            originEndpointDefaults: { axis: { protocol: 'http' } }
        });
        assert(service.resolveCorsOrigins(explicitHttp).allowedOrigins.includes('http://localhost:3100'));
    } finally {
        global.CONFIG = previousConfig;
    }
}
const partnerCors = bindings.merge(storefrontCors, {
    originEndpointDefaults: { circa: { host: 'circa.customer.example', protocol: 'https' } },
    originEndpoints: { partnerShop: 'https://shop.customer.example' }
});
const partnerCirca = 'https://circa.customer.example:3690';
assert.strictEqual(service.resolveAllowedOrigin(partnerCirca, partnerCors), partnerCirca);
assert.strictEqual(service.resolveAllowedOrigin('https://shop.customer.example', partnerCors), 'https://shop.customer.example');
assert.strictEqual(service.resolveAllowedOrigin(partnerCirca, bindings.merge(partnerCors, {
    originEndpointOverrides: { circa: false },
    allowedOrigins: [partnerCirca]
})), undefined, 'A denial follows the effective default and overrides explicit allow');


const replacementCors = bindings.merge(dynamicCors, bindings.resolve({
    originEndpoints: { $config: 'replace', value: { app: { protocol: 'https', host: 'app.customer.example', port: 443 } } },
    originEndpointOverrides: { $config: 'replace', value: {} },
    allowedOrigins: { $config: 'replace', value: [] },
    deniedOrigins: { $config: 'replace', value: [] }
}, dynamicCors));
assert.deepStrictEqual(service.resolveCorsOrigins(replacementCors), {
    allowedOrigins: ['https://app.customer.example'], deniedOrigins: []
});
assert.strictEqual(service.resolveAllowedOrigin('http://localhost:4400', replacementCors), undefined);
const emptyCors = bindings.merge(replacementCors, bindings.resolve({
    originEndpoints: { $config: 'replace', value: {} }
}, replacementCors));
assert.deepStrictEqual(service.resolveCorsOrigins(emptyCors), { allowedOrigins: [], deniedOrigins: [] });
assert.strictEqual(service.resolveAllowedOrigin('https://app.customer.example', emptyCors), undefined);
assert.strictEqual(service.resolveAllowedOrigin('http://172.20.10.2:4400', dynamicCors), undefined);
for (const header of ['Authorization', 'If-None-Match', 'X-Tenant-Code', 'Tenant']) {
    assert(service.resolveCorsHeaderList(defaultPolicy.cors.allowedHeaders, {}).includes(header));
}
assert(service.resolveCorsHeaderList(defaultPolicy.cors.exposedHeaders, {}).includes('ETag'));
assert.strictEqual(service.resolveAllowedOrigin('http://localhost:4400', dynamicCors), 'http://localhost:4400');
assert.strictEqual(service.resolveAllowedOrigin('http://localhost:4500', dynamicCors), undefined);
assert.strictEqual(service.resolveAllowedOrigin('http://127.0.0.1:4400', dynamicCors), undefined);
assert.strictEqual(service.resolveAllowedOrigin('http://localhost:4401', dynamicCors), undefined);
assert.strictEqual(service.resolveAllowedOrigin(undefined, dynamicCors), undefined);
assert.deepStrictEqual(dynamicCors, originalDynamic);
const laterCors = structuredClone(dynamicCors);
laterCors.originDefaults = { protocol: 'https', host: 'preview.customer.example' };
laterCors.originEndpoints[0].port = 443;
laterCors.originEndpoints[1].port = 8443;
laterCors.allowedOrigins = ['https://preview.customer.example:8443'];
assert.strictEqual(service.resolveAllowedOrigin('https://preview.customer.example', laterCors), 'https://preview.customer.example');
assert.strictEqual(service.resolveAllowedOrigin('http://localhost:4400', laterCors), undefined);
assert.strictEqual(service.resolveAllowedOrigin('https://preview.customer.example:8443', laterCors), undefined,
    'A denied frontend follows its changed domain/port and defeats an explicit allow entry');
const allowResponse = createResponse();
service.applyCors({ method: 'OPTIONS', headers: { origin: 'https://preview.customer.example' } }, allowResponse, laterCors);
assert.strictEqual(allowResponse.statusCode, 204);
assert.strictEqual(allowResponse.headers['Access-Control-Allow-Origin'], 'https://preview.customer.example');
assert.strictEqual(allowResponse.headers['Access-Control-Allow-Credentials'], 'true');
const denyResponse = createResponse();
service.applyCors({ method: 'OPTIONS', headers: { origin: 'https://preview.customer.example:8443' } }, denyResponse, laterCors);
assert.strictEqual(denyResponse.statusCode, 403);
const closedResponse = createResponse();
assert.strictEqual(service.applyCors({ method: 'OPTIONS', headers: { origin: 'http://localhost:4400' } }, closedResponse,
    { ...dynamicCors, enabled: false }), false);
assert.strictEqual(closedResponse.headers['Access-Control-Allow-Origin'], undefined);
assert.strictEqual(defaultPolicy.cors.enabled, true);
assert.deepStrictEqual(service.resolveCorsOrigins(defaultPolicy.cors), {
    allowedOrigins: [],
    deniedOrigins: []
});
for (const port of [3100, 3200, 3300, 3600]) {
    assert.strictEqual(service.resolveAllowedOrigin(`http://localhost:${port}`, defaultPolicy.cors), undefined,
        'nRouter alone must never admit an application origin');
}
const urlsCors = { ...structuredClone(defaultPolicy.cors), originEndpoints: {
    editor: 'https://editor.customer.example/', public: { host: 'public.customer.example', protocol: 'https', port: 443 }
} };
assert.deepStrictEqual(service.resolveCorsOrigins(urlsCors).allowedOrigins, ['https://editor.customer.example', 'https://public.customer.example']);
assert.strictEqual(service.resolveAllowedOrigin('https://extra.customer.example', { ...urlsCors, allowedOrigins: ['https://extra.customer.example'] }), 'https://extra.customer.example');
for (const endpoint of [
    { port: 0 }, { port: 65536 }, { port: 4300.5 }, { port: '4300' }, {},
    { port: 4300, host: '' }, { port: 4300, host: '0.0.0.0' }, { port: 4300, host: '*.example' },
    { port: 4300, protocol: 'file' }, 'file:///tmp/data', 'https://name:password@example.com',
    'https://exa\nmple.com', ' https://example.com', 'https://example.com/path', 'https://example.com?token=x', 'https://example.com#fragment', 'https://*.example'
]) assert.throws(() => service.resolveCorsOrigins({ ...dynamicCors, originEndpoints: { bad: endpoint }, originEndpointOverrides: {} }), /CORS endpoint/);
assert.throws(() => service.resolveCorsOrigins({ ...dynamicCors, originEndpoints: 42 }), /collections/);
assert.throws(() => service.resolveCorsOrigins({ ...dynamicCors, originEndpoints: [{ code: 'same', port: 4400 }, { code: 'same', port: 4500 }] }), /distinct/);
assert.throws(() => service.resolveCorsOrigins({ ...dynamicCors, originEndpointOverrides: { missing: false } }), /known codes/);
assert.throws(() => service.resolveCorsOrigins({ ...dynamicCors, originEndpointOverrides: { editor: 'true' } }), /boolean/);

require('node:test')('storefront projection preserves layered addresses, explicit endpoints and receiver denials', () => {
    const storefront = { name: 'shop', metaData: { nodics: { kind: 'capability', storefrontCors: {
        endpointCodes: ['partnerShop'], receivers: [{ moduleName: 'identity', publication: 'OPERATIONAL' }]
    } } } };
    const identity = { name: 'identity', metaData: { nodics: { kind: 'capability' } } };
    const current = { server: 'authority', publication: 'OPERATIONAL', modules: ['identity'],
        remoteModules: [], explicitModules: ['identity'], explicitGroups: [] };
    const peer = { server: 'application', publication: 'OPERATIONAL', modules: ['shop'],
        remoteModules: [], explicitModules: ['shop'], explicitGroups: [] };
    const context = { current, runtimes: [current, peer], sources: [storefront, identity],
        assignments: [{ moduleName: 'identity', publication: 'OPERATIONAL', server: current.server }],
        resolve: name => name === 'shop' ? storefront : identity,
        readModuleProperty: (owner, property) => {
            assert.strictEqual(owner, 'shop');
            assert.deepStrictEqual(property, ['httpHardening', 'cors', 'originEndpointDefaults', 'partnerShop']);
            return { port: 443, protocol: 'https', host: 'default.example.test' };
        } };
    const cors = { ...defaultPolicy.cors, originEndpointDefaults: { partnerShop: { host: 'region.example.test' } } };
    const project = input => service.resolveCorsOrigins(service.deriveStorefrontCors(input, context));
    assert(project(cors).allowedOrigins.includes('https://region.example.test'));
    const replacement = { ...cors, originEndpoints: [{ code: 'partnerShop', protocol: 'https', host: 'custom.example.test', port: 443 }] };
    assert.deepStrictEqual(project(replacement), { allowedOrigins: ['https://custom.example.test'], deniedOrigins: [] });
    assert.deepStrictEqual(project({ ...replacement, originEndpointOverrides: { partnerShop: false } }),
        { allowedOrigins: [], deniedOrigins: ['https://custom.example.test'] });
    assert.deepStrictEqual(project({ ...replacement, deniedOrigins: ['https://custom.example.test'] }).deniedOrigins,
        ['https://custom.example.test']);
    assert.deepStrictEqual(cors.originEndpointOverrides, {});
    current.remoteModules.push('identity');
    assert(!project(cors).allowedOrigins.includes('https://region.example.test'));
    current.remoteModules.length = 0;
    peer.remoteModules.push('shop');
    assert(!project(cors).allowedOrigins.includes('https://region.example.test'));
    assert(project({ ...cors, originEndpointOverrides: { partnerShop: true } }).allowedOrigins.includes('https://region.example.test'));
});
require('node:test')('a short content-pack owner uses the same CORS admission and exact receiver scope', () => {
    const config = require('../../nConfig/src/utils/utils');
    const source = (name, kind, properties = {}) => ({
        name, metaData: { nodics: { kind, runtimeModule: true, ...properties } }
    });
    const storefront = source('partner.shop', 'group', { functionalModule: { identity: 'partner.shop' }, storefrontCors: {
        endpointCodes: ['partnerShop'], receiverOwner: 'policy'
    } });
    const policy = source('partner.policy', 'capability', { storefrontCors: {
        receivers: [{ moduleName: 'identity', publication: 'OPERATIONAL' }]
    } });
    const pack = source('customer.content', 'content-pack', { extends: ['shop'] });
    const identity = source('partner.identity', 'capability');
    const modules = Object.fromEntries([storefront, policy, pack, identity].map(item => [item.name, item]));
    const current = { server: 'identityServer', publication: 'OPERATIONAL', modules: [identity.name],
        explicitGroups: [], explicitModules: [identity.name], remoteModules: [] };
    const runtime = { server: 'contentServer', publication: 'OPERATIONAL', modules: [pack.name],
        explicitGroups: [], explicitModules: [pack.name], remoteModules: [] };
    const context = {
        current, runtimes: [current, runtime], sources: Object.values(modules),
        assignments: [{ moduleName: identity.name, server: current.server, publication: 'OPERATIONAL' }],
        resolve: name => modules[name],
        resolveConfigurationModule: name => config.resolveConfigurationModuleName(name, modules),
        resolveModuleExtension: selector => config.resolveModuleExtension(selector, modules),
        readModuleProperty: owner => { assert.strictEqual(owner, storefront.name); return 'https://store.partner.example'; }
    };
    const project = cors => service.resolveCorsOrigins(service.deriveStorefrontCors(cors, context));
    assert.deepStrictEqual(project(defaultPolicy.cors).allowedOrigins, ['https://store.partner.example']);
    assert.deepStrictEqual(project({ ...defaultPolicy.cors, originEndpointOverrides: { partnerShop: false } }).deniedOrigins,
        ['https://store.partner.example']);
    current.remoteModules.push(identity.name);
    assert.deepStrictEqual(project(defaultPolicy.cors).allowedOrigins, []);
    current.remoteModules.length = 0;
    runtime.remoteModules.push(pack.name);
    assert.deepStrictEqual(project(defaultPolicy.cors).allowedOrigins, []);
    runtime.remoteModules.length = 0;
    modules['unrelated.shop'] = source('unrelated.shop', 'group');
    assert.throws(() => project(defaultPolicy.cors), /Ambiguous configuration module name: shop/);
    modules.shop = source('shop', 'group');
    assert.deepStrictEqual(project(defaultPolicy.cors).allowedOrigins, []);
    pack.metaData.nodics.extends = [{ functionalModule: 'shop' }];
    assert.deepStrictEqual(project(defaultPolicy.cors).allowedOrigins, ['https://store.partner.example']);
    assert.deepStrictEqual(project({ ...defaultPolicy.cors, originEndpointOverrides: { partnerShop: false } }).deniedOrigins,
        ['https://store.partner.example']);
    modules['unrelated.shop'].metaData.nodics.functionalModule = { identity: 'unrelated.shop' };
    assert.throws(() => project(defaultPolicy.cors), /ambiguous/i);
});

require('node:test')('typed storefront roles resolve the same admitted codes as the legacy list', () => {
    const metadata = { name: 'shop', nodics: { kind: 'capability', storefrontCors: {
        frontend: { packageName: 'partner.browser', endpoints: { browser: 'shopBrowser', telegram: 'shopMiniApp' } },
        receivers: [{ moduleName: 'shop', publication: 'OPERATIONAL' }]
    } } };
    const storefront = { name: metadata.name, metaData: metadata };
    const deployment = { server: 'receiver', publication: 'OPERATIONAL', modules: [metadata.name],
        remoteModules: [], explicitModules: [metadata.name], explicitGroups: [] };
    const context = { current: deployment, runtimes: [deployment], sources: [storefront],
        assignments: [{ moduleName: metadata.name, publication: 'OPERATIONAL', server: deployment.server }],
        resolve: () => storefront,
        readModuleProperty: (owner, property) => {
            assert.strictEqual(owner, metadata.name);
            const code = property.at(-1);
            assert(['shopBrowser', 'shopMiniApp'].includes(code));
            return 'https://' + code.toLowerCase() + '.example.test';
        } };
    const cors = { ...defaultPolicy.cors, originEndpointOverrides: { shopBrowser: false } };
    const result = service.resolveCorsOrigins(service.deriveStorefrontCors(cors, context));
    assert.deepStrictEqual(result, {
        allowedOrigins: ['https://shopminiapp.example.test'],
        deniedOrigins: ['https://shopbrowser.example.test']
    });
    const foreignOwner = { name: 'foreign', metaData: { nodics: { storefrontCors: {
        endpointCodes: ['shopBrowser'], receivers: [{ moduleName: metadata.name, publication: 'OPERATIONAL' }]
    } } } };
    assert.throws(() => service.deriveStorefrontCors(cors, { ...context, sources: [storefront, foreignOwner] }),
        /Ambiguous storefront CORS endpoint owner/);

    const frontend = metadata.nodics.storefrontCors.frontend;
    for (const invalid of [
        { ...frontend, packageName: '../foreign' },
        { ...frontend, endpoints: { telegram: 'onlyMiniApp' } },
        { ...frontend, endpoints: { browser: 'same', telegram: 'same' } },
        { ...frontend, endpoints: { browser: 'browser', other: 'unknown' } },
        { ...frontend, endpoints: { browser: 'constructor' } }
    ]) assert.throws(() => service.storefrontFrontend({ frontend: invalid }), /Invalid storefront frontend/);
    assert.throws(() => service.storefrontFrontend({ endpointCodes: ['shopBrowser'], frontend }), /Invalid storefront frontend/);
});
require('node:test')('HTTP initialization rejects malformed configured origin sources before serving requests', async () => {
    const invalid = { ...service, getPolicy: () => ({ cors: { ...dynamicCors, originEndpoints: { editor: { port: 0 } } } }) };
    await assert.rejects(invalid.init({}), /valid numeric port/);
    const valid = { ...service, getPolicy: () => ({ cors: dynamicCors }) };
    assert.strictEqual(await valid.init({}), true);
});


require('node:test')('frontend launch metadata cannot enable CORS or grant API origins', () => {
    const previous = global.CONFIG;
    try {
        global.CONFIG = { get: key => key === 'httpHardening' ? { ...structuredClone(defaultPolicy), cors: { ...structuredClone(defaultPolicy.cors), enabled: false, originEndpoints: {} } } : { editor: { port: 4400 } } };
        const isolated = service.getPolicy();
        assert.strictEqual(isolated.cors.enabled, false);
        assert.deepStrictEqual(service.resolveCorsOrigins(isolated.cors), { allowedOrigins: [], deniedOrigins: [] });
        isolated.cors.enabled = true;
        isolated.cors.originEndpoints = null;
        assert.deepStrictEqual(service.resolveCorsOrigins(isolated.cors), { allowedOrigins: [], deniedOrigins: [] });
    } finally { global.CONFIG = previous; }
});

require('node:test')('enabled rate limits require an effective valid window and a bounded request count', () => {
    const owner = require('../config/properties').httpHardening.rateLimit;
    const request = { method: 'GET', ip: 'window-policy-probe' };
    const response = { setHeader() {}, end() {} };
    assert.equal(service.applyRateLimit(request, response, { enabled: true, max: 0 }), true);
    for (const malformed of [null, false, 'wrong', Infinity, -1]) {
        assert.throws(() => service.applyRateLimit(request, response, { enabled: true, max: 1, windowMs: malformed }), /rate-limit window/);
        assert.throws(() => service.applyRateLimit(request, response, { enabled: true, max: malformed, windowMs: owner.windowMs }), /rate-limit maximum/);
    }
});

require('node:test')('rate-limit identity follows the Express proxy boundary and keeps explicit trusted proxy headers', () => {
    const app = require('express')();
    const request = Object.create(app.request);
    Object.assign(request, { app, socket: { remoteAddress: '127.0.0.1' }, headers: { 'x-forwarded-for': '192.0.2.10', 'x-real-ip': '192.0.2.15' } });
    const policy = defaultPolicy.rateLimit;
    app.set('trust proxy', false);
    assert.equal(service.getRateLimitKey(request, policy), request.socket.remoteAddress);
    app.set('trust proxy', 'loopback');
    assert.equal(service.getRateLimitKey(request, policy), request.ip);
    assert.equal(service.getRateLimitKey(request, { keyHeaders: ['x-real-ip'] }), '192.0.2.15');
});

require('node:test')('the active rate-limit window releases elapsed identities and retains current counts', () => {
    const clock = Date.now;
    const isolated = Object.assign({}, service, { requestCounters: new Map(), nextRateLimitSweep: undefined });
    const policy = { enabled: true, max: 1, windowMs: 100 };
    const response = { setHeader() {}, end() {} };
    try {
        let time = 10;
        Date.now = () => time;
        assert.equal(isolated.applyRateLimit({ ip: '192.0.2.1' }, response, policy), true);
        time = 60;
        assert.equal(isolated.applyRateLimit({ ip: '192.0.2.2' }, response, policy), true);
        time = 110;
        assert.equal(isolated.applyRateLimit({ ip: '192.0.2.2' }, response, policy), false);
        assert.deepEqual([...isolated.requestCounters.keys()], ['192.0.2.2']);
    } finally { Date.now = clock; }
});

require('node:test')('operation-scoped storefronts use the active listener, first registered route and exposure for both OPTIONS and actual requests', () => {
    const express = require('express');
    const bindings = require('../src/service/router/defaultRouterService');
    const pipeline = require('../src/service/request/defaultRequestHandlerPipelineService');
    const operation = (method, key) => ({ method, key, secured: false, controller: 'PublicController', apiExposure: 'engagementPublic' });
    const routeOwner = { publicForms: {
        getActiveForm: operation('GET', '/public/forms/:definitionCode'),
        submitContact: operation('POST', '/public/contact-submissions'),
        listTestimonials: operation('GET', '/public/testimonials'),
        submitTestimonialCandidate: operation('POST', '/public/testimonial-candidates'),
        listOtherItems: operation('GET', '/public/other-items')
    } };
    const app = express(), mounted = express.Router(), registered = new Map();
    const scopedOrigin = 'https://storefront.example';
    const routes = ['getActiveForm', 'submitContact', 'listTestimonials', 'submitTestimonialCandidate'];
    const config = { servers: { options: { contextRoot: 'runtime' } }, apiExposure: { categories: { engagementPublic: { enabled: true } } } };
    const cors = { enabled: true, allowedMethods: ['GET', 'POST'], originEndpoints: { site: scopedOrigin },
        originEndpointPublicRoutes: { site: routes.map(name => 'engagementapi_publicforms_' + name.toLowerCase()) } };
    const previous = Object.fromEntries(['NODICS', 'SERVICE', 'CONFIG'].map(name => [name, Object.getOwnPropertyDescriptor(global, name)]));
    const probe = (path, method, requestMethod = method, policy = cors, origin = scopedOrigin) => {
        const headers = {}, response = { setHeader: (name, value) => { headers[name] = value; }, end() {} };
        const request = { app, path, method, headers: { origin, 'access-control-request-method': requestMethod } };
        return { stopped: service.applyCors(request, response, policy), headers, status: response.statusCode };
    };
    try {
        global.CONFIG = { get: key => config[key] };
        global.NODICS = { addRouter: (name, route) => registered.set(name, route), getRouter: name => registered.get(name) };
        global.SERVICE = { DefaultRequestHandlerPipelineService: pipeline, DefaultRouterOperationService: {
            get: (router, route) => router.get(route.url, () => {}), post: (router, route) => router.post(route.url, () => {})
        } };
        // An earlier private owner can occupy a particular dynamic match.
        mounted.get('/runtime/engagement/v0/public/forms/reserved', () => {});
        for (const [name, route] of Object.entries(routeOwner.publicForms)) {
            bindings.prepareRouter({ moduleName: 'engagementApi', urlPrefix: 'engagement', routerName: name,
                routerDef: route, groupName: 'publicForms', moduleRouter: mounted });
        }
        app.use('/', mounted);
        for (const [name, route] of Object.entries(routeOwner.publicForms)) {
            const path = '/runtime/engagement/v0' + route.key.replace(':definitionCode', 'contact');
            if (!routes.includes(name)) {
                assert.equal(probe(path, 'OPTIONS', route.method).status, 403);
                assert.equal(probe(path, route.method).status, 403);
                continue;
            }
            const preflight = probe(path, 'OPTIONS', route.method);
            assert.equal(preflight.status, 204, path);
            assert.equal(preflight.headers['Access-Control-Allow-Methods'], route.method);
            assert.equal(probe(path, route.method).stopped, false);
            for (const [candidate, method] of [[path + '/extra', route.method], [path, 'PATCH'], [path, 'HEAD']]) {
                assert.equal(probe(candidate, 'OPTIONS', method).status, 403);
                assert.equal(probe(candidate, method).status, 403);
            }
            assert.equal(probe(path, route.method, route.method, { ...cors, deniedOrigins: [scopedOrigin] }).status, 403);
            assert.equal(probe(path, route.method, route.method, { ...cors, originEndpointOverrides: { site: false } }).status, 403);
            assert.equal(probe(path, route.method, route.method, cors, 'https://other.example').status, 403);
        }
        const get = '/runtime/engagement/v0/public/forms/contact';
        assert.equal(probe('/runtime/engagement/v0/public/forms/reserved', 'GET').status, 403);
        assert.equal(probe('/runtime/engagement/v0/operator/submissions', 'GET').status, 403);
        const current = registered.get('engagementapi_publicforms_getactiveform');
        current.secured = true;
        assert.equal(probe(get, 'GET').status, 403);
        current.secured = false;
        current.active = false;
        assert.equal(probe(get, 'OPTIONS', 'GET').status, 403);
        current.active = true;
        config.apiExposure.categories.engagementPublic.enabled = false;
        assert.equal(probe(get, 'GET').status, 403);
    } finally {
        for (const [name, descriptor] of Object.entries(previous)) {
            if (descriptor) Object.defineProperty(global, name, descriptor);
            else delete global[name];
        }
    }
});
