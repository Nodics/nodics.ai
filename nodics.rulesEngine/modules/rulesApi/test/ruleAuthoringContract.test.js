/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module rulesApi/test/ruleAuthoringContract.test
 * @description Checks finite score and confidence values across Rules authoring and evaluation.
 * @layer test
 * @owner rulesApi
 * @override Extend the rulesApi test fixtures and expectations when this owner contract changes.
 */

'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const management = require('../src/service/defaultRuleManagementService');
const facade = require('../src/facade/defaultRuleDefinitionFacade');
const lifecycle = require('../../rulesDefinition/src/service/defaultRuleDefinitionLifecycleService');
const operators = require('../../rulesCore/src/service/defaultRuleOperatorService');
const outcomes = require('../../rulesCore/src/service/defaultRuleOutcomeRegistryService');
const validator = require('../../rulesDefinition/src/service/defaultRuleDefinitionValidationService');
const quality = require('../../rulesEvaluation/src/service/defaultRuleQualityService');

test('authoring and evaluation agree on finite score and confidence inputs', () => {
    const evaluator = require('../../rulesEvaluation/src/service/defaultRuleEvaluationService');
    const bands = require('../../rulesEvaluation/src/service/defaultScoreBandResolutionService');
    const operators = require('../../rulesCore/src/service/defaultRuleOperatorService');
    const outcomes = require('../../rulesCore/src/service/defaultRuleOutcomeRegistryService');
    const outcome = score => ({ outcomeType: 'ADD_SCORE', parameters: { score } });
    const band = minScore => ({ code: 'sample', minScore, outcome: outcome(1) });
    for (const value of [false, true, [], [1], {}, '   ', NaN, Infinity]) {
        assert.equal(outcomes.validate(outcome(value)).valid, false);
        assert.throws(() => evaluator.scoreFromOutcome(outcome(value)), /numeric/);
        assert.equal(validator.validateBands([band(value)], 'NO_OUTCOME').valid, false);
        assert.throws(() => bands.resolve({ score: value, bands: [band(0)] }), /numeric/);
        assert.equal(quality.confidenceMeets(value, 0.5), false);
        assert.throws(() => quality.confidenceMeets(1, value), /confidence/);
        assert.throws(() => operators.number(value), /finite number/);
    }
    assert.equal(quality.confidenceMeets('90', '0.9'), true);
    assert.equal(bands.resolve({ score: '0', bands: [band('0')] }).code, 'sample');
    assert.equal(evaluator.scoreFromOutcome(outcome('-2')), -2);
    assert.equal(evaluator.clamp(-2, null, undefined), -2);
    assert.equal(operators.number(new Date(1000)), 1000);
});

test('simulation rejects an aggregate that cannot be recorded as a finite score', t => {
    const evaluator = require('../../rulesEvaluation/src/service/defaultRuleEvaluationService');
    t.mock.method(evaluator, 'groupService', () => ({
        evaluate: group => ({ groupCode: group.code, matched: true, outcome: group.outcome }),
    }));
    const outcome = { outcomeType: 'ADD_SCORE', parameters: { score: Number.MAX_VALUE } };
    const request = { propertyProviderCode: 'sample', ruleSet: { code: 'test-score', version: 1,
        groups: [{ code: 'one', outcome }, { code: 'two', outcome }] } };
    assert.throws(() => evaluator.evaluate(request), /aggregate rule score must be finite/i);
});

test('score-band diagnostics identify the authored row and reject an uncovered required band set', () => {
    const disabled = { enabled: false };
    const invalid = { code: 'invalid', minScore: true, outcome: { outcomeType: 'ADD_SCORE' } };
    const result = validator.validateBands([disabled, invalid, null], 'NO_OUTCOME');
    assert.deepEqual(result.issues.map(issue => [issue.path, issue.code]), [
        ['bands[1]', 'BAND_RANGE_INVALID'], ['bands[2]', 'BAND_RANGE_INVALID'],
    ]);
    assert.equal(validator.validateBands([disabled], 'NO_OUTCOME').valid, true);
    assert.deepEqual(validator.validateBands([disabled], 'REJECT').issues, [{ path: 'bands', code: 'BANDS_REQUIRED' }]);
});

