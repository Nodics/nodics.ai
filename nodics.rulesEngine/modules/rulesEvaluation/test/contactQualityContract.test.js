/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
/**
 * @module rulesEvaluation/test/contactQualityContract
 * @description Checks the registered quality rank for contact possession against operator and measurement
 *   evidence.
 * @layer test
 * @owner rulesEvaluation
 * @override Extend the rulesEvaluation test fixtures and expectations when this owner contract changes.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const quality = require("../src/service/defaultRuleQualityService");
const enums = require("../src/utils/enums");
test("actual Contact quality is registered without satisfying regulated/operator measurement tiers", () => {
  assert.equal(
    enums.INPUT_QUALITY.definition.CONTACT_VERIFIED,
    "CONTACT_VERIFIED",
  );
  assert.equal(quality.meets("CONTACT_VERIFIED", "CONTACT_VERIFIED"), true);
  assert.equal(quality.meets("REFERENCE_DEFAULT", "CONTACT_VERIFIED"), false);
  assert.equal(quality.meets("CONTACT_VERIFIED", "OPERATOR_VERIFIED"), false);
  assert.equal(
    quality.meets("CONTACT_VERIFIED", "VERIFIED_MEASUREMENT"),
    false,
  );
});

test("availability uses the same quality and confidence gates as value comparisons", t => {
  const conditions = require("../src/service/defaultRuleConditionEvaluationService");
  const resolver = require("../src/service/defaultRulePropertyResolutionService");
  const candidate = { available: true, value: 0, quality: "REFERENCE_DEFAULT", confidence: 1 };
  t.mock.method(resolver, "primary", () => candidate);
  t.mock.method(resolver, "fallback", () => ({ ...candidate, quality: "CONTACT_VERIFIED", confidence: 0.9 }));
  const condition = { code: "input", propertyCode: "reading", missingValueBehavior: "REQUIRED",
    minimumInputQuality: "CONTACT_VERIFIED", minimumConfidence: 0.8 };
  const evaluate = (operatorCode, changes) => conditions.evaluate({ ...condition, ...changes, operatorCode }, {});
  assert.equal(evaluate("IS_AVAILABLE").matched, false);
  assert.equal(evaluate("IS_NOT_AVAILABLE").matched, true);
  candidate.quality = "CONTACT_VERIFIED";
  candidate.confidence = 0.5;
  assert.equal(evaluate("IS_AVAILABLE").matched, false);
  const accepted = evaluate("IS_AVAILABLE", { missingValueBehavior: "FALLBACK_ALLOWED" });
  assert.equal(accepted.matched, true);
  assert.equal(accepted.fallbackUsed, true);
  assert.equal(accepted.resolution.value, 0);
});
