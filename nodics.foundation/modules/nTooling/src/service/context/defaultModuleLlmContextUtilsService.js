/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Enum = require('../../../../nConfig/bin/enum');
const enumService = require('../../../../nConfig/src/service/defaultEnumService');
const { isUnlinkedOwnedPath } = require('../../../../nConfig/src/utils/utils');
const toolingProperties = require('../../../config/properties');

/**
 * @module nTooling/service/context/defaultModuleLlmContextUtilsService
 * @description Shared project-aware discovery, ownership, schema bootstrap, fingerprint, and generated-directory utilities used by Nodics context and metadata commands.
 * @layer service
 * @owner nTooling
 * @override Tooling commands may compose these utilities, but project-root resolution and module ownership rules must remain consistent.
 */

const rootPath = path.resolve(process.env.NODICS_HOME || process.cwd());
const discoveryConfig = (toolingProperties.tooling && toolingProperties.tooling.discovery) || {};
const ignoredDirectories = new Set(discoveryConfig.ignoredDirectories || []);
const ignoredFiles = new Set(discoveryConfig.ignoredFiles || []);

let exportedService;
module.exports = exportedService = {
    /**
     * Normalize platform directory separators for context paths.
     * @param {string} filePath Source path.
     * @returns {string}
     */
    toPosix: function (filePath) {
        return filePath.split(path.sep).join('/');
    },

    /**
     * Express a file relative to the repository root.
     * @param {string} filePath Source path.
     * @returns {string}
     */
    toRelative: function (filePath) {
        return (this.toPosix || exportedService.toPosix).call(this, path.relative(rootPath, filePath));
    },

    /**
     * Read and parse a local metadata file.
     * @param {string} filePath Source path.
     * @returns {Object}
     * @throws {Error} The file cannot be read or parsed.
     */
    readJson: function (filePath) {
        return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    },

    /**
     * Check for a module package and lifecycle boundary.
     * @param {string} directory Directory to inspect.
     * @returns {boolean}
     */
    isModuleDirectory: function (directory) {
        return ['nodics.js', 'package.json'].every(name => {
            const file = path.join(directory, name);
            return isUnlinkedOwnedPath(directory, file) && fs.statSync(file, { throwIfNoEntry: false })?.isFile();
        });
    },

    /**
     * Discover module packages recursively and retain parent relationships.
     * @param {string} [directory] Directory to inspect.
     * @param {*} [modules] Module inventory.
     * @param {*} parentModule Parent boundary during recursive discovery.
     * @returns {Array}
     */
    scanModules: function (directory = rootPath, modules = [], parentModule) {
        if (!fs.existsSync(directory)) {
            return modules;
        }

        let entries = fs
            .readdirSync(directory, { withFileTypes: true })
            .filter(entry => entry.isDirectory())
            .sort((left, right) => left.name.localeCompare(right.name));

        entries.forEach(entry => {
            if (ignoredDirectories.has(entry.name)) {
                return;
            }

            let entryPath = path.join(directory, entry.name);
            let owner = parentModule;
            if ((this.isModuleDirectory || exportedService.isModuleDirectory).call(this, entryPath)) {
                let packageJson = (this.readJson || exportedService.readJson).call(
                    this,
                    path.join(entryPath, 'package.json')
                );
                owner = {
                    name: packageJson.name || entry.name,
                    children: [],
                    index: packageJson.index,
                    description: packageJson.description,
                    path: entryPath,
                    relativePath: (this.toRelative || exportedService.toRelative).call(this, entryPath),
                    packageJson: packageJson,
                };
                modules.push(owner);
                if (parentModule) parentModule.children.push(owner.name);
            }
            (this.scanModules || exportedService.scanModules).call(this, entryPath, modules, owner);
        });

        return modules.sort((left, right) => left.relativePath.localeCompare(right.relativePath));
    },

    /**
     * Create the requested context directory if absent.
     * @param {string} directory Directory to inspect.
     * @returns {void}
     */
    ensureDirectory: function (directory) {
        fs.mkdirSync(directory, { recursive: true });
    },

    /**
     * Remove the selected generated context directory.
     * @param {string} directory Directory to inspect.
     * @returns {void}
     */
    removeDirectory: function (directory) {
        if (fs.existsSync(directory)) {
            fs.rmSync(directory, { recursive: true, force: true });
        }
    },

    /**
     * Accumulate and sort paths satisfying the supplied matcher.
     * @param {string} directory Directory to inspect.
     * @param {Function} matcher Predicate selecting files.
     * @param {Array} [files] Collected source paths.
     * @returns {Array}
     * @throws {Error} Module context source must use its owning module path.
     */
    collectFiles: function (directory, matcher, files = []) {
        if (!fs.existsSync(directory)) {
            return files;
        }

        fs.readdirSync(directory, { withFileTypes: true }).forEach(entry => {
            let entryPath = path.join(directory, entry.name);
            if ((entry.isDirectory() || entry.isSymbolicLink()) && ignoredDirectories.has(entry.name)) {
                return;
            }
            if (entry.isSymbolicLink()) throw new Error('Module context source must use its owning module path');
            if (entry.isDirectory()) {
                (this.collectFiles || exportedService.collectFiles).call(this, entryPath, matcher, files);
                return;
            }
            if (ignoredFiles.has(entry.name)) {
                return;
            }
            if (!matcher || matcher(entryPath)) {
                files.push((this.toRelative || exportedService.toRelative).call(this, entryPath));
            }
        });

        return files.sort();
    },

    /**
     * List files belonging to the module without crossing into child owners.
     * @param {string} modulePath Module directory.
     * @returns {Array}
     * @throws {Error} Module context source must use its owning module path or Module context guide must use its owning module path.
     */
    collectModuleOwnedFiles: function (modulePath) {
        const files = [];
        const ignoredModuleDirectories = new Set([...ignoredDirectories, 'gen']);

        function walk(directory) {
            if (!fs.existsSync(directory)) {
                return;
            }
            fs.readdirSync(directory, { withFileTypes: true })
                .sort((left, right) => left.name.localeCompare(right.name))
                .forEach(entry => {
                    const entryPath = path.join(directory, entry.name);
                    if ((entry.isDirectory() || entry.isSymbolicLink()) && ignoredModuleDirectories.has(entry.name)) {
                        return;
                    }
                    if (entry.isSymbolicLink())
                        throw new Error('Module context source must use its owning module path');
                    if (entry.isDirectory()) {
                        if (
                            entryPath !== modulePath &&
                            (this.isModuleDirectory || exportedService.isModuleDirectory).call(this, entryPath)
                        ) {
                            return;
                        }
                        if (entry.name === 'llm') {
                            const readmePath = path.join(entryPath, 'README.md');
                            if (!isUnlinkedOwnedPath(modulePath, readmePath))
                                throw new Error('Module context guide must use its owning module path');
                            if (fs.existsSync(readmePath)) {
                                files.push((this.toRelative || exportedService.toRelative).call(this, readmePath));
                            }
                            return;
                        }
                        walk(entryPath);
                        return;
                    }
                    if (!ignoredFiles.has(entry.name)) {
                        files.push((this.toRelative || exportedService.toRelative).call(this, entryPath));
                    }
                });
        }

        walk(modulePath);
        return files.sort();
    },

    /**
     * Compute a deterministic digest of the listed source files.
     * @param {Array} relativeFiles Ordered input paths.
     * @returns {string}
     */
    createFilesFingerprint: function (relativeFiles) {
        const hash = crypto.createHash('sha256');
        (relativeFiles || [])
            .slice()
            .sort()
            .forEach(relativeFile => {
                const absolutePath = path.join(rootPath, relativeFile);
                hash.update(relativeFile);
                hash.update('\0');
                hash.update(fs.readFileSync(absolutePath));
                hash.update('\0');
            });
        return hash.digest('hex');
    },

    /**
     * Resolve the optional entry relative to the root if it exists.
     * @param {string} modulePath Module directory.
     * @param {string} relativePath Repository-relative path.
     * @returns {string|null}
     */
    getRelativeIfExists: function (modulePath, relativePath) {
        let targetPath = path.join(modulePath, relativePath);
        return fs.existsSync(targetPath)
            ? (this.toRelative || exportedService.toRelative).call(this, targetPath)
            : null;
    },

    /**
     * Read owner schema declarations and capture load failures.
     * @param {string} modulePath Module directory.
     * @returns {Object}
     * @throws {Error} Schema source must use its owning module path.
     */
    loadLocalSchemas: function (modulePath) {
        let schemaPath = path.join(modulePath, 'src', 'schemas', 'schemas.js');
        if (!fs.existsSync(schemaPath)) {
            return {
                schemas: {},
                error: null,
            };
        }

        try {
            if (!isUnlinkedOwnedPath(modulePath, schemaPath))
                throw new Error('Schema source must use its owning module path');
            delete require.cache[require.resolve(schemaPath)];
            return {
                schemas: require(schemaPath) || {},
                error: null,
            };
        } catch (error) {
            return {
                schemas: {},
                error: error.message,
            };
        }
    },

    /**
     * Expose enum options for schema evaluation.
     * @param {string} enumName Enum identifier.
     * @param {*} enumDefinition Declared enum members.
     * @returns {Object}
     */
    createEnumOptions: function (enumName, enumDefinition) {
        return enumDefinition && enumService.createEnumOptions(enumName, enumDefinition);
    },

    /**
     * Prepare the schema globals from the discovered module definitions.
     * @param {*} [modules] Module inventory.
     * @returns {void}
     * @throws {Error} Enum source must use its owning module path.
     */
    bootstrapSchemaGlobals: function (modules = (this.scanModules || exportedService.scanModules).call(this)) {
        global.ENUMS = global.ENUMS || {};
        modules.forEach(module => {
            let enumPath = path.join(module.path, 'src', 'utils', 'enums.js');
            if (!fs.existsSync(enumPath)) {
                return;
            }
            if (!isUnlinkedOwnedPath(module.path, enumPath))
                throw new Error('Enum source must use its owning module path');
            delete require.cache[require.resolve(enumPath)];
            let enumScript = require(enumPath);
            Object.keys(enumScript || {}).forEach(enumName => {
                let enumDefinition = enumScript[enumName];
                if (enumDefinition && enumDefinition.definition) {
                    global.ENUMS[enumName] = new Enum(
                        enumDefinition.definition,
                        (this.createEnumOptions || exportedService.createEnumOptions).call(
                            this,
                            enumName,
                            enumDefinition
                        )
                    );
                }
            });
        });
    },

    /**
     * List source feature directories for the module.
     * @param {string} modulePath Module directory.
     * @returns {Array}
     */
    listFeatureFolders: function (modulePath) {
        return [
            'config',
            'data',
            'src/schemas',
            'src/router',
            'src/controller',
            'src/facade',
            'src/service',
            'src/pipelines',
            'src/interceptors',
            'src/event',
            'src/search',
            'src/utils',
            'test',
        ].filter(relativePath => fs.existsSync(path.join(modulePath, relativePath)));
    },

    /**
     * Resolve the module’s declared or inferred kind.
     * @param {Object} module Current owner metadata and directory.
     * @returns {string}
     */
    getModuleKind: function (module) {
        if (module.packageJson && module.packageJson.nodics && module.packageJson.nodics.kind) {
            return module.packageJson.nodics.kind;
        }

        let relativePath = module.relativePath;
        if ((this.isNSetupModule || exportedService.isNSetupModule).call(this, module)) {
            return 'setup';
        }
        let pathParts = relativePath.split('/');
        let envGroupIndex = pathParts.findIndex(part => /Envs$/.test(part));
        if (envGroupIndex >= 0) {
            let hierarchyDepth = pathParts.length - envGroupIndex - 1;
            return ['group', 'group', 'server'][hierarchyDepth] || 'node';
        }
        if (pathParts.some(part => /Modules$/.test(part))) {
            return 'capability';
        }
        if (pathParts.length === 1 && !relativePath.startsWith('nodics.')) {
            return 'application';
        }
        if (relativePath.includes('/templates/')) {
            return 'template';
        }
        return 'capability';
    },

    /**
     * Identify the setup module that owns shared guidance.
     * @param {Object} module Current owner metadata and directory.
     * @returns {boolean}
     */
    isNSetupModule: function (module) {
        return (
            module.name === 'nSetup' ||
            module.relativePath === 'modules/nSetup' ||
            module.relativePath.endsWith('/modules/nSetup')
        );
    },

    /**
     * Read the module’s declared runtime metadata.
     * @param {Object} module Current owner metadata and directory.
     * @returns {Object}
     */
    getModuleRuntime: function (module) {
        if (module.packageJson && module.packageJson.nodics && module.packageJson.nodics.runtime) {
            return module.packageJson.nodics.runtime;
        }
        return {};
    },

    /**
     * Format the active runtime flags for the module inventory.
     * @param {Object} module Current owner metadata and directory.
     * @returns {string}
     */
    getModuleRuntimeSummary: function (module) {
        let runtime = (this.getModuleRuntime || exportedService.getModuleRuntime).call(this, module);
        let enabled = Object.keys(runtime)
            .sort()
            .filter(key => runtime[key] === true);
        return enabled.length ? enabled.join(', ') : 'none';
    },

    /** Repository boundary used to resolve context paths and fingerprints. */
    rootPath,
};
