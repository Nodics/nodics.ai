/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nEvent/src/service/event/defaultListenerChangeListenerService
 * @description Implements nEvent default listener change listener service business behavior and extension logic.
 * @layer service
 * @owner event
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {

    /**

     * Processes listener update event behavior.

     *

     * @param {*} request Method input.

     * @param {*} callback Method input.

     * @returns {*} Method result.

     */

    handleListenerUpdateEvent: function (request, callback) {
        try {
            return SERVICE.DefaultEventService.handleListenerUpdateEvent(request).then(success => {
                return callback(null, { code: 'SUC_EVNT_00000', message: success });
            }, error => {
                return callback(new CLASSES.EventError(error, 'Unable to handle listener update handler', 'ERR_EVNT_00000'));
            });
        } catch (error) {
            return callback(new CLASSES.EventError(error, 'Unable to handle listener update handler', 'ERR_EVNT_00000'));
        }
    },

    /**

     * Processes listener removed event behavior.

     *

     * @param {*} request Method input.

     * @param {*} callback Method input.

     * @returns {*} Method result.

     */

    handleListenerRemovedEvent: function (request, callback) {
        try {
            return SERVICE.DefaultEventService.handleListenerRemovedEvent(request).then(success => {
                return callback(null, { code: 'SUC_EVNT_00000', message: success });
            }, error => {
                return callback(new CLASSES.EventError(error, 'Unable to handle listener removed handler', 'ERR_EVNT_00000'));
            });
        } catch (error) {
            return callback(new CLASSES.EventError(error, 'Unable to handle listener removed handler', 'ERR_EVNT_00000'));
        }
    }
};
