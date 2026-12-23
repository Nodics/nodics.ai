/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nSearch/elastic/config/properties
 * @description Defines default nSearch configuration used during module startup and layering.
 * @layer config
 * @owner elastic
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} search Maps schema data types to search fields and supplies Elasticsearch defaults.
 */
module.exports = {
    search: {
        dataTypeMap: {
            default: 'text',
            objectId: 'nested',
            array: 'nested',
            string: 'text'
        },
        default: {
            elastic: {
                options: {
                    connectionHandler: 'DefaultElasticSearchEngineConnectionHandlerService',
                    schemaHandler: 'DefaultElasticSearchSchemaHandlerService',

                    existsOptions: {
                        //level: 'indices'
                    },

                    healthOptions: {
                        level: 'indices'
                    },

                    saveOptions: {
                        op_type: 'index'
                    },

                    bulkOptions: {},

                    searchOptions: {

                    },

                    removeOptions: {

                    },

                    removeIndexOptions: {

                    },

                    schemaGetOptions: {

                    },

                    schemaPutOptions: {
                    },

                    refreshOptions: {
                        ignore_unavailable: false,
                        expand_wildcards: 'all'
                    }

                },
                connection: {
                    hosts: ['http://localhost:9200']
                }
            }
        }
    }
};
