/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nbpm/src/service/event/handlers/carrier/defaultWorkflowChannelsEvaluatedEventListenerService
 * @description Dispatch the registered Workflow event to defaultWorkflowChannelsEvaluatedPipeline.
 * @property {Object} SERVICE.DefaultPipelineService Runs the selected Workflow pipeline.
 * @property {Object} CLASSES.EventError Preserves the cause of a failed dispatch.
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
     * Dispatch the registered Workflow event to defaultWorkflowChannelsEvaluatedPipeline.
     * @param {Object} request Event request from nEvent.
     * @param {Object} request.event Original event with its tenant and data.
     * @param {Function} callback Receives (null, {code, message}) on success or an EventError on failure.
     * @returns {Promise|undefined} The asynchronous dispatch chain when the callback is reached through a promise.
     */
    handleWorkflowChannelsEvaluatedEvent: function (request, callback) {
        try {
            let event = request.event;
            return SERVICE.DefaultPipelineService.start('defaultWorkflowChannelsEvaluatedPipeline', {
                tenant: event.tenant,
                event: event,
                data: event.data
            }, {}).then(success => {
                return callback(null, {
                    code: 'SUC_EVNT_00000',
                    message: success
                });
            }, error => {
                return callback(new CLASSES.EventError(error, 'Unable to handle channels evaluated event', 'ERR_EVNT_00000'));
            });
        } catch (error) {
            return callback(new CLASSES.EventError(error, 'Unable to handle channels evaluated event', 'ERR_EVNT_00000'));
        }
    }
};
