/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const fs = require('fs');
const path = require('path');
const propertyAudit = require('./defaultDesignPrincipleAuditService');

/**
 * @module nTooling/service/quality/defaultStructureComplianceQualityService
 * @description Audits Nodics module, project, environment, server, and node structure against the canonical structure matrix without mutating source files.
 * @layer service
 * @owner nTooling
 * @override Project tooling modules may replace or wrap audit rules through the standard service merge path while keeping report-only and fail-on-gap modes explicit.
 */

const requiredRootFiles = ['package.json', 'nodics.js', 'AGENTS.md', 'README.md'];

const requiredConfigFiles = ['config/properties.js', 'config/prescripts.js', 'config/postscripts.js'];

const requiredLlmEntries = ['llm/contracts/README.md', 'llm/examples/README.md'];

const sourceRegistryFiles = {
    'src/event': ['listeners.js'],
    'src/pipelines': ['pipelines.js'],
    'src/router': ['routers.js', 'appConfig.js'],
    'src/schemas': ['schemas.js'],
    'src/search': ['indexes.js'],
    'src/interceptors': ['interceptors.js'],
    'src/utils': ['utils.js', 'enums.js', 'statusDefinitions.js'],
};

const ownsToSourceDirectory = {
    event: 'src/event',
    pipeline: 'src/pipelines',
    router: 'src/router',
    schema: 'src/schemas',
    search: 'src/search',
    interceptor: 'src/interceptors',
    service: 'src/service',
    controller: 'src/controller',
    facade: 'src/facade',
    utility: 'src/utils',
};

const sourceDirectoryToOwns = Object.keys(ownsToSourceDirectory).reduce((index, ownsName) => {
    index[ownsToSourceDirectory[ownsName]] = ownsName;
    return index;
}, {});

const ignoredDirectories = new Set([
    '.git',
    '.idea',
    '.vscode',
    'node_modules',
    'logs',
    '.nodics',
    'temp',
    require('../../../../nConfig/config/properties').servers.default.storage.root,
    'tmp',
    'dist',
    'generated',
    'docs',
]);

