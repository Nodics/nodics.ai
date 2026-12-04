/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module router/test/jsonResponseStatusResolution.test
 * @description Checks status, error details and content type across the router's JSON, text and file responses.
 * @layer test
 * @owner router
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('assert');

// @nodics-capability-behavior @nodics-area router
global.SERVICE = {
    DefaultStatusService: {
        get: function (statusCode) {
            if (statusCode === 'SUC_TEST_00000') {
                return {
                    code: '201',
                    message: 'Configured success message'
                };
            }
            if (statusCode === 'ERR_TEST_00000') {
                return {
                    code: '418',
                    message: 'Configured error message',
                    messageKey: 'test.configuredError',
                    parameters: ['field'],
                    exposure: 'PUBLIC'
                };
            }
            throw new Error('Unexpected status code: ' + statusCode);
        }
    }
};
global.CONFIG = {
    get: function (key) {
        if (key === 'responseHandler') {
            return {
                publicError: {
                    includeValidationErrors: true,
                    maximumValidationErrors: 2,
                    maskServerErrorMessages: true,
                    includeLocalizationMetadata: true,
                    permittedLocalizationExposures: ['PUBLIC']
                }
            };
        }
        return undefined;
    }
};

global.CLASSES = {
    NodicsError: class NodicsError extends Error {
        constructor(error) {
            let status = global.SERVICE.DefaultStatusService.get(error);
            super(status.message);
            this.code = error;
            this.responseCode = status.code;
        }

        toJson() {
            return {
                code: this.code,
                responseCode: this.responseCode,
                message: this.message
            };
        }
    }
};

const responseHandler = require('../src/service/handlers/response/defaultJsonResponseHandlerService');
responseHandler.LOG = {
    error: function () {}
};

function createResponse() {
    return {
        statusCode: undefined,
        contentType: undefined,
        payload: undefined,
        type: function (contentType) {
            this.contentType = contentType;
            return this;
        },
        status: function (statusCode) {
            this.statusCode = statusCode;
            return this;
        },
        json: function (payload) {
            this.payload = payload;
            return this;
        }
    };
}

let successResponse = createResponse();
responseHandler.handleSuccess({}, successResponse, {
    code: 'SUC_TEST_00000',
    data: {
        value: true
    }
});

assert.strictEqual(successResponse.statusCode, 201);
assert.strictEqual(successResponse.payload.code, 'SUC_TEST_00000');
assert.strictEqual(successResponse.payload.responseCode, '201');
assert.strictEqual(successResponse.payload.message, 'Configured success message');
assert.deepStrictEqual(successResponse.payload.data, { value: true });

let rawJsonResponse = createResponse();
responseHandler.handleSuccess({}, rawJsonResponse, {
    responseCode: '200',
    data: {
        openapi: '3.0.3',
        info: {
            title: 'Raw OpenAPI Contract'
        }
    },
    metadata: {
        rawResponse: true,
        contentType: 'application/json; charset=utf-8'
    }
});

assert.strictEqual(rawJsonResponse.statusCode, 200);
assert.strictEqual(rawJsonResponse.contentType, 'application/json; charset=utf-8');
assert.deepStrictEqual(rawJsonResponse.payload, {
    openapi: '3.0.3',
    info: {
        title: 'Raw OpenAPI Contract'
    }
});

let errorResponse = createResponse();
let publicError = new global.CLASSES.NodicsError('ERR_TEST_00000');
publicError.contexts = [{ handler: 'InternalHandler' }];
publicError.metadata = { query: 'secret' };
publicError.metadata.messageParameters = { field: 'loginId', ignored: 'secret' };
publicError.stack = '/private/internal/path';
responseHandler.handleError({}, errorResponse, publicError);

assert.strictEqual(errorResponse.statusCode, 418);
assert.strictEqual(errorResponse.payload.code, 'ERR_TEST_00000');
assert.strictEqual(errorResponse.payload.responseCode, '418');
assert.strictEqual(errorResponse.payload.message, 'Configured error message');
assert.strictEqual(errorResponse.payload.messageKey, 'test.configuredError');
assert.deepStrictEqual(errorResponse.payload.messageParameters, { field: 'loginId' });
assert.strictEqual(errorResponse.payload.messageExposure, 'PUBLIC');
assert.strictEqual(errorResponse.payload.contexts, undefined);
assert.strictEqual(errorResponse.payload.metadata, undefined);
assert.strictEqual(errorResponse.payload.stack, undefined);

