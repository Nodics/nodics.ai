/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

/**
 * @module nTest/service/tooling/defaultRouteContractTestRunnerService
 * @description Discovers and executes module-owned route contract tests throughout a target Nodics project.
 * @layer service
 * @owner nTest
 * @override Projects extend coverage by adding route contract tests or explicitly replacing this command.
 */

const rootPath = path.resolve(process.env.NODICS_HOME || process.cwd());
const skippedDirectories = new Set(['.git', 'node_modules']);

/** Executes route contract tests when invoked as a tooling command. */

let exportedService;
module.exports = exportedService = {
    /**
     * Run the selected route contract checks.
     * @returns {void} Completion is reported by the command runner.
     */
    runCli: function () {
        const tests = (this.collectRouteContractTests || exportedService.collectRouteContractTests)
            .call(this, rootPath)
            .sort();

        if (tests.length === 0) {
            console.log('No route contract tests found.');
            process.exit(0);
        }

        tests.forEach(testPath => {
            const relativePath = path.relative(rootPath, testPath);
            console.log(`\nRunning ${relativePath}`);
            const result = spawnSync(process.execPath, [testPath], {
                cwd: rootPath,
                stdio: 'inherit',
            });

            if (result.status !== 0) {
                process.exit(result.status || 1);
            }
        });

        console.log(`\nRoute contract tests passed: ${tests.length}`);
    },

    /**
     * Collect route contract test paths into the supplied list.
     * @param {string} currentPath Current search path.
     * @param {Array} [tests] Collected test entries.
     * @returns {Array}
     */
    collectRouteContractTests: function (currentPath, tests = []) {
        const entries = fs.readdirSync(currentPath, { withFileTypes: true });

        entries.forEach(entry => {
            const entryPath = path.join(currentPath, entry.name);
            if (entry.isDirectory()) {
                if (!skippedDirectories.has(entry.name)) {
                    (this.collectRouteContractTests || exportedService.collectRouteContractTests).call(
                        this,
                        entryPath,
                        tests
                    );
                }
                return;
            }

            if (!entry.isFile()) return;
            const isRouteContractTest =
                entry.name.endsWith('RouteContract.test.js') && entryPath.split(path.sep).includes('test');
            if (isRouteContractTest) {
                tests.push(entryPath);
            }
        });

        return tests;
    },
};

if (require.main === module) {
    exportedService.runCli();
}
