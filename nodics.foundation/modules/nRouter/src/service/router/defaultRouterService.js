/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');
const Express = require('express');
const http = require('http');
const https = require('https');
const fs = require('node:fs');
const { isAbsolute } = require('node:path');

/**
 * @module router/service/router/DefaultRouterService
 * @description Builds and starts Nodics API routing from the effective module hierarchy.
 * It prepares module server configuration, generates schema-driven default routers,
 * registers common and module-specific routers, and starts HTTP/HTTPS listeners for
 * consolidated or modular runtime topologies.
 * @layer service
 * @owner router
 * @override Project modules may override this service to change router generation,
 * URL construction, module-server selection, validation rules, or server startup behavior.
 *
 * @property {Object} SERVICE.DefaultModulesConfigurationService Owns module/server/node topology state.
 * @property {Object} CONFIG Runtime configuration registry used for server context root, cache, and exit code.
 * @property {Object} NODICS Runtime registry for modules and effective routers.
 * @property {Object} SERVICE.DefaultRouterConfigurationService Supplies effective router definitions.
 * @property {Object} SERVICE.DefaultRouterOperationService Binds prepared router definitions to Express.
 * @property {Object} serversConfigPool Compatibility reference to the topology service.
 */
module.exports = {

    /** Active HTTP/HTTPS listener handles owned by this process. */
    runtimeServers: [],

    /** Whether the router has registered its single lifecycle contributor. */
    lifecycleContributorRegistered: false,

    /**
     * Returns true when a module may expose local runtime routers.
     *
     * @param {string} moduleName Module name to check.
     * @returns {boolean} True when the module is active locally.
     */
    isLocalActiveModule: function (moduleName) {
        return !NODICS.isModuleActive || NODICS.isModuleActive(moduleName);
    },

    /**
     * Prepared module/server/node configuration container used for URL resolution and server startup.
     *
     * @type {Object|string}
     */
    serversConfigPool: '',

    /**
     * Initializes the router service during service loading.
     *
     * @param {Object} options Nodics initialization options for the active module hierarchy.
     * @returns {Promise<boolean>} Resolves when initialization is complete.
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Finalizes the router service after service loading.
     *
     * @param {Object} options Nodics initialization options for the active module hierarchy.
     * @returns {Promise<boolean>} Resolves when post-initialization is complete.
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Builds the module/server/node configuration pool for the selected runtime hierarchy.
     *
     * @returns {Promise<boolean>} Resolves after module configuration is prepared.
     * @sideEffects Atomically refreshes the nService-owned module topology registry.
     */
    prepareModulesConfiguration: function () {
        return new Promise((resolve, reject) => {
            try {
                SERVICE.DefaultModulesConfigurationService.prepareModulesConfiguration();
                this.serversConfigPool = SERVICE.DefaultModulesConfigurationService;
                resolve(true);
            } catch (error) {
                reject(error);
            }
        });
    },

    /**
     * Returns the prepared module configuration container.
     *
     * @returns {Object|string} Prepared module/server/node configuration container.
     */
    getModulesPool: function () {
        return this.serversConfigPool || SERVICE.DefaultModulesConfigurationService;
    },

    /**
     * Returns module-specific server configuration or falls back to default consolidated configuration.
     *
     * @param {string} moduleName Logical module name.
     * @returns {Object} Module server configuration object.
     */
    getModuleServerConfig: function (moduleName) {
        let modulesConfigurationService = this.getModulesPool();
        if (modulesConfigurationService.isAvailableModuleConfig(moduleName)) {
            return modulesConfigurationService.getModule(moduleName);
        } else {
            return modulesConfigurationService.getModule('default');
        }
    },

    /**
     * Returns whether an alias resolves to the consolidated default listener.
     *
     * @param {Object} moduleConfig Candidate module/server configuration.
     * @param {Object} defaultConfig Consolidated default listener configuration.
     * @returns {boolean} True when both configurations bind the same ports.
     */
    sharesDefaultListener: function (moduleConfig, defaultConfig) {
        if (!moduleConfig || !defaultConfig || moduleConfig === defaultConfig) return false;
        const moduleEndpoint = moduleConfig.getEndpoint && moduleConfig.getEndpoint();
        const defaultEndpoint = defaultConfig.getEndpoint && defaultConfig.getEndpoint();
        if (!moduleEndpoint || !defaultEndpoint) return false;
        return moduleEndpoint.getHttpPort() === defaultEndpoint.getHttpPort() &&
            moduleEndpoint.getHttpsPort() === defaultEndpoint.getHttpsPort();
    },

    /**
     * Builds the base HTTP or HTTPS URL for a node configuration.
     *
     * @param {Object} nodeConfig Node/server configuration with host and port accessors.
     * @param {boolean} secured Whether to build HTTPS URL.
     * @returns {string} Base URL for the node.
     */
    getURL: function (nodeConfig, secured) {
        const protocol = secured ? 'https' : 'http';
        const host = secured ? nodeConfig.getHttpsHost() : nodeConfig.getHttpHost();
        const port = secured ? nodeConfig.getHttpsPort() : nodeConfig.getHttpPort();
        const unavailable = 'Configured ' + protocol.toUpperCase() + ' endpoint is unavailable';
        if (typeof host !== 'string' || !host || /[\s/@?#\\]/u.test(host) ||
            !['number', 'string'].includes(typeof port) || !/^\d+$/.test(String(port)) ||
            Number(port) < 1 || Number(port) > 65535) throw new Error(unavailable);
        const address = host.includes(':') && !host.startsWith('[') ? '[' + host + ']' : host;
        const base = protocol + '://' + address + ':' + port;
        if (!URL.canParse(base)) throw new Error(unavailable);
        return base;
    },

    /**
     * Prepares a module API base URL for internal module-to-module communication.
     *
     * @param {Object} options URL preparation options.
     * @param {string} options.moduleName Logical API module name used in the request path.
     * @param {string} [options.connectionName] Optional server-connection alias used to resolve the endpoint.
     * @param {string|number} [options.nodeId] Optional target node id.
     * @param {boolean} [options.secured] Use the selected HTTPS host and port.
     * @param {Object} [peer] Validated nConfig peer evidence for cold typed dispatch.
     * @returns {string} API base URL containing context root and module name.
     */
    prepareUrl: function (options, peer) {
        // Resolve an explicitly declared remote owner's metadata before URL assembly.
        // Failure must not return a partial endpoint or guess a module-name prefix.
        let target = NODICS.getRawModule && NODICS.getRawModule(options.moduleName);
        if (!peer && !target && CONFIG.get('runtimeIdentity')?.remoteModules?.includes(options.moduleName)) {
            target = UTILS.resolveInstalledSourceDescriptor(options.moduleName);
        }
        const prefix = peer?.prefix || target?.metaData?.prefix || options.moduleName;
        let url = '';
        try {
            let connectionName = options.connectionName || options.moduleName;
            let moduleConfig = this.getModuleServerConfig(connectionName);
            const servers = CONFIG.get('servers');
            const selected = servers?.[connectionName];
            const contextRoot = (peer && (selected?.options?.contextRoot || peer.contextRoot)) ||
                moduleConfig.getOptions().contextRoot || servers.options.contextRoot;
            const secure = options.secured === true;
            if (options.nodeId === undefined) {
                url = this.getURL(moduleConfig.getAbstractEndpoint(), secure);
            } else if (peer?.node && !Object.hasOwn(selected?.nodes || {}, options.nodeId)) {
                const { httpHost, httpsHost, httpPort, httpsPort } = peer.nodeEndpoint || {};
                const endpoint = new CLASSES.NodeConfiguration(options.nodeId, httpHost, httpsHost, httpPort, httpsPort);
                const aggregate = moduleConfig.getAbstractEndpoint();
                const usesAggregate = secure ?
                    httpsHost === aggregate.getHttpsHost() && Number(httpsPort) === Number(aggregate.getHttpsPort()) :
                    httpHost === aggregate.getHttpHost() && Number(httpPort) === Number(aggregate.getHttpPort());
                if (usesAggregate) throw new Error('Pinned node has no distinct endpoint');
                url = this.getURL(endpoint, secure);
            } else {
                url = this.getURL(moduleConfig.getNode(options.nodeId), secure);
            }
            url += '/' + contextRoot + '/' + prefix;
        } catch (error) {
            this.LOG.error('While Preparing URL for :' + options.moduleName + ' : ', error);
        }
        return url;
    },

    /**
     * Registers all active routers for router-enabled modules.
     *
     * @param {Object} [routers] Effective router definitions; defaults to router configuration service output.
     * @returns {Promise<boolean>} Resolves after all routers are registered.
     * @sideEffects Adds route definitions to `NODICS`, binds routes to Express routers, and propagates registration failures to the startup lifecycle.
     */
    registerRouter: async function (routers) {
        const modules = NODICS.getModules();
        const definitions = routers || SERVICE.DefaultRouterConfigurationService.getRawRouters();
        for (const [moduleName, moduleObject] of Object.entries(modules)) {
            if (!UTILS.isRouterEnabled(moduleName)) continue;
            const router = moduleObject.moduleRouter || modules.default.moduleRouter;
            try {
                await this.activateRouters(router, moduleObject, moduleName, definitions);
            } catch (error) {
                this.LOG.error('Failed to register routes for module ' + moduleName, error);
                throw error;
            }
        }
        return true;
    },

    /**
     * Activates module-specific, schema-generated, and common routers for a module.
     * Explicit capability routes bind first so generic schema or cross-module
     * parameter routes cannot intercept an owned resource path.
     *
     * @param {Object} moduleRouter Express router for the module.
     * @param {Object} moduleObject Runtime module definition containing metadata and effective schema.
     * @param {string} moduleName Logical module name.
     * @param {Object} routers Effective router definitions grouped by default/common/module.
     * @returns {void}
     * @sideEffects Registers generated and configured router definitions in `NODICS`.
     */
    activateRouters: function (moduleRouter, moduleObject, moduleName, routers) {
        let _self = this;
        if (!_self.isLocalActiveModule(moduleName)) {
            return;
        }
        let urlPrefix = moduleObject.metaData.prefix || moduleName;
        // Bind explicit owner routes before generated and generic fallbacks.
        if (!UTILS.isBlank(routers[moduleName])) {
            _.each(routers[moduleName], function (group, groupName) {
                if (groupName !== 'options') {
                    _.each(group, function (routerDef, routerName) {
                        if (routerName !== 'options' && _self.validateRouterDefinition(routerName, routerDef)) {
                            _self.prepareRouter({
                                groupName: groupName,
                                routerName: routerName,
                                routerDef: routerDef,
                                urlPrefix: urlPrefix,
                                moduleName: moduleName,
                                moduleRouter: moduleRouter
                            });
                        }
                    });
                }
            });
        }
        if (routers.default) {
            _.each(moduleObject.rawSchema, (schemaObject, schemaName) => {
                if (schemaObject.service && schemaObject.service.enabled &&
                    schemaObject.router && schemaObject.router.enabled &&
                    (!schemaObject.router.target || schemaObject.router.target === moduleName)) {
                    _self.prepareDefaultRouter({
                        routers: routers,
                        urlPrefix: urlPrefix,
                        alias: schemaObject.router.alias || schemaName,
                        schemaName: schemaName,
                        schemaObject: schemaObject,
                        moduleName: moduleName,
                        moduleRouter: moduleRouter
                    });
                }
            });
            let modules = NODICS.getModules();
            _.each(modules, (cModuleObject, cModuleName) => {
                if (!_self.isLocalActiveModule(cModuleName)) {
                    return;
                }
                _.each(cModuleObject.rawSchema, (cSchemaObject, cSchemaName) => {
                    if (cSchemaObject.service && cSchemaObject.service.enabled &&
                        cSchemaObject.router && cSchemaObject.router.enabled &&
                        cSchemaObject.router.target && cSchemaObject.router.target === moduleName && cSchemaObject.router.target !== cModuleName) {
                        _self.prepareDefaultRouter({
                            routers: routers,
                            urlPrefix: urlPrefix,
                            alias: cSchemaObject.router.alias || cSchemaName,
                            schemaName: cSchemaName,
                            schemaObject: cSchemaObject,
                            schemaOwner: cModuleName,
                            moduleName: moduleName,
                            moduleRouter: moduleRouter
                        });
                    }
                });
            });
        }
        // Register module common routers, means routers needs to be available in all modules
        if (!UTILS.isBlank(routers.common)) {
            _.each(routers.common, function (group, groupName) {
                if (groupName !== 'options' && _self.isCommonRouterGroupEnabled(group, moduleName)) {
                    _.each(group, function (routerDef, routerName) {
                        if (routerName !== 'options' && _self.validateRouterDefinition(routerName, routerDef)) {
                            _self.prepareRouter({
                                groupName: groupName,
                                routerName: routerName,
                                routerDef: routerDef,
                                urlPrefix: urlPrefix,
                                moduleName: moduleName,
                                moduleRouter: moduleRouter
                            });
                        }
                    });
                }
            });
        }
    },
    /** Returns whether one common router group is intentionally exposed by the current module. */
    isCommonRouterGroupEnabled: function (group, moduleName) {
        let options = group && group.options || {};
        return !Array.isArray(options.targetModules) || options.targetModules.includes(moduleName);
    },

    /** Registers an updated schema using its effective owner, receiver and schema route groups. */
    registerRuntimeSchemaRoutes: function (ownerName, schemaName) {
        if (ownerName === 'default' || !this.isLocalActiveModule(ownerName)) return;
        const modules = NODICS.getModules();
        const schema = modules[ownerName]?.rawSchema?.[schemaName];
        if (!schema?.service?.enabled || !schema.router?.enabled) return;
        const receiverName = schema.router.target || ownerName;
        if (!this.isLocalActiveModule(receiverName) || !UTILS.isRouterEnabled(receiverName)) return;
        const receiver = modules[receiverName];
        this.prepareDefaultRouter({
            routers: SERVICE.DefaultRouterConfigurationService.getRawRouters(),
            schemaObject: schema, schemaName, schemaOwner: ownerName,
            alias: schema.router.alias || schemaName, moduleName: receiverName,
            urlPrefix: receiver.metaData.prefix || receiverName,
            moduleRouter: receiver.moduleRouter || modules.default.moduleRouter
        });
    },

    /** An existing Express binding may outlive a schema change or a receiver reassignment. */
    isCurrentSchemaRoute: function (bound, current) {
        const origin = bound.schemaBinding;
        if (!origin) return true;
        if (!current || bound.url !== current.url || bound.method !== current.method ||
            current.bodyParserHandler !== bound.bodyParserHandler || current.schemaBinding?.owner !== origin.owner ||
            current.schemaBinding.schema !== origin.schema || current.schemaBinding.group !== origin.group ||
            current.schemaBinding.mount !== origin.mount) return false;
        if (!this.isLocalActiveModule(origin.owner) || !this.isLocalActiveModule(bound.moduleName)) return false;
        const schema = NODICS.getModule(origin.owner)?.rawSchema?.[origin.schema];
        if (!schema?.service?.enabled || !schema.router?.enabled ||
            (schema.router.target || origin.owner) !== bound.moduleName ||
            (schema.router.alias || origin.schema).toLowerCase() !== origin.alias) return false;
        const groups = schema.router.groups;
        return (groups === undefined || this.selectDefaultRouterGroups(schema,
            SERVICE.DefaultRouterConfigurationService.getRawRouters()).includes(origin.group)) &&
            (origin.group !== 'schemaOperations' || current.schemaGoverned === Boolean(groups));
    },

    /** Selects declared router groups without enabling undeclared broad CRUD or a disabled schema. */
    selectDefaultRouterGroups: function (schema, routers) {
        const available = Object.keys(routers.default || {}).filter(name => name !== 'options');
        const selected = schema && schema.router && schema.router.groups;
        if (selected === undefined) return available;
        if (!selected || typeof selected !== 'object' || Array.isArray(selected) ||
            Object.entries(selected).some(([name, enabled]) => !available.includes(name) || typeof enabled !== 'boolean')) {
            throw new CLASSES.NodicsError('ERR_RTR_00003', 'Schema router groups must select existing groups with booleans');
        }
        return available.filter(name => selected[name] === true);
    },

    /**
     * Creates CRUD-style default routers from a schema and default router template.
     *
     * @param {Object} options Default router preparation options.
     * @param {Object} options.routers Effective router definitions.
     * @param {string} options.urlPrefix Module URL prefix.
     * @param {string} options.alias Public schema route alias.
     * @param {string} options.schemaName Logical schema name.
     * @param {string} options.moduleName Target runtime module name.
     * @param {Object} options.moduleRouter Express router for the module.
     * @returns {void}
     * @sideEffects Adds default routers to `NODICS` and binds them to Express.
     */
    prepareDefaultRouter: function (options) {
        let _self = this;
        let groups = this.selectDefaultRouterGroups(options.schemaObject, options.routers);
        _.each(options.routers.default, function (group, groupName) {
            if (groups.includes(groupName)) {
                _.each(group, function (routerDef, routerName) {
                    if (routerName !== 'options' && _self.validateRouterDefinition(routerName, routerDef)) {
                        let definition = _.merge({}, routerDef);
                        definition.method = definition.method.toLowerCase();
                        definition.key = definition.key.replaceAll('schemaName', options.alias.toLowerCase());
                        definition.controller = definition.controller.replaceAll('ctrlName', options.schemaName.toUpperCaseEachWord() + 'Controller');
                        definition.apiVersion = definition.apiVersion ? definition.apiVersion : 'v0';
                        definition.url = '/' + CONFIG.get('servers').options.contextRoot + '/' + options.urlPrefix + '/' + definition.apiVersion + definition.key;
                        definition.active = (definition.active === undefined) ? true : definition.active;
                        definition.moduleName = options.moduleName;
                        definition.schemaGoverned = groupName === 'schemaOperations' && Boolean(options.schemaObject && options.schemaObject.router && options.schemaObject.router.groups);
                        definition.prefix = options.schemaName + '_' + routerName;
                        definition.routerName = options.moduleName + '_' + options.schemaName + '_' + routerName;
                        definition.routerName = definition.routerName.toLowerCase();
                        definition.cache = _.merge({}, definition.cache || {});
                        let routerLevelCache = CONFIG.get('cache').routerLevelCache;
                        if (routerLevelCache &&
                            routerLevelCache[options.schemaName] &&
                            routerLevelCache[options.schemaName][definition.method]) {
                            definition.cache = _.merge(definition.cache, routerLevelCache[options.schemaName][definition.method]);
                        }

                        // Generated origin stays private to the bound route and its registry entry.
                        Object.defineProperty(definition, 'schemaBinding', { value: Object.freeze({
                            owner: options.schemaOwner || options.moduleName, schema: options.schemaName,
                            alias: options.alias.toLowerCase(), group: groupName, mount: options.moduleRouter
                        }) });
                        const previous = NODICS.getRouter?.(definition.routerName, options.moduleName);
                        NODICS.addRouter(definition.routerName, definition, options.moduleName);
                        if (!previous?.schemaBinding || previous.schemaBinding.owner !== definition.schemaBinding.owner ||
                            previous.schemaBinding.schema !== options.schemaName || previous.schemaBinding.group !== groupName ||
                            previous.schemaBinding.mount !== options.moduleRouter || previous.url !== definition.url ||
                            previous.method !== definition.method || previous.bodyParserHandler !== definition.bodyParserHandler) {
                            SERVICE.DefaultRouterOperationService[definition.method](options.moduleRouter, definition);
                        }
                    }
                });
            }
        });
    },

    /**
     * Creates a configured common or module-specific router definition.
     *
     * @param {Object} options Router preparation options.
     * @param {string} options.groupName Owning configured route group.
     * @param {string} options.routerName Router name from configuration.
     * @param {Object} options.routerDef Router definition from effective configuration.
     * @param {string} options.urlPrefix Module URL prefix.
     * @param {string} options.moduleName Logical module name.
     * @param {Object} options.moduleRouter Express router for the module.
     * @returns {void}
     * @sideEffects Adds router to `NODICS` and binds it to Express.
     */
    prepareRouter: function (options) {
        let definition = _.merge({}, options.routerDef);
        definition.method = definition.method.toLowerCase();
        definition.apiVersion = definition.apiVersion ? definition.apiVersion : 'v0';
        definition.url = '/' + CONFIG.get('servers').options.contextRoot + '/' + options.urlPrefix + '/' + definition.apiVersion + definition.key;
        definition.active = (definition.active === undefined) ? true : definition.active;
        definition.moduleName = options.moduleName;
        definition.prefix = options.routerName;
        definition.routerName = options.moduleName + '_' + options.groupName + '_' + options.routerName;
        definition.routerName = definition.routerName.toLowerCase();
        NODICS.addRouter(definition.routerName, definition, options.moduleName);
        SERVICE.DefaultRouterOperationService[definition.method](options.moduleRouter, definition);
        if (definition.secured === false && definition.apiExposure) {
            const route = options.moduleRouter.stack?.at(-1)?.route;
            if (route && route.path === definition.url && route.methods[definition.method]) {
                Object.defineProperty(route, 'nodicsPublicOperation', { value: Object.freeze({
                    moduleName: definition.moduleName, routerName: definition.routerName, url: definition.url,
                    controller: definition.controller, operation: definition.operation
                }) });
            }
        }
    },

    /**
     * Validates minimum route security metadata before binding a router.
     *
     * @param {string} routerName Logical router name.
     * @param {Object} routerDef Effective router definition.
     * @returns {boolean} True when router definition can be registered.
     * @throws {Object} Nodics error when `accessGroups` is missing or empty.
     */
    validateRouterDefinition: function (routerName, routerDef) {
        if (routerDef && routerDef.accessGroups && routerDef.accessGroups.length > 0) {
            return true;
        } else {
            throw new CLASSES.NodicsError('Invalid router definition: accessGroups is not valid for: ' + routerName);
        }
    },

    /**
     * Starts HTTP and HTTPS listeners for the selected consolidated or modular topology.
     *
     * @returns {Promise<boolean>} Resolves after listener startup has been attempted for all router-enabled modules.
     * @sideEffects Attaches Express routers to apps, starts HTTP/HTTPS servers, and marks module server config as running.
     * @throws Rejects with startup errors not handled by listener events.
     */
    startServers: async function () {
        let _self = this;
        let listeners = [];
        this.registerLifecycleContributor();
        try {
            _.each(NODICS.getModules(), function (moduleObject, moduleName) {
                if (UTILS.isRouterEnabled(moduleName)) {
                        let app = {};
                        let moduleConfig;
                        let displayName = null;
                        if (_self.getModulesPool().isAvailableModuleConfig(moduleName)) {
                            moduleConfig = _self.getModuleServerConfig(moduleName);
                            let defaultConfig = _self.getModuleServerConfig('default');
                            if (NODICS.getModules().default && _self.sharesDefaultListener(moduleConfig, defaultConfig)) {
                                moduleConfig = defaultConfig;
                                app = NODICS.getModules().default.app;
                                app.use('/', moduleObject.moduleRouter);
                                displayName = 'default';
                            } else {
                                app = moduleObject.app;
                                app.use('/', moduleObject.moduleRouter);
                                displayName = moduleName;
                            }
                        } else {
                            moduleConfig = _self.getModuleServerConfig('default');
                            app = NODICS.getModules().default.app;
                            app.use('/', NODICS.getModules().default.moduleRouter);
                            displayName = 'default';
                        }
                        if (moduleConfig.getOptions().remoteOnly === true) {
                            _self.LOG.info('Skipping listener startup for remote-only module : ' + moduleName);
                            return;
                        }
                        const httpPort = moduleConfig.getEndpoint().getHttpPort();
                        const httpsPort = moduleConfig.getEndpoint().getHttpsPort();
                        if (!httpPort) {
                            throw new Error('Please define listening PORT for module: ' + moduleName);
                        }
                        if (!moduleConfig.isServerRunning()) {
                            const tls = _self.readHttpsOptions(moduleConfig);
                            if (tls && !httpsPort) throw new Error('HTTPS credentials require a listening port');
                            const secureServer = tls ? https.createServer(tls, app) : undefined;
                            moduleConfig.setIsServerRunning(true);
                            listeners.push(_self.startListener(displayName, httpPort, false, http.createServer(app), moduleConfig));
                            if (secureServer) listeners.push(_self.startListener(displayName, httpsPort, true, secureServer, moduleConfig));
                        }
                }
            });
            const results = await Promise.allSettled(listeners);
            const failure = results.find(result => result.status === 'rejected');
            if (failure) throw failure.reason;
            return true;
        } catch (error) {
            await Promise.allSettled(listeners);
            await this.closeRuntimeServers(true).catch(cleanupError => this.LOG.error(cleanupError));
            throw error;
        }
    },

    /** Loads operator-supplied HTTPS credentials at listener startup. */
    readHttpsOptions: function (moduleConfig) {
        const { keyFile, certificateFile } = moduleConfig.getOptions().tls || {};
        if (!keyFile && !certificateFile) return undefined;
        if (typeof keyFile !== 'string' || typeof certificateFile !== 'string' ||
            !isAbsolute(keyFile) || !isAbsolute(certificateFile)) {
            throw new Error('HTTPS requires absolute private key and certificate file paths');
        }
        try {
            return { key: fs.readFileSync(keyFile), cert: fs.readFileSync(certificateFile) };
        } catch {
            throw new Error('Configured HTTPS credentials could not be read');
        }
    },

    /** Returns the advertised HTTPS API URL only for a runtime with a bound HTTPS listener. */
    prepareListeningHttpsUrl: function (options) {
        let owner = this.getModuleServerConfig(options.connectionName || options.moduleName);
        const defaultOwner = this.getModuleServerConfig('default');
        if (NODICS.getModules().default && this.sharesDefaultListener(owner, defaultOwner)) owner = defaultOwner;
        if (this.runtimeServers.some(listener => listener.isSecure && listener.moduleConfig === owner && listener.server.listening)) {
            return this.prepareUrl({ ...options, secured: true });
        }
        return undefined;
    },

    /** Starts one listener and resolves only after the operating system accepts it. */
    startListener: function (moduleName, port, isSecure, server, moduleConfig) {
        let _self = this;
        this.runtimeServers.push({ moduleName, port, isSecure, server, moduleConfig });
        return new Promise((resolve, reject) => {
            server.once('error', error => {
                moduleConfig.setIsServerRunning(false);
                _self.LOG.error('Failed to start ' + (isSecure ? 'HTTPS' : 'HTTP') + ' Server for module : ' + moduleName + ' on PORT : ' + port);
                _self.LOG.error(error);
                reject(error);
            });
            server.once('listening', () => {
                _self.LOG.info('Starting ' + (isSecure ? 'HTTPS' : 'HTTP') + ' Server for module : ' + moduleName + ' on PORT : ' + port);
                resolve(true);
            });
            server.listen(port);
        });
    },

    /** Registers router draining with the single process lifecycle owner. */
    registerLifecycleContributor: function () {
        if (this.lifecycleContributorRegistered || !SERVICE.DefaultRuntimeLifecycleService) return false;
        SERVICE.DefaultRuntimeLifecycleService.registerContributor('httpListeners', {
            order: 100,
            drain: () => this.closeRuntimeServers(false),
            shutdown: () => this.closeRuntimeServers(true)
        });
        this.lifecycleContributorRegistered = true;
        return true;
    },

    /** Returns router-specific shutdown settings from the shared runtime lifecycle contract. */
    getRuntimeLifecycleConfig: function () {
        return (typeof CONFIG !== 'undefined' && CONFIG && CONFIG.get('runtimeLifecycle')) || {};
    },

    /** Stops accepting traffic and optionally destroys remaining connections. */
    closeRuntimeServers: function (force) {
        const lifecycle = global.SERVICE?.DefaultRuntimeLifecycleService;
        const drainTimeoutMs = force ? 0 : lifecycle?.resolveTimeout?.('httpDrainTimeoutMs', this.getRuntimeLifecycleConfig().httpDrainTimeoutMs);
        return Promise.all(this.runtimeServers.map(runtimeServer => new Promise((resolve, reject) => {
            let server = runtimeServer.server;
            let completed = false;
            let timeout;
            let complete = (error) => {
                if (completed) return;
                completed = true;
                if (!error && runtimeServer.moduleConfig) runtimeServer.moduleConfig.setIsServerRunning(false);
                if (timeout) clearTimeout(timeout);
                if (error) reject(error);
                else resolve(true);
            };
            if (!server.listening) {
                if (force && typeof server.closeAllConnections === 'function') server.closeAllConnections();
                complete();
                return;
            }
            server.close(error => error ? complete(error) : complete());
            if (typeof server.closeIdleConnections === 'function') server.closeIdleConnections();
            if ((force || drainTimeoutMs === undefined) && typeof server.closeAllConnections === 'function') {
                server.closeAllConnections();
            } else if (!completed && drainTimeoutMs > 0 && typeof server.closeAllConnections === 'function') {
                timeout = setTimeout(() => {
                    server.closeAllConnections();
                    complete();
                }, drainTimeoutMs);
            }
        })));
    },
};