let exportedService;
module.exports = exportedService = {
    /**
     * Read a named structure audit option.
     * @param {Array} args Command-line arguments.
     * @param {string} name Selection name.
     * @param {*} defaultValue Value when the option is absent.
     * @returns {*} Explicit option value or the supplied default.
     */
    readOption: function (args, name, defaultValue) {
        const prefix = name + '=';
        const match = (args || []).find(arg => arg.indexOf(prefix) === 0);
        return match ? match.slice(prefix.length) : defaultValue;
    },

    /**
     * Normalize separators for module paths.
     * @param {string} filePath Source path.
     * @returns {string}
     */
    toPosix: function (filePath) {
        return filePath.split(path.sep).join('/');
    },

    /**
     * Report an artifact path relative to the audit root.
     * @param {string} rootDir Scan root.
     * @param {string} filePath Source path.
     * @returns {string}
     */
    relative: function (rootDir, filePath) {
        return (this.toPosix || exportedService.toPosix).call(this, path.relative(rootDir, filePath));
    },

    /**
     * Test whether a required artifact exists beneath the owner.
     * @param {string} modulePath Module directory.
     * @param {string} relativePath Repository-relative path.
     * @returns {boolean}
     */
    exists: function (modulePath, relativePath) {
        return fs.existsSync(path.join(modulePath, relativePath));
    },

    /**
     * Identify a package boundary eligible for structural validation.
     * @param {string} directory Directory to inspect.
     * @returns {boolean}
     */
    isModuleDirectory: function (directory) {
        return (
            (this.exists || exportedService.exists).call(this, directory, 'package.json') &&
            this.exists(directory, 'nodics.js')
        );
    },

    /**
     * Read a JSON declaration from the selected module.
     * @param {string} filePath Source path.
     * @returns {Object}
     * @throws {Error} The file cannot be read or parsed.
     */
    readJson: function (filePath) {
        return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    },

    /**
     * Resolve the structure audit root and reporting options.
     * @param {Array} args Command-line arguments.
     * @returns {Object}
     */
    createOptions: function (args) {
        const configuredHome = (this.readOption || exportedService.readOption).call(
            this,
            args,
            '--home',
            process.env.NODICS_HOME || ''
        );
        return {
            rootDir: configuredHome ? path.resolve(configuredHome) : process.cwd(),
            failOnGap: (args || []).includes('--fail'),
            reportLimit: Number((this.readOption || exportedService.readOption).call(this, args, '--limit', '80')),
            includeInfo: (args || []).includes('--include-info'),
            includeRoot: (args || []).includes('--include-root'),
        };
    },

    /**
     * Determine whether a directory participates in module discovery.
     * @param {*} entry Directory entry.
     * @returns {boolean}
     */
    shouldVisitDirectory: function (entry) {
        if (entry.name.startsWith('.')) {
            return false;
        }
        return !ignoredDirectories.has(entry.name);
    },

    /**
     * Collect package metadata and canonical paths for each discovered module.
     * @param {string} rootDir Scan root.
     * @param {string} directory Directory to inspect.
     * @param {*} modules Module inventory.
     * @param {boolean} includeCurrent Whether to inspect the root package.
     * @returns {Array}
     */
    scanModules: function (rootDir, directory, modules, includeCurrent) {
        if (!fs.existsSync(directory)) {
            return modules;
        }
        if (includeCurrent && (this.isModuleDirectory || exportedService.isModuleDirectory).call(this, directory)) {
            const packageJson = (this.readJson || exportedService.readJson).call(
                this,
                path.join(directory, 'package.json')
            );
            modules.push({
                path: directory,
                relativePath: (this.relative || exportedService.relative).call(this, rootDir, directory),
                packageJson: packageJson,
            });
        }
        fs.readdirSync(directory, { withFileTypes: true })
            .filter(
                entry =>
                    entry.isDirectory() &&
                    (this.shouldVisitDirectory || exportedService.shouldVisitDirectory).call(this, entry)
            )
            .sort((left, right) => left.name.localeCompare(right.name))
            .forEach(entry =>
                (this.scanModules || exportedService.scanModules).call(
                    this,
                    rootDir,
                    path.join(directory, entry.name),
                    modules,
                    true
                )
            );
        return modules;
    },

    /**
     * Record a structural issue with its severity, owner and diagnostic.
     * @param {Object} report Accumulated audit results.
     * @param {string} severity Finding severity.
     * @param {Object} moduleObject Discovered package metadata and path.
     * @param {string} code Owner identifier.
     * @param {string} message Diagnostic for the caller.
     * @returns {void}
     */
    createFinding: function (report, severity, moduleObject, code, message) {
        report.findings.push({
            severity: severity,
            module: moduleObject.relativePath,
            code: code,
            message: message,
        });
    },

    /**
     * Infer the expected kind from the module’s position in the topology.
     * @param {Object} moduleObject Discovered package metadata and path.
     * @returns {string|null}
     */
    inferExpectedKind: function (moduleObject) {
        const parts = moduleObject.relativePath.split('/');
        const envsIndex = parts.indexOf('envs');
        if (envsIndex >= 0) {
            const depth = parts.length - envsIndex - 1;
            if (depth === 0 || depth === 1) {
                return 'group';
            }
            if (depth === 2) {
                return 'server';
            }
            return 'node';
        }
        return null;
    },

    /**
     * Recognize environment, server and node boundaries.
     * @param {Object} moduleObject Discovered package metadata and path.
     * @returns {boolean}
     */
    isTopologyModule: function (moduleObject) {
        const parts = moduleObject.relativePath.split('/');
        return parts.includes('envs');
    },

    /**
     * Collect JavaScript sources for placement checks.
     * @param {string} directory Directory to inspect.
     * @param {Array} files Collected source paths.
     * @returns {Array}
     */
    collectJavaScriptFiles: function (directory, files) {
        if (!fs.existsSync(directory)) {
            return files;
        }
        fs.readdirSync(directory, { withFileTypes: true }).forEach(entry => {
            const entryPath = path.join(directory, entry.name);
            if (entry.isDirectory()) {
                (this.collectJavaScriptFiles || exportedService.collectJavaScriptFiles).call(this, entryPath, files);
            } else if (entry.name.endsWith('.js')) {
                files.push(entryPath);
            }
        });
        return files;
    },

    /**
     * Check required package, configuration and maintained guidance files.
     * @param {Object} report Accumulated audit results.
     * @param {Object} moduleObject Discovered package metadata and path.
     * @returns {void}
     * @sideEffects Appends any detected violations to report.findings.
     */
    validateRootFiles: function (report, moduleObject) {
        requiredRootFiles.forEach(relativePath => {
            if (!(this.exists || exportedService.exists).call(this, moduleObject.path, relativePath)) {
                (this.createFinding || exportedService.createFinding).call(
                    this,
                    report,
                    'error',
                    moduleObject,
                    'missing-root-file',
                    'Missing required root file `' + relativePath + '`.'
                );
            }
        });
        requiredConfigFiles.forEach(relativePath => {
            if (!(this.exists || exportedService.exists).call(this, moduleObject.path, relativePath)) {
                (this.createFinding || exportedService.createFinding).call(
                    this,
                    report,
                    'error',
                    moduleObject,
                    'missing-config-file',
                    'Missing required configuration file `' + relativePath + '`.'
                );
            }
        });
        requiredLlmEntries.forEach(relativePath => {
            if (!(this.exists || exportedService.exists).call(this, moduleObject.path, relativePath)) {
                (this.createFinding || exportedService.createFinding).call(
                    this,
                    report,
                    'warning',
                    moduleObject,
                    'missing-llm-entry',
                    'Missing recommended LLM guidance file `' + relativePath + '`.'
                );
            }
        });
        if ((this.exists || exportedService.exists).call(this, moduleObject.path, 'docs')) {
            (this.createFinding || exportedService.createFinding).call(
                this,
                report,
                'error',
                moduleObject,
                'parallel-module-docs',
                'Documentation owners maintain CMS records under data; developer guidance belongs in README/AGENTS/llm, not a parallel docs directory.'
            );
        }
    },

    /**
     * Validate identity, ownership, role and root-only dependency declarations.
     * @param {Object} report Accumulated audit results.
     * @param {Object} moduleObject Discovered package metadata and path.
     * @returns {void}
     * @sideEffects Appends any detected violations to report.findings.
     */
    validateMetadata: function (report, moduleObject) {
        const packageJson = moduleObject.packageJson || {};
        const nodics = packageJson.nodics || {};
        if (packageJson.runtimeModule !== undefined) {
            (this.createFinding || exportedService.createFinding).call(
                this,
                report,
                'error',
                moduleObject,
                'legacy-runtime-module',
                'Use `package.json.nodics.runtimeModule`; top-level `runtimeModule` is not authoritative.'
            );
        }
        if (packageJson.tmpGroup !== undefined) {
            (this.createFinding || exportedService.createFinding).call(
                this,
                report,
                'error',
                moduleObject,
                'obsolete-temporary-group',
                'Remove obsolete package metadata `tmpGroup`.'
            );
        }
        if (nodics.backoffice !== undefined || nodics.description !== undefined) {
            (this.createFinding || exportedService.createFinding).call(
                this,
                report,
                'error',
                moduleObject,
                'misplaced-package-value',
                'Runtime BackOffice configuration belongs in properties and package description belongs at top level.'
            );
        }
        ['name', 'index', 'main', 'version', 'description', 'nodics'].forEach(fieldName => {
            if (packageJson[fieldName] === undefined) {
                (this.createFinding || exportedService.createFinding).call(
                    this,
                    report,
                    'error',
                    moduleObject,
                    'missing-package-field',
                    'Missing package metadata field `' + fieldName + '`.'
                );
            }
        });
        const surfaces = nodics.runtime;
        if (typeof nodics.runtimeModule !== 'boolean' ||
            (nodics.loadableByNodicsModuleLoader !== undefined && typeof nodics.loadableByNodicsModuleLoader !== 'boolean') ||
            (surfaces !== undefined && (!surfaces || typeof surfaces !== 'object' || Array.isArray(surfaces) ||
                ['router', 'publish', 'web'].some(key => Object.hasOwn(surfaces, key) && typeof surfaces[key] !== 'boolean')))) {
            (this.createFinding || exportedService.createFinding).call(
                this, report, 'error', moduleObject, 'invalid-runtime-metadata',
                'Declare runtime participation and optional surface flags as booleans.'
            );
        }
        ['kind', 'displayName', 'runtimeModule', 'owns'].forEach(
            fieldName => {
                if (nodics[fieldName] === undefined) {
                    (this.createFinding || exportedService.createFinding).call(
                        this,
                        report,
                        'error',
                        moduleObject,
                        'missing-nodics-field',
                        'Missing package.json.nodics field `' + fieldName + '`.'
                    );
                }
            }
        );
        if (moduleObject.relativePath && moduleObject.relativePath !== '.') {
            for (const field of ['dependencies', 'devDependencies']) {
                if (Object.hasOwn(packageJson, field)) {
                    (this.createFinding || exportedService.createFinding).call(
                        this,
                        report,
                        'error',
                        moduleObject,
                        'child-dependency-manifest',
                        'Declare ' + field + ' only at the installation root, even when empty.'
                    );
                }
            }
        }
        if (packageJson.main && packageJson.main !== 'nodics.js') {
            (this.createFinding || exportedService.createFinding).call(
                this,
                report,
                'warning',
                moduleObject,
                'nonstandard-main',
                'Standard module main should be `nodics.js`, found `' + packageJson.main + '`.'
            );
        }
        const expectedKind = (this.inferExpectedKind || exportedService.inferExpectedKind).call(this, moduleObject);
        if (expectedKind && nodics.kind && nodics.kind !== expectedKind) {
            (this.createFinding || exportedService.createFinding).call(
                this,
                report,
                'error',
                moduleObject,
                'kind-mismatch',
                'Expected kind `' + expectedKind + '` from approved topology, found `' + nodics.kind + '`.'
            );
        }
        if (nodics.kind === 'project' && (typeof packageJson.groupName !== 'string' || !packageJson.groupName.trim())) {
            (this.createFinding || exportedService.createFinding).call(
                this,
                report,
                'error',
                moduleObject,
                'missing-project-group-name',
                'Project package metadata must include `groupName`.'
            );
        }
        if (nodics.owns !== undefined && !Array.isArray(nodics.owns)) {
            (this.createFinding || exportedService.createFinding).call(
                this,
                report,
                'error',
                moduleObject,
                'invalid-owns',
                '`package.json.nodics.owns` must be an array.'
            );
        }
        if (typeof nodics.displayName !== 'string' || !nodics.displayName.trim() || nodics.displayName.length > 160) {
            (this.createFinding || exportedService.createFinding).call(
                this,
                report,
                'error',
                moduleObject,
                'invalid-display-name',
                '`package.json.nodics.displayName` must be a non-empty business-facing label of at most 160 characters.'
            );
        }
    },

    /**
     * Check source directories and registry filenames against the module contract.
     * @param {Object} report Accumulated audit results.
     * @param {Object} moduleObject Discovered package metadata and path.
     * @returns {void}
     * @sideEffects Appends any detected violations to report.findings.
     */
    validateSourceStructure: function (report, moduleObject) {
        Object.keys(sourceRegistryFiles).forEach(relativeDirectory => {
            if (!(this.exists || exportedService.exists).call(this, moduleObject.path, relativeDirectory)) {
                return;
            }
            sourceRegistryFiles[relativeDirectory].forEach(fileName => {
                if (
                    !(this.exists || exportedService.exists).call(
                        this,
                        moduleObject.path,
                        path.join(relativeDirectory, fileName)
                    )
                ) {
                    (this.createFinding || exportedService.createFinding).call(
                        this,
                        report,
                        'error',
                        moduleObject,
                        'missing-source-registry',
                        '`' + relativeDirectory + '` must include `' + fileName + '`.'
                    );
                }
            });
        });

        ['src/service', 'src/controller', 'src/facade'].forEach(relativeDirectory => {
            const directory = path.join(moduleObject.path, relativeDirectory);
            const suffix = {
                'src/service': 'Service.js',
                'src/controller': 'Controller.js',
                'src/facade': 'Facade.js',
            }[relativeDirectory];
            (this.collectJavaScriptFiles || exportedService.collectJavaScriptFiles)
                .call(this, directory, [])
                .forEach(filePath => {
                    const fileName = path.basename(filePath);
                    const relativeFile = (this.relative || exportedService.relative).call(
                        this,
                        moduleObject.path,
                        filePath
                    );
                    if (
                        relativeFile.includes('/gen/') ||
                        relativeFile.includes('/generated/') ||
                        fileName === 'common.js'
                    ) {
                        return;
                    }
                    if (!fileName.endsWith(suffix)) {
                        (this.createFinding || exportedService.createFinding).call(
                            this,
                            report,
                            'error',
                            moduleObject,
                            'loader-invisible-file',
                            '`' +
                                relativeFile +
                                '` is under loader-managed `' +
                                relativeDirectory +
                                '` but does not end with `' +
                                suffix +
                                '`.'
                        );
                    }
                });
        });

        if ((this.exists || exportedService.exists).call(this, moduleObject.path, 'src/router/router.js')) {
            (this.createFinding || exportedService.createFinding).call(
                this,
                report,
                'error',
                moduleObject,
                'retired-router-file',
                'Use `src/router/routers.js`; `src/router/router.js` is retired.'
            );
        }
        if (
            (this.exists || exportedService.exists).call(
                this,
                moduleObject.path,
                'src/pipelines/pipelinesDefinition.js'
            )
        ) {
            (this.createFinding || exportedService.createFinding).call(
                this,
                report,
                'error',
                moduleObject,
                'retired-pipeline-file',
                'Use `src/pipelines/pipelines.js`; `src/pipelines/pipelinesDefinition.js` is retired.'
            );
        }
    },

    /**
     * Finds authored source while excluding the standard generated output directories.
     * @param {string} directory Directory to inspect.
     * @returns {boolean}
     */
    hasAuthoredSource: function (directory) {
        if (!fs.existsSync(directory)) return false;
        return fs
            .readdirSync(directory, { withFileTypes: true })
            .some(
                entry =>
                    !['gen', 'generated'].includes(entry.name) &&
                    (entry.isFile() ||
                        (entry.isDirectory() && this.hasAuthoredSource(path.join(directory, entry.name))))
            );
    },

    /**
     * Compare declared responsibilities with the source layers present.
     * @param {Object} report Accumulated audit results.
     * @param {Object} moduleObject Discovered package metadata and path.
     * @returns {void}
     * @sideEffects Appends any detected violations to report.findings.
     */
    validateOwnershipAlignment: function (report, moduleObject) {
        const nodics = moduleObject.packageJson.nodics || {};
        const owns = new Set(Array.isArray(nodics.owns) ? nodics.owns : []);
        // Only schema enrolls a database scope. A shared contribution still needs real source.
        if (
            owns.has('schemaContribution') &&
            (owns.has('schema') ||
                !(this.hasAuthoredSource || exportedService.hasAuthoredSource).call(
                    this,
                    path.join(moduleObject.path, 'src/schemas')
                ))
        ) {
            (this.createFinding || exportedService.createFinding).call(
                this,
                report,
                'error',
                moduleObject,
                'invalid-schema-contribution',
                'Declare schemaContribution only for authored schemas sharing an existing database scope.'
            );
        }
        Object.keys(sourceDirectoryToOwns).forEach(relativeDirectory => {
            if (relativeDirectory === 'src/schemas' && owns.has('schemaContribution')) return;
            if (
                (this.hasAuthoredSource || exportedService.hasAuthoredSource).call(
                    this,
                    path.join(moduleObject.path, relativeDirectory)
                ) &&
                !owns.has(sourceDirectoryToOwns[relativeDirectory])
            ) {
                (this.createFinding || exportedService.createFinding).call(
                    this,
                    report,
                    'warning',
                    moduleObject,
                    'owns-missing-source',
                    '`' +
                        relativeDirectory +
                        '` exists but `nodics.owns` does not include `' +
                        sourceDirectoryToOwns[relativeDirectory] +
                        '`.'
                );
            }
        });
        Object.keys(ownsToSourceDirectory).forEach(ownsName => {
            if (
                owns.has(ownsName) &&
                (this.exists || exportedService.exists).call(this, moduleObject.path, 'src') &&
                !(this.exists || exportedService.exists).call(this, moduleObject.path, ownsToSourceDirectory[ownsName])
            ) {
                (this.createFinding || exportedService.createFinding).call(
                    this,
                    report,
                    'warning',
                    moduleObject,
                    'owns-without-source',
                    '`nodics.owns` includes `' +
                        ownsName +
                        '` but `' +
                        ownsToSourceDirectory[ownsName] +
                        '` does not exist.'
                );
            }
        });
    },

    /**
     * Check directory placement against the package role.
     * @param {Object} report Accumulated audit results.
     * @param {Object} moduleObject Discovered package metadata and path.
     * @returns {void}
     * @sideEffects Appends any detected violations to report.findings.
     */
    validateBoundaryFolders: function (report, moduleObject) {
        const kind = (moduleObject.packageJson.nodics || {}).kind;
        if (kind === 'project' || kind === 'application') {
            ['src', 'generated'].forEach(relativePath => {
                if ((this.exists || exportedService.exists).call(this, moduleObject.path, relativePath)) {
                    (this.createFinding || exportedService.createFinding).call(
                        this,
                        report,
                        'warning',
                        moduleObject,
                        'project-runtime-folder',
                        'Project root should not own empty or runtime folder `' + relativePath + '`.'
                    );
                }
            });
        }
        if (kind === 'group' && (this.exists || exportedService.exists).call(this, moduleObject.path, 'data')) {
            const owns = new Set((moduleObject.packageJson.nodics || {}).owns || []);
            if (!owns.has('data')) {
                (this.createFinding || exportedService.createFinding).call(
                    this,
                    report,
                    'warning',
                    moduleObject,
                    'group-data-without-ownership',
                    'Group module has `data/` but does not declare data ownership.'
                );
            }
        }
    },

    /**
     * Find named artifacts within the selected owner boundary.
     * @param {string} directory Directory to inspect.
     * @param {string} fileName Expected filename.
     * @param {Array} files Collected source paths.
     * @returns {Array}
     */
    collectNamedFiles: function (directory, fileName, files) {
        if (!fs.existsSync(directory)) {
            return files;
        }
        fs.readdirSync(directory, { withFileTypes: true }).forEach(entry => {
            const entryPath = path.join(directory, entry.name);
            if (entry.isDirectory()) {
                (this.collectNamedFiles || exportedService.collectNamedFiles).call(this, entryPath, fileName, files);
            } else if (entry.name === fileName) {
                files.push(entryPath);
            }
        });
        return files;
    },

    /**
     * Check the owner manifest and declared release layout.
     * @param {Object} report Accumulated audit results.
     * @param {Object} moduleObject Discovered package metadata and path.
     * @returns {void}
     * @sideEffects Appends any detected violations to report.findings.
     */
    validateDataManifest: function (report, moduleObject) {
        const dataPath = path.join(moduleObject.path, 'data');
        if (!fs.existsSync(dataPath)) return;
        const entries = fs.readdirSync(dataPath, { withFileTypes: true })
            .filter(entry => !(entry.isFile() && entry.name === '.DS_Store'));
        if (!entries.length) return;
        const rootKind = moduleObject.packageJson.nodics?.kind;
        const projectRoot = rootKind === 'project' || rootKind === 'application';
        if (projectRoot) {
            for (const entry of entries) {
                if (entry.isFile() && entry.name === 'manifest.json') continue;
                if (entry.isDirectory() && /^docs-v\d+$/.test(entry.name)) continue;
                (this.createFinding || exportedService.createFinding).call(
                    this, report, 'warning', moduleObject, 'project-runtime-folder',
                    'Place data/' + entry.name + ' in the owning module. Project roots may contribute documentation.'
                );
            }
        }
        const manifestPath = path.join(dataPath, 'manifest.json');
        if (!fs.existsSync(manifestPath)) {
            (this.createFinding || exportedService.createFinding).call(
                this,
                report,
                'warning',
                moduleObject,
                'missing-data-manifest',
                '`data/manifest.json` is generated release evidence. Run the data manifest generator before publishing or release qualification.'
            );
            return;
        }
        const nestedManifests = (this.collectNamedFiles || exportedService.collectNamedFiles)
            .call(this, dataPath, 'manifest.json', [])
            .filter(filePath => filePath !== manifestPath);
        nestedManifests.forEach(filePath =>
            (this.createFinding || exportedService.createFinding).call(
                this,
                report,
                'error',
                moduleObject,
                'nested-data-manifest',
                'Nested data manifest is forbidden: `' +
                    (this.relative || exportedService.relative).call(this, moduleObject.path, filePath) +
                    '`.'
            )
        );
        let manifest;
        try {
            manifest = (this.readJson || exportedService.readJson).call(this, manifestPath);
        } catch (error) {
            (this.createFinding || exportedService.createFinding).call(
                this,
                report,
                'error',
                moduleObject,
                'invalid-data-manifest-json',
                '`data/manifest.json` must contain valid JSON.'
            );
            return;
        }
        if (
            ![0, 2].includes(manifest.contractVersion) ||
            manifest.module !== moduleObject.packageJson.name ||
            (manifest.sections !== undefined &&
                (!manifest.sections || typeof manifest.sections !== 'object' || Array.isArray(manifest.sections)))
        ) {
            (this.createFinding || exportedService.createFinding).call(
                this,
                report,
                'error',
                moduleObject,
                'invalid-data-manifest-envelope',
                '`data/manifest.json` must use contractVersion 0 or 2, match package name, and use a sections map when release metadata is present.'
            );
            return;
        }
        manifest.sections = manifest.sections || {};
        if (projectRoot && (!Object.keys(manifest.sections).length ||
            Object.values(manifest.sections).some(section =>
                section?.kind !== 'CONTENT_PACK' || typeof section.contentPath !== 'string' ||
                !/^docs-v\d+$/.test(section.contentPath) || !entries.some(entry => entry.isDirectory() && entry.name === section.contentPath)
            ))) {
            (this.createFinding || exportedService.createFinding).call(
                this, report, 'warning', moduleObject, 'project-data-ownership',
                'Project manifests may describe documentation packs only. Move business releases to their owner.'
            );
        }
        const supportedKinds = new Set(['DATA_RELEASE', 'CONTENT_PACK', 'SOURCE_CONTRIBUTION']);
        Object.keys(manifest.sections).forEach(sectionName => {
            const section = manifest.sections[sectionName];
            if (!section || !supportedKinds.has(section.kind) || !/^\d+\.\d+\.\d+$/.test(section.version || '')) {
                (this.createFinding || exportedService.createFinding).call(
                    this,
                    report,
                    'error',
                    moduleObject,
                    'invalid-data-manifest-section',
                    'Section `' + sectionName + '` must declare a supported kind and semantic version.'
                );
            }
        });
        (this.validateReleaseDescriptors || exportedService.validateReleaseDescriptors).call(
            this,
            report,
            moduleObject,
            dataPath
        );
    },

    /**
     * Validates optional release descriptor files as source metadata, not payload/configuration.
     * @param {Object} report Accumulated audit results.
     * @param {Object} moduleObject Discovered package metadata and path.
     * @param {*} dataPath Owner data directory.
     * @returns {void}
     */
    validateReleaseDescriptors: function (report, moduleObject, dataPath) {
        const descriptors = (this.collectNamedFiles || exportedService.collectNamedFiles).call(
            this,
            dataPath,
            'release.descriptor.json',
            []
        );
        descriptors.forEach(filePath => {
            const relativePath = (this.relative || exportedService.relative).call(this, moduleObject.path, filePath);
            const releaseRoot = path.basename(path.dirname(filePath));
            if (!/^(init|core|sample)-v\d{3}$/.test(releaseRoot) && !['init', 'core', 'sample'].includes(releaseRoot)) {
                (this.createFinding || exportedService.createFinding).call(
                    this,
                    report,
                    'error',
                    moduleObject,
                    'invalid-release-descriptor-placement',
                    '`release.descriptor.json` must live directly inside an init/core/sample release root: `' +
                        relativePath +
                        '`.'
                );
                return;
            }
            let descriptor;
            try {
                descriptor = (this.readJson || exportedService.readJson).call(this, filePath);
            } catch (error) {
                (this.createFinding || exportedService.createFinding).call(
                    this,
                    report,
                    'error',
                    moduleObject,
                    'invalid-release-descriptor-json',
                    '`release.descriptor.json` must contain valid JSON: `' + relativePath + '`.'
                );
                return;
            }
            if (!descriptor || typeof descriptor !== 'object' || Array.isArray(descriptor)) {
                (this.createFinding || exportedService.createFinding).call(
                    this,
                    report,
                    'error',
                    moduleObject,
                    'invalid-release-descriptor',
                    '`release.descriptor.json` must contain an object: `' + relativePath + '`.'
                );
                return;
            }
            const sectionEntries =
                descriptor.sections && typeof descriptor.sections === 'object' && !Array.isArray(descriptor.sections)
                    ? Object.entries(descriptor.sections)
                    : [['$', descriptor]];
            sectionEntries.forEach(([sectionCode, section]) => {
                if (!section || typeof section !== 'object' || Array.isArray(section)) {
                    (this.createFinding || exportedService.createFinding).call(
                        this,
                        report,
                        'error',
                        moduleObject,
                        'invalid-release-descriptor-section',
                        'Descriptor section `' + sectionCode + '` must be an object in `' + relativePath + '`.'
                    );
                    return;
                }
                const capability = section.capability;
                if (capability === undefined) return;
                if (!capability || typeof capability !== 'object' || Array.isArray(capability)) {
                    (this.createFinding || exportedService.createFinding).call(
                        this,
                        report,
                        'error',
                        moduleObject,
                        'invalid-release-descriptor-capability',
                        'Descriptor capability must be an object in `' + relativePath + '`.'
                    );
                    return;
                }
                const allowed = new Set([
                    'code',
                    'displayName',
                    'type',
                    'group',
                    'extendsCapability',
                    'businessOutcome',
                ]);
                Object.keys(capability).forEach(key => {
                    if (!allowed.has(key)) {
                        (this.createFinding || exportedService.createFinding).call(
                            this,
                            report,
                            'error',
                            moduleObject,
                            'invalid-release-descriptor-capability-field',
                            'Descriptor capability field `' + key + '` is not allowed in `' + relativePath + '`.'
                        );
                    }
                });
                if (!/^[A-Za-z][A-Za-z0-9._-]{1,127}$/.test(String(capability.code || ''))) {
                    (this.createFinding || exportedService.createFinding).call(
                        this,
                        report,
                        'error',
                        moduleObject,
                        'invalid-release-descriptor-capability-code',
                        'Descriptor capability code is invalid in `' + relativePath + '`.'
                    );
                }
                ['displayName', 'businessOutcome'].forEach(key => {
                    if (
                        capability[key] !== undefined &&
                        (typeof capability[key] !== 'string' ||
                            !capability[key].trim() ||
                            capability[key].length > (key === 'displayName' ? 160 : 600) ||
                            /[<>\u0000-\u001F\u007F]/.test(capability[key]))
                    ) {
                        (this.createFinding || exportedService.createFinding).call(
                            this,
                            report,
                            'error',
                            moduleObject,
                            'invalid-release-descriptor-capability-text',
                            'Descriptor capability `' + key + '` is invalid in `' + relativePath + '`.'
                        );
                    }
                });
                ['type', 'group'].forEach(key => {
                    if (capability[key] !== undefined && !/^[A-Z][A-Z0-9_]{1,63}$/.test(String(capability[key]))) {
                        (this.createFinding || exportedService.createFinding).call(
                            this,
                            report,
                            'error',
                            moduleObject,
                            'invalid-release-descriptor-capability-classifier',
                            'Descriptor capability `' + key + '` is invalid in `' + relativePath + '`.'
                        );
                    }
                });
                if (
                    capability.extendsCapability !== undefined &&
                    !/^[A-Za-z][A-Za-z0-9._-]{1,127}$/.test(String(capability.extendsCapability))
                ) {
                    (this.createFinding || exportedService.createFinding).call(
                        this,
                        report,
                        'error',
                        moduleObject,
                        'invalid-release-descriptor-extends-capability',
                        'Descriptor extended capability is invalid in `' + relativePath + '`.'
                    );
                }
            });
        });
    },

    /**
     * Reject misplaced module activation and composition declarations.
     * @param {Object} report Accumulated audit results.
     * @param {Object} moduleObject Discovered package metadata and path.
     * @returns {void}
     * @sideEffects Appends any detected violations to report.findings.
     */
    validateActivationPlacement: function (report, moduleObject) {
        const propertiesPath = path.join(moduleObject.path, 'config/properties.js');
        if (!fs.existsSync(propertiesPath)) {
            return;
        }
        let activation;
        try {
            activation = propertyAudit.readPropertySource(propertiesPath, report.rootDir).activeModules;
        } catch (_) {
            return;
        } // Purity reports unresolved executable contributions separately.
        if (!activation || !Object.keys(activation).some(key => key !== 'compositions')) return;
        const kind = (moduleObject.packageJson.nodics || {}).kind;
        if (kind !== 'server') {
            (this.createFinding || exportedService.createFinding).call(
                this,
                report,
                'warning',
                moduleObject,
                'active-modules-outside-server',
                '`activeModules` activation should belong to server configuration; inert compositions may be contributed by their owners.'
            );
        }
    },

    /**
     * Remove comments for the declarative configuration check.
     * @param {*} source JavaScript source to inspect.
     * @returns {string}
     */
    stripJavaScriptComments: function (source) {
        return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
    },

    /**
     * Detect executable behavior in properties files.
     * @param {Object} report Accumulated audit results.
     * @param {Object} moduleObject Discovered package metadata and path.
     * @returns {void}
     * @sideEffects Appends any detected violations to report.findings.
     */
    validatePropertiesPurity: function (report, moduleObject) {
        const propertiesPath = path.join(moduleObject.path, 'config/properties.js');
        if (!fs.existsSync(propertiesPath)) {
            return;
        }
        try {
            propertyAudit.readPropertySource(propertiesPath, report.rootDir);
        } catch (_) {
            (this.createFinding || exportedService.createFinding).call(
                this,
                report,
                'warning',
                moduleObject,
                'properties-executable-logic',
                '`config/properties.js` must contain declarative data and bounded local data references; composition algorithms belong to existing owners.'
            );
        }
    },

    /**
     * Inspect discovered boundaries and count findings by severity.
     * @param {Object} options Operation options.
     * @returns {Object} Per-module findings and severity totals.
     */
    collectReport: function (options) {
        const modules = (this.scanModules || exportedService.scanModules).call(
            this,
            options.rootDir,
            options.rootDir,
            [],
            options.includeRoot === true
        );
        const report = {
            rootDir: options.rootDir,
            modulesChecked: modules.length,
            findings: [],
        };
        modules.forEach(moduleObject => {
            (this.validateRootFiles || exportedService.validateRootFiles).call(this, report, moduleObject);
            (this.validateMetadata || exportedService.validateMetadata).call(this, report, moduleObject);
            (this.validateSourceStructure || exportedService.validateSourceStructure).call(this, report, moduleObject);
            (this.validateOwnershipAlignment || exportedService.validateOwnershipAlignment).call(
                this,
                report,
                moduleObject
            );
            (this.validateBoundaryFolders || exportedService.validateBoundaryFolders).call(this, report, moduleObject);
            (this.validateDataManifest || exportedService.validateDataManifest).call(this, report, moduleObject);
            (this.validateActivationPlacement || exportedService.validateActivationPlacement).call(
                this,
                report,
                moduleObject
            );
            (this.validatePropertiesPurity || exportedService.validatePropertiesPurity).call(
                this,
                report,
                moduleObject
            );
        });
        report.errorCount = report.findings.filter(finding => finding.severity === 'error').length;
        report.warningCount = report.findings.filter(finding => finding.severity === 'warning').length;
        if (!options.includeInfo) {
            report.findings = report.findings.filter(finding => finding.severity !== 'info');
        }
        return report;
    },

    /**
     * Print structural checks and the requested number of findings.
     * @param {Object} report Accumulated audit results.
     * @param {number} limit Maximum number of examples.
     * @returns {void}
     */
    printReport: function (report, limit) {
        console.log('Nodics structure compliance audit');
        console.log('Modules checked       : ' + report.modulesChecked);
        console.log('Errors                : ' + report.errorCount);
        console.log('Warnings              : ' + report.warningCount);
        if (report.findings.length > 0) {
            console.log('\nFindings:');
            report.findings.slice(0, limit).forEach(finding => {
                console.log(
                    '  - [' +
                        finding.severity +
                        '] ' +
                        finding.module +
                        ' :: ' +
                        finding.code +
                        ' :: ' +
                        finding.message
                );
            });
            if (report.findings.length > limit) {
                console.log('  ... ' + (report.findings.length - limit) + ' more');
            }
        }
    },

    /**
     * Detect errors or warnings that should fail strict validation.
     * @param {Object} report Accumulated audit results.
     * @returns {boolean}
     */
    hasComplianceGaps: function (report) {
        return report.errorCount > 0 || report.warningCount > 0;
    },

    /**
     * Run the structure audit and apply its configured exit policy.
     * @param {Array} args Command-line arguments.
     * @returns {void} Completion is reported by the command runner.
     */
    runCli: function (args) {
        const options = (this.createOptions || exportedService.createOptions).call(this, args || []);
        const report = (this.collectReport || exportedService.collectReport).call(this, options);
        (this.printReport || exportedService.printReport).call(this, report, options.reportLimit);
        if (options.failOnGap && (this.hasComplianceGaps || exportedService.hasComplianceGaps).call(this, report)) {
            process.exitCode = 1;
        }
    },
};

if (require.main === module) {
    exportedService.runCli(process.argv.slice(2));
}
