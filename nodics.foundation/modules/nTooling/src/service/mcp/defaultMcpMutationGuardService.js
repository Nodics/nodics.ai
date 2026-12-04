/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/service/mcp/defaultMcpMutationGuardService
 * @description Produces guarded mutation and generation plans for MCP clients so module scaffolding, docs, generated artifacts, build, and clean actions remain explicit and contract-driven.
 * @layer service
 * @owner nTooling
 * @override Future mutation executors may consume these plans, but they must preserve explicit action classification, approval requirements, source-of-truth checks, and validation gates.
 */
const path = require('path');
const governanceService = require('./defaultMcpGovernanceService');

const setupManifest = require('../../../../nSetup/llm/ai-manifest.json');
const guidanceRoot = path.posix.dirname(setupManifest.globalAiGuidance);

const frameworkHome = path.resolve(__dirname, '../../../../../..');
const toolingSuite = 'nodics test:suite --suite=tooling';

const actionCatalog = {
    'module-skeleton': {
        mutation: true,
        requiresApproval: true,
        description: 'Create a project, environment, server, node, or capability module skeleton from approved hierarchy metadata.',
        requiredInputs: ['moduleName', 'kind', 'parent', 'approvedHierarchy'],
        sourceOfTruth: [guidanceRoot + '/standards/module-generation-guide.md', guidanceRoot + '/contracts/module-structure-contract.md'],
        validation: ['nodics module:metadata:validate', toolingSuite, 'nodics llm:validate']
    },
    'documentation-update': {
        mutation: true,
        requiresApproval: true,
        description: 'Update module-owned README and AGENTS, canonical documentation content, contracts, or examples.',
        requiredInputs: ['targetPath', 'owningModule'],
        sourceOfTruth: ['root-to-leaf AGENTS.md chain', 'owning module README.md', guidanceRoot + '/contracts/documentation-impact-contract.md'],
        validation: ['nodics quality:docs', 'nodics llm:validate']
    },
    'generated-artifacts': {
        mutation: true,
        requiresApproval: true,
        description: 'Regenerate artifacts from source definitions, never edit generated output by hand.',
        requiredInputs: ['sourceDefinition', 'generatorCommand'],
        sourceOfTruth: ['schema/router/source definition', 'owning module generated context'],
        validation: ['nodics llm:validate', 'nodics quality:docs']
    },
    'safe-build': {
        mutation: true,
        requiresApproval: true,
        description: 'Run the approved build command after source definitions are ready.',
        requiredInputs: ['reason'],
        sourceOfTruth: ['package.json scripts', 'module-owned source definitions'],
        validation: ['nodics build']
    },
    'safe-clean': {
        mutation: true,
        requiresApproval: true,
        description: 'Run the approved clean command to remove generated output before regeneration.',
        requiredInputs: ['reason'],
        sourceOfTruth: ['package.json scripts', 'generated artifact ownership'],
        validation: ['nodics clean']
    }
};

module.exports = {
    /**
     * Returns the guarded action catalog.
     * @returns {Object<string,Object>} Action catalog.
     */
    getActionCatalog: function () {
        return actionCatalog;
    },

    /**
     * Creates a guarded mutation/generation plan.
     * @param {Object} options Plan options.
     * @returns {Object} Guarded action plan.
     */
    createPlan: function (options = {}) {
        const home = path.resolve(options.home || process.env.NODICS_HOME || process.cwd());
        const action = options.action || 'module-skeleton';
        const definition = Object.hasOwn(actionCatalog, action) && actionCatalog[action];
        if (!definition) {
            throw new Error('Unsupported MCP mutation action: ' + action);
        }
        const provided = options.inputs || {};
        const requestedTarget = options.targetPath || options.target || provided.targetPath;
        const targetPath = governanceService.resolveInsideHome(home, requestedTarget || '.');
        for (const supplied of [options.target, provided.targetPath]) {
            if (supplied && governanceService.resolveInsideHome(home, supplied) !== targetPath) {
                throw new Error('MCP mutation plan target paths must match');
            }
        }
        const modules = governanceService.discoverModules(home, home, []);
        const setupIndex = governanceService.findSetupGuidance(home, modules);
        const owner = governanceService.findOwningModule(modules, targetPath);
        const missingInputs = definition.requiredInputs.filter(name =>
            name === 'targetPath' ? !requestedTarget : !Object.hasOwn(provided, name) || !provided[name]);
        return {
            contract: 'Nodics MCP Phase 4 guarded mutation and generation',
            action: action,
            executableByDefault: false,
            requiresExplicitApproval: definition.requiresApproval,
            mutation: definition.mutation,
            description: definition.description,
            target: {
                path: governanceService.toRelative(home, targetPath),
                owningModule: owner && owner.name,
                owningModulePath: owner && owner.relativePath
            },
            requiredInputs: definition.requiredInputs,
            missingInputs: missingInputs,
            sourceOfTruth: definition.sourceOfTruth.map(reference => {
                if (!reference.startsWith(guidanceRoot + '/')) return reference;
                if (!setupIndex) return 'Framework repository: ' + reference;
                return path.posix.join(path.posix.dirname(setupIndex), reference.slice(guidanceRoot.length + 1));
            }),
            validation: definition.validation,
            validationDirectories: Object.fromEntries(definition.validation.map(command =>
                [command, command === toolingSuite ? frameworkHome : home])),
            guardrails: [
                'Do not execute from MCP without explicit developer approval.',
                'Do not edit out-of-the-box framework code for customer behavior when a project module or override can own it.',
                'Do not hand-maintain generated artifacts as source of truth.',
                'Regenerate generated output from source definitions and validate afterward.',
                'Keep security, tenant, audit, diagnostics, rollback, and tests aligned.'
            ],
            ready: missingInputs.length === 0
        };
    }
};
