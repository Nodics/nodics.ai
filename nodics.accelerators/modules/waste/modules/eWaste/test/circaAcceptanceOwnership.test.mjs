/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module eWaste/test/circaAcceptanceOwnership
 * @description Checks Circa discovery and inert planning in an unrelated project before any receiver call.
 * @layer test
 * @owner eWaste
 * @override Supply project-specific input assertions in the consuming project's own tests.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { selectedEnvironment, selectedPack } from "../src/service/acceptance/defaultCircaAcceptanceContextService.mjs";
import { main, OWNER_OPERATIONS } from "../src/service/acceptance/defaultCircaAcceptanceService.mjs";

test("the local Circa plan follows a renamed project and requires one application source for Sample operations", async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "circa-project-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const declare = (directory, name, kind, extra = {}) => {
    const folder = path.join(root, directory);
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(path.join(folder, "package.json"), JSON.stringify({
      name, index: "9700.1", nodics: { kind, runtimeModule: true, ...extra },
    }));
  };
  declare("", "retail.example", "application");
  declare("envs/retailLocal", "retailLocal", "group", { deploymentClass: "LOCAL" });
  declare("envs/review", "review", "group", { deploymentClass: "TEST" });
  const environment = { NODICS_PROJECT_ROOT: root, NODICS_FRAMEWORK_ROOT: fileURLToPath(new URL("../../../../../..", import.meta.url)) };
  assert.equal(selectedEnvironment(root, environment), "retailLocal");
  assert.throws(() => selectedEnvironment(root, environment, "review"), /CIRCA_LOCAL_DEPLOYMENT_REQUIRED/);
  assert.throws(() => selectedPack(root), /CIRCA_APPLICATION_PACK_REQUIRED/);
  const application = { salesChannelApplication: { sourceModule: "eWaste", applicationCodePath: "eWaste.application.code" } };
  declare("modules/off", "off", "content-pack", { ...application, runtimeModule: false });
  declare("modules/retired", "retired", "content-pack", { ...application, retired: true });
  declare("modules/component", "component", "capability", application);
  assert.throws(() => selectedPack(root), /CIRCA_APPLICATION_PACK_REQUIRED/);
  declare("modules/reuse", "reuse", "content-pack", application);
  assert.equal(selectedPack(root).name, "reuse");
  const { report } = await main([], { environment, executeOperation: () => assert.fail("A preview dispatched an operation") });
  assert.equal(report.mode, "DRY_RUN");
  assert.equal(report.environment, "retailLocal");
  assert.deepEqual(new Set(report.operations.map(item => item.code)), new Set(Object.keys(OWNER_OPERATIONS)));
  declare("modules/other", "other", "content-pack", application);
  assert.throws(() => selectedPack(root), /CIRCA_APPLICATION_PACK_REQUIRED/);
});
