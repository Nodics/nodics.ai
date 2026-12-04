/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nEms/kafka/src/service/kafka/defaultKafkaClientService
 * @description Implements nEms default kafka client service business behavior and extension logic.
 * @layer service
 * @owner kafka
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
let exportedService;
module.exports = exportedService = {
    /** Implements toBrokerList as an overrideable service operation. */
    toBrokerList: function (connectionOptions) {
    if (connectionOptions.brokers instanceof Array && connectionOptions.brokers.length > 0) {
        return connectionOptions.brokers;
    }
    if (connectionOptions.kafkaHost) {
        return connectionOptions.kafkaHost.split(',').map(item => item.trim()).filter(item => item);
    }
    return [];
},

    /** Implements toRetryOptions as an overrideable service operation. */
    toRetryOptions: function (connectionOptions) {
        const retry = connectionOptions.connectRetryOptions || connectionOptions.retry || {};
        const mapped = {
            retries: retry.retries,
            factor: retry.factor,
            multiplier: retry.multiplier,
            initialRetryTime: retry.initialRetryTime ?? retry.minTimeout,
            maxRetryTime: retry.maxRetryTime ?? retry.maxTimeout
        };
        return Object.fromEntries(Object.entries(mapped).filter(([, value]) => value !== undefined));
    },

    /** Implements toMessageList as an overrideable service operation. */
    toMessageList: function (payload) {
        const supplied = payload.messages !== undefined ? payload.messages : payload.message;
        const messages = Array.isArray(supplied) ? supplied : [supplied];
        if (!messages.length) throw new CLASSES.NodicsError('ERR_EMS_00000', 'A message is required');
        return Array.from(messages, message => {
            const keyed = message && typeof message === 'object' && Object.hasOwn(message, 'value');
            const value = keyed ? message.value : message;
            if (value === undefined) throw new CLASSES.NodicsError('ERR_EMS_00000', 'A message value is required');
            const encoded = typeof value === 'object' ? JSON.stringify(value) : String(value);
            return keyed ? { key: message.key, value: encoded } : { value: encoded };
        });
    },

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

    configureClient: async function (config) {
        if (!config.connectionOptions) throw new CLASSES.NodicsError('ERR_EMS_00003');
        const connection = config.connectionOptions;
        const brokers = (this.toBrokerList || exportedService.toBrokerList).call(this, connection);
        if (!brokers.length) throw new CLASSES.NodicsError('ERR_EMS_00003', 'Kafka brokers are not configured');
        let admin;
        try {
            const { Kafka, logLevel } = require('kafkajs');
            const kafka = new Kafka({
                clientId: connection.clientId || CONFIG.get('applicationName') || 'nodics',
                brokers,
                ssl: connection.ssl,
                sasl: connection.sasl,
                connectionTimeout: connection.connectTimeout,
                requestTimeout: connection.requestTimeout,
                retry: (this.toRetryOptions || exportedService.toRetryOptions).call(this, connection),
                logLevel: logLevel.NOTHING
            });
            admin = kafka.admin();
            await admin.connect();
            const topics = await admin.listTopics();
            return { connection: kafka, admin, queues: Object.fromEntries(topics.map(name => [name, { existing: true }])) };
        } catch (error) {
            await (this.disconnectUnregistered || exportedService.disconnectUnregistered).call(this, admin);
            throw new CLASSES.NodicsError('ERR_EMS_00002', 'Kafka server is not reachable');
        }
    },

    /** KafkaJS exposes separate producer and admin handles. Retain failed handles for retry. */
    closeClient: async function (client) {
        const results = await Promise.allSettled(['producer', 'admin'].map(async key => {
            const handle = client[key];
            if (!handle) return;
            await handle.disconnect();
            if (client[key] === handle) delete client[key];
        }));
        const failures = results.filter(result => result.status === 'rejected').map(result => result.reason);
        if (failures.length) throw new AggregateError(failures, 'Could not close all Kafka handles');
    },

    /** Releases a handle that failed before EMS could own it. */
    disconnectUnregistered: async function (handle) {
        if (!handle) return;
        try {
            await handle.disconnect();
        } catch {
            this.LOG.warn('Kafka could not disconnect an unregistered handle');
        }
    },

    /**

     * Updates producer information.

     *

     * @param {*} client Method input.

     * @param {*} options Method input.

     * @returns {*} Method result.

     */

    createProducer: async function (client, options) {
        let producer;
        try {
            producer = client.connection.producer(options || {});
            await producer.connect();
            this.LOG.debug('Kafka producer is ready');
            return producer;
        } catch (error) {
            await (this.disconnectUnregistered || exportedService.disconnectUnregistered).call(this, producer);
            throw new CLASSES.NodicsError('ERR_EMS_00003', 'Could not connect the Kafka producer');
        }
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
                    reject(new CLASSES.NodicsError('ERR_EMS_00004', 'Invalid client configuration'));
                }
            } catch (error) {
                reject(new CLASSES.NodicsError(error, null, 'ERR_EMS_00000'));
            }
        });
    },

    /**

     * Processes  behavior.

     *

     * @param {*} payload Method input.

     * @returns {*} Method result.

     */

    publish: async function (payload) {
        const topic = payload?.queue;
        try {
            const assignment = SERVICE.DefaultEmsClientConfigurationService.getPublisher(topic);
            const settings = assignment.config?.publisherOptions || {};
            await assignment.publisher.send({
                topic,
                messages: (this.toMessageList || exportedService.toMessageList).call(this, payload),
                acks: payload.acks ?? settings.requireAcks,
                timeout: settings.ackTimeoutMs
            });
            return { code: 'SUC_EMS_00000', message: 'Message published to queue: ' + topic };
        } catch (error) {
            throw new CLASSES.NodicsError(error, 'Could not publish to queue: ' + topic, 'ERR_EMS_00000');
        }
    },

    /**

     * Updates consumer information.

     *

     * @param {*} options Method input.

     * @returns {*} Method result.

     */

    registerConsumer: async function (options) {
        let consumer;
        try {
            await this.checkQueue(options);
            const queue = options.consumer;
            const name = options.consumerName;
            const settings = queue.consumerOptions || {};
            consumer = options.client.connection.consumer({
                groupId: settings.groupId || name + '-group',
                maxWaitTimeInMs: settings.fetchMaxWaitMs,
                maxBytes: settings.fetchMaxBytes
            });
            await consumer.connect();
            await consumer.subscribe({ topic: name, fromBeginning: settings.fromBeginning || false });
            queue.name = name;
            await consumer.run({
                autoCommit: settings.autoCommit,
                eachMessage: async ({ message }) => {
                    const response = {
                        key: message.key && message.key.toString(settings.keyEncoding),
                        value: message.value && message.value.toString()
                    };
                    const delivery = { queue, message: response.value };
                    try {
                        await new Promise((resolve, reject) => {
                            const pending = this.onConsume(queue, response, (error, value) =>
                                error ? reject(error) : resolve(value), delivery);
                            if (pending && typeof pending.then === 'function') pending.then(resolve, reject);
                        });
                    } catch (error) {
                        response.errorType = 'FAILED_CONSUMED';
                        try {
                            await this.handleConsumerError({ consumer, queue, options: settings, message: response, translated: delivery.message });
                        } finally {
                            throw error;
                        }
                    }
                }
            });
            return consumer;
        } catch (error) {
            await (this.disconnectUnregistered || exportedService.disconnectUnregistered).call(this, consumer);
            throw new CLASSES.NodicsError(error, null, 'ERR_EMS_00000');
        }
    },

    /**

     * Validates queue rules.

     *

     * @param {*} options Method input.

     * @returns {*} Method result.

     */

    checkQueue: async function (options) {
        try {
            const { client, consumerName } = options;
            if (Object.hasOwn(client.queues, consumerName)) return true;
            let created;
            try {
                created = await client.admin.createTopics({
                    topics: [{ topic: consumerName, numPartitions: 1, replicationFactor: 1 }],
                    waitForLeaders: true
                });
            } catch (error) {
                if (error?.type !== 'TOPIC_ALREADY_EXISTS') throw error;
                created = false;
            }
            if (typeof created !== 'boolean') throw new Error('Kafka topic creation was not confirmed');
            Object.defineProperty(client.queues, consumerName, {
                value: created === false ? { existing: true } : { created: true },
                enumerable: true, configurable: true, writable: true
            });
            return true;
        } catch (error) {
            throw new CLASSES.NodicsError(error, null, 'ERR_EMS_00000');
        }
    },

    /**

     * Processes consumer error behavior.

     *

     * @param {*} options Method input.

     * @returns {*} Method result.

     */

    handleConsumerError: function (options) {
        const body = Object.hasOwn(options, 'translated') ? options.translated : options.message;
        return SERVICE.DefaultMessageProcessService.recordFailedMessage(options.queue, body, safe =>
            safe ? { value: JSON.stringify(safe) } : {});
    },

    /**

     * Executes on consume behavior.

     *

     * @param {*} queue Method input.

     * @param {*} response Method input.

     * @param {*} callback Method input.

     * @returns {*} Method result.

     */

    onConsume: function (queue, response, callback, delivery) {
        const pending = Promise.resolve().then(() => SERVICE.DefaultPipelineService.start(
            'processConsumedMessagePipeline', delivery || { queue, message: response.value }, {}
        ));
        return callback ? pending.then(value => callback(null, value), error => callback(error)) : pending;
    },

    /** Resumes only the paused partitions of this assigned topic on repeat registration. */
    resumeConsumer: function (name, consumer) {
        const paused = consumer.paused().filter(entry => entry.topic === name);
        if (paused.length) consumer.resume(paused);
    },

    /**

     * Executes close consumer behavior.

     *

     * @param {*} consumerName Method input.

     * @param {*} consumer Method input.

     * @returns {*} Method result.

     */

    closeConsumer: async function (consumerName, consumer) {
        try {
            await consumer.consumer.disconnect();
            return 'Consumer: ' + consumerName + ' closed successfully';
        } catch (error) {
            throw new CLASSES.NodicsError(error, null, 'ERR_EMS_00000');
        }
    }
};
