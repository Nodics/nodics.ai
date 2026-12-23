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
 * @module nTooling/service/generation/defaultStructureGeneratorService
 * @description Generates contract-driven Nodics project, group, capability, environment, server, and node scaffolds from the canonical structure matrix.
 * @layer service
 * @owner nTooling
 * @override Project tooling modules may replace or wrap generation methods through the standard service merge path while preserving structure-audit compatibility.
 */

const copyrightHeader = `/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
`;

const projectContainers = ['modules', 'envs'];

const rootFiles = ['package.json', 'nodics.js', 'AGENTS.md', 'README.md'];

const configFiles = ['config/properties.js', 'config/prescripts.js', 'config/postscripts.js'];

const guidanceFiles = ['llm/contracts/README.md', 'llm/examples/README.md'];

const registryFiles = {
    'src/event/listeners.js': 'Event listener registry for this boundary.',
    'src/pipelines/pipelines.js': 'Pipeline definition registry for this boundary.',
    'src/router/routers.js': 'Router definition registry for this boundary.',
    'src/router/appConfig.js': 'Router application configuration registry for this boundary.',
    'src/schemas/schemas.js': 'Schema definition registry for this boundary.',
    'src/search/indexes.js': 'Search index definition registry for this boundary.',
    'src/interceptors/interceptors.js': 'Interceptor definition registry for this boundary.',
    'src/utils/utils.js': 'Utility function registry for this boundary.',
    'src/utils/enums.js': 'Enum definition registry for this boundary.',
    'src/utils/statusDefinitions.js': 'Status and error definition registry for this boundary.',
};

const registryOwnership = {
    'src/event/listeners.js': 'event',
    'src/pipelines/pipelines.js': 'pipeline',
    'src/router/routers.js': 'router',
    'src/router/appConfig.js': 'router',
    'src/schemas/schemas.js': 'schema',
    'src/search/indexes.js': 'search',
    'src/interceptors/interceptors.js': 'interceptor',
    'src/utils/utils.js': 'utility',
    'src/utils/enums.js': 'utility',
    'src/utils/statusDefinitions.js': 'utility',
};

const sourceOwns = ['event', 'pipeline', 'router', 'schema', 'search', 'interceptor', 'service', 'utility'];

const defaultOwnsByKind = {
    project: ['composition', 'configuration', 'llm'],
    group: ['composition', 'configuration', 'llm'],
    capability: ['configuration'].concat(sourceOwns, ['test', 'llm']),
    provider: ['configuration', 'service', 'test', 'llm'],
    environment: ['composition', 'configuration', 'llm'],
    server: ['composition', 'configuration', 'router', 'service', 'pipeline', 'utility', 'test', 'llm'],
    node: ['configuration', 'router', 'service', 'pipeline', 'interceptor', 'utility', 'test', 'llm'],
};

const nodicsKindByGenerationKind = {
    project: 'project',
    group: 'group',
    capability: 'capability',
    provider: 'capability',
    environment: 'group',
    server: 'server',
    node: 'node',
};

/**
 * Creates the aggregate data-pack manifest required by every generated data boundary.
 * @param {string} moduleName Generated module identity.
 * @returns {string} Serialized empty manifest ready for future release sections.
 */

