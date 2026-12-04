/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
/** @module localizationCore/service/DefaultLocalizationConfiguredContributionService @description Imports module service contributions while retaining layered configuration as migration compatibility. @layer service @owner localizationCore @override Modules contribute through concrete owner services. */
module.exports = {
    /** Discovers concrete module providers and this tenant's compatible layered contribution inputs. */
    getContributions: function (tenant) {
        const configured = CONFIG.get('localizationContributions', tenant) || {};
        const contributions = new Map(Object.entries(configured));
        for (const name of Object.keys(SERVICE).sort()) {
            const provider = SERVICE[name];
            if (typeof provider?.getLocalizationContribution !== 'function') continue;
            const document = provider.getLocalizationContribution();
            if (!document?.ownerModule) throw this.error('ERR_LOC_00004', 'Localization service contribution owner is required');
            if (contributions.has(document.ownerModule)) throw this.error('ERR_LOC_00004', 'Duplicate localization contribution owner ' + document.ownerModule);
            contributions.set(document.ownerModule, document);
        }
        return Object.fromEntries(contributions);
    },

    /** Resolves each owner once and delegates the admitted documents to the selected tenant's import service. */
    importAll: async function (request) {
        if (typeof request?.tenant !== 'string' || !request.tenant) throw this.error('ERR_LOC_00002', 'Tenant is required');
        const configured = this.getContributions(request.tenant);
        const owners = Object.keys(configured).sort();
        for (const owner of owners) {
            if (configured[owner]?.ownerModule !== owner) throw this.error('ERR_LOC_00004', 'Configured localization contribution owner mismatch');
        }
        const results = [];
        for (const ownerModule of owners) {
            const entries = await SERVICE.DefaultLocalizationImportExportService.importContribution(configured[ownerModule], request);
            results.push({ ownerModule, keyCount: entries.length });
        }
        return Object.freeze(results);
    },
    /** Creates a stable contribution error. */ error: function (code, message) { let error = typeof CLASSES !== 'undefined' && CLASSES.NodicsError ? new CLASSES.NodicsError(code, message) : new Error(message); error.code = error.code || code; return error; }
};
