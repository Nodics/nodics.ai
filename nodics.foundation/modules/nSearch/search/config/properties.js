/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nSearch/search/config/properties
 * @description Defines default nSearch configuration used during module startup and layering.
 * @layer config
 * @owner search
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} dataResetProvider Lists search resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} cache Registers cache channels used by search operations.
 * @property {Object} search Sets index storage, request timeouts and default field weights for search.
 * @property {Object} defaultErrorCodes Maps failure categories to the default codes used when reporting errors.
 */
module.exports = {
    // Inert inventory; an allowed local server must explicitly select this capability.
    dataResetProvider: {
        "contributions": {
            "search": {
                "serviceNames": {
                    "DefaultIndexService": true,
                    "DefaultIndexerLogService": true,
                    "DefaultIndexerService": true,
                    "DefaultSearchService": true
                }
            }
        }
    },

    cache: {
        default: {
            channels: {
                search: {
                    enabled: true,
                    fallback: true,
                    engine: 'local'
                }
            }
        }
    },
    search: {
        storage: { directory: 'search' },
        requestTimeout: 5000,
        defaultPropertyWeight: 0,
        defaultPropertySequence: 0,
        defaultDoSaveOperation: 'doSave',
        eventOnRefresh: true,
        default: {
            options: {
                enabled: false, // The selected module and tenant can opt in to a Search connection.
                fallback: false, // Declares fallback policy. The feature owner implements any database read.
                engine: 'elastic', // The selected adapter supplies its registered handlers.
            }
        }
    },
    defaultErrorCodes: {
        SearchError: 'ERR_SRCH_00000'
    }
};
