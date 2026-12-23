/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nSearch/search/src/router/routers
 * @description Defines nSearch route registration and HTTP exposure metadata.
 * @layer router
 * @owner search
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    default: {
        defaultDoSearch: {
            doPostRefresh: {
                secured: true,
                authTokenTypes: ['access'],
                permission: 'system.schema.index.rebuild',
                accessGroups: ['userGroup'],
                key: '/schemaName/search/refresh',
                method: 'POST',
                controller: 'DefaultctrlName',
                operation: 'doRefresh',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        options: '{ object of options required for this option }'
                    }
                }
            },

            doGetCheckHealth: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.readPermission',
                accessGroups: ['userGroup'],
                key: '/schemaName/search/check/health',
                method: 'GET',
                controller: 'DefaultctrlName',
                operation: 'doCheckHealth',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                }
            },

            doPostCheckHealth: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.readPermission',
                accessGroups: ['userGroup'],
                key: '/schemaName/search/check/health',
                method: 'POST',
                controller: 'DefaultctrlName',
                operation: 'doCheckHealth',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        options: '{ object of options required for this option }'
                    }
                }
            },

            doGetExists: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.readPermission',
                accessGroups: ['userGroup'],
                key: '/schemaName/search/exists/id/:id',
                method: 'GET',
                controller: 'DefaultctrlName',
                operation: 'doExists',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                }
            },

            doPostExists: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.readPermission',
                accessGroups: ['userGroup'],
                key: '/schemaName/search/exists',
                method: 'POST',
                controller: 'DefaultctrlName',
                operation: 'doExists',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        options: '{ object of options required for this option }',
                        query: {
                            id: ' Id of document to check if exists'
                        }
                    }
                }
            },

            doGetGet: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.readPermission',
                accessGroups: ['userGroup'],
                key: '/schemaName/search/get/id/:id',
                method: 'GET',
                controller: 'DefaultctrlName',
                operation: 'doGet',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                }
            },

            doPostGet: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.readPermission',
                accessGroups: ['userGroup'],
                key: '/schemaName/search/get',
                method: 'POST',
                controller: 'DefaultctrlName',
                operation: 'doGet',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        options: '{ object of options required for this option }',
                        query: {
                            id: ' Id of document to check if exists'
                        }
                    }
                }
            },

            doGetSearch: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.readPermission',
                accessGroups: ['userGroup'],
                key: '/schemaName/search/id/:id',
                method: 'GET',
                controller: 'DefaultctrlName',
                operation: 'doSearch',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                }
            },

            doPostSearch: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.readPermission',
                accessGroups: ['userGroup'],
                key: '/schemaName/search',
                method: 'POST',
                controller: 'DefaultctrlName',
                operation: 'doSearch',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        options: '{ object of options required for this option }',
                        query: '{ object of elastic search query }'
                    }
                }
            },

            doPutSave: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.writePermission',
                accessGroups: ['userGroup'],
                key: '/schemaName/search',
                method: 'PUT',
                controller: 'DefaultctrlName',
                operation: 'doSave',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        options: '{ options to pass to save these items }',
                        models: '[ array of models to save ]'
                    }
                }
            },

            doPostBulk: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.writePermission',
                accessGroups: ['userGroup'],
                key: '/schemaName/search/all',
                method: 'PUT',
                controller: 'DefaultctrlName',
                operation: 'doBulk',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        options: '{ options to pass to save these items }',
                        data: [{ // action description
                            index: {
                                _index: 'myindex',
                                _type: 'mytype',
                                _id: 1
                            }
                        }, { // the document to index
                            title: 'foo'
                        }, { // action description
                            update: {
                                _index: 'myindex',
                                _type: 'mytype',
                                _id: 2
                            }
                        }, { // the document to update
                            doc: { title: 'foo' }
                        }, { // action description
                            delete: {
                                _index: 'myindex',
                                _type: 'mytype',
                                _id: 3
                            }
                        }]
                    }
                }
            },

            doGetRemove: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.writePermission',
                accessGroups: ['userGroup'],
                key: '/schemaName/search/id/:id',
                method: 'DELETE',
                controller: 'DefaultctrlName',
                operation: 'doRemove',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                }
            },

            doPostRemove: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.writePermission',
                accessGroups: ['userGroup'],
                key: '/schemaName/search',
                method: 'DELETE',
                controller: 'DefaultctrlName',
                operation: 'doRemoveByQuery',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        options: '{ object of options required for this option }',
                        query: '{ object of elastic search query }'
                    }
                }
            },

            doGetSchema: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.readPermission',
                accessGroups: ['userGroup'],
                key: '/schemaName/search/schema',
                method: 'GET',
                controller: 'DefaultctrlName',
                operation: 'doGetSchema',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                }
            },

            doPostSchema: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.readPermission',
                accessGroups: ['userGroup'],
                key: '/schemaName/search/schema',
                method: 'POST',
                controller: 'DefaultctrlName',
                operation: 'doGetSchema',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        options: '{ object of options required for this option }'
                    }
                }
            },

            doPOSTUpdateSchema: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.writePermission',
                accessGroups: ['userGroup'],
                key: '/schemaName/search/schema/update',
                method: 'POST',
                controller: 'DefaultctrlName',
                operation: 'doUpdateSchema',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        schema: 'index mapping supplied to the Search owner',
                        options: 'optional provider options'
                    }
                }
            },

            doGetRemoveIndex: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.writePermission',
                accessGroups: ['userGroup'],
                key: '/schemaName/search/index',
                method: 'DELETE',
                controller: 'DefaultctrlName',
                operation: 'doRemoveIndex',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        options: '{ object of options required for this option }'
                    }
                }
            },
            doPostIndex: {
                secured: true,
                authTokenTypes: ['access'],
                permission: 'system.schema.index.rebuild',
                accessGroups: ['userGroup'],
                key: '/schemaName/search/index',
                method: 'POST',
                controller: 'DefaultctrlName',
                operation: 'doIndexing',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        options: '{ object of options required for this option }',
                        indexerCode: ''
                    }
                }
            }
        }
    },
    common: {
        commonDoSearch: {
            doPostRefresh: {
                secured: true,
                authTokenTypes: ['access'],
                permission: 'system.schema.index.rebuild',
                accessGroups: ['userGroup'],
                key: '/:indexName/search/refresh',
                method: 'POST',
                controller: 'DefaultSearchController',
                operation: 'doRefresh',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        options: '{ object of options required for this option }'
                    }
                }
            },

            doGetCheckHealth: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.readPermission',
                accessGroups: ['userGroup'],
                key: '/:indexName/search/check/health',
                method: 'GET',
                controller: 'DefaultSearchController',
                operation: 'doCheckHealth',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                }
            },

            doPostCheckHealth: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.readPermission',
                accessGroups: ['userGroup'],
                key: '/:indexName/search/check/health',
                method: 'POST',
                controller: 'DefaultSearchController',
                operation: 'doCheckHealth',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        options: '{ object of options required for this option }'
                    }
                }
            },

            doGetExists: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.readPermission',
                accessGroups: ['userGroup'],
                key: '/:indexName/search/exists/id/:id',
                method: 'GET',
                controller: 'DefaultSearchController',
                operation: 'doExists',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                }
            },

            doPostExists: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.readPermission',
                accessGroups: ['userGroup'],
                key: '/:indexName/search/exists',
                method: 'POST',
                controller: 'DefaultSearchController',
                operation: 'doExists',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        options: '{ object of options required for this option }',
                        query: {
                            id: ' Id of document to check if exists'
                        }
                    }
                }
            },

            doGetGet: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.readPermission',
                accessGroups: ['userGroup'],
                key: '/:indexName/search/get/id/:id',
                method: 'GET',
                controller: 'DefaultSearchController',
                operation: 'doGet',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                }
            },

            doPostGet: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.readPermission',
                accessGroups: ['userGroup'],
                key: '/:indexName/search/get',
                method: 'POST',
                controller: 'DefaultSearchController',
                operation: 'doGet',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        options: '{ object of options required for this option }',
                        query: {
                            id: ' Id of document to check if exists'
                        }
                    }
                }
            },

            doGetSearch: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.readPermission',
                accessGroups: ['userGroup'],
                key: '/:indexName/search/id/:id',
                method: 'GET',
                controller: 'DefaultSearchController',
                operation: 'doSearch',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                }
            },

            doPostSearch: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.readPermission',
                accessGroups: ['userGroup'],
                key: '/:indexName/search',
                method: 'POST',
                controller: 'DefaultSearchController',
                operation: 'doSearch',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        options: '{ object of options required for this option }',
                        query: '{ object of elastic search query }'
                    }
                }
            },

            doPutSave: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.writePermission',
                accessGroups: ['userGroup'],
                key: '/:indexName/search',
                method: 'PUT',
                controller: 'DefaultSearchController',
                operation: 'doSave',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        options: '{ options to pass to save these items }',
                        models: '[ array of models to save ]'
                    }
                }
            },

            doPostBulk: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.writePermission',
                accessGroups: ['userGroup'],
                key: '/:indexName/search/all',
                method: 'PUT',
                controller: 'DefaultSearchController',
                operation: 'doBulk',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        options: '{ options to pass to save these items }',
                        data: [{ // action description
                            index: {
                                _index: 'myindex',
                                _type: 'mytype',
                                _id: 1
                            }
                        }, { // the document to index
                            title: 'foo'
                        }, { // action description
                            update: {
                                _index: 'myindex',
                                _type: 'mytype',
                                _id: 2
                            }
                        }, { // the document to update
                            doc: { title: 'foo' }
                        }, { // action description
                            delete: {
                                _index: 'myindex',
                                _type: 'mytype',
                                _id: 3
                            }
                        }]
                    }
                }
            },

            doGetRemove: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.writePermission',
                accessGroups: ['userGroup'],
                key: '/:indexName/search/id/:id',
                method: 'DELETE',
                controller: 'DefaultSearchController',
                operation: 'doRemove',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                }
            },

            doPostRemove: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.writePermission',
                accessGroups: ['userGroup'],
                key: '/:indexName/search',
                method: 'DELETE',
                controller: 'DefaultSearchController',
                operation: 'doRemoveByQuery',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        options: '{ object of options required for this option }',
                        query: '{ object of elastic search query }'
                    }
                }
            },

            doGetSchema: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.readPermission',
                accessGroups: ['userGroup'],
                key: '/:indexName/search/schema',
                method: 'GET',
                controller: 'DefaultSearchController',
                operation: 'doGetSchema',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                }
            },

            doPostSchema: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.readPermission',
                accessGroups: ['userGroup'],
                key: '/:indexName/search/schema',
                method: 'POST',
                controller: 'DefaultSearchController',
                operation: 'doGetSchema',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        options: '{ object of options required for this option }'
                    }
                }
            },

            doPostUpdateSchema: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.writePermission',
                accessGroups: ['userGroup'],
                key: '/:indexName/search/schema/update',
                method: 'POST',
                controller: 'DefaultSearchController',
                operation: 'doUpdateSchema',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        schema: 'index mapping supplied to the Search owner',
                        options: 'optional provider options'
                    }
                }
            },

            doGetRemoveIndex: {
                secured: true,
                authTokenTypes: ['access'],
                permissionConfig: 'schemaApi.writePermission',
                accessGroups: ['userGroup'],
                key: '/:indexName/search/index',
                method: 'DELETE',
                controller: 'DefaultSearchController',
                operation: 'doRemoveIndex',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        options: '{ object of options required for this option }'
                    }
                }
            },
            doPostIndex: {
                secured: true,
                authTokenTypes: ['access'],
                permission: 'system.schema.index.rebuild',
                accessGroups: ['userGroup'],
                key: '/:indexName/search/index',
                method: 'POST',
                controller: 'DefaultSearchController',
                operation: 'doIndexing',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        options: '{ object of options required for this option }',
                        indexerCode: ''
                    }
                }
            }
        }
    }
};
