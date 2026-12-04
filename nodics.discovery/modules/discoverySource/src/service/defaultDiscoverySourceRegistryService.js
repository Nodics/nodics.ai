/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module discoverySource/service/defaultDiscoverySourceRegistryService
 * @description Registers and resolves domain-owned Discovery source providers.
 * @layer service
 * @owner discoverySource
 * @override A later active module can extend DefaultDiscoverySourceRegistryService through the service loader using the same artifact name.
 */
module.exports = {
    providers: {},

    /** Builds an unambiguous registry key from the two opaque identifiers. */
    providerKey: function (ownerType, sourceCode) {
        if (typeof ownerType !== 'string' || !ownerType || typeof sourceCode !== 'string' || !sourceCode) return undefined;
        const escapePart = value => value.replaceAll('%', '%25').replaceAll(':', '%3A');
        return escapePart(ownerType) + ':' + escapePart(sourceCode);
    },

    /** Registers a provider by owner type and source code. @param {string} ownerType Domain owner type. @param {string} sourceCode Source code. @param {Object} provider Provider implementation. @returns {boolean} Registration result. */
    register: function (ownerType, sourceCode, provider) {
        const key = this.providerKey(ownerType, sourceCode);
        if (!key || !provider) throw new Error('Discovery source provider registration requires owner type, source code, and provider');
        this.providers[key] = provider;
        return true;
    },

    /** Resolves a registered provider. @param {string} ownerType Domain owner type. @param {string} sourceCode Source code. @returns {Object|undefined} Provider. */
    resolve: function (ownerType, sourceCode) {
        const key = this.providerKey(ownerType, sourceCode);
        return key && Object.hasOwn(this.providers, key) ? this.providers[key] : undefined;
    }
};
