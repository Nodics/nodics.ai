/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nService/utils/utils
 * @description Resolves explicit module client selectors from their implementing owner and deployment overrides and checks bounded module response envelopes.
 * @layer module
 * @owner nService
 * @override Project modules may add or replace service utilities in later module layers.
 */
module.exports = {
    /**
     * Keeps the logical client explicit for lease scoring and cold endpoint selection.
     * @param {string} moduleName Logical receiver fixed by the calling capability.
     * @param {Object} settings Reviewed transport settings, optionally selecting a different client.
     * @returns {Object|undefined} The module and effective connection, or undefined for invalid input.
     */
    getModuleClientTarget: function (moduleName, settings) {
        if (typeof moduleName !== 'string' || !moduleName || !settings || typeof settings !== 'object' || Array.isArray(settings)) return undefined;
        const connectionName = Object.hasOwn(settings, 'connectionName') ? settings.connectionName : moduleName;
        if (typeof connectionName !== 'string' || !connectionName || connectionName !== connectionName.trim()) return undefined;
        return { moduleName, connectionName };
    },
    /** Verifies one module reply without interpreting its business payload or a permitted null result. */
    isAcknowledgedModuleResponse: function (value) {
        return Boolean(value && typeof value === 'object' && value.failed !== true && value.success !== false &&
            value.acknowledged !== false && !value.error && !/^ERR_/.test(value.code || '') &&
            (value.errors === undefined || (Array.isArray(value.errors) && !value.errors.length)) &&
            !(Object.hasOwn(value, 'data') && Object.hasOwn(value, 'result')));
    },
    /** Selects the fixed result envelope acknowledged by the original module operation, preserving an explicit null. */
    confirmedModuleResult: function (value, expectedCode) {
        if (typeof expectedCode !== 'string' || !/^SUC_/.test(expectedCode) ||
            !module.exports.isAcknowledgedModuleResponse(value) || value.code !== expectedCode ||
            !Object.hasOwn(value, 'result')) return undefined;
        if (value.responseCode !== undefined && !((typeof value.responseCode === 'string' ||
            Number.isInteger(value.responseCode)) && /^2[0-9]{2}$/.test(value.responseCode))) return undefined;
        const result = value.result;
        return result === null || module.exports.isAcknowledgedModuleResponse(result) ? result : undefined;
    },
    /**
     * Reads one unambiguous payload from bounded data/result envelopes; preserves terminal business state.
     * @param {*} value Original module response, including all transport acknowledgements.
     * @param {number} maximumEnvelopes Maximum wrapper count permitted by the consuming owner.
     * @returns {Object|undefined} Terminal payload, or undefined for a refused, ambiguous or excessive response.
     */
    confirmedModuleResponsePayload: function (value, maximumEnvelopes) {
        if (!Number.isSafeInteger(maximumEnvelopes) || maximumEnvelopes < 0) return undefined;
        for (let depth = 0; depth <= maximumEnvelopes; depth++) {
            if (!module.exports.isAcknowledgedModuleResponse(value)) return undefined;
            const data = Object.hasOwn(value, 'data'), result = Object.hasOwn(value, 'result');
            if (!data && !result) return value;
            value = data ? value.data : value.result;
        }
        return undefined;
    }
};
