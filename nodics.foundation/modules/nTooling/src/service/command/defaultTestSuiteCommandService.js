/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const fs = require('node:fs');
const path = require('path');
const { spawnSync } = require('child_process');
const defaultProperties = require('../../../config/properties');

/**
 * @module nTooling/service/command/defaultTestSuiteCommandService
 * @description Runs named Nodics test suites from tooling-owned suite configuration so root package scripts use the Framework-owned basic and full release graph.
 * @layer service
 * @owner nTooling
 * @override The Framework registry supplies suite steps. Project suites select ordered test files under test/suites.json.
 */
module.exports = {
    /**
     * Reads a `--name=value` command option.
     *
     * @param {string[]} args Command arguments.
     * @param {string} name Option name.
     * @returns {string|undefined} Option value.
     */
    readOption: function (args, name) {
        const prefix = name + '=';
        const match = (args || []).find(arg => arg.indexOf(prefix) === 0);
        return match ? match.slice(prefix.length) : undefined;
    },

    /**
     * Resolves the requested suite from CLI arguments.
     *
     * @param {string[]} args Command arguments.
     * @returns {string} Suite name.
     */
    resolveSuiteName: function (args) {
        return this.readOption(args, '--suite') || (args || []).find(arg => !arg.startsWith('-'));
    },

    /**
     * Returns the test suites declared by the Framework tooling owner.
     *
     * @returns {Object<string,Object[]>} Suite definitions.
     */
    getSuites: function () {
        return defaultProperties.tooling.testSuites || {};
    },

    /**
     * Resolve offline selections before spawning anything. A project may compose file lists,
     * standalone test files and fixed verification commands, never npm, shell or arbitrary flags.
     * @param {string} root Project checkout.
     * @param {string} name Selection under test/suites.json.
     * @returns {Object[]} Ordered invocations shared by discovery and execution.
     */
    projectPlan: function (root, name) {
        const home = fs.realpathSync(root);
        const selection = path.join(home, 'test', 'suites.json');
        if (fs.realpathSync(selection) !== selection || !fs.statSync(selection).isFile())
            throw new Error('Expected project test selections under test/suites.json');
        const suites = JSON.parse(fs.readFileSync(selection, 'utf8'));
        const seen = new Set();
        const visited = new Set();
        const file = value => {
            if (typeof value !== 'string' ||
                !/^(?:modules\/[\w.-]+\/)?test\/(?:[\w.-]+\/)*[\w.-]+\.test\.m?js$/.test(value) ||
                value.split('/').some(segment => segment === '.' || segment === '..') || seen.has(value))
                throw new Error('Invalid or duplicate project test file: ' + value);
            const target = path.join(home, value);
            if (fs.realpathSync(target) !== target || !fs.statSync(target).isFile())
                throw new Error('Project tests must be regular files inside the checkout: ' + value);
            seen.add(value);
            return value;
        };
        const expand = key => {
            const rows = typeof key === 'string' && Object.hasOwn(suites, key) && suites[key];
            if (!Array.isArray(rows) || !rows.length || visited.has(key))
                throw new Error('Unknown, empty or recursive project test selection: ' + key);
            visited.add(key);
            if (typeof rows[0] === 'string') return [{ files: rows.map(file) }];
            return rows.flatMap(step => {
                const fields = Object.keys(step || {}).sort().join(',');
                if (fields === 'suite') return expand(step.suite);
                if (fields === 'concurrency,suite' && Number.isSafeInteger(step.concurrency) && step.concurrency > 0) {
                    const group = expand(step.suite);
                    if (group.length === 1 && group[0].files) return [{ ...group[0], concurrency: step.concurrency }];
                }
                if (fields === 'node') return [{ node: file(step.node) }];
                if (fields === 'module' && typeof step.module === 'string' && /^[\w-][\w.-]*$/.test(step.module)) {
                    const directory = 'modules/' + step.module + '/test';
                    const target = path.join(home, directory);
                    if (fs.realpathSync(target) !== target) throw new Error('Linked module test directory');
                    const names = fs.readdirSync(target).sort();
                    const files = ['.test.js', '.test.mjs'].flatMap(extension =>
                        names.filter(entry => entry.endsWith(extension)).map(entry => file(directory + '/' + entry)));
                    if (files.length) return [{ files }];
                }
                if (fields === 'tool' || (fields === 'environment,tool' &&
                    typeof step.environment === 'string' && /^[A-Za-z][\w.-]*$/.test(step.environment))) {
                    const args = step.environment ? ['--environment=' + step.environment] : [];
                    if (step.tool === 'docs:check') return [{ tool: ['project:run', step.tool, ...args] }];
                    if (step.tool === 'project:validate') return [{ tool: [step.tool, ...args] }];
                    if (!args.length && step.tool === 'quality:ownership') return [{ tool: [step.tool] }];
                }
                throw new Error('Invalid project test step in ' + key);
            });
        };
        return expand(name);
    },

    /** Return the ordered files from the same validated plan used for execution. */
    projectTestFiles: function (root, name) {
        return this.projectPlan(root, name).flatMap(step => step.files || step.node || []);
    },

    /**
     * Spawns a command and fails when it exits unsuccessfully.
     *
     * @param {Object} context Tooling command context.
     * @param {string} command Executable name.
     * @param {string[]} args Executable arguments.
     * @returns {void}
     */
    spawn: function (context, command, args) {
        const result = spawnSync(command, args, {
            cwd: context.home,
            env: Object.assign({}, process.env, { NODICS_HOME: context.home }),
            stdio: 'inherit'
        });
        if (result.error) {
            throw result.error;
        }
        if (result.status !== 0) {
            throw new Error('Test suite command failed with exit code ' + result.status + ': ' + command + ' ' + args.join(' '));
        }
    },

    /**
     * Executes one suite step.
     *
     * @param {Object} context Tooling command context.
     * @param {Object<string,Object[]>} suites Suite registry.
     * @param {Object} step Suite step.
     * @param {string[]} stack Active suite recursion stack.
     * @returns {void}
     */
    runStep: function (context, suites, step, stack) {
        if (step.suite) {
            this.runSuite(context, suites, step.suite, stack);
        } else if (step.npm) {
            this.spawn(context, 'npm', ['run', step.npm].concat(step.args || []));
        } else if (step.node) {
            this.spawn(context, process.execPath, [path.resolve(context.home, step.node)].concat(step.args || []));
        } else if (step.tool) {
            const toolPath = path.join(context.frameworkHome, 'nodics.foundation', 'modules', 'nTooling', 'bin', 'nodics-tool.js');
            this.spawn(context, process.execPath, [toolPath].concat(step.tool, step.args || []));
        } else {
            throw new Error('Invalid test suite step: ' + JSON.stringify(step));
        }
    },

    /**
     * Runs a named suite and nested suites.
     *
     * @param {Object} context Tooling command context.
     * @param {Object<string,Object[]>} suites Suite registry.
     * @param {string} suiteName Suite name.
     * @param {string[]} stack Active suite recursion stack.
     * @returns {void}
     */
    runSuite: function (context, suites, suiteName, stack) {
        if (!suites[suiteName]) {
            throw new Error('Unknown Nodics test suite: ' + suiteName);
        }
        if (stack.includes(suiteName)) {
            throw new Error('Circular Nodics test suite reference: ' + stack.concat(suiteName).join(' -> '));
        }
        console.log('\nNodics test suite: ' + suiteName);
        suites[suiteName].forEach(step => this.runStep(context, suites, step, stack.concat(suiteName)));
    },

    /**
     * Runs the requested configured test suite.
     *
     * @param {Object} context Tooling command context.
     * @returns {Promise<boolean>} Resolves when the suite passes.
     */
    run: async function (context) {
        const suiteName = this.resolveSuiteName(context.args);
        if (!suiteName) {
            console.log('Available Nodics test suites: ' + Object.keys(this.getSuites()).sort().join(', '));
            return true;
        }
        if (suiteName.startsWith('project:')) {
            const plan = this.projectPlan(context.home, suiteName.slice('project:'.length));
            const concurrency = this.readOption(context.args, '--test-concurrency');
            if (concurrency !== undefined && (plan.length !== 1 || !plan[0].files ||
                !/^[1-9]\d*$/.test(concurrency) || !Number.isSafeInteger(Number(concurrency))))
                throw new Error('Invalid project test concurrency');
            for (const step of plan) {
                if (step.files) {
                    const limit = concurrency || step.concurrency;
                    const args = limit ? ['--test', '--test-concurrency=' + limit] : ['--test'];
                    this.spawn(context, process.execPath, args.concat(step.files));
                } else if (step.tool) {
                    this.runStep(context, {}, { tool: step.tool, args: ['--home=' + context.home] }, []);
                } else {
                    this.runStep(context, {}, step, []);
                }
            }
            return true;
        }
        this.runSuite(context, this.getSuites(), suiteName, []);
        return true;
    }
};
