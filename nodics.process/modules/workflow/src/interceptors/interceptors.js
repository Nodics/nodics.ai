/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
"use strict";
/**
 * @module workflow/src/interceptors/interceptors
 * @description Protects source-owned review retirement evidence at generated mutation boundaries.
 * @layer interceptor
 * @owner workflow
 * @override Later layers may tighten admission without allowing generic writes to manufacture retirement.
 */
module.exports = {
  protectTaskRetirementSave: {
    type: "schema",
    item: "processTask",
    trigger: "preSave",
    active: "true",
    index: -30,
    handler: "DefaultProcessRuntimeLifecycleService.protectTaskRetirementSave",
  },
  protectTaskRetirementUpdate: {
    type: "schema",
    item: "processTask",
    trigger: "preUpdate",
    active: "true",
    index: -30,
    handler: "DefaultProcessRuntimeLifecycleService.protectTaskRetirement",
  },
  protectTaskRetirementRemove: {
    type: "schema",
    item: "processTask",
    trigger: "preRemove",
    active: "true",
    index: -30,
    handler: "DefaultProcessRuntimeLifecycleService.protectTaskRetirement",
  },
  protectInstanceRetirementSave: {
    type: "schema",
    item: "processInstance",
    trigger: "preSave",
    active: "true",
    index: -30,
    handler: "DefaultProcessRuntimeLifecycleService.protectInstanceRetirementSave",
  },
  protectInstanceRetirementUpdate: {
    type: "schema",
    item: "processInstance",
    trigger: "preUpdate",
    active: "true",
    index: -30,
    handler: "DefaultProcessRuntimeLifecycleService.protectInstanceRetirement",
  },
  protectInstanceRetirementRemove: {
    type: "schema",
    item: "processInstance",
    trigger: "preRemove",
    active: "true",
    index: -30,
    handler: "DefaultProcessRuntimeLifecycleService.protectInstanceRetirement",
  },
};

for (const trigger of ['preSave', 'preUpdate', 'preRemove']) {
    module.exports['processTriggerScheduledSubject_' + trigger] = {
        type: 'schema', item: 'processTrigger', trigger, active: 'true', index: -40,
        handler: 'DefaultProcessScheduledActionService.protectTriggerSubject',
    };
}

for (const item of ["workflowOperationControl", "workflowRuntimeReceiverApproval"]) {
  for (const [trigger, guard] of [
    ["preGet", "guardRead"], ["preSave", "guardSave"], ["preUpdate", "guardUpdate"], ["preRemove", "fail"],
  ]) {
    module.exports[item + trigger] = {
      type: "schema", item, trigger, active: "true", index: -80,
      handler: "DefaultRuntimeReceiverApprovalService." + guard,
    };
  }
}

for (const [trigger, guard] of [
    ['preGet', 'guardRead'], ['preSave', 'guardSave'], ['preUpdate', 'guardUpdate'], ['preRemove', 'fail'],
]) {
    module.exports['workflowDelegationControl' + trigger] = {
        type: 'schema', item: 'workflowDelegationControl', trigger, active: 'true', index: -80,
        handler: 'DefaultRuntimeReceiverApprovalService.' + guard,
    };
}
