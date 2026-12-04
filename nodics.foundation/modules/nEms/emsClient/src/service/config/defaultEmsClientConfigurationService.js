/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');
const pendingConsumerCloses = new WeakMap();
const pendingClientCloses = new WeakMap();

/**
 * @module nodics.foundation/modules/nEms/emsClient/src/service/config/defaultEmsClientConfigurationService
 * @description Implements nEms default ems client configuration service business behavior and extension logic.
 * @layer service
 * @owner emsClient
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    emsClients: {},
    emsPublishers: {},
    emsConsumers: {},
    /**
     * This function is used to initiate entity loader process. If there is any functionalities, required to be executed on entity loading. 
     * defined it that with Promise way
     * @param {*} options 
     */
    init: function (options) {
        if (SERVICE.DefaultRuntimeLifecycleService) {
            SERVICE.DefaultRuntimeLifecycleService.registerContributor('emsClientWorkload', {
                order: 220,
                ready: () => this.registerConsumers(),
                drain: () => this.drainConsumers(),
                shutdown: () => this.closeClients()
            });
            this.awaitingLifecycleReady = true;
        }
        if (SERVICE.DefaultHealthService) {
            SERVICE.DefaultHealthService.registerReadinessContributor('emsClients', {
                required: false,
                order: 320,
                description: 'Configured messaging clients are connected',
                check: () => this.getMessagingReadiness()
            });
        }
        return Promise.resolve(true);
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

     * Retrieves ems clients information.

     *

     * @returns {*} Method result.

     */

    getEmsClients: function () {
        return this.emsClients;
    },

    /** Checks whether every enabled messaging client already has a runtime handle. */
    getMessagingReadiness: function () {
        let configured = CONFIG.get('emsClient') && CONFIG.get('emsClient').clients || {};
        let required = Object.keys(configured).filter(name => configured[name].enabled);
        return required.every(name => !!this.emsClients[name]?.producer && !pendingClientCloses.has(this.emsClients[name]));
    },

    /** Stops all active consumers so no new messages are acquired during drain. */
    drainConsumers: async function () {
        this.stoppingConsumers = true;
        clearTimeout(this.registrationRetry);
        this.registrationRetry = undefined;
        if (this.openingConsumers) await Promise.allSettled([...this.openingConsumers.values()]);
        return this.closeConsumers(Object.keys(this.emsConsumers)).then(result => {
            if (result.failed?.length) throw new AggregateError(result.failed, 'Could not drain all messaging consumers');
            return result;
        });
    },

    /** Closes consumers, publishers, and provider connections during shutdown. */
    closeClients: async function () {
        this.closingClients = true;
        if (this.openingClients) await Promise.allSettled([...this.openingClients.values()]);
        await this.drainConsumers();
        await this.closePublishers(Object.keys(this.emsPublishers));
        const results = await Promise.allSettled(Object.entries(this.emsClients).map(async ([name, client]) => {
            await this.closeRuntimeClient(client);
            if (this.emsClients[name] === client) delete this.emsClients[name];
        }));
        const failures = results.filter(result => result.status === 'rejected').map(result => result.reason);
        if (failures.length) throw new AggregateError(failures, 'Could not close all messaging clients');
        return true;
    },

    /** Delegates shutdown to the registered adapter, sharing an in-flight close across lifecycle calls. */
    closeRuntimeClient: function (client) {
        if (!pendingClientCloses.has(client)) {
            const operation = Promise.resolve().then(() => {
                const handler = SERVICE[client.config.handler];
                if (typeof handler?.closeClient === 'function') return handler.closeClient(client);
                const connection = client.connection;
                if (typeof connection?.disconnect === 'function') return connection.disconnect();
                if (typeof connection?.close === 'function') return connection.close();
            }).finally(() => pendingClientCloses.delete(client));
            pendingClientCloses.set(client, operation);
        }
        return pendingClientCloses.get(client);
    },

    /**

     * Retrieves publisher information.

     *

     * @param {*} queueName Method input.

     * @returns {*} Method result.

     */

    getPublisher: function (queueName) {
        return this.emsPublishers[queueName];
    },

    /**

     * Executes configure emsclients behavior.

     *

     * @returns {*} Method result.

     */

    configureEMSClients: function () {
        let _self = this;
        return new Promise((resolve, reject) => {
            let clients = CONFIG.get('emsClient').clients;
            if (clients && !UTILS.isBlank(clients)) {
                _self.configureEMSClient(Object.keys(clients), clients).then(success => {
                    resolve(true);
                }).catch(error => {
                    reject(error);
                });
            } else {
                _self.LOG.warn('There is none client configuration provided');
                resolve(true);
            }
        });
    },

    /**

     * Executes configure emsclient behavior.

     *

     * @param {*} clientList Method input.

     * @param {*} clients Method input.

     * @returns {*} Method result.

     */

    configureEMSClient: async function (clientList, clients) {
        for (const name of clientList || []) {
            const config = clients[name];
            if (!config.enabled) {
                this.LOG.warn('Client is disabled: ' + name);
                continue;
            }
            if (this.closingClients) throw new CLASSES.NodicsError('ERR_EMS_00000', 'Messaging runtime is stopping');
            if (this.emsClients[name]) continue;
            this.openingClients ??= new Map();
            if (!this.openingClients.has(name)) {
                const opening = this.openClient(name, config).finally(() => this.openingClients.delete(name));
                this.openingClients.set(name, opening);
            }
            await this.openingClients.get(name);
        }
        return true;
    },

    /** The selected adapter retains ownership until its producer is ready and the runtime can register it. */
    openClient: async function (name, config) {
        const handler = SERVICE[config.handler];
        const handle = await handler.configureClient(config);
        if (!handle?.connection) throw new CLASSES.NodicsError('ERR_EMS_00000', 'Messaging provider returned no connection');
        const client = { ...handle, clientName: name, config };
        try {
            client.producer = await handler.createProducer(client, config.publisherOptions);
            if (!client.producer || this.closingClients) throw new CLASSES.NodicsError('ERR_EMS_00000',
                'Messaging producer was not admitted during startup');
            this.emsClients[name] = client;
        } catch (error) {
            await this.closeRuntimeClient(client);
            throw error;
        }
        this.LOG.debug('Messaging client is ready: ' + name);
    },

    /**

     * Executes configure publishers behavior.

     *

     * @returns {*} Method result.

     */

    configurePublishers: function () {
        let _self = this;
        return new Promise((resolve, reject) => {
            if (UTILS.isBlank(_self.emsClients)) {
                resolve(true);
            } else {
                let publishers = CONFIG.get('emsClient').publishers;
                if (publishers && !UTILS.isBlank(publishers)) {
                    _self.configurePublisher(Object.keys(publishers), publishers).then(success => {
                        resolve(true);
                    }).catch(error => {
                        reject(error);
                    });
                } else {
                    _self.LOG.warn('There is none client configuration provided');
                    resolve(true);
                }
            }
        });
    },

    /**

     * Executes configure publisher behavior.

     *

     * @param {*} publisherList Method input.

     * @param {*} publishers Method input.

     * @returns {*} Method result.

     */

    configurePublisher: function (publisherList, publishers) {
        let _self = this;
        return new Promise((resolve, reject) => {
            if (publisherList && publisherList.length > 0) {
                let publisherName = publisherList.shift();
                let publisher = publishers[publisherName];
                if (publisher.enabled && publisher.client && _self.emsClients[publisher.client] && (publisher.runOnNode === CONFIG.get('nodeId') || publisher.tempNode === CONFIG.get('nodeId'))) {
                    let client = _self.emsClients[publisher.client];
                    publisher.publisherOptions = _.merge(_.merge({}, client.config.publisherOptions || {}), publisher.publisherOptions || {});
                    publisher.options = _.merge(_.merge({}, client.config.eventOptions || {}), publisher.options || {});
                    SERVICE[client.config.handler].configurePublisher({
                        publisherName: publisherName,
                        publisher: publisher,
                        client: client
                    }).then(producer => {
                        _self.LOG.debug('Successfully created publisher for queue : ' + publisherName);
                        _self.emsPublishers[publisherName] = {
                            publisher: producer,
                            config: publisher,
                            client: client
                        };
                        _self.configurePublisher(publisherList, publishers).then(success => {
                            resolve(true);
                        }).catch(error => {
                            reject(error);
                        });
                    }).catch(error => {
                        reject(error);
                    });
                } else {
                    _self.LOG.warn('Publisher: ' + publisherName + ' is not enabled or has invalid client configuration');
                    _self.configurePublisher(publisherList, publishers).then(success => {
                        resolve(true);
                    }).catch(error => {
                        reject(error);
                    });
                }
            } else {
                resolve(true);
            }
        });
    },

    /**

     * Executes close publishers behavior.

     *

     * @param {*} publishers Method input.

     * @returns {*} Method result.

     */

    closePublishers: function (publishers) {
        let _self = this;
        return new Promise((resolve, reject) => {
            let success = [];
            let failed = [];
            if (publishers && publishers.length > 0) {
                publishers.forEach(publisherName => {
                    try {
                        if (_self.emsPublishers[publisherName]) {
                            delete _self.emsPublishers[publisherName];
                            success.push('Publisher: ' + publisherName + ' has been removed successfully');
                        } else {
                            success.push('Publisher: ' + publisherName + ' is not available, or already removed');
                        }
                    } catch (error) {
                        failed.push(error);
                    }
                });
                resolve({
                    success: true,
                    code: 'SUC_SYS_00000',
                    result: success,
                    failed: failed
                });
            } else {
                resolve({
                    success: true,
                    code: 'SUC_SYS_00000',
                    message: 'None publishers are active to close'
                });
            }
        });
    },

    /**

     * Updates consumers information.

     *

     * @returns {*} Method result.

     */

    registerConsumers: function () {
        if (this.stoppingConsumers) return;
        const state = NODICS.getServerState();
        if (state !== 'started') {
            if (!this.awaitingLifecycleReady && !this.registrationRetry && ['starting', 'degraded'].includes(state)) {
                this.registrationRetry = setTimeout(() => {
                    this.registrationRetry = undefined;
                    Promise.resolve(this.registerConsumers()).catch(() => this.LOG.error('Messaging startup could not register all assigned consumers'));
                }, CONFIG.get('emsClient').processRetrySleepTime);
                this.registrationRetry?.unref?.();
            }
            return;
        }
        clearTimeout(this.registrationRetry);
        this.registrationRetry = undefined;
        if (NODICS.getActiveChannel() === 'test' || NODICS.isNTestRunning() || CONFIG.get('event')?.publishAllActive !== true) return;
        const consumers = CONFIG.get('emsClient').consumers || {};
        if (!Object.keys(this.emsClients).length || !Object.keys(consumers).length) return;
        return this.registerConsumer(Object.keys(consumers), consumers);
    },

    /**

     * Updates consumer information.

     *

     * @param {*} consumerList Method input.

     * @param {*} consumers Method input.

     * @returns {*} Method result.

     */

    registerConsumer: async function (consumerList, consumers) {
        for (const name of consumerList || []) {
            if (this.stoppingConsumers) throw new CLASSES.NodicsError('ERR_EMS_00000', 'Messaging runtime is draining');
            const configured = consumers[name];
            const client = this.emsClients[configured.client];
            if (!configured.enabled || !client || !this.validateConsumer(name, configured)) continue;
            const current = this.emsConsumers[name];
            if (current) {
                if (current.client !== client) throw new CLASSES.NodicsError('ERR_EMS_00000', 'Close the existing queue registration before changing its client');
                const adapter = SERVICE[client.config.handler];
                if (typeof adapter.resumeConsumer === 'function') await adapter.resumeConsumer(name, current.consumer);
                else if (current.consumer.paused === true) await current.consumer.resume();
                continue;
            }
            this.openingConsumers ??= new Map();
            if (!this.openingConsumers.has(name)) {
                const consumer = {
                    ...configured,
                    consumerOptions: _.merge({}, client.config.consumerOptions, configured.consumerOptions),
                    options: _.merge({}, client.config.eventOptions, configured.options)
                };
                const opening = Promise.resolve().then(async () => {
                    if (this.stoppingConsumers) return;
                    const handle = await SERVICE[client.config.handler].registerConsumer({ consumerName: name, consumer, client });
                    this.emsConsumers[name] = { consumer: handle, config: consumer, client };
                    this.LOG.info('Messaging consumer registered for queue ' + name);
                }).finally(() => this.openingConsumers.delete(name));
                this.openingConsumers.set(name, opening);
            }
            await this.openingConsumers.get(name);
            if (this.stoppingConsumers) throw new CLASSES.NodicsError('ERR_EMS_00000', 'Messaging runtime is draining');
            if (this.emsConsumers[name]?.client !== client) throw new CLASSES.NodicsError('ERR_EMS_00000', 'Queue registration has a different client');
        }
        return true;
    },

    /**

     * Validates consumer rules.

     *

     * @param {*} consumerName Method input.

     * @param {*} consumer Method input.

     * @returns {*} Method result.

     */

    validateConsumer: function (consumerName, consumer) {
        let valid = false;
        if (!consumer.runOnNode) {
            this.LOG.error('Invalid consumer configuration, runOnNode is mandate for consumer: ' + consumerName);
        } else if (!(consumer.runOnNode === CONFIG.get('nodeId') || consumer.tempNode === CONFIG.get('nodeId'))) {
            this.LOG.warn('Consumer: ' + consumerName + ' is not active for current node: ' + CONFIG.get('nodeId'));
        } else {
            return true;
        }
        return valid;
    },

    /**

     * Executes close consumers behavior.

     *

     * @param {*} consumers Method input.

     * @returns {*} Method result.

     */

    closeConsumers: async function (consumers) {
        if (!consumers?.length) return { success: true, code: 'SUC_SYS_00000', message: 'None consumers are active to close' };
        const names = [...new Set(consumers)];
        const results = await Promise.allSettled(names.map(async name => {
            const record = this.emsConsumers[name];
            if (!record) return 'Consumer: ' + name + ' is not available, or already removed';
            if (!pendingConsumerCloses.has(record)) {
                const operation = Promise.resolve().then(() =>
                    SERVICE[record.client.config.handler].closeConsumer(name, record)
                ).finally(() => pendingConsumerCloses.delete(record));
                pendingConsumerCloses.set(record, operation);
            }
            await pendingConsumerCloses.get(record);
            if (this.emsConsumers[name] === record) delete this.emsConsumers[name];
            return 'Consumer: ' + name + ' has been removed successfully';
        }));
        const failed = results.filter(result => result.status === 'rejected').map(result => result.reason);
        return {
            success: failed.length === 0,
            code: failed.length ? 'ERR_EMS_00000' : 'SUC_SYS_00000',
            result: results.filter(result => result.status === 'fulfilled').map(result => result.value),
            failed
        };
    },
};
