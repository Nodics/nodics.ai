/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const tooling = require("../src/service/defaultToolingCommandService");

/** @module nTooling/test/toolingContributionSyntax @description Ensures inert contribution discovery handles normal JS property syntax. @owner nTooling @layer test
 * @override Add project-specific cases in the contributing module’s test suite.
 */
test("offline discovery supports quoted keys, ordinary keys and JSON without confusing text with configuration", t => {
  const fs = require("node:fs");
  const path = require("node:path");
  const home = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "nodics-tooling-syntax-"));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const file = path.join(home, "properties.js");
  for (const key of ["tooling", "'tooling'", '"tooling"']) {
    fs.writeFileSync(file, 'throw new Error("unrelated"); module.exports = {' + key + ': { acceptance: { enabled: true } } };');
    assert.deepEqual(tooling.readToolingSection(file, "acceptance"), { enabled: true });
  }
  fs.writeFileSync(file, '/* tooling: {} */ module.exports = { note: "tooling: { }", tooling: false };');
  assert.deepEqual(tooling.readToolingSection(file, "commands"), {});
  const data = path.join(home, "properties.json");
  fs.writeFileSync(data, JSON.stringify({ tooling: { acceptance: { enabled: false } } }));
  assert.deepEqual(tooling.readToolingSection(data, "acceptance"), { enabled: false });
});

test("command discovery reads only inert data from the exported tooling section", t => {
  const fs = require("node:fs");
  const path = require("node:path");
  const home = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "nodics-command-source-"));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const file = path.join(home, "properties.js");
  fs.writeFileSync(file, [
    'throw new Error("unrelated source");',
    'module.exports = { nested: { tooling: { commands: { unused: {} } } },',
    'tooling: { commands: { actual: { arguments: ["help"], handler: "handler.js" } } } };'
  ].join("\n"));
  assert.deepEqual(tooling.loadToolingCommands(file), { actual: { arguments: ["help"], handler: "handler.js" } });
  fs.writeFileSync(file, 'module.exports = { tooling: { commands: { actual: { description: String(23) } } } };');
  assert.throws(() => tooling.loadToolingCommands(file), /executable or unresolved configuration source/);
  fs.writeFileSync(path.join(home, "declarations.json"), JSON.stringify({ inherited: { handler: "in-module.js" } }));
  fs.writeFileSync(file, 'module.exports = { tooling: { commands: require("./declarations.json") } };');
  assert.deepEqual(tooling.loadToolingCommands(file), { inherited: { handler: "in-module.js" } });
});

test("customer metadata preserves the defining module of each command executable", t => {
  const fs = require("node:fs");
  const path = require("node:path");
  const { execFileSync } = require("node:child_process");
  const home = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "nodics-command-layers-"));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const cli = path.resolve(__dirname, "../bin/nodics-tool.js");
  const command = "fixture:resolve-owner";
  const declaration = (directory, index, fields) => {
    const root = path.join(home, directory);
    fs.mkdirSync(path.join(root, "config"), { recursive: true });
    fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ name: directory, index }));
    fs.writeFileSync(path.join(root, "nodics.js"), "module.exports = {};");
    fs.writeFileSync(path.join(root, "config/properties.js"),
      "module.exports = " + JSON.stringify({ tooling: { commands: { [command]: fields } } }));
    return root;
  };
  const owner = declaration("toolingOwner", "50000.1", { handler: "@nTooling/node-script", script: "show.js" });
  const customer = declaration("customerTooling", "50000.2", { description: "Customer wording" });
  fs.writeFileSync(path.join(owner, "show.js"), "console.log('owner', process.argv[2]);");
  const run = () => execFileSync(process.execPath, [cli, command, "--home=" + home, "input"], { encoding: "utf8" }).trim();
  assert.equal(run(), "owner input");
  fs.writeFileSync(path.join(customer, "custom.js"), "console.log('customer', process.argv[2]);");
  declaration("customerTooling", "50000.2", { script: "custom.js" });
  assert.equal(run(), "customer input");
});
