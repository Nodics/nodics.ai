/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module database/test/generatedHttpReadProvenance
 * @description Verifies exact public read lifetime, actor binding and translated-query separation.
 * @owner database
 * @layer test
 * @override Exercise project-specific behavior in the contributing module’s tests and retain the database owner checks.
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const policy = require('../src/service/schema/defaultSchemaReadAccessPolicyService');
const safe = require('../src/service/schema/defaultSchemaSafeQueryService');
function fixture() {
  global.CLASSES = { NodicsError: class extends Error { constructor(code) { super(code); this.code = code; } } };
  const original = { tenant: 'tenant', authData: { principalType: 'human', tenant: 'tenant', entCode: 'own' }, httpRequest: { body: { query: { code: 'foreign' } } } };
  const read = { tenant: original.tenant, authData: original.authData, query: { code: 'translated' } };
  global.CONFIG = { get: () => 'default' };
  global.SERVICE = { DefaultSchemaReadAccessPolicyService: policy,
    DefaultSecuredRequestPipelineService: { hasPlatformFullAccess: () => false },
    DefaultEnterpriseMembershipService: { authority: () => 'default' },
    DefaultEnterpriseBusinessAccessService: { rows: async () => [] } };
  return { original, read };
}
test('exact translated input retains public origin only during the owner call; copies and flags confer none', async () => {
  const {original,read} = fixture();
  assert.equal(policy.isGeneratedHttpRead(read),false);
  await policy.withGeneratedHttpRead(original,read, async actual => {
    assert.equal(actual,read);
    assert.equal(policy.isGeneratedHttpRead(actual),true);
    assert.equal(policy.isGeneratedHttpRead({...actual, generatedHttpRead:true}),false);
    assert.equal(actual.httpRequest,undefined);
  });
  assert.equal(policy.isGeneratedHttpRead(read),false);
});
test('changed signed authority fails closed while active; failure always retires private provenance', async () => {
  const {original,read}=fixture();
  await assert.rejects(policy.withGeneratedHttpRead(original,read, async () => {
    read.authData.entCode='foreign';
    policy.isGeneratedHttpRead(read);
  }),/ERR_AUTH_00003/);
  assert.equal(policy.isGeneratedHttpRead(read),false);
  await assert.rejects(policy.withGeneratedHttpRead({...original,httpRequest:undefined},read,()=>true),/ERR_AUTH_00003/);
  await assert.rejects(policy.withGeneratedHttpRead(original,{...read,tenant:'foreign'},()=>true),/ERR_AUTH_00003/);
});
test('real safe-query translation preserves actor and query without forwarding Express/body or authority flags', async () => {
  const {original}=fixture(); let observed;
  SERVICE.DefaultItemService={get:async read=>{
    observed=read;
    assert.equal(policy.isGeneratedHttpRead(read),true);
    assert.equal(read.httpRequest,undefined);
    assert.equal(read.authData,original.authData);
    assert.deepEqual(read.query,{code:'translated'});
    return {code:'SUC_FIND_00000',result:[{code:'translated'}],count:1};
  }};
  const service={...safe,resolveDescriptor:()=>({operations:['search']}),buildSearchInput:()=>({query:{code:'translated'},searchOptions:{pageNumber:1,pageSize:1},pageNumber:1,pageSize:1})};
  const result=await service.searchGenerated({...original,generatedServiceName:'DefaultItemService',moduleName:'test',schemaName:'item',browserQuery:{}});
  assert.equal(result.data.records.length,1);
  assert.equal(policy.isGeneratedHttpRead(observed),false);
  delete SERVICE.DefaultSchemaReadAccessPolicyService;
  await assert.rejects(service.searchGenerated({...original,generatedServiceName:'DefaultItemService'}),/ERR_AUTH_00003/);
});

test('safe queries keep successful empty pages and refuse unconfirmed storage responses', async () => {
  const {original}=fixture();
  const service={...safe,resolveDescriptor:()=>({operations:['search']}),buildSearchInput:()=>({query:{},searchOptions:{pageSize:1,pageNumber:1},pageSize:1,pageNumber:1})};
  const request={...original,generatedServiceName:'DefaultItemService'};
  for(const response of [null,{}, {result:[]}, {count:0}, {result:[],count:'0'}, {result:[],count:-1},
    {result:[{code:'x'}],count:0}, {result:[],count:0,acknowledged:false}, {result:[],count:0,success:false},
    {result:[],count:0,status:'FAILED'}, {result:[],count:0,errors:['unavailable']}, {result:[],count:0,code:'SUC_SAVE_00000'}, {result:[],count:0,code:undefined},
    {result:[],data:[],count:0}, {result:[],count:0,totalCount:1}, {result:[],count:0,code:'ERR_DBS_00004'}]){
    SERVICE.DefaultItemService={get:async()=>response && ({code:'SUC_FIND_00000',...response})};
    await assert.rejects(service.searchGenerated(request),/ERR_DBS_00004/);
  }
  SERVICE.DefaultItemService={get:async()=>({code:'SUC_FIND_00000',result:[],count:0})};
  const result=await service.searchGenerated(request);
  assert.deepEqual(result.data.records,[]);assert.equal(result.data.totalCount,0);
});

