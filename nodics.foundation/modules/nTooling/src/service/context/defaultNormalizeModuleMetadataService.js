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
 * @module nTooling/service/context/defaultNormalizeModuleMetadataService
 * @description Normalizes canonical package kind, runtime activation, loader eligibility, ownership, and topology descriptions across a target Nodics project.
 * @layer service
 * @owner nTooling
 * @override Projects may extend recognized package conventions through an explicit tooling command replacement rather than post-processing generated metadata.
 */

const {
    rootPath,
    listFeatureFolders,
    collectModuleOwnedFiles,
    scanModules,
} = require('./defaultModuleLlmContextUtilsService');

const generatedFolderToOwnership = {
    config: 'configuration',
    data: 'data',
    'src/schemas': 'schema',
    'src/router': 'router',
    'src/controller': 'controller',
    'src/facade': 'facade',
    'src/service': 'service',
    'src/pipelines': 'pipeline',
    'src/interceptors': 'interceptor',
    'src/event': 'event',
    'src/search': 'search',
    'src/service/tooling': 'tooling',
    'src/utils': 'utility',
    test: 'test',
};

const preservedExplicitOwnership = new Set(['assets', 'composition', 'schemaContribution', 'documentation']);

const nonRuntimeKinds = new Set(['framework', 'setup', 'tooling']);

