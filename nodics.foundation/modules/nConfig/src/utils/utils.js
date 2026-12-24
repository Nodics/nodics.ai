/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');
const fs = require('fs');
const path = require('path');
const defaultStorage = require('../../config/properties').servers.default.storage;

/**
 * @module config/utils/utils
 * @description Shared nConfig utilities for module discovery, runtime activation, hierarchy traversal, generated artifact creation, filesystem cleanup, and router enablement decisions.
 * @layer module
 * @owner config
 * @override Later modules may merge additional utility functions through the layered utility loader. Replacements must preserve metadata-driven discovery, module ownership boundaries, effective-schema generation, and clean/build behavior.
 * @property {Object} NODICS Global runtime and module registry.
 * @property {Object} CONFIG Effective layered configuration registry.
 * @property {Object} UTILS Layered utility registry used for recursive and generation calls.
 */
module.exports = {
    /** Refuses symbolic components below an admitted owner root, including dangling links. Missing descendants remain available to optional/staging callers. */
    isUnlinkedOwnedPath: function (root, target) {
        const relative = path.relative(root, target);
        if (path.isAbsolute(relative) || relative === '..' || relative.startsWith('..' + path.sep)) return false;
        let current = root;
        for (const component of relative.split(path.sep).filter(Boolean)) {
            current = path.join(current, component);
            const stat = fs.lstatSync(current, { throwIfNoEntry: false });
            if (!stat) break;
            if (stat.isSymbolicLink()) return false;
        }
        return true;
    },


    /**
     * Resolves a directory under the selected server without creating it.
     * Owners supply their layered path and decide when files are needed.
     * @param {string} serverRoot Absolute selected server directory.
     * @param {string} directory Server-relative path or absolute descendant.
     * @returns {string} Verified output path.
     */
    resolveServerDirectory: function (serverRoot, directory) {
        if (!path.isAbsolute(serverRoot) || typeof directory !== 'string' || !directory.trim() ||
            /[\x00-\x1f]/.test(directory) || directory.split(/[\\/]/).includes('..') ||
            (path.sep === '/' && (directory.includes('\\') || /^[a-z]:/i.test(directory)))) {
            throw new TypeError('Invalid server directory');
        }
        const target = path.resolve(serverRoot, directory);
        if (!path.relative(serverRoot, target) || !module.exports.isUnlinkedOwnedPath(serverRoot, target)) {
            throw new Error('Workspace must remain inside the selected server without symbolic links');
        }
        return target;
    },

    /**
     * Resolves an owner directory below the selected runtime root, or an explicit
     * absolute deployment destination. Callers supply configuration, never request paths.
     * No directory is created and no tenant-specific value is read.
     * @param {string} directory Owner-selected destination.
     * @param {string} [server] Selected server directory.
     * @returns {string} Absolute path to the owner directory.
     */
    resolveRuntimeDirectory: function (directory, server = global.NODICS?.getServerPath?.()) {
        const configured = global.CONFIG?.get?.('servers')?.default?.storage?.root;
        const root = configured === undefined ? defaultStorage.root : configured;
        const resolve = (parent, value) => {
            if (typeof value !== 'string' || !value.trim() || /[\x00-\x1f]/.test(value) ||
                value.split(/[\\/]/).includes('..') || (path.sep === '/' && value.includes('\\')) ||
                (/^[a-z]:/i.test(value) && !path.isAbsolute(value))) {
                throw new TypeError('Invalid server directory');
            }
            if (!path.isAbsolute(value)) {
                if (!parent) throw new Error('Runtime storage requires a selected server');
                return module.exports.resolveServerDirectory(parent, value);
            }
            const absolute = path.resolve(value);
            const stat = fs.lstatSync(absolute, { throwIfNoEntry: false });
            if (absolute === path.parse(absolute).root || (stat && !stat.isDirectory())) {
                throw new Error('Invalid absolute storage directory');
            }
            if (server && module.exports.isProjectDirectoryOrAncestor(server, absolute)) {
                return module.exports.resolveServerDirectory(server, absolute);
            }
            return absolute;
        };
        if (typeof directory === 'string' && path.isAbsolute(directory)) return resolve(server, directory);
        return resolve(resolve(server, root), directory);
    },

    /** Returns whether the module directory is the project directory or one of its lexical ancestors. */
    isProjectDirectoryOrAncestor: function (modulePath, projectPath) {
        if (!modulePath || !projectPath) return false;
        const relative = path.relative(modulePath, projectPath);
        return relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
    },

    /**
     * Lists private storage boundaries for source walkers without creating directories.
     * Only the runtime root has a default here. Relative writer paths already lie under it.
     * @param {string} server Selected server path.
     * @param {Function} read Reads a property path from active configuration or static source.
     * @returns {string[]} Absolute storage directories to exclude.
     */
    privateStoragePaths: function (server, read) {
        const root = read('servers.default.storage.root') ?? defaultStorage.root;
        const paths = [path.resolve(server, root)];
        const keys = ['search.storage.directory', 'data.import.directory', 'data.contentPacks.stagingDirectory'];
        for (const group of ['log.storage.providers', 'media.storage.providers']) {
            for (const code of Object.keys(read(group) || {})) keys.push(group + '.' + code + '.basePath');
        }
        for (const key of keys) {
            const directory = read(key);
            if (typeof directory === 'string' && path.isAbsolute(directory)) paths.push(path.resolve(directory));
        }
        return paths;
    },

    /** Returns fresh relative paths for build outputs shared by the nodes of a selected server. */
    getGeneratedArtifactLocations: function () {
        return {
            service: ['src', 'service', 'gen'], facade: ['src', 'facade', 'gen'],
            controller: ['src', 'controller', 'gen'], test: ['test', 'gen'],
            openapi: ['generated', 'openapi'], dist: ['src', 'dist'], buildManifest: ['generated', 'build.json']
        };
    },

    /**
     * Determines whether a value is absent or has no enumerable keys.
     * @param {*} value Value to inspect.
     * @returns {boolean} True when the value is empty by the legacy Nodics contract.
     */
    isBlank: function (value) {
        return !value || !Object.keys(value).length;
    },

    /**
     * Sorts dotted hierarchical module indexes numerically.
     * @param {string[]} rawData Module index values.
     * @returns {string[]} Sorted index values.
     */
    sortModules: function (rawData) {
        let indexedData = rawData.map(a => a.split('.').map(n => +n + 100000).join('.')).sort()
            .map(a => a.split('.').map(n => +n - 100000).join('.'));
        return indexedData;
    },

    /**
     * Groups objects by the integer value of a selected property.
     * @param {Object[]} moduleIndex Objects to group.
     * @param {string} property Property containing the grouping value.
     * @returns {Object<string,Object[]>} Grouped objects.
     */
    sortObject: function (moduleIndex, property) {
        moduleIndex = _.groupBy(moduleIndex, function (element) {
            return parseInt(element[property]);
        });
        return moduleIndex;
    },

    /**
     * Expands a configured module or group into the active module list.
     * @param {Object} props Effective startup properties controlling optional runtime kinds.
     * @param {string} groupName Module name, optionally followed by a metadata group selector.
     * @param {string[]} modulesList Mutable active module list.
     * @returns {void}
     * @sideEffects Recursively appends eligible modules and terminates startup for an unknown module.
     */
    prepareActiveModuleList: function (props, groupName, modulesList) {
        if (!groupName) {
            return;
        } else {
            let moduleName = groupName;
            groupName = null;
            if (moduleName.indexOf(':') > 0) {
                groupName = moduleName.substring(moduleName.indexOf(':') + 1, moduleName.length);
                moduleName = moduleName.substring(0, moduleName.indexOf(':'));
            }
            if (!modulesList.includes(moduleName)) {
                let moduleObject = NODICS.getRawModule(moduleName);
                if (!moduleObject) {
                    console.error('Invalid initialization, could not load module: ' + moduleName);
                    process.exit(1);
                }
                if (moduleName === (props.dynamoModuleName || require('../../config/properties').dynamoModuleName) && props.dynamoEnabled !== true) {
                    let currentdate = new Date();
                    let datetime = currentdate.getFullYear() + '-' + (currentdate.getMonth() + 1) + '-' + currentdate.getDate() +
                        ' ' + currentdate.getHours() + ':' + currentdate.getMinutes() + ":" + currentdate.getSeconds();
                    console.log(datetime, ' info: [DefaultModuleInitializerService] Dynamo module is not activated');
                } else if (this.isPublishModule(moduleObject.metaData) && props.publishEnabled === true) {
                    modulesList.push(moduleName);
                } else if (this.isAlwaysLoadableModule(moduleObject.metaData)) {
                    modulesList.push(moduleName);
                }
                if (groupName) {
                    if (moduleObject.metaData[groupName] && moduleObject.metaData[groupName].length > 0) {
                        moduleObject.metaData[groupName].forEach(element => {
                            modulesList.push(element);
                        });
                    }
                } else if (moduleObject.modules && moduleObject.modules.length > 0) {
                    for (let count = 0; count < moduleObject.modules.length; count++) {
                        this.prepareActiveModuleList(props, moduleObject.modules[count], modulesList);
                    }
                }
            }
        }
    },

    /**
     * Returns canonical Nodics metadata from a package manifest.
     * @param {Object} metaData Package metadata.
     * @returns {Object} `package.json.nodics` or an empty object.
     */
    getNodicsMetadata: function (metaData) {
        const source = metaData?.nodics;
        if (!source) return {};
        const { runtime, functionalModule } = source;
        if (runtime !== undefined && (!runtime || typeof runtime !== 'object' || Array.isArray(runtime))) {
            throw new Error('Invalid nodics.runtime for ' + metaData.name);
        }
        const metadata = { ...source, runtime: { router: false, publish: false, web: false, ...runtime } };
        if (functionalModule && typeof functionalModule === 'object' && !Array.isArray(functionalModule)) {
            metadata.functionalModule = { identity: metaData.name, type: 'STANDARD', ...functionalModule };
        }
        return metadata;
    },

    /**
     * Returns the canonical package kind.
     * @param {Object} metaData Package metadata.
     * @returns {string|undefined} Nodics package kind.
     */
    getModuleKind: function (metaData) {
        let nodics = this.getNodicsMetadata(metaData);
        return nodics.kind;
    },

    /**
     * Returns runtime activation flags from canonical package metadata.
     * @param {Object} metaData Package metadata.
     * @returns {Object} Runtime flags.
     */
    getModuleRuntime: function (metaData) {
        let nodics = this.getNodicsMetadata(metaData);
        return nodics.runtime || {};
    },

    /**
     * Checks whether a module declares ownership of an extension area.
     * @param {Object} metaData Package metadata.
     * @param {string} ownership Ownership name.
     * @returns {boolean} True when ownership is declared.
     */
    hasModuleOwnership: function (metaData, ownership) {
        let nodics = this.getNodicsMetadata(metaData);
        return Array.isArray(nodics.owns) && nodics.owns.includes(ownership);
    },

    /**
     * Checks whether a package is activated by the publish runtime.
     * @param {Object} metaData Package metadata.
     * @returns {boolean} Publish activation flag.
     */
    isPublishModule: function (metaData) {
        return this.getModuleRuntime(metaData).publish === true;
    },

    /**
     * Determines whether a non-publish package kind is normally loadable.
     * @param {Object} metaData Package metadata.
     * @returns {boolean} True for supported application, capability, topology, group, or template kinds.
     */
    isAlwaysLoadableModule: function (metaData) {
        let runtime = this.getModuleRuntime(metaData);
        if (runtime.publish === true) {
            return false;
        }
        let moduleKind = this.getModuleKind(metaData);
        return [
            'application',
            'capability',
            'environment',
            'group',
            'node',
            'server',
            'template'
        ].includes(moduleKind);
    },

    /**
     * Discovers runtime modules under a Nodics home and registers them in `NODICS`.
     * @param {string} homePath Repository or application root.
     * @returns {void}
     * @sideEffects Populates the raw module registry.
     */
    loadRawModuleList: function (homePath) {
        this.loadRawModuleRoots([homePath]);
    },

    /** Discovers one effective runtime from independently versioned repository roots. */
    loadRawModuleRoots: function (rootPaths) {
        let modulesList = {};
        let records = [];
        (rootPaths || []).forEach(rootPath => {
            if (!rootPath || !fs.existsSync(rootPath)) {
                throw new Error('Nodics module root does not exist: ' + rootPath);
            }
            this.collectModuleRecords(rootPath, records, null);
        });
        this.indexModuleRecords(records, modulesList);
        if (modulesList && !this.isBlank(modulesList)) {
            NODICS.addRawModules(modulesList);
        }
    },

    /**
     * Resolves one explicit installed-source owner without registering or activating it.
     * @param {string} moduleName Exact package identity, never a path or wildcard.
     * @returns {Object} Duplicate-checked raw descriptor from the current trusted installation.
     * @throws Missing, ambiguous, invalid or escaping installed source.
     */
    resolveInstalledSourceDescriptor: function (moduleName) {
        return this.createInstalledSourceResolver()(moduleName);
    },

    /** Reads one bounded canonical installed-source index without registering or activating sources.
     * @param {Object} [roots] Trusted framework and project roots. Defaults to the selected installation.
     * @returns {Object} Validated roots, source records and their canonical index.
     */
    readInstalledSourceIndex: function (roots) {
        if (!roots) {
            if (typeof NODICS === 'undefined' || typeof NODICS.getNodicsHome !== 'function' ||
                typeof NODICS.getCustomHome !== 'function') {
                throw new Error('Invalid installed source owner selection');
            }
            roots = {
                framework: path.dirname(fs.realpathSync(NODICS.getNodicsHome())),
                project: NODICS.getCustomHome()
            };
        }
        if (typeof roots.framework !== 'string' || typeof roots.project !== 'string') {
            throw new Error('Invalid installed source roots');
        }
        const framework = fs.realpathSync(roots.framework);
        const project = fs.realpathSync(roots.project);
        const records = [];
        const modules = Object.create(null);
        for (const root of new Set([framework, project])) {
            const discovery = { root, visited: new Set(), directories: 0, depth: 0 };
            const metadata = this.readInstalledSourceMetadata(root, discovery);
            if (!metadata || (root === framework ? this.getModuleKind(metadata) !== 'framework' :
                !['application', 'group'].includes(this.getModuleKind(metadata)))) {
                throw new Error('Invalid installed source root metadata');
            }
            this.collectModuleRecords(root, records, null, discovery);
        }
        this.indexModuleRecords(records, modules);
        return { framework, project, records, modules };
    },

    /** Resolves one installed owner without activating it. Only ordinary property readers admit short selectors.
     * @param {Object} [roots] Trusted framework and project roots. Defaults to the selected installation.
     * @param {Object} [sourceIndex] The same validated installed-source index for callers that already have it.
     * @returns {Function} Optional lookup returns undefined only for an absent owner.
     */
    createInstalledSourceResolver: function (roots, sourceIndex = this.readInstalledSourceIndex(roots)) {
        const { records, modules } = sourceIndex;
        return (moduleName, { optional = false, ordinaryProperty = false } = {}) => {
            if (typeof moduleName !== 'string' || !/^[A-Za-z][A-Za-z0-9_.-]{0,191}$/.test(moduleName)) {
                throw new Error('Invalid installed source owner selection');
            }
            const name = ordinaryProperty ? this.resolveConfigurationModuleName(moduleName, modules) : moduleName;
            if (records.filter(item => item.name === name).length > 1) {
                throw new Error('Ambiguous installed source owner: ' + moduleName);
            }
            const matches = Object.values(modules).filter(item => item.name === name);
            if (!matches.length && optional) return undefined;
            if (matches.length !== 1) {
                throw new Error(matches.length ? 'Ambiguous installed source owner: ' + moduleName :
                    'Missing installed source owner: ' + moduleName);
            }
            const metadata = matches[0].metaData;
            if (!this.isConfigurationModule(metadata) || (!ordinaryProperty && this.getModuleKind(metadata) === 'content-pack')) {
                throw new Error('Installed source owner must not be a topology package: ' + moduleName);
            }
            return matches[0];
        };
    },

    /** Reads bounded package JSON only; nested links cannot redirect installed-source discovery. */
    readInstalledSourceMetadata: function (folder, discovery) {
        const canonical = fs.realpathSync(folder);
        if (canonical !== folder || (canonical !== discovery.root && !canonical.startsWith(discovery.root + path.sep))) {
            throw new Error('Installed source path escapes its trusted root');
        }
        const file = path.join(folder, 'package.json');
        let stat;
        try { stat = fs.lstatSync(file); } catch (error) {
            if (error.code === 'ENOENT') return null;
            throw error;
        }
        if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 262144) {
            throw new Error('Invalid installed source package metadata');
        }
        const metadata = JSON.parse(fs.readFileSync(file, 'utf8'));
        if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata) ||
            typeof metadata.name !== 'string' || !/^[A-Za-z][A-Za-z0-9_.-]{0,191}$/.test(metadata.name)) {
            throw new Error('Invalid installed source package identity');
        }
        if (metadata.nodics) metadata.nodics = this.getNodicsMetadata(metadata);
        return metadata;
    },

    /** Recursively discovers packages; optional source-only discovery retains no runtime/global state. */
    collectModuleRecords: function (folder, records, parentRecord, sourceDiscovery) {
        if (sourceDiscovery) {
            if (++sourceDiscovery.directories > 8192 || sourceDiscovery.depth > 32 ||
                records.length >= 4096 || sourceDiscovery.visited.has(folder)) {
                throw new Error('Installed source discovery bound exceeded');
            }
            sourceDiscovery.visited.add(folder);
        }
        let record = null;
        let metaDataPath = path.join(folder, 'package.json');
        const sourceMetadata = sourceDiscovery ? this.readInstalledSourceMetadata(folder, sourceDiscovery) : undefined;
        if (sourceDiscovery ? sourceMetadata : fs.existsSync(metaDataPath)) {
            const manifest = sourceDiscovery ? sourceMetadata : require(metaDataPath);
            const metaData = sourceDiscovery ? manifest : { ...manifest, nodics: this.getNodicsMetadata(manifest) };
            if (this.isRuntimeModule(metaData)) {
                record = { name: metaData.name, path: folder, index: metaData.index, metaData: metaData,
                    physicalParent: parentRecord, children: [] };
                records.push(record);
                if (parentRecord) parentRecord.children.push(record);
                parentRecord = record;
            }
        }
        let children;
        if (sourceDiscovery) {
            // Installed module structure only: never search source, data, generated output or test fixtures.
            children = fs.readdirSync(folder, { withFileTypes: true })
                .filter(entry => this.isModuleDiscoveryChild(folder, entry.name))
                .filter(entry => entry.isDirectory() || entry.isSymbolicLink())
                .map(entry => path.join(folder, entry.name))
                .filter(child => path.basename(child) === 'modules' ||
                    (folder === sourceDiscovery.root && path.basename(child) === 'envs') ||
                    fs.existsSync(path.join(child, 'package.json')));
        } else {
            children = this.subFolders(folder);
        }
        for (let subFolder of children) {
            if (sourceDiscovery) sourceDiscovery.depth++;
            try { this.collectModuleRecords(subFolder, records, parentRecord, sourceDiscovery); }
            finally { if (sourceDiscovery) sourceDiscovery.depth--; }
        }
        return record;
    },

    /** Identifies a loadable source whose package kind may own ordinary module configuration. */
    isConfigurationModule: function (metadata) {
        return this.isRuntimeModule(metadata) && ['application', 'capability', 'content-pack', 'group', 'publish', 'template']
            .includes(this.getModuleKind(metadata));
    },

    /**
     * Resolves a short authored module selector within a trusted installed registry.
     * @param {string} name Authored module name.
     * @param {Object} modules Registry keyed by canonical module references.
     * @param {Object} [options] Selector-kind restrictions for the owning consumer.
     * @returns {string} Exact registered reference when unique, or the original name.
     * @throws {Error} When multiple eligible installed packages share the short name.
     */
    resolveConfigurationModuleName: function (name, modules = {}, { groupOnly = false } = {}) {
        if (typeof name !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]*$/.test(name) || Object.hasOwn(modules, name)) return name;
        const suffix = '.' + name;
        const matches = Object.entries(modules).filter(([reference, module]) =>
            reference.endsWith(suffix) && this.isConfigurationModule(module?.metaData) &&
            (!groupOnly || this.getModuleKind(module.metaData) === 'group'));
        if (matches.length > 1) {
            throw new Error('Ambiguous configuration ' + (groupOnly ? 'group' : 'module') + ' name: ' + name);
        }
        return matches.length === 1 ? matches[0][0] : name;
    },

    /** Shares a bounded installed index for authored selectors in one runtime or projection.
     * Exact discoveries take precedence, including inactive names which shadow a short selector.
     */
    createConfigurationSelectorReader: function (roots, rawModules = {}) {
        let installed;
        const getInstalled = () => installed ||= roots?.framework && roots.project && fs.existsSync(path.join(roots.framework, 'package.json'))
            ? this.readInstalledSourceIndex(roots).modules : rawModules;
        return (name, options) => {
            if (options?.moduleExtension === true) return this.resolveModuleExtension(name, getInstalled());
            if (options?.readOwnerCode) {
                const owners = Object.entries(getInstalled()).filter(([, module]) =>
                    this.isConfigurationModule(module?.metaData) && options.readOwnerCode(module.metaData) === name);
                if (owners.length > 1) throw new Error('Ambiguous installed configuration owner: ' + name);
                return owners[0]?.[0];
            }
            if (Object.hasOwn(rawModules, name) || typeof name !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]*$/.test(name)) return name;
            return this.resolveConfigurationModuleName(name, getInstalled(), options);
        };
    },

    /**
     * Resolves an inheritance edge. Functional identities are declared by their
     * owning group and may differ from its registered package name.
     * @param {string|Object} selector Package selector or a functionalModule selector.
     * @param {Object|Object[]} modules Bounded installed package index for strings. Typed selectors also accept
     * duplicate-preserving catalogue descriptors with name and metaData for each installed source.
     * @returns {string} Registered package to use for the dependency edge.
     */
    resolveModuleExtension: function (selector, modules = {}) {
        if (typeof selector === 'string') return this.resolveConfigurationModuleName(selector, modules);
        if (!_.isPlainObject(selector) || Object.keys(selector).length !== 1 ||
            !Object.hasOwn(selector, 'functionalModule') || typeof selector.functionalModule !== 'string' ||
            !/^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(selector.functionalModule)) {
            throw new Error('Invalid functional module inheritance selector');
        }
        const name = selector.functionalModule;
        const short = !name.includes('.');
        const sourceRecords = Array.isArray(modules);
        const owners = [];
        for (const [key, descriptor] of Object.entries(modules)) {
            const metadata = descriptor?.metaData;
            if (!this.isRuntimeModule(metadata) || this.getModuleKind(metadata) !== 'group') continue;
            const identity = this.getNodicsMetadata(metadata).functionalModule?.identity;
            if (typeof identity !== 'string' || !/^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(identity)) continue;
            const registered = sourceRecords ? descriptor.name : key;
            if (identity === name || (short && identity.endsWith('.' + name))) owners.push(registered);
        }
        if (owners.length !== 1) throw new Error((owners.length ? 'Ambiguous' : 'Missing') + ' functional module owner: ' + name);
        const registered = owners[0];
        if (sourceRecords && (typeof registered !== 'string' || !registered ||
            modules.filter(source => source?.name === registered && this.isConfigurationModule(source.metaData)).length !== 1)) {
            throw new Error('Ambiguous functional module package: ' + name);
        }
        return registered;
    },

    /** Resolves an authored database group selector using only eligible runtime group candidates. */
    resolveConfigurationGroupName: function (name, modules) {
        return this.resolveConfigurationModuleName(name, modules, { groupOnly: true });
    },

    /**
     * Uses the declared physical roots when present. Otherwise select installed packages
     * by identity and return their actual framework-relative directories. The project
     * is already a loader root and supplies its own selected packages.
     */
    configurationModuleRoots: function (metadata = {}, frameworkRoot, projectRoot, sourceModules) {
        if (metadata.runtimeModuleRoots !== undefined) {
            if (!Array.isArray(metadata.runtimeModuleRoots)) throw new Error('Invalid runtime module roots');
            return metadata.runtimeModuleRoots;
        }
        const names = [].concat(metadata.extends || []);
        if (!names.length) return [];
        const framework = fs.realpathSync(frameworkRoot);
        const modules = sourceModules || this.readInstalledSourceIndex({ framework, project: projectRoot }).modules;
        const roots = new Set();
        for (const name of names) {
            const key = this.resolveModuleExtension(name, modules);
            const source = Object.hasOwn(modules, key) && modules[key];
            if (!this.isConfigurationModule(source?.metaData)) {
                throw new Error('Invalid module root owner: ' + name);
            }
            const directory = path.relative(framework, source.path);
            if (directory && directory !== '..' && !directory.startsWith('..' + path.sep)) roots.add(directory);
        }
        return [...roots];
    },

    /** Identifies the reference content packs available to deployment and offline planning. */
    isReferenceContentPack: function (metadata) {
        return this.getModuleKind(metadata) === 'content-pack' && this.isRuntimeModule(metadata) &&
            metadata.nodics.retired !== true && metadata.nodics.referenceDemo === true;
    },

    /** Returns a pack's single extended group, allowing explicit adoption of its required direct capabilities. */
    referencePackGroup: function (extensions, modules) {
        if (!extensions.length || new Set(extensions).size !== extensions.length) return undefined;
        const groups = extensions.filter(name => modules[name] && this.getModuleKind(modules[name].metaData) === 'group');
        if (groups.length !== 1) return undefined;
        const [group] = groups;
        if (extensions.length === 1) return group;
        const required = new Set((modules[group].metaData.requiredModules || [])
            .map(selector => this.resolveModuleExtension(selector, modules)));
        return extensions.every(name => name === group || (modules[name]?.parent === group && required.has(name)))
            ? group : undefined;
    },

    /** Builds canonical runtime identities and the compatibility registry after duplicate-safe discovery. */
    indexModuleRecords: function (records, modulesList) {
        let counts = Object.create(null);
        records.forEach(record => { counts[record.name] = Number(counts[record.name] || 0) + 1; });
        let canonical = record => {
            if (!record.canonicalIdentity) record.canonicalIdentity = record.physicalParent ?
                canonical(record.physicalParent) + '/' + record.name : record.name;
            return record.canonicalIdentity;
        };
        records.forEach(record => {
            let kind = this.getModuleKind(record.metaData);
            if (counts[record.name] > 1 && !['server', 'node'].includes(kind)) {
                throw new Error('Duplicate runtime module name is only supported for scoped server/node packages: ' + record.name);
            }
            record.registryKey = counts[record.name] > 1 ? canonical(record) : record.name;
        });
        records.forEach(record => {
            let physicalParentName = record.physicalParent && record.physicalParent.name;
            modulesList[record.registryKey] = {
                name: record.name, registryKey: record.registryKey, canonicalIdentity: canonical(record), path: record.path,
                index: record.index, parent: physicalParentName, parentKey: record.physicalParent && record.physicalParent.registryKey,
                metaData: record.metaData, modules: record.children.map(child => child.name)
            };
        });
    },

    /** Skip private output during recursive discovery. An explicit project root is still scanned directly. */
    isModuleDiscoveryChild: function (folder, name) {
        if (name[0] === '.' || ['node_modules', 'templates', 'docs'].includes(name)) return false;
        return path.basename(folder) === 'modules' || (name !== 'generated' && name !== defaultStorage.root);
    },

    /**
     * Lists traversable child directories while excluding dependencies, templates, and hidden folders.
     * @param {string} folder Parent directory.
     * @returns {string[]} Absolute child directory paths.
     */
    subFolders: function (folder) {
        return fs.readdirSync(folder)
            .filter(subFolder => this.isModuleDiscoveryChild(folder, subFolder))
            .filter(subFolder => fs.statSync(path.join(folder, subFolder)).isDirectory())
            .map(subFolder => path.join(folder, subFolder));
    },

    /**
     * Recursively discovers canonical runtime packages and records parent-child ownership.
     * @param {string} folder Directory to inspect.
     * @param {Object<string,Object>} modulesList Mutable discovery result.
     * @param {string} [parent] Parent runtime module name.
     * @returns {string|null} Discovered module name for the current directory.
     */
    collectModulesList: function (folder, modulesList, parent) {
        let moduleName = null;
        let metaDataPath = path.join(folder, 'package.json');
        if (fs.existsSync(metaDataPath)) {
            const manifest = require(metaDataPath);
            const metaData = { ...manifest, nodics: this.getNodicsMetadata(manifest) };
            if (this.isRuntimeModule(metaData)) {
                modulesList[metaData.name] = {
                    name: metaData.name,
                    path: folder,
                    index: metaData.index,
                    parent: parent,
                    metaData: metaData
                };
                moduleName = metaData.name;
                parent = metaData.name;
            }
        }
        let modules = [];
        for (let subFolder of this.subFolders(folder)) {
            let moduleName = this.collectModulesList(subFolder, modulesList, parent);
            if (moduleName) {
                modules.push(moduleName);
            }
        }
        if (moduleName && modules.length > 0) {
            modulesList[moduleName].modules = modules;
        }
        return moduleName ? moduleName : null;
    },

    /**
     * Determines whether package metadata represents a Nodics runtime module.
     * @param {Object} metaData Package metadata.
     * @returns {boolean} True when canonical kind and loader flags permit activation.
     */
    isRuntimeModule: function (metaData) {
        if (!metaData) {
            return false;
        }
        let nodics = this.getNodicsMetadata(metaData);
        if (!nodics.kind) {
            return false;
        }
        if (metaData.runtimeModule === false) {
            return false;
        }
        if (nodics.runtimeModule === false || nodics.loadableByNodicsModuleLoader === false) {
            return false;
        }
        return true;
    },

    /**
     * Resolves a discovered module and its full parent hierarchy recursively.
     *
     * This utility is for raw package discovery and diagnostics. Active runtime
     * module expansion uses `DefaultFrameworkInitializerService.resolveModuleHierarchy`
     * because selected environment boundaries must be respected during startup.
     * @param {string} moduleName Module to resolve.
     * @param {Object<string,Object>} modulesList Discovered modules.
     * @returns {string[]} Module followed by parent module names.
     */
    resolveModuleHierarchy: function (moduleName, modulesList) {
        let moduleObject = modulesList[moduleName];
        let modules = [moduleName];
        if (moduleObject.parent) {
            if (!moduleObject.parentModules) {
                moduleObject.parentModules = this.resolveModuleHierarchy(moduleObject.parent, modulesList);
            }
            modules = modules.concat(moduleObject.parentModules);
        }
        return modules;
    },

    /** Backward-compatible alias for legacy callers. */
    resolveModuleHiererchy: function (moduleName, modulesList) {
        return this.resolveModuleHierarchy(moduleName, modulesList);
    },

    /**
     * Returns own function-valued properties from a script contribution.
     * @param {Object} envScripts Script export object.
     * @returns {string[]} Function property names.
     */
    getAllMethods: function (envScripts) {
        return Object.getOwnPropertyNames(envScripts).filter(function (prop) {
            return typeof envScripts[prop] == 'function';
        });
    },

    /**
     * Converts a file basename to the generated Nodics class-name convention.
     * @param {string} filePath File path with extension.
     * @returns {string} Upper-camelized basename.
     */
    getFileNameWithoutExtension: function (filePath) {
        let fileName = filePath.substring(filePath.lastIndexOf("/") + 1, filePath.lastIndexOf("."));
        return fileName.toUpperCaseFirstChar();
    },

    /**
     * Recursively removes a directory and its contents.
     * @param {string} path Directory to remove.
     * @returns {void}
     * @sideEffects Deletes files and directories from disk.
     */
    removeDir: function (path) {
        if (fs.existsSync(path)) {
            fs.readdirSync(path).forEach(function (file, index) {
                var curPath = path + "/" + file;
                if (fs.lstatSync(curPath).isDirectory()) { // recurse
                    UTILS.removeDir(curPath);
                } else {
                    fs.unlinkSync(curPath);
                }
            });
            fs.rmdirSync(path);
        }
    },

    /**
     * Walks effective module schemas and schedules generation for enabled service or router artifacts.
     * @param {Object} options Generation options including `currentDir`, `type`, templates, and postfix.
     * @returns {Promise<boolean|Array>} Resolves after all eligible schema artifacts are generated.
     * @sideEffects Creates the target directory and mutates generation context for each schema.
     */
    schemaWalkThrough: function (options) {
        return new Promise((resolve, reject) => {
            if (!fs.existsSync(options.currentDir)) {
                fs.mkdirSync(options.currentDir, { recursive: true });
            }
            let allPromise = [];
            _.each(NODICS.getModules(), (moduleObject, moduleName) => {
                if (moduleObject.rawSchema && (!NODICS.isModuleActive || NODICS.isModuleActive(moduleName))) {
                    _.each(moduleObject.rawSchema, (schemaObject, schemaName) => {
                        if ((options.type === 'service' && schemaObject.service && schemaObject.service.enabled) ||
                            (options.type === 'router' && schemaObject.router && schemaObject.router.enabled)) {
                            options.moduleName = moduleName;
                            options.moduleObject = moduleObject;
                            options.schemaName = schemaName;
                            options.schemaObject = schemaObject;
                            allPromise.push(UTILS.createObject(options));
                        }
                    });
                }
            });
            if (allPromise.length > 0) {
                Promise.all(allPromise).then(success => {
                    resolve(success);
                }).catch(error => {
                    reject(error);
                });
            } else {
                resolve(true);
            }
        });
    },

    /**
     * Creates one schema-driven artifact from the common definition template.
     * @param {Object} options Effective schema and generation context.
     * @returns {Promise<boolean>} Resolves after writing the generated file or when no model is required.
     * @sideEffects Writes a generated JavaScript file beneath the current artifact directory.
     */
    createObject: function (options) {
        return new Promise((resolve, reject) => {
            options.modelName = options.schemaName.toUpperCaseEachWord();
            if (options.schemaObject.model) {
                let entityName = options.modelName + options.postFix;
                let fileName = options.currentDir + '/Default' + entityName + '.js';
                let data = UTILS.getCopywriteComment();
                data += UTILS.getGeneratedDocumentation(options, entityName);
                if (!UTILS.isBlank(options.gVar)) {
                    _.each(options.gVar, (value, key) => {
                        data = data + value.value + '\n';
                    });
                    data = data + '\n';
                }
                data = data + 'module.exports = ' + UTILS.replacePlaceholders(options) + ';';
                fs.writeFile(fileName,
                    data,
                    'utf-8',
                    function (error, success) {
                        if (error) {
                            UTILS.LOG.error('While creating object for file : ' + fileName.replace(NODICS.getNodicsHome(), '.'), ' : ', error);
                            reject(error);
                        } else {
                            UTILS.LOG.debug('Creating class object for : ' + fileName.replace(NODICS.getNodicsHome() + '.'));
                            resolve(true);
                        }
                    });
            } else {
                resolve(true);
            }
        });
    },

    /**
     * Returns the standard Nodics copyright header used by generated JavaScript files.
     * @returns {string} Generated source header.
     */
    getCopywriteComment: function () {
        return '/*\n' +
            '    Nodics - Enterprice Micro-Services Management Framework\n' +
            '\n' +
            '    Copyright (c) 2026 Nodics All rights reserved.\n' +
            '\n' +
            '    This software is governed by the Nodics Source-Available Commercial License.\n' +
            '    You may use, copy, modify, deploy, or distribute it only as permitted by the\n' +
            '    root LICENSE file or a separate written agreement with Nodics.\n' +
            '\n' +
            ' */\n';
    },

    /**
     * Renders inline documentation from the generator's actual artifact and owner.
     * @param {Object} metadata File identity, purpose, architectural layer, owner and extension instructions.
     * @returns {string} One non-executable generated-file JSDoc block.
     */
    generatedSourceDocumentation: function ({ moduleName, description, layer, owner, override, schema, model, sourceTemplate }) {
        const fields = { module: moduleName, description, layer, owner, schema, model, sourceTemplate, override };
        const lines = ['/**', ' * @generated'];
        for (const [tag, value] of Object.entries(fields)) {
            if (value === undefined && ['schema', 'model', 'sourceTemplate'].includes(tag)) continue;
            if (typeof value !== 'string' || !value.trim()) throw new Error('Missing generated source documentation: ' + tag);
            const text = value.replace(/[\r\n\u2028\u2029]+/g, ' ').replace(/\*\//g, '* /');
            lines.push(' * @' + tag + ' ' + text);
        }
        return lines.concat(' */', '').join('\n');
    },

    /**
     * Builds the standard generated-file documentation header.
     *
     * @param {Object} options Generation options from schema walk-through.
     * @param {string} entityName Generated entity name without `Default` prefix.
     * @returns {string} JSDoc block marking the artifact as generated.
     */
    getGeneratedDocumentation: function (options, entityName) {
        let artifactType = options.postFix ? options.postFix.toLowerCase() : 'artifact';
        let layer = artifactType === 'controller' ? 'controller' : artifactType === 'facade' ? 'facade' : 'service';
        let owner = options.moduleName || 'unknown';
        let schemaCode = options.schemaName || 'unknown';
        let schemaModel = options.modelName ? options.modelName + 'Model' : 'unknown';
        let generatedName = 'Default' + entityName;
        return module.exports.generatedSourceDocumentation({
            moduleName: 'generated/' + layer + '/' + generatedName,
            description: 'Generated ' + layer + ' for schema `' + schemaCode + '` owned by module `' + owner + '`. This file is recreated by clean/build from the effective schema and common ' + layer + ' template.',
            layer, owner, schema: schemaCode, model: schemaModel, sourceTemplate: '/src/' + layer + '/common.js',
            override: 'Do not edit generated files directly. Customize behavior by adding a later module in the hierarchy that overrides this generated artifact or its source template contract.'
        });
    },

    /**
     * Serializes template data and function source without removing JavaScript quotes or escapes.
     * @param {*} value Common-template value.
     * @returns {string} JavaScript expression preserving the authored value.
     */
    serializeTemplateValue: function (value) {
        if (typeof value === 'function') {
            let source = Function.prototype.toString.call(value);
            if (/^(async\s+)?function\b/.test(source)) return '(' + source + ')';
            if (/^async\s+\*?[A-Za-z_$][\w$]*\s*\(/.test(source)) source = source.replace(/^async\s+/, 'async function ');
            else if (/^\*?[A-Za-z_$][\w$]*\s*\(/.test(source)) source = 'function ' + source;
            return '(' + source + ')';
        }
        if (value === undefined) return 'undefined';
        if (typeof value === 'bigint') return value.toString() + 'n';
        if (value instanceof RegExp) return value.toString();
        if (value instanceof Date) return 'new Date(' + JSON.stringify(value.toISOString()) + ')';
        if (Array.isArray(value)) return '[' + value.map(item => UTILS.serializeTemplateValue(item)).join(', ') + ']';
        if (value && typeof value === 'object') {
            return '{\n' + Object.entries(value).map(([key, item]) => JSON.stringify(key) + ': ' + UTILS.serializeTemplateValue(item)).join(',\n') + '\n}';
        }
        return JSON.stringify(value);
    },

    /**
     * Serializes a common artifact template and replaces schema-specific placeholders.
     * @param {Object} options Generation options and common definition object.
     * @returns {string} JavaScript object source with module, model, schema, service, facade, controller, and context-root substitutions.
     */
    replacePlaceholders: function (options) {
        let commonDefinitionString = UTILS.serializeTemplateValue(options.commonDefinition);
        let contextRoot = CONFIG.get('servers').options.contextRoot;
        commonDefinitionString = commonDefinitionString.replaceAll('mdulnm', options.moduleName)
            .replaceAll('mdlnm', options.modelName + 'Model')
            .replaceAll('schmanm', options.schemaName)
            .replaceAll('mdlVar', options.modelName)
            .replaceAll('srvcName', 'Default' + options.modelName + 'Service')
            .replaceAll('dsdName', 'Default' + options.modelName + 'Facade')
            .replaceAll("ctxRoot", contextRoot)
            .replaceAll("ctrlName", 'Default' + options.modelName + 'Controller');
        return commonDefinitionString;
    },

    /**
     * Determines whether API routing is enabled for an active module.
     * @param {string} moduleName Active module name.
     * @returns {boolean} True when router metadata permits routing and optional Dynamo activation is satisfied.
     */
    isRouterEnabled: function (moduleName) {
        let moduleObject = NODICS.getModule(moduleName);
        if (moduleObject &&
            moduleObject.metaData &&
            this.getModuleRuntime(moduleObject.metaData).router === true &&
            (moduleName !== (CONFIG.get('dynamoModuleName') || 'dynamo') || CONFIG.get('dynamoEnabled') === true)) {
            return true;
        }
        return false;
    }
};
