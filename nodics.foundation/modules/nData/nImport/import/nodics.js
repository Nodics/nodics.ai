/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nData/nImport/import/nodics
 * @description Registers the nData module lifecycle hooks and module-level startup behavior.
 * @layer module
 * @owner import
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
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            if (
                typeof SERVICE !== 'undefined' &&
                SERVICE.DefaultBackofficeOperationalReadinessService &&
                SERVICE.DefaultDataReleaseReadinessRepairService &&
                typeof SERVICE.DefaultBackofficeOperationalReadinessService.registerRepairProvider === 'function'
            ) {
                SERVICE.DefaultBackofficeOperationalReadinessService.registerRepairProvider(
                    'import',
                    SERVICE.DefaultDataReleaseReadinessRepairService,
                    {
                        providerCode: 'dataReleaseReadinessRepairProvider',
                        lifecycleState: 'READY',
                        repairContractVersion: 1,
                    },
                );
            }
            resolve(true);
        });
    },
};