console.log('JSON response status resolution validated');

require('node:test')('validation detail bounds inherit the owner limit and support an explicit zero', () => {
    const previous = global.CONFIG;
    const owner = require('../config/properties').responseHandler.publicError;
    try {
        const errors = Array.from({ length: owner.maximumValidationErrors + 1 }, () => ({ code: 'FIELD' }));
        for (const [value, expected] of [[undefined, owner.maximumValidationErrors], [0, 0], [1, 1], [-1, 0], [false, 0]]) {
            global.CONFIG = { get: () => ({ publicError: { maximumValidationErrors: value } }) };
            const result = responseHandler.publicError({ responseCode: 400, errors });
            assert.equal(result.errors.length, expected);
        }
    } finally { global.CONFIG = previous; }
});

require('node:test')('localization requires an exact declared audience in the effective exposure list', () => {
    const previous = global.CONFIG;
    try {
        for (const invalid of [null, false, {}, 'PUBLIC']) {
            global.CONFIG = { get: () => ({ publicError: { permittedLocalizationExposures: invalid } }) };
            assert.equal(responseHandler.localizationMetadata('ERR_TEST_00000', {}), undefined);
        }
        global.CONFIG = { get: () => ({}) };
        assert.equal(responseHandler.localizationMetadata('ERR_TEST_00000', {}).messageExposure, 'PUBLIC');
    } finally { global.CONFIG = previous; }
});

require('node:test')('parent and detail messages honor the same masking and public field boundaries', () => {
    const previous = global.CONFIG;
    const status = global.SERVICE.DefaultStatusService;
    const priorGet = status.get;
    const catalogue = {
        ERR_UPSTREAM: { code: '502', message: 'Upstream operation failed' },
        ERR_INPUT: { code: '422', message: 'Review the field' }
    };
    try {
        status.get = code => {
            assert.ok(Object.hasOwn(catalogue, code));
            return catalogue[code];
        };
        const detail = { code: 'ERR_UPSTREAM', name: 'Upstream', responseCode: '502',
            message: 'internal test detail', metadata: { internal: true }, traceId: 'nested trace',
            errors: [{ message: 'nested diagnostic' }] };
        const input = { code: 'ERR_INPUT', responseCode: '422', message: 'Review quantity' };
        const unknown = { ...detail, code: 'UNKNOWN' };
        const error = { ...detail, traceId: 'parent trace', errors: [detail, input, unknown] };
        for (const masking of [undefined, true, false]) {
            global.CONFIG = { get: () => ({ publicError: { maskServerErrorMessages: masking } }) };
            const result = responseHandler.publicError(error);
            const expected = masking === false ? detail.message : catalogue.ERR_UPSTREAM.message;
            assert.equal(result.message, expected);
            assert.deepEqual(result.errors[0], { responseCode: detail.responseCode, code: detail.code,
                name: detail.name, message: expected });
            assert.equal(result.errors[1].message, input.message);
            assert.equal(result.errors[2].message, masking === false ? unknown.message : 'Failed due to an internal error');
            assert.equal(result.traceId, 'parent trace');
            assert.equal(result.metadata, undefined);
        }
    } finally {
        global.CONFIG = previous;
        status.get = priorGet;
    }
});

require('node:test')('text, fallback file and unavailable response handlers publish only outward error fields', () => {
    const router = require('../src/service/router/defaultRouterOperationService');
    const text = require('../src/service/handlers/response/defaultTextResponseHandlerService');
    const file = require('../src/service/handlers/response/defaultFileDownloadResponseHandlerService');
    const previous = global.SERVICE;
    global.SERVICE = {...previous, DefaultLoggerService:{isSensitiveRequest: () => false},
        DefaultRouterOperationService:router, DefaultJsonResponseHandlerService:responseHandler};
    try {
        const normal = createResponse();
        text.handleError({},normal,publicError);
        assert.deepEqual(normal.payload,errorResponse.payload);
        delete global.SERVICE.DefaultJsonResponseHandlerService;
        for (const send of [(out,error)=>text.handleError({},out,error), (out,error)=>file.handleError({},out,error),
            (out,error)=>router.sendRouterError({},out,{responseHandler:'unavailable-format'},error)]) {
            const out = createResponse();
            send(out,publicError);
            assert.equal(out.statusCode,418);
            assert.deepEqual(out.payload,{responseCode:'418', code:'ERR_TEST_00000', message:'Configured error message'});
            const unknown = createResponse();
            send(unknown,{message:'private fixture details',code:'private',metadata:{secret:'hidden'}});
            assert.equal(unknown.statusCode,500);
            assert.equal(JSON.stringify(unknown.payload).includes('private'),false);
        }
    } finally { global.SERVICE=previous; }
});

