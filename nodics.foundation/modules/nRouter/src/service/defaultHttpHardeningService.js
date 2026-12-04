/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nRouter/service/DefaultHttpHardeningService
 * @description Applies topology-aware HTTP hardening to Express applications using
 * layered Nodics configuration for proxy trust, security headers, CORS, rate
 * limits, and body parser limits.
 * @layer service
 * @owner router
 * @override Project, environment, server, or node modules may override this
 * service or the `httpHardening` property tree to align HTTP behavior with
 * deployment topology without changing framework source.
 *
 * @property {Map<string,Object>} requestCounters In-memory per-process rate-limit counters.
 */
const httpDefaults = require('../../config/properties').httpHardening;

module.exports = {

    /** Checks a bounded, safe metadata key before using it for storefront CORS discovery. */
    isStorefrontIdentifier: function (value) {
        return typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/.test(value) &&
            !['constructor', 'prototype', '__proto__'].includes(value);
    },

    /**
     * In-memory request counters used by the default rate limiter.
     *
     * @type {Object}
     */
    requestCounters: undefined,

    /**
     * Initializes the HTTP hardening service.
     *
     * @param {Object} options Nodics initialization options.
     * @returns {Promise<boolean>} Resolves when initialization is complete.
     */
    init: function (options) {
        return Promise.resolve().then(() => {
            this.resolveCorsOrigins(this.getPolicy().cors || {});
            return true;
        });
    },

    /**
     * Finalizes the HTTP hardening service.
     *
     * @param {Object} options Nodics initialization options.
     * @returns {Promise<boolean>} Resolves when post-initialization is complete.
     */
    postInit: function (options) {
        return Promise.resolve(true);
    },

    /**
     * Returns effective HTTP hardening configuration.
     *
     * @returns {Object} Effective HTTP hardening policy.
     */
    getPolicy: function () {
        const policy = CONFIG.get('httpHardening') || {};
        const cors = { ...(policy.cors || {}) };
        return { ...policy, cors };
    },

    /**
     * Applies Express app-level properties such as proxy trust.
     *
     * @param {Object} app Express app instance.
     * @returns {void}
     * @sideEffects Updates Express app settings.
     */
    applyAppProperties: function (app) {
        let policy = this.getPolicy();
        if (!policy.enabled) {
            return;
        }
        if (typeof app.set === 'function' && Object.prototype.hasOwnProperty.call(policy, 'trustProxy')) {
            app.set('trust proxy', policy.trustProxy);
        }
    },

    /**
     * Applies hardening middleware in front of body parsing and route handling.
     *
     * @param {Object} app Express app instance.
     * @returns {void}
     * @sideEffects Registers security header, CORS, and rate-limit middleware.
     */
    applyHttpMiddleware: function (app) {
        let policy = this.getPolicy();
        if (!policy.enabled || typeof app.use !== 'function') {
            return;
        }
        app.use((req, res, next) => {
            this.applySecurityHeaders(req, res, policy.securityHeaders);
            this.applyCorrelationHeaders(req, res);
            if (this.applyCors(req, res, policy.cors)) {
                return;
            }
            if (!this.applyRateLimit(req, res, policy.rateLimit)) {
                return;
            }
            next();
        });
    },

    /**
     * Applies configured security response headers.
     *
     * @param {Object} req Express request.
     * @param {Object} res Express response.
     * @param {Object} securityHeaders Security header policy.
     * @returns {void}
     * @sideEffects Mutates response headers.
     */
    applySecurityHeaders: function (req, res, securityHeaders) {
        if (!securityHeaders || !securityHeaders.enabled || !securityHeaders.headers || typeof res.setHeader !== 'function') {
            return;
        }
        Object.keys(securityHeaders.headers).forEach(headerName => {
            let value = securityHeaders.headers[headerName];
            if (value !== undefined && value !== null && value !== false) {
                res.setHeader(headerName, String(value));
            }
        });
    },

    /**
     * Applies CORS policy and completes preflight requests when configured.
     *
     * @param {Object} req Express request.
     * @param {Object} res Express response.
     * @param {Object} cors CORS policy.
     * @returns {boolean} True when the request was completed as CORS preflight.
     */
    applyCors: function (req, res, cors) {
        if (!cors || !cors.enabled || typeof res.setHeader !== 'function') {
            return false;
        }
        let requestOrigin = req.headers && req.headers.origin;
        const scopedOrigins = this.resolveScopedCorsOrigins(cors);
        const routeNames = scopedOrigins.get(requestOrigin);
        const method = req.method === 'OPTIONS' ? req.headers['access-control-request-method'] : req.method;
        const allowedOrigin = this.resolveAllowedOrigin(requestOrigin, cors, req, routeNames, method);
        if (requestOrigin && typeof res.setHeader === 'function') {
            res.setHeader('Vary', routeNames && req.method === 'OPTIONS' ? 'Origin, Access-Control-Request-Method' : 'Origin');
        }
        if (allowedOrigin) {
            const allowedHeaders = this.resolveCorsHeaderList(cors.allowedHeaders, cors.allowedHeaderOverrides);
            const exposedHeaders = this.resolveCorsHeaderList(cors.exposedHeaders, cors.exposedHeaderOverrides);
            res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
            if (cors.allowCredentials) {
                res.setHeader('Access-Control-Allow-Credentials', 'true');
            }
            this.setHeaderFromList(res, 'Access-Control-Allow-Methods', routeNames ? [method] : cors.allowedMethods);
            this.setHeaderFromList(res, 'Access-Control-Allow-Headers', allowedHeaders);
            this.setHeaderFromList(res, 'Access-Control-Expose-Headers', exposedHeaders);
            if (cors.maxAge !== undefined && cors.maxAge !== null) {
                res.setHeader('Access-Control-Max-Age', String(cors.maxAge));
            }
        }
        if (String(req.method || '').toUpperCase() === 'OPTIONS') {
            res.statusCode = allowedOrigin ? 204 : 403;
            if (typeof res.end === 'function') {
                res.end();
            }
            return true;
        }
        if (requestOrigin && !allowedOrigin) {
            res.statusCode = 403;
            if (typeof res.json === 'function') {
                res.json({
                    code: 'ERR_RTR_00003',
                    responseCode: '403',
                    message: 'Request origin is not allowed'
                });
            } else if (typeof res.end === 'function') {
                res.end();
            }
            return true;
        }
        return false;
    },

    /**
     * Applies case-insensitive header additions/removals to an inherited CORS list.
     * @param {string[]} headers Existing baseline; an explicit replacement remains supported.
     * @param {Object<string,boolean>} overrides Header names mapped to true (include) or false (remove).
     * @returns {string[]} A fresh resolved list; neither declaration is mutated.
     * @throws {TypeError} When an override map contains invalid HTTP names or non-boolean choices.
     */
    resolveCorsHeaderList: function (headers, overrides) {
        if (overrides === undefined) return Array.isArray(headers) ? headers.slice() : [];
        if (!overrides || typeof overrides !== 'object' || Array.isArray(overrides) ||
            ![Object.prototype, null].includes(Object.getPrototypeOf(overrides))) {
            throw new TypeError('CORS header overrides must be a boolean map');
        }
        const entries = Object.entries(overrides);
        const seen = new Set();
        for (const [name, enabled] of entries) {
            if (!/^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/.test(name) || typeof enabled !== 'boolean') {
                throw new TypeError('CORS header overrides require HTTP token names and boolean values');
            }
            if (seen.has(name.toLowerCase())) throw new TypeError('CORS header overrides contain duplicate case variants');
            seen.add(name.toLowerCase());
        }
        let result = Array.isArray(headers) ? headers.slice() : [];
        for (const [name, enabled] of entries) {
            const normalized = name.toLowerCase();
            if (!enabled) result = result.filter(value => String(value).toLowerCase() !== normalized);
            else if (!result.some(value => String(value).toLowerCase() === normalized)) result.push(name);
        }
        return result;
    },

    /**
     * Builds an exact browser origin from a configured endpoint and framework defaults.
     * @param {string|Object} endpoint Full origin URL or host/protocol/port declaration.
     * @param {Object} defaults Framework-owned host and protocol, extended by later layers.
     * @param {Object|null} [launchTls] Projected listener TLS settings. Live receivers read their runtime settings when omitted.
     * @returns {string} Canonical HTTP(S) origin, including a non-default port.
     * @throws {TypeError} When the endpoint is not a concrete HTTP(S) browser origin.
     */
    createCorsOrigin: function (endpoint, defaults, launchTls) {
        let value = endpoint;
        if (typeof endpoint !== 'string') {
            if (!endpoint || typeof endpoint !== 'object' || Array.isArray(endpoint) ||
                !Number.isInteger(endpoint.port) || endpoint.port < 1 || endpoint.port > 65535) {
                throw new TypeError('CORS endpoint requires a valid numeric port');
            }
            const host = endpoint.host === undefined ? defaults.host : endpoint.host;
            if (endpoint.useLaunchTls !== undefined && typeof endpoint.useLaunchTls !== 'boolean') {
                throw new TypeError('CORS endpoint launch TLS selection must be a boolean');
            }
            const tls = launchTls === undefined && endpoint.useLaunchTls === true && typeof CONFIG !== 'undefined'
                ? CONFIG.get('servers')?.options?.tls : launchTls;
            const launchUsesHttps = endpoint.useLaunchTls === true && typeof tls?.keyFile === 'string' && tls.keyFile.trim() &&
                typeof tls.certificateFile === 'string' && tls.certificateFile.trim();
            const protocol = endpoint.protocol === undefined
                ? (launchUsesHttps ? 'https' : defaults.protocol)
                : endpoint.protocol;
            if (typeof host !== 'string' || !host || host !== host.trim() ||
                typeof protocol !== 'string' || !['http', 'https'].includes(protocol)) {
                throw new TypeError('CORS endpoint requires a host and HTTP(S) protocol');
            }
            value = protocol + '://' + host + ':' + endpoint.port;
        }
        if (/[\u0000-\u0020\u007f]/.test(value)) {
            throw new TypeError('CORS endpoint cannot contain whitespace or control characters');
        }
        let url;
        try { url = new URL(value); } catch (error) {
            throw new TypeError('CORS endpoint requires a valid origin URL');
        }
        if (!['http:', 'https:'].includes(url.protocol) || !url.hostname ||
            url.hostname.includes('*') || ['0.0.0.0', '[::]'].includes(url.hostname) ||
            url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
            throw new TypeError('CORS endpoint requires a concrete HTTP(S) origin without credentials or paths');
        }
        return url.origin;
    },

    /** Validates endpoint roles declared by a storefront owner, independent of admission. */
    storefrontFrontend: function (metadata) {
        const frontend = metadata?.frontend;
        if (frontend === undefined) return undefined;
        const plainMap = value => value && [Object.prototype, null].includes(Object.getPrototypeOf(value));
        if (metadata.endpointCodes !== undefined || !plainMap(frontend) ||
            Object.keys(frontend).some(key => !['packageName', 'endpoints'].includes(key)) ||
            typeof frontend.packageName !== 'string' || frontend.packageName.length > 214 ||
            !/^(?:@[A-Za-z0-9][A-Za-z0-9_.-]*\/)?[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(frontend.packageName) ||
            !plainMap(frontend.endpoints) || !Object.hasOwn(frontend.endpoints, 'browser') ||
            Object.keys(frontend.endpoints).some(role => !['browser', 'telegram'].includes(role)) ||
            Object.values(frontend.endpoints).some(code => !this.isStorefrontIdentifier(code)) ||
            frontend.endpoints.browser === frontend.endpoints.telegram) {
            throw new TypeError('Invalid storefront frontend declaration');
        }
        return frontend;
    },

    /**
     * Projects application-owned browser admissions from the declared deployment.
     * @override Preserve explicit receiver endpoints and denials. Live registry observations never admit origins.
     */
    deriveStorefrontCors: function (cors, {
        current, runtimes, assignments, sources, resolve, readModuleProperty,
        resolveConfigurationModule = name => name, resolveModuleExtension = resolveConfigurationModule
    }) {
        if (!cors) return cors;
        const defaults = cors.originEndpointDefaults || {};
        const overrides = cors.originEndpointOverrides === undefined ? {} : cors.originEndpointOverrides;
        const endpoints = cors.originEndpoints || {};
        const plainMap = value => value && [Object.prototype, null].includes(Object.getPrototypeOf(value));
        // The ordinary CORS resolver reports malformed authored collections.
        if (!plainMap(defaults) || !plainMap(overrides) || (!Array.isArray(endpoints) && !plainMap(endpoints))) return cors;
        const storefronts = new Map();
        const endpointOwners = new Map();
        for (const source of sources) {
            const metadata = source.metaData.nodics?.storefrontCors;
            if (metadata?.endpointCodes === undefined && metadata?.frontend === undefined) continue;
            const { receiverOwner, receivers, registeredReceivers } = metadata;
            const frontend = this.storefrontFrontend(metadata);
            const endpointCodes = frontend ? Object.values(frontend.endpoints) : metadata.endpointCodes;
            if (!plainMap(metadata) || Object.keys(metadata).some(key =>
                !['endpointCodes', 'frontend', 'receivers', 'receiverOwner', 'registeredReceivers'].includes(key)) ||
                !Array.isArray(endpointCodes) || !endpointCodes.length || endpointCodes.length > 32 ||
                endpointCodes.some(code => !this.isStorefrontIdentifier(code)) || new Set(endpointCodes).size !== endpointCodes.length ||
                (receiverOwner !== undefined && !this.isStorefrontIdentifier(receiverOwner)) ||
                (registeredReceivers !== undefined && registeredReceivers !== true) ||
                [receivers, receiverOwner, registeredReceivers].filter(value => value !== undefined).length !== 1) {
                throw new TypeError('Invalid storefront CORS declaration for ' + source.name);
            }
            storefronts.set(source.name, { ...metadata, endpointCodes });
            for (const code of endpointCodes) {
                if (endpointOwners.has(code)) throw new TypeError('Ambiguous storefront CORS endpoint owner for ' + code);
                endpointOwners.set(code, source.name);
            }
        }
        if (!storefronts.size) return cors;

        const selectedStorefronts = runtime => {
            const direct = new Set([...runtime.explicitGroups, ...runtime.explicitModules]);
            const remote = new Set(runtime.remoteModules);
            const selected = new Set();
            for (const moduleName of runtime.modules) {
                if (remote.has(moduleName)) continue;
                const metadata = resolve(moduleName, runtime).metaData.nodics;
                if (storefronts.has(moduleName) && (metadata.kind !== 'group' || direct.has(moduleName))) selected.add(moduleName);
                // A selected application data pack can adopt its direct storefront group
                // while leaving that group's executable capabilities on another runtime.
                if (metadata.kind === 'content-pack') {
                    for (const selector of [].concat(metadata.extends || [])) {
                        const owner = resolveModuleExtension(selector, runtime);
                        if (typeof owner !== 'string') throw new TypeError('Invalid storefront package extension');
                        if (storefronts.has(owner)) selected.add(owner);
                    }
                }
            }
            return selected;
        };
        const local = selectedStorefronts(current);
        const selected = new Set(runtimes.flatMap(runtime => [...selectedStorefronts(runtime)]));
        const localModules = new Set(current.modules);
        const remoteModules = new Set(current.remoteModules);
        const targets = new Set(assignments.filter(assignment => assignment.server === current.server &&
            assignment.publication === current.publication && localModules.has(assignment.moduleName) &&
            !remoteModules.has(assignment.moduleName)).map(assignment => assignment.moduleName));
        const hasRegisteredReceiver = () => current.modules.some(moduleName => {
            if (remoteModules.has(moduleName)) return false;
            const runtime = resolve(moduleName, current).metaData.nodics.runtime;
            return runtime?.router === true && (runtime.ownership === 'runtimeLocal' || targets.has(moduleName));
        });
        const admitted = {};
        const unrestricted = new Set();
        const publicRoutes = {};
        const fullAdmission = code => { admitted[code] = true; unrestricted.add(code); };
        for (const moduleName of selected) {
            const metadata = storefronts.get(moduleName);
            if (metadata.registeredReceivers) {
                if (hasRegisteredReceiver()) for (const code of metadata.endpointCodes) fullAdmission(code);
                continue;
            }
            const receivers = metadata.receiverOwner === undefined ? metadata.receivers :
                resolve(resolveConfigurationModule(metadata.receiverOwner)).metaData.nodics.storefrontCors?.receivers;
            if (!Array.isArray(receivers) || !receivers.length || receivers.length > 64 || receivers.some(receiver =>
                !plainMap(receiver) || !this.isStorefrontIdentifier(receiver.moduleName) ||
                Object.keys(receiver).some(key => !['moduleName', 'publication', 'localOwner', 'publicRoutes'].includes(key)) ||
                !['OPERATIONAL', 'ONLINE', 'STAGED'].includes(receiver.publication) ||
                (receiver.localOwner !== undefined && typeof receiver.localOwner !== 'boolean') ||
                (receiver.publicRoutes !== undefined && (!Array.isArray(receiver.publicRoutes) ||
                    !receiver.publicRoutes.length || receiver.publicRoutes.length > 64 ||
                    new Set(receiver.publicRoutes).size !== receiver.publicRoutes.length ||
                    receiver.publicRoutes.some(route => typeof route !== 'string' ||
                        !/^[A-Za-z][A-Za-z0-9]{0,63}\.[A-Za-z][A-Za-z0-9]{0,63}$/.test(route)))))) {
                throw new TypeError('Invalid storefront CORS receivers for ' + moduleName);
            }
            for (const receiver of receivers) {
                const owner = resolveConfigurationModule(receiver.moduleName, current);
                if (receiver.publication !== current.publication || !targets.has(owner) ||
                    (receiver.localOwner && !local.has(moduleName))) continue;
                for (const code of metadata.endpointCodes) {
                    if (!receiver.publicRoutes) { fullAdmission(code); continue; }
                    admitted[code] = true;
                    const names = publicRoutes[code] ||= [];
                    for (const route of receiver.publicRoutes) {
                        const name = (owner + '_' + route.replace('.', '_')).toLowerCase();
                        if (!names.includes(name)) names.push(name);
                    }
                }
            }
        }
        const configuredCodes = new Set(Array.isArray(endpoints) ?
            endpoints.map(endpoint => endpoint?.code) : Object.keys(endpoints));
        const resolvedDefaults = { ...defaults };
        for (const code of new Set([...Object.keys(admitted), ...Object.keys(overrides)])) {
            const owner = endpointOwners.get(code);
            if (!owner || configuredCodes.has(code)) continue;
            const definition = readModuleProperty(owner, ['httpHardening', 'cors', 'originEndpointDefaults', code]);
            resolvedDefaults[code] = Object.hasOwn(defaults, code) ?
                (plainMap(definition) && plainMap(defaults[code]) ? { ...definition, ...defaults[code] } : defaults[code]) : definition;
        }
        for (const code of unrestricted) delete publicRoutes[code];
        return { ...cors, originEndpointDefaults: resolvedDefaults, originEndpointOverrides: { ...admitted, ...overrides },
            originEndpointPublicRoutes: publicRoutes };
    },

    /**
     * Resolves authored endpoints and selected Framework defaults to exact origins.
     * @param {Object} cors Effective layered CORS configuration.
     * @param {Object|null} [launchTls] Projected listener TLS settings for offline tooling.
     * @returns {Map<string, string>} Configured endpoint origins by code.
     * @throws {TypeError} When endpoint identities, overrides or addresses are malformed.
     */
    resolveCorsEndpointOrigins: function (cors, launchTls) {
        const endpoints = cors.originEndpoints || {};
        const endpointDefaults = cors.originEndpointDefaults || {};
        const overrides = cors.originEndpointOverrides === undefined ? {} : cors.originEndpointOverrides;
        const plainMap = value => value && typeof value === 'object' &&
            [Object.prototype, null].includes(Object.getPrototypeOf(value));
        if ((!Array.isArray(endpoints) && !plainMap(endpoints)) || !plainMap(endpointDefaults) || !plainMap(overrides)) {
            throw new TypeError('CORS endpoints and overrides require configured collections');
        }

        const entries = Array.isArray(endpoints)
            ? endpoints.map(endpoint => [endpoint && endpoint.code, endpoint])
            : Object.entries(endpoints);
        if (entries.length > 10000) throw new TypeError('CORS endpoint collection exceeds bounded limits');
        const origins = new Map();
        const originDefaults = cors.originDefaults || {};
        const addEndpoint = (code, endpoint) => {
            if (typeof code !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(code) ||
                ['constructor', 'prototype', '__proto__'].includes(code) || origins.has(code)) {
                throw new TypeError('CORS endpoints require distinct configured codes');
            }
            if (origins.size >= 10000) throw new TypeError('CORS endpoint collection exceeds bounded limits');
            origins.set(code, this.createCorsOrigin(endpoint, originDefaults, launchTls));
        };
        for (const [code, endpoint] of entries) addEndpoint(code, endpoint);
        for (const [code, enabled] of Object.entries(overrides)) {
            if (typeof enabled !== 'boolean' || (!origins.has(code) && !Object.hasOwn(endpointDefaults, code))) {
                throw new TypeError('CORS endpoint overrides require known codes and boolean values');
            }
            if (!origins.has(code)) addEndpoint(code, endpointDefaults[code]);
        }
        return origins;
    },

    /**
     * Resolves configured CORS endpoints and explicit origin lists without discovery or request input.
     * @param {Object} cors Effective layered CORS configuration.
     * @returns {Object} Independent allowedOrigins and deniedOrigins arrays; denials take precedence.
     * @throws {TypeError} When endpoint identities, overrides or origin declarations are malformed.
     */
    resolveCorsOrigins: function (cors) {
        const allowedOrigins = cors.allowedOrigins === undefined ? [] : cors.allowedOrigins;
        const deniedOrigins = cors.deniedOrigins === undefined ? [] : cors.deniedOrigins;
        if (![allowedOrigins, deniedOrigins].every(list => Array.isArray(list) && list.every(value => typeof value === 'string'))) {
            throw new TypeError('CORS explicit origins must be string arrays');
        }
        const allowed = new Set(allowedOrigins), denied = new Set(deniedOrigins);
        for (const [code, origin] of this.resolveCorsEndpointOrigins(cors)) {
            if (cors.originEndpointOverrides?.[code] === false) denied.add(origin);
            else if (!Object.hasOwn(cors.originEndpointPublicRoutes || {}, code)) allowed.add(origin);
        }
        return { allowedOrigins: [...allowed], deniedOrigins: [...denied] };
    },

    /**
     * Pairs the deployed storefront origins with their exact receiver-owned route registrations.
     * Two endpoint codes at the same origin share the same browser security principal.
     * @param {Object} cors Resolved receiver policy.
     * @returns {Map<string, Set<string>>} Scoped registrations for this receiver.
     */
    resolveScopedCorsOrigins: function (cors) {
        const scopes = new Map();
        if (!Object.keys(cors.originEndpointPublicRoutes || {}).length) return scopes;
        for (const [code, origin] of this.resolveCorsEndpointOrigins(cors)) {
            const names = cors.originEndpointPublicRoutes[code];
            if (!names) continue;
            if (!scopes.has(origin)) scopes.set(origin, new Set());
            for (const name of names) scopes.get(origin).add(name);
        }
        return scopes;
    },

    /**
     * Finds the first real Express route for the listener, method and pathname, in registration order.
     * The mounted router supplies its own compiled matchers including parameter and mount boundaries.
     * @param {Object[]} stack Express layers already bound to this listener.
     * @param {string} pathname Express request path without query or fragment.
     * @param {string} method Lowercase HTTP method.
     * @returns {Object|undefined} First matching method's Express Route, including unclaimed routes.
     */
    matchCorsRoute: function (stack, pathname, method) {
        for (const layer of stack || []) {
            if (!layer.route && !layer.handle?.stack) continue;
            const match = layer.regexp.exec(pathname);
            if (!match) continue;
            if (layer.route) {
                if (layer.route._handles_method(method)) return layer.route;
            } else {
                const remaining = layer.regexp.fast_slash ? pathname : '/' + pathname.slice(match[0].length).replace(/^\//, '');
                const route = this.matchCorsRoute(layer.handle.stack, remaining, method);
                if (route) return route;
            }
        }
        return undefined;
    },

    /**
     * Echoes bounded request correlation values as response metadata.
     *
     * @param {Object} req Express request.
     * @param {Object} res Express response.
     * @returns {void}
     */
    applyCorrelationHeaders: function (req, res) {
        if (!res || typeof res.setHeader !== 'function') return;
        let headers = req && req.headers || {};
        let requestId = String(headers['x-request-id'] || headers.requestid || '').trim();
        let correlationId = String(headers['x-correlation-id'] || headers.correlationid || requestId).trim();
        let safe = value => /^[A-Za-z0-9._:-]{1,128}$/.test(value);
        if (safe(requestId)) res.setHeader('X-Request-Id', requestId);
        if (safe(correlationId)) res.setHeader('X-Correlation-Id', correlationId);
    },

    /**
     * Resolves the response origin value for a CORS request.
     *
     * @param {string} requestOrigin Incoming request origin.
     * @param {Object} cors CORS policy.
     * @param {Object} [req] Bound Express request for operation-scoped origins.
     * @param {Set<string>} [routeNames] Owner route registrations available to this storefront.
     * @param {string} [method] Requested operation, including the browser preflight method.
     * @returns {string|undefined} Allowed origin header value.
     */
    resolveAllowedOrigin: function (requestOrigin, cors, req, routeNames, method) {
        const { allowedOrigins, deniedOrigins } = this.resolveCorsOrigins(cors);
        if (requestOrigin && deniedOrigins.indexOf(requestOrigin) >= 0) {
            return undefined;
        }
        if (routeNames) {
            if (!req?.app || !cors.allowedMethods?.includes(method) || typeof req.path !== 'string') return undefined;
            const bound = this.matchCorsRoute(req.app._router?.stack, req.path, method.toLowerCase())?.nodicsPublicOperation;
            if (!bound || !routeNames.has(bound.routerName)) return undefined;
            const route = NODICS.getRouter(bound.routerName, bound.moduleName);
            if (!route || route.active !== true || route.secured !== false || route.method !== method.toLowerCase() ||
                route.url !== bound.url || route.moduleName !== bound.moduleName || route.routerName !== bound.routerName ||
                route.controller !== bound.controller || route.operation !== bound.operation) return undefined;
            const exposure = SERVICE.DefaultRequestHandlerPipelineService;
            const category = exposure.getApiExposureCategory(route);
            return category && exposure.isApiExposureEnabled(category, { requireAdmission: true }) ? requestOrigin : undefined;
        }
        if (!requestOrigin || allowedOrigins.length === 0) {
            return undefined;
        }
        if (allowedOrigins.indexOf('*') >= 0) {
            return cors.allowCredentials ? requestOrigin : '*';
        }
        return allowedOrigins.indexOf(requestOrigin) >= 0 ? requestOrigin : undefined;
    },

    /**
     * Applies a list-valued response header.
     *
     * @param {Object} res Express response.
     * @param {string} headerName Header name.
     * @param {Array<string>} values Header values.
     * @returns {void}
     */
    setHeaderFromList: function (res, headerName, values) {
        if (values && values.length > 0) {
            res.setHeader(headerName, values.join(', '));
        }
    },

    /**
     * Applies a simple in-memory rate limit for the current process.
     *
     * @param {Object} req Express request.
     * @param {Object} res Express response.
     * @param {Object} rateLimit Rate-limit policy.
     * @returns {boolean} True when the request may continue.
     * @sideEffects Updates in-memory request counters and may write a 429 response.
     */
    applyRateLimit: function (req, res, rateLimit) {
        if (!rateLimit || !rateLimit.enabled) {
            return true;
        }
        if (rateLimit.skipOptions && String(req.method || '').toUpperCase() === 'OPTIONS') {
            return true;
        }
        let now = Date.now();
        const configuredWindow = rateLimit.windowMs === undefined ? httpDefaults.rateLimit.windowMs : rateLimit.windowMs;
        const windowMs = typeof configuredWindow === 'string' && configuredWindow.trim() ? Number(configuredWindow) : configuredWindow;
        if (!Number.isSafeInteger(windowMs) || windowMs <= 0) throw new RangeError("Invalid rate-limit window");
        const configuredMax = rateLimit.max === undefined ? httpDefaults.rateLimit.max : rateLimit.max;
        const max = typeof configuredMax === 'string' && configuredMax.trim() ? Number(configuredMax) : configuredMax;
        if (!Number.isSafeInteger(max) || max < 0) throw new RangeError('Invalid rate-limit maximum');
        if (max === 0) {
            return true;
        }
        let key = this.getRateLimitKey(req, rateLimit);
        this.requestCounters ??= new Map();
        if (this.nextRateLimitSweep === undefined || now >= this.nextRateLimitSweep) {
            for (const [identity, item] of this.requestCounters) {
                if (item.resetAt <= now) this.requestCounters.delete(identity);
            }
            this.nextRateLimitSweep = now + windowMs;
        }
        let counter = this.requestCounters.get(key);
        if (!counter || counter.resetAt <= now) {
            counter = {
                count: 0,
                resetAt: now + windowMs
            };
            this.requestCounters.set(key, counter);
        }
        counter.count += 1;
        if (typeof res.setHeader === 'function') {
            res.setHeader('X-RateLimit-Limit', String(max));
            res.setHeader('X-RateLimit-Remaining', String(Math.max(max - counter.count, 0)));
            res.setHeader('X-RateLimit-Reset', String(Math.ceil(counter.resetAt / 1000)));
        }
        if (counter.count > max) {
            res.statusCode = 429;
            if (typeof res.setHeader === 'function') {
                res.setHeader('Retry-After', String(Math.max(1, Math.ceil((counter.resetAt - now) / 1000))));
            }
            if (typeof res.json === 'function') {
                res.json({
                    code: 'ERR_RTR_00004',
                    responseCode: '429',
                    message: 'HTTP rate limit exceeded'
                });
            } else if (typeof res.end === 'function') {
                res.end('HTTP rate limit exceeded');
            }
            return false;
        }
        return true;
    },

    /**
     * Resolves the rate-limit identity with the receiver's Express proxy trust policy.
     *
     * @param {Object} req Express request.
     * @param {Object} rateLimit Rate-limit policy.
     * @returns {string} Rate-limit key.
     */
    getRateLimitKey: function (req, rateLimit) {
        const address = req.socket?.remoteAddress || req.connection?.remoteAddress;
        const identity = req.ip || address || 'unknown';
        const trust = req.app?.get?.('trust proxy fn');
        if (!address || typeof trust !== 'function' || !trust(address, 0)) return identity;
        for (const name of rateLimit.keyHeaders || []) {
            const header = String(name).toLowerCase();
            const value = req.headers?.[header];
            if (typeof value !== 'string' || !value.trim()) continue;
            // Express resolves the complete forwarded chain against the configured trusted hops.
            if (header === 'x-forwarded-for') return identity;
            return value.split(',')[0].trim() || identity;
        }
        return identity;
    },

    /**
     * Returns URL-encoded parser options from HTTP hardening configuration.
     *
     * @returns {Object} URL-encoded parser options.
     */
    getUrlencodedParserOptions: function () {
        let policy = this.getPolicy();
        return (policy.body && policy.body.urlencoded) || { extended: httpDefaults.body.urlencoded.extended };
    },

    /**
     * Returns JSON parser options from HTTP hardening configuration.
     *
     * @returns {Object} JSON parser options.
     */
    getJsonParserOptions: function () {
        let policy = this.getPolicy();
        return (policy.body && policy.body.json) || {};
    },

    /**
     * Returns text parser options from HTTP hardening configuration.
     *
     * @returns {Object} Text parser options.
     */
    getTextParserOptions: function () {
        let policy = this.getPolicy();
        return (policy.body && policy.body.text) || {};
    }
};
