/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module rulesCore/src/service/defaultRulePropertyCatalogueRegistryService
 * @description Registers server-owned consumer property-catalogue providers without embedding domain semantics in Rules Engine.
 * @layer service
 * @owner rulesCore
 * @override A later active module can extend DefaultRulePropertyCatalogueRegistryService through the service loader using the same artifact name.
 */
module.exports = {
    providers: {},

    /**
     * Register an owner’s property catalogue provider.
     * @param {string} code Owner identifier.
     * @param {*} provider Property catalogue implementation.
     * @returns {boolean}
     * @throws {Error} Rule property provider must expose getCatalogue and resolveProperty.
     */
    registerProvider: function (code, provider) {
        if (
            typeof code !== 'string' ||
            !code.trim() ||
            !provider ||
            typeof provider.getCatalogue !== 'function' ||
            typeof provider.resolveProperty !== 'function'
        ) {
            throw new Error('Rule property provider must expose getCatalogue and resolveProperty');
        }
        if (Object.hasOwn(this.providers, code) && this.providers[code] !== provider) {
            throw new Error('Rule property provider is already registered: ' + code);
        }
        if (!Object.hasOwn(this.providers, code))
            Object.defineProperty(this.providers, code, {
                value: provider,
                enumerable: true,
                writable: true,
                configurable: true,
            });
        return true;
    },

    /**
     * Require the provider registered for this code.
     * @param {string} code Owner identifier.
     * @returns {Object}
     */
    getProvider: function (code) {
        let provider = Object.hasOwn(this.providers, code) ? this.providers[code] : undefined;
        if (!provider) throw new Error('Rule property provider is unavailable: ' + code);
        return provider;
    },

    /**
     * Read available fields in the supplied authoring context.
     * @param {string} code Owner identifier.
     * @param {Object} context Owner dependencies and caller scope.
     * @returns {Object}
     */
    getCatalogue: function (code, context) {
        return this.getProvider(code).getCatalogue(context || {});
    },

    /**
     * Ask the selected owner for the primary property evidence.
     * @param {string} code Owner identifier.
     * @param {Object} request Rules request in the caller’s scope.
     * @returns {Object|undefined}
     */
    resolveProperty: function (code, request) {
        return this.getProvider(code).resolveProperty(request || {});
    },

    /**
     * Obtain fallback evidence only when the provider supports it.
     * @param {string} code Owner identifier.
     * @param {Object} request Rules request in the caller’s scope.
     * @returns {Object|undefined}
     */
    resolveFallback: function (code, request) {
        let provider = this.getProvider(code);
        return typeof provider.resolveFallback === 'function'
            ? provider.resolveFallback(request || {})
            : { available: false };
    },

    /**
     * Read owner-supplied choices when the field supports enumeration.
     * @param {string} code Owner identifier.
     * @param {Object} request Rules request in the caller’s scope.
     * @returns {*}
     */
    resolveAllowedValues: function (code, request) {
        let provider = this.getProvider(code);
        return typeof provider.resolveAllowedValues === 'function' ? provider.resolveAllowedValues(request || {}) : [];
    },

    /**
     * Clear registered property providers for a fresh registration cycle.
     * @returns {void}
     */
    reset: function () {
        this.providers = {};
    },
};
