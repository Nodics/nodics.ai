/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/test/applicationBuilderSchemaContract
 * @description Verifies versioned Builder schemas accept representative Commerce and domain documents while rejecting secret material, unsafe paths, missing contracts, unknown properties, and malformed integrity evidence.
 * @layer test
 * @owner nTooling
 * @override Additional Builder contract versions must extend these positive and negative fixtures without weakening version-one invariants.
 */
const assert = require("assert");
const test = require("node:test");
const fs = require("fs");
const path = require("path");
const contractService = require("../src/service/applicationBuilder/defaultApplicationBuilderContractService");

const guidedService = require("../src/service/applicationBuilder/defaultApplicationBuilderGuidedService");

const fixtureRoot = path.join(__dirname, "fixtures", "applicationBuilder");

/**
 * Loads a JSON fixture from the Builder test boundary.
 * @param {string} state Fixture state directory.
 * @param {string} fileName Fixture filename.
 * @returns {Object} Parsed fixture.
 */
function fixture(state, fileName) {
  return JSON.parse(
    fs.readFileSync(path.join(fixtureRoot, state, fileName), "utf8"),
  );
}

const validFixtures = {
  solution: [
    "solution-commerce.json",
    "solution-apparel.json",
    "solution-apparel-nexus.json",
  ],
  capability: ["capability-apparel.json"],
  guided: ["guided-request-apparel.json"],
  plan: ["generation-plan-apparel.json"],
  lock: ["solution-lock-apparel.json"],
  qualification: ["qualification-report-apparel.json"],
};

Object.keys(validFixtures).forEach((kind) => {
  validFixtures[kind].forEach((fileName) => {
    test("accepts " + fileName, () => {
      const result = contractService.validateDocument(kind, fixture("valid", fileName));
      assert.deepStrictEqual(result, { valid: true, errors: [] });
    });
  });
});

test("requires positive plan operation sequence numbers", () => {
  const plan = fixture("valid", "generation-plan-apparel.json");
  for (const sequence of [-1, 0]) {
    plan.operations[0].sequence = sequence;
    assert.deepStrictEqual(contractService.validateDocument("plan", plan), {
      valid: false,
      errors: ["$.operations[0].sequence must be at least 1"],
    });
  }
});

function verifyBuilderDocumentValues() {
  const plan = fixture("valid", "generation-plan-apparel.json");
  const first = plan.resolvedCapabilities[0];
  plan.resolvedCapabilities.push(Object.fromEntries(Object.entries(first).reverse()));
  assert.deepStrictEqual(contractService.validateDocument("plan", plan).errors, [
    "$.resolvedCapabilities must contain unique items",
  ]);
  plan.resolvedCapabilities.pop();

  for (const createdAt of ["2024-02-29T00:00:00Z", "2024-02-29T04:00:00.123+04:00"]) {
    plan.createdAt = createdAt;
    assert.strictEqual(contractService.validateDocument("plan", plan).valid, true);
  }
  for (const createdAt of ["2026-11-26", "2026-02-30T08:00:00Z", "2026-11-26T12:00:00", "2026-11-26T24:00:00Z"]) {
    plan.createdAt = createdAt;
    assert.deepStrictEqual(contractService.validateDocument("plan", plan).errors, [
      "$.createdAt must be an ISO date-time",
    ]);
  }
  const name = contractService.loadSchema("guided").properties.project.properties.displayName;
  assert.deepStrictEqual(contractService.validateValue("🌿".repeat(120), name, name), []);
  assert.strictEqual(contractService.validateValue("🌿".repeat(121), name, name).length, 1);
}

test("validates Builder document values", verifyBuilderDocumentValues);

const invalidFixtures = [
  ["solution-secret-value.json", "solution", [
    "$.integrations[0].secretValue is not allowed",
    "$.integrations[0].secretValue contains forbidden secret material; use a secretReference",
  ]],
  ["solution-unsafe-path.json", "solution", ["$.data.customerOwnedRoots[0] does not match required pattern"]],
  ["solution-unknown-property.json", "solution", ["$.generatedBusinessLogic is not allowed"]],
  ["generation-plan-unsafe-target.json", "plan", ["$.operations[0].targetPath does not match required pattern"]],
  ["solution-lock-bad-digest.json", "lock", ["$.solutionDigest does not match required pattern"]],
];

for (const [fileName, kind, errors] of invalidFixtures) {
  test("rejects " + fileName, () => {
    assert.deepStrictEqual(contractService.validateDocument(kind, fixture("invalid", fileName)), {
      valid: false,
      errors,
    });
  });
}

test("rejects capability-missing-dependencies.json", () => {
  const result = contractService.validateDocument("capability", fixture("invalid", "capability-missing-dependencies.json"));
  assert.strictEqual(result.valid, false);
  assert(result.errors.length > 0);
});

test("resolves a structurally valid guided preset through the customer catalogue", () => {
  const request = fixture("invalid", "guided-request-bad-preset.json");
  assert.deepStrictEqual(contractService.validateDocument("guided", request), { valid: true, errors: [] });
  assert.deepStrictEqual(guidedService.validateGuidedRequest(request, { presets: {} }), {
    valid: false, errors: ["Selected customer preset is unavailable: " + request.preset],
  });
  const catalogue = { presets: { [request.preset]: { storefront: "AGORA" } } };
  assert.deepStrictEqual(guidedService.validateGuidedRequest(request, catalogue), { valid: true, errors: [] });
});

test("rejects an unknown Builder contract kind", () => {
  assert.throws(() => contractService.loadSchema("unknown"), /Unsupported Application Builder contract kind/);
});
