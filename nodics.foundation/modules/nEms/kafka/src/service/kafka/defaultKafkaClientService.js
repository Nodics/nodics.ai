/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nEms/kafka/src/service/kafka/defaultKafkaClientService
 * @description Connects Kafka clients, manages consumer subscriptions and publishes messages for assigned queues.
 * @layer service
 * @owner kafka
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
let exportedService;
module.exports = exportedService = {
    /**
     * Normalize configured Kafka broker addresses into a list.
     * @param {Object} connectionOptions Kafka connection settings.
     * @returns {Array}
     */
    toBrokerList: function (connectionOptions) {
        if (connectionOptions.brokers instanceof Array && connectionOptions.brokers.length > 0) {
            return connectionOptions.brokers;
        }
        if (connectionOptions.kafkaHost) {
            return connectionOptions.kafkaHost
                .split(',')
                .map(item => item.trim())
                .filter(item => item);
        }
        return [];
    },

    /**
     * Resolve retry parameters for the Kafka client.
     * @param {Object} connectionOptions Kafka connection settings.
     * @returns {Object}
     */
    toRetryOptions: function (connectionOptions) {
        const retry = connectionOptions.connectRetryOptions || connectionOptions.retry || {};
        const mapped = {
            retries: retry.retries,
            factor: retry.factor,
            multiplier: retry.multiplier,
            initialRetryTime: retry.initialRetryTime ?? retry.minTimeout,
            maxRetryTime: retry.maxRetryTime ?? retry.maxTimeout,
        };
        return Object.fromEntries(Object.entries(mapped).filter(([, value]) => value !== undefined));
    },

    /**
     * Convert the supplied payload into Kafka producer messages.
     * @param {*} payload Submitted data.
     * @returns {Array}
     * @throws {NodicsError} ERR_EMS_00000.
     */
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
     * Acknowledge discovery of the Kafka adapter.
     * @param {Object} options Loader context, unused by this hook.
     * @returns {Promise<boolean>} Resolves without starting external work.
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Complete loader registration for the Kafka adapter.
     * @param {Object} options Loader context, unused by this hook.
     * @returns {Promise<boolean>} Resolves without starting external work.
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Connect the Kafka client and prepare its administration and producer handles.
     * @param {Object} config Broker connection and retry settings.
     * @returns {Promise<Object>} Connected handles.
     * @throws {Error} Missing options or unreachable brokers.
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
                logLevel: logLevel.NOTHING,
            });
            admin = kafka.admin();
            await admin.connect();
            const topics = await admin.listTopics();
            return {
                connection: kafka,
                admin,
                queues: Object.fromEntries(topics.map(name => [name, { existing: true }])),
            };
        } catch (error) {
            await (this.disconnectUnregistered || exportedService.disconnectUnregistered).call(this, admin);
            throw new CLASSES.NodicsError('ERR_EMS_00002', 'Kafka server is not reachable');
        }
    },

    /**
     * KafkaJS exposes separate producer and admin handles. Retain failed handles for retry.
     * @param {*} client Configured Kafka client.
     * @returns {Promise<void>}
     */
    closeClient: async function (client) {
        const results = await Promise.allSettled(
            ['producer', 'admin'].map(async key => {
                const handle = client[key];
                if (!handle) return;
                await handle.disconnect();
                if (client[key] === handle) delete client[key];
            })
        );
        const failures = results.filter(result => result.status === 'rejected').map(result => result.reason);
        if (failures.length) throw new AggregateError(failures, 'Could not close all Kafka handles');
    },

    /**
     * Releases a handle that failed before EMS could own it.
     * @param {*} handle Unregistered connection handle.
     * @returns {Promise<void>}
     */
    disconnectUnregistered: async function (handle) {
        if (!handle) return;
        try {
            await handle.disconnect();
        } catch {
            this.LOG.warn('Kafka could not disconnect an unregistered handle');
        }
    },

    /**
     * Connect a producer and release its handle if startup fails.
     * @param {Object} client Active Kafka connection.
     * @param {Object} options Producer settings.
     * @returns {Promise<Object>} Connected producer.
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
     * Prepare the publisher for the selected Kafka connection.
     * @param {Object} options Client and publisher selection.
     * @returns {Promise} Publisher readiness or a connection error.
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
     * Send normalized messages through the queue’s assigned producer.
     * @param {Object} payload Queue name and messages.
     * @returns {Promise<Object>} Acknowledgement after the producer completes.
     * @throws {Error} The queue cannot be resolved or the send fails.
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
                timeout: settings.ackTimeoutMs,
            });
            return { code: 'SUC_EMS_00000', message: 'Message published to queue: ' + topic };
        } catch (error) {
            throw new CLASSES.NodicsError(error, 'Could not publish to queue: ' + topic, 'ERR_EMS_00000');
        }
    },

    /**
     * Check the topic and register the consumer delivery handler.
     * @param {Object} options Client, consumer name and subscription settings.
     * @returns {Promise<Object>} Registered consumer.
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
                maxBytes: settings.fetchMaxBytes,
            });
            await consumer.connect();
            await consumer.subscribe({ topic: name, fromBeginning: settings.fromBeginning || false });
            queue.name = name;
            await consumer.run({
                autoCommit: settings.autoCommit,
                eachMessage: async ({ message }) => {
                    const response = {
                        key: message.key && message.key.toString(settings.keyEncoding),
                        value: message.value && message.value.toString(),
                    };
                    const delivery = { queue, message: response.value };
                    try {
                        await new Promise((resolve, reject) => {
                            const pending = this.onConsume(
                                queue,
                                response,
                                (error, value) => (error ? reject(error) : resolve(value)),
                                delivery
                            );
                            if (pending && typeof pending.then === 'function') pending.then(resolve, reject);
                        });
                    } catch (error) {
                        response.errorType = 'FAILED_CONSUMED';
                        try {
                            await this.handleConsumerError({
                                consumer,
                                queue,
                                options: settings,
                                message: response,
                                translated: delivery.message,
                            });
                        } finally {
                            throw error;
                        }
                    }
                },
            });
            return consumer;
        } catch (error) {
            await (this.disconnectUnregistered || exportedService.disconnectUnregistered).call(this, consumer);
            throw new CLASSES.NodicsError(error, null, 'ERR_EMS_00000');
        }
    },

    /**
     * Check or create the requested topic before subscribing.
     * @param {Object} options Client and consumer name.
     * @returns {Promise<boolean>} True when the topic is available.
     */
    checkQueue: async function (options) {
        try {
            const { client, consumerName } = options;
            if (Object.hasOwn(client.queues, consumerName)) return true;
            let created;
            try {
                created = await client.admin.createTopics({
                    topics: [{ topic: consumerName, numPartitions: 1, replicationFactor: 1 }],
                    waitForLeaders: true,
                });
            } catch (error) {
                if (error?.type !== 'TOPIC_ALREADY_EXISTS') throw error;
                created = false;
            }
            if (typeof created !== 'boolean') throw new Error('Kafka topic creation was not confirmed');
            Object.defineProperty(client.queues, consumerName, {
                value: created === false ? { existing: true } : { created: true },
                enumerable: true,
                configurable: true,
                writable: true,
            });
            return true;
        } catch (error) {
            throw new CLASSES.NodicsError(error, null, 'ERR_EMS_00000');
        }
    },

    /**
     * Record a failed delivery through the message owner with the safe payload projection.
     * @param {Object} options Queue, original message and any translated content.
     * @returns {Promise} Failure recording result.
     */
    handleConsumerError: function (options) {
        const body = Object.hasOwn(options, 'translated') ? options.translated : options.message;
        return SERVICE.DefaultMessageProcessService.recordFailedMessage(options.queue, body, safe =>
            safe ? { value: JSON.stringify(safe) } : {}
        );
    },

    /**
     * Dispatch one delivery to the processing pipeline and forward its completion.
     * @param {Object} queue Consumer queue definition.
     * @param {Object} response Broker message.
     * @param {Function} [callback] Optional error-first completion handler.
     * @param {Object} delivery Processing context for this delivery.
     * @returns {Promise} Pipeline or callback completion.
     */
    onConsume: function (queue, response, callback, delivery) {
        const pending = Promise.resolve().then(() =>
            SERVICE.DefaultPipelineService.start(
                'processConsumedMessagePipeline',
                delivery || { queue, message: response.value },
                {}
            )
        );
        return callback
            ? pending.then(
                  value => callback(null, value),
                  error => callback(error)
              )
            : pending;
    },

    /**
     * Resumes only the paused partitions of this assigned topic on repeat registration.
     * @param {*} name Consumer identifier.
     * @param {*} consumer Registered consumer.
     * @returns {void}
     */
    resumeConsumer: function (name, consumer) {
        const paused = consumer.paused().filter(entry => entry.topic === name);
        if (paused.length) consumer.resume(paused);
    },

    /**
     * Disconnect the selected consumer before reporting success.
     * @param {string} consumerName Registered queue name.
     * @param {Object} consumer Connection wrapper.
     * @returns {Promise<string>} Confirmation naming the closed consumer.
     */
    closeConsumer: async function (consumerName, consumer) {
        try {
            await consumer.consumer.disconnect();
            return 'Consumer: ' + consumerName + ' closed successfully';
        } catch (error) {
            throw new CLASSES.NodicsError(error, null, 'ERR_EMS_00000');
        }
    },
};
