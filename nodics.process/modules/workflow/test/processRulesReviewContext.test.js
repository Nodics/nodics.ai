/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module workflow/test/processRulesReviewContext.test
 * @description Checks the permission-bound Rules review workflow and its original immutable inputs.
 * @layer test
 * @owner workflow
 * @override Extend the workflow test fixtures and expectations when this owner contract changes.
 */

'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const lifecycle = require('../src/service/operation/defaultProcessRuntimeLifecycleService');
const source = require('../../../../nodics.rulesEngine/modules/rulesApi/data/init-v001/records/process/rulesPolicyApprovalDefinitionData').definitions[0];
const predecessor = require('../../../../nodics.rulesEngine/modules/rulesApi/test/fixtures/release-0/rulesPolicyApprovalDefinitionV1Data').definitions[0];
test('Rules workflow declares permission-bound human approval and exact immutable review identity', () => {
  const version = { ...source, definitionCode: source.code, version: 2, status: 'PUBLISHED' };
  const instance = { definitionCode: source.code, version: 2, context: { ruleSetCode: 'TEST', draftRevision: 3, enterpriseCode: 'default', requestedBy: 'admin', privateValue: 'do-not-project' } };
  assert.deepEqual(lifecycle.taskDecisionContract(source.policy), source.policy.decisionContract);
  assert.equal(lifecycle.taskDecisionContract(predecessor.policy), undefined);
  assert.deepEqual(lifecycle.taskRulesReviewContext(instance,version), { contractVersion: 1, owner: 'rulesApi', ruleSetCode: 'TEST', draftRevision: 3 });
  assert.equal(lifecycle.taskRulesReviewContext(instance,{ ...version, version: 1 }), undefined);
  assert.equal(lifecycle.taskRulesReviewContext(instance,{ ...version, graph: { nodes: [] } }), undefined);
  assert.equal(lifecycle.taskRulesReviewContext({ ...instance, context: { ...instance.context, draftRevision: '3' } },version), undefined);
});
