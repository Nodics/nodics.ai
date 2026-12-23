/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/utils/utils
 * @description Registers CMS history selection and page resolution route metadata.
 * @layer module
 * @owner cms
 * @override Project modules may add or replace CMS utility helpers when shared content behavior is needed outside services.
 */
const { serviceClient } = require("../../../../../nodics.foundation/modules/nService/src/utils/utils");

module.exports = {
    /** Bind the Workflow commands used to submit and reconcile CMS approval. */
    cmsApprovalRequests: serviceClient(() => {
        const routes = require("../../../../../nodics.process/modules/workflow/src/router/routers").workflow.processOperations;
        const command = operation => {
            const route = routes[operation];
            if (route?.method !== 'POST' || route.operation !== operation) throw new Error('Invalid Workflow approval command');
            return { moduleName: 'workflow', methodName: route.method, apiName: route.key };
        };
        return {
            start: command('startPublicationApproval'),
            diagnose: command('diagnosePublicationApproval'),
        };
    }, {
        on: 'STAGED', authority: 'cms.publication.workflow.target', when: d => d.available('workflow'),
    }),
    ...require('./currentRecordHeads'),

    /** Describes the public CMS page resolution query for the requested example path. */
    cmsPageResolutionParameters: function (pagePath) {
        return [
            { name: 'site', in: 'query', required: true, schema: { type: 'string' }, example: 'siteCode' },
            { name: 'path', in: 'query', required: true, schema: { type: 'string' }, example: pagePath },
            { name: 'locale', in: 'query', schema: { type: 'string' }, example: 'en' },
            { name: 'channel', in: 'query', schema: { type: 'string' }, example: 'web' }
        ];
    },
};
