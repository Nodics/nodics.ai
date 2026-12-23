/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nEms/kafka/config/properties
 * @description Defines default nEms configuration used during module startup and layering.
 * @layer config
 * @owner kafka
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} emsClient Configures the client used to communicate with the event management service.
 */
module.exports = {
    emsClient: {
        clients: {
            kafka: {
                enabled: false,
                handler: 'DefaultKafkaClientService',
                eventOptions: {
                    nodeId: 'node0',
                    eventType: 'ASYNC'
                },
                consumerOptions: {
                    autoCommit: true,
                    fetchMaxWaitMs: 1000,
                    fetchMaxBytes: 1048576,
                    keyEncoding: 'utf8'
                },
                connectionOptions: {
                    kafkaHost: 'localhost:9092',
                    connectTimeout: 10000,
                    requestTimeout: 30000,
                    connectRetryOptions: {
                        retries: 5,
                        factor: 3,
                        minTimeout: 10,
                        maxTimeout: 600,
                    }
                },
            }
        }
    }
};
