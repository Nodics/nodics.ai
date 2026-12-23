/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nFacade/src/facade/validator/defaultValidatorFacade
 * @description Coordinates facade-level delegation for nFacade default validator facade operations.
 * @layer facade
 * @owner nFacade
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {

    /**
     * Delegates only when the active service implements this extension.
     * @param {Object} request Trusted caller request.
     * @returns {Promise} The selected service result.
     */
    refreshValidators: function (request) {
        const service = SERVICE.DefaultValidatorService;
        if (typeof service?.refreshValidators !== 'function') {
            return Promise.reject(new CLASSES.NodicsError('ERR_SYS_00002', 'Direct validator refresh is unavailable on this runtime'));
        }
        return service.refreshValidators(request);
    },
};
