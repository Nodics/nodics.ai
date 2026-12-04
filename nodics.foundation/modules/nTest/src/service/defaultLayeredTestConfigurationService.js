/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const fs = require('fs');
const path = require('path');
const _ = require('lodash');

/**
 * @module nTest/service/DefaultLayeredTestConfigurationService
 * @description Discovers declarative UTest and NTest suites from active modules in deterministic module-index order and merges later project, environment, server, and node contributions without inferring behavior from module names.
 * @layer service
 * @owner nTest
 * @override Projects customize discovery through `test.layeredDiscovery.paths` or by overriding this service in a later module layer.
 */
module.exports = {
    /** Loads layered tests during startup only when the runtime test capability is enabled. */
    init: function () {
        const testConfig = CONFIG.get('test') || {};
        const discovery = testConfig.layeredDiscovery;
        if (testConfig.enabled === true && (discovery === undefined ||
            (discovery && typeof discovery === 'object' && !Array.isArray(discovery) &&
                (discovery.enabled === undefined || discovery.enabled === true)))) {
            this.discover(testConfig.layeredDiscovery || {});
        }
        return Promise.resolve(true);
    },

    /** Standard service post-initialization contract. */
    postInit: function () {
        return Promise.resolve(true);
    },

    /**
     * Discovers and composes declarative suites from every active indexed module.
     *
     * @param {Object} options Layered discovery options.
     * @returns {Object} Effective global TEST registry.
     */
    discover: function (options) {
        this.ensureRegistry();
        this.resetRegistry();
        TEST.discovery = { paths: this.getDiscoveryPaths(options), contributions: [], overrides: [] };
        const suitePools = {};
        NODICS.getIndexedModules().forEach(moduleObject => {
            const moduleRoot = fs.realpathSync(moduleObject.path);
            const visited = new Set();
            TEST.discovery.paths.forEach(relativePath => {
                this.getContributionFiles(path.join(moduleRoot, relativePath), moduleRoot, visited).forEach(filePath => {
                    this.mergeContribution(moduleObject, relativePath, filePath, require(filePath), suitePools);
                });
            });
        });
        this.rebuildPoolData();
        return TEST;
    },

    /** Returns normalized configurable discovery paths. */
    getDiscoveryPaths: function (options = {}) {
        const paths = options.paths === undefined ? [] : options.paths;
        if (!Array.isArray(paths)) throw new Error('Layered test discovery paths must be a list');
        const normalized = paths.map(value => {
            if (typeof value !== 'string' || !value.trim() || path.win32.isAbsolute(value) ||
                value.split(/[/\\]/).includes('..')) throw new Error('Layered test discovery paths must be module-relative');
            const relative = path.normalize(value);
            if (relative === '.') throw new Error('Layered test discovery requires a module subdirectory');
            return relative;
        });
        return [...new Set(['test/common', ...normalized])];
    },

    /** Returns module-owned JavaScript files in stable order and visits linked directories once. */
    getContributionFiles: function (rootPath, moduleRoot, visited = new Set()) {
        if (!fs.existsSync(rootPath)) return [];
        const realPath = fs.realpathSync(rootPath);
        moduleRoot ??= realPath;
        const relative = path.relative(moduleRoot, realPath);
        if (relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) {
            throw new Error('Layered test contribution is outside the active module');
        }
        if (visited.has(realPath)) return [];
        visited.add(realPath);
        const entry = fs.statSync(realPath);
        if (entry.isFile()) return realPath.endsWith('.js') ? [realPath] : [];
        if (!entry.isDirectory()) return [];
        return fs.readdirSync(realPath).sort().flatMap(name =>
            this.getContributionFiles(path.join(realPath, name), moduleRoot, visited));
    },

    /** Merges one module-owned test contribution and records its effective source. */
    mergeContribution: function (moduleObject, relativePath, filePath, contribution, suitePools) {
        Object.keys(contribution || {}).forEach(suiteName => {
            const suite = contribution[suiteName];
            if (!suite || !suite.options) return;
            const poolName = String(suite.options.type || 'utest').toLowerCase() === 'ntest' ? 'nTestPool' : 'uTestPool';
            const previousPool = suitePools[suiteName];
            const overridden = !!previousPool || !!TEST[poolName].suites[suiteName];
            const inheritedSuite = previousPool ? TEST[previousPool].suites[suiteName] : TEST[poolName].suites[suiteName];
            if (previousPool && previousPool !== poolName) delete TEST[previousPool].suites[suiteName];
            TEST[poolName].suites[suiteName] = _.merge({}, inheritedSuite || {}, suite);
            TEST[poolName].data = _.merge(TEST[poolName].data, suite.data || {});
            suitePools[suiteName] = poolName;
            const trace = {
                moduleName: moduleObject.name,
                moduleKind: this.getModuleKind(moduleObject),
                relativePath: relativePath,
                file: this.relativeFile(filePath),
                suiteName: suiteName,
                pool: poolName
            };
            TEST.discovery.contributions.push(trace);
            if (overridden) TEST.discovery.overrides.push(trace);
        });
    },

    /** Returns canonical package kind from the raw registry with an indexed-fixture fallback. */
    getModuleKind: function (moduleObject) {
        const rawModule = NODICS.getRawModule && NODICS.getRawModule(moduleObject.name);
        const metadata = rawModule && rawModule.metaData || moduleObject.metaData;
        return metadata && metadata.nodics && metadata.nodics.kind;
    },

    /** Ensures callers and isolated tests receive the standard pool structure. */
    ensureRegistry: function () {
        global.TEST = global.TEST || {};
        ['uTestPool', 'nTestPool'].forEach(poolName => {
            TEST[poolName] = TEST[poolName] || {};
            TEST[poolName].data = TEST[poolName].data || {};
            TEST[poolName].suites = TEST[poolName].suites || {};
        });
    },

    /** Clears previously discovered suites so reloads cannot retain inactive module contributions. */
    resetRegistry: function () {
        ['uTestPool', 'nTestPool'].forEach(poolName => {
            TEST[poolName].data = {};
            TEST[poolName].suites = {};
        });
    },

    /** Rebuilds pool-level shared data from effective suites after all overrides. */
    rebuildPoolData: function () {
        ['uTestPool', 'nTestPool'].forEach(poolName => {
            TEST[poolName].data = {};
            Object.keys(TEST[poolName].suites).forEach(suiteName => {
                TEST[poolName].data = _.merge(TEST[poolName].data, TEST[poolName].suites[suiteName].data || {});
            });
        });
    },

    /** Returns a diagnostic path without exposing unrelated absolute filesystem roots. */
    relativeFile: function (filePath) {
        const home = NODICS.getNodicsHome && NODICS.getNodicsHome();
        return home ? path.relative(home, filePath) : filePath;
    }
};
