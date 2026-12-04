/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nFacade/src/facade/apikey/defaultAPIKeyFacade
 * @description Coordinates facade-level delegation for nFacade default apikey facade operations.
 * @layer facade
 * @owner nFacade
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    /**
     * This function is used to initiate entity loader process. If there is any functionalities, required to be executed on entity loading. 
     * defined it that with Promise way
     * @param {*} options 
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * This function is used to finalize entity loader process. If there is any functionalities, required to be executed after entity loading. 
     * defined it that with Promise way
     * @param {*} options 
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Delegates only when the active service implements this extension.
     * @param {Object} request Trusted caller request.
     * @returns {Promise} The selected service result.
     */
    updateAPIKey: function (request) {
        const service = SERVICE.DefaultAPIKeyService;
        if (typeof service?.updateAPIKey !== 'function') {
            return Promise.reject(new CLASSES.NodicsError('ERR_SYS_00002', 'Direct API-key updates are unavailable on this runtime'));
        }
        return service.updateAPIKey(request);
    }

};