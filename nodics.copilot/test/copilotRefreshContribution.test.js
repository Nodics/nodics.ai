/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.copilot/test/copilotRefreshContribution.test
 * @description Checks Process refresh contributions before admission and retains their originating owner.
 * @layer test
 * @owner nodics.copilot
 * @override Extend the nodics.copilot test fixtures and expectations when this owner contract changes.
 */

/* Nodics - Copyright (c) 2026. Governed by the root LICENSE. */
"use strict";
/** @file Verifies the explicit Copilot workflow contribution through the real Process owner registry and graph contracts, without installation or runtime grants. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const ownerPath = path.resolve(__dirname, "../modules/copilotApi");
const manifest = require("../modules/copilotApi/data/manifest.json");
const registry = require("../../nodics.process/modules/workflow/src/service/operation/defaultProcessActionAdapterRegistryService");
const contributions = require("../../nodics.process/modules/workflow/src/service/definition/defaultProcessDefinitionContributionService");
const graph = require("../../nodics.process/modules/workflow/src/service/designer/defaultProcessGraphValidationService");

test("explicit Process contribution is immutable, domain-owned and inert until selected", () => {
  global.CONFIG = { get: () => ({}) };
  global.CLASSES = {
    NodicsError: class extends Error {
      constructor(code, message) {
        super(message);
        this.code = code;
      }
    },
  };
  const framework = path.join(__dirname, "../..");
  const utils = require("../../nodics.foundation/modules/nConfig/src/utils/utils");
  global.NODICS = {
    resolveConfigurationModuleName: utils.createConfigurationSelectorReader({ framework, project: framework }),
    getRawModule: (name) =>
      name === "copilotApi" ? { path: ownerPath } : undefined,
  };
  global.SERVICE = { DefaultProcessGraphValidationService: graph };
  const section = manifest.sections.knowledgeRefreshWorkflow;
  assert.equal(section.selectionPolicy, "EXPLICIT");
  assert.equal(section.destinationRole, "PROCESS");
  const [file, checksum] = Object.entries(section.files)[0];
  assert.equal(
    crypto
      .createHash("sha256")
      .update(fs.readFileSync(path.join(ownerPath, "data", file)))
      .digest("hex"),
    checksum,
  );
  const contribution = {
    ...section,
    moduleName: "copilotApi",
    releaseCode: "copilotApi:knowledgeRefreshWorkflow",
    checksum,
    declaredFiles: [file],
  };
  const definitions = contributions.contributionDefinitions(contribution);
  assert.equal(definitions.length, 1);
  assert.equal(definitions[0].ownerModule, "copilotApi");
  assert.deepEqual(definitions[0].policy.contextAllowlist, [
    "sourceCode",
    "expectedPolicyDigest",
  ]);
  assert.equal(section.version, "0.0.0");
  assert.equal(section.versioningPolicy, "IMMUTABLE");
  assert.equal(section.installer, "PROCESS_DEFINITION");
  assert.deepEqual(Object.keys(section.files), ["init-v001/records/process/copilotKnowledgeWorkflowData.js"]);
  const action = definitions[0].graph.nodes.find(
    (node) => node.type === "ACTION",
  );
  assert.equal(action.retry.maximumAttempts, 1);
  assert.equal(registry.findAllowedAction(action.action), undefined);
  assert.equal(registry.ownerDefinition("copilotApi.refreshKnowledge"), undefined);
  assert.equal(require("../modules/copilotApi/package.json").name, manifest.module);
  SERVICE.DefaultDeploymentModuleOwnershipService = {
    selectedModuleMetadata: (field, publication) => publication === "OPERATIONAL"
      ? [{ moduleName: manifest.module, value: require("../modules/copilotApi/package.json").nodics[field] }]
      : [],
    readSelectedModuleProperty(moduleName, fields, publication) {
      assert.equal(moduleName, manifest.module);
      assert.equal(publication, "OPERATIONAL");
      return fields.reduce((owner, field) => owner[field], require("../modules/copilotApi/config/properties"));
    },
  };
  const declaration = registry.ownerDefinition("copilotApi.refreshKnowledge");
  assert.equal(declaration.remote.recordAttempts, true);
  assert.equal(declaration.remote.moduleName, "copilotApi");
  assert.deepEqual(declaration.remote.targetAuthority, { publication: "OPERATIONAL" });
  const callback = require("../modules/copilotApi/src/router/routers").copilotApi.workflow.refreshKnowledge;
  assert.deepEqual(callback.authTokenTypes, ["service"]);
  assert.equal(callback.secured, true);
  assert.equal(callback.permissionConfig, "authSecurity.internalToken.routePermission");
  assert.equal(callback.apiExposure, "moduleInternal");
  assert.equal(callback.key, declaration.remote.apiName);
  assert.equal(callback.operation, "refreshWorkflowKnowledge");
  assert.equal(
    declaration.remote.apiName,
    "/workflow/actions/refreshKnowledge",
  );
  global.CONFIG = {
    get: () => ({
      actionAdapters: { allowedActions: ["copilotApi.refreshKnowledge"] },
    }),
  };
  assert.deepEqual(registry.findAllowedAction(action.action), declaration);
  assert.throws(
    () =>
      contributions.validateContribution(
        { ...contribution, destinationRole: "COPILOT" },
        { definitions },
      ),
    /contract is invalid/,
  );
  assert.throws(
    () =>
      contributions.validateContribution(
        { ...contribution, owningDomain: "foreign" },
        { definitions },
      ),
    /identity is invalid/,
  );
});
