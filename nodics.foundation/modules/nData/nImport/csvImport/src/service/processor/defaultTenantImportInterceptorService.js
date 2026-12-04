/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nData/nImport/csvImport/src/service/processor/defaultTenantImportInterceptorService
 * @description Implements nData default tenant import interceptor service business behavior and extension logic.
 * @layer service
 * @owner csvImport
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    /** Completes the normal synchronous registration phase. */
    init: function () { return Promise.resolve(true); },

    /** Completes registration after other selected import owners have loaded. */
    postInit: function () { return Promise.resolve(true); },

    /**
     * Normalizes every supplied Tenant active flag before changing any row in the chunk.
     * @param {Object} request Bounded import chunk assembled by the selected format parser.
     * @returns {Promise<boolean>} Confirmation that the complete chunk has valid active flags.
     */
    convertActiveValueToBoolean: async function (request) {
        const models = request.models || [];
        const changes = [];
        for (const model of models) {
            if (model.active === undefined || typeof model.active === 'boolean') continue;
            const value = SERVICE.DefaultModelImportProcessService.normalizeScalarValue('bool', model.active);
            if (typeof value !== 'boolean') throw new Error('Tenant active must be a boolean');
            changes.push([model, value]);
        }
        for (const [model, value] of changes) model.active = value;
        return true;
    }
};
