/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const fs = require('fs');
const acorn = require('acorn');
const path = require('path');

/**
 * @module nTooling/service/quality/defaultDocumentationCoverageQualityService
 * @description Collects project-scoped source documentation coverage by module, layer, contract scope, test inclusion, and generated-artifact policy.
 * @layer tooling
 * @owner nTooling
 * @override Projects may replace or wrap the `docs:coverage` command while retaining explicit scope and failure semantics.
 */

const frameworkRootDir = path.resolve(__dirname, '../../../../..');

const documentedLayers = new Set([
    'module',
    'config',
    'schema',
    'router',
    'controller',
    'facade',
    'service',
    'pipeline',
    'event',
    'interceptor',
    'validator',
    'data',
    'test',
]);

const excludedDirs = new Set([
    '.git',
    'node_modules',
    '.nodics',
    'temp',
    require('../../../../nConfig/config/properties').servers.default.storage.root,
    'logs',
    'dist',
    'gen',
    'templates',
]);

const sourceLayers = new Set([
    'controller',
    'facade',
    'service',
    'router',
    'pipelines',
    'interceptors',
    'lib',
    'schemas',
    'utils',
]);

const runtimeLayers = new Set(['controller', 'facade', 'service', 'router', 'pipelines', 'interceptors', 'lib']);

const contractLayers = new Set(['schemas', 'router']);

