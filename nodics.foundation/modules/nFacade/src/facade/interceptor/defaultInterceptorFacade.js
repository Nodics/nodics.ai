/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nFacade/src/facade/interceptor/defaultInterceptorFacade
 * @description Coordinates facade-level delegation for nFacade default interceptor facade operations.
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
    refreshInterceptors: function (request) {
        const service = SERVICE.DefaultInterceptorService;
        if (typeof service?.refreshInterceptors !== 'function') {
            return Promise.reject(new CLASSES.NodicsError('ERR_SYS_00002', 'Direct interceptor refresh is unavailable on this runtime'));
        }
        return service.refreshInterceptors(request);
    }
};