let exportedService;
module.exports = exportedService = {
    /**
     * Read a named scaffold option or its fallback.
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
     * Normalize separators for generated relative paths.
     * @param {string} filePath Source path.
     * @returns {string}
     */
    toPosix: function (filePath) {
        return filePath.split(path.sep).join('/');
    },

    /**
     * Create missing scaffold directories.
     * @param {string} directory Directory to inspect.
     * @returns {void}
     */
    ensureDirectory: function (directory) {
        fs.mkdirSync(directory, { recursive: true });
    },

    /**
     * Write a generated scaffold member to its destination.
     * @param {string} filePath Source path.
     * @param {string} content Source text.
     * @returns {void}
     */
    writeFile: function (filePath, content) {
        (this.ensureDirectory || exportedService.ensureDirectory).call(this, path.dirname(filePath));
        fs.writeFileSync(filePath, content, 'utf8');
    },

    /**
     * Renders an empty contribution with its implementing layer and owning package.
     * @param {string} modulePath The module-qualified artifact path without its file extension.
     * @param {string} description The type of declaration this registry can contribute.
     * @param {string} moduleName The owning module's registered name.
     * @returns {string} Module source containing the empty registry.
     */
    blankObjectFile: function (modulePath, description, moduleName = modulePath.split('/')[0]) {
        const relativePath = modulePath.slice(moduleName.length + 1) + '.js';
        const ownership = registryOwnership[relativePath];
        let layer = ownership || 'module';
        if (ownership === 'search' || ownership === 'utility') {
            layer = relativePath === 'src/utils/utils.js' ? 'module' : 'config';
        }
        return (
            copyrightHeader +
            '\n' +
            '/**\n' +
            ' * @module ' +
            modulePath +
            '\n' +
            ' * @description ' +
            description +
            '\n' +
            ' * @layer ' +
            layer +
            '\n' +
            ' * @owner ' +
            moduleName +
            '\n' +
            ' * @override Later active modules may extend or replace this registry through Nodics layering.\n' +
            ' */\n' +
            'module.exports = {\n' +
            '\n' +
            '};\n'
        );
    },

    /**
     * Emit the licensed pre- or post-configuration hook for an owner.
     * @param {string} moduleName Module identifier.
     * @param {string} layer Artifact layer.
     * @returns {string}
     */
    lifecycleFile: function (moduleName, layer) {
        return (
            copyrightHeader +
            '\n' +
            '/**\n' +
            ' * @module ' +
            moduleName +
            '/' +
            layer +
            '\n' +
            ' * @description Reserves the ' +
            layer +
            ' extension point for ' +
            moduleName +
            '. This file contributes no entries.\n' +
            ' * @layer config\n' +
            ' * @owner ' +
            moduleName +
            '\n' +
            ' * @override A later indexed module may contribute or replace named functions in this startup phase.\n' +
            ' */\n' +
            'module.exports = {\n' +
            '\n' +
            '};\n'
        );
    },

    /**
     * Emit an empty, documented properties contribution.
     * @param {string} moduleName Module identifier.
     * @returns {string}
     */
    propertiesFile: function (moduleName) {
        return (
            copyrightHeader +
            '\n' +
            '/**\n' +
            ' * @module ' +
            moduleName +
            '/config/properties\n' +
            ' * @description Reserves the extension point for ' +
            moduleName +
            ' property defaults. This file contributes no entries.\n' +
            ' * @layer config\n' +
            ' * @owner ' +
            moduleName +
            '\n' +
            ' * @override Project, environment, server, node, tenant, or customer layers may contribute entries through Nodics configuration layering.\n' +
            ' */\n' +
            'module.exports = {\n' +
            '\n' +
            '};\n'
        );
    },

    /**
     * Create the aggregate data manifest for the new owner.
     * @param {string} moduleName Module identifier.
     * @returns {string}
     */
    dataManifest: function (moduleName) {
        return (
            JSON.stringify(
                {
                    contractVersion: 2,
                    module: moduleName,
                    sections: {},
                },
                null,
                4
            ) + '\n'
        );
    },

    /**
     * Emit module initialization and post-initialization hooks.
     * @param {string} moduleName Module identifier.
     * @returns {string}
     */
    nodicsFile: function (moduleName) {
        return (
            copyrightHeader +
            '\n' +
            '/**\n' +
            ' * @module ' +
            moduleName +
            '\n' +
            ' * @description Generated Nodics lifecycle entrypoint for ' +
            moduleName +
            '.\n' +
            ' * @layer module\n' +
            ' * @owner ' +
            moduleName +
            '\n' +
            ' * @override Later active modules may override lifecycle behavior without modifying this generated boundary.\n' +
            ' */\n' +
            'module.exports = {\n' +
            '    /**\n' +
            '     * Initializes this module boundary.\n' +
            '     * @param {Object} options Startup options.\n' +
            '     * @returns {Promise<boolean>} Resolves when initialization completes.\n' +
            '     */\n' +
            '    init: function (options) {\n' +
            '        return Promise.resolve(true);\n' +
            '    },\n' +
            '\n' +
            '    /**\n' +
            '     * Finalizes this module boundary.\n' +
            '     * @param {Object} options Startup options.\n' +
            '     * @returns {Promise<boolean>} Resolves when post-initialization completes.\n' +
            '     */\n' +
            '    postInit: function (options) {\n' +
            '        return Promise.resolve(true);\n' +
            '    }\n' +
            '};\n'
        );
    },

    /**
     * Create the owner-qualified placeholder service.
     * @param {string} moduleName Module identifier.
     * @param {string} serviceName Generated service name.
     * @returns {string}
     */
    defaultSampleService: function (moduleName, serviceName) {
        return (
            copyrightHeader +
            '\n' +
            '/**\n' +
            ' * @module ' +
            moduleName +
            '/src/service/' +
            serviceName +
            '\n' +
            ' * @description Empty module-creation placeholder that demonstrates the service lifecycle shape until concrete services are added.\n' +
            ' * @layer service\n' +
            ' * @owner ' +
            moduleName +
            '\n' +
            ' * @override Later active modules may override these methods through the standard service merge path.\n' +
            ' */\n' +
            'module.exports = {\n' +
            '    /**\n' +
            '     * Initializes the empty sample placeholder.\n' +
            '     * @param {Object} options Startup options.\n' +
            '     * @returns {Promise<boolean>} Resolves when initialization completes.\n' +
            '     */\n' +
            '    init: function (options) {\n' +
            '        return Promise.resolve(true);\n' +
            '    },\n' +
            '\n' +
            '    /**\n' +
            '     * Finalizes the empty sample placeholder.\n' +
            '     * @param {Object} options Startup options.\n' +
            '     * @returns {Promise<boolean>} Resolves when post-initialization completes.\n' +
            '     */\n' +
            '    postInit: function (options) {\n' +
            '        return Promise.resolve(true);\n' +
            '    }\n' +
            '};\n'
        );
    },

    /**
     * Render a short Markdown heading and description.
     * @param {string} title Document heading.
     * @param {string} description Module purpose.
     * @returns {string}
     */
    readme: function (title, description) {
        return '# ' + title + '\n\n' + description + '\n';
    },

    /**
     * Generate developer guidance for the selected package role.
     * @param {string} moduleName Module identifier.
     * @param {string} kind Module role.
     * @returns {string}
     */
    agentsReadme: function (moduleName, kind) {
        return [
            '# ' + moduleName + ' Agents',
            '',
            'Follow the root Nodics AI agent contract before changing this boundary:',
            '',
            '- root `README.md` explains the human/documentation route.',
            '- root `AGENTS.md` governs repository-wide AI and contributor behavior.',
            '- Read every applicable ancestor `AGENTS.md` from root to this module before editing.',
            '- Read this module `README.md`, `llm/contracts`, `llm/examples`, and generated context.',
            '',
            'Use the Nodics structure matrix for this ' +
                kind +
                ' boundary. Keep required extension stubs empty until the boundary owns behavior.',
            'Trace the consumer first. Reuse module metadata or owner data before defining a technical default. Extend only actual differences.',
            'Preserve layered overrides, tests, documentation and generated-artifact discipline.',
            '',
            'Before implementing non-trivial behavior here, record the business outcome, owning layer, studied sources, current implementation, extension path, security/tenant/data/API/release impact, intended files, and validation route.',
            '',
        ].join('\n');
    },

    /**
     * Describe the generated module and its ownership boundaries.
     * @param {string} moduleName Module identifier.
     * @param {string} kind Module role.
     * @param {string} description Module purpose.
     * @returns {string}
     */
    moduleReadme: function (moduleName, kind, description) {
        return [
            '# ' + moduleName,
            '',
            description || 'Generated Nodics ' + kind + ' boundary.',
            '',
            'Use this README to understand what this module is for, which capability or composition boundary it owns, how it fits its parent hierarchy, and where developers or AI tools should continue reading.',
            '',
            'Follow the repository and ancestor instructions, then read the [module instructions](AGENTS.md), [contracts](llm/contracts/README.md) and [examples](llm/examples/README.md). The Framework repository’s root instructions identify the governing nSetup contracts.',
            '',
        ].join('\n');
    },

    /**
     * Split the selected scaffold features into a list.
     * @param {*} value Input value.
     * @param {*} defaultValue Value when the option is absent.
     * @returns {Array}
     */
    parseList: function (value, defaultValue) {
        if (!value) {
            return defaultValue;
        }
        return value
            .split(',')
            .map(item => item.trim())
            .filter(Boolean);
    },

    /**
     * Parses command-line arguments into generator options.
     * @param {string[]} args Command arguments.
     * @returns {Object} Generator options.
     */
    createOptions: function (args) {
        const kind = (this.readOption || exportedService.readOption).call(this, args, '--kind', 'capability');
        const name = (this.readOption || exportedService.readOption).call(this, args, '--name', '');
        const targetPath = (this.readOption || exportedService.readOption).call(this, args, '--path', name);
        const owns = (this.parseList || exportedService.parseList).call(
            this,
            this.readOption(args, '--owns', ''),
            defaultOwnsByKind[kind] || defaultOwnsByKind.capability
        );
        const withData = args.includes('--with-data') || owns.includes('data');
        return {
            kind: kind,
            name: name,
            targetPath: targetPath ? path.resolve(process.cwd(), targetPath) : '',
            index: (this.readOption || exportedService.readOption).call(this, args, '--index', ''),
            groupName: (this.readOption || exportedService.readOption).call(this, args, '--groupName', ''),
            description: (this.readOption || exportedService.readOption).call(this, args, '--description', ''),
            owns: withData && !owns.includes('data') ? owns.concat('data') : owns,
            withSource: !args.includes('--no-src') && ['capability', 'provider', 'server', 'node'].includes(kind),
            withData,
            withTest: !args.includes('--no-test') && ['capability', 'provider', 'server', 'node'].includes(kind),
        };
    },

    /**
     * Derives the same structural child index for planning and generation.
     * @param {*} projectIndex Parent load index.
     * @param {number} position Container position in load order.
     * @returns {string}
     */
    containerIndex: function (projectIndex, position) {
        return projectIndex + '.' + (position + 1);
    },

    /**
     * Check declared package indices before writing. nConfig still checks the full runtime graph.
     * @param {Object} options Operation options.
     * @returns {void}
     */
    validatePlannedIndexes: function (options) {
        const planned = new Set([options.index]);
        if (options.kind === 'project') {
            projectContainers.forEach((directory, position) => {
                const index = this.containerIndex(options.index, position);
                if (planned.has(index)) throw new Error('Duplicate module index ' + index + ' for ' + directory);
                planned.add(index);
            });
        }
        const tooling = require('../defaultToolingCommandService');
        const roots = new Set([path.resolve(__dirname, '../../../../../..')]);
        let parent = path.dirname(options.targetPath);
        while (parent !== path.dirname(parent)) {
            const manifest = path.join(parent, 'package.json');
            if (fs.existsSync(manifest)) {
                const kind = JSON.parse(fs.readFileSync(manifest, 'utf8')).nodics?.kind;
                if (['project', 'application', 'framework'].includes(kind)) {
                    roots.add(parent);
                    break;
                }
            }
            parent = path.dirname(parent);
        }
        for (const root of roots) {
            const conflict = tooling.collectModules(root).find(item => planned.has(String(item.index)));
            if (conflict) throw new Error('Duplicate module index ' + conflict.index + ' for ' + conflict.name);
        }
    },

    /**
     * Validates generator options before writing files.
     * @param {Object} options Generator options.
     * @returns {boolean} True when options are valid.
     */
    validateOptions: function (options) {
        const namePattern =
            options.kind === 'group' ? /^[A-Za-z][A-Za-z0-9]*(?:\.[A-Za-z][A-Za-z0-9]*)*$/ : /^[A-Za-z][A-Za-z0-9]*$/;
        if (!options.name || !namePattern.test(options.name)) {
            throw new Error('A valid --name=<RuntimeName> is required.');
        }
        if (!nodicsKindByGenerationKind[options.kind]) {
            throw new Error('Unsupported --kind=' + options.kind);
        }
        if (!options.targetPath) {
            throw new Error('A target --path=<directory> is required.');
        }
        if (!/^\d+(?:\.\d+)+$/.test(options.index || '')) {
            throw new Error('A unique ordered --index=<number.number> is required.');
        }
        if (
            fs.existsSync(path.join(options.targetPath, 'package.json')) ||
            fs.existsSync(path.join(options.targetPath, 'nodics.js'))
        ) {
            throw new Error('Target path already exists: ' + options.targetPath);
        }
        if (fs.existsSync(options.targetPath) && fs.readdirSync(options.targetPath).length > 0) {
            throw new Error('Target path is not empty: ' + options.targetPath);
        }
        if (options.kind === 'project' && options.withData) {
            throw new Error('Place project data in the concrete owning module or environment.');
        }
        if (options.kind === 'project' && !options.groupName) {
            throw new Error('Project generation requires --groupName=<companyOrProjectGroup>.');
        }
        this.validatePlannedIndexes(options);
        return true;
    },

    /**
     * Builds package metadata for a generated boundary.
     * @param {Object} options Generator options.
     * @returns {Object} package.json content.
     */
    createPackageJson: function (options) {
        const packageJson = {
            name: options.name,
            index: options.index,
            description: options.description || 'Generated Nodics ' + options.kind + ' boundary.',
            main: 'nodics.js',
            version: '0.0.0',
            private: true,
            license: 'SEE LICENSE IN LICENSE',
            nodics: {
                kind: nodicsKindByGenerationKind[options.kind],
                displayName:
                    options.displayName ||
                    options.name
                        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
                        .replace(/[-_]+/g, ' ')
                        .replace(/\b\w/g, character => character.toUpperCase()),
                runtimeModule: options.runtimeModule !== false,
                owns: options.owns,
            },
        };
        if (options.kind === 'project') {
            packageJson.groupName = options.groupName;
        }
        if (options.kind === 'server' && options.activeModules) {
            packageJson.nodics.activeModules = options.activeModules;
        }
        return packageJson;
    },

    /**
     * Writes standard root, configuration, LLM, source, data, and test files.
     * @param {Object} options Generator options.
     * @returns {Object} Generation summary.
     */
    generate: function (options) {
        (this.validateOptions || exportedService.validateOptions).call(this, options);
        (this.ensureDirectory || exportedService.ensureDirectory).call(this, options.targetPath);
        (this.writeFile || exportedService.writeFile).call(
            this,
            path.join(options.targetPath, 'package.json'),
            JSON.stringify(this.createPackageJson(options), null, 4) + '\n'
        );
        (this.writeFile || exportedService.writeFile).call(
            this,
            path.join(options.targetPath, 'nodics.js'),
            this.nodicsFile(options.name)
        );
        (this.writeFile || exportedService.writeFile).call(
            this,
            path.join(options.targetPath, 'AGENTS.md'),
            this.agentsReadme(options.name, options.kind)
        );
        (this.writeFile || exportedService.writeFile).call(
            this,
            path.join(options.targetPath, 'README.md'),
            this.moduleReadme(options.name, options.kind, options.description)
        );
        configFiles.forEach(relativePath => {
            const content = relativePath.endsWith('properties.js')
                ? (this.propertiesFile || exportedService.propertiesFile).call(this, options.name)
                : (this.lifecycleFile || exportedService.lifecycleFile).call(
                      this,
                      options.name,
                      relativePath.replace('.js', '')
                  );
            (this.writeFile || exportedService.writeFile).call(
                this,
                path.join(options.targetPath, relativePath),
                content
            );
        });
        guidanceFiles.forEach(relativePath => {
            (this.writeFile || exportedService.writeFile).call(
                this,
                path.join(options.targetPath, relativePath),
                (this.readme || exportedService.readme).call(
                    this,
                    options.name + ' ' + path.basename(path.dirname(relativePath)),
                    'See the [module guide](../../README.md) for supported behavior and the [module contract](../../AGENTS.md) for ownership and extension rules.'
                )
            );
        });
        (this.ensureDirectory || exportedService.ensureDirectory).call(
            this,
            path.join(options.targetPath, 'llm/generated')
        );
        const files = rootFiles.concat(configFiles, guidanceFiles);
        const children = [];
        if (options.kind === 'project') {
            projectContainers.forEach((directory, position) => {
                children.push(
                    this.generate({
                        kind: 'group',
                        name: options.name + '.' + directory,
                        index: this.containerIndex(options.index, position),
                        targetPath: path.join(options.targetPath, directory),
                        runtimeModule: false,
                        owns: ['composition', 'llm'],
                        description:
                            'Structural container for project ' +
                            directory +
                            '. Runtime discovery traverses its children.',
                    })
                );
            });
        }
        if (options.withSource) {
            const owns = new Set(options.owns);
            Object.keys(registryFiles).forEach(relativePath => {
                if (!owns.has(registryOwnership[relativePath])) {
                    return;
                }
                files.push(this.toPosix(relativePath));
                (this.writeFile || exportedService.writeFile).call(
                    this,
                    path.join(options.targetPath, relativePath),
                    (this.blankObjectFile || exportedService.blankObjectFile).call(
                        this,
                        options.name + '/' + this.toPosix(relativePath).replace(/\.js$/, ''),
                        registryFiles[relativePath],
                        options.name
                    )
                );
            });
            if (owns.has('service')) {
                const owner = options.name
                    .split(/[^a-zA-Z0-9]+/)
                    .filter(Boolean)
                    .map(part => part[0].toUpperCase() + part.slice(1))
                    .join('');
                const serviceName = 'default' + owner + 'SampleService';
                const relative = 'src/service/' + serviceName + '.js';
                files.push(relative);
                (this.writeFile || exportedService.writeFile).call(
                    this,
                    path.join(options.targetPath, relative),
                    this.defaultSampleService(options.name, serviceName)
                );
            }
        }
        if (options.withData) {
            files.push('data/manifest.json');
            ['init-v001', 'core-v001', 'sample-v001'].forEach(root => {
                (this.ensureDirectory || exportedService.ensureDirectory).call(
                    this,
                    path.join(options.targetPath, 'data', root, 'headers')
                );
                (this.ensureDirectory || exportedService.ensureDirectory).call(
                    this,
                    path.join(options.targetPath, 'data', root, 'records')
                );
            });
            (this.writeFile || exportedService.writeFile).call(
                this,
                path.join(options.targetPath, 'data/manifest.json'),
                this.dataManifest(options.name)
            );
        }
        if (options.withTest) {
            (this.ensureDirectory || exportedService.ensureDirectory).call(this, path.join(options.targetPath, 'test'));
        }
        return {
            name: options.name,
            kind: options.kind,
            path: options.targetPath,
            files,
            ...(children.length ? { children } : {}),
        };
    },

    /**
     * Runs the generator from command-line arguments.
     * @param {string[]} args Command arguments.
     * @returns {void}
     */
    runCli: function (args) {
        const options = (this.createOptions || exportedService.createOptions).call(this, args || []);
        const result = (this.generate || exportedService.generate).call(this, options);
        console.log('Generated Nodics ' + result.kind + ' boundary: ' + result.name);
        console.log('Path: ' + result.path);
    },
};

if (require.main === module) {
    exportedService.runCli(process.argv.slice(2));
}
