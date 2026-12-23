/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nData/dataCore/nodics
 * @description Provides the dataCore lifecycle hooks. Both resolve without adding startup work.
 * @layer module
 * @owner dataCore
 * @override Projects may override lifecycle behavior through later active modules instead of modifying this module directly.
 */
module.exports = {
    /**
     * This function is used to initiate module loading process. If there is any functionalities, required to be executed on module loading.
     * defined it that with Promise way
     * @param {*} options
     * @returns {Promise<boolean>} Resolves to true without changing runtime state.
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * This function is used to finalize module loading process. If there is any functionalities, required to be executed after module loading.
     * defined it that with Promise way
     * @param {*} options
     * @returns {Promise<boolean>} Resolves to true without changing runtime state.
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
            // this.LOG.debug('Collecting data import/export interceptors definitions');
            // try {
            //     SERVICE.DefaultDataConfigurationService.prepareImportInterceptors().then(() => {
            //         return SERVICE.DefaultDataConfigurationService.prepareExportInterceptors();
            //     }).then(() => {
            //         return SERVICE.DefaultDataConfigurationService.prepareImportValidators();
            //     }).then(() => {
            //         return SERVICE.DefaultDataConfigurationService.prepareExportValidators();
            //     }).then(() => {
            //         resolve(true);
            //     }).catch(error => {
            //         reject(error);
            //     });
            // } catch (error) {
            //     reject(error);
            // }
        });
    },
};
