/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
/** @module localizationCore/service/DefaultLocalizationMachineTranslationService @description Produces non-publishing translation suggestions through memory then an optional provider adapter. @layer service @owner localizationCore @override Projects select provider services through layered configuration. */
module.exports = {
    /** Returns an exact memory match or a bounded provider suggestion with provenance. */
    suggest: async function (request) {
        if (typeof request?.tenant !== 'string' || !request.tenant ||
            (request.authData?.tenant !== undefined && request.authData.tenant !== request.tenant) ||
            typeof request.sourceMessage !== 'string' || !request.sourceMessage ||
            typeof request.targetLocale !== 'string' || !/^[A-Za-z0-9_.-]{1,64}$/.test(request.targetLocale)) {
            throw this.error('ERR_LOC_00002', 'Translation suggestion scope is invalid');
        }
        const tenant = request.tenant;
        const authority = CONFIG.get('localization', tenant)?.authority;
        SERVICE.DefaultLocalizationMessageValidationService.validate(request.sourceMessage, request.parameters || [], request.tenant);
        const memory = authority?.translationMemoryEnabled === true &&
            await SERVICE.DefaultLocalizationTranslationMemoryPortService.find(request);
        const current = CONFIG.get('localization', tenant)?.authority;
        if (request.tenant !== tenant || request.authData?.tenant !== undefined && request.authData.tenant !== tenant)
            throw this.error('ERR_LOC_00002', 'Translation suggestion scope is invalid');
        if (memory && current?.translationMemoryEnabled === true) {
            SERVICE.DefaultLocalizationMessageValidationService.validate(memory.targetMessage, request.parameters || [], request.tenant);
            return Object.freeze({ message: memory.targetMessage, source: 'MEMORY', confidence: 1, publishable: false });
        }
        const name = current?.machineTranslationProviderService;
        const provider = current?.machineTranslationEnabled === true && name && SERVICE[name];
        if (!provider || typeof provider.suggest !== 'function') throw this.error('ERR_LOC_00007', 'Machine translation provider is unavailable');
        const suggestion = await provider.suggest(request);
        const observed = CONFIG.get('localization', tenant)?.authority;
        if (request.tenant !== tenant || request.authData?.tenant !== undefined && request.authData.tenant !== tenant ||
            observed?.machineTranslationEnabled !== true || observed.machineTranslationProviderService !== name || SERVICE[name] !== provider)
            throw this.error('ERR_LOC_00007', 'Machine translation provider is unavailable');
        SERVICE.DefaultLocalizationMessageValidationService.validate(suggestion?.message, request.parameters || [], request.tenant);
        return Object.freeze({ message: suggestion.message, source: 'MACHINE', provider: suggestion.provider,
            confidence: suggestion.confidence, publishable: false });
    },
    /** Creates a stable provider error. */
    error: function (code, message) { let error = typeof CLASSES !== 'undefined' && CLASSES.NodicsError ? new CLASSES.NodicsError(code, message) : new Error(message); error.code = error.code || code; return error; }
};
