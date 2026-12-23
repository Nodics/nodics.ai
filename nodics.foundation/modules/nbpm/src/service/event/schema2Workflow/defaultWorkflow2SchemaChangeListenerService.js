/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nbpm/src/service/event/schema2Workflow/defaultWorkflow2SchemaChangeListenerService
 * @description Refresh the tenant’s persisted Workflow associations after a System schema-change event.
 * @property {Object} SERVICE.DefaultWorkflow2SchemaService Validates the owner event and refreshes the affected tenant.
 * @property {Object} CLASSES.EventError Preserves the original refresh failure.
 * @layer service
 * @owner bpm
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {

    /**
     * Complete the entity loader’s initialization hook.
     * @param {Object} [options] Loader options, unused by this implementation.
     * @returns {Promise<boolean>} Resolves to true without allocating resources.
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Complete the entity loader’s post-initialization hook.
     * @param {Object} [options] Loader options, unused by this implementation.
     * @returns {Promise<boolean>} Resolves to true without allocating resources.
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Refresh the tenant’s persisted Workflow associations after a System schema-change event.
     * @param {Object} request Original nEvent request with tenant, authData and the System event.
     * @param {Function} callback Receives (null, {code, message}) on success or an EventError on failure.
     * @returns {Promise|undefined} The asynchronous dispatch chain when the callback is reached through a promise.
     */
    handleWorkflow2SchemaUpdateEventHandler: function (request, callback) {
        try {
            return SERVICE.DefaultWorkflow2SchemaService.workflow2SchemaUpdateEventHandler(request).then(success => {
                return callback(null, { code: 'SUC_EVNT_00000', message: success});
            }, error => {
                return callback(new CLASSES.EventError(error, 'Unable to handle workflow2schema update handler', 'ERR_EVNT_00000'));
            });
        } catch (error) {
            return callback(new CLASSES.EventError(error, 'Unable to handle workflow2schema update handler', 'ERR_EVNT_00000'));
        }
    }
};
