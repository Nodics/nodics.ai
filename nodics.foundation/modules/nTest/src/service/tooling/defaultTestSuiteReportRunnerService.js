/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

/**
 * @module nTest/service/tooling/defaultTestSuiteReportRunnerService
 * @description Runs an arbitrary project test command, streams its output, extracts Nodics test metrics, and writes a structured report under the selected server module.
 * @layer service
 * @owner nTest
 * @override Projects may explicitly replace report parsing or command execution while retaining truthful exit status and output traceability.
 */

const rootPath = path.resolve(process.env.NODICS_HOME || process.cwd());

let exportedService;
module.exports = exportedService = {
    /**
     * Uses the application startup owner for managed project coordinates.
     * @returns {Object}
     */
    projectRuntime: function () {
        const metadata = path.join(rootPath, 'package.json');
        if (fs.existsSync(metadata) && JSON.parse(fs.readFileSync(metadata, 'utf8')).nodics?.kind === 'application') {
            return require('../../../../nTooling/src/service/project/defaultProjectRuntimeStartService');
        }
    },

    /**
     * Resolves the repository build receiver for Framework-owned verification.
     * @returns {Object|undefined}
     */
    repositoryCoordinates: function () {
        const packageFile = path.join(rootPath, 'package.json');
        if (
            !fs.existsSync(packageFile) ||
            JSON.parse(fs.readFileSync(packageFile, 'utf8')).nodics?.kind !== 'framework'
        ) {
            return undefined;
        }
        const owner = require('../../../../nTooling/src/service/command/defaultRepositoryBuildCompositionService');
        return owner.persistentCoordinates(rootPath);
    },

    /**
     * Read project defaults for test report placement.
     * @returns {Object}
     */
    loadProjectDefaults: function () {
        const repository = (this.repositoryCoordinates || exportedService.repositoryCoordinates).call(this);
        if (repository) {
            return {
                defaultEnvironment: path.basename(repository.environmentRoot),
                defaultServer: path.basename(repository.serverRoot),
            };
        }
        const envPath = path.join(rootPath, 'env.js');
        let defaults = {};
        if (fs.existsSync(envPath)) {
            delete require.cache[require.resolve(envPath)];
            defaults = require(envPath)?.defaultOptions || {};
        }
        const runtime = (this.projectRuntime || exportedService.projectRuntime).call(this);
        if (runtime && !defaults.defaultEnvironment) {
            return { ...defaults, defaultEnvironment: runtime.resolveEnvironmentName(rootPath, process.env) };
        }
        return defaults;
    },

    /**
     * Locate the named module beneath the search root.
     * @param {string} moduleName Module identifier.
     * @param {string} currentPath Current search path.
     * @returns {string|undefined}
     */
    findModulePath: function (moduleName, currentPath) {
        if (!moduleName || !fs.existsSync(currentPath)) {
            return undefined;
        }
        let entries = fs.readdirSync(currentPath, { withFileTypes: true });
        let packagePath = path.join(currentPath, 'package.json');
        if (fs.existsSync(packagePath)) {
            let packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
            if (packageJson.name === moduleName) {
                return currentPath;
            }
        }
        for (let entry of entries) {
            if (
                !entry.isDirectory() ||
                [
                    '.git',
                    'node_modules',
                    'generated',
                    '.nodics',
                    'temp',
                    require('../../../../nConfig/config/properties').servers.default.storage.root,
                ].includes(entry.name)
            ) {
                continue;
            }
            let result = (this.findModulePath || exportedService.findModulePath).call(
                this,
                moduleName,
                path.join(currentPath, entry.name)
            );
            if (result) {
                return result;
            }
        }
        return undefined;
    },

    /**
     * Resolve the selected environment’s server directory.
     * @param {string} serverName Selected server.
     * @param {string} environmentName Selected deployment environment.
     * @returns {string|undefined}
     * @throws {Error} A server must be selected with --server, SERVER, S, or defaultOptions.defaultServer or An environment must be selected with --environment, ENV, E, or defaultOptions.defaultEnvironment.
     */
    resolveServerModulePath: function (serverName, environmentName) {
        let defaults = (this.loadProjectDefaults || exportedService.loadProjectDefaults).call(this);
        let selectedServer = serverName || process.env.SERVER || process.env.S || defaults.defaultServer;
        let selectedEnvironment = environmentName || process.env.ENV || process.env.E || defaults.defaultEnvironment;
        if (!selectedServer) {
            throw new Error('A server must be selected with --server, SERVER, S, or defaultOptions.defaultServer');
        }
        if (!selectedEnvironment) {
            throw new Error(
                'An environment must be selected with --environment, ENV, E, or defaultOptions.defaultEnvironment'
            );
        }
        const repository = (this.repositoryCoordinates || exportedService.repositoryCoordinates).call(this);
        if (repository) {
            if (
                selectedServer !== defaults.defaultServer ||
                selectedEnvironment !== defaults.defaultEnvironment ||
                !fs.existsSync(path.join(repository.serverRoot, 'package.json'))
            ) {
                throw new Error('Select the Framework build server and run the repository build before reporting');
            }
            return repository.serverRoot;
        }
        const runtime = (this.projectRuntime || exportedService.projectRuntime).call(this);
        if (runtime) {
            runtime.readManifest(rootPath);
            const selected = runtime.resolveServer(rootPath, selectedServer, {
                ...process.env,
                ENV: selectedEnvironment,
            });
            return path.join(rootPath, 'envs', selected.environment, selected.server);
        }
        let environmentPath = (this.findModulePath || exportedService.findModulePath).call(
            this,
            selectedEnvironment,
            rootPath
        );
        if (!environmentPath) {
            throw new Error('Unable to resolve environment module: ' + selectedEnvironment);
        }
        let serverPath = (this.findModulePath || exportedService.findModulePath).call(
            this,
            selectedServer,
            environmentPath
        );
        if (!serverPath) {
            throw new Error('Unable to resolve server module: ' + selectedServer);
        }
        let packageJson = JSON.parse(fs.readFileSync(path.join(serverPath, 'package.json'), 'utf8'));
        if (!packageJson.nodics || packageJson.nodics.kind !== 'server') {
            throw new Error('Test report owner must be a server module: ' + selectedServer);
        }
        return serverPath;
    },

    /**
     * Derive the server-owned report directory.
     * @param {string} serverName Selected server.
     * @param {string} environmentName Selected deployment environment.
     * @returns {string}
     */
    resolveServerReportDir: function (serverName, environmentName) {
        return path.join(
            (this.resolveServerModulePath || exportedService.resolveServerModulePath).call(
                this,
                serverName,
                environmentName
            ),
            'generated',
            'test-reports'
        );
    },

    /**
     * Reject a report directory outside the selected server boundary.
     * @param {string} reportDir Requested report directory.
     * @param {string} serverName Selected server.
     * @param {string} environmentName Selected deployment environment.
     * @returns {string}
     */
    assertServerOwnedReportDir: function (reportDir, serverName, environmentName) {
        let serverPath = path.resolve(
            (this.resolveServerModulePath || exportedService.resolveServerModulePath).call(
                this,
                serverName,
                environmentName
            )
        );
        let resolvedReportDir = path.resolve(reportDir);
        if (resolvedReportDir.indexOf(serverPath + path.sep) !== 0) {
            throw new Error('Test reports must be written under the selected server module: ' + serverPath);
        }
        return resolvedReportDir;
    },

    /**
     * Run the selected suite and write its report.
     * @returns {void} Completion is reported by the command runner.
     */
    runCli: function () {
        let args = (this.parseArgs || exportedService.parseArgs).call(this, process.argv.slice(2));
        if (!args.command.length) {
            console.error('Usage: npm run test:report -- --suite=<name> -- <command> [args...]');
            process.exit(1);
        }

        let startedAt = new Date();
        let output = '';
        let child = spawn(args.command[0], args.command.slice(1), {
            cwd: rootPath,
            env: Object.assign({}, process.env, {
                ENV: args.environmentName,
                SERVER: args.serverName,
            }),
            shell: false,
        });

        child.stdout.on('data', data => {
            let text = data.toString();
            output += text;
            process.stdout.write(text);
        });
        child.stderr.on('data', data => {
            let text = data.toString();
            output += text;
            process.stderr.write(text);
        });
        child.on('error', error => {
            output += error.stack || error.message;
        });
        child.on('close', (code, signal) => {
            const exitCode = code ?? 128 + (require('node:os').constants.signals[signal] || 0);
            let endedAt = new Date();
            let report = (this.createReport || exportedService.createReport).call(this, {
                suiteName: args.suiteName,
                command: args.command,
                output: output,
                exitCode,
                startedAt: startedAt,
                endedAt: endedAt,
                env: Object.assign({}, process.env, {
                    ENV: args.environmentName,
                    SERVER: args.serverName,
                }),
            });
            let reportPath = (this.writeReport || exportedService.writeReport).call(this, report, args.reportDir);
            console.log('\nTest report:', path.relative(rootPath, reportPath));
            process.exitCode = exitCode;
        });
    },

    /**
     * Translate CLI arguments into test reporting options.
     * @param {Array} argv Command arguments.
     * @returns {Object}
     */
    parseArgs: function (argv) {
        let separatorIndex = argv.indexOf('--');
        let optionArgs = separatorIndex >= 0 ? argv.slice(0, separatorIndex) : argv;
        let command = separatorIndex >= 0 ? argv.slice(separatorIndex + 1) : [];
        let suiteName = 'test';
        let reportDir;
        let serverName;
        let environmentName;

        optionArgs.forEach(arg => {
            if (arg.startsWith('--suite=')) {
                suiteName = arg.substring('--suite='.length);
            } else if (arg.startsWith('--server=')) {
                serverName = arg.substring('--server='.length);
            } else if (arg.startsWith('--environment=')) {
                environmentName = arg.substring('--environment='.length);
            } else if (arg.startsWith('--report-dir=')) {
                reportDir = path.resolve(rootPath, arg.substring('--report-dir='.length));
            }
        });

        let defaults = (this.loadProjectDefaults || exportedService.loadProjectDefaults).call(this);
        serverName = serverName || process.env.SERVER || process.env.S || defaults.defaultServer;
        environmentName = environmentName || process.env.ENV || process.env.E || defaults.defaultEnvironment;
        if (serverName && (this.projectRuntime || exportedService.projectRuntime).call(this)) {
            const selected = (this.resolveServerModulePath || exportedService.resolveServerModulePath).call(
                this,
                serverName,
                environmentName
            );
            serverName = path.basename(selected);
            environmentName = path.basename(path.dirname(selected));
        }
        reportDir =
            reportDir ||
            process.env.NODICS_TEST_REPORT_DIR ||
            (this.resolveServerReportDir || exportedService.resolveServerReportDir).call(
                this,
                serverName,
                environmentName
            );
        reportDir = (this.assertServerOwnedReportDir || exportedService.assertServerOwnedReportDir).call(
            this,
            reportDir,
            serverName,
            environmentName
        );

        return {
            suiteName: suiteName,
            environmentName: environmentName,
            serverName: serverName,
            reportDir: reportDir,
            command: command,
        };
    },

    /**
     * Combine captured results with run and deployment metadata.
     * @param {Object} options Operation options.
     * @returns {Object}
     */
    createReport: function (options) {
        let parsed = (this.parseOutput || exportedService.parseOutput).call(this, options.output || '', {
            fallbackModuleName: options.suiteName,
            completed: options.exitCode === 0,
        });
        return {
            reportType: 'nodics-test-suite',
            reportVersion: 1,
            suiteName: options.suiteName,
            status: options.exitCode === 0 ? 'PASSED' : 'FAILED',
            exitCode: options.exitCode,
            command: options.command,
            startedAt: options.startedAt.toISOString(),
            endedAt: options.endedAt.toISOString(),
            durationMs: options.endedAt.getTime() - options.startedAt.getTime(),
            environment: (this.createEnvironmentSummary || exportedService.createEnvironmentSummary).call(
                this,
                options.env || {}
            ),
            summary: parsed.summary,
            topology: parsed.topology,
            modules: parsed.modules,
            suites: parsed.suites,
            tests: parsed.tests,
            failures: options.exitCode === 0 ? [] : parsed.failures,
        };
    },

    /**
     * Parse suite output into test, module and topology results.
     * @param {*} output Captured suite output.
     * @param {Object} options Operation options.
     * @returns {Object}
     */
    parseOutput: function (output, options) {
        let lines = String(output || '').split(/\r?\n/);
        const native = (this.nodeTestSummary || exportedService.nodeTestSummary).call(this, lines);
        let suites = [];
        let tests = [];
        let modules = new Set();
        let topology = {
            mode: undefined,
            consolidated: [],
            modular: [],
            communication: [],
        };
        let failures = [];

        lines.forEach(line => {
            let npmMatch = line.match(/^> \S+@\d+\.\d+\.\S+ (\S+)/);
            if (npmMatch) {
                suites.push({
                    name: npmMatch[1],
                    source: 'npm',
                });
            }

            let runningMatch = line.match(/^Running (.+\.test\.js)$/);
            if (runningMatch && options?.completed !== false) {
                let testPath = runningMatch[1];
                tests.push({
                    name: path.basename(testPath),
                    path: testPath,
                    moduleName: (this.inferModuleName || exportedService.inferModuleName).call(this, testPath),
                    status: 'PASSED',
                });
                let moduleName = (this.inferModuleName || exportedService.inferModuleName).call(this, testPath);
                if (moduleName) {
                    modules.add(moduleName);
                }
            }

            (this.collectCountTests || exportedService.collectCountTests).call(this, line, tests, modules);
            (this.collectTopology || exportedService.collectTopology).call(this, line, topology);

            if (/failed|error/i.test(line) && !/0 failed/i.test(line)) {
                failures.push(line);
            }
        });

        const completedLinks = options?.completed === false ? [] : topology.communication;
        completedLinks.forEach(item => {
            let moduleName = (this.inferModuleNameFromUrl || exportedService.inferModuleNameFromUrl).call(this, item);
            tests.push({
                name: 'topology-communication',
                path: item,
                moduleName: moduleName,
                status: 'PASSED',
                aggregate: true,
            });
            if (moduleName) {
                modules.add(moduleName);
            }
        });
        if (!native && tests.length === 0 && suites.length > 0 && options?.completed !== false) {
            suites.forEach(suite => {
                let moduleName =
                    (options && options.fallbackModuleName) ||
                    (this.inferModuleNameFromSuite || exportedService.inferModuleNameFromSuite).call(this, suite.name);
                tests.push({
                    name: suite.name,
                    path: undefined,
                    moduleName: moduleName,
                    status: 'PASSED',
                    aggregate: true,
                });
                if (moduleName) {
                    modules.add(moduleName);
                }
            });
        }

        return {
            summary: {
                suiteCount: suites.length,
                testCount: tests.length,
                passedCount: tests.length,
                failedCount: 0,
                skippedCount: 0,
                ...native,
            },
            topology: topology,
            modules: Array.from(modules).sort(),
            suites: suites,
            tests: tests,
            failures: failures,
        };
    },

    /**
     * Accumulates complete Node TAP/spec result summaries. Wrapped file, suite and generated banners
     * can describe the same tests, so their observations stay in tests without inflating these counts.
     * @param {*} lines Test runner output.
     * @returns {Object|undefined}
     */
    nodeTestSummary: function (lines) {
        const strip = require('node:util').stripVTControlCharacters;
        const totals = {
            testCount: 0,
            passedCount: 0,
            failedCount: 0,
            cancelledCount: 0,
            skippedCount: 0,
            todoCount: 0,
        };
        const fields = {
            tests: 'testCount',
            pass: 'passedCount',
            fail: 'failedCount',
            cancelled: 'cancelledCount',
            skipped: 'skippedCount',
            todo: 'todoCount',
        };
        let block;
        let observed = false;
        for (const line of lines) {
            const match = /^(?:#|ℹ) (tests|suites|pass|fail|cancelled|skipped|todo|duration_ms) (\d+(?:\.\d+)?)$/.exec(
                strip(line)
            );
            if (!match) {
                block = undefined;
                continue;
            }
            const [, name, number] = match;
            if (name === 'tests') block = {};
            if (!block || name === 'suites') continue;
            if (name === 'duration_ms') {
                if (
                    Object.keys(block).length === Object.keys(fields).length &&
                    block.testCount ===
                        block.passedCount +
                            block.failedCount +
                            block.cancelledCount +
                            block.skippedCount +
                            block.todoCount
                ) {
                    for (const key of Object.keys(totals)) totals[key] += block[key];
                    observed = true;
                }
                block = undefined;
            } else {
                const value = Number(number);
                if (!Number.isSafeInteger(value) || Object.hasOwn(block, fields[name])) block = undefined;
                else block[fields[name]] = value;
            }
        }
        return observed ? { ...totals, countSource: 'node:test' } : undefined;
    },

    /**
     * Accumulate test counts from a runner summary line.
     * @param {string} line Current source or output line.
     * @param {Array} tests Collected test entries.
     * @param {*} modules Module inventory.
     * @returns {void}
     */
    collectCountTests: function (line, tests, modules) {
        let generatedMatch = line.match(/^Generated tests passed(?:[^:]*): (\d+)/);
        if (generatedMatch) {
            (this.addAggregatedTests || exportedService.addAggregatedTests).call(
                this,
                tests,
                modules,
                'generated',
                Number(generatedMatch[1])
            );
        }
        let routeMatch = line.match(/^Route contract tests passed: (\d+)/);
        if (routeMatch) {
            (this.addAggregatedTests || exportedService.addAggregatedTests).call(
                this,
                tests,
                modules,
                'route-contract',
                Number(routeMatch[1])
            );
        }
        let capabilityMatch = line.match(/^Capability behavior tests passed(?:[^:]*): (\d+)/);
        if (capabilityMatch) {
            (this.addAggregatedTests || exportedService.addAggregatedTests).call(
                this,
                tests,
                modules,
                'capability-behavior',
                Number(capabilityMatch[1])
            );
        }
    },

    /**
     * Append aggregate test entries and update module totals.
     * @param {Array} tests Collected test entries.
     * @param {*} modules Module inventory.
     * @param {string} name Selection name.
     * @param {number} count Number of represented checks.
     * @returns {void}
     */
    addAggregatedTests: function (tests, modules, name, count) {
        for (let index = 0; index < count; index++) {
            tests.push({
                name: name,
                path: undefined,
                moduleName: undefined,
                status: 'PASSED',
                aggregate: true,
            });
        }
        modules.add(name);
    },

    /**
     * Extract deployment evidence from one output line.
     * @param {string} line Current source or output line.
     * @param {*} topology Collected runtime evidence.
     * @returns {void}
     */
    collectTopology: function (line, topology) {
        let modeMatch = line.match(/^Mode: (.+)$/);
        if (modeMatch) {
            topology.mode = modeMatch[1];
        }
        let consolidatedMatch = line.match(/^Consolidated: (.+)$/);
        if (consolidatedMatch) {
            topology.consolidated = consolidatedMatch[1]
                .split(',')
                .map(item => item.trim())
                .filter(Boolean);
        }
        let modularMatch = line.match(/^Modular: (.+)$/);
        if (modularMatch) {
            topology.modular = modularMatch[1]
                .split(',')
                .map(item => item.trim())
                .filter(Boolean);
        }
        let communicationMatch = line.match(/^(?:Consolidated communication|Communication): (.+)$/);
        if (communicationMatch) {
            topology.communication = topology.communication.concat(
                communicationMatch[1]
                    .split(',')
                    .map(item => item.trim())
                    .filter(Boolean)
            );
        }
    },

    /**
     * Project report-safe execution context from the environment.
     * @param {Object} env Process environment.
     * @returns {Object}
     */
    createEnvironmentSummary: function (env) {
        return {
            nodicsEnv: env.NODICS_ENV || null,
            server: env.SERVER || env.S || null,
            node: (this.getRuntimeNodeName || exportedService.getRuntimeNodeName).call(this, env) || null,
            tenant: env.NODICS_TEST_TENANT || null,
            enterprise: env.NODICS_TEST_ENTERPRISE || null,
            policyTenant: env.NODICS_TEST_POLICY_TENANT || env.NODICS_TEST_CONTROL_TENANT || null,
            topologyMode: env.NODICS_TOPOLOGY_MODE || null,
        };
    },

    /**
     * Read the selected runtime node identity.
     * @param {Object} env Process environment.
     * @returns {string|undefined}
     */
    getRuntimeNodeName: function (env) {
        if (env.NODICS_NODE) {
            return env.NODICS_NODE;
        }
        if (env.NODICS_TEST_NODE) {
            return env.NODICS_TEST_NODE;
        }
        if (env.NODE && !env.NODE.includes('/') && !env.NODE.includes('\\')) {
            return env.NODE;
        }
        return undefined;
    },

    /**
     * Identify the test owner from its source path.
     * @param {string} testPath Test source path.
     * @returns {string|undefined}
     */
    inferModuleName: function (testPath) {
        if (!testPath) {
            return undefined;
        }
        let parts = testPath.split(/[\\/]/);
        let testIndex = parts.indexOf('test');
        if (testIndex > 0) {
            return parts[testIndex - 1];
        }
        return undefined;
    },

    /**
     * Identify a test owner from the endpoint path.
     * @param {*} value Input value.
     * @returns {string|undefined}
     */
    inferModuleNameFromUrl: function (value) {
        let match = String(value || '').match(/\/nodics\/([^/]+)\//);
        return match ? match[1] : undefined;
    },

    /**
     * Derive the module label from a recognized suite name.
     * @param {string} suiteName Reported suite name.
     * @returns {string|undefined}
     */
    inferModuleNameFromSuite: function (suiteName) {
        let value = String(suiteName || '');
        let match = value.match(/^test:([^:\s]+)/);
        return match ? match[1] : undefined;
    },

    /**
     * Serialize the report to the selected server directory.
     * @param {Object} report Accumulated audit results.
     * @param {string} reportDir Requested report directory.
     * @returns {string}
     */
    writeReport: function (report, reportDir) {
        fs.mkdirSync(reportDir, { recursive: true });
        let safeSuiteName = String(report.suiteName || 'test').replace(/[^a-zA-Z0-9_-]/g, '_');
        let fileName = safeSuiteName + '-' + report.startedAt.replace(/[:.]/g, '-') + '.json';
        let reportPath = path.join(reportDir, fileName);
        fs.writeFileSync(reportPath, JSON.stringify(report, null, 4));
        return reportPath;
    },
};

if (require.main === module) {
    exportedService.runCli();
}
