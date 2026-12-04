/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nValidator/nodics
 * @description Registers the nValidator module lifecycle hooks and module-level startup behavior.
 * @layer module
 * @owner validator
 * @override Projects may override lifecycle behavior through later active modules instead of modifying this module directly.
 */
module.exports = {
    /**
     * This function is used to initiate module loading process. If there is any functionalities, required to be executed on module loading. 
     * defined it that with Promise way
     * @param {*} options 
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
     */
    postInit: async function () {
        this.LOG.debug('Collecting validator definitions');
        const interceptors = SERVICE.DefaultInterceptorService;
        const validators = SERVICE.DefaultValidatorService;
        if (typeof interceptors?.get === 'function') {
            const records = await validators.readStartupDefinitions(interceptors, CONFIG.get('defaultTenant'));
            if (records.length) {
                interceptors.loadRawInterceptors(Object.fromEntries(records.map(record => [record.code, record])));
                SERVICE.DefaultDatabaseConfigurationService.setSchemaInterceptors({});
            }
        } else {
            this.LOG.warn('Persisted interceptor loading skipped; no interceptor model service is available');
        }
        return validators.loadValidators();
    },
};
