/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nEvent/src/controller/defaultEventController
 * @description Receive a routed POST event and pass its original request to the Event facade.
 * @property {Object} FACADE.DefaultEventFacade Delegates to the selected nEvent service.
 * @property {Object} CONTROLLER.DefaultEventController Supplies the effective body validator.
 * @property {Object} CLASSES.EventError Wraps invalid request or dispatch errors.
 * @layer controller
 * @owner event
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
     * Check that the routed event body contains a value.
     * @param {Object} event Candidate event from the route body.
     * @returns {boolean} True when the body is present.
     * @throws {EventError} Blank input fails with ERR_EVNT_00003.
     */
    validateEvent: function (event) {
        if (UTILS.isBlank(event)) {
            throw new CLASSES.EventError('ERR_EVNT_00003', 'Event definition can not be null or empty');
        }
        return true;
    },

    /**
     * Validate the body, assign it to request.event and call the effective Event facade.
     * @param {Object} request Original routed request with httpRequest.body.
     * @param {Function} [callback] Receives (null, result) or the dispatch error.
     * @returns {Promise|undefined} Returns the facade promise when the callback is omitted.
     */
    handleEvent: function (request, callback) {
        try {
            CONTROLLER.DefaultEventController.validateEvent(request.httpRequest.body);
            request.event = request.httpRequest.body;
            if (callback) {
                return FACADE.DefaultEventFacade.handleEvent(request).then(success => callback(null, success), callback);
            } else {
                return FACADE.DefaultEventFacade.handleEvent(request);
            }
        } catch (error) {
            let err = new CLASSES.EventError(error, null, 'ERR_EVNT_00003');
            if (callback) {
                callback(err);
            } else {
                return Promise.reject(err);
            }
        }
    }
};