test('complete generated reads preserve tenant, page counts and exact scalar selection across pages', async () => {
    const { readScopedGeneratedRows } = require('../src/utils/utils');
    const query = { tenant: 'dedicated', ownerId: 'alice', status: 'ACTIVE' };
    const request = { tenant: 'dedicated', query, authData: { tenant: 'dedicated', principalId: 'alice' } };
    const rows = ['a', 'b', 'c'].map(code => ({ ...query, code })), seen = [];
    const service = { get: async input => {
        assert.equal(input.authData, request.authData); assert.deepEqual(input.query, query);
        const { pageNumber, pageSize, sort } = input.searchOptions;
        assert.deepEqual(sort, { code: 1 }); seen.push(pageNumber);
        return { code: 'SUC_FIND_00000', count: rows.length, result: rows.slice((pageNumber - 1) * pageSize, pageNumber * pageSize) };
    } };
    assert.deepEqual(await readScopedGeneratedRows(service, request, 2), rows);
    assert.deepEqual(seen, [1, 2]);
    await assert.rejects(readScopedGeneratedRows(service, request, 2, 2), /limit/);
    for (const response of [{ result: [rows[0]], count: 3 }, { result: [rows[0], rows[0]] },
        { result: [{ ...rows[0], ownerId: 'other' }] }, { result: [{ ...rows[0], tenant: 'other' }] },
        { success: false, result: [] }, { code: 'ERR_FIND_00001', result: [] }, { count: -1, result: [] }])
        await assert.rejects(readScopedGeneratedRows({ get: async () => response }, request, 2), /Scoped record/);
    for (const limit of [0, NaN, null, '2']) await assert.rejects(readScopedGeneratedRows(service, request, limit), /Invalid/);
});

test('physically partitioned owners retain exact caller, selectors and optional stored tenant across pages', async () => {
    const { readPartitionedGeneratedRows, readScopedGeneratedRows } = require('../src/utils/utils');
    const request = { tenant:'dedicated', authData:{tenant:'dedicated'}, query:{state:'ACTIVE'} };
    const rows = [{code:'a',state:'ACTIVE'}, {code:'b',state:'ACTIVE',tenant:'dedicated'}];
    const service = {get:async input => {
        assert.equal(input.authData,request.authData);
        assert.equal(input.tenant,request.tenant);
        assert.deepEqual(input.query,request.query);
        return {code:'SUC_FIND_00000',total:rows.length,result:rows.slice(input.searchOptions.pageNumber-1,input.searchOptions.pageNumber)};
    }};
    assert.deepEqual(await readPartitionedGeneratedRows(service,request,1),rows);
    await assert.rejects(readScopedGeneratedRows(service,request,1),/Invalid/);
    for (const row of [{...rows[0],tenant:'elsewhere'},{...rows[0],state:'DRAFT'}]) {
        await assert.rejects(readPartitionedGeneratedRows({get:async()=>({result:[row]})},request,2),/does not match/);
    }
    for (const receipt of [{result:rows,count:2,total:3},{result:rows,total:null}]) {
        await assert.rejects(readPartitionedGeneratedRows({get:async()=>receipt},request,2),/incomplete/);
    }
});

test('complete generated finds distinguish confirmed absence from contradictory or partial pages', () => {
    const { isCompleteGeneratedFind } = require('../src/utils/utils');
    const page = { code: 'SUC_FIND_00000', result: [{ code: 'one' }, { code: 'two' }], count: 2 };
    assert.equal(isCompleteGeneratedFind(page, 2), true);
    assert.equal(isCompleteGeneratedFind({ ...page, count: undefined }, 2), true);
    assert.equal(isCompleteGeneratedFind({ ...page, count: 0, result: [] }, 1), true);
    for (const delta of [{ code: 'SUC_SAVE_00000' }, { failed: true }, { success: false }, { error: true },
        { errors: {} }, { count: 3 }, { count: '2' }, { total: 3 }, { total: '2' }, { result: [{ code: 'one' }, { code: 'one' }] },
        { result: [null, { code: 'two' }] }]) assert.equal(isCompleteGeneratedFind({ ...page, ...delta }, 2), false);
    assert.equal(isCompleteGeneratedFind(page, 1), false);
    assert.equal(isCompleteGeneratedFind(page, NaN), false);
});

test('generated read aliases must agree with their owner result and one stable inventory size', async () => {
    const db = require('../src/utils/utils');
    const target = { tenant: 'own', query: { status: 'ACTIVE' } };
    const rows = ['a', 'b', 'c'].map(code => ({ code, status: 'ACTIVE' }));
    const page = n => ({ code: 'SUC_FIND_00000', totalCount: 3, result: rows.slice((n - 1) * 2, n * 2) });
    const read = project => db.readPartitionedGeneratedRows({ get: async input => project(input.searchOptions.pageNumber) }, target, 2);
    assert.deepEqual(await read(page), rows);
    await assert.rejects(read(n => ({ ...page(n), count: n === 1 ? 3 : 1 })));
    assert.equal(db.isCompleteGeneratedFind({ ...page(1), count: 2 }, 2), false);
    assert.equal(db.isCompleteGeneratedFind({ code: 'SUC_FIND_00000', result: [], totalCount: 0 }, 1), true);
    const ambiguous = { code: 'SUC_FIND_00000', result: [], data: [] };
    assert.equal(db.isAcknowledgedGeneratedFind(ambiguous), false);
    assert.throws(() => db.confirmedGeneratedFindRows(ambiguous));
    assert.equal(db.isCompleteGeneratedFind(ambiguous, 1), false);
});
