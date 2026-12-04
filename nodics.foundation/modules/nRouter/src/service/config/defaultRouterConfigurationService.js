/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const privacyApps = new WeakSet();

/**
 * @module router/service/config/DefaultRouterConfigurationService
 * @description Holds and applies effective router configuration for the active Nodics
 * module hierarchy. It executes layered app configuration scripts and exposes the
 * merged router definitions used by router registration.
 * @layer service
 * @owner router
 * @override Project modules may override this service to load routers from persisted
 * control-plane configuration or to change app configuration sequencing.
 *
 * @property {Object} rawRouters Effective router definitions merged from active modules.
 * @property {Object} SERVICE.DefaultFilesLoaderService Loads layered router app configuration files.
 */
module.exports = {

    /**
     * Effective router definitions for default, common, and module-specific routes.
     *
     * @type {Object}
     */
    rawRouters: {},

    /**
     * Returns effective raw router definitions.
     *
     * @returns {Object} Current effective router definition map.
     */
    getRawRouters: function () {
        return this.rawRouters;
    },

    /**
     * Replaces effective raw router definitions.
     *
     * @param {Object} rawRouters Merged router definitions from active module hierarchy.
     * @returns {void}
     * @sideEffects Updates in-memory router definition state.
     */
    setRawRouters: function (rawRouters) {
        this.rawRouters = rawRouters;
    },

    /**
     * Executes supported Express app configuration hooks in deterministic order.
     *
     * @param {Object} app Express application instance.
     * @param {Object} scripts Layered router app configuration object.
     * @returns {void}
     * @sideEffects Mutates Express app by applying properties, sessions, logging, cache, body parsing, headers, errors, and extras.
     */
    executeRouterConfig: function (app, scripts) {
        if (!privacyApps.has(app)) {
            app.use((req, res, next) => SERVICE.DefaultLoggerService.runRequestPrivacy(req, next));
            privacyApps.add(app);
        }
        if (scripts.initProperties && typeof scripts.initProperties === "function") {
            scripts.initProperties(app);
        }
        if (scripts.initSession && typeof scripts.initSession === "function") {
            scripts.initSession(app);
        }
        if (scripts.initLogger && typeof scripts.initLogger === "function") {
            scripts.initLogger(app);
        }
        if (scripts.initCache && typeof scripts.initCache === "function") {
            scripts.initCache(app);
        }
        if (scripts.initBodyParser && typeof scripts.initBodyParser === "function") {
            scripts.initBodyParser(app);
        }
        if (scripts.initHeaders && typeof scripts.initHeaders === "function") {
            scripts.initHeaders(app);
        }
        if (scripts.initErrorRoutes && typeof scripts.initErrorRoutes === "function") {
            scripts.initErrorRoutes(app);
        }
        if (scripts.initExtras && typeof scripts.initExtras === "function") {
            scripts.initExtras(app);
        }
    },

    /**
     * Applies effective app configuration to default or module-specific Express apps.
     *
     * @returns {void}
     * @sideEffects Executes layered `src/router/appConfig.js` hooks against runtime Express apps.
     * @throws {Error} When required server app configuration cannot be resolved.
     */
    configureRouters: function () {
        this.LOG.debug('Starting server configuration');
        const modules = NODICS.getModules();
        const config = SERVICE.DefaultFilesLoaderService.loadFiles('/src/router/appConfig.js');
        const defaultApp = modules.default?.app;
        const runAsDefault = CONFIG.get('servers').options.runAsDefault;
        if (runAsDefault && !defaultApp) {
            throw new Error('Default router application is missing from the selected runtime');
        }
        const configuredApps = new Set();
        if (defaultApp) {
            this.executeRouterConfig(defaultApp, config.default);
            configuredApps.add(defaultApp);
        }
        for (const [moduleName, runtimeModule] of Object.entries(modules)) {
            if (moduleName === 'default' || !UTILS.isRouterEnabled(moduleName)) continue;
            const app = runAsDefault ? defaultApp : runtimeModule.app || defaultApp;
            if (!app) throw new Error('Router application is missing for module ' + moduleName);
            if (!configuredApps.has(app)) {
                this.executeRouterConfig(app, config.default);
                configuredApps.add(app);
            }
            if (config[moduleName] && !UTILS.isBlank(config[moduleName])) {
                this.executeRouterConfig(app, config[moduleName]);
            }
        }
    },

    /**
     * Placeholder for future persisted router loading from control-plane storage.
     *
     * @returns {Promise<boolean>} Resolves because router persistence is currently disabled.
     * @override Project modules may provide persisted route loading without changing nRouter core.
     */
    loadPersistedRouters: function () {
        this.LOG.warn('Persisted router loading skipped; no router configuration model service is available');
        return Promise.resolve(true);
    }
};
