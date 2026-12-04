/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module process/test/workflowTriggerIncidentSchemaContract
 * @description Verifies Process trigger and incident ownership, required scope and recovery states.
 * @layer test
 * @owner workflow
 * @override Extend the workflow test fixtures and expectations when this owner contract changes.
 */
const assert = require("node:assert/strict");
const test = require("node:test");
const { workflow } = require("../src/schemas/schemas");

test("Process persists trigger scheduling and incident recovery under their own lifecycles", () => {
  const trigger = workflow.processTrigger, incident = workflow.processIncident;
  for (const schema of [trigger, incident]) {
    assert.equal(schema.super, "base");
    assert.equal(schema.model, true);
    assert.equal(schema.service.enabled, true);
    assert.equal(schema.router.enabled, true);
    assert.equal(schema.definition.definitionCode.required, true);
  }
  assert.equal(trigger.definition.version.required, false);
  assert.equal(incident.definition.version.required, true);
  assert.equal(trigger.definition.status.default, "DRAFT");
  assert.deepEqual(trigger.definition.status.enum, ["DRAFT", "ACTIVE", "PAUSED", "ARCHIVED"]);
  assert.equal(incident.definition.status.default, "OPEN");
  assert.deepEqual(incident.definition.status.enum, ["OPEN", "RETRYING", "RESOLVED", "COMPENSATING", "COMPENSATED", "DEAD_LETTER"]);
  assert.equal(incident.definition.instanceCode.required, true);
});
