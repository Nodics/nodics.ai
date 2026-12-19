/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

/** @module wasteCore/test/wasteVerificationPresentationContract @description Proves policy-neutral verification presentation through owner action availability under same-actor and separate-actor policies. @owner wasteCore @layer test @override Effective later-layer presentation remains separate from permission and decision policy. */
const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const defaults = require("../config/properties").waste.operations;
const access = require("../src/service/defaultWasteOperationalAccessService");
const genericKeys = [
  "verifyExplanation",
  "verifySaved",
  "verificationRequired",
];
let operations, previousConfig, previousService;

function staffRequest() {
  return {
    tenant: "default",
    authorization: "Bearer fixture-reviewer",
    authData: { principalType: "human", loginId: "reviewer", entCode: "default", tenant: "default" },
  };
}

beforeEach(() => {
  previousConfig = global.CONFIG;
  previousService = global.SERVICE;
  operations = structuredClone(defaults);
  global.CONFIG = {
    get: (key) => (key === "waste" ? { operations } : undefined),
  };
  global.SERVICE = {
    DefaultModuleService: {
      invokeModule: async descriptor => {
        assert.equal(descriptor.apiName, "/identity/scopes/me");
        assert.deepEqual(descriptor.secureTransport, { required: true });
        assert.equal(descriptor.followRedirects, false);
        assert.equal(descriptor.header.Authorization, "Bearer fixture-reviewer");
        return { data: { principalCode: "reviewer", enterprise: { code: "default" }, scopes: [], deniedScopes: [] } };
      },
    },
    DefaultSecuredRequestPipelineService: {
      getGrantedPermissions: () => [
        "waste.review.queue.read",
        "waste.verification.record",
        "waste.review.approve",
      ],
      isPermissionGranted: (permission, grants) => grants.includes(permission),
    },
  };
});

afterEach(() => {
  global.CONFIG = previousConfig;
  global.SERVICE = previousService;
});

test("verification and approval select the signed tenant policy", async () => {
  const previousGet = CONFIG.get;
  const reads = [];
  CONFIG.get = (key, tenant) => {
    if (key !== "waste") return previousGet(key, tenant);
    reads.push(tenant);
    return { operations: { ...operations, requireDifferentApprover: tenant === "tenant-b" } };
  };
  const request = staffRequest();
  request.tenant = request.authData.tenant = "tenant-b";
  const result = await access.describe(request);
  assert.equal(result.requireDifferentApprover, true);
  assert.ok(reads.length > 0 && reads.every(tenant => tenant === "tenant-b"));
  SERVICE.DefaultWastePersistenceService = require("../src/service/defaultWastePersistenceService");
  await assert.rejects(access.authorize({ ...request, tenant: "other" }, "waste.review.queue.read"),
    { code: "ERR_WASTE_REVIEW_FORBIDDEN" });
});

for (const requireVerification of [false, true]) {
  for (const requireDifferentApprover of [false, true]) {
    test(`generic presentation is neutral with verification=${requireVerification}, different approver=${requireDifferentApprover}`, async () => {
      Object.assign(operations, {
        requireVerification,
        requireDifferentApprover,
      });
      const result = await access.describe(staffRequest());
      assert.equal(result.requireVerification, requireVerification);
      assert.equal(result.requireDifferentApprover, requireDifferentApprover);
      assert.equal(result.canVerify, true);
      assert.equal(result.canApprove, true);
      for (const key of genericKeys) {
        assert.equal(typeof result.presentation[key], "string");
        assert.doesNotMatch(
          result.presentation[key],
          /independent|different employee|another employee/i,
          `${key} must not imply a separate-actor policy`,
        );
      }
      assert.match(
        result.presentation.verifyExplanation,
        /does not create an asset or issue rewards/i,
      );
      assert.equal(
        result.presentation.differentApproverRequired,
        "Another employee must make the final decision.",
      );
    });
  }
}

test("staff scope has no opt-out and unbound review inherits strict verification", async () => {
  assert.equal(defaults.requireScopes, undefined);
  assert.equal(defaults.requireVerification, null);
  assert.equal(defaults.requireDifferentApprover, false);
  operations.requireScopes = false;
  assert.deepEqual(await access.scopeQuery(staffRequest(), "waste.review.queue.read"), { code: { $in: [] } });
  assert.equal((await access.describe(staffRequest())).requireVerification, true);
});

test("review context delegates vocabulary to the implementing review owner when loaded", async () => {
  global.SERVICE.DefaultWasteReviewWorkspaceService = require("../../wasteVerification/src/service/defaultWasteReviewWorkspaceService");
  const result = await access.describe(staffRequest());
  assert.deepEqual(
    result.reviewWorkspace.descriptorOptions,
    require("../../wasteMaterial/src/utils/descriptorDefinitions"),
  );
  assert.equal(result.canVerify, true);
  delete global.SERVICE.DefaultWasteReviewWorkspaceService;
  assert.deepEqual(
    (
      await access.describe(staffRequest())
    ).reviewWorkspace,
    {},
  );
});

test("later-layer presentation does not change action permissions or actor policy", async () => {
  operations.presentation.verifySaved =
    "Verified facts saved for final review.";
  operations.requireVerification = true;
  const result = await access.describe(staffRequest());
  assert.equal(
    result.presentation.verifySaved,
    operations.presentation.verifySaved,
  );
  assert.equal(result.requireVerification, true);
  assert.equal(result.requireDifferentApprover, false);
  assert.equal(result.canVerify, true);
  assert.equal(result.canApprove, true);
});
