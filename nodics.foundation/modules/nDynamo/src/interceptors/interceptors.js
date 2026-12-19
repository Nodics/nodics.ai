/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nDynamo/src/interceptors/interceptors
 * @description Registers nDynamo interceptor wiring for pipeline extension points.
 * @layer interceptor
 * @owner dynamo
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {

    protectClassSave: {
        type: 'schema', item: 'classConfiguration', trigger: 'preSave', active: true, index: -1,
        handler: 'DefaultClassConfigurationSaveInterceptorService.refuseClassMutation'
    },
    protectClassUpdate: {
        type: 'schema', item: 'classConfiguration', trigger: 'preUpdate', active: true, index: -1,
        handler: 'DefaultClassConfigurationSaveInterceptorService.refuseClassMutation'
    },
    protectClassRemove: {
        type: 'schema', item: 'classConfiguration', trigger: 'preRemove', active: true, index: -1,
        handler: 'DefaultClassConfigurationSaveInterceptorService.refuseClassMutation'
    },
    postSaveClassConfiguration: {
        type: 'schema',
        item: 'classConfiguration',
        trigger: 'postSave',
        active: true,
        index: 0,
        handler: 'DefaultClassConfigurationSaveInterceptorService.removeBody'
    },

    checkModuleSchemaConfiguration: {
        type: 'schema',
        item: 'schemaConfiguration',
        trigger: 'preSave',
        active: true,
        index: 0,
        handler: 'DefaultSchemaConfigurationSaveInterceptorService.checkIfModuleActive'
    },

    accessGroupsSchemaConfiguration: {
        type: 'schema',
        item: 'schemaConfiguration',
        trigger: 'preSave',
        active: true,
        index: 0,
        handler: 'DefaultSchemaConfigurationSaveInterceptorService.assignDefaultAccessGroup'
    },

    validateTransactionSchemaConfiguration: {
        type: 'schema',
        item: 'schemaConfiguration',
        trigger: 'preSave',
        active: true,
        index: 10,
        handler: 'DefaultSchemaConfigurationSaveInterceptorService.validateTransactionConfiguration'
    },

    checkModuleRouterConfiguration: {
        type: 'schema',
        item: 'routerConfiguration',
        trigger: 'preSave',
        active: true,
        index: 0,
        handler: 'DefaultRouterConfigurationSaveInterceptorService.checkIfModuleActiveForRouter'
    },

    validateRouterConfiguration: {
        type: 'schema',
        item: 'routerConfiguration',
        trigger: 'preSave',
        active: true,
        index: 10,
        handler: 'DefaultRouterConfigurationSaveInterceptorService.validateRouterConfiguration'
    }
};
