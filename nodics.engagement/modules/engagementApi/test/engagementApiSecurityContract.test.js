/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module engagementApi/test/engagementApiSecurityContract.test
 * @description Checks anonymous admission, signed owner access and policy preparation before Engagement
 *   dispatch.
 * @layer test
 * @owner engagementApi
 * @override Extend the engagementApi test fixtures and expectations when this owner contract changes.
 */
const assert = require('assert');
const configuration = require('../config/properties').engagementApi;
const policy = require('../src/service/defaultEngagementApiPolicyService');
const projection = require('../src/service/defaultEngagementApiProjectionService');
const gatewayPort = require('../src/service/defaultEngagementDomainGatewayService');
const errorService = require('../src/service/defaultEngagementApiErrorService');

async function run() {
    assert.strictEqual(policy.isAnonymousAllowed('getActiveForm', configuration), true);
    assert.strictEqual(policy.isAnonymousAllowed('unknownRoute', configuration), false);
    assert.throws(() => policy.assertAnonymousAllowed('unknownRoute', {}, configuration), error => error.code === 'ERR_ENG_API_00001');
    assert.strictEqual(policy.assertAnonymousAllowed('getActiveForm', {}, configuration).authData, undefined);
    assert.strictEqual(policy.isAnonymousAllowed('getActiveForm', Object.assign({}, configuration, { anonymousRouteAllowList: ['getActiveForm'] })), true);
    assert.throws(() => policy.prepare({ tenant: 'a', correlationId: 'c', authData: { tenant: 'b' } }, configuration), error => error.code === 'ERR_ENG_API_00002');
    assert.throws(() => policy.prepare({ tenant: 'a' }, configuration), { code: 'ERR_ENG_00002', responseCode: '400' });
    assert.throws(() => policy.prepare({ tenant: 'a', correlationId: 'c', authData: { tenant: 'b' } }, configuration), { code: 'ERR_ENG_API_00002', responseCode: '403' });
    let request = policy.prepare({ tenant: 'a', correlationId: 'c', query: { limit: 1000 }, authData: { tenant: 'a', principalId: 'p1' } }, configuration);
    assert.strictEqual(request.query.limit, 100);
    assert.throws(() => policy.assertOwner({ tenant: 'a', ownerId: 'p2' }, request), error => error.code === 'ERR_ENG_API_00003');
    assert.throws(() => policy.assertTenant({ tenant: 'b' }, request), error => error.code === 'ERR_ENG_API_00002');
    const withLimit = (limit, limits) => policy.prepare({ tenant: 'a', correlationId: 'c', query: { limit } }, { limits }).query.limit;
    assert.equal(withLimit(undefined), configuration.limits.defaultQueryLimit);
    assert.equal(withLimit('200', { maximumQueryLimit: 9, defaultQueryLimit: 3 }), 9);
    assert.equal(withLimit(undefined, { defaultQueryLimit: 3 }), 3);
    assert.equal(withLimit('-1'), 1);
    for (const malformed of [true, {}, 'invalid', '1.5']) {
        assert.throws(() => withLimit(malformed), error => error.code === 'ERR_ENG_API_00000');
        assert.throws(() => withLimit(1, { maximumQueryLimit: malformed }), RangeError);
        assert.throws(() => policy.assertPayload({}, { limits: { maximumPayloadBytes: malformed } }), RangeError);
    }
    assert.throws(() => policy.assertPayload({}, { limits: { maximumPayloadBytes: 0 } }), error => error.code === 'ERR_ENG_00006');
    assert.deepEqual(policy.assertPayload({}, { limits: { maximumPayloadBytes: 2 } }), {});
    let serviceGroup = require('../../../../nodics.foundation/modules/nAuth/config/properties').identityGovernance.principalPolicy.serviceGroup;
    global.CONFIG = { get: key => key === 'identityGovernance' ? { principalPolicy: { serviceGroup } } : undefined };
    assert.throws(() => policy.assertService({ authData: { tokenType: 'access', userGroups: ['serviceAccountUserGroup'] } }), error => error.code === 'ERR_ENG_API_00004');
    let serviceRequest = { authData: { tokenType: 'service', userGroups: ['serviceAccountUserGroup'] } };
    assert.strictEqual(policy.assertService(serviceRequest), serviceRequest);
    serviceGroup = 'partnerCallbackAgents';
    const denied = error => error.code === 'ERR_ENG_API_00004';
    assert.throws(() => policy.assertService(serviceRequest), denied);
    const assigned = { authData: { tokenType: 'service', userGroups: [serviceGroup] } };
    assert.strictEqual(policy.assertService(assigned), assigned);
    assert.throws(() => policy.assertService({ authData: { tokenType: 'service', userGroups: serviceGroup } }), denied);
    for (serviceGroup of [undefined, '', '  ', {}]) assert.throws(() => policy.assertService(assigned), denied);
    let dto = projection.project({ code: 'S1', status: 'OPEN', payload: { secret: true }, requestHash: 'hash', tenant: 'a' }, configuration.projections.customerSubmission);
    assert.deepStrictEqual(dto, { code: 'S1', status: 'OPEN' });
    await assert.rejects(() => gatewayPort.getSubmission({}), error => error.code === 'ERR_ENG_API_00005');
    assert.deepStrictEqual(errorService.project({ code: 'ERR_ENG_API_00003', stack: 'secret' }, 'c'), { status: 403, code: 'ERR_ENG_API_00003', message: 'Engagement resource ownership denied', correlationId: 'c' });
    for (const unknown of [undefined, {}, { code: 'UNKNOWN' }, { code: 'toString' }]) {
        assert.deepStrictEqual(errorService.project(unknown, 'c'), {
            status: 400, code: 'ERR_ENG_API_00000', message: 'Invalid Engagement API request', correlationId: 'c'
        });
    }
    const facade = require('../src/facade/defaultEngagementApiFacade');
    const originalService = global.SERVICE;
    const originalConfig = global.CONFIG;
    let calls = 0;
    global.SERVICE = { DefaultEngagementApiPolicyService: policy, DefaultEngagementApiProjectionService: projection,
        DefaultEngagementDomainGatewayService: { getActiveForm: async request => {
            calls++; return { code: 'FORM', status: 'ACTIVE', limit: request.query.limit };
        } } };
    const rules = { ...configuration, limits: { ...configuration.limits, defaultQueryLimit: 3 },
        anonymousRouteAllowList: ['getActiveForm'], projections: { ...configuration.projections, publicForm: ['code', 'limit'] } };
    global.CONFIG = { get: (name, tenant) => name === 'engagementApi' ?
        (tenant === 'restricted' ? rules : { ...configuration, anonymousRouteAllowList: [] }) : undefined };
    try {
        assert.deepEqual(await facade.getActiveForm({ tenant: 'restricted', correlationId: 'current' }), { code: 'FORM', limit: 3 });
        assert.throws(() => facade.getActiveForm({ tenant: 'other', correlationId: 'current' }), { code: 'ERR_ENG_API_00001' });
        await assert.rejects(() => facade.getActiveForm({ tenant: 'restricted', authData: { tenant: 'other' },
            correlationId: 'current' }), { code: 'ERR_ENG_API_00002' });
        assert.equal(calls, 1);
        for (const malformed of [null, 'getActiveForm', {}, true])
            assert.equal(policy.isAnonymousAllowed('getActiveForm', { anonymousRouteAllowList: malformed }), false);
    } finally { global.SERVICE = originalService; global.CONFIG = originalConfig; }
    console.log('EngagementApi security contract validated');
}
run().catch(error => { console.error(error); process.exitCode = 1; });
