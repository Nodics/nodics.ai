/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const fs = require('fs');
const path = require('path');

/**
 * @module nTooling/service/quality/defaultAiGovernanceValidationService
 * @description Validates portable AI-agent governance files, canonical module guidance, README casing, tool bridge files, and generated-context entrypoints across a Nodics workspace.
 * @layer service
 * @owner nTooling
 * @override Projects may add stricter AI governance checks, but must preserve AGENTS.md as the canonical portable instruction contract.
 */

const rootPath = path.resolve(process.env.NODICS_HOME || process.cwd());
const ignoredDirectories = new Set([
    '.git',
    'node_modules',
    'logs',
    '.nodics',
    'temp',
    require('../../../../nConfig/config/properties').servers.default.storage.root,
    'tmp',
    'dist',
    'generated',
]);

const globalGuidanceRoot = 'nodics.foundation/modules/nSetup/llm';
const globalGuidanceIndex = globalGuidanceRoot + '/ai-enablement-index.md';
const globalGuidanceManifest = globalGuidanceRoot + '/ai-manifest.json';

const requiredRootFiles = [
    'AGENTS.md',
    'CLAUDE.md',
    '.github/copilot-instructions.md',
    '.cursor/rules/nodics-foundation.mdc',
    globalGuidanceIndex,
    globalGuidanceManifest,
    globalGuidanceRoot + '/contracts/nodics-principles.md',
    globalGuidanceRoot + '/contracts/module-structure-contract.md',
    globalGuidanceRoot + '/contracts/documentation-impact-contract.md',
    globalGuidanceRoot + '/contracts/testing-and-release-contract.md',
    globalGuidanceRoot + '/contracts/customer-project-mode-contract.md',
    globalGuidanceRoot + '/memory/README.md',
    globalGuidanceRoot + '/memory/decisions.md',
];

/**
 * Converts a filesystem path to a repository-relative POSIX path.
 *
 * @param {string} filePath Absolute or workspace-relative filesystem path.
 * @returns {string} POSIX-style path relative to the workspace root.
 */

/**
 * Recursively walks the workspace while skipping generated and external folders.
 *
 * @param {string} directory Directory to scan.
 * @param {Function} visitor Function invoked for every discovered entry.
 */

/**
 * Finds all package-shaped directories in the workspace.
 *
 * @returns {string[]} Package directories sorted by relative path.
 */

/**
 * Finds all AGENTS.md files governed by the workspace instruction contract.
 *
 * @returns {string[]} AGENTS.md file paths sorted by relative path.
 */

/**
 * Reads a UTF-8 file when it exists.
 *
 * @param {string} relativePath Workspace-relative path.
 * @returns {string} File content or an empty string.
 */

/**
 * Resolves AGENTS.md and global guidance references from an AGENTS.md file.
 *
 * @param {string} filePath AGENTS.md file path.
 * @returns {{reference: string, resolvedPath: string}[]} Resolved references.
 */

/**
 * Checks whether one AGENTS.md file can reach another required guidance file.
 *
 * @param {string} sourcePath Source AGENTS.md file path.
 * @param {string} targetPath Required target path.
 * @param {Set<string>} visited Already visited files.
 * @returns {boolean} True when the target is reachable.
 */

/**
 * Records a validation failure.
 *
 * @param {string[]} failures Mutable failure list.
 * @param {string} message Failure message.
 */

/**
 * Validates root-level canonical AI files and bridge files.
 *
 * @param {string[]} failures Mutable failure list.
 */

/**
 * Validates package-level AI and human documentation entrypoints.
 *
 * @param {string[]} failures Mutable failure list.
 */

/**
 * Validates that lowercase README names are not reintroduced anywhere.
 *
 * @param {string[]} failures Mutable failure list.
 */

/**
 * Validates AGENTS.md inheritance links and canonical AI guidance references.
 *
 * @param {string[]} failures Mutable failure list.
 */

/**
 * Runs AI governance validation and exits with a non-zero code on failure.
 */