require('node:test')('public transport cannot expose audience-limited localization or hidden interpolation values', t => {
    const previous = global.CONFIG, status = SERVICE.DefaultStatusService, original = status.get;
    t.after(() => { global.CONFIG = previous; status.get = original; });
    global.CONFIG = { get: () => ({ publicError: { permittedLocalizationExposures: ['PUBLIC', 'AUTHENTICATED', 'OPERATOR', 'INTERNAL'] } }) };
    let exposure = 'AUTHENTICATED';
    status.get = () => ({ code: '200', message: 'Completed', messageKey: 'test.complete', parameters: ['field'], exposure });
    for (const approved of [false, true]) {
        const response = createResponse();
        const envelope = { code: 'SUC_TEST_00000', messageParameters: { private: 'omitted' },
            metadata: { messageParameters: { field: 'allowed', secret: 'omitted' }, version: 1 } };
        responseHandler.handleSuccess({ headers: { authorization: 'unverified' } }, response, envelope, {}, approved);
        assert.equal(response.payload.messageKey, approved ? 'test.complete' : undefined);
        assert.deepEqual(response.payload.messageParameters, approved ? { field: 'allowed' } : undefined);
        assert.deepEqual(response.payload.metadata, { version: 1 });
        assert.deepEqual(envelope.metadata.messageParameters, { field: 'allowed', secret: 'omitted' });
    }
    for (exposure of ['OPERATOR', 'INTERNAL']) assert.equal(responseHandler.localizationMetadata('SUC_TEST_00000', {}, true), undefined);
});

require('node:test')('the HTTP entry point derives response audience from the admitted pipeline request', async t => {
    const entry = require('../src/service/defaultRequestHandlerService');
    const secured = { ...require('../src/service/request/defaultSecuredRequestPipelineService'), LOG: { debug() {} } };
    const originals = Object.fromEntries(['CONFIG', 'SERVICE', 'UTILS'].map(key => [key, Object.getOwnPropertyDescriptor(global, key)]));
    t.after(() => {
        for (const [key, original] of Object.entries(originals)) {
            if (original) Object.defineProperty(global, key, original); else delete global[key];
        }
    });
    const status = { code: '200', message: 'Completed', messageKey: 'test.complete', parameters: [], exposure: 'AUTHENTICATED' };
    global.CONFIG = { get: () => ({ jsonResponseHandler: 'Json', publicError: { permittedLocalizationExposures: ['AUTHENTICATED'] } }) };
    global.UTILS = { generateUniqueCode: () => 'fixture' };
    global.SERVICE = {
        Json: { ...responseHandler, LOG: { error() {} } }, DefaultStatusService: { get: () => status },
        DefaultLoggerService: { inheritRequestPrivacy() {} },
        DefaultAuthorizationProviderService: { authorizeToken: async () => ({ code: 'SUC_SYS_00000',
            result: { tenant: 'tenant-one', entCode: 'enterprise-one' } }) },
        DefaultPipelineService: { start: async (_name, input) => {
            if (input.secured) {
                input.authToken = 'owner-fixture';
                await secured.authorizeAuthToken(input, {}, { nextSuccess() {}, error(_r, _s, error) { throw error; } });
            }
            return { code: 'SUC_TEST_00000' };
        } },
    };
    for (const required of [false, true]) {
        const response = createResponse();
        await entry.startRequestHandler({ get() {}, authData: { tenant: 'untrusted', entCode: 'untrusted' } }, response, { secured: required });
        assert.equal(response.payload.messageKey, required ? 'test.complete' : undefined);
    }
});
