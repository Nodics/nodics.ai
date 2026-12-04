/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
/** @module localizationCore/service/DefaultLocalizationImportExportService @description Imports validated module key contributions and exports bounded translation work packages through the repository port. @layer service @owner localizationCore @override File/provider transports may vary but cannot bypass validation or tenant scope. */
module.exports = {
    /** Validates and idempotently upserts key definitions. */ importContribution: async function (document, request) { if (!request || !request.tenant) throw this.error('ERR_LOC_00002', 'Tenant is required'); let normalized = SERVICE.DefaultLocalizationContributionService.validate(document, request.tenant); return SERVICE.DefaultLocalizationReleaseManagementService.repository(request.tenant).upsertKeys(normalized.entries, request); },
    /** Exports working translations for the selected scope or the effective project and tenant. */
    exportPackage: async function (request) {
        if (typeof request?.tenant !== 'string' || !request.tenant ||
            !SERVICE.DefaultLocalizationOperationsService.validSelectorList([request.locale]) ||
            !SERVICE.DefaultLocalizationOperationsService.validSelectorList(request.namespaces)) {
            throw this.error('ERR_LOC_00002', 'Translation export requires a tenant, locale and valid namespaces');
        }
        const releases = SERVICE.DefaultLocalizationReleaseManagementService;
        const repository = releases.repository(request.tenant);
        const scope = releases.workingScope(request);
        const keys = await repository.listKeys(request);
        const values = await repository.listValues(request);
        const byIdentity = releases.effectiveValues(values, scope);
        return { formatVersion: 1, tenant: request.tenant, locale: request.locale, entries: keys.map(key => ({
            namespace: key.namespace, key: key.key, defaultMessage: key.defaultMessage,
            parameters: key.parameters, exposure: key.exposure,
            message: byIdentity.get(key.namespace + ':' + key.key)?.message
        })) };
    },
    /** Creates a stable import/export error. */ error: function (code, message) { let error = typeof CLASSES !== 'undefined' && CLASSES.NodicsError ? new CLASSES.NodicsError(code, message) : new Error(message); error.code = error.code || code; return error; }
};