let exportedService;
module.exports = exportedService = {
    /**
     * Normalize governance paths relative to the repository.
     * @param {string} filePath Source path.
     * @returns {string}
     */
    toRelative: function (filePath) {
        return path.relative(rootPath, filePath).split(path.sep).join('/');
    },

    /**
     * Visit candidate files under the governance root.
     * @param {string} directory Directory to inspect.
     * @param {Function} visitor Callback for each eligible path.
     * @returns {void}
     */
    walk: function (directory, visitor) {
        if (!fs.existsSync(directory)) return;
        fs.readdirSync(directory, { withFileTypes: true })
            .sort((left, right) => left.name.localeCompare(right.name))
            .forEach(entry => {
                if (entry.isDirectory() && ignoredDirectories.has(entry.name)) return;
                let entryPath = path.join(directory, entry.name);
                if (entry.isDirectory() && entryPath === path.join(rootPath, 'docs')) return;
                visitor(entryPath, entry);
                if (entry.isDirectory()) (this.walk || exportedService.walk).call(this, entryPath, visitor);
            });
    },

    /**
     * Find directories containing package manifests.
     * @returns {Array}
     */
    findPackageDirectories: function () {
        let directories = [];
        if (fs.existsSync(path.join(rootPath, 'package.json'))) {
            directories.push(rootPath);
        }
        (this.walk || exportedService.walk).call(this, rootPath, (entryPath, entry) => {
            if (!entry.isDirectory()) return;
            if (fs.existsSync(path.join(entryPath, 'package.json'))) {
                directories.push(entryPath);
            }
        });
        return Array.from(new Set(directories)).sort((left, right) =>
            (this.toRelative || exportedService.toRelative)
                .call(this, left)
                .localeCompare((this.toRelative || exportedService.toRelative).call(this, right))
        );
    },

    /**
     * Discover AGENTS instructions across module boundaries.
     * @returns {Array}
     */
    findAgentFiles: function () {
        let files = [];
        let rootAgents = path.join(rootPath, 'AGENTS.md');
        if (fs.existsSync(rootAgents)) {
            files.push(rootAgents);
        }
        (this.walk || exportedService.walk).call(this, rootPath, (entryPath, entry) => {
            if (entry.isFile() && entry.name === 'AGENTS.md') {
                files.push(entryPath);
            }
        });
        return Array.from(new Set(files)).sort((left, right) =>
            (this.toRelative || exportedService.toRelative)
                .call(this, left)
                .localeCompare((this.toRelative || exportedService.toRelative).call(this, right))
        );
    },

    /**
     * Read repository-relative guidance as text.
     * @param {string} relativePath Repository-relative path.
     * @returns {string}
     */
    readRelative: function (relativePath) {
        let filePath = path.join(rootPath, relativePath);
        return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '';
    },

    /**
     * Determines whether a package explicitly owns canonical documentation.
     *
     * @param {string} directory Absolute package directory.
     * @returns {boolean} True when package metadata declares documentation ownership.
     * @throws {Error} Propagates malformed package metadata so governance fails closed.
     * @override Later tooling layers may strengthen documentation-owner metadata without
     * weakening the explicit ownership requirement.
     */
    ownsDocumentation: function (directory) {
        let packageJson = JSON.parse(fs.readFileSync(path.join(directory, 'package.json'), 'utf8'));
        let declaredOwnership = packageJson.nodics && packageJson.nodics.owns;
        return Array.isArray(declaredOwnership) && declaredOwnership.includes('documentation');
    },

    /**
     * Extract guidance links from an agent instruction file.
     * @param {string} filePath Source path.
     * @returns {Array}
     */
    resolveAgentReferences: function (filePath) {
        let content = fs.readFileSync(filePath, 'utf8');
        return Array.from(
            content.matchAll(
                /`([^`]*(?:AGENTS\.md|nSetup\/llm\/ai-enablement-index\.md|llm\/ai-enablement-index\.md))`/g
            )
        )
            .map(match => match[1])
            .map(reference => ({
                reference,
                resolvedPath: path.resolve(path.dirname(filePath), reference),
            }));
    },

    /**
     * Follow guidance references without revisiting an earlier path.
     * @param {string} sourcePath Starting guidance file.
     * @param {string} targetPath Required guidance destination.
     * @param {*} [visited] Paths already inspected.
     * @returns {boolean}
     */
    canReachGuidance: function (sourcePath, targetPath, visited = new Set()) {
        if (sourcePath === targetPath) return true;
        if (visited.has(sourcePath)) return false;
        visited.add(sourcePath);

        return (this.resolveAgentReferences || exportedService.resolveAgentReferences)
            .call(this, sourcePath)
            .some(resolvedReference => {
                if (resolvedReference.resolvedPath === targetPath) return true;
                if (!fs.existsSync(resolvedReference.resolvedPath)) return false;
                if (path.basename(resolvedReference.resolvedPath) !== 'AGENTS.md') return false;
                return (this.canReachGuidance || exportedService.canReachGuidance).call(
                    this,
                    resolvedReference.resolvedPath,
                    targetPath,
                    visited
                );
            });
    },

    /**
     * Append a governance issue to the supplied failure list.
     * @param {Array} failures Collector for contract violations.
     * @param {string} message Diagnostic for the caller.
     * @returns {void}
     */
    fail: function (failures, message) {
        failures.push(message);
    },

    /**
     * Check required root guidance and metadata.
     * @param {Array} failures Collector for contract violations.
     * @returns {void}
     * @sideEffects Appends diagnostics to failures.
     */
    validateRootFiles: function (failures) {
        requiredRootFiles.forEach(relativePath => {
            if (!fs.existsSync(path.join(rootPath, relativePath))) {
                (this.fail || exportedService.fail).call(this, failures, 'Missing AI governance file: ' + relativePath);
            }
        });
        if (fs.existsSync(path.join(rootPath, 'llm'))) {
            (this.fail || exportedService.fail).call(
                this,
                failures,
                'Repository root must not contain a parallel llm directory; global AI guidance belongs in ' +
                    globalGuidanceRoot
            );
        }
        if (fs.existsSync(path.join(rootPath, 'memory'))) {
            (this.fail || exportedService.fail).call(
                this,
                failures,
                'Repository root must not contain a parallel memory directory; curated shared memory belongs in ' +
                    globalGuidanceRoot +
                    '/memory'
            );
        }

        let rootAgents = (this.readRelative || exportedService.readRelative).call(this, 'AGENTS.md');
        let normalizedRootAgents = rootAgents.toLowerCase();
        [
            'capabilities are sacred, implementations are negotiable',
            'required reading order',
            'operating modes and authority',
            'pre-implementation study gate',
            'nodics delivery expert council',
            'documentation impact contract',
            'customer/project module',
            'standard module shape',
        ].forEach(clause => {
            if (!normalizedRootAgents.includes(clause)) {
                (this.fail || exportedService.fail).call(
                    this,
                    failures,
                    'Root AGENTS.md is missing required clause: ' + clause
                );
            }
        });

        ['CLAUDE.md', '.github/copilot-instructions.md', '.cursor/rules/nodics-foundation.mdc'].forEach(
            relativePath => {
                let content = (this.readRelative || exportedService.readRelative).call(this, relativePath);
                if (!content.includes('AGENTS.md')) {
                    (this.fail || exportedService.fail).call(
                        this,
                        failures,
                        'AI bridge must point to AGENTS.md: ' + relativePath
                    );
                }
                if (!content.includes('root-to-leaf') && !content.includes('ancestor module `AGENTS.md`')) {
                    (this.fail || exportedService.fail).call(
                        this,
                        failures,
                        'AI bridge must preserve root-to-leaf AGENTS.md guidance: ' + relativePath
                    );
                }
            }
        );

        try {
            let manifest = JSON.parse(
                (this.readRelative || exportedService.readRelative).call(this, globalGuidanceManifest)
            );
            if (manifest.manifestSchemaVersion !== 1) {
                (this.fail || exportedService.fail).call(this, failures, 'AI manifest manifestSchemaVersion must be 1');
            }
            if (manifest.canonicalInstructionFile !== 'AGENTS.md') {
                (this.fail || exportedService.fail).call(
                    this,
                    failures,
                    'AI manifest canonicalInstructionFile must be AGENTS.md'
                );
            }
            if (manifest.moduleDocumentationDirectory !== 'data/docs-v001') {
                (this.fail || exportedService.fail).call(
                    this,
                    failures,
                    'AI manifest must point module documentation to the owner CMS data release'
                );
            }
            if (manifest.globalAiGuidance !== globalGuidanceIndex) {
                (this.fail || exportedService.fail).call(
                    this,
                    failures,
                    'AI manifest must point to the repository nSetup guidance index'
                );
            }
            for (const key of [
                'contractsDirectory',
                'standardsDirectory',
                'playbooksDirectory',
                'templatesDirectory',
                'promptsDirectory',
            ]) {
                const directory = manifest[key];
                if (
                    directory !== path.posix.join(globalGuidanceRoot, key.replace('Directory', '')) ||
                    !fs.statSync(path.join(rootPath, directory), { throwIfNoEntry: false })?.isDirectory()
                ) {
                    (this.fail || exportedService.fail).call(
                        this,
                        failures,
                        'AI manifest has an invalid repository guidance directory: ' + key
                    );
                }
            }
            if (
                !Array.isArray(manifest.generatedAiContextExclusions) ||
                !manifest.generatedAiContextExclusions.includes(globalGuidanceRoot)
            ) {
                (this.fail || exportedService.fail).call(
                    this,
                    failures,
                    'AI manifest must exclude the authored nSetup guidance from generated context'
                );
            }
            if (!Array.isArray(manifest.toolBridgeTemplates)) {
                (this.fail || exportedService.fail).call(
                    this,
                    failures,
                    'AI manifest tool bridge templates must be a list'
                );
            }
            for (const name of Array.isArray(manifest.toolBridgeTemplates) ? manifest.toolBridgeTemplates : []) {
                if (
                    typeof name !== 'string' ||
                    path.posix.normalize(name) !== name ||
                    !name.startsWith(manifest.templatesDirectory + '/') ||
                    !fs.statSync(path.join(rootPath, name), { throwIfNoEntry: false })?.isFile()
                ) {
                    (this.fail || exportedService.fail).call(
                        this,
                        failures,
                        'AI manifest tool bridge template must resolve from the repository root: ' + name
                    );
                }
            }
            if (manifest.humanReadmeFile !== 'README.md') {
                (this.fail || exportedService.fail).call(
                    this,
                    failures,
                    'AI manifest humanReadmeFile must be README.md'
                );
            }
        } catch (error) {
            (this.fail || exportedService.fail).call(
                this,
                failures,
                'AI manifest must be valid JSON: ' + error.message
            );
        }
    },

    /**
     * Check each package for its required guidance files.
     * @param {Array} failures Collector for contract violations.
     * @returns {void}
     * @sideEffects Appends diagnostics to failures.
     */
    validatePackageFiles: function (failures) {
        (this.findPackageDirectories || exportedService.findPackageDirectories).call(this).forEach(directory => {
            let relativePath = (this.toRelative || exportedService.toRelative).call(this, directory) || '.';
            let readmeNames = fs.readdirSync(directory).filter(name => /^readme\.md$/i.test(name));
            if (readmeNames.length !== 1 || readmeNames[0] !== 'README.md') {
                (this.fail || exportedService.fail).call(
                    this,
                    failures,
                    'Package must contain exactly one uppercase README.md: ' + relativePath
                );
            }
            if (!fs.existsSync(path.join(directory, 'AGENTS.md'))) {
                (this.fail || exportedService.fail).call(
                    this,
                    failures,
                    'Package is missing AGENTS.md: ' + relativePath
                );
            }
            if (directory !== rootPath) {
                ['llm/contracts/README.md', 'llm/examples/README.md'].forEach(relativeFile => {
                    if (!fs.existsSync(path.join(directory, relativeFile))) {
                        (this.fail || exportedService.fail).call(
                            this,
                            failures,
                            'Package is missing mandatory AI/documentation file: ' + relativePath + '/' + relativeFile
                        );
                    }
                });
            }
            if (directory !== rootPath && fs.existsSync(path.join(directory, 'docs'))) {
                (this.fail || exportedService.fail).call(
                    this,
                    failures,
                    'CMS documentation belongs under data, not a parallel docs source directory: ' +
                        relativePath +
                        '/docs'
                );
            }
        });
    },

    /**
     * Detect README capitalization that would fail on a case-sensitive checkout.
     * @param {Array} failures Collector for contract violations.
     * @returns {void}
     * @sideEffects Appends diagnostics to failures.
     */
    validateReadmeCasing: function (failures) {
        (this.walk || exportedService.walk).call(this, rootPath, (entryPath, entry) => {
            if (entry.isFile() && entry.name === 'readme.md') {
                (this.fail || exportedService.fail).call(
                    this,
                    failures,
                    'Lowercase readme.md is not allowed: ' +
                        (this.toRelative || exportedService.toRelative).call(this, entryPath)
                );
            }
        });
    },

    /**
     * Check instruction files and their paths to shared governance.
     * @param {Array} failures Collector for contract violations.
     * @returns {void}
     * @sideEffects Appends diagnostics to failures.
     */
    validateAgentFiles: function (failures) {
        let rootAgentsPath = path.join(rootPath, 'AGENTS.md');
        let globalGuidancePath = path.join(rootPath, globalGuidanceIndex);
        (this.findAgentFiles || exportedService.findAgentFiles).call(this).forEach(filePath => {
            if (filePath === rootAgentsPath) return;

            let relativePath = (this.toRelative || exportedService.toRelative).call(this, filePath);
            let resolvedReferences = (this.resolveAgentReferences || exportedService.resolveAgentReferences).call(
                this,
                filePath
            );

            resolvedReferences.forEach(resolvedReference => {
                if (!fs.existsSync(resolvedReference.resolvedPath)) {
                    (this.fail || exportedService.fail).call(
                        this,
                        failures,
                        'AGENTS.md reference must resolve: ' + relativePath + ' -> ' + resolvedReference.reference
                    );
                }
            });

            if (!(this.canReachGuidance || exportedService.canReachGuidance).call(this, filePath, rootAgentsPath)) {
                (this.fail || exportedService.fail).call(
                    this,
                    failures,
                    'AGENTS.md must reach the root AI contract through the AGENTS.md chain: ' + relativePath
                );
            }
            if (!(this.canReachGuidance || exportedService.canReachGuidance).call(this, filePath, globalGuidancePath)) {
                (this.fail || exportedService.fail).call(
                    this,
                    failures,
                    'AGENTS.md must reach global ' + globalGuidanceRoot + ' guidance: ' + relativePath
                );
            }
        });
    },

    /**
     * Run the repository guidance checks and fail when issues remain.
     * @returns {void} Completion is reported by the command runner.
     */
    run: function () {
        let failures = [];
        (this.validateRootFiles || exportedService.validateRootFiles).call(this, failures);
        (this.validatePackageFiles || exportedService.validatePackageFiles).call(this, failures);
        (this.validateReadmeCasing || exportedService.validateReadmeCasing).call(this, failures);
        (this.validateAgentFiles || exportedService.validateAgentFiles).call(this, failures);

        if (failures.length > 0) {
            console.error('Nodics AI governance validation failed:');
            failures.forEach(failure => console.error('- ' + failure));
            process.exit(1);
        }
        console.log('Nodics AI governance validated');
    },
};

if (require.main === module) {
    exportedService.run();
}
