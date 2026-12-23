/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const fs = require('fs');
const documentation = require('../quality/defaultDocumentationCoverageQualityService');
const path = require('path');
const { isUnlinkedOwnedPath } = require('../../../../nConfig/src/utils/utils');

/**
 * @module nTooling/service/context/defaultGenerateModuleLlmContextService
 * @description Generates deterministic, module-owned source, schema, test, documentation-status, and fingerprint context for every discovered Nodics package.
 * @layer service
 * @owner nTooling
 * @override Projects may replace the `llm:generate` command explicitly; generated context must remain factual, tool-neutral, and reproducible.
 */

const {
    bootstrapSchemaGlobals,
    collectFiles,
    collectModuleOwnedFiles,
    createFilesFingerprint,
    ensureDirectory,
    getModuleKind,
    getModuleRuntime,
    getModuleRuntimeSummary,
    getRelativeIfExists,
    isNSetupModule,
    listFeatureFolders,
    loadLocalSchemas,
    rootPath,
    scanModules,
} = require('./defaultModuleLlmContextUtilsService');

let exportedService;
module.exports = exportedService = {
    /**
     * Render the supplied values as a list or the configured empty message.
     * @param {*} items Entries to display.
     * @param {string} emptyText Text for an empty list.
     * @returns {string}
     */
    formatList: function (items, emptyText) {
        if (!items || items.length === 0) {
            return '- ' + emptyText;
        }
        return items.map(item => '- `' + (typeof item === 'object' ? JSON.stringify(item) : item) + '`').join('\n');
    },

    /**
     * Format an inventory value for readable module context.
     * @param {*} value Inventory cell content.
     * @returns {string}
     */
    formatValue: function (value) {
        if (value === undefined || value === null || value === '') {
            return 'not defined';
        }
        if (Array.isArray(value)) {
            return value.length ? value.join(', ') : 'none';
        }
        return String(value);
    },

    /**
     * Partition owned artifacts by purpose for context generation.
     * @param {Object} module Current owner metadata and directory.
     * @returns {Object}
     */
    collectModuleFiles: function (module) {
        const ownedFiles = collectModuleOwnedFiles(module.path);
        return {
            sourceFiles: collectFiles(path.join(module.path, 'src'), filePath => filePath.endsWith('.js')),
            testFiles: ownedFiles.filter(
                filePath => filePath.startsWith(module.relativePath + '/test/') && /\.(?:cjs|mjs|js)$/.test(filePath)
            ),
            dataFiles: collectFiles(path.join(module.path, 'data'), () => true),
            ownedFiles: ownedFiles,
            sourceFingerprint: createFilesFingerprint(ownedFiles),
        };
    },

    /**
     * Classify an inventory entry by its module-relative directory.
     * @param {Object} module Current owner metadata and directory.
     * @param {string} relativeFile Relative source path.
     * @returns {string}
     */
    getFileArea: function (module, relativeFile) {
        const moduleRelativePath = relativeFile.slice(module.relativePath.length + 1);
        if (moduleRelativePath === 'nodics.js') {
            return 'module';
        }
        if (moduleRelativePath === 'package.json' || /^readme\.md$/i.test(moduleRelativePath)) {
            return 'metadata';
        }
        return moduleRelativePath.split('/')[0] || 'root';
    },

    /**
     * Determine whether the owned source requires inline documentation.
     * @param {Object} module Current owner metadata and directory.
     * @param {string} relativeFile Relative source path.
     * @returns {boolean}
     */
    isDocumentationRequired: function (module, relativeFile) {
        return relativeFile.endsWith('.js');
    },

    /**
     * Extract the documented purpose from the file header.
     * @param {string} content Source text.
     * @returns {string}
     */
    extractDescription: function (content) {
        const match = content.match(/@description\s+([^@]*?)(?=\n\s*\*\s*@|\*\/)/);
        if (!match) {
            return '';
        }
        return match[1]
            .split('\n')
            .map(line => line.replace(/^\s*\*?\s?/, '').trim())
            .filter(Boolean)
            .join(' ');
    },

    /**
     * Reuse the documentation gate’s CommonJS member discovery for generated context.
     * @param {string} content Source text.
     * @returns {Array}
     */
    findExportedMethods: function (content) {
        return documentation.findExportedMethods(content);
    },

    /**
     * Apply the shared method documentation rule at the member offset.
     * @param {string} content Source text.
     * @param {number} methodIndex Offset of the member key.
     * @returns {boolean}
     */
    hasMethodDocumentation: function (content, methodIndex) {
        return documentation.hasMethodDocumentation(content, methodIndex);
    },

    /**
     * Inspect one file for purpose and exported method documentation.
     * @param {Object} module Current owner metadata and directory.
     * @param {string} relativeFile Relative source path.
     * @returns {Object}
     */
    analyzeOwnedFile: function (module, relativeFile) {
        const required = (this.isDocumentationRequired || exportedService.isDocumentationRequired).call(
            this,
            module,
            relativeFile
        );
        const absolutePath = path.join(rootPath, relativeFile);
        if (!required) {
            return {
                path: relativeFile,
                area: (this.getFileArea || exportedService.getFileArea).call(this, module, relativeFile),
                documentationStatus: 'inventory-only',
                purpose: 'Tracked as module-owned context; source JSDoc is not required for this file type.',
                documentationIssues: [],
                exportedMethods: 0,
                documentedMethods: 0,
            };
        }

        const content = fs.readFileSync(absolutePath, 'utf8');
        const exportIndex = content.indexOf('module.exports');
        const header = exportIndex >= 0 ? content.slice(0, exportIndex) : content;
        const fileDocumentation =
            (header.match(/\/\*\*[\s\S]*?\*\//g) || []).find(
                block => block.includes('@module') || block.includes('@description')
            ) || '';
        const requiredTags = ['@module', '@description', '@layer', '@owner', '@override'];
        const documentationIssues = requiredTags
            .filter(tag => !fileDocumentation.includes(tag))
            .map(tag => 'add ' + tag);
        const methods = (this.findExportedMethods || exportedService.findExportedMethods).call(this, content);
        const documentedMethods = methods.filter(method =>
            (this.hasMethodDocumentation || exportedService.hasMethodDocumentation).call(this, content, method.index)
        ).length;
        if (documentedMethods < methods.length) {
            documentationIssues.push('add JSDoc for ' + (methods.length - documentedMethods) + ' exported method(s)');
        }
        let documentationStatus = 'undocumented';
        if (documentationIssues.length === 0) {
            documentationStatus = 'documented';
        } else if (fileDocumentation || documentedMethods > 0) {
            documentationStatus = 'partially-documented';
        }

        return {
            path: relativeFile,
            area: (this.getFileArea || exportedService.getFileArea).call(this, module, relativeFile),
            documentationStatus: documentationStatus,
            purpose:
                (this.extractDescription || exportedService.extractDescription).call(this, header) ||
                'Purpose is not documented; inspect the implementation and add a platform-level `@description`.',
            documentationIssues: documentationIssues,
            exportedMethods: methods.length,
            documentedMethods: documentedMethods,
        };
    },

    /**
     * Build documentation evidence for the supplied owner inventory.
     * @param {Object} module Current owner metadata and directory.
     * @param {Object} files Collected source paths.
     * @returns {Array}
     */
    analyzeOwnedFiles: function (module, files) {
        return files.ownedFiles.map(relativeFile =>
            (this.analyzeOwnedFile || exportedService.analyzeOwnedFile).call(this, module, relativeFile)
        );
    },

    /**
     * Count files by documentation status.
     * @param {*} fileInventory Per-file documentation results.
     * @returns {Object}
     */
    summarizeFileDocumentation: function (fileInventory) {
        return fileInventory.reduce(
            (summary, file) => {
                summary[file.documentationStatus] = (summary[file.documentationStatus] || 0) + 1;
                return summary;
            },
            {
                documented: 0,
                'partially-documented': 0,
                undocumented: 0,
                'inventory-only': 0,
            }
        );
    },

    /**
     * Escape table delimiters and line breaks in an inventory cell.
     * @param {*} value Inventory cell content.
     * @returns {string}
     */
    escapeTableValue: function (value) {
        return String(value || '')
            .replace(/\|/g, '\\|')
            .replace(/\r?\n/g, ' ');
    },

    /**
     * Summarize model fields for a module schema listing.
     * @param {Object} schemaObject Model definition.
     * @returns {Object}
     */
    summarizeSchema: function (schemaObject) {
        let definition = schemaObject.definition || {};
        return {
            super: schemaObject.super || '',
            model: !!schemaObject.model,
            serviceEnabled: !!(schemaObject.service && schemaObject.service.enabled),
            routerEnabled: !!(schemaObject.router && schemaObject.router.enabled),
            cacheEnabled: !!(schemaObject.cache && schemaObject.cache.enabled),
            searchEnabled: !!(schemaObject.search && schemaObject.search.enabled),
            eventEnabled: !!(schemaObject.event && schemaObject.event.enabled),
            tenants: schemaObject.tenants || [],
            properties: Object.keys(definition)
                .sort()
                .map(propertyName => {
                    let property = definition[propertyName] || {};
                    return {
                        name: propertyName,
                        type: property.type || 'object',
                        required: !!property.required,
                        description: property.description || '',
                    };
                }),
        };
    },

    /**
     * Render module roles and extension guidance from discovered sources.
     * @param {Object} module Current owner metadata and directory.
     * @param {Object} files Collected source paths.
     * @param {*} schemaGroups Discovered schema groups.
     * @param {*} fileInventory Per-file documentation results.
     * @returns {string}
     */
    createModuleContext: function (module, files, schemaGroups, fileInventory) {
        let featureFolders = listFeatureFolders(module.path);
        let documentation = (this.summarizeFileDocumentation || exportedService.summarizeFileDocumentation).call(
            this,
            fileInventory
        );
        let nodicsMetadata = module.packageJson.nodics || {};
        let schemaCount = Object.keys(schemaGroups).reduce((count, moduleName) => {
            return count + Object.keys(schemaGroups[moduleName] || {}).length;
        }, 0);

        return (
            [
                '# ' + module.name + ' Module Context',
                '',
                '> Generated by the nTooling `llm:generate` command. Do not edit this file directly.',
                '',
                '## Identity',
                '',
                '| Field | Value |',
                '| --- | --- |',
                '| Module | `' + module.name + '` |',
                '| Path | `' + module.relativePath + '` |',
                '| Kind | `' + getModuleKind(module) + '` |',
                '| Runtime | `' + getModuleRuntimeSummary(module) + '` |',
                '| Index | `' + (this.formatValue || exportedService.formatValue).call(this, module.index) + '` |',
                '| Version | `' +
                    (this.formatValue || exportedService.formatValue).call(this, module.packageJson.version) +
                    '` |',
                '| Description | ' +
                    (this.formatValue || exportedService.formatValue).call(this, module.description) +
                    ' |',
                '',
                '## Module-Owned Folders',
                '',
                (this.formatList || exportedService.formatList).call(
                    this,
                    featureFolders,
                    'No standard module feature folders were found.'
                ),
                '',
                '## Source Summary',
                '',
                '| Area | Count |',
                '| --- | ---: |',
                '| Source files | ' + files.sourceFiles.length + ' |',
                '| Test files | ' + files.testFiles.length + ' |',
                '| Data files | ' + files.dataFiles.length + ' |',
                '| All module-owned files | ' + files.ownedFiles.length + ' |',
                '| Local schema definitions | ' + schemaCount + ' |',
                '',
                '## Ownership And Dependencies',
                '',
                '**Owned extension areas**',
                '',
                (this.formatList || exportedService.formatList).call(
                    this,
                    nodicsMetadata.owns || [],
                    'No owned extension areas are declared in `package.json.nodics.owns`.'
                ),
                '',
                '**Required modules**',
                '',
                (this.formatList || exportedService.formatList).call(
                    this,
                    module.packageJson.requiredModules || [],
                    'No required modules are declared.'
                ),
                '',
                '**Extended modules**',
                '',
                (this.formatList || exportedService.formatList).call(
                    this,
                    nodicsMetadata.extends || [],
                    'No module extensions are declared.'
                ),
                '',
                '**Contained modules**',
                '',
                (this.formatList || exportedService.formatList).call(
                    this,
                    module.children || [],
                    'No child modules were discovered beneath this package.'
                ),
                '',
                '## Documentation Status',
                '',
                '| Status | Files |',
                '| --- | ---: |',
                '| Documented | ' + documentation.documented + ' |',
                '| Partially documented | ' + documentation['partially-documented'] + ' |',
                '| Undocumented | ' + documentation.undocumented + ' |',
                '| Inventory only | ' + documentation['inventory-only'] + ' |',
                '',
                '## Important Files',
                '',
                (this.formatList || exportedService.formatList).call(
                    this,
                    [
                        getRelativeIfExists(module.path, 'AGENTS.md'),
                        getRelativeIfExists(module.path, 'nodics.js'),
                        getRelativeIfExists(module.path, 'package.json'),
                        getRelativeIfExists(module.path, 'README.md'),
                        getRelativeIfExists(module.path, 'config/properties.js'),
                        getRelativeIfExists(module.path, 'config/prescripts.js'),
                        getRelativeIfExists(module.path, 'config/postscripts.js'),
                        getRelativeIfExists(module.path, 'src/schemas/schemas.js'),
                        getRelativeIfExists(module.path, 'src/router/routers.js'),
                    ].filter(Boolean),
                    'No standard important files were found.'
                ),
                '',
                ...exportedService.createFileInventoryLines(fileInventory),
                '## Extension Contract',
                '',
                '- Treat this module as a replaceable layer in the Nodics hierarchy.',
                '- Later project/environment/server/node modules may override schemas, routers, services, facades, controllers, pipelines, interceptors, data, tests, and configuration.',
                '- Preserve source definitions as the contract. Generated artifacts must be recreated by build and cleaned by clean.',
                '- Add human-authored LLM notes only for intent, boundaries, examples, and decisions that cannot be derived from source.',
                '- Use the file inventory above to find documented, partially documented, and undocumented source contracts; an inventory entry is not proof that documentation is complete.',
            ].join('\n') + '\n'
        );
    },

    /**
     * Render the per-file context table with purpose and documentation status.
     * @param {*} fileInventory Per-file documentation results.
     * @returns {Array}
     */
    createFileInventoryLines: function (fileInventory) {
        const lines = [
            '## File Inventory',
            '',
            'This inventory covers every module-owned file included in the context fingerprint. Documentation status is factual: generated inventory never invents business intent for undocumented code.',
            '',
            '| File | Area | Status | Methods | Purpose | Gaps |',
            '| --- | --- | --- | ---: | --- | --- |',
        ];

        fileInventory.forEach(file => {
            lines.push(
                '| `' +
                    file.path +
                    '` | `' +
                    file.area +
                    '` | `' +
                    file.documentationStatus +
                    '` | ' +
                    file.documentedMethods +
                    '/' +
                    file.exportedMethods +
                    ' | ' +
                    (this.escapeTableValue || exportedService.escapeTableValue).call(this, file.purpose) +
                    ' | ' +
                    (this.escapeTableValue || exportedService.escapeTableValue).call(
                        this,
                        file.documentationIssues.join('; ')
                    ) +
                    ' |'
            );
        });
        lines.push('');
        return lines;
    },

    /**
     * Describe the local schemas or report their load failure.
     * @param {Object} module Current owner metadata and directory.
     * @param {*} schemaGroups Discovered schema groups.
     * @param {*} loadError Optional schema loading failure.
     * @returns {string}
     */
    createSchemasContext: function (module, schemaGroups, loadError) {
        let lines = [
            '# ' + module.name + ' Schema Context',
            '',
            '> Generated by the nTooling `llm:generate` command. Do not edit this file directly.',
            '',
        ];

        if (loadError) {
            lines.push('Schema definitions could not be loaded from `src/schemas/schemas.js`.');
            lines.push('');
            lines.push('Error: `' + loadError.replace(/`/g, "'") + '`');
            lines.push('');
            lines.push(
                'The module may still be valid if schemas require runtime globals that are only available during a full Nodics startup.'
            );
            return lines.join('\n') + '\n';
        }

        let moduleNames = Object.keys(schemaGroups || {}).sort();
        if (moduleNames.length === 0) {
            lines.push('No local schema definitions were found for this module.');
            return lines.join('\n') + '\n';
        }

        moduleNames.forEach(moduleName => {
            lines.push('## `' + moduleName + '` Schemas');
            lines.push('');
            lines.push('| Schema | Super | Model | Service | Router | Cache | Search | Event | Tenants | Properties |');
            lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- | ---: |');
            Object.keys(schemaGroups[moduleName] || {})
                .sort()
                .forEach(schemaName => {
                    let summary = (this.summarizeSchema || exportedService.summarizeSchema).call(
                        this,
                        schemaGroups[moduleName][schemaName] || {}
                    );
                    lines.push(
                        '| ' +
                            [
                                '`' + schemaName + '`',
                                summary.super ? '`' + summary.super + '`' : '',
                                summary.model ? 'yes' : 'no',
                                summary.serviceEnabled ? 'yes' : 'no',
                                summary.routerEnabled ? 'yes' : 'no',
                                summary.cacheEnabled ? 'yes' : 'no',
                                summary.searchEnabled ? 'yes' : 'no',
                                summary.eventEnabled ? 'yes' : 'no',
                                summary.tenants.length
                                    ? summary.tenants.map(tenant => '`' + tenant + '`').join(', ')
                                    : '',
                                String(summary.properties.length),
                            ].join(' | ') +
                            ' |'
                    );
                });
            lines.push('');

            Object.keys(schemaGroups[moduleName] || {})
                .sort()
                .forEach(schemaName => {
                    let summary = (this.summarizeSchema || exportedService.summarizeSchema).call(
                        this,
                        schemaGroups[moduleName][schemaName] || {}
                    );
                    lines.push('### `' + moduleName + '.' + schemaName + '`');
                    lines.push('');
                    if (summary.properties.length === 0) {
                        lines.push('- No direct properties defined.');
                    } else {
                        summary.properties.forEach(property => {
                            lines.push(
                                '- `' +
                                    property.name +
                                    '` `' +
                                    property.type +
                                    '`' +
                                    (property.required ? ' required' : ' optional') +
                                    (property.description ? ': ' + property.description : '')
                            );
                        });
                    }
                    lines.push('');
                });
        });

        return lines.join('\n');
    },

    /**
     * Render the module’s test inventory for maintainers.
     * @param {Object} module Current owner metadata and directory.
     * @param {Object} files Collected source paths.
     * @returns {string}
     */
    createTestsContext: function (module, files) {
        return (
            [
                '# ' + module.name + ' Test Context',
                '',
                '> Generated by the nTooling `llm:generate` command. Do not edit this file directly.',
                '',
                '## Authored Test Sources and Fixtures',
                '',
                (this.formatList || exportedService.formatList).call(
                    this,
                    files.testFiles,
                    'No JavaScript test sources or fixtures were found in this module.'
                ),
                '',
                '## Generated Tests',
                '',
                'The selected server build generates tests under its own `test/gen/<type>/<owning-module>/`. Run the schema, API or scenario suite against that output.',
                '',
                '## Testing Rules',
                '',
                '- Keep module-specific tests inside the owning module.',
                '- Project modules may add or override tests in a later layer when behavior intentionally differs.',
                '- Basic tests should avoid external dependency availability unless the active module explicitly owns that dependency.',
            ].join('\n') + '\n'
        );
    },

    /**
     * Serialize the inventory fingerprint and schema loading evidence.
     * @param {Object} module Current owner metadata and directory.
     * @param {Object} files Collected source paths.
     * @param {*} schemaGroups Discovered schema groups.
     * @param {*} loadError Optional schema loading failure.
     * @param {*} fileInventory Per-file documentation results.
     * @returns {string}
     */
    createManifest: function (module, files, schemaGroups, loadError, fileInventory) {
        const documentation = (this.summarizeFileDocumentation || exportedService.summarizeFileDocumentation).call(
            this,
            fileInventory
        );
        return (
            JSON.stringify(
                {
                    contextVersion: 3,
                    moduleName: module.name,
                    path: module.relativePath,
                    kind: getModuleKind(module),
                    runtime: getModuleRuntime(module),
                    package: {
                        index: module.index || null,
                        version: module.packageJson.version || null,
                        description: module.description || null,
                    },
                    sourceFiles: files.sourceFiles.length,
                    testFiles: files.testFiles.length,
                    dataFiles: files.dataFiles.length,
                    ownedFiles: files.ownedFiles.length,
                    sourceFingerprint: files.sourceFingerprint,
                    documentation: documentation,
                    schemaGroups: Object.keys(schemaGroups || {})
                        .sort()
                        .reduce((result, moduleName) => {
                            result[moduleName] = Object.keys(schemaGroups[moduleName] || {}).sort();
                            return result;
                        }, {}),
                    schemaLoadError: loadError || null,
                    generatedBy: 'npm run llm:generate',
                },
                null,
                2
            ) + '\n'
        );
    },

    /**
     * Write the discovered module’s generated context artifacts.
     * @param {Object} module Current owner metadata and directory.
     * @returns {void}
     * @throws {Error} Generated context must remain under its original module directory.
     */
    writeModuleContext: function (module) {
        let llmDirectory = path.join(module.path, 'llm');
        let generatedDirectory = path.join(llmDirectory, 'generated');
        for (const name of ['files.md', 'module-context.md', 'schemas.md', 'tests.md', 'manifest.json']) {
            if (!isUnlinkedOwnedPath(module.path, path.join(generatedDirectory, name)))
                throw new Error('Generated context must remain under its original module directory');
        }
        ensureDirectory(generatedDirectory);

        let schemaResult = loadLocalSchemas(module.path);
        let files = (this.collectModuleFiles || exportedService.collectModuleFiles).call(this, module);
        let fileInventory = (this.analyzeOwnedFiles || exportedService.analyzeOwnedFiles).call(this, module, files);
        let legacyFilesContextPath = path.join(generatedDirectory, 'files.md');
        if (fs.existsSync(legacyFilesContextPath)) {
            fs.unlinkSync(legacyFilesContextPath);
        }
        fs.writeFileSync(
            path.join(generatedDirectory, 'module-context.md'),
            (this.createModuleContext || exportedService.createModuleContext).call(
                this,
                module,
                files,
                schemaResult.schemas,
                fileInventory
            ),
            'utf8'
        );
        fs.writeFileSync(
            path.join(generatedDirectory, 'schemas.md'),
            (this.createSchemasContext || exportedService.createSchemasContext).call(
                this,
                module,
                schemaResult.schemas,
                schemaResult.error
            ),
            'utf8'
        );
        fs.writeFileSync(
            path.join(generatedDirectory, 'tests.md'),
            (this.createTestsContext || exportedService.createTestsContext).call(this, module, files),
            'utf8'
        );
        fs.writeFileSync(
            path.join(generatedDirectory, 'manifest.json'),
            (this.createManifest || exportedService.createManifest).call(
                this,
                module,
                files,
                schemaResult.schemas,
                schemaResult.error,
                fileInventory
            ),
            'utf8'
        );
    },

    /**
     * Regenerate context for all selected module packages.
     * @returns {void} Completion is reported by the command runner.
     */
    run: function () {
        let modules = scanModules();
        const originalEnums = Object.getOwnPropertyDescriptor(global, 'ENUMS');
        try {
            global.ENUMS = {};
            bootstrapSchemaGlobals(modules);
            const contextModules = modules.filter(module => !isNSetupModule(module));
            contextModules.forEach(exportedService.writeModuleContext);
            console.log('Generated module LLM context for ' + contextModules.length + ' modules');
        } finally {
            if (originalEnums) Object.defineProperty(global, 'ENUMS', originalEnums);
            else delete global.ENUMS;
        }
    },
};

if (require.main === module) {
    exportedService.run();
}
