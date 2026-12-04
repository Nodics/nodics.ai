/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module rulesDefinition/test/rulePolicyResolutionContract.test
 * @description Checks policy composition against the declared immutable parent and version.
 * @layer test
 * @owner rulesDefinition
 * @override Extend the rulesDefinition test fixtures and expectations when this owner contract changes.
 */

'use strict';

const assert = require('assert');
const resolver = require('../src/service/defaultRulePolicyResolutionService');

const now = new Date('2026-09-20T00:00:00.000Z');
const versions = [
    { code:'PLAT_v1', ruleSetCode:'PLAT', version:1, scopeType:'PLATFORM', scopeCode:'DEFAULT', status:'ACTIVE',
      definition:{ groups:[{code:'BASE'}] }, minimumScore:0, maximumScore:100,
      overridePolicy:{ allowedFields:['minimumScore'] } },
    { code:'DOMAIN_v2', ruleSetCode:'DOMAIN', version:2, scopeType:'DOMAIN', scopeCode:'ELECTRONICS', status:'ACTIVE',
      inheritsFrom:'PLAT', metadata:{ overrides:{ minimumScore:10 } } },
    { code:'ENT_v3', ruleSetCode:'ENT', version:3, scopeType:'ENTERPRISE', scopeCode:'du', status:'ACTIVE',
      inheritsFrom:'DOMAIN', metadata:{ overrides:{} } }
];

const effective = resolver.materialize(versions, {
    platformCode:'DEFAULT',
    domainCode:'ELECTRONICS',
    enterpriseCode:'du'
}, now);

assert.strictEqual(effective.scopeType, 'ENTERPRISE');
assert.strictEqual(effective.minimumScore, 10);
assert.deepStrictEqual(effective.lineage, ['PLAT_v1','DOMAIN_v2','ENT_v3']);
assert.strictEqual(effective.sourceScopes.length, 3);

assert.throws(() => resolver.materialize([
    versions[0],
    { code:'BAD_v1', ruleSetCode:'BAD', version:1, scopeType:'DOMAIN', scopeCode:'ELECTRONICS', status:'ACTIVE',
      inheritsFrom:'PLAT', metadata:{ overrides:{ maximumScore:999 } } }
], { platformCode:'DEFAULT', domainCode:'ELECTRONICS' }, now), /not permitted/);

console.log('Rules hierarchical policy resolution contracts validated');

const test = require('node:test');
test('policy composition requires the stated immutable parent and a valid effective window', () => {
    const scope = { platformCode: 'DEFAULT', domainCode: 'ELECTRONICS' };
    assert.throws(() => resolver.materialize([versions[0], { ...versions[1], inheritsFrom: 'another' }], scope, now), /inheritance source/);
    assert.throws(() => resolver.materialize([versions[1]], scope, now), /inheritance source/);
    assert.throws(() => resolver.materialize([{ ...versions[0], effectiveFrom: 'invalid' }], scope, now), /effective window/);
    assert.equal(resolver.isEffective({ ...versions[0], active: false }, now), false);
    const skippedMiddle = resolver.materialize([versions[0], versions[1], { ...versions[2], inheritsFrom: 'PLAT' }],
        { ...scope, enterpriseCode: 'du' }, now);
    assert.deepEqual(skippedMiddle.lineage, ['PLAT_v1', 'ENT_v3']);
    assert.deepEqual(skippedMiddle.sourceScopes.map(record => record.ruleSetCode || record.code), skippedMiddle.lineage);
    const validator = require('../src/service/defaultRuleDefinitionValidationService');
    for (const pair of [[undefined, 'bad'], ['bad', undefined], [2, 1]]) assert.equal(validator.validateDates(...pair).valid, false);
    for (const pair of [[1, 2], [undefined, now], [now, undefined]]) assert.equal(validator.validateDates(...pair).valid, true);
});

test('policy resolution reads the complete original tenant and consumer selection before considering hierarchy', async t => {
    const prior = global.SERVICE;
    t.after(() => { if (prior === undefined) delete global.SERVICE; else global.SERVICE = prior; });
    const auth = { tenant: 'one', code: 'reviewer' };
    const q = { policyType: 'REWARD', consumerModule: 'eWaste' };
    const request = { ...q, authData: auth, tenant: auth.tenant, now, scope: { platformCode: 'DEFAULT', enterpriseCode: 'A' } };
    const records = Array.from({ length: 1000 }, (_, i) => ({ ...versions[0], ...q,
        code: 'item-' + String(i).padStart(4, '0'), status: 'EXPIRED' }));
    records.push({ ...versions[0], ...q, code: 'item-1000' });
    const calls = [];
    let wrap = reply => reply;
    global.SERVICE = { DefaultRuleSetVersionService: { get: async input => {
        assert.equal(input.authData, auth); assert.equal(input.tenant, auth.tenant);
        assert.deepEqual(input.query, q); assert.equal(input.options.skipItemCache, true);
        calls.push(input.searchOptions.pageNumber);
        const page = input.searchOptions.pageNumber === 1 ? records.slice(0, 1000) : records.slice(1000);
        return wrap({ code: 'SUC_FIND_00000', count: records.length, result: page });
    } } };
    assert.equal((await resolver.resolveEffective(request)).code, 'item-1000');
    assert.deepEqual(calls, [1, 2]);
    for (const change of [reply => ({ ...reply, success: false }), reply => ({ ...reply, errors: ['rejected'] }),
        reply => ({ ...reply, result: reply.result.map(row => ({ ...row, tenant: 'other' })) }),
        reply => ({ ...reply, result: reply.result.map(row => ({ ...row, policyType: 'other' })) }),
        reply => ({ ...reply, result: [] })]) {
        wrap = change;
        await assert.rejects(resolver.resolveEffective(request));
    }
    await assert.rejects(resolver.resolveEffective({ ...request, tenant: 'other' }));
});

test('a candidate stored before head acknowledgement cannot supersede a committed or historical policy', async t => {
    const prior=global.SERVICE; t.after(() => { if (prior === undefined) delete global.SERVICE; else global.SERVICE=prior; });
    const query={policyType:'REWARD',consumerModule:'eWaste'}, request={...query,tenant:'dedicated',scope:{platformCode:'DEFAULT'},now};
    const historical={...versions[0],...query};
    const candidate={...historical,code:'PLAT_v2',version:2,draftRevision:3};
    let head={code:'PLAT',currentVersion:1,draftRevision:3}, reads=0;
    global.SERVICE={DefaultRuleSetVersionService:{get:async () => ({code:'SUC_FIND_00000',result:[historical,candidate],count:2})},
        DefaultRuleDefinitionLifecycleService:{requireRuleSet:async (input,code) => {
            reads++;assert.equal(input.tenant,'dedicated');assert.equal(code,'PLAT');return head;
        }}};
    assert.equal((await resolver.resolveEffective(request)).code,historical.code);
    head={...head,currentVersion:2};
    assert.equal((await resolver.resolveEffective(request)).code,candidate.code);
    assert.equal(reads,2);
    head={...head,currentVersion:'unknown'};
    await assert.rejects(resolver.resolveEffective(request),/pointer/);
});
