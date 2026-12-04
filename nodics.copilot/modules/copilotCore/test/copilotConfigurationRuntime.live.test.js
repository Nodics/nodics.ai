/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics - Copyright (c) 2026. Governed by the root LICENSE. */
"use strict";
/**
 * @module copilotCore/test/copilotConfigurationRuntime
 * @description Qualifies reviewed provider configuration through nSystem/nDynamo and actual durable restart,
 *   without a Copilot configuration store.
 * @layer test
 * @owner copilotCore
 * @override Extend the copilotCore test fixtures and expectations when this owner contract changes.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fixture = require("../../copilotKnowledge/test/helpers/runtimeAcceptance/runtimeFixture");

test(
  "governed provider change requires approval and survives runtime restart",
  {
    skip: process.env.NODICS_COPILOT_PERSISTENT_ACCEPTANCE !== "1",
    timeout: 600000,
  },
  async (t) => {
    const runtime = await fixture.start({
      withOllama: true,
      withGovernance: true,
    });
    t.after(() => runtime.close());
    let token;
    /** Calls existing owner routes with a real Profile token and no automatic retries. */
    async function request(path, body, status = 200) {
      const response = await runtime.fetch(runtime.baseUrl + "/nodics/" + path, {
        method: body === undefined ? "GET" : "POST",
        signal: AbortSignal.timeout(60000),
        headers: {
          "Content-Type": "application/json",
          "x-enterprise-code": "default",
          ...(token ? { Authorization: "Bearer " + token } : {}),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      const value = await response.json();
      assert.equal(response.status, status, JSON.stringify(value));
      return value;
    }
    /** Authenticates the control-plane actor or restricted employee through Profile. */
    async function login(role = "operator") {
      token = undefined;
      const result = await request("profile/v0/employee/authenticate", {
        loginId: "copilot_acceptance_" + role,
        password: runtime.password,
      });
      token = (result.data || result.result).authToken;
      assert.ok(token);
    }
    const route = "system/v0/config/runtime/request";
    const proposal = {
      configurationType: "propertyConfiguration",
      configurationCode: "tenantProperties",
      reason: "Disposable governed model selection",
      configuration: {
        copilot: {
          providers: {
            adapters: {
              ollama: {
                model: { name: "copilot-acceptance-missing-governed" },
              },
            },
          },
        },
      },
    };
    await login("reader");
    await request(route, proposal, 403);
    await login();
    const adminRoute = "copilotApi/v0/administration";
    const initial = await request(adminRoute);
    const providerSection = summary => (summary.data || summary.result).sections.find(item => item.code === "provider");
    const originalModel = providerSection(initial).fields.find(field => field.id === "model.ollama").value;
    const created = await request(route, proposal);
    const model = created.data || created.result;
    assert.equal(model.status, "REQUESTED");
    const command = {
      activationRequestCode: model.code,
      reason: "Reviewed disposable model selection",
    };
    const unapproved = await request(route + "/activate", command, 409);
    assert.equal(unapproved.code, "ERR_DYN_PROPERTY_NOT_ACTIVATABLE");
    await request(route + "/approve", command);
    await request(route + "/activate", command);
    const providerRoute = "copilotApi/v0/providers/check";
    const health = await request(providerRoute, {});
    assert.equal((health.data || health.result).state, "DEGRADED");
    await runtime.restart();
    await login();
    const restarted = await request(providerRoute, {});
    assert.equal((restarted.data || restarted.result).state, "DEGRADED");
    const original = await request(
      route + "?activationRequestCode=" + encodeURIComponent(model.code),
    );
    assert.match(JSON.stringify(original), /ACTIVATED/);
    const adminEnvelope = await request(adminRoute);
    const admin = adminEnvelope.data || adminEnvelope.result;
    assert.ok(admin.sections.some((x) => x.code === "provider" && x.editable));
    await login("reader");
    await request(adminRoute, undefined, 403);
    await login("manager");
    const managerEnvelope = await request(adminRoute);
    const manager = managerEnvelope.data || managerEnvelope.result;
    assert.equal(
      manager.sections.some(
        (x) =>
          ["provider", "provider-access", "ceilings"].includes(x.code) &&
          x.editable,
      ),
      false,
    );
    assert.equal(manager.sections.some(section => ["allocations", "ceilings", "provider-access"].includes(section.code)), false);
    const settings = Object.fromEntries(providerSection(adminEnvelope).fields.map(field => [field.id, field.value]));
    const providerCommand = {
      section: "provider", revision: admin.revision,
      reason: "Restore the original disposable local model",
      values: { ...settings, "model.ollama": originalModel },
    };
    await request(adminRoute + "/preview", { ...providerCommand, revision: manager.revision }, 403);
    await login();
    const reviewEnvelope = await request(adminRoute + "/preview", providerCommand);
    const review = reviewEnvelope.data || reviewEnvelope.result;
    assert.equal(review.approvalRequired, true);
    const submittedEnvelope = await request(adminRoute + "/requests", { ...providerCommand, previewDigest: review.previewDigest });
    const submitted = submittedEnvelope.data || submittedEnvelope.result;
    assert.equal(submitted.status, "REQUESTED");
    const activation = { activationRequestCode: submitted.code, reason: "Approve restoration of the original model" };
    await login("manager");
    await request(route + "/approve", activation, 403);
    await login();
    await request(route + "/approve", activation);
    await request(route + "/activate", activation);
    await runtime.restart();
    await login();
    const final = await request(adminRoute);
    assert.equal(providerSection(final).fields.find(field => field.id === "model.ollama").value, originalModel);
    assert.notEqual((final.data || final.result).revision, admin.revision);
    await request(adminRoute + "/preview", providerCommand, 409);
    t.diagnostic("REAL_GOVERNED_PROVIDER_APPROVAL_DURABLE_RESTART_PASS");
  },
);
