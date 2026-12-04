/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nOtp/test/otpCapabilityContract
 * @description Verifies nOtp secured route metadata, controller body mapping, OTP/token service delegation, and OTP generation/expiry configuration handling.
 * @layer test
 * @owner otp
 * @override Project modules may override OTP delivery and token persistence in later layers, but must preserve secured routes, model mapping, token type stamping, and token validation delegation.
 */

const assert = require('assert');

global.UTILS = require('../../nDatabase/database/src/utils/utils');
global.CLASSES = {
    NodicsError: class NodicsError extends Error {
        constructor(error, message, code) {
            super(message || (error && error.message) || error);
            this.code = code;
            this.cause = error;
        }
    }
};

global.CONFIG = {
    get: function (key) {
        assert.strictEqual(key, 'token');
        return {
            OTP: {
                rangeStart: 1000,
                rangeEnd: 9000,
                validUpTo: 300
            }
        };
    }
};

const tokenCalls = [];
global.SERVICE = {
    DefaultOtpService: require('../src/service/DefaultOtpService'),
    DefaultTokenService: {
        generateToken: function (request) {
            tokenCalls.push({ operation: 'generateToken', model: Object.assign({}, request.model) });
            return Promise.resolve({ code: 'SUC_OTP_GENERATED', model: request.model });
        },
        validateToken: function (request) {
            tokenCalls.push({ operation: 'validateToken', model: Object.assign({}, request.model) });
            return Promise.resolve({ code: 'SUC_OTP_VALIDATED', model: request.model });
        }
    }
};

global.FACADE = {
    DefaultOtpFacade: require('../src/facade/DefaultOtpFacade')
};

const router = require('../src/router/routers');
const controller = require('../src/controller/DefaultOtpController');
const handler = require('../src/service/handler/defaultOtpHandlerService');
handler.LOG = { debug: function () {} };

function requestWithBody(body) {
    return {
        tenant: 'default',
        httpRequest: {
            body: body
        }
    };
}

