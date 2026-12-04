/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.foundation/modules/nbpm/src/router/routers
 * @description Defines nbpm route registration and HTTP exposure metadata.
 * @layer router
 * @owner bpm
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
    system: {
        workflow2Schema: {
            saveWorkflow2Schema: {
                secured: true,
                accessGroups: ['userGroup'],
                key: '/workflow/to/schema',
                method: 'PUT',
                controller: 'DefaultWorkflow2SchemaController',
                operation: 'save',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        workflowCode: 'Workflow code for this schema binding',
                        schemaName: 'Logical schema name',
                        moduleName: 'Owning module when the schema name is ambiguous'
                    }
                }
            },
            updateWorkflow2Schema: {
                secured: true,
                accessGroups: ['userGroup'],
                key: '/workflow/to/schema',
                method: 'PATCH',
                controller: 'DefaultWorkflow2SchemaController',
                operation: 'update',
                help: {
                    requestType: 'secured',
                    message: 'Authorization: Bearer <token> header is preferred; legacy authToken header is deprecated',
                    body: {
                        query: 'Selector for the workflow binding',
                        model: 'Changes to the selected binding'
                    }
                }
            }
        }
    }
};