test('authoring projects canonical vocabularies, limits and exact route admission without mutating records', async () => {
  const stored = { code: 'TEST', status: 'DRAFT', draftRevision: 3 };
  global.SERVICE = {
    DefaultRuleDefinitionLifecycleService: { requireRuleSet: async () => stored, assertCode: () => true },
    DefaultRulePropertyCatalogueRegistryService: { getCatalogue: () => ({ code: 'TEST', properties: [] }) },
    DefaultRuleOperatorService: operators, DefaultRuleOutcomeRegistryService: outcomes,
    DefaultRuleDefinitionValidationService: validator, DefaultRuleQualityService: quality,
    DefaultSecuredRequestPipelineService: { hasAcceptedTokenType: () => true, hasAccessGroup: request => request.authData.group === true, hasRoutePermission: request => request.authData.permissions.includes(request.router.permission) },
  };
  try {
    const request = { tenant: 'default', ruleSetCode: 'TEST', authData: { principalType: 'human', tokenType: 'access', principalId: 'reviewer', tenant: 'default', group: true, permissions: ['rules.definition.update'] } };
    const response = await management.getDefinition(request);
    assert.deepEqual(response.data.allowedOperations, ['updateDraft','prepareNextDraft']);
    assert.equal(stored.allowedOperations, undefined);
    assert.equal(management.allowedOperations({ ...request, authData: { ...request.authData, permissions: ['rules.definition.publish'] } }, 'ruleDefinitions').includes('publishDraft'), false);
    assert.deepEqual(management.allowedOperations({ ...request, authData: { ...request.authData, group: false } }, 'ruleDefinitions'), []);
    assert.deepEqual(management.allowedOperations({ ...request, authData: { ...request.authData, principalType: 'service' } }, 'ruleDefinitions'), []);
    assert.deepEqual(management.allowedOperations({ ...request, tenant: 'foreign' }, 'ruleDefinitions'), []);
    const projection = management.propertyCatalogue({ propertyProviderCode: 'TEST' }).data;
    assert.equal(projection.authoring.contractVersion, 1);
    assert.equal(projection.authoring.operators.BETWEEN.valueShape, 'RANGE');
    assert.equal(projection.authoring.operators.IN.valueShape, 'LIST');
    assert.equal(projection.authoring.operators.IS_TRUE.valueShape, 'NONE');
    assert.deepEqual(projection.authoring.limits, validator.limits());
    assert.equal(JSON.stringify(projection).includes('function'), false);
    assert.equal(projection.authoring.outcomeTypes[0].fields[0].code, 'score');
  } finally { delete global.SERVICE; }
});

test('public publication cannot bypass Process even for a publish-capable caller', () => {
  global.CLASSES = { NodicsError: class extends Error { constructor(code,message) { super(message); this.code = code; } } };
  global.SERVICE = { DefaultRuleDefinitionLifecycleService: { publishRuleSetDraft: () => assert.fail('public publisher must not execute') } };
  try { assert.throws(() => facade.publishDraft({ authData: { permissions: ['rules.definition.publish'] }, model: { approvedBy: 'forged' } }), { code: 'ERR_AUTH_00003' }); }
  finally { delete global.CLASSES; delete global.SERVICE; }
});

test('stale explicit draft and unacknowledged compare-and-set cannot become success', () => {
  assert.throws(() => lifecycle.assertExpectedDraft({ model: { expectedDraftRevision: 2 } }, { draftRevision: 3 }), /changed/);
  assert.doesNotThrow(() => lifecycle.assertExpectedDraft({ model: { expectedDraftRevision: 3 } }, { draftRevision: 3 }));
  for (const response of [{ result: { modifiedCount: 0 } }, { result: { acknowledged: true } }, undefined]) assert.throws(() => lifecycle.assertDraftWrite(response), /could not be confirmed/);
  assert.doesNotThrow(() => lifecycle.assertDraftWrite({ result: { modifiedCount: 1 } }));
});

test('the signed tenant selects the same definition bounds for saved drafts and the Axis authoring view', async t => {
  const saved = { CONFIG: global.CONFIG, SERVICE: global.SERVICE };
  t.after(() => Object.assign(global, saved));
  const seen = [];
  global.CONFIG = { get(key, tenant) {
    if (key === 'rulesEngine') {
      seen.push(tenant);
      return { limits: { maximumRuleGroupsPerSet: tenant === 'dedicated' ? 0 : 3 } };
    }
  } };
  global.SERVICE = {
    DefaultRulePropertyCatalogueRegistryService: { getCatalogue(code, context) {
      assert.equal(code, 'sample');
      assert.equal(context.tenant, 'dedicated');
      return { properties: [] };
    } },
    DefaultRuleSetService: { save: async ({ tenant, model }) => {
      assert.equal(tenant, 'dedicated');
      return { result: model };
    } },
    DefaultRuleDefinitionLifecycleService: lifecycle,
    DefaultRuleOperatorService: operators, DefaultRuleOutcomeRegistryService: outcomes,
    DefaultRuleDefinitionValidationService: validator, DefaultRuleQualityService: quality
  };
  const service = { ...lifecycle, findRuleSet: async () => null, auditService: () => ({ record: async () => {} }) };
  const request = { tenant: 'dedicated', authData: { tenant: 'dedicated', loginId: 'reviewer' },
    validationContext: { tenant: 'other' },
    model: { code: 'SAMPLE', propertyProviderCode: 'sample', definition: { groups: [
      { code: 'ROOT', operator: 'ALL', childGroups: [{ code: 'CHILD', operator: 'ALL' }] }
    ] } } };
  const created = await service.createRuleSet(request);
  assert.ok(created.data.validation.issues.some(issue => issue.code === 'RULE_GROUP_LIMIT_EXCEEDED'));
  const view = management.propertyCatalogue({ ...request, propertyProviderCode: 'sample' });
  assert.equal(view.data.authoring.limits.maximumRuleGroupsPerSet, 0);
  assert.deepEqual(seen, ['dedicated', 'dedicated']);
});

