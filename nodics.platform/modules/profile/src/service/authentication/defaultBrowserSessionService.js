/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const crypto = require('crypto');

/**
 * @module nodics.platform/modules/profile/src/service/authentication/defaultBrowserSessionService
 * @description Owns Profile browser refresh cookies, CSRF validation, rotation, and logout.
 * @layer service
 * @owner profile
 * @override Projects may layer cookie policy while preserving HttpOnly refresh, exact-origin, CSRF, and rotation guarantees.
 */
module.exports = {
    /** Switches explicitly from Employee refresh proof to distinct Customer cookies with exact origin/CSRF; both namespaces clear on uncertainty. @param {Object} request Reviewed participation revision. @returns {Promise<Object>} Memory-only customer access result. */
    switchParticipation: async function (request) {
        const employee = this.config({
                ...request,
                browserSessionPrincipalType: 'Employee',
            }),
            customerRequest = {
                ...request,
                browserSessionPrincipalType: 'Customer',
            },
            customer = this.config(customerRequest);
        if (
            new Set([
                employee.refreshCookieName,
                employee.csrfCookieName,
                customer.refreshCookieName,
                customer.csrfCookieName,
            ]).size !== 4 ||
            !request.httpResponse?.getHeader
        )
            throw new CLASSES.NodicsError('ERR_AUTH_00001');
        this.validateOrigin(request, employee);
        this.validateOrigin(customerRequest, customer);
        const cookies = this.cookies(request);
        this.validateCsrf(request, employee, cookies);
        const clearBoth = () => {
            this.clear(request, employee);
            const first = request.httpResponse.getHeader('Set-Cookie');
            this.clear(customerRequest, customer);
            request.httpResponse.setHeader('Set-Cookie', [
                ...first,
                ...request.httpResponse.getHeader('Set-Cookie'),
            ]);
        };
        let tokens;
        try {
            tokens =
                await SERVICE.DefaultAuthenticationProviderService.switchCustomerParticipationContext(
                    {
                        ...request,
                        body: request.httpRequest?.body || request.body || {},
                        refreshToken: cookies[employee.refreshCookieName],
                    },
                );
            await this.revokePreviousRefreshToken(
                cookies[customer.refreshCookieName],
            );
            this.clear(request, employee);
            const first = request.httpResponse.getHeader('Set-Cookie');
            this.write(
                customerRequest,
                tokens.refreshToken,
                crypto.randomBytes(32).toString('base64url'),
                customer,
            );
            request.httpResponse.setHeader('Set-Cookie', [
                ...first,
                ...request.httpResponse.getHeader('Set-Cookie'),
            ]);
            return {
                authToken: tokens.authToken,
                loginId: tokens.loginId,
                enterpriseCode: tokens.enterpriseCode,
            };
        } catch (error) {
            try {
                if (tokens?.refreshToken)
                    await SERVICE.DefaultAuthenticationProviderService.removeToken(
                        CONFIG.get('profileModuleName') || 'profile',
                        tokens.refreshToken,
                    );
            } finally {
                clearBoth();
            }
            throw error;
        }
    },
    /** Switches only after exact-origin/CSRF validation; uncertain issuance clears cookies and never exposes refresh proof. @param {Object} request Secured browser command. @returns {Promise<Object>} Memory-only access result. */
    switchEnterprise: async function (request) {
        const config = this.config(request);
        this.validateOrigin(request, config);
        const cookies = this.cookies(request);
        this.validateCsrf(request, config, cookies);
        let tokens;
        try {
            tokens =
                await SERVICE.DefaultAuthenticationProviderService.switchEnterpriseContext(
                    {
                        ...request,
                        body: request.httpRequest?.body || request.body || {},
                        refreshToken: cookies[config.refreshCookieName],
                    },
                );
            this.write(
                request,
                tokens.refreshToken,
                crypto.randomBytes(32).toString('base64url'),
                config,
            );
            return {
                authToken: tokens.authToken,
                loginId: tokens.loginId,
                enterpriseCode: tokens.enterpriseCode,
            };
        } catch (error) {
            try {
                if (tokens?.refreshToken)
                    await SERVICE.DefaultAuthenticationProviderService.removeToken(
                        CONFIG.get('profileModuleName') || 'profile',
                        tokens.refreshToken,
                    );
            } finally {
                this.clear(request, config);
            }
            throw error;
        }
    },
    /** Recognizes a local plaintext browser request using the registered Express transport and its socket peer. */
    isLoopbackHttpRequest: function (request, origin) {
        const http = request?.httpRequest;
        const loopbackHosts = ['localhost', '127.0.0.1', '[::1]', '::1'];
        const loopbackPeers = ['127.0.0.1', '::1', '::ffff:127.0.0.1'];
        return origin.protocol === 'http:' && loopbackHosts.includes(origin.hostname) &&
            http?.protocol === 'http' && http.secure !== true && http.socket?.encrypted !== true &&
            loopbackHosts.includes(http.hostname) && loopbackPeers.includes(http.socket?.remoteAddress);
    },
    /** Resolves request-scoped cookie policy without mutating configuration. Explicit local HTTP loopback support retains Secure cookies for HTTPS; origin authorization remains mandatory. */
    config: function (request) {
        const customer = request?.browserSessionPrincipalType === 'Customer';
        const key = customer ? 'profileCustomerBrowserSession' : 'profileBrowserSession';
        const category = customer ? 'profileCustomerBrowserSession' : 'profileEmployeeBrowserSession';
        let config = CONFIG.get(key) || {};
        const exposure = typeof SERVICE !== 'undefined' && SERVICE.DefaultRequestHandlerPipelineService;
        const admitted = typeof exposure?.isApiExposureEnabled === 'function'
            ? exposure.isApiExposureEnabled(category, { requireAdmission: true })
            : config.enabled === true;
        if (!admitted) {
            throw new CLASSES.NodicsError(
                'ERR_AUTH_00001',
                'Browser sessions are disabled',
            );
        }
        if (config.secure === true && config.allowInsecureLoopback === true) {
            const origin = request?.httpRequest?.headers?.origin;
            try {
                const parsed = new URL(origin);
                if (this.isLoopbackHttpRequest(request, parsed)) {
                    config = Object.assign({}, config, { secure: false });
                }
            } catch (_) {
                /* Origin validation below rejects missing or invalid origins. */
            }
        }
        let names = [config.refreshCookieName, config.csrfCookieName];
        let sameSite = ['Strict', 'Lax', 'None'];
        if (
            names.some(
                (name) =>
                    typeof name !== 'string' ||
                    !/^[A-Za-z0-9_-]{1,64}$/.test(name),
            ) ||
            names[0] === names[1] ||
            typeof config.cookiePath !== 'string' ||
            !config.cookiePath.startsWith('/') ||
            typeof config.csrfCookiePath !== 'string' ||
            !config.csrfCookiePath.startsWith('/') ||
            !sameSite.includes(config.sameSite) ||
            !Number.isInteger(config.maximumAgeSeconds) ||
            config.maximumAgeSeconds < 60 ||
            typeof config.secure !== 'boolean' ||
            (config.allowInsecureLoopback !== undefined &&
                typeof config.allowInsecureLoopback !== 'boolean') ||
            (config.sameSite === 'None' && config.secure !== true)
        ) {
            throw new CLASSES.NodicsError(
                'ERR_AUTH_00001',
                'Browser session configuration is invalid',
            );
        }
        return config;
    },

    /** Parses request cookies into a decoded name-value map. */
    cookies: function (request) {
        let header =
            (request.httpRequest &&
                request.httpRequest.headers &&
                request.httpRequest.headers.cookie) ||
            '';
        return String(header)
            .split(';')
            .reduce((result, item) => {
                let index = item.indexOf('=');
                if (index > 0) {
                    let name = item.slice(0, index).trim();
                    let value = item.slice(index + 1).trim();
                    if (name) {
                        try {
                            result[name] = decodeURIComponent(value);
                        } catch (error) {
                            throw new CLASSES.NodicsError(
                                'ERR_AUTH_00001',
                                'Browser session cookie is invalid',
                            );
                        }
                    }
                }
                return result;
            }, {});
    },

    /** Enforces the configured credentialed browser origin policy. */
    validateOrigin: function (request, config) {
        let origin =
            request.httpRequest &&
            request.httpRequest.headers &&
            request.httpRequest.headers.origin;
        let cors =
            (CONFIG.get('httpHardening') && CONFIG.get('httpHardening').cors) ||
            {};
        const policy =
            SERVICE.DefaultHttpHardeningService.resolveCorsOrigins(cors);
        if (
            cors.enabled !== true ||
            cors.allowCredentials !== true ||
            !origin ||
            policy.deniedOrigins.includes(origin) ||
            policy.allowedOrigins.includes('*') ||
            !policy.allowedOrigins.includes(origin)
        ) {
            throw new CLASSES.NodicsError(
                'ERR_AUTH_00001',
                'Browser session origin is not allowed',
            );
        }
        let parsed;
        try {
            parsed = new URL(origin);
        } catch (error) {
            throw new CLASSES.NodicsError(
                'ERR_AUTH_00001',
                'Browser session origin is invalid',
            );
        }
        if (config.secure !== true && !this.isLoopbackHttpRequest(request, parsed)) {
            throw new CLASSES.NodicsError(
                'ERR_AUTH_00001',
                'Non-secure browser cookies are allowed only for loopback HTTP development',
            );
        }
        if (config.secure === true && parsed.protocol !== 'https:') {
            throw new CLASSES.NodicsError(
                'ERR_AUTH_00001',
                'Secure browser sessions require an HTTPS origin',
            );
        }
    },

    /** Compares two bounded security values in constant time. */
    equal: function (left, right) {
        if (!left || !right) return false;
        let a = Buffer.from(String(left));
        let b = Buffer.from(String(right));
        return a.length === b.length && crypto.timingSafeEqual(a, b);
    },

    /** Validates the double-submit CSRF token for a browser-session request. */
    validateCsrf: function (request, config, cookies) {
        let header =
            request.httpRequest &&
            request.httpRequest.headers &&
            request.httpRequest.headers['x-csrf-token'];
        if (!this.equal(header, cookies[config.csrfCookieName])) {
            throw new CLASSES.NodicsError(
                'ERR_AUTH_00001',
                'Browser session CSRF validation failed',
            );
        }
    },

    /** Serializes one browser cookie using the supplied security attributes. */
    cookie: function (name, value, options) {
        let parts = [
            name + '=' + encodeURIComponent(value),
            'Path=' + options.path,
            'SameSite=' + options.sameSite,
            'Max-Age=' + String(options.maximumAgeSeconds),
        ];
        if (options.httpOnly) parts.push('HttpOnly');
        if (options.secure) parts.push('Secure');
        return parts.join('; ');
    },

    /** Writes rotated refresh and CSRF cookies to the response. */
    write: function (request, refreshToken, csrfToken, config) {
        request.httpResponse.setHeader('Cache-Control', 'no-store');
        request.httpResponse.setHeader('Set-Cookie', [
            this.cookie(config.refreshCookieName, refreshToken, {
                path: config.cookiePath,
                sameSite: config.sameSite,
                maximumAgeSeconds: config.maximumAgeSeconds,
                httpOnly: true,
                secure: config.secure,
            }),
            this.cookie(config.csrfCookieName, csrfToken, {
                path: config.csrfCookiePath,
                sameSite: config.sameSite,
                maximumAgeSeconds: config.maximumAgeSeconds,
                httpOnly: false,
                secure: config.secure,
            }),
        ]);
    },

    /** Expires browser-session cookies without retaining credential material. */
    clear: function (request, config) {
        request.httpResponse.setHeader('Cache-Control', 'no-store');
        request.httpResponse.setHeader('Set-Cookie', [
            this.cookie(config.refreshCookieName, '', {
                path: config.cookiePath,
                sameSite: config.sameSite,
                maximumAgeSeconds: 0,
                httpOnly: true,
                secure: config.secure,
            }),
            this.cookie(config.csrfCookieName, '', {
                path: config.csrfCookiePath,
                sameSite: config.sameSite,
                maximumAgeSeconds: 0,
                httpOnly: false,
                secure: config.secure,
            }),
        ]);
    },

    /**
     * Revokes a previous browser refresh token when it still exists.
     * A cache miss means the token was already expired, consumed, or lost with
     * an in-memory development runtime restart. Every other lookup or
     * revocation failure remains fail-closed.
     */
    revokePreviousRefreshToken: function (token) {
        if (!token) return Promise.resolve(false);
        let authentication = SERVICE.DefaultAuthenticationProviderService;
        let moduleName = CONFIG.get('profileModuleName') || 'profile';
        return authentication
            .consumeToken(moduleName, token)
            .then(() => true)
            .catch((error) => {
                if (error && error.code === 'ERR_CACHE_00001') return false;
                throw error;
            });
    },

    /**
     * Converts a missing browser refresh session into a normal unauthenticated
     * browser state without overwriting a concurrent rotation's cookies.
     * The same miss can represent expiry, restart or another request consuming
     * the proof. Only explicit logout owns cookie cleanup on this stale result.
     */
    handleMissingRefreshSession: function (request, config, error) {
        if (error && error.code === 'ERR_CACHE_00001') {
            request.httpResponse.setHeader('Cache-Control', 'no-store');
            return {
                restored: false,
                reason: 'BROWSER_SESSION_UNAVAILABLE',
            };
        }
        throw error;
    },

    /** Starts a browser session after origin validation and token rotation. */
    start: function (request, tokens) {
        let config = this.config(request);
        this.validateOrigin(request, config);
        if (!tokens || !tokens.authToken || !tokens.refreshToken) {
            throw new CLASSES.NodicsError(
                'ERR_AUTH_00001',
                'Browser session tokens are invalid',
            );
        }
        let existingRefreshToken =
            this.cookies(request)[config.refreshCookieName];
        let revoke = this.revokePreviousRefreshToken(existingRefreshToken);
        return revoke.then(() => {
            let csrfToken = crypto.randomBytes(32).toString('base64url');
            this.write(request, tokens.refreshToken, csrfToken, config);
            return {
                authToken: tokens.authToken,
                loginId: request.loginId,
            };
        });
    },

    /** Restores a browser session through the Profile-owned refresh contract. */
    restore: function (request) {
        let config = this.config(request);
        this.validateOrigin(request, config);
        let cookies = this.cookies(request);
        this.validateCsrf(request, config, cookies);
        if (!cookies[config.refreshCookieName]) {
            throw new CLASSES.NodicsError(
                'ERR_AUTH_00001',
                'Browser session is unavailable',
            );
        }
        return SERVICE.DefaultAuthenticationProviderService.rotateRefreshToken({
            refreshToken: cookies[config.refreshCookieName],
            entCode: request.entCode,
            type: request.browserSessionPrincipalType || 'Employee',
        })
            .then((tokens) => {
                let csrfToken = crypto.randomBytes(32).toString('base64url');
                this.write(request, tokens.refreshToken, csrfToken, config);
                return {
                    authToken: tokens.authToken,
                    loginId: tokens.loginId,
                };
            })
            .catch((error) => {
                return this.handleMissingRefreshSession(request, config, error);
            });
    },

    /** Revokes the refresh credential and clears the browser session. */
    logout: function (request) {
        let config = this.config(request);
        this.validateOrigin(request, config);
        let cookies = this.cookies(request);
        const csrfHeader = request.httpRequest?.headers?.['x-csrf-token'];
        // Another same-host application may already have ended this shared
        // session. No credential means no revocation; do not expire a newer
        // concurrent session with a Set-Cookie response to this absent one.
        if (!Object.hasOwn(cookies, config.refreshCookieName) &&
            !Object.hasOwn(cookies, config.csrfCookieName) &&
            (csrfHeader === undefined || csrfHeader === '')) {
            request.httpResponse.setHeader('Cache-Control', 'no-store');
            return Promise.resolve(true);
        }
        this.validateCsrf(request, config, cookies);
        let refreshToken = cookies[config.refreshCookieName];
        let operation = refreshToken
            ? SERVICE.DefaultAuthenticationProviderService.removeToken(
                  CONFIG.get('profileModuleName') || 'profile',
                  refreshToken,
              )
            : Promise.resolve();
        return operation.then(() => {
            this.clear(request, config);
            return true;
        });
    },
};