(async function run() {
    assert.strictEqual(router.otp.generateOTP.generateOtp.secured, true);
    assert.strictEqual(router.otp.generateOTP.generateOtp.method, 'POST');
    assert.strictEqual(router.otp.generateOTP.generateOtp.key, '/generate');
    assert.deepStrictEqual(router.otp.generateOTP.generateOtp.accessGroups, ['userGroup']);
    assert.strictEqual(router.otp.generateOTP.generateOtp.controller, 'DefaultOtpController');
    assert.strictEqual(router.otp.generateOTP.generateOtp.operation, 'generateOtp');

    assert.strictEqual(router.otp.validateOTP.validateOtp.secured, true);
    assert.strictEqual(router.otp.validateOTP.validateOtp.method, 'POST');
    assert.strictEqual(router.otp.validateOTP.validateOtp.key, '/validate');
    assert.deepStrictEqual(router.otp.validateOTP.validateOtp.accessGroups, ['userGroup']);
    assert.strictEqual(router.otp.validateOTP.validateOtp.controller, 'DefaultOtpController');
    assert.strictEqual(router.otp.validateOTP.validateOtp.operation, 'validateOtp');

    const generateRequest = requestWithBody({ key: 'customer01', ops: 'checkout', type: 'ORDER', value: 'fixture', expireAt: 'not-issued' });
    const generateResponse = await controller.generateOtp(generateRequest);
    assert.strictEqual(generateResponse.code, 'SUC_OTP_GENERATED');
    assert.strictEqual(generateRequest.model.type, 'OTP');
    assert.deepStrictEqual(tokenCalls[0], {
        operation: 'generateToken',
        model: { key: 'customer01', ops: 'checkout', type: 'OTP' }
    });

    const validateRequest = requestWithBody({ key: 'customer01', ops: 'checkout', value: '1234' });
    const validateResponse = await controller.validateOtp(validateRequest);
    assert.strictEqual(validateResponse.code, 'SUC_OTP_VALIDATED');
    assert.deepStrictEqual(tokenCalls[1], {
        operation: 'validateToken',
        model: { key: 'customer01', ops: 'checkout', value: '1234', type: 'OTP' }
    });

    let callbackPayload;
    await new Promise((resolve, reject) => {
        controller.generateOtp(requestWithBody({ key: 'callbackUser', ops: 'login' }), function (error, success) {
            if (error) return reject(error);
            callbackPayload = success;
            resolve();
        });
    });
    assert.strictEqual(callbackPayload.code, 'SUC_OTP_GENERATED');
    assert.strictEqual(tokenCalls[2].model.type, 'OTP');

    const generated = handler.generateToken({});
    assert(Number.isInteger(generated));
    assert(generated >= 1000 && generated < 9000);

    const before = Date.now();
    const expiry = handler.generateExpiry({});
    const after = Date.now();
    assert(expiry instanceof Date);
    assert(expiry.getTime() >= before + 300000);
    assert(expiry.getTime() <= after + 300000);

    const Config = require('../../nConfig/bin/config');
    const registry = new Config();
    const base = require('../config/properties').token.OTP;
    registry.setProperties({ token: { TOKEN: { attemptLimit: 5 }, OTP: base } });
    registry.setProperties({ token: { TOKEN: { attemptLimit: 5 }, OTP: { ...base, rangeStart: 70001, rangeEnd: 70002, validUpTo: 7, attemptLimit: 2 } } }, 'dedicated');
    global.CONFIG = registry;
    const token = require('../../nToken/src/service/handler/defaultTokenHandlerService');
    global.SERVICE.DefaultTokenHandlerService = { ...token, LOG: handler.LOG };
    global.SERVICE.DefaultOtpHandlerService = handler;
    const save = require('../../nDatabase/database/src/service/procs/save/defaultModelSaveInitializerService');
    const index = require('../../nSearch/search/src/service/procs/dosave/defaultDoSaveModelInitializerService');
    for (const owner of [save, index]) {
        const model = { type: 'OTP', tenant: 'default' };
        const context = { tenant: 'dedicated' };
        owner.resolveDefaultProperty(['value'], model, 'DefaultTokenHandlerService.generateToken', context);
        assert.equal(model.value, '70001');
        const start = Date.now();
        owner.resolveDefaultProperty(['expires'], model, 'DefaultTokenHandlerService.generateExpiry', context);
        assert(model.expires >= start + 7000 && model.expires <= Date.now() + 7000);
        assert.equal(owner.resolveDefaultProperty(['label'], model, 'store.example', context).label, 'store.example');
        assert.throws(() => owner.resolveDefaultProperty(['missing'], model, 'MissingTokenService.generate', context));
        const selected = registry.get('token', 'dedicated').OTP;
        selected.validUpTo = -1;
        assert.throws(() => owner.resolveDefaultProperty(['invalid'], model, 'DefaultTokenHandlerService.generateExpiry', context));
        assert.equal(model.invalid, undefined);
        selected.validUpTo = 7;
    }
    const generator = { ...require('../../nToken/src/service/pipelines/defaultGenerateTokenPipelineService'), LOG: handler.LOG };
    const tokenGraph = require('../../nToken/src/pipelines/pipelines').generateTokenPipeline;
    assert.equal(tokenGraph.nodes.generateNewToken.success, 'successEnd');
    assert.equal(Object.hasOwn(tokenGraph.nodes, 'fatchNewToken'), false);
    const saved = { _id: 'saved-id', code: 'synthetic-save-result', type: 'OTP', key: 'fixture', ops: 'issue', tenant: 'dedicated',
        value: 'synthetic-fixture-value', limit: 2, active: true, expireAt: new Date(Date.now() + 60000) };
    const createdResponse = {};
    const createRequest = { tenant: 'dedicated', authData: { tenant: 'dedicated' }, model: { type: 'OTP', key: 'fixture', ops: 'issue', limit: 2 },
        tokenService: { save: async input => {
            assert.equal(input.tenant, 'dedicated');
            assert.equal(input.authData.tenant, 'dedicated');
            return { code: 'SUC_SYS_00000', result: saved };
        } } };
    await new Promise((resolve, reject) => generator.generateNewToken(createRequest, createdResponse,
        { nextSuccess: resolve, error: (request, response, error) => reject(error) }));
    assert.strictEqual(createdResponse.success.result, saved);
    for (const receipt of [{}, {code:'ERR_SAVE_00000',result:saved}, {code:'SUC_SAVE_00000',success:false,result:saved},
        {code:'SUC_SAVE_00000',result:{...saved,type:'ORDER'}}, {code:'SUC_SAVE_00000',result:{...saved,tenant:'other'}},
        {code:'SUC_SAVE_00000',result:{...saved,limit:3}}, {code:'SUC_SAVE_00000',result:{...saved,expireAt:new Date(0)}},
        {code:'SUC_SAVE_00000',result:{...saved,_id:undefined}}]) {
        const rejected = {};
        await assert.rejects(generator.generateNewToken({...createRequest, tokenService:{save:async()=>receipt}}, rejected,
            {nextSuccess:()=>assert.fail('Inconclusive token write must fail'), error:(_request,_response,error)=>{throw error;}}));
        assert.equal(rejected.success, undefined);
    }
    const generatedRead = require('../../nDatabase/database/src/service/procs/get/defaultModelsGetInitializerService');
    const unexpired = { code: 'synthetic-token-record', key: 'fixture', ops: 'issue', type: 'OTP', active: true, expireAt: new Date(Date.now() + 60000) };
    registry.setProperties({ defaultPageNumber: 4 });
    for (const searchOptions of [undefined, {pageNumber:7}]) {
        const request = {tenant:'dedicated', authData:{tenant:'dedicated'}, model:{key:'fixture',ops:'issue',type:'OTP'}, searchOptions,
            tokenService:{get:async input=>{
                assert.equal(input.tenant,'dedicated');
                assert.deepEqual(input.authData,request.authData);
                assert.deepEqual(input.query,{key:'fixture',ops:'issue',type:'OTP',active:true});
                generatedRead.buildOptions.call({LOG:handler.LOG},input,{}, {nextSuccess(){}});
                assert.equal(input.searchOptions.skip,0);
                assert.equal(input.searchOptions.limit,1);
                assert.deepEqual(input.searchOptions.sort,{expireAt:-1});
                assert.equal(input.options.skipItemCache, true);
                return {code:'SUC_FIND_00000',count:1,result:[unexpired].slice(input.searchOptions.skip,input.searchOptions.skip+1)};
            }}};
        const existing = await new Promise((resolve,reject)=>generator.checkExistingToken(request,{},{
            stop:(_request,_response,value)=>resolve(value.result),
            nextSuccess:()=>reject(new Error('An unexpired token must be reused before save')),
            error:(_request,_response,error)=>reject(error)
        }));
        assert.deepEqual(existing,unexpired);
    }
    const attempt = { tenant: 'dedicated', model: { type: 'OTP' } };
    const checked = { nextSuccess() {}, error(_request, _response, error) { throw error; } };
    generator.buildQuery(attempt, {}, checked);
    assert.equal(attempt.model.limit, 2);
    attempt.model.limit = 1;
    generator.buildQuery(attempt, {}, checked);
    attempt.model.limit = 3;
    assert.throws(() => generator.buildQuery(attempt, {}, checked));
    const validator = { ...require('../../nToken/src/service/pipelines/defaultValidateTokenPipelineService'), LOG: handler.LOG };
    const originalCompletionError = new Error('consumer could not complete');
    const receiptRequest = { tenant: 'dedicated', model: { key: 'fixture', ops: 'issue', type: 'OTP' },
        tokenService: { get: async () => ({ code: 'SUC_FIND_00000', count: 1, result: [unexpired] }) } };
    let failures = 0;
    await assert.rejects(generator.checkExistingToken(receiptRequest, {}, {
        stop() { throw originalCompletionError; }, error() { failures++; }
    }), value => value === originalCompletionError);
    assert.equal(failures, 0);
    for (const response of [
        { code: 'SUC_SAVE_00000', count: 1, result: [unexpired] },
        { code: 'SUC_FIND_00000', count: 1, result: [unexpired], acknowledged: false }
    ]) {
        const invalid = { ...receiptRequest, tokenService: { get: async () => response } };
        await assert.rejects(generator.checkExistingToken(invalid, {}, {
            stop: () => assert.fail('unconfirmed read returned a token'), error: (_a, _b, error) => { throw error; }
        }));
    }
    const store = { _id: 'one', type: 'OTP', enterpriseCode: 'owner', key: 'test', ops: 'fixture', value: 'known-test-value', active: true, limit: 2,
        singleUseToken: true, expireAt: new Date(Date.now() + 30000) };
    let accepted = 0, refused = 0, unavailable = false;
    const service = {
        async get(input) { assert.equal(input.options.skipItemCache, true); assert.equal(input.query.type, 'OTP'); assert.equal(input.query.enterpriseCode, store.enterpriseCode); return { code: 'SUC_FIND_00000', count: store.active ? 1 : 0, result: store.active ? [{ ...store }] : [] }; },
        async update(input) {
            await Promise.resolve();
            assert.equal(input.tenant, 'dedicated');
            assert.equal(input.options.upsert, false);
            assert.equal(input.query.enterpriseCode, store.enterpriseCode);
            if (unavailable) throw new Error('Test store unavailable');
            const matches = Object.keys(input.query).every(key => input.query[key] === store[key]);
            if (matches) Object.assign(store, input.model);
            return { code: 'SUC_UPD_00000', result: { acknowledged: true, matchedCount: Number(matches), modifiedCount: Number(matches) } };
        }
    };
    const validate = value => new Promise((resolve, reject) => {
        validator.validateToken({ tenant: 'dedicated', authData: { tenant: 'dedicated' }, query: { enterpriseCode: 'owner' }, tokenService: service,
            model: { key: store.key, ops: store.ops, type: 'OTP', value } }, {}, {
                nextSuccess() { accepted++; resolve(); },
                error(_req, _resp, error) { refused++; reject(error); }
            });
    });
    store.type = 'ORDER';
    await assert.rejects(validate(store.value));
    assert.equal(store.limit, 2);
    assert.equal(store.active, true);
    assert.equal(accepted, 0);
    store.type = 'OTP';
    unavailable = true;
    await assert.rejects(validate(store.value));
    assert.equal(accepted, 0);
    unavailable = false;
    await Promise.allSettled([validate(store.value), validate(store.value)]);
    assert.equal(accepted, 1);
    assert.equal(store.active, false);
    Object.assign(store, { active: true, limit: 2, singleUseToken: false });
    await Promise.allSettled([validate('wrong'), validate('wrong')]);
    assert.equal(store.limit, 0);
    assert.equal(store.active, false);
    assert.equal(refused, 5);
    console.log('OTP capability contract validated');
})().catch(error => {
    console.error(error);
    process.exit(1);
});
