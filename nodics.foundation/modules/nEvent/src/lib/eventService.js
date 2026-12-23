/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const EventEmitter = require('events');

/**
 * @module nodics.foundation/modules/nEvent/src/lib/eventService
 * @description Keep a named callback pool on one module’s EventEmitter and dispatch to registered service operations.
 * @property {Object} SERVICE Resolves the configured service and operation at dispatch.
 * @property {Object} CLASSES.EventError Reports duplicate registrations and invalid dispatch.
 * @layer event
 * @owner event
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = class EventService extends EventEmitter {

    /**
     * Remember the callback for an event on this emitter.
     * @param {string} listenerName Name supplied by the owning module.
     * @param {Function} handler Callback to retain.
     * @returns {void}
     * @throws {EventError} A callback already exists under this name.
     */
    addListenerHandler(listenerName, handler) {
        if (!this.handlersPool) this.handlersPool = Object.create(null);
        if (this.handlersPool[listenerName]) {
            throw new CLASSES.EventError('Listener: ' + listenerName + ' already exist');
        } else {
            this.handlersPool[listenerName] = handler;
        }
    }

    /**
     * Read this emitter’s retained callback.
     * @param {string} listenerName Registered event name.
     * @returns {Function|undefined} The retained callback when present.
     */
    getListenerHandler(listenerName) {
        return this.handlersPool?.[listenerName];
    }

    /**
     * Forget the named callback in the initialized pool. EventEmitter removal is handled by disableListner.
     * @param {string} listenerName Name already checked by the caller.
     * @returns {void}
     */
    removeListenerHandler(listenerName) {
        delete this.handlersPool[listenerName];
    }

    /**
     * Register an event callback that resolves the declared service operation at dispatch.
     * @param {Object} listenerDefinition Selected event name and service.operation listener string.
     * @returns {void}
     * @throws {EventError} Rejects duplicate registration. Dispatch reports a synchronous service error through its callback.
     */
    registerListener(listenerDefinition) {
        let method = listenerDefinition.listener;
        let serviceName = method.substring(0, method.lastIndexOf('.'));
        let operation = method.substring(method.lastIndexOf('.') + 1, method.length);
        this.addListenerHandler(listenerDefinition.event, (request, callback) => {
            let completed = false;
            const finish = (...args) => {
                if (completed) return;
                completed = true;
                return callback(...args);
            };
            const ownerError = error => new CLASSES.EventError(error, 'Service: ' + serviceName + ' operation: ' + operation + ' not valid');
            let result;
            try {
                result = SERVICE[serviceName][operation](request, finish);
            } catch (error) {
                if (completed) throw error;
                return finish(ownerError(error));
            }
            if (result && typeof result.then === 'function') {
                return Promise.resolve(result).catch(error => {
                    if (!completed) return finish(ownerError(error));
                    SERVICE.DefaultEventService.LOG.error('Event handler failed after completing its callback', error);
                });
            }
        });
        this.on(listenerDefinition.event, this.getListenerHandler(listenerDefinition.event));
    }

    /**
     * Remove only the known callback for the event. Independent EventEmitter subscribers remain.
     * @param {string} eventName Owner-selected event.
     * @param {Function} callback Receives (null, message), including when the registration is already absent.
     * @returns {void}
     */
    disableListner(eventName, callback) {
        const handler = this.getListenerHandler(eventName);
        if (handler) {
            this.removeListener(eventName, handler);
            this.removeListenerHandler(eventName);
        }
        callback(null, 'Event listener: ' + eventName + ' successfully removed');
    }
};
