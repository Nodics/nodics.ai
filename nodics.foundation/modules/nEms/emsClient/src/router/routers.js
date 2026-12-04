/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const nameList = { type: 'array', minItems: 1, items: { type: 'string', minLength: 1 } };
const publishPayload = {
    type: 'object',
    required: ['queue'],
    properties: {
        queue: { type: 'string', minLength: 1, description: 'Registered publisher queue' },
        message: { description: 'Message for the selected publisher' },
        messages: { description: 'Messages for publishers that support this form' },
    },
    additionalProperties: true,
};
const registrationBody = {
    required: true,
    content: { 'application/json': { schema: { oneOf: [
        nameList,
        { type: 'object', minProperties: 1, additionalProperties: { type: 'object' } },
    ] } } },
};

const routeMetadata = require('../utils/utils');

/**
 * @module nodics.foundation/modules/nEms/emsClient/src/router/routers
 * @description Defines nEms route registration and HTTP exposure metadata.
 * @layer router
 * @owner emsClient
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    common: {
        publishMessage: {
            options: { targetModules: ['emsClient'] },
            postMessage: {
                secured: true,
                accessGroups: ['userGroup'],
                key: '/publish',
                method: 'POST',
                controller: 'DefaultEmsClientController',
                operation: 'publish',
                requestBody: {
                    required: true,
                    content: { 'application/json': { schema: { oneOf: [
                        publishPayload,
                        { type: 'array', minItems: 1, items: publishPayload },
                    ] } } },
                },
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated'
                }
            }
        },

        registerConsumers: {
            options: { targetModules: ['emsClient'] },
            postRegisterConsumer: {
                secured: true,
                accessGroups: ['userGroup'],
                key: '/register/consumer/:consumer',
                method: 'POST',
                controller: 'DefaultEmsClientController',
                operation: 'registerConsumers',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                }
            },
            postRegisterConsumers: {
                secured: true,
                accessGroups: ['userGroup'],
                key: '/register/consumers',
                method: 'POST',
                controller: 'DefaultEmsClientController',
                operation: 'registerConsumers',
                requestBody: registrationBody,
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated'
                }
            }
        },

        registerPublishers: {
            options: { targetModules: ['emsClient'] },
            postRegisterPublisher: {
                secured: true,
                accessGroups: ['userGroup'],
                key: '/register/publisher/:publisher',
                method: 'POST',
                controller: 'DefaultEmsClientController',
                operation: 'registerPublishers',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated'
                }
            },
            postRegisterPublishers: {
                secured: true,
                accessGroups: ['userGroup'],
                key: '/register/publishers',
                method: 'POST',
                controller: 'DefaultEmsClientController',
                operation: 'registerPublishers',
                requestBody: registrationBody,
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated'
                }
            }
        },

        closeConsumers: {
            options: { targetModules: ['emsClient'] },
            postCloseConsumer: {
                secured: true,
                accessGroups: ['userGroup'],
                key: '/close/consumer/:consumer',
                method: 'POST',
                controller: 'DefaultEmsClientController',
                operation: 'closeConsumers',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                }
            },
            postCloseConsumers: {
                secured: true,
                accessGroups: ['userGroup'],
                key: '/close/consumers',
                method: 'POST',
                controller: 'DefaultEmsClientController',
                operation: 'closeConsumers',
                requestBody: routeMetadata.emsCloseRequestBody('consumers', nameList),
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated'
                }
            }
        },

        closePublishers: {
            options: { targetModules: ['emsClient'] },
            postClosePublisher: {
                secured: true,
                accessGroups: ['userGroup'],
                key: '/close/publisher/:publisher',
                method: 'POST',
                controller: 'DefaultEmsClientController',
                operation: 'closePublishers',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                }
            },
            postClosePublishers: {
                secured: true,
                accessGroups: ['userGroup'],
                key: '/close/publishers',
                method: 'POST',
                controller: 'DefaultEmsClientController',
                operation: 'closePublishers',
                requestBody: routeMetadata.emsCloseRequestBody('publishers', nameList),
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated'
                }
            }
        }
    }
};
