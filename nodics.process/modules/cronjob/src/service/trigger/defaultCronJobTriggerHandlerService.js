/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const { isAcknowledgedModuleResponse } = require('../../../../../../nodics.foundation/modules/nService/src/utils/utils');

/**
 * @module cronjob/service/trigger/DefaultCronJobTriggerHandlerService
 * @description Pipeline service that governs cronjob execution, invokes configured job targets, persists results, and publishes execution events.
 * @layer service
 * @owner cronjob
 * @override Project modules may override this handler to customize job execution targets, validation, or result handling.
 */
module.exports = {
    /** Reject refused owner calls. Pagination, counts and recovery remain part of the owner's result. */
    confirmScheduledResult: function (reply) {
        if (!isAcknowledgedModuleResponse(reply) || ['responseCode', 'statusCode'].some(key =>
            reply[key] !== undefined && !/^2[0-9]{2}$/.test(String(reply[key]))) ||
            ['data', 'result'].some(key => Object.hasOwn(reply, key) &&
                (reply[key] === false || reply[key] == null || typeof reply[key] === 'object' && !isAcknowledgedModuleResponse(reply[key]))))
            throw new CLASSES.NodicsError('ERR_JOB_00008', 'Scheduled work was not confirmed. Inspect the original owner result.');
        return reply;
    },

    /**
     * Initializes the cronjob trigger handler during service loading.
     *
     * @param {Object} options Loader options supplied during startup.
     * @returns {Promise<boolean>} Resolves when initialization is complete.
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Finalizes the cronjob trigger handler after service loading.
     *
     * @param {Object} options Loader options supplied during startup.
     * @returns {Promise<boolean>} Resolves when post-initialization is complete.
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Validates that trigger pipeline input contains job, definition, and job detail.
     *
     * @param {Object} request Pipeline request.
     * @param {Object} response Pipeline response.
     * @param {Object} process Pipeline process controller.
     * @returns {void}
     */
    validateRequest: function (request, response, process) {
        this.LOG.debug('Validating job trigger request');
        if (!request.job) {
            process.error(request, response, new CLASSES.NodicsError('ERR_JOB_00003', 'Invalid job detail to execute'));
        } else if (!request.definition) {
            process.error(request, response, new CLASSES.NodicsError('ERR_JOB_00003', 'Invalid job definition to execute'));
        } else if (!request.definition.jobDetail || UTILS.isBlank(request.definition.jobDetail)) {
            process.error(request, response, new CLASSES.NodicsError('ERR_JOB_00003', 'Invalid job detail'));
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**
     * Persists RUNNING state and start timing before job execution.
     *
     * @param {Object} request Pipeline request.
     * @param {Object} response Pipeline response.
     * @param {Object} process Pipeline process controller.
     * @returns {void}
     */
    stateChangeRunning: function (request, response, process) {
        this.LOG.debug('Changing job state to running');
        let jobDefinition = request.definition;
        jobDefinition.state = ENUMS.CronJobState.RUNNING.key;
        jobDefinition.lastEndTime = jobDefinition.endTime;
        SERVICE.DefaultCronJobRuntimeService.persistRuntimeState(request.job, {
            state: ENUMS.CronJobState.RUNNING.key,
            startTime: jobDefinition.startTime,
            lastEndTime: jobDefinition.lastEndTime
        }).then(success => {
            process.nextSuccess(request, response);
        }).catch(error => {
            process.error(request, response, error);
        });
    },

    /**
     * Applies configured pre-run interceptors for the job.
     *
     * @param {Object} request Pipeline request.
     * @param {Object} response Pipeline response.
     * @param {Object} process Pipeline process controller.
     * @returns {void}
     */
    applyPreInterceptors: function (request, response, process) {
        let jobDefinition = request.definition;
        let interceptors = SERVICE.DefaultCronJobConfigurationService.getJobInterceptors(jobDefinition.code);
        if (interceptors && interceptors.preRun) {
            this.LOG.debug('Applying pre job execution interceptors');
            SERVICE.DefaultInterceptorService.executeInterceptors([].concat(interceptors.preRun), {
                job: request.job,
                definition: request.definition,
                authData: request.authData
            }, {}).then(success => {
                process.nextSuccess(request, response);
            }).catch(error => {
                process.error(request, response, error);
            });
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**
     * Applies configured pre-run validators for the job.
     *
     * @param {Object} request Pipeline request.
     * @param {Object} response Pipeline response.
     * @param {Object} process Pipeline process controller.
     * @returns {void}
     */
    applyPreValidators: function (request, response, process) {
        let jobDefinition = request.definition;
        let validators = SERVICE.DefaultCronJobConfigurationService.getJobValidators(request.tenant, jobDefinition.code);
        if (validators && validators.preRun) {
            this.LOG.debug('Applying job preRun execution validators');
            SERVICE.DefaultValidatorService.executeValidators([].concat(validators.preRun), {
                job: request.job,
                definition: request.definition,
                authData: request.authData
            }, {}).then(success => {
                process.nextSuccess(request, response);
            }).catch(error => {
                process.error(request, response, error);
            });
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**
     * Executes the configured job target as Process trigger, service method,
     * internal module call, or external request.
     *
     * @param {Object} request Pipeline request containing cronjob definition.
     * @param {Object} response Pipeline response receiving target output.
     * @param {Object} process Pipeline process controller.
     * @returns {void}
     */
    triggerProcess: async function (request, response, process) {
        try {
            request.authData = await SERVICE.DefaultCronJobService.assertOperational(request.definition.tenant);
        } catch (error) {
            process.error(request, response, error);
            return;
        }
        this.LOG.debug('Preparing output file path');
        let jobDetail = request.definition.jobDetail;
        if (jobDetail.processTrigger) {
            this.executeProcessTriggerJob(request.definition, request.job, request.authData).then(success => {
                response.success = success;
                process.nextSuccess(request, response);
            }).catch(error => {
                process.error(request, response, error);
            });
        } else if (jobDetail.startNode) {
            let serviceName = jobDetail.startNode.substring(0, jobDetail.startNode.indexOf('.'));
            let functionName = jobDetail.startNode.substring(jobDetail.startNode.indexOf('.') + 1, jobDetail.startNode.length);
            let dispatched;
            try {
                dispatched = SERVICE[serviceName][functionName]({
                    job: request.job,
                    definition: request.definition,
                    authData: request.authData
                });
            } catch (error) {
                process.error(request, response, error);
                return;
            }
            Promise.resolve(dispatched).then(success => {
                response.success = this.confirmScheduledResult(success);
                process.nextSuccess(request, response);
            }).catch(error => process.error(request, response, error));
        } else if (jobDetail.internal) {
            Promise.resolve().then(() => SERVICE.DefaultModuleService.fetch(this.prepareInternalURL(request.definition))).then(success => {
                response.success = this.confirmScheduledResult(success);
                process.nextSuccess(request, response);
            }).catch(error => {
                process.error(request, response, error);
            });
        } else if (jobDetail.external) {
            SERVICE.DefaultModuleService.fetch(SERVICE.DefaultModuleService.buildExternalRequest({
                header: jobDetail.external.header,
                uri: jobDetail.external.uri,
                methodName: jobDetail.external.methodName,
                requestBody: jobDetail.external.body,
                responseType: jobDetail.external.responseType,
                params: jobDetail.external.params
            })).then(success => {
                response.success = success;
                process.nextSuccess(request, response);
            }).catch(error => {
                process.error(request, response, error);
            });
        } else {
            process.error(request, response, new CLASSES.NodicsError('ERR_JOB_00000', 'Invalid job detail to execute'));
        }
    },

    /**
     * Executes a Process-owned trigger from a Cron-owned scheduled job. Cron
     * remains responsible for schedule timing and retry policy; Process remains
     * responsible for trigger authorization, process instance creation, and
     * runtime audit evidence.
     *
     * @param {Object} definition Cronjob definition.
     * @param {Object} job Runtime cron job wrapper.
     * @returns {Promise<Object>} Process trigger execution result.
     * @throws {CLASSES.NodicsError} When Process runtime support or trigger
     * metadata is unavailable.
     */
    executeProcessTriggerJob: async function (definition, job, authData) {
        let processTrigger = definition && definition.jobDetail && definition.jobDetail.processTrigger || {};
        let triggerCode = processTrigger.triggerCode || processTrigger.code;
        if (!triggerCode) {
            return Promise.reject(new CLASSES.NodicsError('ERR_JOB_00008', 'Cron process trigger code is missing'));
        }
        let startTime = definition.startTime instanceof Date ? definition.startTime.toISOString() : new Date().toISOString();
        let correlationId = processTrigger.correlationId || [
            'cron',
            definition.code,
            triggerCode,
            startTime
        ].join(':');
        const runtimeOperation = {
            correlationId,
            instanceCode: processTrigger.instanceCode,
            version: processTrigger.version,
            context: Object.assign({}, processTrigger.context || {}, {
                source: 'cronjob',
                cronJobCode: definition.code,
                cronJobTenant: definition.tenant,
                scheduledExpression: definition.trigger && definition.trigger.expression,
                firedAt: startTime
            })
        };
        const dms = SERVICE.DefaultModuleService;
        const targetAuthority = { publication: 'OPERATIONAL' };
        if (!dms?.isLocalModuleActive || !dms.isCurrentRuntimeAuthority)
            throw new CLASSES.NodicsError('ERR_JOB_00008', 'Workflow routing authority is unavailable');
        if (dms.isLocalModuleActive('workflow') && dms.isCurrentRuntimeAuthority(targetAuthority)) {
            const lifecycle = SERVICE.DefaultProcessRuntimeLifecycleService;
            if (!lifecycle?.executeTrigger)
                throw new CLASSES.NodicsError('ERR_JOB_00008', 'Process trigger executor is unavailable');
            return lifecycle.executeTrigger({ tenant: definition.tenant, triggerCode, authData, runtimeOperation, job }, true);
        }
        const target = CONFIG.get('cronjob')?.processTriggerConnection;
        if (!target || !authData?.entCode)
            throw new CLASSES.NodicsError('ERR_JOB_00008', 'Remote Process trigger binding is unavailable');
        return dms.invokeModule({
            moduleName: 'workflow', connectionName: target, local: false, targetAuthority,
            methodName: 'POST', apiName: '/internal/triggers/' + encodeURIComponent(triggerCode) + '/fire',
            tenant: definition.tenant, requireInternalAuth: true, secureTransport: { required: true }, followRedirects: false,
            header: { 'x-enterprise-code': authData.entCode },
            requestBody: runtimeOperation, maxAttempts: 1
        });
    },

    /**
     * Builds an authenticated internal module request for an internal cronjob target.
     *
     * @param {Object} definition Cronjob definition containing internal job detail.
     * @returns {Object} Module request descriptor.
     */
    prepareInternalURL: function (definition) {
        let jobDetail = definition.jobDetail.internal;
        let useNode = jobDetail.connectionType === 'node';
        if (!jobDetail.module || !SERVICE.DefaultModuleService.isModuleEndpointAvailable({ moduleName: jobDetail.module, connectionName: jobDetail.connectionName })) {
            throw new CLASSES.NodicsError('ERR_JOB_00008', 'Selected internal job endpoint is unavailable');
        }
        return SERVICE.DefaultModuleService.buildRequest({
            secureTransport: { required: true },
            followRedirects: false,
            connectionType: jobDetail.connectionType || 'abstract',
            connectionName: jobDetail.connectionName,
            nodeId: useNode ? (jobDetail.nodeId || CONFIG.get('nodeId')) : undefined,
            moduleName: jobDetail.module,
            methodName: jobDetail.method,
            apiName: jobDetail.uri,
            requestBody: jobDetail.body || {},
            responseType: true,
            timeoutMs: jobDetail.timeoutMs,
            header: SERVICE.DefaultModuleService.buildInternalAuthorizationHeader({ requireInternalAuth: true, tenant: definition.tenant })
        });
    },

    /**
     * Applies configured post-run validators for the job.
     *
     * @param {Object} request Pipeline request.
     * @param {Object} response Pipeline response.
     * @param {Object} process Pipeline process controller.
     * @returns {void}
     */
    applyPostValidators: function (request, response, process) {
        let jobDefinition = request.definition;
        let validators = SERVICE.DefaultCronJobConfigurationService.getJobValidators(request.tenant, jobDefinition.code);
        if (validators && validators.postRun) {
            this.LOG.debug('Applying job postRun execution validators');
            SERVICE.DefaultValidatorService.executeValidators([].concat(validators.postRun), {
                job: request.job,
                definition: request.definition,
                authData: request.authData
            }, {}).then(success => {
                process.nextSuccess(request, response);
            }).catch(error => {
                process.error(request, response, error);
            });
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**
     * Applies configured post-run interceptors for the job.
     *
     * @param {Object} request Pipeline request.
     * @param {Object} response Pipeline response.
     * @param {Object} process Pipeline process controller.
     * @returns {void}
     */
    applyPostInterceptors: function (request, response, process) {
        this.LOG.debug('Applying pre job execution interceptors');
        let jobDefinition = request.definition;
        let interceptors = SERVICE.DefaultCronJobConfigurationService.getJobInterceptors(jobDefinition.code);
        if (interceptors && interceptors.postRun) {
            this.LOG.debug('Applying postRun job execution interceptors');
            SERVICE.DefaultInterceptorService.executeInterceptors([].concat(interceptors.postRun), {
                job: request.job,
                definition: request.definition,
                authData: request.authData
            }, {}).then(success => {
                process.nextSuccess(request, response);
            }).catch(error => {
                process.error(request, response, error);
            });
        } else {
            process.nextSuccess(request, response);
        }
    },

    /**
     * Publishes a configured job-executed event.
     *
     * @param {Object} request Pipeline request.
     * @param {Object} response Pipeline response.
     * @param {Object} process Pipeline process controller.
     * @returns {void}
     */
    triggerEvent: function (request, response, process) {
        try {
            let jobDefinition = request.definition;
            if (jobDefinition.event && jobDefinition.event.executed) {
                this.LOG.debug('Triggering event for Executed job');
                let event = {//Set tenant from CronJob Himkar
                    tenant: jobDefinition.tenant,
                    active: true,
                    event: jobDefinition.code + 'JobExecuted',
                    sourceName: 'cronjob',
                    sourceId: CONFIG.get('nodeId'),
                    target: jobDefinition.event.targetModule,
                    state: "NEW",
                    type: (jobDefinition.event && jobDefinition.event.eventType) ? jobDefinition.event.eventType : 'ASYNC',
                    targetType: (jobDefinition.event && jobDefinition.event.targetType) ? jobDefinition.event.targetType : ENUMS.TargetType.MODULE.key,
                    targetNodeId: (jobDefinition.event && jobDefinition.event.targetNodeId) ? jobDefinition.event.targetNodeId : 0,
                    data: jobDefinition
                };
                this.LOG.debug('Pushing event for item created : ' + jobDefinition.code);
                SERVICE.DefaultEventService.publish(event).then(success => {
                    this.LOG.debug('Event successfully posted');
                }).catch(error => {
                    this.LOG.error('While posting model change event : ', error);
                });
            }
        } catch (error) {
            this.LOG.error('Facing issue while pushing save event : ', error);
        }
        process.nextSuccess(request, response);
    },

    /**
     * Persists successful execution result and resolves the trigger pipeline.
     *
     * @param {Object} request Pipeline request.
     * @param {Object} response Pipeline response containing success payload.
     * @param {Object} process Pipeline process controller.
     * @returns {void}
     */
    handleSucessEnd: function (request, response, process) {
        this.LOG.debug('Request has been processed successfully');
        response.success.msg = SERVICE.DefaultStatusService.get(response.success.code || 'SUC_SYS_00000').message;
        let jobDefinition = request.definition;
        jobDefinition.state = request.job.getIdleState();
        jobDefinition.status = ENUMS.CronJobStatus.SUCCESS.key;
        jobDefinition.endTime = new Date();
        SERVICE.DefaultCronJobRuntimeService.persistRuntimeState(request.job, {
            state: jobDefinition.state,
            status: ENUMS.CronJobStatus.SUCCESS.key,
            endTime: jobDefinition.endTime,
            log: []
        }).then(success => {
            process.resolve(response.success);
        }).catch(error => {
            if (!response.error) {
                response.error = new CLASSES.CronJobError(error, 'failed to update success response');
            } else {
                response.error.add(new CLASSES.CronJobError(error, 'failed to update success response'));
            }
            this.handleError(request, response, process);
        });
    },

    /**
     * Invokes an optional configured error node before persisting failed execution state.
     *
     * @param {Object} request Pipeline request.
     * @param {Object} response Pipeline response containing error payload.
     * @param {Object} process Pipeline process controller.
     * @returns {void}
     */
    handleErrorEnd: async function (request, response, process) {
        this.LOG.error('Request has been processed and got errors');
        let definition = request.definition;
        if (definition.jobDetail && definition.jobDetail.errorNode) {
            const errorNode = definition.jobDetail.errorNode;
            try {
                const serviceName = errorNode.substring(0, errorNode.indexOf('.'));
                const functionName = errorNode.substring(errorNode.indexOf('.') + 1);
                await SERVICE[serviceName][functionName]({
                    job: request.job,
                    definition,
                    errors: response.error
                });
            } catch (handlerError) {
                response.error?.add?.(handlerError);
            }
        }
        this.handleError(request, response, process);
    },

    /**
     * Persists failed execution result and rejects the trigger pipeline.
     *
     * @param {Object} request Pipeline request.
     * @param {Object} response Pipeline response containing error payload.
     * @param {Object} process Pipeline process controller.
     * @returns {void}
     */
    handleError: function (request, response, process) {
        let jobDefinition = request.definition;
        jobDefinition.state = request.job.getIdleState();
        jobDefinition.status = ENUMS.CronJobStatus.ERROR.key;
        // Persist stable attribution only. Raw provider errors can contain payloads,
        // URLs, credentials or stacks and must not become business-facing evidence.
        const code = /^ERR_[A-Z0-9_]{1,64}$/.test(response.error?.code || '') ? response.error.code : 'ERR_JOB_00000';
        const target = ['processTrigger', 'startNode', 'internal', 'external'].find(key => jobDefinition.jobDetail?.[key]) || 'unknown';
        jobDefinition.log = [{ code, target, message: 'Scheduled execution failed. Inspect the target and its owner diagnostics before an explicit retry.' }];
        jobDefinition.endTime = new Date();
        SERVICE.DefaultCronJobRuntimeService.persistRuntimeState(request.job, {
            state: jobDefinition.state,
            status: ENUMS.CronJobStatus.ERROR.key,
            endTime: jobDefinition.endTime,
            log: jobDefinition.log
        }).then(success => {
            process.reject(response.error);
        }).catch(error => {
            process.reject(response.error);
        });
    }
};
