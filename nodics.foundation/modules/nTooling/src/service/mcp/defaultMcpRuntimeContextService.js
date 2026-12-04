/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/service/mcp/defaultMcpRuntimeContextService
 * @description Explains Nodics runtime hierarchy, active-module declarations, artifact ownership, and override paths from source files without bootstrapping or redefining runtime configuration.
 * @layer service
 * @owner nTooling
 * @override Runtime-aware MCP adapters may enrich this report with approved runtime resolver output later, but this service must remain a source-backed explanation layer.
 */
const fs = require('fs');
const path = require('path');
const governanceService = require('./defaultMcpGovernanceService');
const sourceReader = require('../quality/defaultDesignPrincipleAuditService');
const runtime = require('../project/defaultProjectRuntimeStartService');
const topology = require('../../../../nConfig/src/service/DefaultFrameworkInitializerService');
const moduleRegistry = require('../../../../nConfig/src/utils/utils');

module.exports = {
    /** Describes actual declared selectors without executing project code or expanding a runtime binding. */
    activationDeclaration: function (home, selected, framework) {
        const layers = [];
        if (selected) {
            const topologyActivation = selected.kind === 'server' && topology.readServerTopologyProperties(selected.path).activeModules;
            if (topologyActivation) layers.push({ source: path.join(selected.path, 'package.json'), value: topologyActivation });
            const properties = path.join(selected.path, 'config', 'properties.js');
            if (fs.existsSync(properties)) {
                const declaration = sourceReader.readPropertySource(properties, home, new Set(), ['activeModules']);
                if (declaration !== undefined) layers.push({ source: properties, value: declaration });
            }
        }
        const declarations = layers.map(({ source, value }) => {
            const layer = { source: governanceService.toRelative(home, source), groups: [], modules: [], bindings: [] };
            for (const field of ['groups', 'modules']) {
                const selectors = value?.[field];
                if (selectors === undefined) continue;
                for (const selector of Array.isArray(selectors) ? selectors : [selectors]) {
                    if (typeof selector === 'string') layer[field].push(selector);
                    else if (selector?.$config === 'composition') {
                        layer.bindings.push({ field, operator: 'composition', name: selector.name, selection: selector.field });
                    } else layer.bindings.push({ field, operator: 'runtime' });
                }
            }
            if (value?.$config) layer.bindings.push({ field: 'activeModules', operator: 'runtime' });
            return layer;
        });
        const groups = [...new Set(declarations.flatMap(layer => layer.groups))];
        const modules = [...new Set(declarations.flatMap(layer => layer.modules))];
        let unresolvedGroups = [], unresolvedModules = [];
        if (groups.length || modules.length) {
            const installed = moduleRegistry.readInstalledSourceIndex({
                framework: framework || runtime.resolveFrameworkRoot(home, process.env), project: home,
            }).modules;
            const missing = (value, groupOnly) => {
                const found = moduleRegistry.resolveConfigurationModuleName(value, installed, { groupOnly });
                return !installed[found] || (groupOnly && moduleRegistry.getModuleKind(installed[found].metaData) !== 'group');
            };
            unresolvedGroups = groups.filter(name => missing(name, true));
            unresolvedModules = modules.filter(name => missing(name, false));
        }
        return {
            source: declarations.at(-1)?.source || null,
            groups, modules, unresolvedGroups, unresolvedModules,
            declarations,
        };
    },

    /**
     * Finds the nearest module of a given kind above a module path.
     * @param {Object[]} modules Discovered modules.
     * @param {Object} moduleObject Starting module.
     * @param {string} kind Required kind.
     * @returns {Object|null} Matching module or null.
     */
    findAncestorByKind: function (modules, moduleObject, kind) {
        if (!moduleObject) {
            return null;
        }
        const candidates = modules.filter(candidate => candidate.kind === kind && moduleObject.relativePath.indexOf(candidate.relativePath + '/') === 0);
        candidates.sort((left, right) => right.relativePath.length - left.relativePath.length);
        return candidates[0] || null;
    },

    /**
     * Builds source-backed runtime context for a selected server or path.
     * @param {Object} options Runtime context options.
     * @returns {Object} Runtime context report.
     */
    createRuntimeContext: function (options = {}) {
        const home = path.resolve(options.home || process.env.NODICS_HOME || process.cwd());
        const modules = governanceService.discoverModules(home, home, [])
            .sort((left, right) => left.relativePath.localeCompare(right.relativePath));
        const targetPath = governanceService.resolveInsideHome(home, options.server || options.path || '.');
        const byName = options.server ? modules.filter(moduleObject => moduleObject.name === options.server) : [];
        const exact = modules.find(moduleObject => moduleObject.relativePath === options.server);
        if (!exact && byName.length > 1) throw new Error('Select the server by its deployment-relative path');
        let selectedModule = exact || byName[0] || governanceService.findOwningModule(modules, targetPath);
        if (selectedModule && selectedModule.kind !== 'server') {
            selectedModule = this.findAncestorByKind(modules, selectedModule, 'server') || selectedModule;
        }
        const environmentRoot = selectedModule?.kind === 'server' && path.dirname(selectedModule.path);
        const environment = environmentRoot && topology.discoverDeploymentEnvironments(home)
            .find(entry => path.join(home, 'envs', entry.code) === environmentRoot);
        const environmentModule = environment ? modules.find(entry => entry.path === environmentRoot) :
            this.findAncestorByKind(modules, selectedModule, 'environment');
        const nodeModules = selectedModule ? modules.filter(moduleObject => moduleObject.kind === 'node' &&
            moduleObject.relativePath.indexOf(selectedModule.relativePath + '/') === 0) : [];
        return {
            contract: 'Nodics MCP Phase 3 runtime-aware context',
            sourceBacked: true,
            runtimeBootstrap: false,
            selectedServer: selectedModule && {
                name: selectedModule.name,
                path: selectedModule.relativePath,
                kind: selectedModule.kind,
                index: selectedModule.index
            },
            environment: environmentModule && {
                name: environmentModule.name,
                path: environmentModule.relativePath,
                index: environmentModule.index
            },
            nodes: nodeModules.map(moduleObject => ({
                name: moduleObject.name,
                path: moduleObject.relativePath,
                index: moduleObject.index
            })),
            activeModuleDeclaration: this.activationDeclaration(home, selectedModule, options.framework),
            overridePath: [
                'framework module defaults',
                'project module defaults',
                'environment module configuration',
                'server package activation and server property overrides',
                'node module instance overrides',
                'tenant runtime governance where available'
            ],
            artifactOwnership: selectedModule ? governanceService.buildChangeImpact(home, modules, [selectedModule.relativePath]) : []
        };
    }
};
