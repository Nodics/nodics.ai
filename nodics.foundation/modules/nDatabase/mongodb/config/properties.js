/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nDatabase/mongodb/config/properties
 * @description Defines default nDatabase configuration used during module startup and layering.
 * @layer config
 * @owner mongodb
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} database Supplies connection defaults and database options used when resolving module storage.
 */
module.exports = {
    database: {
        default: {
            mongodb: {
                options: {
                    connectionHandler: 'DefaultMongodbDatabaseConnectionHandlerService',
                    schemaHandler: 'DefaultMongodbDatabaseSchemaHandlerService',
                    modelHandler: 'DefaultMongodbDatabaseModelHandlerService',
                    installedVersionMigrationService: 'DefaultMongodbInstalledVersionMigrationService',
                    interceptorHandler: 'DefaultMongodbDatabaseInterceptorHandlerService',
                    schemaProperties: { enum: true, minimum: true, maximum: true, exclusiveMaximum: true, pattern: true },
                    defaultIndexes: ['_id'],
                    modelSaveOptions: {
                        upsert: true,
                        returnDocument: 'after'
                    },
                    modelUpdateOptions: {
                        upsert: false,
                        returnDocument: 'after'
                    },
                    modelRemoveOptions: {
                        j: false
                    },
                },
                master: {
                    URI: 'mongodb://127.0.0.1:27017',
                    databaseName: 'masterLocal',
                    options: {
                        maxPoolSize: 5,
                        ignoreUndefined: true,
                        connectTimeoutMS: 60000
                    }
                },
                test: {
                    URI: 'mongodb://127.0.0.1:27017',
                    databaseName: 'testLocal',
                    options: {
                        maxPoolSize: 5,
                        ignoreUndefined: true,
                        connectTimeoutMS: 60000
                    }
                }
            }
        }
    }

};