test('Rules definition and band lists use generated page coordinates and retain explicit page, filters and tenant', async t => {
  const saved = { CONFIG: global.CONFIG, SERVICE: global.SERVICE };
  t.after(() => Object.assign(global, saved));
  const getPipeline = require('../../../../nodics.foundation/modules/nDatabase/database/src/service/procs/get/defaultModelsGetInitializerService');
  global.CONFIG = { get: key => ({ defaultPageSize: 13, defaultPageNumber: 5 })[key] };
  const captured = [];
  const reads = { get: async request => {
    getPipeline.buildOptions.call({ LOG: { debug() {} } }, request, {}, { nextSuccess() {} });
    captured.push(request);
    return { result: [] };
  } };
  global.SERVICE = { DefaultRuleDefinitionLifecycleService: lifecycle,
    DefaultRuleSetService: reads, DefaultScoreBandSetService: reads };
  const request = { tenant: 'dedicated', authData: { tenant: 'dedicated' }, query: { active: true } };
  for (const list of ['listDefinitions','listBandSets']) {
    await management[list](request);
    await management[list]({ ...request, searchOptions: { pageSize: 7, pageNumber: 3, sort: { code: 1 } } });
  }
  assert.deepEqual(captured.map(row => [row.searchOptions.limit, row.searchOptions.skip]), [[100,0],[7,14],[100,0],[7,14]]);
  for (const row of captured) {
    assert.equal(row.tenant, request.tenant);
    assert.equal(row.authData, request.authData);
    assert.deepEqual(row.query, { active: true });
  }
});

test('simulation explains only skipped outcomes and can recognize the original immutable receipt', () => {
    const rules = require('../../rulesEvaluation/src/service/defaultRuleEvaluationService');
    const score = { outcomeType: 'ADD_SCORE', parameters: { score: 2 } };
    const request = { propertyProviderCode: 'readings', ruleSet: { code: 'test', version: 1, groups: [
        { code: 'root', operator: 'ALL', childGroups: [
            { code: 'scored', operator: 'ANY', outcome: score },
            { code: 'disabled', enabled: false, operator: 'ALL', outcome: score },
            { code: 'structural', operator: 'ALL' }
        ] }
    ] } };
    const result = rules.evaluate(request);
    assert.deepEqual(result.skippedRules, ['scored']);
    assert.deepEqual(result.outcomes, []);
    assert.equal(result.finalScore, 0);
    assert.equal(result.groupResults[0].childGroups[0].outcome, null);
    const previous = JSON.parse(JSON.stringify(result.groupResults));
    delete previous[0].childGroups[0].outcomeSkipped;
    const recorded = '8ab0c722d4efcd11a83f0e25a33bb814dda0f070da64e98e5860d8ded39af4a0';
    assert.equal(rules.matchesPreviousExplanation(result, recorded, previous, []), true);
    assert.equal(rules.matchesPreviousExplanation(result, recorded, result.groupResults, []), false);
    assert.equal(rules.matchesPreviousExplanation(result, recorded, previous, ['scored']), false);
    assert.equal(rules.matchesPreviousExplanation({ ...result, ruleSetVersion: 2 }, recorded, previous, []), false);
});

test('authoring validation resolves only registered outcome validators', () => {
    const registry = require('../../rulesCore/src/service/defaultRuleOutcomeRegistryService');
    assert.equal(registry.get('toString'), undefined);
    assert.deepEqual(registry.validate({ outcomeType: 'toString' }), {
        valid: false, issues: [{ code: 'OUTCOME_TYPE_UNREGISTERED', outcomeType: 'toString' }]
    });
    assert.equal(registry.validate({ outcomeType: 'ADD_SCORE', parameters: { score: 0 } }).valid, true);
});