let exportedService;
module.exports = exportedService = {
    /**
     * Detects the existing JSON indentation so metadata normalization preserves file style.
     * @param {*} source Original source text.
     * @returns {number}
     */
    detectJsonIndent: function (source) {
        const match = source.match(/\n( +)"/);
        return match ? match[1].length : 2;
    },

    /**
     * Writes package metadata only when normalization materially changes the file.
     * @param {*} packagePath Package manifest path.
     * @param {Object} packageJson Package manifest.
     * @param {*} source Original source text.
     * @returns {void}
     */
    writePackageJsonIfChanged: function (packagePath, packageJson, source) {
        const formatted =
            JSON.stringify(
                packageJson,
                null,
                (this.detectJsonIndent || exportedService.detectJsonIndent).call(this, source)
            ) + '\n';
        if (formatted !== source) {
            fs.writeFileSync(packagePath, formatted, 'utf8');
        }
    },

    /**
     * Identifies project grouping folders that must never become runtime-loadable modules.
     * @param {Object} module Current owner metadata and directory.
     * @returns {boolean}
     */
    isStructuralGroup: function (module) {
        return module.relativePath === 'modules' || module.relativePath === 'envs';
    },

    /**
     * Detect child modules when classifying a package.
     * @param {Object} module Current owner metadata and directory.
     * @returns {boolean}
     */
    hasChildren: function (module) {
        let entries = fs.readdirSync(module.path, { withFileTypes: true });
        return entries.some(entry => {
            if (!entry.isDirectory()) {
                return false;
            }
            let childPath = path.join(module.path, entry.name);
            return (
                fs.existsSync(path.join(childPath, 'package.json')) && fs.existsSync(path.join(childPath, 'nodics.js'))
            );
        });
    },

    /**
     * Infer the module role from its topology and owned features.
     * @param {Object} module Current owner metadata and directory.
     * @returns {string}
     */
    inferKind: function (module) {
        let relativePath = module.relativePath;
        let type = module.packageJson.type;
        let nodics = module.packageJson.nodics || {};

        if (nodics.kind) {
            return nodics.kind;
        }
        if (relativePath === '.') {
            return 'application';
        }
        if (relativePath === 'modules/nSetup' || type === 'setup') {
            return 'setup';
        }
        if (relativePath === 'nodics.foundation/modules/nTooling') {
            return 'tooling';
        }
        if (relativePath.includes('/templates/')) {
            return 'template';
        }
        let pathParts = relativePath.split('/');
        let envGroupIndex = pathParts.findIndex(part => /Envs$/.test(part));
        if (envGroupIndex >= 0) {
            let hierarchyDepth = pathParts.length - envGroupIndex - 1;
            return ['group', 'group', 'server'][hierarchyDepth] || 'node';
        }
        if (relativePath.endsWith('Modules')) {
            return 'group';
        }
        if (pathParts.length === 1 && (this.hasChildren || exportedService.hasChildren).call(this, module)) {
            return 'application';
        }
        if (
            type === 'group' ||
            ((this.hasChildren || exportedService.hasChildren).call(this, module) &&
                !['router', 'publish', 'web'].includes(type))
        ) {
            return 'group';
        }
        if (type === 'publish') {
            return 'publish';
        }
        if (type === 'web') {
            return 'web';
        }
        return 'capability';
    },

    /**
     * Map owned runtime surfaces into activation metadata.
     * @param {Object} packageJson Package manifest.
     * @param {string} kind Module role.
     * @returns {Object}
     */
    inferRuntime: function (packageJson, kind) {
        const runtime = { ...packageJson.nodics?.runtime };
        for (const field of ['router', 'publish', 'web']) {
            if (runtime[field] === false) delete runtime[field];
        }
        return runtime;
    },

    /**
     * Choose a meaningful package description for the inferred role.
     * @param {Object} module Current owner metadata and directory.
     * @param {string} kind Module role.
     * @returns {string}
     */
    inferDescription: function (module, kind) {
        if (module.packageJson.description) {
            return module.packageJson.description;
        }
        const displayName = module.packageJson?.nodics?.displayName || module.packageJson.name;
        if (module.relativePath === 'envs') {
            return 'Environment composition boundary for this Nodics project.';
        }
        if (module.relativePath.startsWith('envs/')) {
            return displayName + ' runtime composition and configuration boundary for this Nodics project.';
        }
        return displayName + ' ' + kind + ' module for this Nodics project.';
    },

    /**
     * Derive the package ownership list from its actual sources.
     * @param {Object} module Current owner metadata and directory.
     * @param {string} kind Module role.
     * @returns {Array}
     */
    inferOwns: function (module, kind) {
        if (kind === 'framework') {
            return Array.isArray(module.packageJson?.nodics?.owns) && module.packageJson.nodics.owns.length
                ? module.packageJson.nodics.owns
                : ['repository', 'workspace-governance', 'release'];
        }
        if (kind === 'setup') {
            return ['llm'];
        }
        if (kind === 'tooling') {
            const owns = ['tooling', 'quality', 'configuration', 'service', 'test', 'llm'];
            if (fs.existsSync(path.join(module.path, 'data', 'manifest.json'))) owns.push('data');
            return owns;
        }
        const declared = module.packageJson?.nodics?.owns;
        const structuralGroup = (this.isStructuralGroup || exportedService.isStructuralGroup).call(this, module);
        let owns = listFeatureFolders(module.path)
            .filter(folder => folder !== 'config' || !structuralGroup)
            .filter(folder => (folder !== 'test' && !folder.startsWith('src/')) ||
                collectModuleOwnedFiles(path.join(module.path, folder)).length > 0)
            // Existing schema ownership selects a physical tenant namespace in nConfig.
            .filter(folder => folder !== 'src/schemas' || !Array.isArray(declared) || declared.includes('schema'))
            .map(folder => generatedFolderToOwnership[folder])
            .filter(Boolean);
        if (fs.existsSync(path.join(module.path, 'docs'))) {
            owns.push('documentation');
        }
        (Array.isArray(module.packageJson?.nodics?.owns) ? module.packageJson.nodics.owns : [])
            .filter(ownership => preservedExplicitOwnership.has(ownership))
            .forEach(ownership => owns.push(ownership));
        if (
            (kind === 'group' || (this.hasChildren || exportedService.hasChildren).call(this, module)) &&
            !owns.includes('composition')
        ) {
            owns.unshift('composition');
        }
        if (!owns.includes('llm')) {
            owns.push('llm');
        }
        return Array.from(new Set(owns));
    },

    /**
     * Normalize package metadata and write only when changed.
     * @param {Object} module Current owner metadata and directory.
     * @returns {void}
     */
    normalizeModule: function (module) {
        let packagePath = path.join(module.path, 'package.json');
        let source = fs.readFileSync(packagePath, 'utf8');
        let packageJson = JSON.parse(source);
        let kind = (this.inferKind || exportedService.inferKind).call(this, module);
        packageJson.description = (this.inferDescription || exportedService.inferDescription).call(
            this,
            {
                path: module.path,
                relativePath: module.relativePath,
                packageJson: packageJson,
            },
            kind
        );
        const runtimeLoadable =
            !nonRuntimeKinds.has(kind) &&
            !(this.isStructuralGroup || exportedService.isStructuralGroup).call(this, module);
        packageJson.nodics = Object.assign({}, packageJson.nodics || {}, {
            kind: kind,
            runtime: (this.inferRuntime || exportedService.inferRuntime).call(this, packageJson, kind),
            runtimeModule:
                runtimeLoadable && packageJson.runtimeModule !== false && packageJson.nodics?.runtimeModule !== false &&
                packageJson.nodics?.loadableByNodicsModuleLoader !== false,
            owns: (this.inferOwns || exportedService.inferOwns).call(this, module, kind),
        });
        if (path.resolve(module.path) !== path.resolve(rootPath)) {
            for (const field of ['dependencies', 'devDependencies']) {
                const packages = packageJson[field];
                // Leave nonempty declarations visible to the structure check. Moving them needs an owner review.
                if (
                    packages &&
                    typeof packages === 'object' &&
                    !Array.isArray(packages) &&
                    !Object.keys(packages).length
                ) {
                    delete packageJson[field];
                }
            }
        }
        delete packageJson.nodics.moduleType;
        delete packageJson.runtimeModule;
        delete packageJson.nodics.loadableByNodicsModuleLoader;
        if (!Object.keys(packageJson.nodics.runtime).length) delete packageJson.nodics.runtime;
        if (packageJson.scripts && !Object.keys(packageJson.scripts).length) delete packageJson.scripts;
        const functional = packageJson.nodics.functionalModule;
        if (functional?.identity === packageJson.name) delete functional.identity;
        if (functional?.type === 'STANDARD') delete functional.type;
        if (!['commonjs', 'module'].includes(packageJson.type)) delete packageJson.type;
        delete packageJson.nodics.description;
        (this.writePackageJsonIfChanged || exportedService.writePackageJsonIfChanged).call(
            this,
            packagePath,
            packageJson,
            source
        );
    },

    /**
     * Normalize discovered module packages and the workspace root.
     * @returns {void} Completion is reported by the command runner.
     */
    run: function () {
        let rootPackage = JSON.parse(fs.readFileSync(path.join(rootPath, 'package.json'), 'utf8'));
        let modules = [
            {
                name: rootPackage.name,
                index: rootPackage.index,
                path: rootPath,
                relativePath: '.',
                packageJson: rootPackage,
            },
        ].concat(scanModules());
        modules.forEach(exportedService.normalizeModule);
        console.log('Normalized Nodics metadata for ' + modules.length + ' packages');
    },
};

if (require.main === module) {
    exportedService.run();
}
