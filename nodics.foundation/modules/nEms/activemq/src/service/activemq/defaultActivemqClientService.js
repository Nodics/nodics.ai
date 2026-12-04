/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nEms/activemq/src/service/activemq/defaultActivemqClientService
 * @description Implements nEms default activemq client service business behavior and extension logic.
 * @layer service
 * @owner activemq
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
const activeSubscriptions = new WeakMap();

module.exports = {
    client: {},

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

     * Executes configure client behavior.

     *

     * @param {*} config Method input.

     * @returns {*} Method result.

     */

    configureClient: function (config) {
        let _self = this;
        return new Promise((resolve, reject) => {
            if (!config.connectionOptions || !config.reconnectOptions) {
                return reject(new CLASSES.NodicsError('ERR_EMS_00003'));
            }
            try {
                const stompit = require('stompit');
                let connectionManager = new stompit.ConnectFailover(config.connectionOptions, config.reconnectOptions);
                connectionManager.on('error', () => _self.LOG.error('ActiveMQ connection attempt failed'));
                connectionManager.on('connecting', () => _self.LOG.debug('Connecting to the configured ActiveMQ broker'));

                connectionManager.connect(function (error, connection, reconnect) {
                    if (error) {
                        _self.LOG.error('Connection failed to ActiveMQ server');
                        reject(new CLASSES.NodicsError('ERR_EMS_00002', 'ActiveMQ server is not reachable'));
                    } else {
                        connection.on("error", function (error) {
                            _self.LOG.error("ActiveMQ Connection lost. Reconnecting...");
                            reconnect();
                        });
                        resolve({
                            connection: connection,
                            connectionManager: connectionManager,
                            queues: []
                        });
                    }
                });
            } catch (error) {
                reject(new CLASSES.NodicsError(error, null, 'ERR_EMS_00000'));
            }
        });
    },

    /**

     * Updates producer information.

     *

     * @param {*} client Method input.

     * @param {*} options Method input.

     * @returns {*} Method result.

     */

    createProducer: function (client, options) {
        return new Promise((resolve, reject) => {
            try {
                resolve(client.connection);
            } catch (error) {
                reject(error);
            }
        });
    },

    /** Waits for the STOMP DISCONNECT receipt or the connection error callback. */
    closeClient: function (client) {
        return new Promise((resolve, reject) => {
            client.connection.disconnect(error => error ? reject(error) : resolve());
        });
    },

    /**

     * Executes configure publisher behavior.

     *

     * @param {*} options Method input.

     * @returns {*} Method result.

     */

    configurePublisher: function (options) {
        return new Promise((resolve, reject) => {
            try {
                if (options.client && options.client.producer) {
                    resolve(options.client.producer);
                } else {
                    reject(new CLASSES.NodicsError('ERR_EMS_00003', 'Invalid client configuration'));
                }
            } catch (error) {
                reject(error);
            }
        });
    },


    /**


     * Processes  behavior.


     *


     * @param {*} payload Method input.


     * @returns {*} Method result.


     */


    publish: function (payload) {
        return new Promise((resolve, reject) => {
            try {
                let publisher = SERVICE.DefaultEmsClientConfigurationService.getPublisher(payload.queue);
                let frame = publisher.publisher.send({
                    'destination': '/queue/' + payload.queue,
                    'content-type': 'application/json'
                });
                if (payload.type === 'json') {
                    frame.write(JSON.stringify(payload.message));
                } else {
                    frame.write(payload.message);
                }
                frame.end();
                resolve({
                    success: true,
                    code: 'SUC_EMS_00000',
                    message: 'Message published to queue: ' + payload.queue
                });
            } catch (error) {
                reject(new CLASSES.NodicsError('ERR_EMS_00000', 'Either queue name : ' + payload.queue + ' is not valid or could not created publisher'));
            }
        });
    },

    /**

     * Updates consumer information.

     *

     * @param {*} options Method input.

     * @returns {*} Method result.

     */

    registerConsumer: async function (options) {
        const queue = options.consumer;
        const queueName = options.consumerName;
        const settings = queue.consumerOptions || {};
        const { Channel } = require('stompit');
        const channel = new Channel(options.client.connectionManager, { alwaysConnected: true });
        const state = { pending: Promise.resolve(), draining: false };
        activeSubscriptions.set(channel, state);
        try {
            queue.name = queueName;
            channel.subscribe({ destination: '/queue/' + queueName, ack: settings.acknowledgeType }, (error, message) => {
                if (error) {
                    this.LOG.error('ActiveMQ subscription failed for queue ' + queueName);
                    return;
                }
                if (state.draining) {
                    message.resume();
                    return;
                }
                // STOMP client mode cumulatively acknowledges prior deliveries. Retain broker delivery order.
                state.pending = state.pending.then(async () => {
                    let delivery;
                    try {
                        const body = await new Promise((resolve, reject) => {
                            message.readString(settings.encodingType || 'utf-8', (error, value) =>
                                error ? reject(error) : resolve(value));
                        });
                        delivery = { queue, message: body };
                        await this.onConsume(queue, body, delivery);
                    } catch (error) {
                        this.LOG.error('ActiveMQ message processing failed for queue ' + queueName);
                        if (delivery) {
                            await this.handleConsumerError({ consumer: channel, queue, options: settings, message: delivery.message });
                        }
                        if (settings.acknowledgeType && settings.acknowledgeType !== 'auto') channel.nack(message);
                        return;
                    }
                    if (settings.acknowledgeType && settings.acknowledgeType !== 'auto') channel.ack(message);
                }).catch(() => this.LOG.error('ActiveMQ delivery outcome could not be confirmed for queue ' + queueName));
            });
            return channel;
        } catch (error) {
            channel.close();
            activeSubscriptions.delete(channel);
            throw error;
        }
    },

    /**

     * Processes consumer error behavior.

     *

     * @param {*} options Method input.

     * @returns {*} Method result.

     */

    handleConsumerError: function (options) {
        return SERVICE.DefaultMessageProcessService.recordFailedMessage(options.queue, options.message);
    },

    /**

     * Executes on consume behavior.

     *

     * @param {*} queue Method input.

     * @param {*} body Method input.

     * @returns {*} Method result.

     */

    onConsume: function (queue, body, delivery) {
        return new Promise((resolve, reject) => {
            try {
                SERVICE.DefaultPipelineService.start('processConsumedMessagePipeline', delivery || { queue, message: body }, {}).then(success => {
                    resolve(true);
                }).catch(error => {
                    this.LOG.error('ActiveMQ pipeline failed for queue ' + queue.name);
                    reject(error);
                });
            } catch (error) {
                this.LOG.error('ActiveMQ pipeline could not start for queue ' + queue.name);
                reject(error);
            }
        });
    },

    /**

     * Executes close consumer behavior.

     *

     * @param {*} consumerName Method input.

     * @param {*} consumer Method input.

     * @returns {*} Method result.

     */

    closeConsumer: async function (consumerName, consumer) {
        const channel = consumer.consumer;
        const state = activeSubscriptions.get(channel);
        if (state) {
            state.draining = true;
            await state.pending;
        }
        channel.close();
        activeSubscriptions.delete(channel);
        return 'Consumer: ' + consumerName + ' closed successfully';
    }

};
