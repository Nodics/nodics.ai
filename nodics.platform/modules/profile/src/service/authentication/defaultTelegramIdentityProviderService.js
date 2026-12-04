/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const crypto = require('node:crypto');

/**
 * @module profile/service/defaultTelegramIdentityProviderService
 * @description Verifies Telegram Mini App launch assertions using server-configured credentials; returns minimized identity facts and never issues tokens.
 * @owner profile @layer service
 * @override Later provider modules may replace verification while retaining cryptographic proof, application binding and bounded freshness. No network or persistence side effects.
 */
module.exports = {
    /** Rejects untrusted assertions without echoing personal data or credentials. */
    invalid: function () { throw new CLASSES.NodicsError('ERR_PROFILE_EXTERNAL_ASSERTION'); },

    /** Extracts a credential value from a layered store entry. */
    valueFromStore: function (store, reference) {
        const entry = store && reference ? store[reference] : undefined;
        if (typeof entry === 'string') return entry;
        if (entry && typeof entry.value === 'string') return entry.value;
        if (entry && typeof entry.token === 'string') return entry.token;
        return undefined;
    },

    /** Resolves the Telegram credential from runtime, secure, application, policy, or generic layers. */
    configuredCredential: function (application, policy, tenant) {
        const config = typeof CONFIG !== 'undefined' && typeof CONFIG.get === 'function' ? CONFIG : undefined;
        const reference = application.credentialReference || application.secretEnvironmentVariable,
            runtime = config ? config.get('runtimeConfiguration', tenant) : undefined,
            secure = config ? config.get('secureConfiguration', tenant) : undefined,
            generic = config ? config.get('credentials', tenant) : undefined;
        const token = this.valueFromStore(runtime?.credentials, reference) ||
            this.valueFromStore(secure?.credentials, reference) ||
            this.valueFromStore(application.credentials, reference) ||
            this.valueFromStore(policy.credentials, reference) ||
            this.valueFromStore(generic, reference);
        return { reference, token };
    },

    /** Reads the optional launch input for the sole active default-tenant bot alias. */
    resolveLaunchValue: async function (reference, tenant, definition) {
        const enrollment = SERVICE.DefaultExternalApplicationEnrollmentService;
        const runtime = SERVICE.DefaultRuntimeCredentialService;
        if (!reference || !definition || !runtime || !enrollment ||
            !tenant || tenant !== CONFIG.get('defaultTenant')) return undefined;
        const selectedReference = await enrollment.resolveTelegramCredentialReference(tenant, { activeOnly: true });
        return runtime.resolveLaunchValue({ reference, selectedReference, tenant, definition });
    },

    /** Resolves governed sources before the capability's scoped launch fallback. */
    resolveCredential: async function (application, policy, tenant) {
        const credential = this.configuredCredential(application, policy, tenant);
        if (!credential.token) {
            credential.token = await this.resolveLaunchValue(
                credential.reference, tenant, policy.providers?.TELEGRAM?.launchCredential
            );
        }
        return credential;
    },

    /** Verifies a bounded signed assertion against a configured bot. @param {object} options Provider configuration, proof and policy. @returns {object} Stable provider subject and consent facts; throws on failure. */
    verify: function ({ proof, application, policy, tenant, credential }) {
        const { token } = credential || this.configuredCredential(application, policy || {}, tenant);
        if (!token || !/^\d+:[^\s]+$/.test(token)) {
            let error = new CLASSES.NodicsError('ERR_PROFILE_TELEGRAM_CONFIGURATION_REQUIRED');
            error.runtimeConfigurationStatus = 'UNCONFIGURED';
            throw error;
        }
        if (typeof proof !== 'string' || !proof || proof.length > policy.maximumAssertionCharacters) return this.invalid();
        const params = new URLSearchParams(proof), keys = [...params.keys()];
        if (new Set(keys).size !== keys.length) return this.invalid();
        const hash = params.get('hash');
        if (!/^[a-f0-9]{64}$/i.test(hash || '')) return this.invalid();
        params.delete('hash');
        const check = [...params.entries()].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([key,value]) => key + '=' + value).join('\n');
        const secret = crypto.createHmac('sha256', 'WebAppData').update(token).digest();
        const expected = crypto.createHmac('sha256', secret).update(check).digest();
        if (!crypto.timingSafeEqual(expected, Buffer.from(hash, 'hex'))) return this.invalid();
        const at = Number(params.get('auth_date')), now = Math.floor(Date.now()/1000);
        if (!Number.isSafeInteger(at) || at <= 0 || at > now + policy.clockSkewSeconds || now - at > policy.maximumAssertionAgeSeconds) return this.invalid();
        let user; try { user = JSON.parse(params.get('user')); } catch { return this.invalid(); }
        if (!user || !Number.isSafeInteger(user.id) || user.id <= 0 || user.is_bot === true) return this.invalid();
        return { subject: String(user.id), applicationSubject: token.split(':')[0], authenticatedAt: at, allowsWrite: user.allows_write_to_pm === true };
    }
};
