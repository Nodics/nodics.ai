/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cronjob/service/event/DefaultEventHandlerJobService
 * @description Cronjob job implementation that triggers NEMS event processing and records job outcome.
 * @layer service
 * @owner cronjob
 * @override Project modules may override this service to customize event-processing job behavior.
 */
module.exports = {

    /** Dispatches the configured event job. The Cron trigger pipeline owns final status, logs and error recovery. */
    runJob: function (request, cronJob) {
        return this.triggerEventHandlerJob(request.definition || request, request.job || cronJob);
    },

    /**
     * Prepares an internal request URL for NEMS event processing.
     *
     * @param {Object} definition Cronjob definition containing tenant and optional target node.
     * @returns {Object} Module request descriptor.
     */
    prepareURL: function (definition) {
        let connectionType = 'abstract';
        let nodeId = CONFIG.get('nodeId');
        if (definition.targetNodeId) {
            connectionType = 'node';
            nodeId = definition.targetNodeId;
        }
        const moduleName = CONFIG.get('nemsModuleName');
        if (!moduleName || !SERVICE.DefaultModuleService.isModuleEndpointAvailable({ moduleName })) {
            throw new CLASSES.NodicsError('ERR_TNT_00002', 'Selected event receiver endpoint is unavailable');
        }
        return SERVICE.DefaultModuleService.buildRequest({
            secureTransport: { required: true },
            followRedirects: false,
            connectionType: connectionType,
            nodeId: nodeId,
            moduleName,
            methodName: 'GET',
            apiName: '/event/process',
            requestBody: {},
            responseType: true,
            header: SERVICE.DefaultModuleService.buildInternalAuthorizationHeader({ requireInternalAuth: true, tenant: definition.tenant })
        });
    },

    /**
     * Invokes the selected receiver with the original tenant's service credential.
     * Only an affirmative receiver response completes this target. Cron owns job state and execution logging.
     * @param {Object} definition Scheduled job definition.
     * @returns {Promise<Object>} Completion of the selected event operation.
     */
    triggerEventHandlerJob: async function (definition) {
        const response = await SERVICE.DefaultModuleService.fetch(this.prepareURL(definition));
        if (!/^SUC_/.test(response?.code || '') || response.error || response.success === false ||
            (response.errors !== undefined && (!Array.isArray(response.errors) || response.errors.length))) {
            throw new CLASSES.NodicsError('ERR_JOB_00000', 'Event receiver did not confirm processing');
        }
        return { code: 'SUC_JOB_00000' };
    }
};
