/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */


/**
 * @module nodics.foundation/modules/nEms/emsClient/src/service/proc/defaultMessageProcessService
 * @description Implements nEms default message process service business behavior and extension logic.
 * @layer service
 * @owner emsClient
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

     * Validates request rules.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    validateRequest: function (request, response, process) {
        this.LOG.debug('Validating message handler request');
        if (!request.queue) {
            process.error(request, response, new CLASSES.NodicsError('ERR_EMS_00000', 'Invalid queue detail'));
        } else if (!request.message) {
            process.error(request, response, new CLASSES.NodicsError('ERR_EMS_00000', 'Invalid queue detail'));
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**

     * Processes message behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    processMessage: function (request, response, process) {
        this.LOG.debug('Applying message translator');
        const queue = request.queue;
        const handlers = CONFIG.get('emsClient')?.messageHandlers;
        const key = queue.options?.messageHandler === undefined ? 'jsonMessageHandler' : queue.options.messageHandler;
        if (typeof key !== 'string' || !handlers || !Object.hasOwn(handlers, key) ||
            typeof handlers[key] !== 'string' || !handlers[key]) {
            return process.error(request, response, new CLASSES.NodicsError('ERR_EMS_00000', 'No message translator is configured for queue: ' + queue.name));
        }
        return SERVICE.DefaultPipelineService.start(handlers[key], { queue, message: request.message }, {}).then(result => {
            const successful = result && !result.error && result.success !== false &&
                (result.code === undefined ? result.success === true : typeof result.code === 'string' && result.code.startsWith('SUC_'));
            if (!successful || !result.result || typeof result.result !== 'object' || Array.isArray(result.result)) {
                return process.error(request, response, new CLASSES.NodicsError('ERR_EMS_00000', 'Invalid translated message for queue: ' + queue.name));
            }
            request.message = result.result;
            return process.nextSuccess(request, response);
        }, () => {
            this.LOG.error('Message translation failed for queue: ' + queue.name);
            return process.error(request, response, new CLASSES.NodicsError('ERR_EMS_00000', 'Failed to translate message for queue: ' + queue.name));
        });
    },

    /**

     * Validates data rules.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    validateData: function (request, response, process) {
        let queue = request.queue;
        let message = request.message;
        message.tenant = this.resolveMessageTenant(queue, message);
        if (!message.tenant) {
            process.error(request, response, new CLASSES.NodicsError('ERR_EMS_00000', 'Tenant is required for queue: ' + queue.name));
        } else {
            process.nextSuccess(request, response);
        }
    },

    /** Resolves the authoritative partition for processing and failure evidence. */
    resolveMessageTenant: function (queue, message) {
        const options = queue.options || {};
        const headerTenant = options.header?.tenant;
        const tenant = options.tenantRestricted ? headerTenant : (message.tenant || headerTenant);
        if (tenant) return typeof tenant === 'string' && tenant.trim() ? tenant : undefined;
        if (options.systemQueue || options.defaultTenantFallback) return CONFIG.get('defaultTenant') || 'default';
    },

    /** Persists only sanitized translated application data in its admitted queue partition. */
    recordFailedMessage: async function (queue, body, project) {
        try {
            const translated = body && typeof body === 'object' && !Array.isArray(body) ? body : undefined;
            const tenant = this.resolveMessageTenant(queue, translated || {});
            if (!tenant || CONFIG.get('emsClient', tenant)?.logFailedMessages !== true) return;
            let safe;
            if (translated) {
                const { error, stack, ...message } = translated;
                safe = SERVICE.DefaultLoggerService.redactLogValue({ ...message, tenant });
            }
            const evidence = project ? project(safe) : safe;
            await SERVICE.DefaultEmsFailedMessagesService.save({
                tenant, model: { ...evidence, tenant, active: true, errorType: 'FAILED_CONSUMED' }
            });
        } catch {
            this.LOG.error('Could not persist failed-message evidence for queue ' + queue.name);
        }
    },

    /**

     * Processes event behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    publishEvent: function (request, response, process) {
        let queue = request.queue;
        let message = request.message;
        this.LOG.debug('Pushing event recieved message from  : ' + queue.name);
        let event = {
            tenant: message.tenant,
            event: queue.options.eventName || queue.name,
            sourceName: queue.options.source,
            sourceId: CONFIG.get('nodeId'),
            target: queue.options.target,
            nodeId: queue.options.nodeId,
            state: "NEW",
            type: queue.options.eventType,
            active: true,
            header: queue.options.header,
            data: message
        };
        if (queue.options.target && !NODICS.isModuleActive(queue.options.target)) {
            SERVICE.DefaultEventService.publish(event).then(receipt => {
                if (receipt?.code !== 'SUC_EVNT_00000' || receipt.result?.skipped === true) {
                    throw new CLASSES.NodicsError('ERR_EMS_00001', 'Remote message event was not accepted');
                }
                this.LOG.debug('Remote message event accepted');
                process.nextSuccess(request, response);
            }).catch(error => {
                this.LOG.error('Message publishing failed: ', error);
                process.error(request, response, new CLASSES.NodicsError(error, null, 'ERR_EMS_00001'));
            });
        } else {
            SERVICE.DefaultEventService.handleEvent({
                tenant: event.tenant,
                event: event
            }).then(success => {
                this.LOG.debug('Message published successfully');
                process.nextSuccess(request, response);
            }).catch(error => {
                this.LOG.error('Message publishing failed: ', error);
                process.error(request, response, new CLASSES.NodicsError(error, null, 'ERR_EMS_00001'));
            });
        }
    }
};
