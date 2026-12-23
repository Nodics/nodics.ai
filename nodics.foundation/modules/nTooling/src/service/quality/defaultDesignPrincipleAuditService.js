/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const fs = require('fs');
const { isUnlinkedOwnedPath } = require('../../../../nConfig/src/utils/utils');
const path = require('path');
const acorn = require('acorn');
const aiGovernanceValidationService = require('./defaultAiGovernanceValidationService');
const configurationBindings = require('../../../../nConfig/src/service/defaultConfigurationBindingService');

/**
 * @module nTooling/service/quality/defaultDesignPrincipleAuditService
 * @description Runs a repeatable static audit over Nodics principle, governance,
 * LLM, command, generated-context, and report-location contracts so periodic
 * platform reviews can detect drift before broader manual or test-suite review.
 * @layer service
 * @owner nTooling
 * @override Project modules may add stricter principle-audit scripts, but must
 * preserve the core framework principle checks and avoid making generated
 * reports or temporary folders a source of truth.
 */

const rootPath = path.resolve(process.env.NODICS_HOME || process.cwd());
const corePrefix = fs.existsSync(path.join(rootPath, 'nodics.foundation')) ? 'nodics.foundation/' : '';

let exportedService;
module.exports = exportedService = {
    /**
     * Read an audit input relative to the selected repository.
     * @param {string} relativePath Repository-relative file path.
     * @returns {string} File content.
     */
    read: function (relativePath) {
        return fs.readFileSync(path.join(rootPath, relativePath), 'utf8');
    },

    /**
     * Resolve a Foundation path from either supported command root.
     * @param {string} relativePath Path below nodics.foundation.
     * @returns {string} Repository-relative path appropriate for the command home.
     */
    corePath: function (relativePath) {
        return corePrefix + relativePath;
    },

    /**
     * Accumulate a principle violation for the final summary.
     * @param {string[]} failures Mutable failure list.
     * @param {string} message Failure message.
     * @returns {void}
     */
    fail: function (failures, message) {
        failures.push(message);
    },

    /**
     * Check required governance clauses in the named source.
     * @param {string[]} failures Mutable failure list.
     * @param {string} relativePath Repository-relative file path.
     * @param {string[]} clauses Required clauses.
     * @returns {void}
     */
    requireClauses: function (failures, relativePath, clauses) {
        let content = '';
        try {
            content = (this.read || exportedService.read).call(this, relativePath);
        } catch (error) {
            (this.fail || exportedService.fail).call(this, failures, 'Missing principle audit file: ' + relativePath);
            return;
        }
        clauses.forEach(clause => {
            if (!content.includes(clause)) {
                (this.fail || exportedService.fail).call(
                    this,
                    failures,
                    relativePath + ' is missing principle audit clause: ' + clause
                );
            }
        });
    },

    /**
     * Load package scripts and report missing command metadata.
     * @param {string[]} failures Mutable failure list.
     * @returns {Object} Script map.
     */
    readScripts: function (failures) {
        try {
            return JSON.parse((this.read || exportedService.read).call(this, 'package.json')).scripts || {};
        } catch (error) {
            (this.fail || exportedService.fail).call(
                this,
                failures,
                'package.json must be readable JSON: ' + error.message
            );
            return {};
        }
    },

    /**
     * Read the tooling owner’s command settings for comparison.
     * @param {string[]} failures Mutable failure list.
     * @returns {Object} Tooling configuration.
     */
    readToolingProperties: function (failures) {
        try {
            return (
                require(
                    path.join(
                        rootPath,
                        (this.corePath || exportedService.corePath).call(this, 'modules/nTooling/config/properties.js')
                    )
                ).tooling || {}
            );
        } catch (error) {
            (this.fail || exportedService.fail).call(
                this,
                failures,
                'nTooling properties must be readable: ' + error.message
            );
            return {};
        }
    },

    /**
     * Verify the required quality commands and their wiring.
     * @param {string[]} failures Mutable failure list.
     * @returns {void}
     */
    auditCommandGates: function (failures) {
        const scripts = (this.readScripts || exportedService.readScripts).call(this, failures);
        const tooling = (this.readToolingProperties || exportedService.readToolingProperties).call(this, failures);
        [
            'ai:validate',
            'ai:principle-audit',
            'llm:validate',
            'quality:docs',
            'quality:copyright',
            'quality:ownership',
            'test:basic',
            'test:full',
            'test:topology:consolidated',
            'test:topology:modular',
            'governance:report',
            'build',
        ].forEach(scriptName => {
            if (!scripts[scriptName]) {
                (this.fail || exportedService.fail).call(
                    this,
                    failures,
                    'Missing principle audit command gate: ' + scriptName
                );
            }
        });
        if (scripts.build && !scripts.build.includes('nodics-tool.js build')) {
            (this.fail || exportedService.fail).call(
                this,
                failures,
                'build must delegate to the governed nTooling lifecycle command'
            );
        }
        const buildSteps = ((tooling.commands || {}).build || {}).steps || [];
        const llmGenerateIndex = buildSteps.findIndex(step => (step.tool || []).includes('llm:generate'));
        const principleAuditIndex = buildSteps.findIndex(step => (step.tool || []).includes('ai:principle-audit'));
        const includesGovernanceReport = buildSteps.some(step => (step.tool || []).includes('governance:report'));
        if (llmGenerateIndex === -1) {
            (this.fail || exportedService.fail).call(
                this,
                failures,
                'nTooling build lifecycle must generate LLM context before generated-context audit'
            );
        }
        if (principleAuditIndex === -1) {
            (this.fail || exportedService.fail).call(
                this,
                failures,
                'nTooling build lifecycle must include ai:principle-audit after generated LLM context is available'
            );
        }
        if (llmGenerateIndex !== -1 && principleAuditIndex !== -1 && principleAuditIndex < llmGenerateIndex) {
            (this.fail || exportedService.fail).call(
                this,
                failures,
                'nTooling build lifecycle must run llm:generate before ai:principle-audit'
            );
        }
        if (!includesGovernanceReport) {
            (this.fail || exportedService.fail).call(
                this,
                failures,
                'nTooling build lifecycle must keep governance:report in the generated-artifact gate'
            );
        }
    },

    /**
     * Run the guidance validator and collect any rejection.
     * @param {string[]} failures Mutable failure list.
     * @param {Object} validator AI-governance validator, injectable for focused tests.
     * @returns {void}
     */
    auditAiGovernance: function (failures, validator = aiGovernanceValidationService) {
        validator.validateRootFiles(failures);
        validator.validatePackageFiles(failures);
        validator.validateReadmeCasing(failures);
        validator.validateAgentFiles(failures);
    },

    /**
     * Check canonical contracts for mandatory architectural rules.
     * @param {string[]} failures Mutable failure list.
     * @returns {void}
     */
    auditPrincipleContracts: function (failures) {
        // Protect the canonical gate and its discovery routes; this is not proof
        // that a batch's semantic review has been performed or passed.
        ['nodics-principles.md', 'ai-coding-and-customization-contract.md'].forEach(fileName => {
            (this.requireClauses || exportedService.requireClauses).call(
                this,
                failures,
                (this.corePath || exportedService.corePath).call(this, 'modules/nSetup/llm/contracts/' + fileName),
                ['## Mandatory Ownership, Placement And Scope Review']
            );
        });
        [
            'contracts/developer-implementation-contract.md',
            'contracts/customer-config-classification-contract.md',
            'contracts/module-structure-contract.md',
            'playbooks/change-gate-contract.md',
            'playbooks/daily-change-checklist.md',
            'prompts/review-prompt.md',
            'ai-enablement-index.md',
        ].forEach(relativePath => {
            (this.requireClauses || exportedService.requireClauses).call(
                this,
                failures,
                (this.corePath || exportedService.corePath).call(this, 'modules/nSetup/llm/' + relativePath),
                ['ai-coding-and-customization-contract.md#mandatory-ownership-placement-and-scope-review']
            );
        });
        (this.requireClauses || exportedService.requireClauses).call(
            this,
            failures,
            (this.corePath || exportedService.corePath).call(this, 'modules/nSetup/llm/contracts/nodics-principles.md'),
            [
                'capabilities are sacred, implementations are negotiable',
                '### Framework defaults, customer deltas',
                'customer-config-classification-contract.md#mandatory-default-ownership-gate',
                'customer-config-classification-contract.md#provider-bindings-by-operation',
                'Framework, Accelerator And Partner Ownership',
                '### Lightweight customer modules and runtimes',
                'Separate a reusable mechanism from the customer',
                'customer-project-mode-contract.md',
                'AI Role And Responsibility Boundary',
                'Pre-Implementation Framework Study Gate',
                'Strict Nodics Coding Principles',
                'provide default capabilities',
                'root `package.json` is the only npm dependency installation authority',
                'Security, access control, validation, audit, rollback, diagnostics, and test',
            ]
        );
        (this.requireClauses || exportedService.requireClauses).call(
            this,
            failures,
            (this.corePath || exportedService.corePath).call(
                this,
                'modules/nSetup/llm/contracts/customer-config-classification-contract.md'
            ),
            [
                '## Mandatory Default Ownership Gate',
                '### Startup necessity and operational ownership',
                '### Provider bindings by operation',
                '### Retiring a property and verifying reruns',
                'Configuration placement evidence names the reader, first required phase,',
                'Customer configuration is an override, not a',
                'Registration is not activation or authorization.',
                'Do not limit ownership review to equal-value or duplicate-line detection.',
            ]
        );
        [
            'contracts/ai-coding-and-customization-contract.md',
            'playbooks/change-gate-contract.md',
            'prompts/review-prompt.md',
        ].forEach(relativePath => {
            (this.requireClauses || exportedService.requireClauses).call(
                this,
                failures,
                (this.corePath || exportedService.corePath).call(this, 'modules/nSetup/llm/' + relativePath),
                ['customer-config-classification-contract.md#mandatory-default-ownership-gate']
            );
        });
        [
            'contracts/nodics-principles.md',
            'contracts/ai-coding-and-customization-contract.md',
            'playbooks/change-gate-contract.md',
        ].forEach(relativePath => {
            (this.requireClauses || exportedService.requireClauses).call(
                this,
                failures,
                (this.corePath || exportedService.corePath).call(this, 'modules/nSetup/llm/' + relativePath),
                ['customer-config-classification-contract.md#retiring-a-property-and-verifying-reruns']
            );
        });
        (this.requireClauses || exportedService.requireClauses).call(
            this,
            failures,
            (this.corePath || exportedService.corePath).call(
                this,
                'modules/nSetup/llm/contracts/customer-project-mode-contract.md'
            ),
            [
                '## Partner Write Boundary',
                'Partners write only to their customer-owned backend and frontend repositories.',
                '## Ownership And Dependency Direction',
                '### Mechanism and policy extraction',
                '## Schema Ownership And Data Contributions',
                '## Supported Customization',
                '## Separate Contribution And Release Channel',
                'Promotion is never an automatic partner action.',
                '## Acceptance Evidence',
            ]
        );
        ['ai-coding-and-customization-contract.md', 'developer-implementation-contract.md'].forEach(fileName => {
            (this.requireClauses || exportedService.requireClauses).call(
                this,
                failures,
                (this.corePath || exportedService.corePath).call(this, 'modules/nSetup/llm/contracts/' + fileName),
                ['customer-project-mode-contract.md']
            );
        });
        (this.requireClauses || exportedService.requireClauses).call(
            this,
            failures,
            (this.corePath || exportedService.corePath).call(this, 'modules/nSetup/llm/ai-enablement-index.md'),
            ['customer-project-mode-contract.md', 'Partners write only to customer-owned repositories']
        );
        (this.requireClauses || exportedService.requireClauses).call(
            this,
            failures,
            (this.corePath || exportedService.corePath).call(this, 'modules/nSetup/llm/standards/module-standard.md'),
            [
                'Module `package.json` files must not declare `dependencies` or',
                '`nodics.dependencyGovernance.ownedDependencies` metadata',
            ]
        );
        (this.requireClauses || exportedService.requireClauses).call(
            this,
            failures,
            (this.corePath || exportedService.corePath).call(this, 'modules/nSetup/llm/nodics-principles.md'),
            [
                'compatibility pointer',
                'modules/nSetup/llm/contracts/nodics-principles.md',
                'Do not add or maintain separate principles here',
            ]
        );
        (this.requireClauses || exportedService.requireClauses).call(
            this,
            failures,
            (this.corePath || exportedService.corePath).call(
                this,
                'modules/nSetup/llm/playbooks/change-gate-contract.md'
            ),
            [
                '## Gate 1A: Implementation Readiness',
                '## Gate 4: Periodic Platform Audit',
                'module structure and naming standards',
                'duplicate or parallel runtime mechanisms',
                'runtime activation, audit, rollback, and diagnostics',
                'Do not use repository `temp` or the refactor-only',
                'active server/node generated-report location',
            ]
        );
        (this.requireClauses || exportedService.requireClauses).call(
            this,
            failures,
            (this.corePath || exportedService.corePath).call(
                this,
                'modules/nSetup/llm/contracts/developer-implementation-contract.md'
            ),
            [
                'AI Expert-Council Responsibility',
                'Pre-Implementation Study And Readiness',
                'security, access, validation, audit, rollback, diagnostics, and test',
                'Apply `integration-governance-contract.md`',
            ]
        );
        (this.requireClauses || exportedService.requireClauses).call(
            this,
            failures,
            (this.corePath || exportedService.corePath).call(
                this,
                'modules/nSetup/llm/contracts/human-maintainability-contract.md'
            ),
            ['understandable, diagnosable, safely changeable, and', 'AI-generated code has no special exemption']
        );
    },

    /**
     * Verify maintained module guidance points to the governing instructions.
     * @param {string[]} failures Mutable failure list.
     * @returns {void}
     */
    auditLlmGuidance: function (failures) {
        (this.requireClauses || exportedService.requireClauses).call(
            this,
            failures,
            (this.corePath || exportedService.corePath).call(this, 'modules/nSetup/llm/ai-enablement-index.md'),
            [
                'root-to-leaf README/AGENTS chain',
                'AI Role And Study Gate',
                'Framework-maintainer mode',
                'Application-developer mode',
                'prompts/runtime-governance-prompt.md',
                'contracts/integration-governance-contract.md',
            ]
        );
        (this.requireClauses || exportedService.requireClauses).call(
            this,
            failures,
            (this.corePath || exportedService.corePath).call(
                this,
                'modules/nSetup/llm/prompts/runtime-governance-prompt.md'
            ),
            [
                'preview before mutation',
                'rollback through the owning service',
                'Do not add a parallel activation channel',
            ]
        );
        (this.requireClauses || exportedService.requireClauses).call(
            this,
            failures,
            (this.corePath || exportedService.corePath).call(this, 'modules/nSetup/llm/prompts/refactor-prompt.md'),
            ['without changing platform capability', 'do not create a second loader']
        );
        (this.requireClauses || exportedService.requireClauses).call(
            this,
            failures,
            (this.corePath || exportedService.corePath).call(this, 'modules/nSetup/llm/prompts/testing-prompt.md'),
            ['later-loaded project modules can override behavior', 'separate live']
        );
    },

    /**
     * Check that generated context artifacts are discoverable for participating modules.
     * @param {string[]} failures Mutable failure list.
     * @returns {void}
     */
    auditGeneratedContextEntrypoints: function (failures) {
        [
            'nodics.foundation/modules/nConfig',
            'nodics.foundation/modules/nCommon',
            'nodics.foundation/modules/nTooling',
            'nodics.foundation/modules/nDynamo',
            'nodics.foundation/modules/nData/nImport/import',
            'nodics.platform/modules/profile',
        ].forEach(modulePath => {
            ['llm/generated/manifest.json', 'llm/generated/module-context.md'].forEach(relativeFile => {
                const fullPath = path.join(rootPath, modulePath, relativeFile);
                if (!fs.existsSync(fullPath)) {
                    (this.fail || exportedService.fail).call(
                        this,
                        failures,
                        'Missing generated context entrypoint: ' + modulePath + '/' + relativeFile
                    );
                }
            });
        });
    },

    /**
     * Discover mergeable runtime sources from active package metadata and the explicit tooling boundary.
     * @param {string} [frameworkRoot] Framework checkout root.
     * @returns {Array}
     */
    getServiceExportStyleGovernancePaths: function (frameworkRoot = rootPath) {
        const paths = new Set();
        const excluded = new Set([
            '.git', 'node_modules', 'data', 'test', 'tests', 'llm', 'generated', 'gen', 'dist',
            require('../../../../nConfig/config/properties').servers.default.storage.root,
        ]);
        const visit = (directory, runtime = false) => {
            if (require('../defaultToolingCommandService').isPrivateOutput(directory)) return;
            const packageFile = path.join(directory, 'package.json');
            const boundary = fs.existsSync(packageFile);
            if (boundary) {
                const metadata = JSON.parse(fs.readFileSync(packageFile, 'utf8'));
                if (metadata.nodics)
                    runtime =
                        metadata.nodics.runtimeModule === true && metadata.nodics.loadableByNodicsModuleLoader !== false;
            }
            for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
                if (entry.name.startsWith('.') || excluded.has(entry.name)) continue;
                const full = path.join(directory, entry.name);
                if (entry.isDirectory()) {
                    visit(full, runtime);
                    continue;
                }
                if (!runtime || !entry.isFile() || !entry.name.endsWith('.js')) continue;
                const relative = path.relative(frameworkRoot, full).split(path.sep).join('/');
                if (
                    (('/' + relative).includes('/src/') && !('/' + relative).includes('/src/lib/')) ||
                    ('/' + relative).includes('/config/') ||
                    (boundary && entry.name === 'nodics.js')
                )
                    paths.add(relative);
            }
        };
        visit(frameworkRoot);
        // Keep the existing non-runtime command boundary in addition to complete runtime coverage.
        for (const relative of [
            'nodics.foundation/modules/nTooling/src/service/project/defaultProjectRuntimeStartService.js',
            'nodics.foundation/modules/nTooling/src/service/project/defaultProjectFrameworkLinkService.js',
            'nodics.foundation/modules/nTooling/src/service/command/defaultProjectCommandService.js',
            'nodics.foundation/modules/nTooling/src/service/quality/defaultDesignPrincipleAuditService.js',
            'nodics.js',
        ])
            if (fs.existsSync(path.join(frameworkRoot, relative))) paths.add(relative);
        return Array.from(paths).sort();
    },

    /**
     * Read a governed source without executing its module.
     * @param {string} relativePath Repository-relative source file path.
     * @param {string} [sourceRoot] Checkout used to discover the source.
     * @returns {string} Source file content.
     */
    readSourceForStyleGovernance: function (relativePath, sourceRoot = rootPath) {
        return fs.readFileSync(path.join(sourceRoot, relativePath), 'utf8');
    },

    /**
     * Inspect the syntax tree for duplicate members, hidden helpers and nonmergeable exports.
     * @param {string[]} failures Mutable failure list.
     * @param {string[]} [relativePaths] Repository-relative source file paths.
     * @param {string} [sourceRoot] Project or Framework checkout to inspect.
     * @returns {void}
     */
    auditServiceExportStyle: function (failures, relativePaths, sourceRoot = rootPath) {
        const governedPaths =
            relativePaths ||
            (this.getServiceExportStyleGovernancePaths || exportedService.getServiceExportStyleGovernancePaths).call(
                this, sourceRoot
            );
        governedPaths.forEach(relativePath => {
            let ast;
            try {
                const content = (
                    this.readSourceForStyleGovernance || exportedService.readSourceForStyleGovernance
                ).call(this, relativePath, sourceRoot);
                ast = acorn.parse(content, {
                    ecmaVersion: 'latest',
                    sourceType: 'module',
                    locations: true,
                    allowReturnOutsideFunction: true,
                });
            } catch (error) {
                (this.fail || exportedService.fail).call(
                    this,
                    failures,
                    'Cannot parse source export governance file: ' + relativePath + ': ' + error.message
                );
                return;
            }
            (this.auditDuplicateObjectMembers || exportedService.auditDuplicateObjectMembers).call(
                this,
                ast,
                relativePath,
                failures
            );
            const report = (node, name) =>
                (this.fail || exportedService.fail).call(
                    this,
                    failures,
                    relativePath +
                        ':' +
                        node.loc.start.line +
                        ' uses ' +
                        name +
                        '; use mergeable `methodName: function (...)` service members instead.'
                );
            const declarations = new Map(
                ast.body
                    .filter(node => node.type === 'VariableDeclaration')
                    .flatMap(node => node.declarations.map(item => [item.id.name, item.init]))
            );
            for (const statement of ast.body) {
                if (statement.type === 'FunctionDeclaration') report(statement, 'top-level named function');
                if (statement.type === 'VariableDeclaration')
                    for (const item of statement.declarations) {
                        if (['FunctionExpression', 'ArrowFunctionExpression'].includes(item.init && item.init.type))
                            report(item, 'top-level behavioral helper');
                    }
                if (statement.type === 'ExportNamedDeclaration' || statement.type === 'ExportDefaultDeclaration') {
                    if (
                        ['FunctionDeclaration', 'ObjectExpression'].includes(
                            statement.declaration && statement.declaration.type
                        )
                    )
                        report(statement, 'ESM function/default object export');
                }
                const expression = statement.type === 'ExpressionStatement' && statement.expression;
                if (
                    !expression ||
                    expression.type !== 'AssignmentExpression' ||
                    expression.left.type !== 'MemberExpression' ||
                    expression.left.object.name !== 'module' ||
                    expression.left.property.name !== 'exports'
                )
                    continue;
                let exported = expression.right;
                while (exported.type === 'AssignmentExpression') exported = exported.right;
                if (exported.type === 'Identifier') exported = declarations.get(exported.name) || exported;
                if (['FunctionExpression', 'ArrowFunctionExpression'].includes(exported.type)) {
                    report(exported, 'bare function export');
                    continue;
                }
                if (exported.type !== 'ObjectExpression') continue;
                for (const member of exported.properties) {
                    if (member.method) report(member, 'shorthand object method');
                    else if (member.value && member.value.type === 'ArrowFunctionExpression')
                        report(member, 'arrow function member');
                }
            }
        });
    },

    /**
     * Detects silent object-key shadowing without evaluating source; getter/setter pairs remain valid.
     * @param {*} ast Parsed JavaScript syntax tree.
     * @param {string} file Source being checked.
     * @param {*} failures Collector for contract violations.
     * @returns {void}
     */
    auditDuplicateObjectMembers: function (ast, file, failures) {
        const visit = node => {
            if (!node || typeof node !== 'object') return;
            if (node.type === 'ObjectExpression') {
                const keys = new Map();
                for (const member of node.properties) {
                    if (member.type !== 'Property' || (member.computed && member.key.type !== 'Literal')) continue;
                    const key = String(member.key.name ?? member.key.value),
                        prior = keys.get(key);
                    if (
                        prior &&
                        !(
                            prior.size === 1 &&
                            prior.has(member.kind === 'get' ? 'set' : member.kind === 'set' ? 'get' : '')
                        )
                    )
                        failures.push(file + ':' + (member.loc?.start.line || 1) + ' duplicate object member ' + key);
                    if (!prior) keys.set(key, new Set([member.kind]));
                    else prior.add(member.kind);
                }
            }
            for (const value of Object.values(node)) {
                if (Array.isArray(value)) value.forEach(visit);
                else if (value && typeof value === 'object') visit(value);
            }
        };
        visit(ast);
    },

    /**
     * Parses declarative properties and bounded local data references, never executes imported JavaScript.
     * @param {string} file Source being checked.
     * @param {*} root Owner root.
     * @param {*} [active] Current reference chain.
     * @param {*} [selection] Selected binding path.
     * @returns {*}
     */
    readPropertySource: function (file, root, active = new Set(), selection = []) {
        const resolved = fs.realpathSync(file),
            base = fs.realpathSync(root);
        if (resolved !== base && !resolved.startsWith(base + path.sep))
            throw new Error('configuration source escapes its repository');
        if (active.has(resolved) || active.size >= 64) throw new Error('configuration source cycle or depth bound');
        const seen = new Set([...active, resolved]);
        const select = value =>
            selection.reduce((parent, key) => (parent && Object.hasOwn(parent, key) ? parent[key] : undefined), value);
        if (path.extname(resolved) === '.json') return select(JSON.parse(fs.readFileSync(resolved, 'utf8')));
        const ast = acorn.parse(fs.readFileSync(resolved, 'utf8'), {
            ecmaVersion: 'latest',
            sourceType: 'script',
            locations: true,
        });
        const declarations = new Map(
            ast.body
                .filter(node => node.type === 'VariableDeclaration')
                .flatMap(node => node.declarations.map(item => [item.id.name, item.init]))
        );
        const bindings = new Map();
        let count = 0;
        const read = (node, names = new Set()) => {
            if (++count > 250000 || names.size > 64) throw new Error('configuration source bound');
            if (!node) throw new Error('missing declarative property');
            if (node.type === 'Literal') return node.value;
            if (node.type === 'Identifier' && node.name === 'undefined' && !declarations.has('undefined'))
                return undefined;
            if (node.type === 'UnaryExpression' && ['-', '+', '!'].includes(node.operator)) {
                const value = read(node.argument, names);
                return node.operator === '-' ? -value : node.operator === '+' ? +value : !value;
            }
            if (node.type === 'Identifier' && bindings.has(node.name)) return bindings.get(node.name);
            if (node.type === 'ArrayExpression')
                return node.elements.flatMap(item =>
                    item?.type === 'SpreadElement' ? read(item.argument, names) : [item ? read(item, names) : undefined]
                );
            if (node.type === 'MemberExpression') {
                const value = read(node.object, names),
                    key = node.computed ? read(node.property, names) : node.property.name;
                if (['__proto__', 'prototype', 'constructor'].includes(String(key)) || !Object.hasOwn(value, key))
                    throw new Error('unsafe or unavailable property reference');
                return value[key];
            }
            if (node.type === 'ObjectExpression') {
                const value = {};
                for (const property of node.properties) {
                    if (property.type === 'SpreadElement') {
                        for (const [key, item] of Object.entries(read(property.argument, names))) {
                            if (['__proto__', 'prototype', 'constructor'].includes(key))
                                throw new Error('unsafe configuration property');
                            value[key] = item;
                        }
                        continue;
                    }
                    if (property.method || property.kind !== 'init') throw new Error('executable configuration member');
                    const key = property.computed
                        ? read(property.key, names)
                        : (property.key.name ?? property.key.value);
                    if (['__proto__', 'prototype', 'constructor'].includes(String(key)))
                        throw new Error('unsafe configuration property');
                    value[key] = read(property.value, names);
                }
                return value;
            }
            if (
                node.type === 'CallExpression' &&
                node.callee.name === 'require' &&
                node.arguments.length === 1 &&
                node.arguments[0].type === 'Literal'
            ) {
                const input = node.arguments[0].value;
                if (typeof input !== 'string' || !input.startsWith('.'))
                    throw new Error('configuration requires local declarative source');
                let target = path.resolve(path.dirname(resolved), input);
                if (!path.extname(target) && fs.existsSync(target + '.js')) target += '.js';
                return this.readPropertySource(target, base, seen);
            }
            throw new Error('executable or unresolved configuration source');
        };
        const exports = ast.body
            .filter(node => node.type === 'ExpressionStatement')
            .map(node => node.expression)
            .filter(
                node =>
                    node.type === 'AssignmentExpression' &&
                    node.left?.object?.name === 'module' &&
                    node.left?.property?.name === 'exports'
            );
        if (exports.length !== 1) throw new Error('one declarative property export required');
        // Discovery reads only the exported section, even when unrelated runtime properties need the loader.
        // Spreads, imported bindings and subsequent export assignments use the complete declarative reader.
        if (
            selection.length &&
            !declarations.size &&
            !ast.body.some(statement => {
                const left = statement.expression?.left;
                return left?.type === 'MemberExpression' && left.object?.type === 'MemberExpression';
            })
        ) {
            let section = exports[0].right;
            for (const key of selection) {
                if (
                    section.type !== 'ObjectExpression' ||
                    section.properties.some(property => property.type === 'SpreadElement' || property.computed)
                ) {
                    section = undefined;
                    break;
                }
                const member = section.properties.findLast(
                    property => (property.key.name ?? property.key.value) === key
                );
                if (!member) return undefined;
                if (member.kind !== 'init' || member.method) throw new Error('executable configuration member');
                section = member.value;
            }
            if (section) return read(section);
        }
        const exportPath = node => {
            if (node?.type === 'Identifier') return [node.name];
            if (node?.type !== 'MemberExpression' || (node.computed && node.property.type !== 'Literal')) return [];
            return [...exportPath(node.object), node.computed ? String(node.property.value) : node.property.name];
        };
        let exported;
        for (const statement of ast.body) {
            if (statement.type === 'EmptyStatement' || statement.directive) continue;
            if (statement.type === 'VariableDeclaration') {
                for (const declaration of statement.declarations) {
                    if (declaration.id.type !== 'Identifier')
                        throw new Error('declarative bindings require named constants');
                    bindings.set(declaration.id.name, read(declaration.init));
                }
            } else {
                const expression = statement.type === 'ExpressionStatement' && statement.expression;
                const keys =
                    expression?.type === 'AssignmentExpression' && expression.operator === '='
                        ? exportPath(expression.left)
                        : [];
                if (keys[0] !== 'module' || keys[1] !== 'exports')
                    throw new Error('executable configuration statement');
                if (keys.length === 2) {
                    exported = read(expression.right);
                    continue;
                }
                let target = exported;
                for (const key of keys.slice(2, -1)) {
                    if (
                        ['__proto__', 'prototype', 'constructor'].includes(key) ||
                        !target ||
                        !Object.hasOwn(target, key)
                    )
                        throw new Error('unsafe export contribution');
                    target = target[key];
                }
                const key = keys.at(-1);
                if (
                    !target ||
                    typeof target !== 'object' ||
                    ['__proto__', 'prototype', 'constructor'].includes(key) ||
                    Object.hasOwn(target, key)
                )
                    throw new Error('unsafe or duplicate export contribution');
                target[key] = read(expression.right);
            }
        }
        return select(exported);
    },

    /**
     * Checks customer runtime placement on parsed syntax, never by executing project configuration.
     * @param {*} failures Collector for contract violations.
     * @param {*} node Source expression.
     * @param {*} propertyPath Configuration key path.
     * @param {string} file Source being checked.
     * @returns {void}
     */
    auditCustomerPropertyPlacement: function (failures, node, propertyPath, file) {
        const server = /^envs\/[^/]+\/[^/]+\/(?:[^/]+\/)?config\/properties\.js$/.test(file);
        const environment = /^envs\/[^/]+\/config\/properties\.js$/.test(file);
        const name = propertyPath.join('.');
        const report = reason => failures.push(file + ': ' + reason + ' at ' + (name || '<root>'));
        // Actual deployment deltas use ordinary owner namespaces. Namespace presence
        // cannot distinguish an override from a copied default; do not require retired profiles.
        if (server && name === 'tooling.runtime') report('use server package metadata for runtime tooling');
        if (server && name === 'data.dataReleases.installers')
            report('reusable installer definitions belong to the implementing module');
        if (name === 'backofficeRegistry.clientEndpoints')
            report('browser endpoint ownership belongs to each runtime server');
        if (server && propertyPath.at(-1) === 'mediaDeliveryBaseUrl')
            report('media delivery policy belongs to its capability');
        if (server && node.type === 'ObjectExpression' && !node.properties.length)
            report('remove empty runtime override objects');
        if (server && node.type === 'ObjectExpression') {
            const fields = new Map(
                node.properties
                    .filter(p => p.type === 'Property')
                    .map(p => [p.key.type === 'Identifier' ? p.key.name : p.key.value, p.value])
            );
            if (name.startsWith('servers.') && name.endsWith('.endpoint') && fields.get('$config')?.value === 'runtime')
                report('derive peer endpoints from server metadata');
            if (
                /^servers\.[^.]+$/.test(name) &&
                !['servers.default', 'servers.options'].includes(name) &&
                fields.size === 1 &&
                fields.get('remoteOnly')?.value === true
            )
                report('derive peer remoteness from environment topology');
        }
        if (name === 'apiExposure.categories.serviceRegistry.enabled' && node.type === 'Literal' && node.value === true)
            report('inherit the shared nRouter service-registry exposure default');
    },

    /**
     * Reports source-bound native password literals in portable release members without loading records or logging their contents.
     * @param {*} failures Collector for contract violations.
     * @param {string} repositoryRoot Repository root.
     * @param {*} dataRoot Owner data directory.
     * @param {*} manifest Declared data manifest.
     * @returns {void}
     */
    auditPortableCredentialSources: function (failures, repositoryRoot, dataRoot, manifest) {
        const members = new Set();
        for (const section of Object.values(manifest.sections || {})) {
            if (
                section?.kind !== 'DATA_RELEASE' ||
                !['init', 'core', 'sample'].includes(section.dataType) ||
                !section.environmentScope?.some(scope => scope === 'ALL' || scope === 'PRODUCTION')
            )
                continue;
            for (const member of Object.keys(section.files || {})) {
                if (/(?:^|\/)records\/.*\.(?:[cm]?js|json)$/.test(member)) members.add(member);
            }
        }
        for (const member of members) {
            const filename = path.resolve(dataRoot, member);
            const relative = path.relative(repositoryRoot, filename);
            if (
                path.isAbsolute(member) ||
                !filename.startsWith(dataRoot + path.sep) ||
                !isUnlinkedOwnedPath(path.dirname(dataRoot), filename) ||
                !fs.existsSync(filename) ||
                !fs.statSync(filename).isFile()
            ) {
                failures.push('Portable release record is outside its owning data module or unavailable');
                continue;
            }
            const text = fs.readFileSync(filename, 'utf8');
            let count;
            try {
                count = this.countAuthoredPasswords(text, path.extname(filename) === '.json');
            } catch {
                failures.push(relative + ': portable credential source could not be inspected');
                continue;
            }
            if (count)
                failures.push(
                    relative + ': ' + count + ' authored native password literal(s) in portable release records'
                );
        }
    },

    /**
     * Inspects only data exported by the source, following local constant aliases. Private references are never resolved.
     * @param {*} source Original source text.
     * @param {*} json Whether the input is JSON.
     * @returns {number}
     */
    countAuthoredPasswords: function (source, json) {
        const constants = new Map(),
            exports = [];
        if (json) {
            // JSON.parse validates the entire document; the expression parser below preserves object/array shape.
            JSON.parse(source);
            exports.push(acorn.parseExpressionAt(source, 0, { ecmaVersion: 'latest' }));
        } else {
            const ast = acorn.parse(source, { ecmaVersion: 'latest', sourceType: 'module', allowHashBang: true });
            for (const statement of ast.body) {
                if (statement.type === 'VariableDeclaration' && statement.kind === 'const') {
                    for (const binding of statement.declarations)
                        if (binding.id.type === 'Identifier') constants.set(binding.id.name, binding.init);
                } else if (statement.type === 'ExportDefaultDeclaration') exports.push(statement.declaration);
                else if (statement.type === 'ExpressionStatement') {
                    const assignment = statement.expression,
                        left = assignment.left;
                    if (
                        assignment.type === 'AssignmentExpression' &&
                        assignment.operator === '=' &&
                        left?.type === 'MemberExpression' &&
                        left.object.name === 'module' &&
                        left.property.name === 'exports'
                    )
                        exports.push(assignment.right);
                }
            }
        }
        const visit = (node, depth, active) => {
            if (!node || active.has(node)) return 0;
            if (node.type === 'Identifier') {
                active.add(node);
                const count = visit(constants.get(node.name), depth, active);
                active.delete(node);
                return count;
            }
            if (depth === 2) {
                return Number(
                    (node.type === 'Literal' && typeof node.value === 'string' && node.value.length > 0) ||
                        (node.type === 'TemplateLiteral' &&
                            !node.expressions.length &&
                            node.quasis[0].value.cooked?.length > 0)
                );
            }
            if (node.type === 'ArrayExpression')
                return node.elements.reduce((total, item) => total + visit(item, 0, active), 0);
            if (node.type !== 'ObjectExpression') return 0;
            return node.properties.reduce((total, item) => {
                if (item.type === 'SpreadElement') return total + visit(item.argument, depth, active);
                if (item.type !== 'Property' || item.kind !== 'init') return total;
                const key =
                    item.computed && item.key.type !== 'Literal' ? undefined : (item.key.name ?? item.key.value);
                return total + visit(item.value, key === 'password' ? depth + 1 : 0, active);
            }, 0);
        };
        return exports.reduce((total, entry) => total + visit(entry, 0, new Set()), 0);
    },

    /** Rejects retired authorities and literal authentication secrets without executing properties. @param {string[]} failures Findings. @param {string} directory Framework or customer root. @param {Object} options Explicit caller scope. @returns {void} */
    auditConfigurationSources: function (failures, directory = rootPath, options = {}) {
        const skip = new Set([
            'node_modules',
            '.git',
            'generated',
            'data',
            'test',
            'tests',
            '.nodics',
            'temp',
            require('../../../../nConfig/config/properties').servers.default.storage.root,
            'dist',
            'build',
            'coverage',
            'llm',
        ]);
        const retiredPaths = configurationBindings.getRetiredPropertyPaths();
        const customerProjectRootNamespaces = new Set([
            'apiExposure',
            'backofficeApplicationInitialization',
            'backofficeFunctionalModuleCatalogue',
            'backofficeRegistry',
            'data',
            'dataResetProvider',
            'profileBrowserSession',
            'profileCustomerBrowserSession',
            'profileExternalIdentity',
            'servers',
        ]);
        ['search', 'stripeProvider', 'httpHardening', 'product', 'cart', 'fulfillmentCore'].forEach(name =>
            customerProjectRootNamespaces.add(name)
        );
        const exposureDefaults = new Map();
        const inspectObject = (node, propertyPath, file) => {
            if (!node || node.type !== 'ObjectExpression') return;
            for (const property of node.properties) {
                if (property.type !== 'Property') continue;
                const key = property.key.type === 'Identifier' ? property.key.name : property.key.value;
                const current = propertyPath.concat(String(key));
                const name = current.join('.');
                const value = property.value;
                if (/^backofficeApplicationInitialization\.profiles\.[^.]+$/.test(name) &&
                    value.type === 'ObjectExpression' && !value.properties.length)
                    failures.push(file + ': derive the setup profile from the selected owner recipe at ' + name);
                if (name === 'data.dataReleases.contributions.remove' && value.type === 'ArrayExpression' && !value.elements.length)
                    failures.push(file + ': omit an empty keyed release removal list');
                if (retiredPaths.has(name))
                    failures.push(file + ': retired configuration at ' + name + '; ' + retiredPaths.get(name));
                if (
                    /^copilot\.(?:runtimeRoleProfiles\.[^.]+\.)?knowledge\.(?:sourceRegistry\.definitions|groups\.(?:definitions|assignments)|externalLogs\.sources)$/.test(
                        name
                    ) &&
                    !(value.type === 'ArrayExpression' && value.elements.length === 0)
                )
                    failures.push(
                        file +
                            ': Copilot knowledge selections are governed runtime data, not authored module configuration: ' +
                            name
                    );
                if (options.customerProject === true)
                    (this.auditCustomerPropertyPlacement || exportedService.auditCustomerPropertyPlacement).call(
                        this,
                        failures,
                        value,
                        current,
                        file
                    );
                if (
                    options.customerProject === true &&
                    file === 'config/properties.js' &&
                    current.length === 1 &&
                    customerProjectRootNamespaces.has(String(key))
                )
                    failures.push(
                        file +
                            ': customer project root must not carry framework/runtime default namespace ' +
                            key +
                            '; move defaults to the owning framework module and keep only true environment/server/customer overrides'
                    );
                if (name === 'frontends' || name === 'tooling.topology.groups.frontends')
                    failures.push(
                        file + ': frontend lifecycle belongs to frontend applications, not backend properties'
                    );
                if (key === 'runtimeRoleProfiles' || name === 'runtimeRole.roles')
                    failures.push(
                        file +
                            ': retired role configuration at ' +
                            name +
                            '; use ordinary owner defaults and explicit deployment overrides'
                    );
                if (key === '$config' && value.type === 'Literal' && value.value === 'profile')
                    failures.push(file + ': retired profile binding; use existing layered properties');
                if (
                    /^(?:authSecurity\.(?:jwt\.secret|apiKey\.pepper)|bootstrapIdentity\.(?:adminPassword|servicePassword|serviceApiKey)|defaultAuthDetail\.apiKey)(?:\.fallback)?$/.test(
                        name
                    ) &&
                    value.type === 'Literal' &&
                    typeof value.value === 'string' &&
                    value.value.length
                )
                    failures.push(file + ': authentication secret must use deployment input at ' + name);
                if (
                    /^credentials\..+\.(?:value|token)(?:\.fallback)?$/.test(name) &&
                    value.type === 'Literal' &&
                    value.value !== null &&
                    value.value !== ''
                )
                    failures.push(
                        file +
                            ': credential secret must use deployment input or governed runtime configuration at ' +
                            name
                    );
                const replacement =
                    value.type === 'ObjectExpression' &&
                    value.properties.some(
                        member =>
                            member.type === 'Property' &&
                            (member.key.name ?? member.key.value) === '$config' &&
                            member.value.value === 'replace'
                    );
                if (replacement) {
                    const member = value.properties.find(
                        candidate =>
                            candidate.type === 'Property' && (candidate.key.name ?? candidate.key.value) === 'value'
                    );
                    inspectObject(member?.value, current, file);
                } else {
                    inspectObject(value, current, file);
                }
                if (value.type === 'ArrayExpression')
                    value.elements.forEach(item => inspectObject(item, current, file));
            }
        };
        const inspectExports = (node, file, customerProperties = false) => {
            if (!node || typeof node !== 'object') return;
            if (customerProperties && (node.type === 'VariableDeclaration' || node.type === 'CallExpression'))
                failures.push(
                    file +
                        ': customer properties must declare overrides directly in module.exports with nConfig bindings'
                );
            if (
                node.type === 'AssignmentExpression' &&
                node.left?.type === 'MemberExpression' &&
                node.left.object?.name === 'module' &&
                node.left.property?.name === 'exports'
            )
                inspectObject(node.right, [], file);
            for (const value of Object.values(node)) {
                if (Array.isArray(value)) value.forEach(item => inspectExports(item, file, customerProperties));
                else if (value && typeof value === 'object') inspectExports(value, file, customerProperties);
            }
        };
        const walk = folder => {
            for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
                if (
                    options.checkReleaseCredentials &&
                    entry.isDirectory() &&
                    entry.name === 'data' &&
                    fs.existsSync(path.join(folder, 'package.json'))
                ) {
                    const data = path.join(folder, 'data'),
                        manifestFile = path.join(data, 'manifest.json');
                    if (fs.existsSync(manifestFile) && !fs.lstatSync(manifestFile).isSymbolicLink()) {
                        const metadata = JSON.parse(fs.readFileSync(path.join(folder, 'package.json'), 'utf8'));
                        const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
                        if (metadata.nodics && manifest.module === metadata.name)
                            this.auditPortableCredentialSources(failures, directory, data, manifest);
                    }
                }
                if (entry.name.startsWith('.') || skip.has(entry.name) || entry.isSymbolicLink()) continue;
                const absolute = path.join(folder, entry.name),
                    relative = path.relative(directory, absolute);
                if (entry.isDirectory()) {
                    if (
                        options.environment &&
                        path.relative(directory, folder) === 'envs' &&
                        entry.name !== options.environment
                    )
                        continue;
                    walk(absolute);
                } else if (entry.name === 'nodics.environment.json')
                    failures.push(
                        relative + ': environment descriptors are prohibited; use existing module configuration'
                    );
                else if (entry.name === 'properties.js' && path.basename(folder) === 'config') {
                    try {
                        const ast = acorn.parse(fs.readFileSync(absolute, 'utf8'), {
                            ecmaVersion: 'latest',
                            sourceType: 'script',
                            locations: true,
                        });
                        this.auditDuplicateObjectMembers(ast, relative, failures);
                        inspectExports(ast, relative, options.customerProject === true);
                        const value = this.readPropertySource(absolute, directory);
                        const setup = value.backofficeApplicationInitialization;
                        for (const [code, profile] of Object.entries(setup?.profiles || {})) {
                            if (profile?.type === 'DOCUMENTATION_BUNDLE' && profile.contentPackCode &&
                                (profile.baselineCode === undefined || profile.baselineCode === code) &&
                                profile.contentPackCode === value.cms?.publication?.baselines?.[code]?.contentPackCode)
                                failures.push(relative + ': inherit the selected documentation pack from the CMS baseline for ' + code);
                        }
                        const manifestFile = path.join(folder, '..', 'data', 'manifest.json');
                        if (setup?.preparationReleases && fs.existsSync(manifestFile) && !fs.lstatSync(manifestFile).isSymbolicLink()) {
                            const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
                            const releases = setup.preparationReleases[manifest.module];
                            for (const [key, section] of Object.entries(manifest.sections || {})) {
                                const code = manifest.module + ':' + key;
                                if (section.kind === 'DATA_RELEASE' && section.dataType && releases?.[code]?.dataType === section.dataType)
                                    failures.push(relative + ': inherit the owner manifest release type for ' + code);
                            }
                        }
                        if (options.customerProject !== true) {
                            for (const [category, policy] of Object.entries(value.apiExposure?.categories || {})) {
                                if (!policy || typeof policy !== 'object') continue;
                                // nRouter checks explicit enablement before the independently owned fallback.
                                for (const field of ['enabled', 'inheritUnknown']) {
                                    if (typeof policy[field] !== 'boolean') continue;
                                    const key = category + '.' + field;
                                    const previous = exposureDefaults.get(key);
                                    if (previous)
                                        failures.push(
                                            relative +
                                                ': apiExposure.categories.' +
                                                key +
                                                ' repeats the Framework gate owned by ' +
                                                previous
                                        );
                                    else exposureDefaults.set(key, relative);
                                }
                            }
                        }
                        const resolved = acorn.parse('module.exports = ' + JSON.stringify(value), {
                            ecmaVersion: 'latest',
                        });
                        // Existing ownership rules are applied to the fully resolved data, with duplicate diagnostics removed below.
                        inspectExports(resolved, relative);
                        failures.splice(0, failures.length, ...new Set(failures));
                    } catch (error) {
                        failures.push(
                            relative +
                                ': ' +
                                (error instanceof SyntaxError
                                    ? 'configuration syntax must be valid'
                                    : 'configuration must be declarative with bounded local data references')
                        );
                    }
                }
            }
        };
        walk(directory);
    },

    /**
     * Statically reads a reference demo configuration. Only literal composition,
     * local constants and sample JSON references are admitted; nothing is executed.
     * @param {Object} node Parsed expression.
     * @param {Map} declarations File-local constants.
     * @param {string} file Absolute configuration path.
     * @param {Set} seen Circular-reference guard.
     * @returns {*} Declarative value; throws for executable or unresolved source.
     */
    readReferenceDemoValue: function (node, declarations, file, seen = new Set()) {
        if (!node) throw new Error('missing declarative value');
        if (node.type === 'Literal') return node.value;
        if (node.type === 'Identifier' && declarations.has(node.name) && !seen.has(node.name))
            return this.readReferenceDemoValue(
                declarations.get(node.name),
                declarations,
                file,
                new Set([...seen, node.name])
            );
        if (node.type === 'ArrayExpression')
            return node.elements.map(value => this.readReferenceDemoValue(value, declarations, file, seen));
        if (node.type === 'ObjectExpression') {
            const entries = node.properties.map(property => {
                if (property.type !== 'Property' || property.computed || property.method || property.kind !== 'init')
                    throw new Error('dynamic composition is not demo data');
                return [
                    property.key.name ?? property.key.value,
                    this.readReferenceDemoValue(property.value, declarations, file, seen),
                ];
            });
            if (new Set(entries.map(([key]) => key)).size !== entries.length)
                throw new Error('duplicate composition key');
            return Object.fromEntries(entries);
        }
        if (
            node.type === 'CallExpression' &&
            node.callee.name === 'require' &&
            node.arguments.length === 1 &&
            node.arguments[0].type === 'Literal' &&
            typeof node.arguments[0].value === 'string'
        ) {
            const target = path.resolve(path.dirname(file), node.arguments[0].value);
            const dataRoot = path.resolve(path.dirname(file), '../data');
            const relative = path.relative(dataRoot, target).split(path.sep).join('/');
            if (
                !/^sample-v\d+\/.+\.json$/.test(relative) ||
                !fs.realpathSync(target).startsWith(fs.realpathSync(dataRoot) + path.sep)
            )
                throw new Error('composition may require only its own sample JSON');
            return JSON.parse(fs.readFileSync(target, 'utf8'));
        }
        throw new Error('executable or unresolved composition');
    },

    /**
     * Accepts identity/display values and bounded nConfig envelopes, not nested definitions.
     * @param {*} value Input value.
     * @param {*} [property] Current key path.
     * @returns {boolean}
     */
    isReferenceDemoSelection: function (value, property = []) {
        const scalar = item => ['string', 'number', 'boolean'].includes(typeof item);
        const literal = item => scalar(item) || (Array.isArray(item) && item.every(scalar));
        if (literal(value)) return true;
        const applicationLeaf = property.length === 3 && property[1] === 'application';
        if (Array.isArray(value)) {
            if (!applicationLeaf || property[2] !== 'requiredScenarioModules') return false;
            const [owner, ...additional] = value;
            return (
                owner?.$config === 'ref' &&
                owner.module === property[0] &&
                owner.path === property.join('.') &&
                owner.spread === true &&
                Object.keys(owner).length === 4 &&
                additional.every(code => typeof code === 'string' && /^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(code))
            );
        }
        if (!value || typeof value !== 'object') return false;
        const only = keys => Object.keys(value).every(key => keys.includes(key));
        if (value.$config === 'context') {
            const profileOwner =
                property.length === 4 &&
                property[0] === 'backofficeApplicationInitialization' &&
                property[1] === 'profiles' &&
                property[3] === 'owner';
            const observationOwner =
                property.length === 6 &&
                property.slice(0, 4).join('.') === 'publish.setup.observation.plans' &&
                property[5] === 'moduleName';
            return (
                ((applicationLeaf && property[2] === 'projectModuleName') || profileOwner || observationOwner) &&
                only(['$config', 'name']) &&
                value.name === 'moduleCode'
            );
        }
        if (value.$config === 'replace') return only(['$config', 'value']) && literal(value.value);
        if (value.$config === 'ref') return only(['$config', 'path']) && typeof value.path === 'string';
        return (
            value.$config === 'env' &&
            only(['$config', 'name', 'type', 'fallback']) &&
            typeof value.name === 'string' &&
            ['string', 'number', 'boolean'].includes(value.type) &&
            (value.fallback === undefined || scalar(value.fallback))
        );
    },

    /**
     * Rejects capability policy and access in marked demo properties.
     * @param {Object} value Declarative configuration.
     * @param {Object} policy Canonical nTooling ownership policy.
     * @param {string[]} failures Findings without source values.
     * @param {string} file Diagnostic path.
     * @param {string[]} keys Current property path.
     * @returns {void} Appends findings; does not load configuration.
     */
    auditReferenceDemoConfiguration: function (value, policy, failures, file, keys = []) {
        if (!value || typeof value !== 'object') return;
        for (const [key, child] of Object.entries(value)) {
            const current = keys.concat(key);
            const matchesPath = pattern => {
                const parts = pattern.split('.');
                return (
                    current.length <= parts.length &&
                    current.every((part, index) => parts[index] === '*' || parts[index] === part)
                );
            };
            const leaves = (policy.configurationLeafPaths || []).filter(matchesPath);
            if (
                !policy.accessKeys.includes(key) &&
                leaves.some(pattern => pattern.split('.').length === current.length)
            ) {
                if (!this.isReferenceDemoSelection(child, current))
                    failures.push(file + ': reference demo requires a declarative selection: ' + current.join('.'));
                continue;
            }
            let selected = false;
            const matches =
                leaves.length > 0 ||
                policy.configurationPaths.some(pattern => {
                    const parts = pattern.split('.');
                    const match = current
                        .slice(0, parts.length)
                        .every((part, index) => parts[index] === '*' || parts[index] === part);
                    if (match && current.length >= parts.length) selected = true;
                    return match;
                });
            if (
                !matches ||
                policy.accessKeys.includes(key) ||
                (!selected && (!child || typeof child !== 'object' || Array.isArray(child)))
            )
                failures.push(
                    file + ': reference demo cannot own capability/access configuration: ' + current.join('.')
                );
            else this.auditReferenceDemoConfiguration(child, policy, failures, file, current);
        }
    },

    /**
     * Checks one explicitly marked reference module using existing package discovery.
     * Runtime source and access definitions stay with capability owners; sample
     * records, assets and inert composition stay selectable. Partner modules are
     * not implicitly marked. Parses files without requiring customer JavaScript.
     * @param {string[]} failures Mutable diagnostics.
     * @param {string} directory Repository/project root.
     * @returns {void} Read-only source audit; no runtime/import operations.
     */
    auditReferenceDemoModules: function (failures, directory = rootPath) {
        directory = path.resolve(directory);
        const policy = require('../../../config/properties').tooling.referenceDemoOwnership;
        const ignored = new Set([
            'node_modules',
            '.git',
            'generated',
            'gen',
            'test',
            'tests',
            'llm',
            'dist',
            'coverage',
        ]);
        const inspectModule = (moduleRoot, metadata) => {
            const report = (file, reason) =>
                failures.push(path.relative(directory, file) + ': reference demo ' + reason);
            const allowedOwners = new Set(['composition', 'configuration', 'data', 'test', 'documentation', 'llm']);
            if (
                metadata.nodics.kind !== 'content-pack' ||
                (metadata.nodics.owns || []).some(owner => !allowedOwners.has(owner)) ||
                Object.values(metadata.nodics.runtime || {}).some(value => value === true) ||
                Object.keys(metadata.scripts || {}).length
            )
                report(path.join(moduleRoot, 'package.json'), 'must own only inert data/composition');
            if (!fs.existsSync(path.join(moduleRoot, 'data/manifest.json')))
                report(path.join(moduleRoot, 'data/manifest.json'), 'requires a governed optional data manifest');
            const inspect = folder => {
                for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
                    if (ignored.has(entry.name) || entry.name.startsWith('.')) continue;
                    const file = path.join(folder, entry.name);
                    const relative = path.relative(moduleRoot, file).split(path.sep).join('/');
                    if (entry.isSymbolicLink()) {
                        report(file, 'cannot link to capability source');
                        continue;
                    }
                    if (relative === 'src' || relative === 'modules') {
                        report(file, 'cannot own runtime source or nested modules');
                        continue;
                    }
                    if (entry.isDirectory()) {
                        if (/^data\/[^/]+$/.test(relative) && !/^data\/(sample|docs)-v\d+$/.test(relative))
                            report(file, 'data must be optional sample or documentation');
                        inspect(file);
                        continue;
                    }
                    if (relative === 'package.json') continue;
                    if (relative === 'data/manifest.json') {
                        try {
                            const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
                            for (const section of Object.values(manifest.sections || {})) {
                                const sample =
                                    section.kind === 'DATA_RELEASE' &&
                                    section.dataType === 'sample' &&
                                    section.selectionPolicy === 'EXPLICIT';
                                const documentation =
                                    section.kind === 'CONTENT_PACK' &&
                                    /^docs-v\d+$/.test(section.contentPath || '') &&
                                    section.installationPolicy === 'OPTIONAL_AXIS_INITIATED';
                                const sourceContribution =
                                    section.kind === 'SOURCE_CONTRIBUTION' &&
                                    /^(sample|docs)-v\d+$/.test(section.sourceRoot || '') &&
                                    Object.keys(section).every(key =>
                                        ['kind', 'version', 'description', 'sourceRoot', 'files'].includes(key)
                                    );
                                if (!sample && !documentation && !sourceContribution)
                                    report(
                                        file,
                                        'releases must be explicitly selected sample/docs data or inert source contributions'
                                    );
                            }
                        } catch (error) {
                            report(file, 'manifest must be readable JSON');
                        }
                        continue;
                    }
                    if (!/\.(?:js|cjs|mjs|ts|json)$/.test(entry.name)) continue;
                    try {
                        const source = fs.readFileSync(file, 'utf8');
                        if (relative.startsWith('data/')) {
                            const json = entry.name.endsWith('.json');
                            const tree = json ? JSON.parse(source) : acorn.parse(source, { ecmaVersion: 'latest' });
                            const references = new Set();
                            const inspectData = node => {
                                if (!node || typeof node !== 'object' || references.has(node)) return;
                                if (
                                    !json &&
                                    node.type === 'Identifier' &&
                                    ['SERVICE', 'DAO', 'CONFIG', 'process', 'global', 'globalThis'].includes(node.name)
                                )
                                    throw new Error('sample data cannot execute runtime capability code');
                                if (node.type === 'CallExpression' && node.callee?.name === 'require') {
                                    const target = node.arguments[0]?.value;
                                    if (
                                        typeof target !== 'string' ||
                                        !target.startsWith('.') ||
                                        !path
                                            .resolve(path.dirname(file), target)
                                            .startsWith(path.join(moduleRoot, 'data') + path.sep)
                                    )
                                        throw new Error('sample data cannot import capability code');
                                }
                                if (node.type === 'ImportExpression' || node.type === 'ImportDeclaration')
                                    throw new Error('sample data cannot import executable modules');
                                if (
                                    !json &&
                                    node.type === 'Literal' &&
                                    policy.accessSchemas.includes(node.value) &&
                                    !(relative.includes('/headers/') && node.value === 'principalScopeAssignment')
                                )
                                    throw new Error('access definitions belong to capability owners');
                                if (json || node.type === 'ObjectExpression') {
                                    const properties = json
                                        ? node
                                        : Object.fromEntries(
                                              node.properties
                                                  .filter(item => item.type === 'Property')
                                                  .map(item => [item.key.name ?? item.key.value, item.value])
                                          );
                                    const read = key => {
                                        if (json) return properties[key];
                                        try {
                                            return this.readReferenceDemoValue(properties[key], new Map(), file);
                                        } catch {
                                            return undefined;
                                        }
                                    };
                                    const header =
                                        relative.includes('/headers/') &&
                                        typeof read('schemaName') === 'string' &&
                                        typeof read('operation') === 'string' &&
                                        typeof read('dataFilePrefix') === 'string';
                                    const identity =
                                        relative.includes('/records/') && typeof read('loginId') === 'string';
                                    if (
                                        policy.accessSchemas.includes(read('schemaName')) &&
                                        !(header && read('schemaName') === 'principalScopeAssignment')
                                    )
                                        throw new Error('access definitions belong to capability owners');
                                    if (header && read('schemaName') === 'principalScopeAssignment')
                                        references.add(properties.schemaName);
                                    for (const key of Object.keys(properties)) {
                                        const reference =
                                            (key === 'userGroups' && (header || identity)) ||
                                            (key === 'groupCodes' && identity) ||
                                            (key === 'requiredRoles' && header);
                                        if (policy.accessKeys.includes(key) || key === 'requiredRoles') {
                                            const codes = read(key);
                                            if (
                                                !reference ||
                                                !Array.isArray(codes) ||
                                                codes.some(code => typeof code !== 'string' || !code)
                                            )
                                                throw new Error('access definitions belong to capability owners');
                                            references.add(properties[key]);
                                        }
                                    }
                                }
                                for (const child of Object.values(node)) {
                                    if (Array.isArray(child)) child.forEach(inspectData);
                                    else inspectData(child);
                                }
                            };
                            inspectData(tree);
                            continue;
                        }
                        if (
                            ![
                                'nodics.js',
                                'config/properties.js',
                                'config/prescripts.js',
                                'config/postscripts.js',
                            ].includes(relative)
                        )
                            throw new Error('executable files belong to capability owners');
                        const tree = acorn.parse(source, { ecmaVersion: 'latest' });
                        const declarations = new Map();
                        let exports = 0;
                        for (const statement of tree.body) {
                            if (statement.directive) continue;
                            if (statement.type === 'VariableDeclaration' && statement.kind === 'const') {
                                for (const item of statement.declarations) {
                                    if (item.id.type !== 'Identifier')
                                        throw new Error('composition constants must be named');
                                    declarations.set(item.id.name, item.init);
                                    this.readReferenceDemoValue(item.init, declarations, file);
                                }
                                continue;
                            }
                            const expression = statement.expression;
                            if (
                                expression?.type !== 'AssignmentExpression' ||
                                expression.operator !== '=' ||
                                expression.left.type !== 'MemberExpression' ||
                                expression.left.computed ||
                                expression.left.object.name !== 'module' ||
                                expression.left.property.name !== 'exports' ||
                                ++exports !== 1
                            )
                                throw new Error('only declarative module.exports is permitted');
                            if (relative === 'nodics.js') {
                                const members = expression.right;
                                if (members.type !== 'ObjectExpression') throw new Error('lifecycle must be inert');
                                for (const member of members.properties) {
                                    const body = member.value?.body?.body;
                                    const returned = body?.[0]?.argument;
                                    if (
                                        member.type !== 'Property' ||
                                        member.computed ||
                                        !['init', 'postInit'].includes(member.key.name ?? member.key.value) ||
                                        member.value.type !== 'FunctionExpression' ||
                                        body?.length !== 1 ||
                                        body[0].type !== 'ReturnStatement' ||
                                        returned?.type !== 'CallExpression' ||
                                        returned.callee.type !== 'MemberExpression' ||
                                        returned.callee.computed ||
                                        returned.callee.object.name !== 'Promise' ||
                                        returned.callee.property.name !== 'resolve' ||
                                        returned.arguments.length !== 1 ||
                                        returned.arguments[0].value !== true ||
                                        member.value.params.some(param => param.type !== 'Identifier')
                                    )
                                        throw new Error('lifecycle hooks must remain inert');
                                }
                            } else {
                                const value = this.readReferenceDemoValue(expression.right, declarations, file);
                                if (!value || typeof value !== 'object' || Array.isArray(value))
                                    throw new Error('composition must export an object');
                                if (relative !== 'config/properties.js' && Object.keys(value).length)
                                    throw new Error('startup scripts belong to capability owners');
                                this.auditReferenceDemoConfiguration(
                                    value,
                                    policy,
                                    failures,
                                    path.relative(directory, file)
                                );
                            }
                        }
                        if (exports !== 1) throw new Error('composition requires one export');
                    } catch (error) {
                        report(file, error.message);
                    }
                }
            };
            inspect(moduleRoot);
        };
        try {
            const catalogue = require('../applicationBuilder/defaultApplicationBuilderCatalogueService');
            for (const item of catalogue.collectPackages(directory, directory, [])) {
                if (item.nodics.referenceDemo !== true) continue;
                const moduleRoot = path.resolve(directory, item.moduleRoot);
                inspectModule(moduleRoot, JSON.parse(fs.readFileSync(path.join(moduleRoot, 'package.json'), 'utf8')));
            }
        } catch (error) {
            failures.push('Reference ownership discovery requires readable package metadata');
        }
    },

    /**
     * Collect source and contract findings across the configured audit scope.
     * @returns {string[]} Validation failures.
     */
    audit: function () {
        const failures = [];
        (this.auditAiGovernance || exportedService.auditAiGovernance).call(this, failures);
        (this.auditCommandGates || exportedService.auditCommandGates).call(this, failures);
        (this.auditPrincipleContracts || exportedService.auditPrincipleContracts).call(this, failures);
        (this.auditLlmGuidance || exportedService.auditLlmGuidance).call(this, failures);
        (this.auditGeneratedContextEntrypoints || exportedService.auditGeneratedContextEntrypoints).call(
            this,
            failures
        );
        (this.auditServiceExportStyle || exportedService.auditServiceExportStyle).call(this, failures);
        (this.auditConfigurationSources || exportedService.auditConfigurationSources).call(this, failures, rootPath, {
            checkReleaseCredentials: true,
        });
        (this.auditReferenceDemoModules || exportedService.auditReferenceDemoModules).call(this, failures);
        return failures;
    },

    /**
     * Run the principle audit and surface the accumulated failures.
     * @returns {void}
     */
    run: function () {
        const failures = (this.audit || exportedService.audit).call(this);
        if (failures.length > 0) {
            console.error('Nodics design-principle audit failed:');
            failures.forEach(failure => console.error('- ' + failure));
            process.exit(1);
        }
        console.log('Nodics design-principle audit validated');
    },
};

if (require.main === module) {
    exportedService.run();
}
