/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/**
 * @module nConfig/test/deploymentProjectionExternalLayer
 * @description Checks external layer precedence and offline log transport isolation on the real selected-server loader.
 * @owner config
 * @layer test
 * @override Exercise project-specific behavior in the contributing module’s tests and retain the config owner checks.
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const test = require("node:test");
const framework = path.resolve(__dirname, "../../../..");
const projection = require("../src/service/defaultDeploymentConfigurationProjectionService");

if (process.argv[2] === "--offline-child") {
    const [projectRoot, environment, server] = process.argv.slice(3);
    const logger = require("../src/service/DefaultLoggerService");
    logger.createLogger = () => { throw new Error("Runtime logger constructed during offline discovery"); };
    projection.resolve({ projectRoot, frameworkRoot: framework, environment, server }).then(result => {
        assert.deepEqual(result.properties.projectionCase, { inherited: "node", overlay: "node", last: "second" });
        assert.deepEqual(result.modules, global.NODICS.getActiveModules());
        process.exit(0);
    }).catch(error => { console.error(error); process.exit(1); });
} else {
    test("selected source projection applies external layers in order without constructing runtime loggers", t => {
        const builder = require("../../nTooling/src/service/command/defaultRepositoryBuildCompositionService");
        const fixture = builder.create(framework);
        t.after(() => builder.remove(fixture));
        const file = path.join(fixture.serverRoot, "config", "properties.js");
        const properties = require(file);
        const first = path.join(fixture.root, "first.js"), second = path.join(fixture.root, "second.js");
        fs.writeFileSync(first, 'module.exports = { projectionCase: { overlay: { $config: "ref", path: "projectionCase.inherited" }, last: "first" } };');
        fs.writeFileSync(second, 'module.exports = { projectionCase: { last: "second" } };');
        properties.projectionCase = { inherited: "node" };
        properties.externalPropertyFile = { $config: "replace", value: [first, path.join(fixture.root, "optional.js"), second] };
        fs.writeFileSync(file, "module.exports = " + JSON.stringify(properties) + ";\n");
        const linkRoot = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "nodics-projection-alias-"));
        t.after(() => fs.rmSync(linkRoot, { recursive: true, force: true }));
        const alias = path.join(linkRoot, "selected-project");
        fs.symlinkSync(fixture.root, alias, "dir");
        const result = spawnSync(process.execPath, [__filename, "--offline-child", alias, fixture.environmentName, fixture.serverName],
            { encoding: "utf8", timeout: 30000, env: { PATH: process.env.PATH, HOME: process.env.HOME } });
        assert.equal(result.status, 0, result.stderr);
        assert.equal(result.stdout, "");
        fs.symlinkSync(fixture.serverRoot, path.join(fixture.environmentRoot, "hiddenServer"), "dir");
        const hidden = spawnSync(process.execPath, [__filename, "--offline-child", alias, fixture.environmentName, "hiddenServer"],
            { encoding: "utf8", timeout: 30000, env: { PATH: process.env.PATH, HOME: process.env.HOME } });
        assert.notEqual(hidden.status, 0);
        assert.match(hidden.stderr, /Installed source path escapes its trusted root/);
    });
}