test('Rules lists require a confirmed page from the selected tenant and definition owner', async t => {
    const previous = global.SERVICE;
    t.after(() => { global.SERVICE = previous; });
    const request = { tenant: 'dedicated', authData: { tenant: 'dedicated' }, ruleSetCode: 'ORDER', bandSetCode: 'BANDS' };
    let response;
    let reads = 0;
    const owner = { async get() { reads++; return response; } };
    global.SERVICE = { DefaultRuleDefinitionLifecycleService: lifecycle, DefaultRuleSetService: owner,
        DefaultRuleSetVersionService: owner, DefaultRuleAuditEventService: owner, DefaultScoreBandSetService: owner,
        DefaultScoreBandSetVersionService: owner };
    for (const [method, selector] of Object.entries({
        listDefinitions: {}, listVersions: { ruleSetCode: 'ORDER' }, listAudit: { ruleSetCode: 'ORDER' },
        listBandSets: {}, listBandVersions: { bandSetCode: 'BANDS' }
    })) {
        const row = { code: 'one', tenant: 'dedicated', ...selector };
        response = { code: 'SUC_FIND_00000', result: [row], count: 40 };
        assert.deepEqual((await management[method](request)).data, [row]);
        for (response of [undefined, { code: 'ERR_FIND_00001', result: [row] },
            { code: 'SUC_UPD_00000', result: [] }, { success: false, result: [] },
            { result: [{ ...row, tenant: 'other' }] }, { result: [null] }]) {
            await assert.rejects(management[method](request));
        }
        for (const field of Object.keys(selector)) {
            response = { result: [{ ...row, [field]: 'OTHER' }] };
            await assert.rejects(management[method](request));
        }
        const before = reads;
        await assert.rejects(management[method]({ ...request, authData: { tenant: 'other' } }));
        assert.equal(reads, before);
    }
});

test('Rules use the authenticated tenant for authoring and reject a mismatched business model before persistence', async () => {
    const dedicated = { authData: { tenant: 'dedicated' } };
    assert.equal(lifecycle.serviceRequest(dedicated).tenant, 'dedicated');
    assert.throws(() => lifecycle.serviceRequest({ ...dedicated, tenant: 'other' }), /tenant/);
    for (const create of ['createRuleSet', 'createBandSet']) {
        await assert.rejects(lifecycle[create]({ ...dedicated, model: { code: 'SAMPLE', tenant: 'other' } }), /tenant/);
    }
    assert.deepEqual(lifecycle.modelOf({ ...dedicated, model: { tenant: 'dedicated' } }), { tenant: 'dedicated' });
});

test('first use derives the consumer and Enterprise, and only links bands to its editable definition', async () => {
  const previous = global.SERVICE;
  let saved;
  global.SERVICE = {
    DefaultRuleDefinitionLifecycleService: { ...lifecycle, findBandSet:async()=>undefined,
      createRuleSet:async ({model}) => (saved = {...model,status:'DRAFT'}),
      requireRuleSet:async()=>saved, createBandSet:async ({model})=>model },
    DefaultRulePropertyCatalogueRegistryService: { providers:{choice:{},other:{}},
      getProvider:code=>code==='choice'?{authoringChoice:()=>({label:'Score',policyType:'SCORE',bandOutcome:'POINTS'})}:{},
      getCatalogue:()=>({providerCode:'choice',consumerModule:'sample'}) },
    DefaultSecuredRequestPipelineService: { hasAcceptedTokenType:()=>true,hasAccessGroup:()=>true,
      hasRoutePermission:req=>req.authData.permissions.includes(req.router.permission) },
  };
  try {
    const authData={tenant:'one',tokenType:'access',principalType:'human',principalId:'employee',entCode:'ONE',permissions:['rules.definition.create']};
    const model={code:'policy',name:'Policy',scopeCode:'ONE',draftProvider:'choice',policyType:'SCORE'};
    const request={tenant:'one',authData,model};
    assert.equal(management.authoringChoices(request).length,1);
    for(const patch of [{scopeCode:'OTHER'},{draftProvider:'other'},{status:'ACTIVE'},{policyType:'OTHER'}])
      await assert.rejects(management.startDraft({...request,model:{...model,...patch}},false));
    assert.equal(saved,undefined);
    await management.startDraft(request,false);
    assert.equal(saved.consumerModule,'sample');
    assert.equal(saved.scoreBandSetCode,'policy');
    assert.deepEqual(saved.definition,{groups:[]});
    await assert.rejects(management.startDraft(request,true));
    authData.permissions=['rules.band.create'];
    const bands=await management.startDraft(request,true);
    assert.deepEqual(bands.bands,[]);
    assert.equal(bands.outcomeType,'POINTS');
    saved.status='APPROVED';
    await assert.rejects(management.startDraft(request,true));
    authData.runtimeScope={};
    assert.deepEqual(management.authoringChoices(request),[]);
  } finally { global.SERVICE=previous; }
});