let exportedService;
module.exports = exportedService = {
    /**
     * Read a documentation command argument with its fallback.
     * @param {Array} args Command-line arguments.
     * @param {string} name Selection name.
     * @param {*} defaultValue Value when the option is absent.
     * @returns {*} Explicit option value or the supplied default.
     */
    readOption: function (args, name, defaultValue) {
        const prefix = name + '=';
        const match = args.find(arg => arg.indexOf(prefix) === 0);
        if (!match) {
            return defaultValue;
        }
        return match.slice(prefix.length);
    },

    /**
     * Split the module or layer filter into individual selections.
     * @param {Array} args Command-line arguments.
     * @param {string} name Selection name.
     * @returns {Array}
     */
    readCsvOption: function (args, name) {
        const value = (this.readOption || exportedService.readOption).call(this, args, name, '');
        if (!value) {
            return [];
        }
        return value
            .split(',')
            .map(item => item.trim())
            .filter(Boolean);
    },

    /**
     * Exclude private, generated or dependency directories according to scan scope.
     * @param {string} fullPath Absolute entry path.
     * @param {string} entryName Directory name.
     * @param {string} rootDir Scan root.
     * @param {boolean} includeGenerated Include generated artifacts.
     * @returns {boolean}
     */
    isExcludedDirectory: function (fullPath, entryName, rootDir, includeGenerated) {
        if (path.relative(rootDir, fullPath) === 'docs') {
            return true;
        }
        return excludedDirs.has(entryName) && !(includeGenerated && entryName === 'gen');
    },

    /**
     * Collect documentation candidates without following excluded directory roots.
     * @param {string} dir Directory being scanned.
     * @param {Array} files Collected source paths.
     * @param {boolean} includeTests Include test files.
     * @param {boolean} includeGenerated Include generated artifacts.
     * @param {string} rootDir Scan root.
     * @returns {void}
     */
    walk: function (dir, files, includeTests, includeGenerated, rootDir) {
        if (require('../defaultToolingCommandService').isPrivateOutput(dir)) return;
        fs.readdirSync(dir, { withFileTypes: true }).forEach(entry => {
            if (entry.name.startsWith('.')) {
                return;
            }
            const fullPath = path.join(dir, entry.name);
            if (entry.isDirectory()) {
                if (
                    (this.isExcludedDirectory || exportedService.isExcludedDirectory).call(
                        this,
                        fullPath,
                        entry.name,
                        rootDir,
                        includeGenerated
                    )
                ) {
                    return;
                }
                if (!includeTests && entry.name === 'test') {
                    return;
                }
                (this.walk || exportedService.walk).call(
                    this,
                    fullPath,
                    files,
                    includeTests,
                    includeGenerated,
                    rootDir
                );
                return;
            }
            if (entry.isFile() && /\.(?:js|cjs|mjs)$/.test(entry.name)) {
                files.push(fullPath);
            }
        });
    },

    /**
     * Split the file path relative to the coverage root.
     * @param {string} filePath Source path.
     * @param {string} coverageRootDir Selected coverage root.
     * @returns {Array}
     */
    pathParts: function (filePath, coverageRootDir) {
        return (this.relative || exportedService.relative).call(this, filePath, coverageRootDir).split(path.sep);
    },

    /**
     * Returns the nearest package folder, or a selected ancestor that declares itself a module group.
     * @param {string} filePath Source path.
     * @param {string} coverageRootDir Selected coverage root.
     * @param {*} [selectedGroups] Requested module groups.
     * @returns {string}
     */
    getModuleName: function (filePath, coverageRootDir, selectedGroups = []) {
        const root = path.resolve(coverageRootDir || frameworkRootDir);
        let directory = path.dirname(path.resolve(filePath));
        let owner = '';
        while (directory === root || directory.startsWith(root + path.sep)) {
            const name = path.basename(directory);
            const manifest = path.join(directory, 'package.json');
            if ((!owner || selectedGroups.includes(name)) && fs.existsSync(manifest)) {
                if (!owner) {
                    owner = name;
                    if (!selectedGroups.length || selectedGroups.includes(name)) return owner;
                } else if (JSON.parse(fs.readFileSync(manifest, 'utf8')).nodics?.kind === 'group') {
                    return name;
                }
            }
            if (directory === root) break;
            directory = path.dirname(directory);
        }
        return owner;
    },

    /**
     * Identify the artifact layer used by coverage filters.
     * @param {string} filePath Source path.
     * @param {string} coverageRootDir Selected coverage root.
     * @returns {string}
     */
    getLayer: function (filePath, coverageRootDir) {
        const parts = (this.pathParts || exportedService.pathParts).call(this, filePath, coverageRootDir);
        const srcIndex = parts.indexOf('src');
        if (srcIndex >= 0 && parts[srcIndex + 1]) {
            return parts[srcIndex + 1];
        }
        if (parts.includes('config')) {
            return 'config';
        }
        if (parts.includes('test')) {
            return 'test';
        }
        if (parts.includes('data')) {
            return 'data';
        }
        if (parts[parts.length - 1] === 'nodics.js') {
            return 'module';
        }
        return 'unknown';
    },

    /**
     * Recognize Framework core ownership for scope selection.
     * @param {string} moduleName Module identifier.
     * @returns {boolean}
     */
    isFrameworkCoreModule: function (moduleName) {
        return ['nConfig', 'nCommon', 'nDatabase', 'nRouter', 'nService', 'nPipeline'].includes(moduleName);
    },

    /**
     * Identify supported generated runtime source layers.
     * @param {string} filePath Source path.
     * @param {string} coverageRootDir Selected coverage root.
     * @returns {boolean}
     */
    isGeneratedRuntimeArtifact: function (filePath, coverageRootDir) {
        const parts = (this.pathParts || exportedService.pathParts).call(this, filePath, coverageRootDir);
        const genIndex = parts.indexOf('gen');
        if (genIndex < 0 || !parts.includes('src')) {
            return false;
        }
        const srcIndex = parts.indexOf('src');
        const layer = parts[srcIndex + 1];
        return ['service', 'facade', 'controller'].includes(layer) && parts[genIndex - 1] === layer;
    },

    /**
     * Apply the selected source, runtime or generated coverage scope.
     * @param {string} filePath Source path.
     * @param {Object} options Operation options.
     * @returns {boolean}
     */
    matchesScope: function (filePath, options) {
        const parts = (this.pathParts || exportedService.pathParts).call(this, filePath, options.rootDir);
        const layer = (this.getLayer || exportedService.getLayer).call(this, filePath, options.rootDir);
        const moduleName = (this.getModuleName || exportedService.getModuleName).call(
            this,
            filePath,
            options.rootDir,
            options.moduleFilter
        );

        if (options.moduleFilter.length > 0 && !options.moduleFilter.includes(moduleName)) {
            return false;
        }
        if (options.layerFilter.length > 0 && !options.layerFilter.includes(layer)) {
            return false;
        }

        if (options.scope === 'all') {
            return true;
        }
        if (options.scope === 'source') {
            return parts.includes('src') && sourceLayers.has(layer);
        }
        if (options.scope === 'runtime') {
            return parts.includes('src') && runtimeLayers.has(layer);
        }
        if (options.scope === 'contracts') {
            return (parts.includes('src') && contractLayers.has(layer)) || layer === 'config' || layer === 'module';
        }
        if (options.scope === 'framework-core') {
            return (
                (this.isFrameworkCoreModule || exportedService.isFrameworkCoreModule).call(this, moduleName) &&
                parts.includes('src') &&
                runtimeLayers.has(layer)
            );
        }
        if (options.scope === 'generated') {
            return (this.isGeneratedRuntimeArtifact || exportedService.isGeneratedRuntimeArtifact).call(
                this,
                filePath,
                options.rootDir
            );
        }
        throw new Error('Unknown documentation coverage scope: ' + options.scope);
    },

    /**
     * Checks the mandatory inline JSDoc for module-owned JavaScript, including scripts, tests and ECMAScript modules.
     * @param {string} content Authored module source to inspect without executing it.
     * @param {string} filePath Source path.
     * @returns {boolean} Whether the module header satisfies the file documentation standard.
     */
    hasModuleDocumentation: function (content, filePath) {
        const comments = [];
        let previous;
        let earlier;
        let qualifier;
        let exportStart = content.length;
        try {
            for (const token of acorn.tokenizer(content, { ecmaVersion: 'latest', onComment: comments })) {
                if (token.type.label === 'export' && previous?.type.label !== '.' && previous?.type.label !== '?.') {
                    exportStart = token.start;
                    break;
                }
                if (
                    earlier?.type.label === 'name' &&
                    earlier.value === 'module' &&
                    qualifier?.type.label !== '.' &&
                    qualifier?.type.label !== '?.' &&
                    previous?.type.label === '.' &&
                    token.type.label === 'name' &&
                    token.value === 'exports'
                ) {
                    exportStart = earlier.start;
                    break;
                }
                qualifier = earlier;
                earlier = previous;
                previous = token;
            }
        } catch {
            return false;
        }
        return comments.some(comment => {
            if (comment.type !== 'Block' || !comment.value.startsWith('*') || comment.end > exportStart) return false;
            const body = comment.value
                .split('\n')
                .map(line => line.trim().replace(/^\*+\s*/, ''))
                .join(' ');
            const fields = new Map();
            for (const match of body.matchAll(/(?:^|\s)@(\w+)\b([\s\S]*?)(?=\s+@\w+\b|$)/g)) {
                fields.set(match[1], match[2].trim());
            }
            return (
                ['module', 'description', 'owner', 'override'].every(field => fields.get(field)) &&
                (documentedLayers.has(fields.get('layer')) ||
                    (fields.get('layer') === 'template' &&
                        /^\/src\/(controller|facade|service)\/common\.js$/.test(fields.get('sourceTemplate') || '') &&
                        (!filePath || filePath.split(path.sep).join('/').endsWith(fields.get('sourceTemplate')))) ||
                    (fields.get('layer') === 'tooling' &&
                        /\/src\/service\/.+Service\.(?:[cm]?js)$/.test(
                            (filePath || fields.get('module')).split(path.sep).join('/')
                        )))
            );
        });
    },

    /**
     * Require generated documentation to identify its schema and source template.
     * @param {string} content Source text.
     * @returns {boolean}
     */
    hasGeneratedDocumentation: function (content) {
        const exportIndex = content.indexOf('module.exports');
        const header = exportIndex >= 0 ? content.slice(0, exportIndex) : content;
        return (
            header.includes('@generated') &&
            header.includes('@module generated/') &&
            header.includes('@sourceTemplate') &&
            header.includes('@schema') &&
            header.includes('@override')
        );
    },

    /**
     * Find CommonJS function members by syntax, including one-line objects and chained exports.
     * @param {string} content Source text.
     * @returns {Array} Member names and source offsets, in declaration order.
     * @throws {SyntaxError} The source is invalid in both script and module mode.
     */
    findExportedMethods: function (content) {
        if (!content.includes('module.exports') && !/\bmodule\s*\.\s*exports\b/.test(content)) return [];
        const options = { ecmaVersion: 'latest', allowReturnOutsideFunction: true };
        let program;
        try {
            program = acorn.parse(content, options);
        } catch {
            program = acorn.parse(content, { ...options, sourceType: 'module' });
        }
        const objects = new Map();
        const methods = [];
        for (const statement of program.body) {
            if (statement.type === 'VariableDeclaration') {
                for (const item of statement.declarations) objects.set(item.id.name, item.init);
            }
            const assignment = statement.expression;
            if (
                assignment?.type !== 'AssignmentExpression' ||
                assignment.left.object?.name !== 'module' ||
                assignment.left.property?.name !== 'exports'
            )
                continue;
            let value = assignment.right;
            while (value.type === 'AssignmentExpression') value = value.right;
            if (value.type === 'Identifier') value = objects.get(value.name);
            if (value?.type !== 'ObjectExpression') continue;
            for (const member of value.properties) {
                if (
                    member.kind !== 'init' ||
                    !['FunctionExpression', 'ArrowFunctionExpression'].includes(member.value.type)
                )
                    continue;
                methods.push({ name: member.key.name ?? member.key.value ?? '[computed]', index: member.start });
            }
        }
        // Retain coverage of named function properties inside registries and fixtures.
        // Visit syntax nodes only, so examples in strings and comments cannot count as methods.
        const seen = new Set(methods.map(member => member.index));
        const pending = [program];
        while (pending.length) {
            const node = pending.pop();
            if (node.type === 'Property' && node.kind === 'init' && !node.computed && !node.method &&
                node.value?.type === 'FunctionExpression' && !seen.has(node.start)) {
                methods.push({ name: node.key.name ?? node.key.value, index: node.start });
            }
            for (const child of Object.values(node)) {
                if (Array.isArray(child)) {
                    for (const item of child) if (item?.type) pending.push(item);
                } else if (child?.type) pending.push(child);
            }
        }
        return methods.sort((left, right) => left.index - right.index);
    },

    /**
     * Require adjacent method JSDoc and reject summaries that only repeat the member name.
     * @param {string} content Source text.
     * @param {number} methodIndex Offset of the member key.
     * @returns {boolean} True for an adjacent, meaningful documentation block.
     */
    hasMethodDocumentation: function (content, methodIndex) {
        const end = content.lastIndexOf('*/', methodIndex);
        if (end < 0 || content.slice(end + 2, methodIndex).trim()) return false;
        const start = content.lastIndexOf('/*', end);
        if (start < 0 || !content.startsWith('/**', start)) return false;
        const prose = content
            .slice(start + 3, end)
            .replace(/^\s*\*+\s?/gm, '')
            .trim()
            .split(/\s+@/)[0];
        return (
            Boolean(prose) &&
            !/^(?:Implements \S+ as an overrideable service operation|Handles .+ within the module-owned contract)\.?$/i.test(
                prose
            )
        );
    },

    /**
     * Render file paths relative to the selected coverage root.
     * @param {string} filePath Source path.
     * @param {string} coverageRootDir Selected coverage root.
     * @returns {string}
     */
    relative: function (filePath, coverageRootDir) {
        return path.relative(coverageRootDir || frameworkRootDir, filePath);
    },

    /**
     * Parse inclusion, filtering and failure options for source coverage.
     * @param {Array} args Command-line arguments.
     * @returns {Object}
     */
    createOptions: function (args) {
        args = args || [];
        const configuredHome = (this.readOption || exportedService.readOption).call(
            this,
            args,
            '--home',
            process.env.NODICS_HOME || ''
        );
        return {
            rootDir: configuredHome ? path.resolve(configuredHome) : process.cwd(),
            failOnMissing: args.includes('--fail'),
            includeTests: args.includes('--include-tests'),
            includeGenerated:
                args.includes('--include-generated') ||
                (this.readOption || exportedService.readOption).call(this, args, '--scope', 'all') === 'generated',
            scope: (this.readOption || exportedService.readOption).call(this, args, '--scope', 'all'),
            moduleFilter: (this.readCsvOption || exportedService.readCsvOption).call(this, args, '--module'),
            layerFilter: (this.readCsvOption || exportedService.readCsvOption).call(this, args, '--layer'),
            reportLimit: Number((this.readOption || exportedService.readOption).call(this, args, '--limit', '80')),
        };
    },

    /**
     * Inspect selected source files and accumulate missing file and member documentation.
     * @param {Object} options Operation options.
     * @returns {Object}
     */
    collectCoverage: function (options) {
        const files = [];
        (this.walk || exportedService.walk).call(
            this,
            options.rootDir,
            files,
            options.includeTests,
            options.includeGenerated,
            options.rootDir
        );

        const report = {
            scope: options.scope,
            moduleFilter: options.moduleFilter,
            layerFilter: options.layerFilter,
            filesChecked: 0,
            filesMissingModuleDocs: [],
            methodsChecked: 0,
            methodsMissingDocs: [],
        };

        files.forEach(filePath => {
            if (!(this.matchesScope || exportedService.matchesScope).call(this, filePath, options)) {
                return;
            }
            const content = fs.readFileSync(filePath, 'utf8');

            report.filesChecked += 1;
            if (options.scope === 'generated') {
                if (
                    !(this.hasGeneratedDocumentation || exportedService.hasGeneratedDocumentation).call(this, content)
                ) {
                    report.filesMissingModuleDocs.push(
                        (this.relative || exportedService.relative).call(this, filePath, options.rootDir)
                    );
                }
                return;
            }
            if (
                !(this.hasModuleDocumentation || exportedService.hasModuleDocumentation).call(this, content, filePath)
            ) {
                report.filesMissingModuleDocs.push(
                    (this.relative || exportedService.relative).call(this, filePath, options.rootDir)
                );
            }

            (this.findExportedMethods || exportedService.findExportedMethods).call(this, content).forEach(method => {
                report.methodsChecked += 1;
                if (
                    !(this.hasMethodDocumentation || exportedService.hasMethodDocumentation).call(
                        this,
                        content,
                        method.index
                    )
                ) {
                    report.methodsMissingDocs.push(
                        (this.relative || exportedService.relative).call(this, filePath, options.rootDir) +
                            '#' +
                            method.name
                    );
                }
            });
        });

        return report;
    },

    /**
     * Print coverage totals and a bounded list of omissions.
     * @param {Object} report Accumulated audit results.
     * @param {number} reportLimit Maximum findings to display.
     * @returns {void}
     */
    printReport: function (report, reportLimit) {
        console.log('Nodics documentation coverage');
        console.log('Scope                      : ' + report.scope);
        if (report.moduleFilter.length > 0) {
            console.log('Module filter              : ' + report.moduleFilter.join(', '));
        }
        if (report.layerFilter.length > 0) {
            console.log('Layer filter               : ' + report.layerFilter.join(', '));
        }
        console.log('Files checked              : ' + report.filesChecked);
        console.log('Undocumented files         : ' + report.filesMissingModuleDocs.length);
        console.log('Exported methods checked   : ' + report.methodsChecked);
        console.log('Methods without JSDoc      : ' + report.methodsMissingDocs.length);

        if (report.filesMissingModuleDocs.length > 0) {
            console.log('\nUndocumented files:');
            report.filesMissingModuleDocs.slice(0, reportLimit).forEach(item => console.log('  - ' + item));
            if (report.filesMissingModuleDocs.length > reportLimit) {
                console.log('  ... ' + (report.filesMissingModuleDocs.length - reportLimit) + ' more');
            }
        }

        if (report.methodsMissingDocs.length > 0) {
            console.log('\nExported methods without JSDoc:');
            report.methodsMissingDocs.slice(0, reportLimit).forEach(item => console.log('  - ' + item));
            if (report.methodsMissingDocs.length > reportLimit) {
                console.log('  ... ' + (report.methodsMissingDocs.length - reportLimit) + ' more');
            }
        }
    },

    /**
     * Detect uncovered files or exported methods in a report.
     * @param {Object} report Accumulated audit results.
     * @returns {boolean}
     */
    hasMissingDocumentation: function (report) {
        return report.filesMissingModuleDocs.length > 0 || report.methodsMissingDocs.length > 0;
    },

    /**
     * Run the selected documentation check and signal failure when requested.
     * @param {Array} args Command-line arguments.
     * @returns {void} Completion is reported by the command runner.
     */
    runCli: function (args) {
        const options = (this.createOptions || exportedService.createOptions).call(this, args);
        const report = (this.collectCoverage || exportedService.collectCoverage).call(this, options);
        (this.printReport || exportedService.printReport).call(this, report, options.reportLimit);
        if (
            options.failOnMissing &&
            (this.hasMissingDocumentation || exportedService.hasMissingDocumentation).call(this, report)
        ) {
            process.exitCode = 1;
        }
    },
};

if (require.main === module) {
    exportedService.runCli(process.argv.slice(2));
}
