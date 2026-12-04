/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nSystem/src/service/event/defaultConfigurationChangeListenerService
 * @description Implements nSystem default configuration change listener service business behavior and extension logic.
 * @layer service
 * @owner system
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {

    /**
     * Reloads a schema-owned runtime configuration record after a cluster event.
     *
     * @param {*} request Event request.
     * @param {*} callback Event callback.
     * @returns {void}
     */
    handleRuntimeConfigurationChangedEvent: function (request, callback) {
        try {
            return SERVICE.DefaultConfigurationService.handleRuntimeConfigurationChangedEvent(request).then(success => {
                return callback(null, { code: 'SUC_EVNT_00000', message: success });
            }, error => {
                return callback(new CLASSES.EventError(error, 'Unable to handle runtime configuration update handler', 'ERR_EVNT_00000'));
            });
        } catch (error) {
            return callback(new CLASSES.EventError(error, 'Unable to handle runtime configuration update handler', 'ERR_EVNT_00000'));
        }
    }
};
